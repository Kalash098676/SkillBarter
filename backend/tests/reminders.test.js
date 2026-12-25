import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import { setupApi } from './helpers.js';

let skill;
const ctx = setupApi(async ({ Skill }) => {
  skill = await Skill.create({ name: 'Guitar', category: 'Music' });
});
let a, b, sendDueReminders;
beforeEach(async () => {
  ({ sendDueReminders } = await import('../src/services/reminders.js'));
  [a, b] = await Promise.all(['Asha', 'Bina'].map((name) => ctx.member(name)));
});

const lesson = (minutes, status = 'booked') => ctx.models.Session.create({
  swap: new mongoose.Types.ObjectId(), teacher: a.id, student: b.id, skill, status,
  startTime: new Date(Date.now() + minutes * 60_000), meetLink: 'https://meet.google.com/abc-defg-hij',
});
const inbox = () => {
  const mails = [];
  return { mails, send: async (mail) => { mails.push(mail); } };
};

test('both people get one email, with the time in IST and the link', async () => {
  await lesson(50);
  const { mails, send } = inbox();
  // Several servers running the job at once must not send doubles.
  await Promise.all([sendDueReminders({ send }), sendDueReminders({ send }), sendDueReminders({ send })]);
  await sendDueReminders({ send });
  assert.deepEqual(mails.map((mail) => mail.to).sort(), ['asha@example.com', 'bina@example.com']);
  const toTeacher = mails.find((mail) => mail.to === 'asha@example.com').text;
  assert.match(toTeacher, /You teach Guitar to Bina Test/);
  assert.match(toTeacher, /IST/);
  assert.match(toTeacher, /meet\.google\.com\/abc-defg-hij/);
  assert.doesNotMatch(toTeacher, /bina@example/); // never the other person's address
});

test('only booked classes in the next hour count', async () => {
  await lesson(90);
  await lesson(-5);
  await lesson(30, 'cancelled');
  const { mails, send } = inbox();
  assert.equal(await sendDueReminders({ send }), 0);
  assert.equal(mails.length, 0);
});

test('a failed email is tried again without repeating the other one', async (t) => {
  t.mock.method(console, 'error', () => {});
  await lesson(40);
  const { mails, send } = inbox();
  const failsForBina = async (mail) => {
    if (mail.to.startsWith('bina')) throw new Error('mail server down');
    await send(mail);
  };
  assert.equal(await sendDueReminders({ send: failsForBina }), 1);
  assert.equal(await sendDueReminders({ send }), 1);
  assert.deepEqual(mails.map((mail) => mail.to), ['asha@example.com', 'bina@example.com']);
});

test('on meet.jit.si the teacher is told to start the call, on Google Meet nobody is', async () => {
  const meet = await lesson(50);
  const first = inbox();
  await sendDueReminders({ send: first.send });
  assert.ok(first.mails.every((mail) => !/Jitsi|Log-in/.test(mail.text)));

  await ctx.models.Session.updateOne({ _id: meet._id }, { meetLink: `https://meet.jit.si/SkillCircle-${'a'.repeat(32)}`, remindedUsers: [] });
  const { mails, send } = inbox();
  await sendDueReminders({ send });
  const textTo = (email) => mails.find((mail) => mail.to === email).text;
  assert.match(textTo('asha@example.com'), /You start the call: .*"Log-in"/);
  assert.match(textTo('bina@example.com'), /Asha Test starts the call/);
});
