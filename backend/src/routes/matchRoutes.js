import { Router } from 'express';
import { getMatches, getSuggestions } from '../controllers/matchController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.get('/', requireAuth, getMatches);
router.get('/suggestions', requireAuth, getSuggestions);

export default router;
