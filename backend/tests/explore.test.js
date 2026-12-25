import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setupApi } from './helpers.js';

let guitar, cooking, yoga;
const ctx = setupApi(async ({ Skill }) => {
  [guitar, cooking, yoga] = (await Skill.create(['Guitar', 'Indian Cooking', 'Yoga'].map((name) => ({ name, category: 'Test' })))).map((skill) => skill.id);
});
const ask = (teach, want) => ctx.get(`/api/explore?${new URLSearchParams({ teach, want })}`);
const counts = async () => (await ask('Guitar', 'Indian Cooking')).json;

test('counts teachers, two-way swaps and circles, without a login', async () => {
  assert.deepEqual(await counts(), { teachers: 0, swaps: 0, circles: 0 });
  await ctx.member('Asha', { teaches: [cooking], wants: [guitar] }); // both ways
  await ctx.member('Bina', { teaches: [cooking], wants: [yoga] });
  await ctx.member('Chand', { teaches: [yoga], wants: [guitar] }); // closes a circle with Bina
  await ctx.member('Dev', { teaches: [cooking] }); // teaches, but wants nothing
  await ctx.member('Esha', { teaches: [yoga], wants: [cooking] }); // has nothing to do with it
  assert.deepEqual(await counts(), { teachers: 3, swaps: 1, circles: 1 });
});

test('the answer has only the three numbers and no personal data', async () => {
  const people = [
    await ctx.member('Asha', { teaches: [cooking], wants: [guitar], city: 'Mysuru', languages: ['Kannada'] }),
    await ctx.member('Bina', { teaches: [cooking], wants: [yoga], city: 'Kochi' }),
  ];
  const res = await ask('Guitar', 'Indian Cooking');
  assert.equal(res.status, 200);
  assert.deepEqual(Object.keys(res.json).sort(), ['circles', 'swaps', 'teachers']);
  for (const value of Object.values(res.json)) assert.ok(Number.isInteger(value));
  assert.doesNotMatch(res.text, /Asha|Bina|Mysuru|Kochi|Kannada|@|[0-9a-f]{24}/i);
  for (const { id } of people) assert.ok(!res.text.includes(id));
  assert.equal(res.setCookie, null);
});

test('demo, blocked, deleted, unverified and admin accounts do not count', async () => {
  const hidden = [{ isDemo: true }, { isBlocked: true }, { isDeleted: true }, { emailVerified: false }, { role: 'admin' }];
  for (const [i, fields] of hidden.entries()) await ctx.member(`Hidden${i}`, { teaches: [cooking], wants: [guitar], ...fields });
  assert.deepEqual(await counts(), { teachers: 0, swaps: 0, circles: 0 });
  await ctx.member('Real', { teaches: [cooking], wants: [guitar], emailVerified: true });
  assert.deepEqual(await counts(), { teachers: 1, swaps: 1, circles: 0 });
});

test('accepts only two different skills that exist', async () => {
  assert.equal((await ask('Guitar', 'Juggling')).status, 404);
  assert.equal((await ask('Guitar', 'Guitar')).status, 400);
  for (const query of ['', '?teach=Guitar', '?teach=Guitar&want=', '?teach[$ne]=x&want=Guitar', '?teach=Guitar&want=Yoga&want=Guitar', `?teach=Guitar&want=${'x'.repeat(500)}`]) {
    assert.equal((await ctx.get(`/api/explore${query}`)).status, 400, query);
  }
  assert.equal((await ask('.*', 'Guitar')).status, 404); // text, not a pattern
});

test('is limited per visitor', async () => {
  for (let i = 0; i < 40; i++) assert.equal((await ask('Guitar', 'Yoga')).status, 200);
  assert.equal((await ask('Guitar', 'Yoga')).status, 429);
});

test('matches can be limited to one skill that somebody teaches', async () => {
  const me = await ctx.member('Me', { teaches: [guitar], wants: [cooking, yoga] });
  await ctx.member('Asha', { teaches: [cooking], wants: [guitar] });
  await ctx.member('Bina', { teaches: [yoga], wants: [guitar] });
  const names = async (query) => (await me.get(`/api/matches${query}`)).json.matches.map((match) => match.members[1].name).sort();
  assert.deepEqual(await names(''), ['Asha Test', 'Bina Test']);
  assert.deepEqual(await names(`?skill=${yoga}`), ['Bina Test']);
  assert.deepEqual(await names(`?skill=${guitar}`), []); // only I teach it
  assert.equal((await me.get('/api/matches?skill=nope')).status, 400);
});
