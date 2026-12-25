import { isSampleAccount } from '../config/env.js';
import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { ADMIN_COOKIE, COOKIE_NAME, clearAdminCookie, clearAuthCookie, readAdminToken, readToken } from '../utils/token.js';

// The website asks "who is logged in?" on every first visit, with ?optional.
// Having no login is then a normal answer and not an error.
const guestAnswer = (cookie, answer) => (req, res, next) => {
  if (req.query.optional !== undefined && !req.cookies[cookie]) return res.json(answer);
  next();
};
export const allowGuest = guestAnswer(COOKIE_NAME, { user: null });
export const allowGuestAdmin = guestAnswer(ADMIN_COOKIE, { admin: null });

// The user is loaded on every request, so blocking someone or changing their
// role takes effect immediately and not when their token expires.
export async function requireAuth(req, res, next) {
  const token = readToken(req.cookies[COOKIE_NAME]);
  if (!token) throw new AppError(401, 'Please log in to continue');

  const user = await User.findById(token.userId);
  // A different version means the password was reset after this login.
  if (!user || user.tokenVersion !== token.version || isSampleAccount(user.email)) {
    clearAuthCookie(res);
    throw new AppError(401, 'Please log in to continue');
  }
  if (user.isBlocked) {
    clearAuthCookie(res);
    throw new AppError(403, 'This account has been blocked');
  }

  req.user = user;
  next();
}

// Always use after requireAuth. For actions that involve other members.
export function requireVerified(req, _res, next) {
  if (req.user.emailVerified === false) {
    throw new AppError(403, 'Confirm your email first. Use the link we sent you.');
  }
  next();
}

// For the admin API. Only the admin login counts, so being logged in on the
// member site opens nothing here, not even for an admin.
export async function requireAdmin(req, res, next) {
  const token = readAdminToken(req.cookies[ADMIN_COOKIE]);
  const user = token && (await User.findById(token.userId));
  if (!user || user.role !== 'admin' || user.isBlocked || user.tokenVersion !== token.version || isSampleAccount(user.email)) {
    clearAdminCookie(res);
    throw new AppError(401, 'Please log in as an admin');
  }
  req.user = user;
  next();
}
