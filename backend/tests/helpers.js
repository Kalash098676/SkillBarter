import { after, afterEach, before, beforeEach } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

// Set before the app is imported, so tests never touch the database in .env.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-1234';
process.env.JWT_EXPIRES_DAYS = '7';
process.env.TRUST_PROXY = '0';
process.env.SMTP_HOST = '';
process.env.BREVO_API_KEY = ''; // tests never send real email
for (const name of ['CLIENT_ID', 'CLIENT_SECRET', 'REFRESH_TOKEN']) process.env[`GOOGLE_${name}`] = ''; // nor ask Google
process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/unused';

export const createReplSet = () =>
  MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
    instanceOpts: [{ launchTimeout: 60_000 }], // antivirus can slow the first launch
  });

// Connects to the shared MongoDB from run.js, or starts one when a test file is
// run on its own.
export async function startTestDb() {
  const { connectDB, disconnectDB } = await import('../src/config/db.js');
  const own = process.env.TEST_MONGO_URI ? null : await createReplSet();
  const uri = new URL(own?.getUri() ?? process.env.TEST_MONGO_URI);
  uri.pathname = `/test_${process.pid}`;
  await connectDB(uri.href);
  return async () => {
    await disconnectDB();
    await own?.stop();
  };
}

// Starts a fresh app on a free port. Each app has its own rate-limit counters.
async function startApp() {
  const { createApp } = await import('../src/app.js');
  const server = await new Promise((resolve) => {
    const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  return {
    async request(method, path, { body, cookie } = {}) {
      const res = await fetch(base + path, {
        method,
        headers: {
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
          ...(cookie && { Cookie: cookie }),
        },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      });
      const text = await res.text();
      const setCookie = res.headers.get('set-cookie');
      return {
        status: res.status,
        text,
        json: text ? JSON.parse(text) : null,
        setCookie,
        cookie: setCookie?.split(';')[0],
      };
    },
    close: () =>
      new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      }),
  };
}

// Call once at the top of an API test file. Every test starts with no data
// except skills, and a fresh app. Read ctx.app and ctx.User inside the tests.
// prepare(models) runs once, after the database is ready.
export function setupApi(prepare) {
  const ctx = {
    get: (path, cookie) => ctx.app.request('GET', path, { cookie }),
    put: (path, body, cookie) => ctx.app.request('PUT', path, { body, cookie }),
    post: (path, body, cookie) => ctx.app.request('POST', path, { body, cookie }),
    me: (cookie) => ctx.app.request('GET', '/api/auth/me', { cookie }),
  };
  // Creates a user directly and logs them in, without the slow password hashing.
  ctx.member = async (name, fields = {}) => {
    const user = await ctx.User.create({
      name: `${name} Test`, email: `${name.toLowerCase()}@example.com`, passwordHash: 'x', city: 'Pune', ...fields,
    });
    let cookie = `sc_token=${jwt.sign({}, process.env.JWT_SECRET, { subject: user.id })}`;
    // Admins are logged in to both parts of the site.
    if (user.role === 'admin') cookie += `; sc_admin=${jwt.sign({}, process.env.JWT_SECRET, { subject: user.id, audience: 'admin' })}`;
    return {
      id: user.id,
      get: (path) => ctx.get(path, cookie),
      post: (path, body) => ctx.post(path, body, cookie),
      put: (path, body) => ctx.put(path, body, cookie),
      del: (path) => ctx.app.request('DELETE', path, { cookie }),
      credits: async () => {
        const { credits, heldCredits } = await ctx.User.findById(user.id);
        return [credits, heldCredits];
      },
    };
  };
  // Accepts a swap while nobody has free hours, so nothing is booked by itself.
  // For tests in which the student books. The hours come back afterwards.
  ctx.acceptOnly = async (swapId, ...members) => {
    const saved = await ctx.User.find().select('availability').lean();
    await ctx.User.updateMany({}, { availability: [] });
    for (const member of members) await member.post(`/api/swaps/${swapId}/accept`);
    for (const { _id, availability } of saved) await ctx.User.updateOne({ _id }, { availability });
  };
  // Emails are printed when SMTP is off. Collect them here instead.
  ctx.mails = [];
  ctx.nextMail = async (to) => {
    for (let i = 0; i < 100; i++) {
      const at = ctx.mails.findIndex((mail) => mail.includes(`To: ${to}\n`));
      if (at >= 0) return ctx.mails.splice(at, 1)[0];
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error(`No email for ${to}`);
  };
  let stopDb;
  before(async () => {
    console.log = (text) => ctx.mails.push(String(text));
    stopDb = await startTestDb();
    ctx.models = await import('../src/models/index.js');
    ctx.User = ctx.models.User;
    await prepare?.(ctx.models);
  });
  after(() => stopDb?.());
  beforeEach(async () => {
    for (const [name, model] of Object.entries(ctx.models)) {
      if (name !== 'Skill') await model.deleteMany({}); // test files create skills once
    }
    ctx.mails.length = 0;
    ctx.app = await startApp();
  });
  afterEach(() => ctx.app?.close());
  return ctx;
}

export const asha = { name: 'Asha Rao', email: 'asha@example.com', city: 'Mysuru', password: 'longenough1' };
