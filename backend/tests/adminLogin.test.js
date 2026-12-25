import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import bcrypt from 'bcrypt';
import { setupApi } from './helpers.js';

const password = 'right-password';
const passwordHash = bcrypt.hashSync(password, 4);
const ctx = setupApi();
beforeEach(async () => {
  await ctx.member('Boss', { role: 'admin', passwordHash });
  await ctx.member('Asha', { passwordHash });
});
const adminLogin = (email, word = password) => ctx.post('/api/admin/login', { email, password: word });
const memberLogin = (email) => ctx.post('/api/auth/login', { email, password });

test('the admin login has its own cookie and opens only the admin API', async () => {
  const { status, setCookie, cookie, json } = await adminLogin('boss@example.com');
  assert.equal(status, 200);
  assert.deepEqual(json, { admin: { name: 'Boss Test' } });
  assert.match(setCookie, /^sc_admin=.+Path=\/api\/admin;.*HttpOnly;.*SameSite=Strict/);
  assert.equal((await ctx.get('/api/admin/overview', cookie)).status, 200);
  assert.equal((await ctx.get('/api/admin/me', cookie)).json.admin.name, 'Boss Test');
  assert.equal((await ctx.me(cookie)).status, 401);
  assert.equal((await ctx.me(cookie.replace('sc_admin', 'sc_token'))).status, 401);
});

test('a member login never opens the admin API, not even for an admin', async () => {
  const { status, cookie } = await memberLogin('boss@example.com');
  assert.equal(status, 200);
  assert.equal((await ctx.get('/api/admin/users', cookie)).status, 401);
  assert.equal((await ctx.get('/api/admin/users', cookie.replace('sc_token', 'sc_admin'))).status, 401);
});

test('a non-admin gets the same answer as for a wrong password', async () => {
  const wrong = await adminLogin('boss@example.com', 'not-the-password');
  assert.equal(wrong.status, 401);
  for (const res of [await adminLogin('asha@example.com'), await adminLogin('nobody@example.com')]) {
    assert.deepEqual([res.status, res.text, res.cookie], [wrong.status, wrong.text, undefined]);
  }
  await ctx.User.updateOne({ email: 'boss@example.com' }, { isBlocked: true });
  assert.equal((await adminLogin('boss@example.com')).text, wrong.text);
});

test('admin rights are checked on every request, and logging out clears the cookie', async () => {
  const { cookie } = await adminLogin('boss@example.com');
  assert.equal((await ctx.post('/api/admin/logout', {}, cookie)).cookie, 'sc_admin=');
  await ctx.User.updateOne({ email: 'boss@example.com' }, { role: 'user' });
  assert.equal((await ctx.get('/api/admin/users', cookie)).status, 401);
  assert.deepEqual((await ctx.get('/api/admin/me?optional')).json, { admin: null });
});

test('wrong admin passwords are limited', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await adminLogin('boss@example.com', 'wrong-one')).status, 401);
  assert.equal((await adminLogin('boss@example.com')).status, 429);
});

test('the overview counts real members only', async () => {
  await ctx.member('Demo', { isDemo: true });
  const { cookie } = await adminLogin('boss@example.com');
  const { json } = await ctx.get('/api/admin/overview', cookie);
  assert.deepEqual([json.members, json.newMembers, json.openReports, json.activeSwaps], [1, 1, 0, 0]);
});
