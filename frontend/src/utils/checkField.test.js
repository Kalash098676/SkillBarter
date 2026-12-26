import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkField, checkFields } from './checkField.js';

const email = { name: 'email', label: 'Email', type: 'email' };
const fresh = { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password' };
const old = { ...fresh, autoComplete: 'current-password' };

test('email addresses', () => {
  for (const good of ['a@b.co', ' tara.bose+skill@mail.example.com ']) assert.equal(checkField(email, good), '', good);
  for (const bad of ['tara', 'tara@', 'tara@mail', '@mail.com', 'ta ra@mail.com']) assert.equal(checkField(email, bad), 'Enter a valid email', bad);
});

test('a new password has a length, an old one only has to be there', () => {
  assert.match(checkField(fresh, '1234567'), /at least 8/);
  assert.equal(checkField(fresh, '12345678'), '');
  assert.equal(checkField(fresh, 'क'.repeat(25)), 'Password is too long'); // 75 bytes
  assert.equal(checkField(old, '123'), '');
  assert.equal(checkField(old, ''), 'Enter your password');
});

test('only the fields with a problem are named', () => {
  assert.deepEqual(checkFields([email, fresh], { email: 'a@b.co', password: 'short' }), { password: 'Password needs at least 8 characters' });
});
