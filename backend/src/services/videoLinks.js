import { randomBytes } from 'node:crypto';
import { env } from '../config/env.js';

const TIMEOUT = 8_000;
const MEET = /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/;
// Every link a class may have. The room name is long and random, because
// anybody who knows it can walk in.
export const VIDEO_LINK = /^https:\/\/(meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}|(meet\.ffmuc\.net|meet\.jit\.si)\/SkillCircle-[a-f0-9]{32})$/;

export const usesGoogleMeet = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REFRESH_TOKEN);

const jitsiLink = () => `https://${env.JITSI_HOST}/SkillCircle-${randomBytes(16).toString('hex')}`;

// Lines for an email, below the link. meet.jit.si starts a call only after one
// person has logged in there, so the teacher does that. The others need no help.
export function joinHelp(link, isTeacher, teacherName) {
  if (!link.startsWith('https://meet.jit.si/')) return [];
  return [
    isTeacher
      ? 'You start the call: press "Join meeting", then "Log-in", and sign in with Google or GitHub.'
      : `${teacherName} starts the call. If Jitsi asks you to wait, stay on that page.`,
    'On a phone, choose "Join in browser".',
  ];
}

async function ask(url, options) {
  const res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(TIMEOUT), ...options });
  const data = await res.json().catch(() => ({}));
  // Google's answer can name the account, so only its short code is logged.
  if (!res.ok) throw new Error(`Google answered ${res.status} ${typeof data.error === 'string' ? data.error : (data.error?.status ?? '')}`);
  return data;
}

let token = { value: '', goodUntil: 0 };
async function accessToken() {
  if (Date.now() < token.goodUntil) return token.value;
  const data = await ask('https://oauth2.googleapis.com/token', {
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  token = { value: data.access_token, goodUntil: Date.now() + (data.expires_in - 60) * 1000 };
  return token.value;
}

async function googleLink() {
  const { meetingUri } = await ask('https://meet.googleapis.com/v2/spaces', {
    headers: { authorization: `Bearer ${await accessToken()}`, 'content-type': 'application/json' },
    // OPEN: teacher and student get in without the site owner letting them in.
    body: JSON.stringify({ config: { accessType: 'OPEN' } }),
  });
  if (!MEET.test(meetingUri)) throw new Error('Google sent an unexpected link');
  return meetingUri;
}

// Always returns a link that works: if Google fails, the class gets a Jitsi room.
export async function createVideoLink() {
  if (!usesGoogleMeet) return jitsiLink();
  try {
    return await googleLink();
  } catch (err) {
    console.error(`No Google Meet link, using Jitsi: ${err.message}`);
    return jitsiLink();
  }
}
