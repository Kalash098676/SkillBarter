import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildRipple } from '../src/services/ripple.js';

const HOUR = 3600_000;
// hour = when the class starts; it ends one hour later
const lesson = (teacher, student, hour) => ({
  teacher, student, startTime: new Date(hour * HOUR), endTime: new Date((hour + 1) * HOUR),
});
const shape = (node) => (node.children.length ? { [node.id]: node.children.map(shape) } : node.id);
const ripple = (...sessions) => shape(buildRipple('a', sessions).tree);

test('follows the chain, in any input order', () => {
  assert.deepEqual(ripple(lesson('c', 'd', 9), lesson('a', 'b', 1), lesson('b', 'c', 5)), { a: [{ b: [{ c: ['d'] }] }] });
});

test('ignores classes given before the teacher had learned', () => {
  assert.deepEqual(ripple(lesson('b', 'c', 1), lesson('a', 'b', 5)), { a: ['b'] });
  assert.deepEqual(ripple(lesson('a', 'b', 5), lesson('b', 'c', 5.5)), { a: ['b'] }); // overlapping
  assert.deepEqual(ripple(lesson('a', 'b', 5), lesson('b', 'c', 6)), { a: [{ b: ['c'] }] }); // right after
});

test('loops end and nobody appears twice', () => {
  const { tree, reachedIds } = buildRipple('a', [
    lesson('a', 'b', 1), lesson('b', 'a', 3), lesson('b', 'c', 5), lesson('c', 'b', 7), lesson('a', 'c', 9), lesson('c', 'a', 11),
  ]);
  assert.deepEqual(shape(tree), { a: [{ b: ['c'] }] });
  assert.deepEqual(reachedIds, ['b', 'c']);
});

test('a later lesson from someone else does not hide an earlier one', () => {
  // b first teaches c too early, learns at 5, then teaches c again.
  assert.deepEqual(ripple(lesson('b', 'c', 1), lesson('a', 'b', 5), lesson('b', 'c', 8)), { a: [{ b: ['c'] }] });
});

test('someone who taught nobody has an empty tree', () => {
  assert.deepEqual(buildRipple('a', [lesson('x', 'y', 1)]).reachedIds, []);
});
