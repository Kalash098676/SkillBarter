import { Router } from 'express';
import { acceptSwap, cancelSwap, listSlots, listSwaps, rejectSwap, requestCreditClass, requestSwap } from '../controllers/swapController.js';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { checkId } from '../middleware/checkId.js';
import { createRequestLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { creditSwapSchema, swapSchema } from '../validators/swap.js';

export function createSwapRoutes() {
  const router = Router();
  const requestLimiter = createRequestLimiter(); // shared by both kinds of request
  router.use(requireAuth);
  router.param('id', checkId);
  router.get('/', listSwaps);
  router.post('/', requireVerified, requestLimiter, validateBody(swapSchema), requestSwap);
  router.post('/credit', requireVerified, requestLimiter, validateBody(creditSwapSchema), requestCreditClass);
  router.get('/:id/slots', listSlots);
  router.post('/:id/accept', requireVerified, acceptSwap);
  router.post('/:id/reject', rejectSwap);
  router.post('/:id/cancel', cancelSwap);
  return router;
}
