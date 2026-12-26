import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUICK_PICKS, addSlots, clearDay, copyDay } from './slots.js';

const on = (slots, day) => slots.filter((slot) => slot.day === day).map((slot) => slot.hour).toSorted((a, b) => a - b);

test('a quick pick adds to what is there, without doubles', () => {
  const [evenings, mornings] = QUICK_PICKS;
  const slots = addSlots(addSlots([{ day: 1, hour: 9 }, { day: 1, hour: 18 }], evenings.slots), evenings.slots);
  assert.deepEqual(on(slots, 1), [9, 17, 18, 19, 20]);
  assert.deepEqual(on(slots, 6), []);
  assert.deepEqual(on(addSlots(slots, mornings.slots), 0), [7, 8, 9, 10, 11]);
});

test('copying a day replaces the chosen days and no others', () => {
  const slots = [{ day: 1, hour: 18 }, { day: 1, hour: 19 }, { day: 2, hour: 7 }, { day: 3, hour: 8 }];
  const next = copyDay(slots, 1, [1, 2, 0]);
  assert.deepEqual([on(next, 1), on(next, 2), on(next, 3), on(next, 0)], [[18, 19], [18, 19], [8], [18, 19]]);
  assert.equal(slots.length, 4);
});

test('clearing a day keeps the others', () => {
  assert.deepEqual(clearDay([{ day: 1, hour: 18 }, { day: 2, hour: 7 }], 1), [{ day: 2, hour: 7 }]);
});
