import assert from 'node:assert/strict';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import { asha, setupApi } from './helpers.js';

const ctx = setupApi();
const { post, me } = ctx;

test('missing, tampered and expired tokens are refused', async () => {
  const { cookie } = await post('/api/auth/register', asha);
  const { id } = (await me(cookie)).json.user;
  const sign = (secret, options) => `sc_token=${jwt.sign({}, secret, { subject: id, ...options })}`;

  assert.equal((await me()).status, 401);
  assert.equal((await me(sign('another-secret'))).status, 401);
  assert.equal((await me(sign(process.env.JWT_SECRET, { expiresIn: -10 }))).status, 401);
  assert.equal((await me(sign(process.env.JWT_SECRET))).status, 200);
});

test('a blocked user is locked out immediately', async () => {
  const { cookie } = await post('/api/auth/register', asha);
  await ctx.User.updateOne({ email: asha.email }, { isBlocked: true });
  assert.equal((await me(cookie)).status, 403);
  assert.equal((await post('/api/auth/login', { email: asha.email, password: asha.password })).status, 403);
});

test('login is rate limited after 10 failures', async () => {
  const bad = { email: asha.email, password: 'wrong-password' };
  for (let i = 0; i < 10; i++) assert.equal((await post('/api/auth/login', bad)).status, 401);
  assert.equal((await post('/api/auth/login', bad)).status, 429);
});

test('changing the IP address does not avoid the limit for one account', async () => {
  const { createApp } = await import('../src/app.js');
  const app = createApp();
  app.set('trust proxy', 1); // so each request below can claim its own address
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  let n = 0;
  const login = async (email, password) => {
    const res = await fetch(`http://localhost:${server.address().port}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': `203.0.113.${++n}` },
      body: JSON.stringify({ email, password }),
    });
    return res.status;
  };
  try {
    await post('/api/auth/register', asha);
    for (let i = 0; i < 25; i++) assert.equal(await login(asha.email, asha.password), 200); // successes do not count
    for (let i = 0; i < 20; i++) assert.equal(await login(asha.email, 'wrong-password'), 401);
    assert.equal(await login(asha.email.toUpperCase(), 'wrong-password'), 429);
    assert.equal(await login('someone@else.test', 'wrong-password'), 401); // others are not affected
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

test('public and JSON views of a user hide private fields', async () => {
  await post('/api/auth/register', asha);
  const user = await ctx.User.findOne().select('+passwordHash');
  for (const view of [user.toPublic(), user.toJSON()]) {
    assert.equal(view.email, undefined);
    assert.equal(view.passwordHash, undefined);
  }
  assert.equal(user.toPublic().credits, undefined);
});
