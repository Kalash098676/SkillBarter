import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { setupApi } from './helpers.js';

let s1, s2, s3; // skill ids
const ctx = setupApi(async ({ Skill }) => {
  const skills = await Skill.create(['One', 'Two', 'Three'].map((name) => ({ name, category: 'Test' })));
  [s1, s2, s3] = skills.map((skill) => skill.id);
});
let a, b, c, outsider;

// a -> b -> c -> a, and a <-> b directly
beforeEach(async () => {
  a = await ctx.member('Asha', { teaches: [s1], wants: [s2, s3] });
  b = await ctx.member('Bina', { teaches: [s2], wants: [s1] });
  c = await ctx.member('Chand', { teaches: [s3], wants: [s2] });
  outsider = await ctx.member('Omar');
});

const circle = () => a.post('/api/swaps', { members: [b.id, c.id], skills: [s1, s2, s3] });
const status = async (id) => (await ctx.models.Swap.findById(id)).status;

test('a circle becomes active only after all three accept', async () => {
  const { status: code, json } = await circle();
  assert.equal(code, 201);
  assert.equal(await status(json.id), 'pending');
  assert.equal((await b.post(`/api/swaps/${json.id}/accept`)).json.status, 'pending');
  assert.equal((await b.post(`/api/swaps/${json.id}/accept`)).status, 409); // not twice
  assert.equal((await c.post(`/api/swaps/${json.id}/accept`)).json.status, 'active');
});

test('two people accepting at the same moment both count', async () => {
  const { json } = await circle();
  await Promise.all([b, c].map((user) => user.post(`/api/swaps/${json.id}/accept`)));
  assert.equal(await status(json.id), 'active');
});

test('one rejection ends the request', async () => {
  const { json } = await circle();
  await b.post(`/api/swaps/${json.id}/accept`);
  assert.equal((await c.post(`/api/swaps/${json.id}/reject`)).status, 200);
  assert.equal(await status(json.id), 'rejected');
  assert.equal((await b.post(`/api/swaps/${json.id}/accept`)).status, 409);
});

test('outsiders cannot see or change a swap', async () => {
  const { json } = await circle();
  for (const action of ['accept', 'reject', 'cancel']) {
    assert.equal((await outsider.post(`/api/swaps/${json.id}/${action}`)).status, 404);
  }
  assert.deepEqual((await outsider.get('/api/swaps')).json.swaps, []);
  assert.equal((await ctx.get('/api/swaps')).status, 401);
  assert.equal((await a.post('/api/swaps/not-an-id/accept')).status, 404);
});

test('only the sender can withdraw a pending request', async () => {
  const { json } = await circle();
  assert.equal((await b.post(`/api/swaps/${json.id}/cancel`)).status, 409);
  assert.equal((await a.post(`/api/swaps/${json.id}/cancel`)).status, 200);
});

test('fake, changed and blocked matches are refused', async () => {
  const send = (members, skills) => a.post('/api/swaps', { members, skills });
  assert.equal((await send([outsider.id], [s1, s2])).status, 409);
  assert.equal((await send([b.id], [s1, s3])).status, 409); // b does not teach s3
  assert.equal((await send([a.id], [s1, s2])).status, 409);
  assert.equal((await send([b.id, b.id], [s1, s2, s3])).status, 409);
  assert.equal((await send([b.id], [s1])).status, 400);
  await ctx.User.updateOne({ _id: b.id }, { isBlocked: true });
  assert.equal((await send([b.id], [s1, s2])).status, 409);
});

test('the same swap cannot be open twice, whoever sends it', async () => {
  const results = await Promise.all([circle(), b.post('/api/swaps', { members: [c.id, a.id], skills: [s2, s3, s1] })]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  const { matches } = (await a.get('/api/matches')).json;
  assert.deepEqual(matches.map((m) => [m.type, m.isOpen]).sort(), [['circle', true], ['direct', false]]);
});

test('a credit class needs a credit and a teacher of that skill', async () => {
  const ask = (user, teacher, skill) => user.post('/api/swaps/credit', { teacher, skill });
  assert.equal((await ask(outsider, a.id, s2)).status, 409);
  assert.equal((await ask(a, a.id, s1)).status, 400);
  assert.equal((await ask(outsider, a.id, s1)).status, 201);
  await ctx.User.updateOne({ _id: outsider.id }, { credits: 0 });
  assert.equal((await ask(outsider, b.id, s2)).status, 400);
});

test('teacher list leaves out me, blocked people and emails', async () => {
  assert.deepEqual((await a.get(`/api/teachers?skill=${s1}`)).json.teachers, []);
  const res = await a.get(`/api/teachers?skill=${s2}`);
  assert.deepEqual(res.json.teachers.map((t) => t.id), [b.id]);
  assert.doesNotMatch(res.text, /@example/);
  await ctx.User.updateOne({ _id: b.id }, { isBlocked: true });
  assert.deepEqual((await a.get(`/api/teachers?skill=${s2}`)).json.teachers, []);
  assert.equal((await a.get('/api/teachers?skill[$ne]=x')).status, 400);
});
