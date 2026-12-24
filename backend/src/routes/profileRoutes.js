import { Router } from 'express';
import { getOptions, updateProfile } from '../controllers/profileController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { profileSchema } from '../validators/profile.js';

const router = Router();
router.use(requireAuth);
router.get('/options', getOptions);
router.put('/', validateBody(profileSchema), updateProfile);

export default router;
