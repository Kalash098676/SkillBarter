import nodemailer from 'nodemailer';
import { env, isProduction } from '../config/env.js';

// Without SMTP settings, emails are printed in the terminal. That is enough for
// local testing, and nothing is sent by accident.
const transport = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465, // other ports upgrade to TLS with STARTTLS
      requireTLS: env.SMTP_PORT !== 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      connectionTimeout: 15_000,
    })
  : null;

// Locally the terminal counts as delivery. In production only real SMTP does.
export const canSendMail = Boolean(transport) || !isProduction;

export async function sendMail({ to, subject, text }) {
  if (!canSendMail) {
    // Never print the text here: it can contain a password reset link.
    console.warn(`Email "${subject}" was not sent, because SMTP is not set up.`);
    return;
  }
  if (!transport) {
    console.log(`\n--- Email (not sent, SMTP is not set up) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n---`);
    return;
  }
  await transport.sendMail({ from: env.MAIL_FROM, to, subject, text });
}
