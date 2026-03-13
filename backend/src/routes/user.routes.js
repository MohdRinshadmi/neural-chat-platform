import { Router } from 'express';
import userController from '../controllers/user.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/profile', userController.getProfile);
router.get('/search', userController.searchUsers);
router.get('/online', userController.getOnlineUsers);

export default router;
