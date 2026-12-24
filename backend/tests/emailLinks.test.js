import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asha, setupApi } from './helpers.js';

const ctx = setupApi();
const { get, me, post } = ctx;
const tokenIn = (mail) => mail.match(/#token=([\w-]{43})\n/)[1];
const forgot = (email) => post('/api/auth/forgot-password', { email });
const reset = (token, password = 'brand-new-pass') => post('/api/auth/reset-password', { token, password });
const verify = (token) => post('/api/auth/verify-email', { token });
const ageLinks = (field, ms) => ctx.models.EmailToken.updateMany({}, { [field]: new Date(Date.now() - ms) });

test('a new account must confirm its email before meeting others', async () => {
  const { cookie, json } = await post('/api/auth/register', asha);
  assert.equal(json.user.emailVerified, false);
  const other = await ctx.member('Bina');
  const id = other.id;
  const calls = [['/api/swaps', { members: [id], skills: [id, id] }], ['/api/swaps/credit', { teacher: id, skill: id }], [`/api/swaps/${id}/accept`], ['/api/sessions', {}]];
  for (const [path, body] of calls) assert.equal((await post(path, body, cookie)).status, 403, path);

  const token = tokenIn(await ctx.nextMail(asha.email));
  assert.equal((await verify(token)).status, 200);
  assert.equal((await me(cookie)).json.user.emailVerified, true);
  assert.equal((await verify(token)).status, 400); // works once
  assert.notEqual((await post('/api/swaps/credit', { teacher: id, skill: id }, cookie)).status, 403);
  assert.equal((await post('/api/auth/resend-verification', undefined, cookie)).status, 409);
});

test('unconfirmed members are hidden from others', async () => {
  const { json } = await post('/api/auth/register', asha);
  const skill = '0'.repeat(24);
  await ctx.User.updateOne({ _id: json.user.id }, { teaches: [skill] });
  const bina = await ctx.member('Bina');
  assert.deepEqual((await bina.get(`/api/teachers?skill=${skill}`)).json.teachers, []);
  await ctx.User.updateOne({ _id: json.user.id }, { emailVerified: true });
  assert.equal((await bina.get(`/api/teachers?skill=${skill}`)).json.teachers.length, 1);
});

test('resending waits a minute and replaces the old link', async () => {
  const { cookie } = await post('/api/auth/register', asha);
  const first = tokenIn(await ctx.nextMail(asha.email));
  const resend = () => post('/api/auth/resend-verification', undefined, cookie);
  assert.equal((await resend()).status, 429);
  await ageLinks('createdAt', 61_000);
  assert.equal((await resend()).status, 200);
  const second = tokenIn(await ctx.nextMail(asha.email));
  assert.equal((await verify(first)).status, 400);
  assert.equal((await verify(second)).status, 200);
  assert.equal((await post('/api/auth/resend-verification')).status, 401);
});

test('resetting changes the password, logs out every device and works once', async () => {
  const { cookie } = await post('/api/auth/register', asha);
  await ctx.nextMail(asha.email);
  assert.equal((await forgot(asha.email)).status, 200);
  const token = tokenIn(await ctx.nextMail(asha.email));
  assert.equal((await reset(token, 'short')).status, 400); // does not use up the link

  const results = await Promise.all([reset(token), reset(token, 'another-pass-1')]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  assert.equal((await me(cookie)).status, 401);
  assert.equal((await post('/api/auth/login', { email: asha.email, password: asha.password })).status, 401);

  const password = results[0].status === 200 ? 'brand-new-pass' : 'another-pass-1';
  const login = await post('/api/auth/login', { email: asha.email, password });
  assert.equal(login.status, 200);
  assert.equal(login.json.user.emailVerified, true); // the link proved the address
  assert.equal((await me(login.cookie)).status, 200);
});

test('forgot password never reveals who is registered', async () => {
  await ctx.member('Bina');
  const blocked = await ctx.member('Chand');
  await ctx.User.updateOne({ _id: blocked.id }, { isBlocked: true });
  const answers = [await forgot('bina@example.com'), await forgot('ghost@example.com'), await forgot('chand@example.com')];
  assert.deepEqual(answers.map((r) => [r.status, r.text]), Array(3).fill([200, '{"ok":true}']));
  await ctx.nextMail('bina@example.com');
  await forgot('bina@example.com'); // within a minute: no second email
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(ctx.mails.length, 0);
});

test('expired, wrong-type and stored values are not usable', async () => {
  await post('/api/auth/register', asha);
  const verifyToken = tokenIn(await ctx.nextMail(asha.email));
  assert.equal((await reset(verifyToken)).status, 400);
  const stored = await ctx.models.EmailToken.findOne();
  assert.notEqual(stored.tokenHash, verifyToken);
  assert.equal((await verify(stored.tokenHash)).status, 400);
  assert.equal((await verify({ $ne: '' })).status, 400);
  await ageLinks('expiresAt', 1000);
  assert.equal((await verify(verifyToken)).status, 400);
});

test('asking again and again is rate limited', async () => {
  for (let i = 0; i < 15; i++) await forgot(`ghost${i}@example.com`);
  assert.equal((await forgot('ghost@example.com')).status, 429);
  assert.equal((await get('/api/health')).status, 200);
});
