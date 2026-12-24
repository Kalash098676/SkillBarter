import { Router } from 'express';
import { acceptSwap, cancelSwap, listSlots, listSwaps, rejectSwap, requestCreditClass, requestSwap } from '../controllers/swapController.js';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { checkId } from '../middleware/checkId.js';
import { validateBody } from '../middleware/validate.js';
import { creditSwapSchema, swapSchema } from '../validators/swap.js';

const router = Router();
router.use(requireAuth);
router.param('id', checkId);
router.get('/', listSwaps);
router.post('/', requireVerified, validateBody(swapSchema), requestSwap);
router.post('/credit', requireVerified, validateBody(creditSwapSchema), requestCreditClass);
router.get('/:id/slots', listSlots);
router.post('/:id/accept', requireVerified, acceptSwap);
router.post('/:id/reject', rejectSwap);
router.post('/:id/cancel', cancelSwap);

export default router;
