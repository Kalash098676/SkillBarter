import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findSkills } from './findSkills.js';

const skills = [['Python', 'Tech'], ['Photography', 'Creative'], ['Keyboard', 'Music'], ['Guitar', 'Music'], ['Pottery', 'Creative'], ['Hindi', 'Languages']]
  .map(([name, category]) => ({ name, category }));
const cases = [
  ['Find someone who teaches Python', ['Python']],
  ['koi guitar sikhane wala', ['Guitar']],
  ['मुझे फ़ोटोग्राफ़ी सीखनी है', ['Photography']],
  ['piano', ['Keyboard']],
  ['pyth', ['Python']],
  ['someone for pottery please', ['Pottery']], // added by an admin, so not in the word list
  ['po', ['Pottery']],
  ['music', ['Keyboard', 'Guitar']],
  ['p', []],
  ['juggling', []],
  ['', []],
];
for (const [text, names] of cases) {
  test(text || '(nothing)', () => assert.deepEqual(findSkills(text, skills).map((skill) => skill.name), names));
}
