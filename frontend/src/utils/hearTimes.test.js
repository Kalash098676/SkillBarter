import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hearTimes } from './hearTimes.js';

// { day: [first hour, last hour] }
const evening = [17, 20];
const cases = [
  ['weekends in the evening', { 0: evening, 6: evening }],
  ['I am free in the evenings on weekends', { 0: evening, 6: evening }],
  ['Monday 6 to 8 pm', { 1: [18, 19] }],
  ['Monday from 6:00 p.m. to 8:00 p.m.', { 1: [18, 19] }],
  ['Monday six to eight pm', { 1: [18, 19] }],
  ['monday 6-8pm', { 1: [18, 19] }],
  ['from 6 to 8 pm on Tuesday and Thursday', { 2: [18, 19], 4: [18, 19] }],
  ['Monday to Friday after 7 pm', { 1: [19, 20], 2: [19, 20], 3: [19, 20], 4: [19, 20], 5: [19, 20] }],
  ['Saturday morning and Sunday afternoon', { 6: [7, 11], 0: [12, 16] }],
  ['Saturday 11 to 1 pm', { 6: [11, 12] }],
  ['Friday 9 am to 12 pm', { 5: [9, 11] }],
  ['Friday 10 pm to 12 am', { 5: [22, 23] }],
  ['Wednesday at 5 pm', { 3: [17, 17] }],
  ['Sunday 9 to 11', { 0: [9, 10] }],
  ['I can teach guitar and yoga and I am free on Sunday mornings', { 0: [7, 11] }],
  ['main weekend ko shaam ko free hoon', { 0: evening, 6: evening }],
  ['somvaar shaam 6 se 8 baje', { 1: [18, 19] }],
  ['shanivaar subah aur ravivaar dopahar', { 6: [7, 11], 0: [12, 16] }],
  ['budhvaar ko shaam chhe baje ke baad', { 3: [18, 20] }],
  ['Monday se Friday raat ko', { 1: [20, 22], 2: [20, 22], 3: [20, 22], 4: [20, 22], 5: [20, 22] }],
  ['वीकेंड की शाम को', { 0: evening, 6: evening }],
  ['सोमवार शाम 6 से 8 बजे', { 1: [18, 19] }],
  ['सोमवार को शाम छह से आठ बजे तक', { 1: [18, 19] }],
  ['शनिवार सुबह और रविवार दोपहर', { 6: [7, 11], 0: [12, 16] }],
  ['मंगलवार सुबह ९ से ११ बजे', { 2: [9, 10] }],
];
for (const [sentence, expected] of cases) {
  test(sentence, () => {
    const days = {};
    const { slots, needs } = hearTimes(sentence);
    for (const { day, hour } of slots) (days[day] ??= []).push(hour);
    const wanted = Object.fromEntries(Object.entries(expected).map(([day, [from, to]]) => [day, Array.from({ length: to - from + 1 }, (_, i) => from + i)]));
    assert.deepEqual(days, wanted);
    assert.equal(needs, null);
  });
}

test('half an answer is asked back and never guessed', () => {
  assert.deepEqual(hearTimes('I am free on weekends'), { slots: [], needs: 'time' });
  assert.deepEqual(hearTimes('shaam ko free hoon'), { slots: [], needs: 'day' });
  assert.deepEqual(hearTimes('I can teach guitar, I have played for 2 years'), { slots: [], needs: null });
  assert.deepEqual(hearTimes('mujhe do cheezein aati hain'), { slots: [], needs: null });
});
