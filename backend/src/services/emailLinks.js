import { createHash, randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { EmailToken } from '../models/index.js';
import { sendMail } from './mailer.js';

const MINUTE = 60 * 1000;

const LINKS = {
  verify: {
    page: '/verify-email',
    lifetime: 24 * 60 * MINUTE,
    subject: 'Confirm your email for SkillCircle',
    text: (name, link) =>
      `Hi ${name},\n\nConfirm your email to start swapping skills:\n${link}\n\nThe link works for 24 hours. If you did not create this account, ignore this email.\n\nSkillCircle`,
  },
  reset: {
    page: '/reset-password',
    lifetime: 60 * MINUTE,
    subject: 'Choose a new SkillCircle password',
    text: (name, link) =>
      `Hi ${name},\n\nChoose a new password here:\n${link}\n\nThe link works once, for 1 hour. If you did not ask for this, ignore this email. Your password stays the same.\n\nSkillCircle`,
  },
};

const hash = (token) => createHash('sha256').update(token).digest('hex');

// Returns false if a link was sent less than a minute ago, so nobody can flood
// another person's inbox.
export async function sendLink(type, user) {
  const { page, lifetime, subject, text } = LINKS[type];
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  try {
    // If a fresh link exists, this filter does not match it. The upsert then
    // hits the unique index and fails with 11000.
    await EmailToken.updateOne(
      { user: user._id, type, createdAt: { $lte: new Date(now - MINUTE) } },
      { $set: { tokenHash: hash(token), createdAt: new Date(now), expiresAt: new Date(now + lifetime) } },
      { upsert: true },
    );
  } catch (err) {
    if (err.code === 11000) return false;
    throw err;
  }

  // The part after # never reaches any server, so the token stays out of logs.
  const link = `${env.APP_URL}${page}#token=${token}`;
  try {
    await sendMail({ to: user.email, subject, text: text(user.name, link) });
  } catch (err) {
    await EmailToken.deleteOne({ tokenHash: hash(token) }); // let them try again at once
    throw err;
  }
  return true;
}

// Finds and deletes in one step, so a link can never be used twice.
// Returns the user id, or null for a wrong, used or expired link.
export async function useLink(type, token) {
  const found = await EmailToken.findOneAndDelete({ type, tokenHash: hash(token), expiresAt: { $gt: new Date() } });
  return found?.user ?? null;
}
