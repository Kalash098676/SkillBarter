import assert from 'node:assert/strict';
import { test } from 'node:test';
import { users } from '../seed/data.js';
import { setupApi } from './helpers.js';

const ctx = setupApi(({ Skill }) => Skill.create({ name: 'Public Speaking', category: 'Career' }));

test('sample classes give Neha a ripple of 5 people, keep credits balanced, and are added once', async () => {
  const { addHistory } = await import('../seed/history.js');
  await assert.rejects(addHistory(), /Run "npm run seed" first/);

  const members = {};
  for (const user of users) members[user.name.split(' ')[0]] = await ctx.member(user.name.split(' ')[0]);
  await addHistory();
  await assert.rejects(addHistory(), /already added/);

  const { json } = await members.Neha.get('/api/ripple');
  assert.equal(json.totalPeople, 5); // Kabir is not included, and Neha is not in her own ripple
  const everyone = await ctx.User.find();
  assert.equal(everyone.reduce((sum, user) => sum + user.credits, 0), 24);
  assert.ok(everyone.every((user) => user.credits >= 0));
  assert.equal(everyone.find((user) => user.name.startsWith('Neha')).avgRating, 4.5);
});
