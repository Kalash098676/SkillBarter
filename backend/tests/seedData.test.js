import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANGUAGES } from '../src/config/languages.js';
import { admin, skills, users } from '../seed/data.js';

const canTeach = (x, y) => x !== y && x.teaches.some((skill) => y.wants.includes(skill));
const first = (user) => user.name.split(' ')[0];

test('there are 12 users and every skill they use exists', () => {
  assert.equal(users.length, 12);
  assert.equal(new Set(users.map((user) => user.email)).size, 12);
  const known = new Set(skills.map((skill) => skill.name));
  for (const user of users) {
    for (const skill of [...user.teaches, ...user.wants]) assert.ok(known.has(skill), skill);
  }
});

test('sample users only speak languages from the fixed list', () => {
  for (const user of [...users, admin]) {
    for (const language of user.languages) assert.ok(LANGUAGES.includes(language), language);
  }
});

test('sample users contain direct matches, circles and one unmatched user', () => {
  const direct = [];
  const circles = [];
  users.forEach((a, i) => {
    users.forEach((b, j) => {
      if (!canTeach(a, b)) return;
      if (i < j && canTeach(b, a)) direct.push([a, b].map(first).join('-'));
      users.forEach((c, k) => {
        // i is the smallest index, so each circle is found once.
        if (i < j && i < k && canTeach(b, c) && canTeach(c, a)) circles.push([a, b, c].map(first).join('-'));
      });
    });
  });
  assert.deepEqual(direct, ['Aarav-Priya', 'Ananya-Vikram']);
  assert.deepEqual(circles, ['Aarav-Priya-Neha', 'Rohan-Meera-Kabir', 'Ishita-Arjun-Fatima']);
  assert.ok(![...direct, ...circles].some((match) => match.includes('Dev')));
});
