import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// Load backend/.env no matter which folder the command is run from.
dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
  quiet: true,
});

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(0).max(65535).default(5000),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must start with mongodb:// or mongodb+srv://'),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_EXPIRES_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  // Used for links in emails.
  APP_URL: z.string().regex(/^https?:\/\//, 'must start with http:// or https://').default('http://localhost:5173')
    .transform((url) => url.replace(/\/$/, '')),
  // Email is optional. Without a Brevo key or SMTP_HOST, emails are printed in
  // the terminal. The Brevo key wins if both are set.
  BREVO_API_KEY: z.string().trim().default(''),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  MAIL_FROM: z.string().default(''),
  // The Jitsi server for classes. meet.ffmuc.net needs no login, but is run by
  // volunteers. On meet.jit.si one of the two people has to log in.
  JITSI_HOST: z.enum(['meet.ffmuc.net', 'meet.jit.si']).default('meet.ffmuc.net'),
  // Google Meet links for classes. Without all three, classes use Jitsi rooms.
  GOOGLE_CLIENT_ID: z.string().trim().default(''),
  GOOGLE_CLIENT_SECRET: z.string().trim().default(''),
  GOOGLE_REFRESH_TOKEN: z.string().trim().default(''),
}).refine((e) => !e.SMTP_HOST || (e.SMTP_USER && e.SMTP_PASS && e.MAIL_FROM), {
  path: ['SMTP_HOST'],
  message: 'also needs SMTP_USER, SMTP_PASS and MAIL_FROM',
}).refine((e) => !e.BREVO_API_KEY || e.MAIL_FROM.includes('@'), {
  path: ['BREVO_API_KEY'],
  message: 'also needs MAIL_FROM, the sender address you verified in Brevo',
}).refine((e) => !(e.NODE_ENV === 'production' && (e.SMTP_HOST || e.BREVO_API_KEY)) || e.APP_URL.startsWith('https://'), {
  path: ['APP_URL'],
  message: 'must be the https:// address of the live site, because emails link to it',
});

// Render sets RENDER=true on every service. A local .env pasted there would run
// the live site in development mode, so correct the two unsafe values.
export function withHostDefaults(vars) {
  if (vars.RENDER !== 'true') return vars;
  return {
    ...vars,
    NODE_ENV: 'production',
    // 0 is never right there: visitors always arrive through Render's proxies.
    TRUST_PROXY: Number(vars.TRUST_PROXY) > 0 ? vars.TRUST_PROXY : '1',
  };
}

const parsed = schema.safeParse(withHostDefaults(process.env));

// Fail at startup with a clear message instead of failing later on a request.
if (!parsed.success) {
  console.error('Invalid environment. Check backend/.env (see .env.example):');
  for (const issue of parsed.error.issues) {
    console.error(`  ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';

// The seed script's accounts have a password that is public on GitHub, so they
// must never work on a live site. Nobody real can own an example.com address.
export const isSampleAccount = (email, production = isProduction) => production && email.endsWith('@example.com');
