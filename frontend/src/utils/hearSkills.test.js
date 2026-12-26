import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hearSkills } from './hearSkills.js';

const cases = [
  ['I can teach guitar and I want to learn cooking', 'Guitar', 'Indian Cooking'],
  ['mujhe guitar aata hai, cooking seekhni hai', 'Guitar', 'Indian Cooking'],
  ['मुझे गिटार आता है, कुकिंग सीखनी है', 'Guitar', 'Indian Cooking'],
  ['मुझे गिटार बजाना आता है और मैं खाना बनाना सीखना चाहती हूँ', 'Guitar', 'Indian Cooking'],
  ['मैं योग सिखा सकती हूँ और फ़ोटोग्राफ़ी सीखनी है', 'Yoga', 'Photography'],
  ['मुझे अंग्रेज़ी नहीं आती, हिंदी आती है', 'Hindi', 'Spoken English'],
  ['मुझे पाइथन सिखा दो, मैं डांस सिखा सकता हूं', 'Dance', 'Python'],
  ['I want to learn how to do cooking and I can teach guitar', 'Guitar', 'Indian Cooking'],
  ['I want to teach yoga and learn French', 'Yoga', 'French'],
  ['Teach me Python, I know Excel', 'Excel', 'Python'],
  ["I'm good at singing but I don't know photography", 'Singing', 'Photography'],
  ['I love cooking so I can teach guitar and want to learn yoga', 'Guitar', 'Yoga'],
  ['Guitar I can teach, cooking I want to learn', 'Guitar', 'Indian Cooking'],
  ['main cooking seekhna chahti hoon aur guitar sikha sakti hoon', 'Guitar', 'Indian Cooking'],
  ['mujhe cooking seekhni hai aur main guitar bajana sikha sakti hoon', 'Guitar', 'Indian Cooking'],
  ['mujhe aata hai guitar aur seekhni hai cooking', 'Guitar', 'Indian Cooking'],
  ['mujhe guitar aata hai cooking sikhani hai', 'Guitar', 'Indian Cooking'],
  ['main yoga sikhana chahti hoon', 'Yoga', null],
  ['mujhe guitar ata hai cooking nahi aati', 'Guitar', 'Indian Cooking'],
  ['koi mujhe web development sikhaye, main baking sikhati hoon', 'Baking', 'Web Development'],
  ['I can teach guitar, cooking seekhni hai', 'Guitar', 'Indian Cooking'],
  ['guitar aata hai and I want to learn cooking', 'Guitar', 'Indian Cooking'],
  ['I can teach web designing and I want to learn graphic design', 'Web Development', 'Graphic Design'],
  ['I teach spoken English and want public speaking', 'Spoken English', 'Public Speaking'],
  ['I want to learn baking', null, 'Baking'],
  ['I teach guitar and I want to learn guitar', 'Guitar', null],
  ['mujhe khana banana aata hai aur gaana seekhna hai', 'Indian Cooking', 'Singing'],
  ['guitar cooking', null, null],
  ['hello how are you', null, null],
  ['', null, null],
];

for (const [sentence, teach, want] of cases) {
  test(sentence || '(nothing)', () => {
    const answer = hearSkills(sentence);
    assert.deepEqual([answer.teach, answer.want], [teach, want]);
  });
}

test('skills without a clear role are still reported', () => {
  assert.deepEqual(hearSkills('guitar cooking').heard, ['Guitar', 'Indian Cooking']);
});

for (const [sentence, teach, want] of [
  ['I can teach Java and I want to learn C++', 'Java', 'C++'],
  ['mujhe JavaScript aata hai, machine learning seekhni hai', 'JavaScript', 'Machine Learning'],
  ['I know SQL and want to learn UI/UX design', 'SQL', 'UI/UX Design'],
  ['I want to learn AI and I can teach guitar', 'Guitar', 'Machine Learning'],
  ['मुझे जावा आता है, डेटा साइंस सीखनी है', 'Java', 'Data Science'],
  ['I teach DSA and want to learn app development', 'Data Structures', 'App Development'],
]) {
  test(sentence, () => {
    const answer = hearSkills(sentence);
    assert.deepEqual([answer.teach, answer.want], [teach, want]);
  });
}
