// One member goes through the app in real Safari. The other person answers
// through the API, because only one Safari can be driven at a time.
import { createRequire } from 'node:module';
import { PAGES, PASSWORD, U, WIDE, mailTo, report, startApp, wait } from './app.mjs';

const { Builder, By, until } = createRequire(`${process.env.TOOLS ?? process.cwd()}/`)('selenium-webdriver');
const r = report('Member pages in real Safari');
const app = await startApp();
const ME = 'sahil@example.com';
let d;
let friend;
let step = 'start';
try {
  d = await new Builder().forBrowser(process.env.BROWSER ?? 'safari').build();
  const js = (code) => d.executeScript(code);
  const find = (path) => d.wait(until.elementLocated(By.xpath(path)), 15000);
  // Visible text, wherever it stands in the page.
  const see = (text) => d.wait(() => d.executeScript('return document.body.innerText.includes(arguments[0])', text).catch(() => false), 15000, `did not see "${text}"`);
  const press = async (path) => { const el = await find(path); await js(`document.documentElement.style.scrollBehavior = 'auto'`); await d.executeScript('arguments[0].scrollIntoView({ block: "center" })', el); await wait(250); await d.wait(until.elementIsEnabled(el), 8000); await el.click(); };
  const button = (name) => `//button[normalize-space()='${name}']`;
  const field = (label) => `//label[.//*[normalize-space()='${label}'] or normalize-space()='${label}']//input | //input[@id=//label[normalize-space()='${label}']/@for]`;
  const open = async (path) => { await d.get(U + path); await find('//h1'); };
  const at = (path) => d.wait(until.urlContains(path), 15000);
  r.info(`Safari ${(await d.getCapabilities()).getBrowserVersion()}`);
  await d.manage().window().setRect({ width: 1280, height: 860, x: 0, y: 0 });

  step = 'sign up'; await open('register');
  for (const [label, text] of [['Name', 'Sahil Rao'], ['Email', ME], ['City', 'Agra'], ['Password', PASSWORD]]) await (await find(field(label))).sendKeys(text);
  await press("//button[@type='submit']"); await at('/dashboard'); r.ok(true, 'sign up opens the dashboard');
  step = 'confirm email'; await d.get((await mailTo(ME, /token=/)).text.match(/http:\S+token=\S+/)[0]);
  await press(button('Confirm email')); await see('Email confirmed'); r.ok(true, 'email link confirms the account');

  step = 'profile'; await open('profile');
  const section = (title) => `//section[.//h2[normalize-space()='${title}']]`;
  await press(`${section('I can teach')}${button('French')}`); await press(`${section('I want to learn')}${button('Gardening')}`);
  await press(`${section('Languages')}${button('Hindi')}`); for (const hour of ['6 pm', '7 pm', '8 pm']) await press(button(hour));
  await press(button('Save profile')); await at('/matches'); r.ok(true, 'profile saves and opens the matches');

  step = 'request'; await press(`//article[contains(., 'Tara Bose')]${button('Request this swap')}`); await see('Request sent');
  await mailTo('tara@example.com', /Accept or decline/); r.ok(true, 'swap request sent, with an email');
  step = 'accept'; const swap = await app.models.Swap.findOne(); await app.tara('POST', `swaps/${swap._id}/accept`);
  await mailTo(ME, /See your classes/); await open('swaps'); await see('Booked for'); r.ok(true, 'accepted swap shows the booked classes');

  step = 'classes'; await open('classes'); const join = `//article[contains(., 'Gardening')]//a[normalize-space()='Join video call']`;
  const link = await (await find(join)).getAttribute('href'); r.ok(link.startsWith('https://meet.ffmuc.net/'), 'class card has the call link'); await see('No login needed');
  await press(`//article[contains(., 'Gardening')]${button('Change time')}`); await find(`//article[contains(., 'Gardening')]//*[@role='group']`); r.ok(true, 'change time opens');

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

  // A real call: this Safari and a Chrome, both with a test camera.
  step = 'call'; await d.manage().window().setRect({ width: 1280, height: 860, x: 0, y: 0 });
  try {
    await open('classes'); const home = await d.getWindowHandle(); await press(join);
    await d.wait(async () => (await d.getAllWindowHandles()).length === 2, 10000); r.ok(true, 'Join video call opens a new tab');
    await d.switchTo().window((await d.getAllWindowHandles()).find((one) => one !== home));
    const chrome = createRequire(`${process.env.TOOLS ?? process.cwd()}/`)('selenium-webdriver/chrome.js');
    friend = await new Builder().forBrowser('chrome').setChromeOptions(new chrome.Options().addArguments('--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--window-size=1000,700')).build();
    await friend.get(link);
    const enter = async (who, name) => {
      const go = await who.wait(until.elementLocated(By.css('[data-testid="prejoin.joinMeeting"]')), 30000);
      await (await who.findElement(By.css('input[type=text]'))).sendKeys(name); await wait(3000); await go.click();
    };
    await Promise.all([enter(d, 'Example student'), enter(friend, 'Example teacher')]);
    const state = `return { joined: !!window.APP?.conference?._room && window.APP.conference.isJoined(), people: window.APP?.conference?._room ? window.APP.conference.membersCount : 0, videos: [...document.querySelectorAll('video')].filter((v) => v.videoWidth > 0 && v.currentTime > 0).length }`;
    let now;
    for (let i = 0; i < 12; i += 1) { await wait(2500); now = await Promise.all([d, friend].map((one) => one.executeScript(state))); if (now.every((one) => one.people >= 2 && one.videos >= 2)) break; }
    const isFine = now.every((one) => one.people >= 2 && one.videos >= 2);
    r.ok(isFine, `call between Safari and Chrome ${JSON.stringify(now)}`);
    if (!isFine) r.info(`Safari shows: ${(await js('return document.body.innerText')).replace(/\s*\n+\s*/g, ' | ').slice(0, 300)}`);
    await d.close(); await d.switchTo().window(home);
  } catch (error) { r.ok(false, `call: ${String(error.message).slice(0, 250)}`); const [first] = await d.getAllWindowHandles(); await d.switchTo().window(first); }

  step = 'finish class'; await app.endClasses(); await open('classes'); await press(button('Mark complete'));
  step = 'review'; await press(`//label[.//input[@type='radio' and @value='5']]`); await press(button('Send review')); await wait(1500);
  r.ok(await app.models.Review.countDocuments() === 1, 'class completed and review sent');
  step = 'log out'; await press(button('Log out')); await wait(1500); await d.get(`${U}dashboard`); await at('/login'); r.ok(true, 'log out, member pages are closed');
  step = 'log in'; await (await find(field('Email'))).sendKeys(ME); await (await find(field('Password'))).sendKeys(PASSWORD); await press("//button[@type='submit']"); await at('/dashboard');
  await d.navigate().refresh(); await see('Hi, Sahil'); r.ok(true, 'log in again and stay logged in after a reload');
} catch (error) { r.ok(false, `${step}: ${String(error.message).slice(0, 350)}`); }
await Promise.all([d, friend].map((one) => one?.quit().catch(() => {})));
await app.stop();
process.exit(r.end());
