import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hearProfile } from './hearSkills.js';

const cases = [
  ['I can teach guitar and Python and I want to learn yoga, cooking and French', ['Guitar', 'Python'], ['Yoga', 'Indian Cooking', 'French'], []],
  ['I teach photography, drawing. I want to learn baking and dance. I speak Hindi and English', ['Photography', 'Drawing'], ['Baking', 'Dance'], ['Hindi', 'English']],
  ['I speak Tamil, Telugu and English', [], [], ['Tamil', 'Telugu', 'English']],
  ['I can teach Hindi and I know English and Marathi', ['Hindi'], [], ['English', 'Marathi']],
  ['I want to learn English and I speak Gujarati', [], ['Spoken English'], ['Gujarati']],
  ['I am free on weekends', [], [], []],
  ['mujhe guitar aur singing aati hai, yoga aur cooking seekhni hai', ['Guitar', 'Singing'], ['Yoga', 'Indian Cooking'], []],
  ['main python aur excel sikha sakta hoon aur mujhe dance aur gardening seekhna hai, main hindi aur punjabi bolta hoon', ['Python', 'Excel'], ['Dance', 'Gardening'], ['Hindi', 'Punjabi']],
  ['mujhe hindi aur english aati hai', [], [], ['Hindi', 'English']],
  ['main hindi sikha sakti hoon', ['Hindi'], [], []],
  ['मैं गिटार और पाइथन सिखा सकता हूँ और मुझे योग और कुकिंग सीखनी है', ['Guitar', 'Python'], ['Yoga', 'Indian Cooking'], []],
  ['मुझे फ़ोटोग्राफ़ी और एक्सेल आती है, डांस सीखना है, मैं हिंदी और मराठी बोलती हूँ', ['Photography', 'Excel'], ['Dance'], ['Hindi', 'Marathi']],
  ['मुझे हिंदी और अंग्रेज़ी आती है', [], [], ['Hindi', 'English']],
];
for (const [sentence, teaches, wants, languages] of cases) {
  test(sentence, () => {
    const heard = hearProfile(sentence);
    assert.deepEqual({ teaches: heard.teaches, wants: heard.wants, languages: heard.languages }, { teaches, wants, languages });
  });
}

test('a skill without a role is reported and not guessed', () => {
  assert.deepEqual(hearProfile('guitar and yoga'), { teaches: [], wants: [], languages: [], unclear: ['Guitar', 'Yoga'] });
  assert.deepEqual(hearProfile(''), { teaches: [], wants: [], languages: [], unclear: [] });
});
