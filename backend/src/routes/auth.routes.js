import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import authController from '../controllers/auth.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';
import { validate, registerSchema, loginSchema, refreshTokenSchema } from '../validations/auth.validation.js';

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1_000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later' },
});

const router = Router();

router.post('/register', [authLimiter, validate(registerSchema)], authController.register);
router.post('/login', [authLimiter, validate(loginSchema)], authController.login);
router.post('/refresh', [validate(refreshTokenSchema)], authController.refreshToken);

router.post('/logout', authMiddleware, authController.logout);
router.get('/me', authMiddleware, authController.getMe);

export default router;
