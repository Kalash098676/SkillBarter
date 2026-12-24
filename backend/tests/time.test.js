import assert from 'node:assert/strict';
import { test } from 'node:test';
import { upcomingStarts } from '../src/utils/time.js';

test('weekly hours become real IST times', () => {
  // Friday 01:00 IST is still Thursday in UTC.
  const now = new Date('2026-12-24T19:30:00Z');
  const starts = upcomingStarts([{ day: 5, hour: 1 }, { day: 5, hour: 9 }], now).map((d) => d.toISOString());
  assert.deepEqual(starts, [
    '2026-12-25T03:30:00.000Z', // Friday 9:00 IST. 1:00 is now, so it is not offered.
    '2026-12-31T19:30:00.000Z',
    '2027-01-01T03:30:00.000Z',
    '2027-01-07T19:30:00.000Z',
    '2027-01-08T03:30:00.000Z',
  ]);
  assert.deepEqual(upcomingStarts([], now), []);
});
