import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { startTestDb } from './helpers.js';

let stopDb;
let models;
const id = () => new mongoose.Types.ObjectId();

before(async () => {
  stopDb = await startTestDb();
  models = await import('../src/models/index.js');
});
after(() => stopDb?.());

test('a session can have only one credit transfer', async () => {
  const transfer = { session: id(), from: id(), to: id(), amount: 1 };
  await models.Transaction.create(transfer);
  await assert.rejects(models.Transaction.create(transfer), { code: 11000 });
});

test('a session can have only one review', async () => {
  const review = { session: id(), reviewer: id(), reviewee: id(), rating: 5 };
  await models.Review.create(review);
  await assert.rejects(models.Review.create(review), { code: 11000 });
});

test('a teacher cannot have two booked classes at one start time', async () => {
  const session = {
    swap: id(), teacher: id(), student: id(), skill: id(),
    startTime: new Date('2030-01-05T10:00:00Z'), meetLink: 'https://meet.google.com/abc-defg-hij',
  };
  const first = await models.Session.create(session);
  await assert.rejects(models.Session.create({ ...session, student: id() }), { code: 11000 });

  // Cancelling frees the slot again.
  first.status = 'cancelled';
  await first.save();
  await models.Session.create({ ...session, student: id() });
});

test('a circle needs 3 different members who are all linked', async () => {
  const [a, b, c, skill] = [id(), id(), id(), id()];
  const links = [
    { teacher: a, student: b, skill },
    { teacher: b, student: c, skill },
    { teacher: c, student: a, skill },
  ];
  await models.Swap.create({ type: 'circle', members: [a, b, c], links });
  await assert.rejects(models.Swap.create({ type: 'circle', members: [a, b, b], links }), /different members/);
  await assert.rejects(models.Swap.create({ type: 'circle', members: [a, b, c], links: links.slice(1) }), /3 link/);
  await assert.rejects(models.Swap.create({ type: 'direct', members: [a, b], links: links.slice(1) }), /two different members/);
});

test('MongoDB transactions work and roll back', async () => {
  await assert.rejects(
    mongoose.connection.transaction(async (session) => {
      await models.Skill.create([{ name: 'Rollback', category: 'Test' }], { session });
      throw new Error('stop');
    }),
    /stop/,
  );
  assert.equal(await models.Skill.countDocuments({ name: 'Rollback' }), 0);
});
