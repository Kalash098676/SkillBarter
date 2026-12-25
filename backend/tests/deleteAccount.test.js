import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import bcrypt from 'bcrypt';
import { setupApi } from './helpers.js';

const HOUR = 3600_000;
const everyHour = Array.from({ length: 168 }, (_, i) => ({ day: Math.floor(i / 24), hour: i % 24 }));
const meetLink = 'https://meet.google.com/abc-defg-hij';
const passwordHash = bcrypt.hashSync('right-password', 4);
const password = 'right-password';

let s1, s2, s3;
const ctx = setupApi(async ({ Skill }) => {
  const skills = await Skill.create(['One', 'Two', 'Three'].map((name) => ({ name, category: 'Test' })));
  [s1, s2, s3] = skills.map((skill) => skill.id);
});
let a, b, c, swapId;

const remove = (user, body = { password }) => user.post('/api/auth/delete-account', body);
const start = async (user, swap, n = 5) => (await user.get(`/api/swaps/${swap}/slots`)).json.slots[n].start;
const book = async (user, swap, n) => (await user.post('/api/sessions', { swap, startTime: await start(user, swap, n), meetLink })).json.id;
const endClass = (id) => ctx.models.Session.updateOne({ _id: id }, { startTime: new Date(Date.now() - 2 * HOUR) });

// a teaches b, b teaches c, c teaches a. Everybody accepted.
beforeEach(async () => {
  const fields = { availability: everyHour, passwordHash };
  a = await ctx.member('Asha', { teaches: [s1], wants: [s3], ...fields });
  b = await ctx.member('Bina', { teaches: [s2], wants: [s1], ...fields });
  c = await ctx.member('Chetan', { teaches: [s3], wants: [s2], ...fields });
  swapId = (await a.post('/api/swaps', { members: [b.id, c.id], skills: [s1, s2, s3] })).json.id;
  await b.post(`/api/swaps/${swapId}/accept`);
  await c.post(`/api/swaps/${swapId}/accept`);
});

test('needs the right password, and an admin cannot do it', async () => {
  const wrong = await remove(a, { password: 'wrong' });
  assert.equal(wrong.status, 400);
  assert.ok(wrong.json.error.fields.password);
  assert.equal((await remove(a, {})).status, 400);
  assert.equal((await ctx.post('/api/auth/delete-account', { password })).status, 401);
  await ctx.User.updateOne({ _id: a.id }, { role: 'admin' });
  assert.equal((await remove(a)).status, 403);
  assert.equal((await ctx.User.findById(a.id)).name, 'Asha Test');
});

test('wrong passwords are limited', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await remove(a, { password: 'wrong' })).status, 400);
  assert.equal((await remove(a)).status, 429);
  assert.equal((await remove(b)).status, 204);
});

test('removes personal data, logs out everywhere and frees the email', async () => {
  await a.post(`/api/chats/${b.id}`, { text: 'from a' });
  await b.post(`/api/chats/${a.id}`, { text: 'from b' });
  const { status, cookie } = await remove(a);
  assert.equal(status, 204);
  assert.equal(cookie, 'sc_token=');

  const saved = await ctx.User.findById(a.id).select('+passwordHash').lean();
  assert.ok(!JSON.stringify(saved).match(/asha|pune|right-password/i));
  assert.notEqual(saved.passwordHash, passwordHash);
  for (const list of ['teaches', 'wants', 'languages', 'availability']) assert.deepEqual(saved[list], []);
  assert.deepEqual(await a.credits(), [0, 0]);

  assert.equal((await a.get('/api/auth/me')).status, 401);
  assert.equal((await ctx.post('/api/auth/login', { email: 'asha@example.com', password })).status, 401);
  assert.equal((await ctx.post('/api/auth/login', { email: saved.email, password: 'deleted' })).status, 401);
  assert.equal((await ctx.post('/api/auth/register', { name: 'Asha New', email: 'asha@example.com', city: 'Pune', password })).status, 201);

  const chat = (await b.get(`/api/chats/${a.id}`)).json;
  assert.deepEqual(chat.messages.map((message) => message.text), ['from b']);
  assert.deepEqual([chat.person.name, chat.person.isDeleted, chat.canSend], ['Deleted member', true, false]);
  assert.equal((await b.post(`/api/chats/${a.id}`, { text: 'hello?' })).status, 403);
});

test('ends open swaps and returns held credits to everybody', async () => {
  await book(b, swapId, 5); // a teaches b
  await book(c, swapId, 9); // b teaches c, without a
  await book(a, swapId, 13); // a is the student
  assert.deepEqual(await b.credits(), [1, 1]);
  assert.equal((await remove(a)).status, 204);
  assert.deepEqual(await b.credits(), [2, 0]);
  assert.deepEqual(await c.credits(), [2, 0]);
  assert.deepEqual(await a.credits(), [0, 0]);
  const { swaps } = (await b.get('/api/swaps')).json;
  assert.equal(swaps[0].status, 'cancelled');
  assert.deepEqual(swaps[0].members.map((member) => member.isDeleted), [true, false, false]);
  assert.equal(await ctx.models.Session.countDocuments({ status: 'booked' }), 0);
});

test('waits while a class is unfinished or disputed', async () => {
  const id = await book(b, swapId);
  await endClass(id);
  for (const user of [a, b]) assert.equal((await remove(user)).status, 409);
  await b.post(`/api/sessions/${id}/dispute`, { reason: 'Nobody came to the class' });
  for (const user of [a, b]) assert.equal((await remove(user)).status, 409);
  // Nothing changed, and c has no such class.
  assert.equal((await a.get('/api/auth/me')).json.user.name, 'Asha Test');
  assert.deepEqual(await b.credits(), [1, 1]);
  assert.equal((await remove(c)).status, 204);
});

test('others keep their finished classes, reviews and Ripple Tree', async () => {
  const first = await book(b, swapId); // a teaches b
  await endClass(first);
  await b.post(`/api/sessions/${first}/complete`);
  await b.post(`/api/sessions/${first}/review`, { rating: 5, comment: 'About Asha' });
  const second = await book(c, swapId); // b teaches c
  await endClass(second);
  await c.post(`/api/sessions/${second}/complete`);
  await c.post(`/api/sessions/${second}/review`, { rating: 4, comment: 'Clear' });

  assert.equal((await remove(a)).status, 204);
  assert.equal((await remove(c)).status, 204);

  const { sessions } = (await b.get('/api/sessions')).json;
  assert.deepEqual(sessions.map((session) => session.with.name), ['Deleted member', 'Deleted member']);
  assert.equal((await b.get(`/api/users/${a.id}/reviews`)).json.reviews.length, 0);
  const { reviews } = (await b.get(`/api/users/${b.id}/reviews`)).json;
  assert.deepEqual(reviews.map(({ reviewer, comment }) => [reviewer, comment]), [['Deleted member', 'Clear']]);
  assert.equal((await ctx.User.findById(b.id)).avgRating, 4);
  assert.deepEqual(await b.credits(), [2, 0]); // paid one, earned one
  const ripple = (await b.get('/api/ripple')).json;
  assert.equal(ripple.totalPeople, 1);
  assert.equal(ripple.skills[0].tree.children[0].name, 'Deleted member');
});

test('a deleted teacher can no longer be reviewed', async () => {
  const id = await book(b, swapId);
  await endClass(id);
  await b.post(`/api/sessions/${id}/complete`);
  assert.equal((await remove(a)).status, 204);
  assert.equal((await b.post(`/api/sessions/${id}/review`, { rating: 5, comment: '' })).status, 409);
  assert.equal(await ctx.models.Review.countDocuments(), 0);
  assert.equal((await b.get('/api/sessions')).json.sessions[0].with.isDeleted, true);
});

test('a deleted member is gone from matches, teachers, reports and the admin list', async () => {
  const admin = await ctx.member('Root', { role: 'admin' });
  await b.post(`/api/users/${a.id}/report`, { reason: 'Was rude in the chat' });
  assert.equal((await remove(a)).status, 204);
  assert.equal((await b.get('/api/matches')).json.matches.length, 0);
  assert.equal((await b.get(`/api/teachers?skill=${s1}`)).json.teachers.length, 0);
  assert.equal((await c.post(`/api/users/${a.id}/report`, { reason: 'Was rude in the chat' })).status, 404);

  const [report] = (await admin.get('/api/admin/reports')).json.reports;
  assert.deepEqual([report.reportedUser.name, report.reportedUser.isDeleted], ['Deleted member', true]);
  assert.ok(!(await admin.get('/api/admin/users')).json.users.some((user) => user.id === a.id));
  assert.equal((await admin.post(`/api/admin/users/${a.id}/unblock`)).status, 404);
});

test('deleting and booking at the same moment leaves nothing half done', async () => {
  const startTime = await start(b, swapId);
  const [deleted] = await Promise.all([remove(a), b.post('/api/sessions', { swap: swapId, startTime, meetLink })]);
  assert.equal(deleted.status, 204);
  assert.deepEqual(await b.credits(), [2, 0]);
  assert.equal(await ctx.models.Session.countDocuments({ status: 'booked' }), 0);
});

test('two clicks delete only once', async () => {
  const results = await Promise.all([remove(a), remove(a)]);
  assert.equal(results.filter((result) => result.status === 204).length, 1);
});
