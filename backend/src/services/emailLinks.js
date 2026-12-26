import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import { env } from '../config/env.js';
import { EmailToken } from '../models/index.js';
import { sendMail } from './mailer.js';

const MINUTE = 60 * 1000;

const MAX_TRIES = 5;

const hash = (token) => createHash('sha256').update(token).digest('hex');
// A code has only 6 digits, so its hash also needs the secret key: without it,
// somebody who reads the database could try all codes. The user id is part of
// it, because two people can get the same code.
const hashCode = (user, code) => createHmac('sha256', env.JWT_SECRET).update(`verify:${user._id}:${code}`).digest('hex');

const EMAILS = {
  // A code to type in. The member is already logged in on that page.
  verify: {
    lifetime: 15 * MINUTE,
    create(user) {
      const code = String(randomInt(1_000_000)).padStart(6, '0');
      return { secret: code, tokenHash: hashCode(user, code) };
    },
    subject: 'Your SkillCircle code', // without the code: subjects can end up in logs
    text: (name, code) =>
      `Hi ${name},\n\nYour code to confirm your email: ${code}\n\nEnter it on SkillCircle, where you created your account. It works for 15 minutes. If you did not create this account, ignore this email.\n\nSkillCircle`,
  },
  reset: {
    lifetime: 60 * MINUTE,
    create() {
      const token = randomBytes(32).toString('base64url');
      // The part after # never reaches any server, so the token stays out of logs.
      return { secret: `${env.APP_URL}/reset-password#token=${token}`, tokenHash: hash(token) };
    },
    subject: 'Choose a new SkillCircle password',
    text: (name, link) =>
      `Hi ${name},\n\nChoose a new password here:\n${link}\n\nThe link works once, for 1 hour. If you did not ask for this, ignore this email. Your password stays the same.\n\nSkillCircle`,
  },
};

// Returns false if one was sent less than a minute ago, so nobody can flood
// another person's inbox.
export async function sendSecret(type, user) {
  const { lifetime, create, subject, text } = EMAILS[type];
  const { secret, tokenHash } = create(user);
  const now = Date.now();
  try {
    // If a fresh one exists, this filter does not match it. The upsert then
    // hits the unique index and fails with 11000.
    await EmailToken.updateOne(
      { user: user._id, type, createdAt: { $lte: new Date(now - MINUTE) } },
      { $set: { tokenHash, tries: 0, createdAt: new Date(now), expiresAt: new Date(now + lifetime) } },
      { upsert: true },
    );
  } catch (err) {
    if (err.code === 11000) return false;
    throw err;
  }

  try {
    await sendMail({ to: user.email, subject, text: text(user.name, secret) });
  } catch (err) {
    await EmailToken.deleteOne({ tokenHash }); // let them try again at once
    throw err;
  }
  return true;
}

// Finds and deletes in one step, so a link can never be used twice.
// Returns the user id, or null for a wrong, used or expired link.
export async function useResetLink(token) {
  const found = await EmailToken.findOneAndDelete({ type: 'reset', tokenHash: hash(token), expiresAt: { $gt: new Date() } });
  return found?.user ?? null;
}

// Counts the try before it looks at the code, so many tries at the same moment
// cannot get past the limit. Returns true once, for the right code.
export async function useCode(user, code) {
  const mine = { user: user._id, type: 'verify' };
  const counted = await EmailToken.updateOne(
    { ...mine, expiresAt: { $gt: new Date() }, tries: { $lt: MAX_TRIES } },
    { $inc: { tries: 1 } },
  );
  if (counted.modifiedCount === 0) return false;
  return (await EmailToken.deleteOne({ ...mine, tokenHash: hashCode(user, code) })).deletedCount === 1;
}
