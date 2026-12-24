import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import { setupApi } from './helpers.js';

let s1, s2;
const ctx = setupApi(async ({ Skill }) => {
  [s1, s2] = await Skill.create(['One', 'Two'].map((name) => ({ name, category: 'Test' })));
});
let a, b, c;
beforeEach(async () => {
  [a, b, c] = await Promise.all(['Asha', 'Bina', 'Chand'].map((name) => ctx.member(name)));
});

const lesson = async (teacher, student, { daysAgo = 1, skill = s1, status = 'completed' } = {}) =>
  (await ctx.models.Session.create({
    swap: new mongoose.Types.ObjectId(), teacher: teacher.id, student: student.id, skill, status,
    startTime: new Date(Date.now() - daysAgo * 86_400_000), meetLink: 'https://meet.google.com/abc-defg-hij',
  })).id;
const review = (user, id, body = { rating: 5, comment: 'Great class' }) => user.post(`/api/sessions/${id}/review`, body);

test('only the student of a completed class can review, once', async () => {
  const id = await lesson(a, b);
  assert.equal((await review(a, id)).status, 403);
  assert.equal((await review(c, id)).status, 404);
  assert.equal((await review(b, await lesson(a, b, { status: 'cancelled' }))).status, 409);
  assert.equal((await review(b, await lesson(a, b, { status: 'disputed' }))).status, 409);
  const results = await Promise.all([review(b, id), review(b, id), review(b, id)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
  assert.equal((await b.get('/api/sessions')).json.sessions.find((s) => s.id === id).review.rating, 5);
});

test('ratings are checked', async () => {
  const id = await lesson(a, b);
  for (const rating of [0, 6, 4.5, '5', null]) assert.equal((await review(b, id, { rating })).status, 400);
  assert.equal((await review(b, id, { rating: 3, comment: 'x'.repeat(501) })).status, 400);
  assert.equal((await review(b, id, { rating: 3 })).status, 201); // comment is optional
});

test('reviews sent together all count in the average', async () => {
  const [one, two] = [await lesson(a, b), await lesson(a, c)];
  await Promise.all([review(b, one, { rating: 5 }), review(c, two, { rating: 2 })]);
  assert.equal((await ctx.User.findById(a.id)).avgRating, 3.5);
  const res = await c.get(`/api/users/${a.id}/reviews`);
  assert.deepEqual(res.json.reviews.map((r) => r.rating).sort(), [2, 5]);
  assert.doesNotMatch(res.text, /@example/);
  assert.equal((await ctx.get(`/api/users/${a.id}/reviews`)).status, 401);
});

test('ripple follows one skill at a time and counts people once', async () => {
  await lesson(a, b, { daysAgo: 9 });
  await lesson(b, c, { daysAgo: 7 });
  await lesson(c, a, { daysAgo: 5 });
  await lesson(a, c, { daysAgo: 4, skill: s2 });
  await lesson(c, b, { daysAgo: 3, skill: s2, status: 'disputed' }); // not completed
  const { status, json, text } = await a.get('/api/ripple');
  assert.equal(status, 200);
  assert.equal(json.totalPeople, 2);
  assert.deepEqual(json.skills.map((s) => [s.name, s.people]), [['One', 2], ['Two', 1]]);
  assert.equal(json.skills[0].tree.children[0].children[0].name, 'Chand Test');
  assert.doesNotMatch(text, /@example/);
  assert.equal((await ctx.get('/api/ripple')).status, 401);
});

test('suggestions name the skill to learn', async () => {
  await ctx.User.updateOne({ _id: a.id }, { wants: [s1._id] });
  await ctx.User.updateOne({ _id: b.id }, { teaches: [s1._id], wants: [s2._id] });
  assert.deepEqual((await a.get('/api/matches/suggestions')).json.suggestions, [{ id: s2.id, name: 'Two', newMatches: 1, teachers: 0 }]);
});
