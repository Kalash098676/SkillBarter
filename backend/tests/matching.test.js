import assert from 'node:assert/strict';
import { test } from 'node:test';
import { users as seedUsers } from '../seed/data.js';
import { findMatches, suggestSkills } from '../src/services/matching.js';

const slots = (...hours) => hours.map((hour) => ({ day: 1, hour }));
const person = (id, teaches, wants, extra = {}) => ({
  _id: id, teaches, wants, languages: ['Hindi'], availability: slots(9, 10, 11), avgRating: 0, isBlocked: false, ...extra,
});
const ids = (matches) => matches.map((match) => match.id);

test('finds a direct swap and a circle, in teaching order', () => {
  const me = person('me', ['x'], ['y', 'z']);
  const b = person('b', ['y'], ['x']);
  const c = person('c', ['z'], ['y']);
  const matches = findMatches(me, [c, b]);
  assert.deepEqual(ids(matches), ['me-b', 'me-b-c']);
  assert.deepEqual(matches[1].links.map((l) => [l.teacher, l.student, ...l.skills]), [
    ['me', 'b', 'x'], ['b', 'c', 'y'], ['c', 'me', 'z'],
  ]);
});

test('ignores one-way links, blocked users and the current user', () => {
  const me = person('me', ['x'], ['y']);
  assert.deepEqual(findMatches(me, []), []);
  assert.deepEqual(findMatches(me, [person('b', ['q'], ['x'])]), []);
  assert.deepEqual(findMatches(me, [person('b', ['y'], ['x'], { isBlocked: true })]), []);
  assert.deepEqual(findMatches(me, [me, person('me', ['y'], ['x'])]), []);
  // The middle person of a circle is blocked.
  const c = person('c', ['y'], ['w']);
  assert.deepEqual(findMatches(me, [person('b', ['w'], ['x'], { isBlocked: true }), c]), []);
});

test('several shared skills or repeated users still give one match', () => {
  const me = person('me', ['x1', 'x2'], ['z1', 'z2']);
  const b = person('b', ['y1', 'y2'], ['x1', 'x2']);
  const c = person('c', ['z1', 'z2'], ['y1', 'y2']);
  const matches = findMatches(me, [b, c, b, c]);
  assert.deepEqual(ids(matches), ['me-b-c']);
  assert.deepEqual(matches[0].links[0].skills, ['x1', 'x2']);
});

test('the same three people in the other direction is a different swap', () => {
  const me = person('me', ['1', '4'], ['3', '6']);
  const b = person('b', ['2', '6'], ['1', '5']);
  const c = person('c', ['3', '5'], ['2', '4']);
  const circles = findMatches(me, [b, c]).filter((match) => match.type === 'circle');
  assert.deepEqual(ids(circles).sort(), ['me-b-c', 'me-c-b']);
});

test('scores follow the 40 / 30 / 20 / 10 split', () => {
  const me = person('me', ['x'], ['y']);
  const score = (extra) => findMatches(me, [person('b', ['y'], ['x'], extra)])[0];

  assert.equal(score({ avgRating: 5 }).score, 100);
  assert.deepEqual(score({}).breakdown, { availability: 40, language: 30, rating: 10, direct: 10 });
  assert.equal(score({ avgRating: 1 }).breakdown.rating, 4);
  assert.equal(score({ languages: ['Tamil'] }).breakdown.language, 0);
  assert.equal(score({ availability: slots(9) }).breakdown.availability, 13);
  assert.equal(score({ availability: [{ day: 2, hour: 9 }] }).breakdown.availability, 0);
  assert.equal(score({ availability: slots(8, 9, 10, 11, 12) }).breakdown.availability, 40);
});

test('a circle is scored link by link and gets no direct bonus', () => {
  const me = person('me', ['x'], ['z']);
  const b = person('b', ['y'], ['x'], { avgRating: 5 });
  // c shares no language with anyone, and no free hour with b or me.
  const c = person('c', ['z'], ['y'], { languages: ['Tamil'], availability: slots(20) });
  assert.deepEqual(findMatches(me, [b, c])[0].breakdown, { availability: 13, language: 10, rating: 15, direct: 0 });
});

test('returns the best 10, highest score first', () => {
  const me = person('me', ['x'], ['y']);
  const many = Array.from({ length: 15 }, (_, i) => person(`b${i}`, ['y'], ['x'], { avgRating: 1 + (i % 5) }));
  const scores = findMatches(me, many).map((match) => match.score);
  assert.equal(scores.length, 10);
  assert.deepEqual(scores, scores.toSorted((a, b) => b - a));
  assert.equal(scores[0], 100);
});

test('agrees with a brute-force search on random graphs', () => {
  let seed = 7;
  const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const pick = () => Array.from({ length: 1 + random(3) }, () => `s${random(8)}`);
  const edge = (a, b) => a.teaches.some((skill) => b.wants.includes(skill));

  for (let round = 0; round < 50; round++) {
    const [me, ...rest] = Array.from({ length: 12 }, (_, i) => person(`u${i}`, pick(), pick()));
    const expected = [];
    for (const b of rest) {
      if (edge(me, b) && edge(b, me)) expected.push(`${me._id}-${b._id}`);
      for (const c of rest) {
        if (b !== c && edge(me, b) && edge(b, c) && edge(c, me)) expected.push(`${me._id}-${b._id}-${c._id}`);
      }
    }
    assert.deepEqual(ids(findMatches(me, rest, Infinity)).sort(), expected.sort());
  }
});

test('sample users give the promised matches', () => {
  const people = seedUsers.map((user) => person(user.name.split(' ')[0], user.teaches, user.wants, user));
  const byName = (name) => people.find((p) => p._id === name);
  const found = (name) => ids(findMatches(byName(name), people)).sort();
  assert.deepEqual(found('Aarav'), ['Aarav-Priya', 'Aarav-Priya-Neha']);
  assert.deepEqual(found('Kabir'), ['Kabir-Rohan-Meera']);
  assert.deepEqual(found('Dev'), []);
});

test('one skill away counts only new matches', () => {
  const me = person('me', ['x'], ['y']);
  const people = [
    person('b', ['y'], ['x', 'p']), // already a match, so p adds nothing here
    person('c', ['y'], ['p']), // p unlocks me-c
    person('d', ['q'], ['p']), // p unlocks me-d-e
    person('e', ['y', 'p'], ['q']), // q unlocks me-e, and me-e-b and me-e-c through p
    person('f', ['y'], ['p', 'q'], { isBlocked: true }),
  ];
  assert.deepEqual(suggestSkills(me, people), [
    { skill: 'q', newMatches: 3, teachers: 1 },
    { skill: 'p', newMatches: 2, teachers: 1 },
  ]);
  assert.deepEqual(suggestSkills(person('me', ['x'], []), people), []);
});

test('one skill away agrees with adding the skill and matching again', () => {
  let seed = 11;
  const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const pick = () => Array.from({ length: 1 + random(3) }, () => `s${random(8)}`);
  for (let round = 0; round < 30; round++) {
    const [me, ...rest] = Array.from({ length: 10 }, (_, i) => person(`u${i}`, pick(), pick()));
    const before = new Set(ids(findMatches(me, rest, Infinity)));
    const actual = new Map(suggestSkills(me, rest, Infinity).map((s) => [s.skill, s.newMatches]));
    for (let s = 0; s < 8; s++) {
      const skill = `s${s}`;
      if (me.teaches.includes(skill)) continue;
      const learned = { ...me, teaches: [...me.teaches, skill], wants: me.wants.filter((want) => want !== skill) };
      const added = ids(findMatches(learned, rest, Infinity)).filter((id) => !before.has(id)).length;
      assert.equal(actual.get(skill) ?? 0, added);
    }
  }
});
