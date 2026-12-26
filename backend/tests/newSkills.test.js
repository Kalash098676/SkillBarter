import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import { setupApi } from './helpers.js';

const ctx = setupApi();
let asha;
beforeEach(async () => {
  await ctx.models.Skill.deleteMany({});
  await mongoose.connection.collection('setup').deleteMany({});
  await ctx.models.Skill.create([{ name: 'JavaScript', category: 'Tech' }, { name: 'C++', category: 'Tech' }]);
  asha = await ctx.member('Asha');
});
const add = (name, category = 'Creative', who = asha) => who.post('/api/profile/skills', { name, category });

test('a member adds a skill, and everybody can choose it', async () => {
  assert.equal((await ctx.post('/api/profile/skills', { name: 'Pottery', category: 'Creative' })).status, 401);
  const { status, json } = await add('  Pottery   Painting ');
  assert.equal(status, 201);
  assert.deepEqual([json.skill.name, json.skill.category, json.isNew], ['Pottery Painting', 'Creative', true]);

  const bina = await ctx.member('Bina');
  const options = (await bina.get('/api/profile/options')).json;
  const seen = options.skills.find((skill) => skill.name === 'Pottery Painting');
  assert.deepEqual(Object.keys(seen).sort(), ['_id', 'category', 'name']); // not who added it
  assert.ok(options.categories.includes('Other'));
  const saved = await bina.put('/api/profile', { name: 'Bina', city: 'Pune', teaches: [seen._id], wants: [], languages: [], availability: [] });
  assert.equal(saved.json.user.teaches[0].name, 'Pottery Painting');
});

test('a skill that exists is given back and not added again', async () => {
  for (const name of ['javascript', 'Java Script', 'java-script']) {
    const { status, json } = await add(name, 'Other');
    assert.deepEqual([status, json.skill.name, json.skill.category, json.isNew], [200, 'JavaScript', 'Tech', false], name);
  }
  assert.equal((await add('C#', 'Tech')).status, 201); // not the same as C++
  const both = await Promise.all([add('Origami'), add('origami')]);
  assert.equal(both[0].json.skill._id, both[1].json.skill._id);
});

test('names that are not a skill are refused', async () => {
  for (const name of ['', 'a', '12 34', 'x'.repeat(31), 'www.spam', 'https://spam', 'spam.com', '<b>hi</b>', 'a\u0000b', { $ne: '' }, undefined]) {
    const { status, json } = await add(name);
    assert.deepEqual([status, Object.keys(json.error.fields)], [400, ['name']], String(name));
  }
  assert.deepEqual(Object.keys((await add('Pottery', 'Nonsense')).json.error.fields), ['category']);
  assert.equal((await add('सिलाई')).status, 201);
  assert.equal((await add('Node.js', 'Tech')).status, 201);
});

test('five new skills a day, and existing ones do not count', async () => {
  for (const name of ['Chess', 'Sewing', 'Origami', 'Magic', 'Juggling']) assert.equal((await add(name)).status, 201);
  assert.equal((await add('Karate')).status, 429);
  assert.equal((await add('chess')).status, 200);
  assert.equal((await add('Karate', 'Fitness', await ctx.member('Bina'))).status, 201);
});

test('admins see who added a skill, until that account is deleted', async () => {
  await add('Chess');
  const admin = await ctx.member('Root', { role: 'admin' });
  const chess = async () => (await admin.get('/api/admin/skills')).json.skills.find((skill) => skill.name === 'Chess');
  assert.equal((await chess()).addedBy, 'Asha Test');
  const { deleteAccount } = await import('../src/services/deleteAccount.js');
  await deleteAccount(asha.id);
  assert.equal((await chess()).addedBy, null);
});

test('the new tech skills are added once, and a removed one does not come back', async () => {
  const { addNewSkills } = await import('../src/services/newSkills.js');
  assert.equal(await addNewSkills(), 10); // JavaScript and C++ were there
  await ctx.models.Skill.deleteOne({ name: 'SQL' });
  assert.equal(await addNewSkills(), 0);
  assert.equal(await ctx.models.Skill.countDocuments({ name: 'SQL' }), 0);

  await ctx.models.Skill.deleteMany({});
  await mongoose.connection.collection('setup').deleteMany({});
  assert.equal(await addNewSkills(), 0); // an empty database stays empty for the seed script
  assert.equal(await ctx.models.Skill.countDocuments(), 0);
});
