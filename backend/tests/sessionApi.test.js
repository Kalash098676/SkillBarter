import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { setupApi } from './helpers.js';

const meetLink = 'https://meet.google.com/abc-defg-hij';
const HOUR = 3600_000;
const everyHour = Array.from({ length: 168 }, (_, i) => ({ day: Math.floor(i / 24), hour: i % 24 }));

let s1, s2;
const ctx = setupApi(async ({ Skill }) => {
  const skills = await Skill.create(['One', 'Two'].map((name) => ({ name, category: 'Test' })));
  [s1, s2] = skills.map((skill) => skill.id);
});
let a, b, swapId, start;


async function creditSwap(student, teacher, skill) {
  const { json } = await student.post('/api/swaps/credit', { teacher: teacher.id, skill });
  await teacher.post(`/api/swaps/${json.id}/accept`);
  return json.id;
}
const book = (user, swap, startTime = start, link = meetLink) => user.post('/api/sessions', { swap, startTime, meetLink: link });
const endClass = (id) => ctx.models.Session.updateOne({ _id: id }, { startTime: new Date(Date.now() - 2 * HOUR) });
const statuses = (results) => results.map((r) => r.status).sort();

// a <-> b direct swap, active
beforeEach(async () => {
  a = await ctx.member('Asha', { teaches: [s1], wants: [s2], availability: everyHour });
  b = await ctx.member('Bina', { teaches: [s2], wants: [s1], availability: everyHour });
  swapId = (await a.post('/api/swaps', { members: [b.id], skills: [s1, s2] })).json.id;
  await b.post(`/api/swaps/${swapId}/accept`);
  start = (await a.get(`/api/swaps/${swapId}/slots`)).json.slots[5].start;
});

test('booking holds one credit and cancelling releases it', async () => {
  const { status, json } = await book(a, swapId);
  assert.equal(status, 201);
  assert.deepEqual(await a.credits(), [1, 1]);
  assert.equal((await b.post(`/api/sessions/${json.id}/cancel`)).status, 200);
  assert.deepEqual(await a.credits(), [2, 0]);
  assert.equal((await a.post(`/api/sessions/${json.id}/cancel`)).status, 409);
  assert.deepEqual(await a.credits(), [2, 0]);
  assert.equal((await book(a, swapId)).status, 201); // the slot is free again
});

test('completing pays the teacher exactly once, even with many clicks', async () => {
  const { id } = (await book(a, swapId)).json;
  await endClass(id);
  const results = await Promise.all(Array.from({ length: 6 }, () => a.post(`/api/sessions/${id}/complete`)));
  assert.deepEqual(statuses(results), [200, 409, 409, 409, 409, 409]);
  assert.deepEqual(await a.credits(), [1, 0]);
  assert.deepEqual(await b.credits(), [3, 0]);
  assert.equal(await ctx.models.Transaction.countDocuments(), 1);
});

test('only the student can complete, and only after the end time', async () => {
  const { id } = (await book(a, swapId)).json;
  assert.equal((await a.post(`/api/sessions/${id}/complete`)).status, 409); // future
  await ctx.models.Session.updateOne({ _id: id }, { startTime: new Date(Date.now() - 0.5 * HOUR) });
  assert.equal((await a.post(`/api/sessions/${id}/complete`)).status, 409); // still running
  assert.equal((await a.post(`/api/sessions/${id}/cancel`)).status, 409); // too late to cancel
  assert.equal((await a.post(`/api/swaps/${swapId}/cancel`)).status, 409); // no way around it
  await endClass(id);
  assert.equal((await b.post(`/api/sessions/${id}/complete`)).status, 403);
  const stranger = await ctx.member('Omar');
  assert.equal((await stranger.post(`/api/sessions/${id}/complete`)).status, 404);
  assert.deepEqual(await a.credits(), [1, 1]);
  assert.equal((await a.post(`/api/sessions/${id}/complete`)).status, 200);
});

test('a teacher cannot be booked twice for one time, even at the same moment', async () => {
  const students = await Promise.all(['Ravi', 'Sara', 'Tom', 'Uma'].map((name) => ctx.member(name)));
  const swaps = await Promise.all(students.map((student) => creditSwap(student, a, s1)));
  const results = await Promise.all(students.map((student, i) => book(student, swaps[i])));
  assert.deepEqual(statuses(results), [201, 409, 409, 409]);
  const totals = await Promise.all(students.map((student) => student.credits()));
  assert.equal(totals.filter(([, held]) => held === 1).length, 1); // losers kept their credit
});

test('nobody can teach and learn at the same time', async () => {
  const ravi = await ctx.member('Ravi');
  const raviSwap = await creditSwap(ravi, a, s1);
  // a learns from b, and a teaches ravi, both at `start`.
  assert.deepEqual(statuses(await Promise.all([book(a, swapId), book(ravi, raviSwap)])), [201, 409]);
  const { slots } = (await ravi.get(`/api/swaps/${raviSwap}/slots`)).json ?? {};
  assert.ok(!slots?.some((slot) => slot.start === start));
});

test('credits cannot go below zero with parallel bookings', async () => {
  const ravi = await ctx.member('Ravi', { credits: 1 });
  const swaps = [await creditSwap(ravi, a, s1), await creditSwap(ravi, b, s2)];
  const { slots } = (await ravi.get(`/api/swaps/${swaps[1]}/slots`)).json;
  const results = await Promise.all([book(ravi, swaps[0], slots[1].start), book(ravi, swaps[1], slots[9].start)]);
  assert.deepEqual(statuses(results), [201, 400]);
  assert.deepEqual(await ravi.credits(), [0, 1]);
});

test('booking checks time, link, swap state and membership', async () => {
  assert.equal((await book(a, swapId, new Date(Date.now() - HOUR).toISOString())).status, 400);
  assert.equal((await book(a, swapId, new Date(Date.parse(start) + 30 * 60_000).toISOString())).status, 400);
  assert.equal((await book(a, swapId, new Date(Date.parse(start) + 30 * 24 * HOUR).toISOString())).status, 400);
  assert.equal((await book(a, swapId, start, 'https://evil.example/meet.google.com/abc-defg-hij')).status, 400);
  assert.equal((await book(a, swapId, start, 'javascript:alert(1)')).status, 400);
  const stranger = await ctx.member('Omar');
  assert.equal((await book(stranger, swapId)).status, 404);
  const pending = (await stranger.post('/api/swaps/credit', { teacher: a.id, skill: s1 })).json.id;
  assert.equal((await book(stranger, pending)).status, 404);
  assert.equal((await book(a, swapId, start, 'meet.google.com/abc-defg-hij?authuser=0')).status, 201);
  assert.equal((await ctx.models.Session.findOne()).meetLink, meetLink);
  assert.equal((await book(a, swapId)).status, 409); // one class per link
});

test('a swap completes when every class in it is done', async () => {
  const { slots } = (await b.get(`/api/swaps/${swapId}/slots`)).json;
  const first = (await book(a, swapId)).json.id;
  const second = (await book(b, swapId, slots[8].start)).json.id;
  await endClass(first);
  await ctx.models.Session.updateOne({ _id: second }, { startTime: new Date(Date.now() - 4 * HOUR) });
  const results = await Promise.all([a.post(`/api/sessions/${first}/complete`), b.post(`/api/sessions/${second}/complete`)]);
  assert.deepEqual(statuses(results), [200, 200]);
  assert.equal((await ctx.models.Swap.findById(swapId)).status, 'completed');
  assert.deepEqual([await a.credits(), await b.credits()], [[2, 0], [2, 0]]);
});

test('ending a swap cancels its future classes and releases credits', async () => {
  await book(a, swapId);
  assert.equal((await b.post(`/api/swaps/${swapId}/cancel`)).status, 200);
  assert.deepEqual(await a.credits(), [2, 0]);
  assert.equal((await ctx.models.Session.findOne()).status, 'cancelled');
});

test('booking while the swap is being ended never loses a credit', async () => {
  await Promise.all([book(a, swapId), b.post(`/api/swaps/${swapId}/cancel`)]);
  assert.deepEqual(await a.credits(), [2, 0]);
  assert.equal(await ctx.models.Session.countDocuments({ status: 'booked' }), 0);
});

test('a dispute keeps the credit held and creates a report', async () => {
  const { id } = (await book(a, swapId)).json;
  const reason = 'The teacher did not join the call';
  assert.equal((await a.post(`/api/sessions/${id}/dispute`, { reason })).status, 409); // not ended
  await endClass(id);
  assert.equal((await a.post(`/api/sessions/${id}/dispute`, { reason: 'bad' })).status, 400);
  assert.equal((await a.post(`/api/sessions/${id}/dispute`, { reason })).status, 200);
  assert.equal((await a.post(`/api/sessions/${id}/complete`)).status, 409);
  assert.deepEqual(await a.credits(), [1, 1]);
  assert.equal(String((await ctx.models.Report.findOne()).reportedUser), b.id);
});

test('Meet links and class lists are only for the teacher and student', async () => {
  await book(a, swapId);
  assert.equal((await b.get('/api/sessions')).json.sessions[0].role, 'teacher');
  assert.doesNotMatch((await b.get('/api/swaps')).text, /meet\.google/);
  const stranger = await ctx.member('Omar');
  assert.deepEqual((await stranger.get('/api/sessions')).json.sessions, []);
});
