// Both people use the app in Safari's engine at iPhone size, with taps.
import { createRequire } from 'node:module';
import { PAGES, PASSWORD, U, WIDE, mailTo, report, startApp } from './app.mjs';

const { webkit, chromium, devices } = createRequire(`${process.env.TOOLS ?? process.cwd()}/`)(process.env.LIB ?? 'playwright');
const r = report('Member pages in Safari engine at iPhone size');
const app = await startApp();
const b = process.env.ENGINE === 'chrome' ? await chromium.launch({ channel: 'chrome' }) : await webkit.launch();
r.info(`engine ${b.version()}`);
const errors = [];
let step = 'start';
async function phone(name) {
  const p = await (await b.newContext({ ...devices[name] })).newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => errors.push(`${p.url()} ${e}`));
  p.on('console', (m) => m.type() === 'error' && errors.push(`${p.url()} ${m.text().slice(0, 150)}`));
  return p;
}
try {
  const [s, t] = await Promise.all([phone('iPhone SE'), phone('iPhone 15')]);
  const go = async (p, path) => { await p.goto(U + path); await p.locator('h1').first().waitFor(); };
  const tap = (where, name) => where.getByRole('button', { name, exact: true }).first().tap();
  step = 'sign up'; const ME = 'sahil@example.com'; await go(s, 'register');
  for (const [label, text] of [['Name', 'Sahil Rao'], ['Email', ME], ['City', 'Agra'], ['Password', PASSWORD]]) await s.getByLabel(label, { exact: true }).fill(text);
  await s.locator('button[type=submit]').tap(); await s.waitForURL('**/verify-email');
  await s.getByLabel('Code', { exact: true }).fill((await mailTo(ME, /your code to confirm/i)).text.match(/\d{6}/)[0]); await s.getByText('Email confirmed').waitFor(); await s.getByRole('link', { name: 'Continue' }).tap(); await s.waitForURL('**/dashboard'); r.ok(true, 'sign up and email code');
  step = 'log in'; await go(t, 'login'); await t.getByLabel('Email').fill('tara@example.com'); await t.getByLabel('Password', { exact: true }).fill(PASSWORD); await t.locator('button[type=submit]').tap(); await t.waitForURL('**/dashboard'); r.ok(true, 'log in');
  step = 'profile'; await go(s, 'profile'); const part = (title) => s.locator('section', { has: s.getByRole('heading', { name: title, exact: true }) }).last();
  await tap(s, 'Next'); await tap(part('I can teach'), 'French'); await tap(s, 'Next'); await tap(part('I want to learn'), 'Gardening'); await tap(s, 'Next'); await tap(part('Languages'), 'Hindi'); for (const hour of ['6 pm', '7 pm', '8 pm']) await tap(s, hour);
  await tap(s, 'Save profile'); await s.waitForURL('**/matches'); r.ok(true, 'profile saved');
  step = 'request'; await tap(s.locator('article', { hasText: 'Tara Bose' }).first(), 'Request this swap'); await s.getByText('Request sent').waitFor(); r.ok(true, 'request sent');
  step = 'accept'; await go(t, 'swaps'); await tap(t, 'Accept'); await t.getByText('Booked for').first().waitFor(); r.ok(true, 'accepted, classes booked');
  step = 'chat'; await Promise.all([s, t].map((p) => go(p, 'chats'))); await Promise.all([s, t].map((p) => p.locator('main a[href*="/chats/"]').first().tap()));
  await s.getByLabel('Message', { exact: true }).fill('Hello from an iPhone'); await tap(s, 'Send'); await t.getByRole('log').getByText('Hello from an iPhone').waitFor(); r.ok(true, 'chat message reaches the other person');
  step = 'pages'; const bad = [];
  for (const page of PAGES) await Promise.all([s, t].map(async (p) => { await go(p, page); await p.waitForTimeout(700); if (await p.evaluate(WIDE) > 0) bad.push(`${page} scrolls sideways`); if (await p.locator('[role=alert]').count()) bad.push(`${page} shows an alert`); }));
  r.ok(bad.length === 0, `${PAGES.length} member pages on two phone sizes ${bad.join('; ')}`);
  step = 'finish class'; await app.endClasses(); await go(s, 'classes'); await tap(s, 'Mark complete');
  step = 'review'; await s.locator('label', { has: s.locator('input[value="5"]') }).tap(); await tap(s, 'Send review'); await s.waitForTimeout(1200); r.ok(await app.models.Review.countDocuments() === 1, 'class completed and review sent');
  step = 'log out'; await go(t, 'dashboard'); await tap(t, 'Log out'); await t.waitForTimeout(1200); await t.goto(`${U}dashboard`); await t.waitForURL('**/login**'); r.ok(true, 'log out');
} catch (error) { r.ok(false, `${step}: ${String(error.message).slice(0, 350)}`); }
r.ok(errors.length === 0, `no errors in the console ${[...new Set(errors)].slice(0, 4).join(' | ')}`);
await b.close();
await app.stop();
process.exit(r.end());
