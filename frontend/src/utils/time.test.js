import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canJoin, dayLabel, formatRecent, formatTime, startsIn } from './time.js';

// 26 December 2026, 11:30 pm in India, which is still 6 pm in UTC.
const now = Date.parse('2026-12-26T18:00:00Z');
const later = (minutes) => new Date(now + minutes * 60_000).toISOString();

test('days follow the calendar of India', () => {
  assert.equal(dayLabel(later(-60), now), 'Today');
  assert.equal(dayLabel(later(-24 * 60), now), 'Yesterday');
  assert.match(dayLabel(later(-3 * 24 * 60), now), /23/);
  assert.match(dayLabel(later(60), now), /27/); // past midnight in India, not in UTC
});

test('a list shows the time today and the day before that', () => {
  assert.equal(formatRecent(later(-60), now), formatTime(later(-60)));
  assert.equal(formatRecent(later(-24 * 60), now), 'Yesterday');
});

test('the time until a class has one unit', () => {
  assert.equal(startsIn(later(0.2), now), 'In 1 minute');
  assert.equal(startsIn(later(45), now), 'In 45 minutes');
  assert.equal(startsIn(later(60), now), 'In 1 hour');
  assert.equal(startsIn(later(5 * 60), now), 'In 5 hours');
  assert.equal(startsIn(later(24 * 60 + 5), now), 'Tomorrow');
  assert.equal(startsIn(later(30 * 60), now), 'In 2 days'); // the day after tomorrow in India
  assert.equal(startsIn(later(23.9 * 60 + 5), now), 'In 24 hours');
  assert.equal(startsIn(later(3 * 24 * 60), now), 'In 3 days');
});

test('a class can be joined from 15 minutes before the start until its end', () => {
  const one = { startTime: '2027-01-05T12:30:00Z', endTime: '2027-01-05T13:30:00Z' };
  const at = (time) => canJoin(one, Date.parse(`2027-01-05T${time}Z`));
  assert.deepEqual(['12:14:59', '12:15:00', '13:29:59', '13:30:00'].map(at), [false, true, true, false]);
});
