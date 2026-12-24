import jwt from 'jsonwebtoken';
import { env, isProduction } from '../config/env.js';

export const COOKIE_NAME = 'sc_token';

const cookieOptions = {
  httpOnly: true, // JavaScript in the page cannot read it, so XSS cannot steal it
  secure: isProduction, // HTTPS only in production
  sameSite: 'lax', // not sent on POST requests from other sites (CSRF protection)
  path: '/',
};

export function setAuthCookie(res, user) {
  const token = jwt.sign({ v: user.tokenVersion }, env.JWT_SECRET, {
    subject: user._id.toString(),
    algorithm: 'HS256',
    expiresIn: `${env.JWT_EXPIRES_DAYS}d`,
  });
  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: env.JWT_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

// Returns { userId, version }, or null if the token is missing, expired or tampered with.
export function readToken(token) {
  if (!token) return null;
  try {
    const { sub, v = 0 } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    return sub ? { userId: sub, version: v } : null;
  } catch {
    return null;
  }
}
