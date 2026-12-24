import nodemailer from 'nodemailer';
import { env, isProduction } from '../config/env.js';

const TIMEOUT = 15_000;

// "SkillCircle <me@site.com>" or just "me@site.com"
function parseSender(from) {
  const [, name, email] = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/) ?? [null, '', from.trim()];
  return { name: name || 'SkillCircle', email };
}

// Brevo works over HTTPS, so it also works on hosts that block SMTP ports, such
// as Render's free plan.
async function sendWithBrevo({ to, subject, text }) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: parseSender(env.MAIL_FROM), to: [{ email: to }], subject, textContent: text }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (res.ok) return;
  const problem = await res.json().catch(() => ({}));
  throw new Error(`Brevo refused the email (${res.status}): ${problem.message ?? 'no reason given'}`);
}

function createSmtpSender() {
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465, // other ports upgrade to TLS with STARTTLS
    requireTLS: env.SMTP_PORT !== 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: TIMEOUT,
  });
  return (mail) => transport.sendMail({ from: env.MAIL_FROM, ...mail });
}

// Without email settings, emails are printed in the terminal. That is enough
// for local testing, and nothing is sent by accident.
const deliver = env.BREVO_API_KEY ? sendWithBrevo : env.SMTP_HOST ? createSmtpSender() : null;

export const sendsRealMail = Boolean(deliver);
// Locally the terminal counts as delivery. In production only real email does.
export const canSendMail = sendsRealMail || !isProduction;

export async function sendMail({ to, subject, text }) {
  if (!canSendMail) {
    // Never print the text here: it can contain a password reset link.
    console.warn(`Email "${subject}" was not sent, because email is not set up.`);
    return;
  }
  if (!deliver) {
    console.log(`\n--- Email (not sent, email is not set up) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n---`);
    return;
  }
  await deliver({ to, subject, text });
}
