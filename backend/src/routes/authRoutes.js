import { Router } from 'express';
import {
  deleteMe, forgotPassword, login, logout, me, register, resendVerification, resetPassword, verifyEmail,
} from '../controllers/authController.js';
import { allowGuest, requireAuth } from '../middleware/auth.js';
import {
  createAccountLimiter, createDeleteLimiter, createEmailLimiter, createLoginLimiter, createRegisterLimiter,
} from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { deleteAccountSchema, forgotSchema, loginSchema, registerSchema, resetSchema, verifySchema } from '../validators/auth.js';

export function createAuthRoutes() {
  const router = Router();
  const emailLimiter = createEmailLimiter(); // shared by the four routes below
  router.post('/register', createRegisterLimiter(), validateBody(registerSchema), register);
  router.post('/login', createLoginLimiter(), validateBody(loginSchema), createAccountLimiter(), login);
  router.post('/logout', logout);
  router.get('/me', allowGuest, requireAuth, me);
  router.post('/delete-account', requireAuth, createDeleteLimiter(), validateBody(deleteAccountSchema), deleteMe);
  router.post('/forgot-password', emailLimiter, validateBody(forgotSchema), forgotPassword);
  router.post('/reset-password', emailLimiter, validateBody(resetSchema), resetPassword);
  router.post('/verify-email', emailLimiter, validateBody(verifySchema), verifyEmail);
  router.post('/resend-verification', emailLimiter, requireAuth, resendVerification);
  return router;
}
