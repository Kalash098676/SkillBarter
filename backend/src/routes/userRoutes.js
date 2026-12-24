import { Router } from 'express';
import { reportUser } from '../controllers/reportController.js';
import { listReviews } from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/auth.js';
import { checkId } from '../middleware/checkId.js';
import { validateBody } from '../middleware/validate.js';
import { reportSchema } from '../validators/admin.js';

const router = Router();
router.param('id', checkId);
router.get('/:id/reviews', requireAuth, listReviews);
router.post('/:id/report', requireAuth, validateBody(reportSchema), reportUser);

export default router;
