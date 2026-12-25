import jwt from 'jsonwebtoken';
import { env, isProduction } from '../config/env.js';

export const COOKIE_NAME = 'sc_token';

const cookieOptions = {
  httpOnly: true, // JavaScript in the page cannot read it, so XSS cannot steal it
  secure: isProduction, // HTTPS only in production
  sameSite: 'lax', // not sent on POST requests from other sites (CSRF protection)
  path: '/',
};

// The admin panel has its own login. Its cookie is only sent to the admin API,
// and "aud" makes sure neither token is ever accepted in place of the other.
export const ADMIN_COOKIE = 'sc_admin';
const ADMIN_AUDIENCE = 'admin';
const ADMIN_HOURS = 12;
const adminCookieOptions = { ...cookieOptions, sameSite: 'strict', path: '/api/admin' };

export function setAdminCookie(res, user) {
  const token = jwt.sign({ v: user.tokenVersion }, env.JWT_SECRET, {
    subject: user._id.toString(), algorithm: 'HS256', expiresIn: `${ADMIN_HOURS}h`, audience: ADMIN_AUDIENCE,
  });
  res.cookie(ADMIN_COOKIE, token, { ...adminCookieOptions, maxAge: ADMIN_HOURS * 60 * 60 * 1000 });
}

export function clearAdminCookie(res) {
  res.clearCookie(ADMIN_COOKIE, adminCookieOptions);
}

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

// Returns { userId, version }, or null if the token is missing, expired, tampered
// with or made for the other login.
function read(token, audience) {
  if (!token) return null;
  try {
    const { sub, v = 0, aud } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    return sub && aud === audience ? { userId: sub, version: v } : null;
  } catch {
    return null;
  }
}
export const readToken = (token) => read(token, undefined);
export const readAdminToken = (token) => read(token, ADMIN_AUDIENCE);
