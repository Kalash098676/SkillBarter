import bcrypt from 'bcrypt';
import { isSampleAccount } from '../config/env.js';
import { User } from '../models/index.js';
import { deleteAccount } from '../services/deleteAccount.js';
import { sendSecret, useCode, useResetLink } from '../services/emailLinks.js';
import { canSendMail } from '../services/mailer.js';
import { AppError } from '../utils/AppError.js';
import { clearAdminCookie, clearAuthCookie, setAdminCookie, setAuthCookie } from '../utils/token.js';
import { skillFields } from './profileController.js';

const SALT_ROUNDS = 12;

// Compared against when the email does not exist, so both cases take equally
// long and response time does not reveal which emails are registered.
const dummyHash = bcrypt.hashSync('no-such-user', SALT_ROUNDS);

// The response does not wait for the mail server.
const inBackground = (promise) => {
  promise.catch((err) => console.error(`Email failed: ${err.message}`));
};

export async function register(req, res) {
  const { name, email, city, password } = req.body;
  if (isSampleAccount(email)) {
    throw new AppError(400, 'Use your real email', { email: 'Use your real email' });
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  let user;
  try {
    user = await User.create({
      name,
      email,
      city,
      passwordHash,
      // Without working email nobody could ever confirm, so do not ask for it.
      ...(canSendMail && { emailVerified: false }),
    });
  } catch (err) {
    // 11000 = unique index hit. Relying on the index, not a lookup first, is
    // safe even when two people register the same email at once.
    if (err.code === 11000) {
      throw new AppError(409, 'This email is already registered', { email: 'This email is already registered' });
    }
    throw err;
  }

  if (canSendMail) inBackground(sendSecret('verify', user));
  setAuthCookie(res, user);
  res.status(201).json({ user: user.toPrivate() });
}

const wrongLogin = () => new AppError(401, 'Email or password is incorrect');

async function findByPassword({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !passwordOk || isSampleAccount(email)) throw wrongLogin();
  return user;
}

// A member who is not an admin gets exactly the answer for a wrong password.
export async function adminLogin(req, res) {
  const user = await findByPassword(req.body);
  if (user.role !== 'admin' || user.isBlocked) throw wrongLogin();
  setAdminCookie(res, user);
  res.json({ admin: { name: user.name } });
}

export function adminLogout(_req, res) {
  clearAdminCookie(res);
  res.status(204).end();
}

export async function login(req, res) {
  const user = await findByPassword(req.body);
  if (user.isBlocked) throw new AppError(403, 'This account has been blocked');

  await user.populate(skillFields);
  setAuthCookie(res, user);
  res.json({ user: user.toPrivate() });
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}

export async function me(req, res) {
  await req.user.populate(skillFields);
  res.json({ user: req.user.toPrivate() });
}

// The password is asked again, so an open laptop is not enough to do this.
export async function deleteMe(req, res) {
  if (req.user.role === 'admin') throw new AppError(403, 'An admin account cannot be deleted here');
  const { passwordHash } = await User.findById(req.user._id).select('passwordHash');
  if (!(await bcrypt.compare(req.body.password, passwordHash))) {
    throw new AppError(400, 'This password is not correct', { password: 'This password is not correct' });
  }
  await deleteAccount(req.user._id);
  clearAuthCookie(res);
  res.status(204).end();
}

const BAD_LINK = 'This link has expired or was already used. Ask for a new one.';

export async function verifyEmail(req, res) {
  if (req.user.emailVerified !== false) return res.json({ ok: true });
  if (!(await useCode(req.user, req.body.code))) {
    throw new AppError(400, 'This code is wrong or has expired. Check the newest email, or ask for a new code.');
  }
  await User.updateOne({ _id: req.user._id }, { $set: { emailVerified: true } });
  return res.json({ ok: true });
}

export async function resendVerification(req, res) {
  if (req.user.emailVerified !== false) throw new AppError(409, 'Your email is already confirmed');
  if (!(await sendSecret('verify', req.user))) throw new AppError(429, 'We just sent a code. Wait a minute before asking again.');
  res.json({ ok: true });
}

export function forgotPassword(req, res) {
  if (!canSendMail) throw new AppError(503, 'Password reset is not available right now');
  // Same answer at the same speed whether or not the account exists, so nobody
  // can use this form to find out who is registered.
  const work = async () => {
    const user = await User.findOne({ email: req.body.email, isBlocked: false });
    if (user) await sendSecret('reset', user);
  };
  inBackground(work());
  res.json({ ok: true });
}

export async function resetPassword(req, res) {
  const passwordHash = await bcrypt.hash(req.body.password, SALT_ROUNDS);
  const userId = await useResetLink(req.body.token);
  if (!userId) throw new AppError(400, BAD_LINK);
  await User.updateOne(
    { _id: userId },
    // Opening the link proves they own the address. A new tokenVersion logs out
    // every device, including one a stranger may be using.
    { $set: { passwordHash, emailVerified: true }, $inc: { tokenVersion: 1 } },
  );
  clearAuthCookie(res);
  res.json({ ok: true });
}
