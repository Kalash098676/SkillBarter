import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asha, setupApi } from './helpers.js';

const ctx = setupApi();
const { post, me } = ctx;

test('register creates a user, hashes the password and logs in', async () => {
  const res = await post('/api/auth/register', { ...asha, email: '  Asha@Example.com ' });
  assert.equal(res.status, 201);
  assert.equal(res.json.user.email, 'asha@example.com');
  assert.equal(res.json.user.credits, 2);
  assert.match(res.setCookie, /HttpOnly/i);
  assert.match(res.setCookie, /SameSite=Lax/i);
  assert.doesNotMatch(res.text, /passwordHash|longenough1/);

  const saved = await ctx.User.findOne().select('+passwordHash');
  assert.match(saved.passwordHash, /^\$2b\$12\$/);
  assert.equal((await me(res.cookie)).json.user.name, 'Asha Rao');
});

test('register cannot set role, credits or block status', async () => {
  const res = await post('/api/auth/register', { ...asha, role: 'admin', credits: 999, isBlocked: true });
  assert.equal(res.status, 201);
  const saved = await ctx.User.findOne();
  assert.deepEqual([saved.role, saved.credits, saved.isBlocked], ['user', 2, false]);
});

test('register reports invalid fields', async () => {
  const res = await post('/api/auth/register', { name: 'A', email: 'nope', password: 'short' });
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.json.error.fields).sort(), ['city', 'email', 'name', 'password']);
  assert.equal((await post('/api/auth/register', { ...asha, password: 'é'.repeat(40) })).status, 400);
});

test('one email can register only once, even at the same moment', async () => {
  const results = await Promise.all([post('/api/auth/register', asha), post('/api/auth/register', asha)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await ctx.User.countDocuments(), 1);
});

test('login gives the same answer for a wrong password and an unknown email', async () => {
  await post('/api/auth/register', asha);
  assert.equal((await post('/api/auth/login', { email: asha.email, password: asha.password })).status, 200);

  const wrong = await post('/api/auth/login', { email: asha.email, password: 'wrong-password' });
  const unknown = await post('/api/auth/login', { email: 'ghost@example.com', password: 'wrong-password' });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.text, unknown.text);
});

test('query objects and broken JSON are rejected', async () => {
  await post('/api/auth/register', asha);
  assert.equal((await post('/api/auth/login', { email: { $gt: '' }, password: { $gt: '' } })).status, 400);
  assert.equal((await post('/api/auth/login', '{broken')).status, 400);
});

test('logout clears the cookie', async () => {
  const { cookie } = await post('/api/auth/register', asha);
  const res = await post('/api/auth/logout', undefined, cookie);
  assert.equal(res.status, 204);
  assert.match(res.setCookie, /sc_token=;.*Expires=Thu, 01 Jan 1970/);
});

test('asking who is logged in is not an error for a guest, only with ?optional', async () => {
  const guest = await ctx.get('/api/auth/me?optional');
  assert.equal(guest.status, 200);
  assert.equal(guest.json.user, null);
  assert.equal((await ctx.get('/api/auth/me')).status, 401);
  assert.equal((await ctx.get('/api/auth/me?optional', 'sc_token=wrong')).status, 401);
});
