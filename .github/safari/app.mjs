// Starts the whole app with a temporary database for the Safari tests. Nothing
// reaches the live site: every email is caught here. The members are examples.
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../../', import.meta.url);
const PORT = Number(process.env.PORT ?? 5199);
export const U = `http://localhost:${PORT}/`;
export const PASSWORD = 'longenough1';
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const mails = [];
// What the server got and answered: "GET /api/auth/me 200 cookie". No values.
export const requests = [];

const realFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (!String(url).startsWith('https://api.brevo.com')) return realFetch(url, options);
  const mail = JSON.parse(options.body);
  mails.push({ to: mail.to[0].email, subject: mail.subject, text: mail.textContent });
  return new Response('{}', { status: 201 });
};

export async function mailTo(email, pattern) {
  for (let i = 0; i < 80; i += 1) {
    const mail = mails.find((one) => one.to === email && pattern.test(one.subject + one.text));
    if (mail) return mail;
    await wait(100);
  }
  throw new Error(`no email to ${email} with ${pattern}`);
}

export async function startApp() {
  Object.assign(process.env, {
    NODE_ENV: 'development', JWT_SECRET: 'only-for-this-test-only-for-this-test-1', TRUST_PROXY: '0', APP_URL: U.slice(0, -1),
    BREVO_API_KEY: 'not-a-real-key', MAIL_FROM: 'SkillCircle <test@example.com>', SMTP_HOST: '',
    GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', GOOGLE_REFRESH_TOKEN: '', MONGODB_URI: 'mongodb://127.0.0.1:1/unused',
  });
  const from = (path) => import(new URL(path, ROOT).href);
  const { MongoMemoryReplSet } = (await from('backend/node_modules/mongodb-memory-server/index.js')).default;
  const db = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' }, instanceOpts: [{ launchTimeout: 60_000 }] });
  const { connectDB, disconnectDB } = await from('backend/src/config/db.js');
  await connectDB(db.getUri('safari'));
  const models = await from('backend/src/models/index.js');
  const { skills } = await from('backend/seed/data.js');
  const bcrypt = (await from('backend/node_modules/bcrypt/bcrypt.js')).default;
  const saved = await models.Skill.create(skills);
  const id = (name) => saved.find((skill) => skill.name === name)._id;
  await models.User.create({
    name: 'Tara Bose', email: 'tara@example.com', city: 'Agra', languages: ['Hindi'], teaches: [id('Gardening')], wants: [id('French')],
    availability: [18, 19, 20].map((hour) => ({ day: 1, hour })), passwordHash: await bcrypt.hash(PASSWORD, 4),
  });

  const express = (await from('backend/node_modules/express/index.js')).default;
  const { createApp } = await from('backend/src/app.js');
  const api = createApp();
  const site = express();
  const dist = fileURLToPath(new URL('frontend/dist', ROOT));
  site.use((req, res, next) => {
    if (!req.url.startsWith('/api')) return next();
    const line = `${req.method} ${req.url} ${/sc_token=./.test(req.headers.cookie ?? '') ? 'cookie' : 'no cookie'}`;
    res.on('close', () => requests.push(`${line} ${res.writableFinished ? res.statusCode : 'cut off'}`));
    return api(req, res);
  });
  site.use(express.static(dist, { index: false }));
  site.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: dist }));
  const server = await new Promise((resolve) => { const s = site.listen(PORT, () => resolve(s)); });

  // The other person uses the same API that the pages use.
  const login = await realFetch(`${U}api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'tara@example.com', password: PASSWORD }) });
  const cookie = login.headers.getSetCookie()[0].split(';')[0];
  async function tara(method, path, body) {
    const res = await realFetch(`${U}api/${path}`, { method, headers: { cookie, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    if (!res.ok) throw new Error(`Tara: ${path} ${res.status} ${await res.text()}`);
    return res.json().catch(() => null);
  }
  return {
    models, tara,
    endClasses: () => models.Session.collection.updateMany({ status: 'booked' }, { $set: { startTime: new Date(Date.now() - 2 * 36e5), endTime: new Date(Date.now() - 36e5) } }),
    async stop() { server.close(); server.closeAllConnections(); await disconnectDB(); await db.stop(); },
  };
}

export function report(title) {
  const lines = [];
  let bad = 0;
  return {
    ok(isFine, name) { if (!isFine) bad += 1; lines.push(`${isFine ? 'OK' : 'FAIL'} ${name}`); },
    info(text) { lines.push(`INFO ${text}`); },
    end() {
      console.log(lines.join('\n'));
      const text = lines.join('\n').replaceAll('%', '%25').replaceAll('\r', '').replaceAll('\n', '%0A').slice(0, 3900);
      console.log(`::${bad ? 'error' : 'notice'} title=${title}::${text}`);
      return bad ? 1 : 0;
    },
  };
}
export const PAGES = ['dashboard', 'matches', 'swaps', 'classes', 'chats', 'ripple', 'profile'];
export const WIDE = 'document.documentElement.scrollWidth - document.documentElement.clientWidth';
