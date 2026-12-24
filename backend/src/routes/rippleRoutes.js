import { Router } from 'express';
import { getRipple } from '../controllers/rippleController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.get('/', requireAuth, getRipple);

export default router;
