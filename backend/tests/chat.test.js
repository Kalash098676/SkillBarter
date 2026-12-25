import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { setupApi } from './helpers.js';

let s1, s2;
const ctx = setupApi(async ({ Skill }) => {
  [s1, s2] = (await Skill.create(['One', 'Two'].map((name) => ({ name, category: 'Test' })))).map((skill) => skill.id);
});
let a, b, outsider, swap;
beforeEach(async () => {
  a = await ctx.member('Asha', { teaches: [s1], wants: [s2] });
  b = await ctx.member('Bina', { teaches: [s2], wants: [s1] });
  outsider = await ctx.member('Omar');
  swap = (await a.post('/api/swaps', { members: [b.id], skills: [s1, s2] })).json.id;
});
const accept = () => b.post(`/api/swaps/${swap}/accept`);
const send = (from, to, text = 'Hello') => from.post(`/api/chats/${to.id}`, { text });
const unread = async (user) => (await user.get('/api/chats/unread')).json.count;

test('the chat opens with the request, with 5 messages each until everyone accepts', async () => {
  const early = (await a.get(`/api/chats/${b.id}`)).json;
  assert.deepEqual([early.canSend, early.left, early.isPending], [true, 5, true]);
  assert.equal((await a.get('/api/chats')).json.chats.length, 1);
  // Sent together, so the limit must also hold for parallel messages.
  const results = await Promise.all(Array.from({ length: 8 }, () => send(a, b)));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 201, 201, 201, 201, 403, 403, 403]);
  assert.equal((await send(b, a)).status, 201); // counted per person
  assert.deepEqual([(await a.get(`/api/chats/${b.id}`)).json.canSend, (await b.get(`/api/chats/${a.id}`)).json.left], [false, 4]);
  await accept();
  assert.equal((await send(a, b)).status, 201);
  const later = (await a.get(`/api/chats/${b.id}`)).json;
  assert.deepEqual([later.canSend, later.left, later.isPending], [true, null, false]);
});

test('a declined or withdrawn request makes the chat read-only', async () => {
  for (const [person, action] of [[b, 'reject'], [a, 'cancel']]) {
    await send(a, b, action);
    assert.equal((await person.post(`/api/swaps/${swap}/${action}`)).status, 200);
    const { json } = await b.get(`/api/chats/${a.id}`);
    assert.deepEqual([json.canSend, json.messages.at(-1).text], [false, action]);
    for (const [from, to] of [[a, b], [b, a]]) assert.equal((await send(from, to)).status, 403);
    swap = (await a.post('/api/swaps', { members: [b.id], skills: [s1, s2] })).json.id; // a new request opens it again
  }
});

test('two members can chat freely once their swap is active', async () => {
  await accept();
  assert.deepEqual((await a.get('/api/chats')).json.chats.map((chat) => [chat.person.id, chat.last]), [[b.id, null]]);

  assert.equal((await send(a, b, '  Is 10 am fine? ')).status, 201);
  assert.equal((await send(b, a, 'Yes')).status, 201);
  const { json, text } = await a.get(`/api/chats/${b.id}`);
  assert.deepEqual(json.messages.map((m) => [m.mine, m.text]), [[true, 'Is 10 am fine?'], [false, 'Yes']]);
  assert.equal(json.canSend, true);
  assert.doesNotMatch(text, /@|passwordHash/);
});

test('unread messages are counted until the chat is opened', async () => {
  await accept();
  await send(a, b, 'one');
  await send(a, b, 'two');
  assert.equal(await unread(b), 2);
  assert.equal(await unread(a), 0); // my own do not count
  assert.equal((await b.get('/api/chats')).json.chats[0].unread, 2);
  await b.get(`/api/chats/${a.id}`);
  assert.equal(await unread(b), 0);
});

test('nobody else can read or write', async () => {
  await accept();
  await send(a, b, 'private');
  assert.equal((await send(outsider, a)).status, 403);
  assert.equal((await outsider.get(`/api/chats/${a.id}`)).status, 404);
  assert.deepEqual((await outsider.get('/api/chats')).json.chats, []);
  assert.equal((await send(a, a)).status, 403);
  assert.equal((await a.get('/api/chats/not-an-id')).status, 404);
  assert.equal((await ctx.get('/api/chats')).status, 401);
});

test('after the swap ends, or a block, old messages stay readable but sending stops', async () => {
  await accept();
  await send(a, b, 'keep me');
  await ctx.User.updateOne({ _id: b.id }, { isBlocked: true });
  assert.equal((await send(a, b)).status, 403);
  await ctx.User.updateOne({ _id: b.id }, { isBlocked: false });
  await a.post(`/api/swaps/${swap}/cancel`);
  assert.equal((await send(b, a)).status, 403);
  const { json } = await b.get(`/api/chats/${a.id}`);
  assert.equal(json.canSend, false);
  assert.equal(json.messages[0].text, 'keep me');
});

test('messages are checked, and flooding is limited', async () => {
  await accept();
  for (const text of ['', '   ', 'x'.repeat(1001), { $ne: 1 }]) assert.equal((await send(a, b, text)).status, 400);
  const results = [];
  for (let i = 0; i < 28; i++) results.push((await send(a, b)).status);
  assert.equal(results.at(-1), 429);
  assert.equal((await send(b, a)).status, 201); // counted per member
});
