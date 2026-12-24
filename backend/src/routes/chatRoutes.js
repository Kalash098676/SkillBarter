import { Router } from 'express';
import { countUnread, listChats, readChat, sendMessage } from '../controllers/chatController.js';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { checkId } from '../middleware/checkId.js';
import { createMessageLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { messageSchema } from '../validators/chat.js';

export function createChatRoutes() {
  const router = Router();
  router.use(requireAuth);
  router.param('id', checkId);
  router.get('/', listChats);
  router.get('/unread', countUnread); // before /:id
  router.get('/:id', readChat);
  router.post('/:id', requireVerified, createMessageLimiter(), validateBody(messageSchema), sendMessage);
  return router;
}
