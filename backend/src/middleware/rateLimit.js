import { rateLimit } from 'express-rate-limit';

const MINUTE = 60 * 1000;

const limiter = (options) =>
  rateLimit({
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ error: { message: 'Too many attempts. Please try again in a few minutes.' } });
    },
    ...options,
  });

// 10 failed logins per IP every 15 minutes. Successful logins do not count.
export const createLoginLimiter = () =>
  limiter({ windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true });

// 20 failed logins per account every 15 minutes, from all addresses together.
// This still holds when somebody fakes or keeps changing their IP address.
// Use after validateBody, so "A@x.com" and "a@x.com" count as one account.
export const createAccountLimiter = () =>
  limiter({
    windowMs: 15 * MINUTE,
    limit: 20,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => req.body.email,
  });

// Wrong passwords when deleting an account. Use after requireAuth.
export const createDeleteLimiter = () =>
  limiter({ windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true, keyGenerator: (req) => req.user.id });

export const createRegisterLimiter = () => limiter({ windowMs: 60 * MINUTE, limit: 20 });

export const createEmailLimiter = () => limiter({ windowMs: 15 * MINUTE, limit: 15 });

// Email codes, per member. Use after requireAuth. Not per IP address, so people
// who share one, as in a college, do not block each other.
export const createCodeLimiter = () =>
  limiter({ windowMs: 15 * MINUTE, limit: 15, keyGenerator: (req) => req.user.id });

// The search on the front page, per visitor.
export const createExploreLimiter = () => limiter({ windowMs: 10 * MINUTE, limit: 40 });

// Per member. Every request can send emails, so nobody can flood an inbox.
export const createRequestLimiter = () =>
  limiter({ windowMs: 60 * MINUTE, limit: 30, keyGenerator: (req) => req.user.id });

// Per member. Use after requireAuth.
export const createMessageLimiter = () =>
  limiter({ windowMs: MINUTE, limit: 30, keyGenerator: (req) => req.user.id });
