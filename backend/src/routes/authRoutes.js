import { Router } from 'express';
import {
  deleteMe, forgotPassword, login, logout, me, register, resendVerification, resetPassword, verifyEmail,
} from '../controllers/authController.js';
import { allowGuest, requireAuth } from '../middleware/auth.js';
import {
  createAccountLimiter, createCodeLimiter, createDeleteLimiter, createEmailLimiter, createLoginLimiter, createRegisterLimiter,
} from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { deleteAccountSchema, forgotSchema, loginSchema, registerSchema, resetSchema, verifySchema } from '../validators/auth.js';

export function createAuthRoutes() {
  const router = Router();
  const emailLimiter = createEmailLimiter(); // shared by the two password routes
  const codeLimiter = createCodeLimiter(); // shared by the two routes for the code
  router.post('/register', createRegisterLimiter(), validateBody(registerSchema), register);
  router.post('/login', createLoginLimiter(), validateBody(loginSchema), createAccountLimiter(), login);
  router.post('/logout', logout);
  router.get('/me', allowGuest, requireAuth, me);
  router.post('/delete-account', requireAuth, createDeleteLimiter(), validateBody(deleteAccountSchema), deleteMe);
  router.post('/forgot-password', emailLimiter, validateBody(forgotSchema), forgotPassword);
  router.post('/reset-password', emailLimiter, validateBody(resetSchema), resetPassword);
  router.post('/verify-email', requireAuth, codeLimiter, validateBody(verifySchema), verifyEmail);
  router.post('/resend-verification', requireAuth, codeLimiter, resendVerification);
  return router;
}
