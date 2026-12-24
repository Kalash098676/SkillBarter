import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asha, setupApi } from './helpers.js';

let guitar, python;
const ctx = setupApi(async ({ Skill }) => {
  [guitar, python] = await Skill.create([
    { name: 'Guitar', category: 'Music' },
    { name: 'Python', category: 'Tech' },
  ]);
});
const { get, post } = ctx;

const base = { city: 'Pune', languages: ['Hindi'], availability: [{ day: 6, hour: 10 }] };

test('matches need a login', async () => {
  assert.equal((await get('/api/matches')).status, 401);
});

test('returns matches without private fields, and drops blocked users', async () => {
  const { cookie } = await post('/api/auth/register', asha);
  assert.deepEqual((await get('/api/matches', cookie)).json.matches, []); // empty profile

  await ctx.User.updateOne({ email: asha.email }, { ...base, teaches: [guitar._id], wants: [python._id] });
  const ravi = await ctx.User.create({
    ...base, name: 'Ravi Kumar', email: 'ravi@example.com', passwordHash: 'secret-hash', teaches: [python._id], wants: [guitar._id],
  });

  const res = await get('/api/matches', cookie);
  assert.equal(res.status, 200);
  const [match] = res.json.matches;
  assert.equal(res.json.matches.length, 1);
  assert.equal(match.type, 'direct');
  assert.equal(match.score, 63); // 13 + 30 + 10 + 10
  assert.deepEqual(match.links.map((link) => link.skills[0].name), ['Guitar', 'Python']);
  assert.deepEqual(Object.keys(match.members[1]).sort(), ['avgRating', 'city', 'id', 'languages', 'name']);
  assert.doesNotMatch(res.text, /@example\.com|secret-hash|credits|passwordHash/);

  await ctx.User.updateOne({ _id: ravi._id }, { isBlocked: true });
  assert.deepEqual((await get('/api/matches', cookie)).json.matches, []);
});
