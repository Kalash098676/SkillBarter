import { Router } from 'express';
import {
  blockUser, closeReport, createSkill, deleteSkill, getOverview, listReports, listSkills, listUsers, unblockUser, updateSkill,
} from '../controllers/adminController.js';
import { adminLogin, adminLogout } from '../controllers/authController.js';
import { allowGuestAdmin, requireAdmin } from '../middleware/auth.js';
import { checkId } from '../middleware/checkId.js';
import { createAccountLimiter, createLoginLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { loginSchema } from '../validators/auth.js';
import { closeReportSchema, skillSchema } from '../validators/admin.js';

export function createAdminRoutes() {
  const router = Router();
  // The only routes that work without an admin login.
  router.post('/login', createLoginLimiter(), validateBody(loginSchema), createAccountLimiter(), adminLogin);
  router.post('/logout', adminLogout);
  router.get('/me', allowGuestAdmin, requireAdmin, (req, res) => res.json({ admin: { name: req.user.name } }));

  router.use(requireAdmin); // covers every route below
  router.get('/overview', getOverview);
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
  return router;
}
