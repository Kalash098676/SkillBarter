import { Router } from 'express';
import { bookSession, cancelSession, completeSession, disputeSession, listSessions, moveSession } from '../controllers/sessionController.js';
import { createReview } from '../controllers/reviewController.js';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { checkId } from '../middleware/checkId.js';
import { validateBody } from '../middleware/validate.js';
import { reviewSchema } from '../validators/review.js';
import { bookingSchema, disputeSchema, moveSchema } from '../validators/swap.js';

const router = Router();
router.use(requireAuth);
router.param('id', checkId);
router.get('/', listSessions);
router.post('/', requireVerified, validateBody(bookingSchema), bookSession);
router.post('/:id/move', validateBody(moveSchema), moveSession);
router.post('/:id/cancel', cancelSession);
router.post('/:id/complete', completeSession);
router.post('/:id/dispute', validateBody(disputeSchema), disputeSession);
router.post('/:id/review', validateBody(reviewSchema), createReview);

export default router;
