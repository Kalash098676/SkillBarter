import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { asha, setupApi } from './helpers.js';

let guitar, python, yoga;
let cookie;

const ctx = setupApi(async ({ Skill }) => {
  const saved = await Skill.create([
    { name: 'Python', category: 'Tech' },
    { name: 'Guitar', category: 'Music' },
    { name: 'Yoga', category: 'Fitness' },
  ]);
  [python, guitar, yoga] = saved.map((skill) => skill.id);
});
const { get, me, post, put } = ctx;
beforeEach(async () => {
  ({ cookie } = await post('/api/auth/register', asha));
});

const profile = (changes) => ({
  name: 'Asha R',
  city: 'Pune',
  teaches: [guitar],
  wants: [python],
  languages: ['Hindi', 'English'],
  availability: [{ day: 6, hour: 10 }],
  ...changes,
});
const save = (changes) => put('/api/profile', profile(changes), cookie);

test('profile routes need a login', async () => {
  assert.equal((await get('/api/profile/options')).status, 401);
  assert.equal((await put('/api/profile', profile())).status, 401);
});

test('options list skills by category, and languages', async () => {
  const { status, json } = await get('/api/profile/options', cookie);
  assert.equal(status, 200);
  assert.deepEqual(json.skills.map((skill) => skill.name), ['Yoga', 'Guitar', 'Python']);
  assert.ok(json.languages.includes('Hindi'));
});

test('saving a profile returns it and keeps it', async () => {
  const res = await save();
  assert.equal(res.status, 200);
  assert.equal(res.json.user.teaches[0].name, 'Guitar');

  const { user } = (await me(cookie)).json;
  assert.deepEqual(user, res.json.user);
  assert.equal(user.city, 'Pune');
  assert.deepEqual(user.availability, [{ day: 6, hour: 10 }]);
});

test('repeats are removed and slots are sorted', async () => {
  const { json } = await save({
    teaches: [guitar, guitar],
    languages: ['Hindi', 'Hindi'],
    availability: [{ day: 6, hour: 10 }, { day: 1, hour: 9 }, { day: 6, hour: 10 }],
  });
  assert.equal(json.user.teaches.length, 1);
  assert.deepEqual(json.user.languages, ['Hindi']);
  assert.deepEqual(json.user.availability, [{ day: 1, hour: 9 }, { day: 6, hour: 10 }]);
});

test('lists can be emptied', async () => {
  await save();
  const { status, json } = await save({ teaches: [], wants: [], languages: [], availability: [] });
  assert.equal(status, 200);
  assert.equal(json.user.teaches.length + json.user.availability.length, 0);
});

test('invalid choices are rejected on the right field', async () => {
  const cases = [
    ['teaches', { teaches: ['not-an-id'] }],
    ['teaches', { teaches: Array.from({ length: 11 }, (_, i) => String(i).padStart(24, '0')) }],
    ['wants', { teaches: [yoga], wants: [yoga] }],
    ['languages', { languages: ['Klingon'] }],
    ['availability', { availability: [{ day: 7, hour: 10 }] }],
    ['availability', { availability: [{ day: 1, hour: 9.5 }] }],
    ['name', { name: ' ' }],
    ['city', { city: { $ne: null } }],
  ];
  for (const [field, changes] of cases) {
    const res = await save(changes);
    assert.equal(res.status, 400, field);
    assert.deepEqual(Object.keys(res.json.error.fields), [field]);
  }
  assert.equal((await save({ teaches: ['f'.repeat(24)] })).status, 400); // valid id, no such skill
  assert.equal((await me(cookie)).json.user.teaches.length, 0);
});

test('role, credits, rating and email cannot be changed here', async () => {
  const res = await save({ role: 'admin', credits: 99, heldCredits: 9, avgRating: 5, isBlocked: true, email: 'x@example.com' });
  assert.equal(res.status, 200);
  const saved = await ctx.User.findOne();
  assert.deepEqual(
    [saved.role, saved.credits, saved.heldCredits, saved.avgRating, saved.isBlocked, saved.email],
    ['user', 2, 0, 0, false, asha.email],
  );
});

test('saving changes only your own account', async () => {
  const other = await post('/api/auth/register', { ...asha, email: 'other@example.com' });
  await save({ id: other.json.user.id, _id: other.json.user.id });
  assert.equal((await me(other.cookie)).json.user.city, 'Mysuru');
});
