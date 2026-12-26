import { z } from 'zod';

// Also used by the profile form.
export const name = z.string('Enter your name').trim().min(2, 'Name needs at least 2 characters').max(60, 'Name is too long');
export const city = z.string('Enter your city').trim().min(2, 'Enter your city').max(60, 'City is too long');

const email = z
  .string('Enter your email')
  .trim()
  .toLowerCase()
  .max(254, 'Email is too long')
  .pipe(z.email('Enter a valid email'));

const newPassword = z
  .string('Enter a password')
  .min(8, 'Password needs at least 8 characters')
  // bcrypt ignores everything after 72 bytes, so do not accept more.
  .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long');

export const registerSchema = z.object({
  name,
  email,
  city,
  password: newPassword,
});

const password = z.string('Enter your password').min(1, 'Enter your password').max(200, 'Password is too long');

export const loginSchema = z.object({ email, password });
export const deleteAccountSchema = z.object({ password });

const token = z.string('This link is not valid').regex(/^[\w-]{43}$/, 'This link is not valid');

export const forgotSchema = z.object({ email });
// Spaces are fine: some mail apps add them when copying.
const code = z.string('Enter the 6 digits from the email').transform((value) => value.replace(/\s/g, '')).pipe(z.string().regex(/^\d{6}$/, 'Enter the 6 digits from the email'));
export const verifySchema = z.object({ code });
export const resetSchema = z.object({ token, password: newPassword });
