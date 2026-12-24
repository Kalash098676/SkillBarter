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

export const createRegisterLimiter = () => limiter({ windowMs: 60 * MINUTE, limit: 20 });

export const createEmailLimiter = () => limiter({ windowMs: 15 * MINUTE, limit: 15 });
