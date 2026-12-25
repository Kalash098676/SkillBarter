import './helpers.js';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

for (const name of ['CLIENT_ID', 'CLIENT_SECRET', 'REFRESH_TOKEN']) process.env[`GOOGLE_${name}`] = `test-${name}`;
const { VIDEO_LINK, createVideoLink } = await import('../src/services/videoLinks.js');

let calls, spaces;
const realFetch = globalThis.fetch;
beforeEach((t) => {
  calls = [];
  spaces = { status: 200, body: { meetingUri: 'https://meet.google.com/abc-mnop-xyz' } };
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    const { status, body } = url.includes('oauth2') ? { status: 200, body: { access_token: 'token', expires_in: 3600 } } : spaces;
    return new Response(JSON.stringify(body), { status });
  };
  t.after?.(() => { globalThis.fetch = realFetch; });
});

test('with Google keys, a class gets a Meet room both can enter', async () => {
  assert.equal(await createVideoLink(), 'https://meet.google.com/abc-mnop-xyz');
  const { url, options } = calls.at(-1);
  assert.equal(url, 'https://meet.googleapis.com/v2/spaces');
  assert.equal(options.headers.authorization, 'Bearer token');
  assert.equal(JSON.parse(options.body).config.accessType, 'OPEN');
  await createVideoLink();
  assert.equal(calls.filter((call) => call.url.includes('oauth2')).length, 1); // the token is reused
});

test('if Google fails, the class still gets a link', async (t) => {
  t.mock.method(console, 'error', () => {});
  for (const answer of [{ status: 403, body: { error: { status: 'PERMISSION_DENIED' } } }, { status: 200, body: { meetingUri: 'https://evil.example/x' } }]) {
    spaces = answer;
    const link = await createVideoLink();
    assert.match(link, /^https:\/\/meet\.ffmuc\.net\/SkillCircle-/);
    assert.match(link, VIDEO_LINK);
  }
});
