// One member goes through the app in real Safari. The other person answers
// through the API, because only one Safari can be driven at a time.
import { createRequire } from 'node:module';
import { PAGES, PASSWORD, U, WIDE, mailTo, report, requests, startApp, wait } from './app.mjs';

const need = createRequire(`${process.env.TOOLS ?? process.cwd()}/`);
const { Builder, By, until } = need('selenium-webdriver');
const r = report('Member pages in real Safari');
const app = await startApp();
const ME = 'sahil@example.com';
let d;
const extra = [];
const chrome = async () => {
  const { Options } = need('selenium-webdriver/chrome.js');
  const one = await new Builder().forBrowser('chrome').setChromeOptions(new Options().addArguments('--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--window-size=1000,700')).build();
  extra.push(one);
  return one;
};
// Runs in the call page. Before the call starts, Jitsi has no conference to ask.
const STATE = `
  const text = document.body.innerText.replace(/\\s*\\n+\\s*/g, ' | ').slice(0, 160);
  const videos = [...document.querySelectorAll('video')].filter((v) => v.videoWidth > 0 && v.currentTime > 0).length;
  const button = document.querySelector('[data-testid="prejoin.joinMeeting"]');
  const base = { videos, waiting: Boolean(button), text };
  try { return { ...base, people: APP.conference.membersCount }; } catch { return { ...base, people: 0 }; }`;
async function enter(who, name) {
  const at = By.css('[data-testid="prejoin.joinMeeting"]');
  await who.wait(until.elementLocated(at), 30000);
  await wait(4000); // the page is drawn again when the camera is ready
  // Jitsi can draw the name box again while the test types. Then use the new box.
  for (let i = 1; ; i += 1) {
    try {
      const box = await who.findElement(By.css('input[type=text]'));
      await box.click(); await box.clear(); await box.sendKeys(name); break;
    } catch (error) { if (i === 4) throw error; await wait(1000); }
  }
  await wait(500);
  for (let i = 1; i <= 4; i += 1) {
    const [go] = await who.findElements(at);
    if (!go) return i - 1;
    if (await go.isEnabled()) await go.click().catch(() => {});
    await wait(4000);
  }
  return 4;
}
async function call(title, one, link) {
  try {
    const two = await chrome();
    await Promise.all([one.get(link), two.get(link)]);
    const tries = await Promise.all([enter(one, 'Example student'), enter(two, 'Example teacher')]);
    let now;
    for (let i = 0; i < 10; i += 1) {
      now = await Promise.all([one, two].map((who) => who.executeScript(STATE)));
      if (now.every((side) => side.people >= 2 && side.videos >= 2)) break;
      await wait(2500);
    }
    const isFine = now.every((side) => side.people >= 2 && side.videos >= 2);
    r.info(`call, ${title}: ${isFine ? 'connected' : 'not connected'}, people ${now.map((side) => side.people)}, videos ${now.map((side) => side.videos)}, clicks on Join ${tries}`);
    if (!isFine) for (const side of now) r.info(`${title}: ${side.waiting ? 'still before the call' : 'in the call'}, page: ${side.text}`);
    return isFine;
  } catch (error) { r.info(`call, ${title}: ${String(error.message).slice(0, 250)}`); return false; }
}
let step = 'start';
try {
  d = process.env.BROWSER === 'chrome' ? await chrome() : await new Builder().forBrowser('safari').build(); // Chrome: to try this script elsewhere
  const js = (code) => d.executeScript(code);
  const find = (path) => d.wait(until.elementLocated(By.xpath(path)), 15000);
  // Visible text, wherever it stands in the page.
  const see = (text) => d.wait(() => d.executeScript('return document.body.innerText.includes(arguments[0])', text).catch(() => false), 15000, `did not see "${text}"`);
  const press = async (path) => { const el = await find(path); await js(`document.documentElement.style.scrollBehavior = 'auto'`); await d.executeScript('arguments[0].scrollIntoView({ block: "center" })', el); await wait(250); await d.wait(until.elementIsEnabled(el), 8000); await el.click(); };
  const button = (name) => `//button[normalize-space()='${name}']`;
  const field = (label) => `//label[.//*[normalize-space()='${label}'] or normalize-space()='${label}']//input | //input[@id=//label[normalize-space()='${label}']/@for]`;
  // Safari's driver sometimes loses a letter. "Shil" for "Sahil" made this test
  // fail, so every field is read back and typed again if needed.
  const type = async (label, text, name) => {
    const input = await find(field(label));
    for (let tries = 1; ; tries += 1) {
      await input.sendKeys(text);
      const typed = await input.getAttribute('value');
      if (typed === text) return;
      r.info(`${name}: ${label} got ${typed.length} of ${text.length} letters`);
      if (tries === 4) throw new Error(`could not type into ${label}`);
      await input.clear();
    }
  };
  const open = async (path) => { await d.get(U + path); await find('//h1'); };
  const at = (path) => d.wait(until.urlContains(path), 15000);
  r.info(`Safari ${(await d.getCapabilities()).getBrowserVersion()}`);
  await d.manage().window().setRect({ width: 1280, height: 860, x: 0, y: 0 });

  step = 'sign up'; await open('register');
  for (const [label, text] of [['Name', 'Sahil Rao'], ['Email', ME], ['City', 'Agra'], ['Password', PASSWORD]]) await type(label, text, step);
  await press("//button[@type='submit']"); await at('/verify-email'); r.ok(true, 'sign up asks for the code');
  step = 'confirm email'; await (await find(field('Code'))).sendKeys((await mailTo(ME, /your code to confirm/i)).text.match(/\d{6}/)[0]);
  await see('Email confirmed'); await press("//a[normalize-space()='Continue']"); await at('/dashboard'); r.ok(true, 'email code confirms the account');

  step = 'profile'; await open('profile');
  const section = (title) => `//section[.//h2[normalize-space()='${title}']]`;
  await press(button('Next')); await press(`${section('I can teach')}${button('French')}`); await press(button('Next')); await press(`${section('I want to learn')}${button('Gardening')}`);
  await press(button('Next')); await press(`${section('Languages')}${button('Hindi')}`); for (const hour of ['6 pm', '7 pm', '8 pm']) await press(button(hour));
  await press(button('Save profile')); await at('/matches'); r.ok(true, 'profile saves and opens the matches');

  step = 'request'; await press(`//article[contains(., 'Tara Bose')]${button('Request this swap')}`); await see('Request sent');
  await mailTo('tara@example.com', /Accept or decline/); r.ok(true, 'swap request sent, with an email');
  step = 'accept'; const swap = await app.models.Swap.findOne(); await app.tara('POST', `swaps/${swap._id}/accept`);
  await mailTo(ME, /See your classes/); await open('swaps'); await see('Booked for'); r.ok(true, 'accepted swap shows the booked classes');

  step = 'classes'; await open('classes'); const card = `//article[contains(., 'Gardening')]`; const join = `${card}//a[normalize-space()='Join video call']`;
  const link = await (await find(`${card}//a[normalize-space()='Video link']`)).getAttribute('href'); r.ok(link.startsWith('https://meet.ffmuc.net/'), 'class card has the call link');
  await press(`${card}//button[@aria-haspopup='menu']`); await press(`${card}${button('Change time')}`); await find(`${card}//*[@role='group']`); r.ok(true, 'change time opens from the menu');

  step = 'chat'; await open('chats'); await press(`//main//a[contains(@href, '/chats/')]`);
  const box = await find(`//textarea[@aria-label='Message']`); await box.sendKeys('Hello from Safari\n'); await see('Hello from Safari');
  r.ok(await app.models.Message.countDocuments({ text: 'Hello from Safari' }) === 1, 'chat message sent with Enter');
  const me = await app.models.User.findOne({ email: ME }); await app.tara('POST', `chats/${me._id}`, { text: 'Hello back' }); await see('Hello back'); r.ok(true, 'answer appears without a reload');

  for (const width of [1280, 600]) {
    step = `pages ${width}`; await d.manage().window().setRect({ width, height: 860, x: 0, y: 0 }); const bad = [];
    for (const page of PAGES) {
      await open(page); await js(`window.__e = []; addEventListener('error', (e) => __e.push(String(e.message)))`); await wait(900);
      if (await js(`return ${WIDE}`) > 0) bad.push(`${page} scrolls sideways`);
      const errors = await js('return window.__e'); if (errors.length) bad.push(`${page} ${errors}`);
      if (await js(`return document.querySelectorAll('[role=alert]').length`)) bad.push(`${page} shows an alert`);
    }
    r.ok(bad.length === 0, `${width}: ${PAGES.length} member pages ${bad.join('; ')}`);
  }

  await d.manage().window().setRect({ width: 1280, height: 860, x: 0, y: 0 });
  step = 'call tab'; await app.models.Session.updateMany({}, { startTime: new Date(Date.now() + 10 * 60_000) }); await open('classes'); await see('No login needed'); const home = await d.getWindowHandle(); await press(join);
  await d.wait(async () => (await d.getAllWindowHandles()).length === 2, 10000); r.ok(true, 'Join video call is there 10 minutes before the class, and opens a new tab');
  await d.switchTo().window((await d.getAllWindowHandles()).find((one) => one !== home)); await d.close(); await d.switchTo().window(home);

  step = 'finish class'; await app.endClasses(); await open('classes'); await wait(1000);
  const form = `//label[.//input[@type='radio' and @value='5']]`;
  const shows = async () => (await js('return document.querySelector("main").innerText')).replace(/\s*\n+\s*/g, ' | ').slice(0, 260);
  const hasForm = () => d.wait(until.elementLocated(By.xpath(form)), 6000).then(() => true, () => false);
  await js(`window.__log = []; for (const type of ['pointerdown', 'click']) document.addEventListener(type, (e) => __log.push(type + ' ' + e.target.tagName + ' ' + e.target.innerText?.slice(0, 20)), true)`);
  await press(button('Mark complete')); let isOpen = await hasForm();
  if (!isOpen) {
    const status = async () => (await app.models.Session.find().select('status')).map((one) => one.status).join();
    r.info(`after Mark complete: classes ${await status()}; events ${JSON.stringify(await js('return window.__log'))}; page: ${await shows()}`);
    const again = await d.findElements(By.xpath(button('Mark complete')));
    if (again.length) { await d.executeScript('arguments[0].click()', again[0]); isOpen = await hasForm(); r.info(`second click from inside the page: form ${isOpen}, classes ${await status()}`); }
    else { await open('classes'); isOpen = await hasForm(); r.info(`after a reload: form ${isOpen}`); }
    r.ok(false, 'review form opens after the first click on Mark complete');
  }
  if (isOpen) {
    step = 'review'; await press(form); await press(button('Send review')); await wait(1500);
    r.ok(await app.models.Review.countDocuments() === 1, 'class completed and review sent');
  }

  step = 'log out'; await press(button('Log out')); await wait(1500); await d.get(`${U}dashboard`); await at('/login'); r.ok(true, 'log out, member pages are closed');
  step = 'log in';
  await d.wait(() => js(`return document.readyState === 'complete' && Boolean(document.querySelector('input[type=password]')) && document.getAnimations().every((one) => one.playState !== 'running' || one.effect.getTiming().iterations === Infinity)`), 5000).catch(() => r.info('log in: the page did not come to rest in 5 s'));
  // Counts what the page really gets, to tell a lost click from a refused login.
  const logIn = async (name) => {
    const from = requests.length;
    await js(`if (!window.__log) { for (const type of ['click', 'submit']) document.addEventListener(type, (e) => __log.push(type + ' ' + e.target.tagName), true);
      const real = window.fetch; window.fetch = async (...args) => { const res = await real(...args); __log.push(args[0] + ' ' + res.status); return res; }; } window.__log = [];`);
    for (const [label, text] of [['Email', ME], ['Password', PASSWORD]]) await type(label, text, name);
    await press("//button[@type='submit']");
    if (await at('/dashboard').then(() => true, () => false)) return true;
    const now = await js(`const button = document.querySelector('[type=submit]'); return { path: location.pathname, from: history.state?.usr?.from, letters: [...document.querySelectorAll('input')].map((one) => one.value.length), button: button && button.innerText + (button.disabled ? ' (off)' : ''), log: window.__log, page: document.body.innerText.replace(/\\s*\\n+\\s*/g, ' | ').slice(0, 200) }`).catch((error) => String(error.message));
    r.info(`${name}: ${JSON.stringify(now)}; server: ${requests.slice(from).join(', ') || 'nothing'}`);
    return false;
  };
  // This failed a few times here and never in Chrome, so do it several times, and
  // say what the page and the server did when it fails.
  const ROUNDS = 8; let stayed = 0;
  for (let round = 1; round <= ROUNDS; round += 1) {
    // Later rounds log out without loading the page again, and type at once.
    if (round > 1) { await press(button('Log out')); await at('/login'); }
    if (!(await logIn(`log in ${round}`))) {
      const again = await d.findElements(By.xpath("//button[@type='submit']")); if (again.length) await d.executeScript('arguments[0].click()', again[0]);
      r.info(`log in ${round}: a click from inside the page ${await at('/dashboard').then(() => 'works', () => 'does not help')}`);
      break;
    }
    const from = requests.length;
    await d.navigate().refresh();
    if (await see('Hi, Sahil').then(() => true, () => false)) { stayed += 1; continue; }
    const now = await js(`return { path: location.pathname, ready: document.readyState, reloaded: sessionStorage.getItem('skillcircle:reloaded'), files: performance.getEntriesByType('resource').map((one) => one.name.split('/').pop().slice(0, 24) + ' ' + (one.responseStatus ?? '')), html: document.getElementById('root')?.innerHTML.length, page: document.body.innerText.replace(/\\s*\\n+\\s*/g, ' | ').slice(0, 200) }`).catch((error) => String(error.message));
    r.info(`reload ${round}: ${JSON.stringify(now)}; server: ${requests.slice(from).join(', ') || 'nothing'}`);
    await d.navigate().refresh(); const isBack = await see('Hi, Sahil').then(() => true, () => false);
    r.info(`reload ${round}: a second reload ${isBack ? 'shows the dashboard' : 'does not help'}`);
    if (!isBack) break;
  }
  r.ok(stayed === ROUNDS, `log in again and stay logged in after a reload, ${stayed} of ${ROUNDS} times`);

  // Last, so that a problem there does not touch the rest: a real call between
  // this Safari and a Chrome, both with a test camera.
  // If two Chromes cannot connect here either, this computer is the reason, and
  // the test says nothing about Safari. That is a note, not a failure.
  step = 'call';
  if (await call('Safari and Chrome', d, link)) r.ok(true, 'video call connects');
  else if (await call('two Chromes, to compare', await chrome(), `${link}-compare`)) r.ok(false, 'video call connects between two Chromes, but not with Safari');
  else r.info('NOT TESTED: video calls. Two Chromes cannot connect on this computer either. Try a call on a real iPhone or Mac.');
} catch (error) { r.ok(false, `${step}: ${String(error.message).slice(0, 350)}`); }
await Promise.all([...new Set([d, ...extra])].map((one) => one?.quit().catch(() => {})));
await app.stop();
process.exit(r.end());
