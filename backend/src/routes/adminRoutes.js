import { Router } from 'express';
import {
  blockUser, closeReport, createSkill, deleteSkill, listReports, listSkills, listUsers, unblockUser, updateSkill,
} from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { checkId } from '../middleware/checkId.js';
import { validateBody } from '../middleware/validate.js';
import { closeReportSchema, skillSchema } from '../validators/admin.js';

const router = Router();
router.use(requireAuth, requireAdmin); // covers every route below
router.param('id', checkId);

router.get('/skills', listSkills);
router.post('/skills', validateBody(skillSchema), createSkill);
router.put('/skills/:id', validateBody(skillSchema), updateSkill);
router.delete('/skills/:id', deleteSkill);

router.get('/reports', listReports);
router.post('/reports/:id/close', validateBody(closeReportSchema), closeReport);

router.get('/users', listUsers);
router.post('/users/:id/block', blockUser);
router.post('/users/:id/unblock', unblockUser);

export default router;
