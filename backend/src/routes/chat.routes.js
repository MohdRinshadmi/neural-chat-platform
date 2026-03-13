import { Router } from 'express';
import chatController from '../controllers/chat.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/conversations', chatController.getConversationList);
router.get('/history/:userId', chatController.getChatHistory);
router.post('/read', chatController.markAsRead);

export default router;
