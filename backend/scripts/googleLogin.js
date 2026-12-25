// Connects Google Meet: npm run google-login [path of the client_secret file]
//
// Needs the file that Google offers after creating an OAuth client of the type
// "Desktop app". Without a path, the newest one in the Downloads folder is used.
// Opens the browser for permission, creates one test meeting, and saves the
// three GOOGLE_ settings in backend/.env. Never prints a secret.
import { createHash, randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';

const SCOPE = 'https://www.googleapis.com/auth/meetings.space.created';
const ENV_FILE = process.env.ENV_FILE ?? join(import.meta.dirname, '..', '.env');
const WAIT = 5 * 60_000;

function stop(message) {
  console.error(message);
  process.exit(1);
}

function newestDownload() {
  const folder = join(homedir(), 'Downloads');
  if (!existsSync(folder)) return undefined;
  return readdirSync(folder)
    .filter((name) => /^client_secret.*\.json$/.test(name))
    .map((name) => join(folder, name))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
}

function readClient() {
  const file = process.argv[2] ?? newestDownload();
  if (!file || !existsSync(file)) stop('No client_secret file found. Download it from Google (Clients, your client, Download JSON) and try again.');
  const client = JSON.parse(readFileSync(file, 'utf8')).installed;
  if (!client) stop('This file belongs to another type of client. Create one of the type "Desktop app".');
  console.log(`Using ${file}`);
  return client;
}

async function ask(what, url, options) {
  const res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(20_000), ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) stop(`${what} failed (${res.status}): ${data.error_description ?? data.error?.message ?? data.error ?? 'no reason given'}`);
  return data;
}

// Waits for Google to send the browser back to this computer.
function getCode(client, challenge) {
  const state = randomBytes(16).toString('hex');
  return new Promise((resolve) => {
    const timer = setTimeout(() => stop('No answer within 5 minutes. Run the command again.'), WAIT);
    const server = createServer((req, res) => {
      const query = new URL(req.url, 'http://127.0.0.1').searchParams;
      if (query.get('state') !== state) {
        res.writeHead(404).end();
        return;
      }
      const code = query.get('code');
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', connection: 'close' });
      res.end(code ? 'Done. You can close this tab.' : 'Google did not give permission. You can close this tab.');
      clearTimeout(timer);
      server.close();
      if (!code) stop(`Google did not give permission: ${query.get('error')}`);
      resolve({ code, redirect });
    });
    let redirect;
    server.listen(0, '127.0.0.1', () => {
      redirect = `http://127.0.0.1:${server.address().port}`;
      const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
        client_id: client.client_id, redirect_uri: redirect, response_type: 'code', scope: SCOPE, state,
        code_challenge: challenge, code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent',
      })}`;
      console.log(`Allow access in the browser. If it did not open, open this address:\n${url}\n`);
      if (process.platform === 'win32') spawn('rundll32', ['url.dll,FileProtocolHandler', url], { stdio: 'ignore', detached: true }).unref();
    });
  });
}

function save(settings) {
  let text = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8') : '';
  for (const [name, value] of Object.entries(settings)) {
    const line = `${name}=${value}`;
    const old = new RegExp(`^${name}=.*$`, 'm');
    text = old.test(text) ? text.replace(old, () => line) : `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`;
  }
  writeFileSync(ENV_FILE, text);
}

const client = readClient();
const verifier = randomBytes(48).toString('base64url');
const { code, redirect } = await getCode(client, createHash('sha256').update(verifier).digest('base64url'));
const token = await ask('The login', 'https://oauth2.googleapis.com/token', {
  body: new URLSearchParams({
    client_id: client.client_id, client_secret: client.client_secret, code, code_verifier: verifier, redirect_uri: redirect, grant_type: 'authorization_code',
  }),
});
if (!token.refresh_token) stop('Google sent no refresh token. Run the command again.');
const space = await ask('Creating a test meeting', 'https://meet.googleapis.com/v2/spaces', {
  headers: { authorization: `Bearer ${token.access_token}`, 'content-type': 'application/json' },
  body: JSON.stringify({ config: { accessType: 'OPEN' } }),
});
save({ GOOGLE_CLIENT_ID: client.client_id, GOOGLE_CLIENT_SECRET: client.client_secret, GOOGLE_REFRESH_TOKEN: token.refresh_token });
if (token.refresh_token_expires_in) console.warn('Warning: this permission ends soon, because the Google app is still in "Testing". Publish it and run this again.');
console.log(`Google Meet works. Test meeting: ${space.meetingUri}`);
console.log('Saved in backend/.env. Copy the three GOOGLE_ lines to Render, under Environment.');
