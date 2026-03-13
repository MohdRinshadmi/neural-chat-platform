import authService from '../services/auth.service.js';
import logger from '../utils/logger.js';

const authController = {
    register: async (req, res, next) => {
        try {
            const { username, email, password } = req.body;
            const { user, accessToken, refreshToken } = await authService.register({ username, email, password });

            logger.info(`New user registered: ${user.email}`);
            res.status(201).json({ success: true, message: 'Registration successful', data: { user, accessToken, refreshToken } });
        } catch (error) { next(error); }
    },

    login: async (req, res, next) => {
        try {
            const { email, password } = req.body;
            const { user, accessToken, refreshToken } = await authService.login({ email, password });

            logger.info(`User logged in: ${user.email}`);
            res.status(200).json({ success: true, message: 'Login successful', data: { user, accessToken, refreshToken } });
        } catch (error) { next(error); }
    },

    refreshToken: async (req, res, next) => {
        try {
            const { refreshToken } = req.body;
            const tokens = await authService.refreshTokens(refreshToken);
            res.status(200).json({ success: true, message: 'Tokens refreshed', data: tokens });
        } catch (error) { next(error); }
    },

    logout: async (req, res, next) => {
        try {
            const { refreshToken } = req.body;
            const { id: userId } = (req).user;

            await authService.logout(userId, refreshToken);
            res.status(200).json({ success: true, message: 'Logged out successfully' });
        } catch (error) { next(error); }
    },

    getMe: (req, res) => {
        const user = (req).user;
        res.status(200).json({ success: true, data: { user } });
    },
};

export default authController;
