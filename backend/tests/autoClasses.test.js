import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { setupApi } from './helpers.js';

const HOUR = 3600_000;
const JITSI = /^https:\/\/meet\.ffmuc\.net\/SkillCircle-[a-f0-9]{32}$/;
const everyHour = Array.from({ length: 168 }, (_, i) => ({ day: Math.floor(i / 24), hour: i % 24 }));

let s1, s2, s3;
const ctx = setupApi(async ({ Skill }) => {
  [s1, s2, s3] = (await Skill.create(['One', 'Two', 'Three'].map((name) => ({ name, category: 'Test' })))).map((skill) => skill.id);
});
let a, b, c;
beforeEach(async () => {
  a = await ctx.member('Asha', { teaches: [s1], wants: [s2, s3], availability: everyHour });
  b = await ctx.member('Bina', { teaches: [s2], wants: [s1], availability: everyHour });
  c = await ctx.member('Chand', { teaches: [s3], wants: [s2], availability: everyHour });
});
const direct = async () => (await a.post('/api/swaps', { members: [b.id], skills: [s1, s2] })).json;
const accept = async (user, id) => (await user.post(`/api/swaps/${id}/accept`)).json.status;
const booked = () => ctx.models.Session.find({ status: 'booked' }).sort({ startTime: 1 });
const setHours = (user, availability) => ctx.User.updateOne({ _id: user.id }, { availability });

test('every class of a circle is booked when the last person accepts, not before', async () => {
  const { id } = (await a.post('/api/swaps', { members: [b.id, c.id], skills: [s1, s2, s3] })).json;
  assert.equal(await accept(b, id), 'pending');
  assert.equal((await booked()).length, 0);
  assert.equal(await accept(c, id), 'active');

  const classes = await booked();
  assert.equal(classes.length, 3);
  assert.equal(new Set(classes.map((item) => Number(item.startTime))).size, 3); // each person is in two of them
  assert.equal(new Set(classes.map((item) => item.meetLink)).size, 3);
  for (const item of classes) {
    assert.match(item.meetLink, JITSI);
    const wait = item.startTime - Date.now();
    assert.ok(wait > 11.9 * HOUR && wait < 16 * HOUR, `${wait / HOUR} hours ahead`); // the first hours that fit
  }
  for (const user of [a, b, c]) assert.deepEqual(await user.credits(), [1, 1]);
});

test('classes only use hours that fit both', async () => {
  await setHours(a, [{ day: 1, hour: 9 }, { day: 3, hour: 18 }]);
  await setHours(b, [{ day: 1, hour: 10 }, { day: 3, hour: 18 }]);
  const { id } = await direct();
  assert.equal(await accept(b, id), 'active');
  const classes = await booked();
  assert.equal(classes.length, 2); // Wednesday 18:00, this week and next
  for (const { startTime } of classes) {
    const india = new Date(startTime.getTime() + 5.5 * HOUR);
    assert.deepEqual([india.getUTCDay(), india.getUTCHours()], [3, 18]);
  }
});

test('without a shared hour or a credit the swap is still active, and the student books', async () => {
  await setHours(a, [{ day: 1, hour: 9 }]);
  await setHours(b, [{ day: 2, hour: 9 }]);
  const first = await direct();
  assert.equal(await accept(b, first.id), 'active');
  assert.equal((await booked()).length, 0);
  assert.deepEqual(await a.credits(), [2, 0]);
  const { slots } = (await a.get(`/api/swaps/${first.id}/slots`)).json;
  assert.equal((await a.post('/api/sessions', { swap: first.id, startTime: slots[0].start })).status, 201); // no link needed
  assert.match((await booked())[0].meetLink, JITSI);
  await a.post(`/api/swaps/${first.id}/cancel`);

  await Promise.all([a, b].map((user) => setHours(user, everyHour)));
  await ctx.User.updateOne({ _id: a.id }, { credits: 0 });
  const second = await direct();
  assert.equal(await accept(b, second.id), 'active');
  assert.deepEqual((await booked()).map((item) => String(item.student)), [b.id]);
});

test('the student can change the time, and the link and credit stay', async () => {
  const { id } = await direct();
  assert.match(await ctx.nextMail('bina@example.com'), /swap request/);
  await accept(b, id);
  const [mine, other] = ['student', 'teacher'].map((role) => async () => (await a.get('/api/sessions')).json.sessions.find((item) => item.role === role));
  const before = await mine();
  const { slots } = (await a.get(`/api/swaps/${id}/slots`)).json;
  const startTime = slots.at(-1).start;
  const move = (user, session, time = startTime) => user.post(`/api/sessions/${session}/move`, { startTime: time });

  await ctx.models.Session.updateOne({ _id: before.id }, { remindedUsers: [a.id] });
  assert.equal((await move(a, before.id)).status, 200);
  const after = await mine();
  assert.deepEqual([after.startTime, after.meetLink], [startTime, before.meetLink]);
  assert.deepEqual(await a.credits(), [1, 1]);
  assert.equal((await ctx.models.Session.findById(before.id)).remindedUsers.length, 0);
  assert.match(await ctx.nextMail('bina@example.com'), /booked/);
  assert.match(await ctx.nextMail('bina@example.com'), /new time/);

  assert.equal((await move(b, before.id)).status, 403); // the teacher
  assert.equal((await move(c, before.id)).status, 404);
  assert.equal((await move(a, before.id, (await other()).startTime)).status, 409); // a teaches then
  assert.equal((await move(a, before.id, new Date(Date.now() + 40 * 24 * HOUR).toISOString())).status, 400);
  assert.equal((await mine()).startTime, startTime); // a refused change leaves everything as it was
  await ctx.models.Session.updateOne({ _id: before.id }, { startTime: new Date(Date.now() - 600_000) });
  assert.equal((await move(a, before.id)).status, 409);
});

test('demo members accept at once, real members never', async () => {
  await ctx.User.updateOne({ _id: b.id }, { isDemo: true });
  assert.equal((await direct()).status, 'active');
  assert.equal((await booked()).length, 2);
  const circle = (await a.post('/api/swaps', { members: [b.id, c.id], skills: [s1, s2, s3] })).json;
  assert.equal(circle.status, 'pending'); // c is real
  const saved = await ctx.models.Swap.findById(circle.id);
  assert.deepEqual(saved.acceptedBy.map(String), [a.id, b.id]);
});

test('requests that were already waiting for old demo members are accepted too', async () => {
  const { acceptWaitingDemos, markOldDemos } = await import('../src/services/swaps.js');
  const { id } = await direct();
  const other = (await a.post('/api/swaps/credit', { teacher: c.id, skill: s3 })).json.id;
  // b as saved by the old script. c only chose a similar name and address.
  await ctx.User.collection.updateOne({ email: 'bina@example.com' }, { $set: { name: 'Bina (Demo)', email: 'owner+dummy-bina@example.com' }, $unset: { isDemo: '' } });
  await ctx.User.collection.updateOne({ email: 'chand@example.com' }, { $set: { name: 'Chand (Demo)', email: 'me+dummy-chand@example.com' } });
  await markOldDemos();
  await Promise.all([acceptWaitingDemos(), acceptWaitingDemos()]);
  assert.equal((await ctx.models.Swap.findById(id)).status, 'active');
  assert.equal((await booked()).length, 2);
  assert.equal((await ctx.models.Swap.findById(other)).status, 'pending');
});

test('members get an email for a request and for booked classes, demo members do not', async () => {
  await ctx.User.updateOne({ _id: c.id }, { isDemo: true });
  const { id } = (await a.post('/api/swaps', { members: [b.id, c.id], skills: [s1, s2, s3] })).json;
  const request = await ctx.nextMail('bina@example.com');
  assert.match(request, /Asha Test sent you a swap request/);
  assert.match(request, /You teach Two to Chand Test/);
  await accept(b, id);
  for (const person of ['asha', 'bina']) {
    const mail = await ctx.nextMail(`${person}@example.com`);
    assert.match(mail, /Your classes are booked/);
    assert.equal(mail.match(/meet\.ffmuc\.net/g).length, 2); // only the links of their own classes
    assert.equal(mail.match(/@example/g).length, 1); // only their own address
  }
  assert.ok(!ctx.mails.some((mail) => mail.includes('To: chand@')));
});
