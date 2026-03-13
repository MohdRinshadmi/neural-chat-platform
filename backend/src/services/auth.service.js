import User from '../models/user.model.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { AppError } from '../middlewares/error.middleware.js';

const issueTokens = async (user) => {
    const payload = { id: user._id, username: user.username, email: user.email };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken({ id: user._id });

    user.refreshTokens.push({ token: refreshToken });
    await user.save();

    return { accessToken, refreshToken };
};

const authService = {
    register: async ({ username, email, password }) => {
        const existing = await User.findOne({ email });
        if (existing) throw new AppError(409, 'Email is already registered');

        const user = await User.create({ username, email, password });
        const { accessToken, refreshToken } = await issueTokens(user);
        return { user, accessToken, refreshToken };
    },

    login: async ({ email, password }) => {
        const user = await User.findOne({ email }).select('+password');
        const valid = await user?.comparePassword(password);
        if (!user || !valid) throw new AppError(401, 'Invalid email or password');

        const { accessToken, refreshToken } = await issueTokens(user);
        return { user, accessToken, refreshToken };
    },

    refreshTokens: async (token) => {
        let decoded;
        try {
            decoded = verifyRefreshToken(token);
        } catch {
            throw new AppError(401, 'Invalid or expired refresh token');
        }

        const user = await User.findById(decoded.id).select('+refreshTokens');
        if (!user) throw new AppError(401, 'User not found');

        const tokenExists = user.refreshTokens.some((t) => t.token === token);
        if (!tokenExists) {
            user.refreshTokens = [];
            await user.save();
            throw new AppError(401, 'Refresh token reuse detected — please log in again');
        }

        user.refreshTokens = user.refreshTokens.filter((t) => t.token !== token);
        return issueTokens(user);
    },

    logout: async (userId, refreshToken) => {
        const user = await User.findById(userId).select('+refreshTokens');
        if (user) {
            user.refreshTokens = user.refreshTokens.filter((t) => t.token !== refreshToken);
            await user.save();
        }
    }
};

export default authService;
