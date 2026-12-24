import { Router } from 'express';
import { listTeachers } from '../controllers/teacherController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.get('/', requireAuth, listTeachers);

export default router;
