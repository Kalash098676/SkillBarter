import { Router } from 'express';
import { addSkill, getOptions, updateProfile } from '../controllers/profileController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { newSkillSchema, profileSchema } from '../validators/profile.js';

const router = Router();
router.use(requireAuth);
router.get('/options', getOptions);
router.post('/skills', validateBody(newSkillSchema), addSkill);
router.put('/', validateBody(profileSchema), updateProfile);

export default router;
