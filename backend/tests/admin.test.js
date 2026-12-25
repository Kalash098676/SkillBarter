import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { setupApi } from './helpers.js';

const HOUR = 3600_000;
const everyHour = Array.from({ length: 168 }, (_, i) => ({ day: Math.floor(i / 24), hour: i % 24 }));
const reason = 'They were rude during our class';

const ctx = setupApi();
let guitar, python, admin, a, b, c;
beforeEach(async () => {
  await ctx.models.Skill.deleteMany({});
  [guitar, python] = (await ctx.models.Skill.create([{ name: 'Guitar', category: 'Music' }, { name: 'Python', category: 'Tech' }])).map((s) => s.id);
  admin = await ctx.member('Admin', { role: 'admin' });
  a = await ctx.member('Asha', { teaches: [guitar], wants: [python], availability: everyHour });
  b = await ctx.member('Bina', { teaches: [python], wants: [guitar], availability: everyHour });
  c = await ctx.member('Chand');
});

// student books a class with teacher; returns ids
async function booked(student, teacher, skill, slot = 5) {
  const swap = (await student.post('/api/swaps/credit', { teacher: teacher.id, skill })).json.id;
  await ctx.acceptOnly(swap, teacher);
  const { slots } = (await student.get(`/api/swaps/${swap}/slots`)).json;
  const res = await student.post('/api/sessions', { swap, startTime: slots[slot].start, meetLink: 'meet.google.com/abc-defg-hij' });
  return { swap, session: res.json.id };
}
async function disputed() {
  const ids = await booked(b, a, guitar);
  await ctx.models.Session.updateOne({ _id: ids.session }, { startTime: new Date(Date.now() - 2 * HOUR) });
  await b.post(`/api/sessions/${ids.session}/dispute`, { reason });
  return { ...ids, report: (await admin.get('/api/admin/reports')).json.reports[0].id };
}
const statusOf = async (model, id) => (await ctx.models[model].findById(id)).status;

test('every admin route refuses members and guests', async () => {
  const id = a.id;
  const calls = [
    ['get', '/skills'], ['post', '/skills'], ['put', `/skills/${guitar}`], ['del', `/skills/${guitar}`],
    ['get', '/overview'], ['get', '/me'], ['get', '/reports'], ['post', `/reports/${id}/close`], ['get', '/users'], ['post', `/users/${id}/block`], ['post', `/users/${id}/unblock`],
  ];
  for (const [method, path] of calls) assert.equal((await b[method](`/api/admin${path}`, {})).status, 401, path);
  assert.equal((await ctx.get('/api/admin/users')).status, 401);
});

test('skills can be added, renamed and removed', async () => {
  assert.equal((await admin.post('/api/admin/skills', { name: 'Flute', category: 'music' })).status, 201);
  assert.equal((await ctx.models.Skill.findOne({ name: 'Flute' })).category, 'Music');
  assert.equal((await admin.post('/api/admin/skills', { name: 'gUITAR', category: 'Music' })).status, 409);
  assert.equal((await admin.post('/api/admin/skills', { name: ' ', category: 'Music' })).status, 400);
  assert.equal((await admin.put(`/api/admin/skills/${guitar}`, { name: 'Acoustic Guitar', category: 'Music' })).status, 200);
  const row = (await admin.get('/api/admin/skills')).json.skills.find((s) => s.id === guitar);
  assert.deepEqual([row.name, row.teachers, row.learners], ['Acoustic Guitar', 1, 1]);

  assert.equal((await admin.del(`/api/admin/skills/${guitar}`)).status, 204);
  assert.equal((await ctx.User.findById(a.id)).teaches.length, 0);
  assert.equal((await ctx.User.findById(b.id)).wants.length, 0);
  assert.equal((await admin.del(`/api/admin/skills/${guitar}`)).status, 404);
});

test('a skill in an open swap cannot be removed', async () => {
  await b.post('/api/swaps/credit', { teacher: a.id, skill: guitar });
  assert.equal((await admin.del(`/api/admin/skills/${guitar}`)).status, 409);
});

test('members can report each other, once while open', async () => {
  assert.equal((await b.post(`/api/users/${a.id}/report`, { reason })).status, 201);
  assert.equal((await b.post(`/api/users/${a.id}/report`, { reason })).status, 409);
  assert.equal((await b.post(`/api/users/${b.id}/report`, { reason })).status, 400);
  assert.equal((await b.post(`/api/users/${a.id}/report`, { reason: 'x' })).status, 400);
  const { json, text } = await admin.get('/api/admin/reports');
  assert.equal(json.reports[0].reportedUser.name, 'Asha Test');
  assert.doesNotMatch(text, /@example/);
  const { id } = json.reports[0];
  assert.equal((await admin.post(`/api/admin/reports/${id}/close`, { action: 'pay' })).status, 400);
  assert.equal((await admin.post(`/api/admin/reports/${id}/close`, { action: 'dismiss' })).status, 200);
  assert.equal((await admin.post(`/api/admin/reports/${id}/close`, { action: 'resolve' })).status, 409);
  assert.equal((await admin.get('/api/admin/reports?status=closed')).json.reports[0].status, 'dismissed');
});

test('a dispute can pay the teacher, exactly once', async () => {
  const { swap, session, report } = await disputed();
  assert.equal((await admin.post(`/api/admin/reports/${report}/close`, { action: 'dismiss' })).status, 400); // the credit would be stuck
  const close = () => admin.post(`/api/admin/reports/${report}/close`, { action: 'pay' });
  const results = await Promise.all([close(), close(), close()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
  assert.deepEqual([await a.credits(), await b.credits()], [[3, 0], [1, 0]]);
  assert.deepEqual([await statusOf('Session', session), await statusOf('Swap', swap)], ['completed', 'completed']);
});

test('a dispute can refund the student', async () => {
  const { session, report } = await disputed();
  assert.equal((await admin.post(`/api/admin/reports/${report}/close`, { action: 'refund' })).status, 200);
  assert.deepEqual([await a.credits(), await b.credits()], [[2, 0], [2, 0]]);
  assert.equal(await statusOf('Session', session), 'cancelled');
});

test('blocking logs the member out, ends swaps and releases credits', async () => {
  const { swap, session } = await booked(b, a, guitar);
  const other = await booked(a, b, python, 9);
  assert.equal((await admin.post(`/api/admin/users/${a.id}/block`)).status, 200);
  assert.equal((await a.get('/api/auth/me')).status, 403);
  for (const ids of [{ swap, session }, other]) {
    assert.deepEqual([await statusOf('Swap', ids.swap), await statusOf('Session', ids.session)], ['cancelled', 'cancelled']);
  }
  assert.deepEqual([await a.credits(), await b.credits()], [[2, 0], [2, 0]]);
  assert.deepEqual((await b.get('/api/matches')).json.matches, []);
  await admin.post(`/api/admin/users/${a.id}/unblock`);
  assert.equal((await a.get('/api/auth/me')).status, 200);
});

test('blocking while a class is being booked never strands a credit', async () => {
  const swap = (await b.post('/api/swaps/credit', { teacher: a.id, skill: guitar })).json.id;
  await ctx.acceptOnly(swap, a);
  const { slots } = (await b.get(`/api/swaps/${swap}/slots`)).json;
  await Promise.all([
    b.post('/api/sessions', { swap, startTime: slots[3].start, meetLink: 'meet.google.com/abc-defg-hij' }),
    admin.post(`/api/admin/users/${a.id}/block`),
  ]);
  assert.deepEqual(await b.credits(), [2, 0]);
  assert.equal(await ctx.models.Session.countDocuments({ status: 'booked' }), 0);
});

test('admins cannot be blocked, and search treats text as text', async () => {
  assert.equal((await admin.post(`/api/admin/users/${admin.id}/block`)).status, 409);
  const find = async (q) => (await admin.get(`/api/admin/users?q=${encodeURIComponent(q)}`)).json.users.map((u) => u.name);
  assert.deepEqual(await find('chand'), ['Chand Test']);
  assert.deepEqual(await find('.*'), []);
  assert.equal((await admin.get('/api/admin/users?q[$ne]=x')).status, 200);
  assert.doesNotMatch((await admin.get('/api/admin/users')).text, /@example|passwordHash/);
});
