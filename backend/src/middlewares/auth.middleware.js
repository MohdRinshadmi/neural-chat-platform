import { verifyAccessToken } from '../utils/jwt.js';
import logger from '../utils/logger.js';

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            message: 'Access token is missing or malformed',
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        const { id, username, email } = verifyAccessToken(token);
        (req).user = { id, username, email };
        next();
    } catch (error) {
        logger.warn(`Auth middleware rejected token: ${error.message}`);

        const isExpired = error.name === 'TokenExpiredError';
        return res.status(401).json({
            success: false,
            message: isExpired ? 'Access token has expired' : 'Invalid access token',
            ...(isExpired && { code: 'TOKEN_EXPIRED' }),
        });
    }
};

export default authMiddleware;
