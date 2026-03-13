import env from '../config/env.js';
import logger from '../utils/logger.js';

export class AppError extends Error {
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
        this.name = 'AppError';
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

export const createError = (statusCode, message) => new AppError(statusCode, message);

export const errorMiddleware = (err, req, res, _next) => {
    logger.error(`${req.method} ${req.path} — ${err.message}`, {
        stack: err.stack,
        statusCode: err.statusCode,
    });

    if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors ?? {}).map((e) => e.message);
        return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue ?? {})[0] ?? 'Field';
        return res.status(409).json({ success: false, message: `${field} already exists` });
    }
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ success: false, message: 'Invalid token' });
    }

    const statusCode = err.statusCode ?? 500;
    const message = err.message ?? 'Internal Server Error';

    res.status(statusCode).json({
        success: false,
        message,
        ...(env.isDev && { stack: err.stack }),
    });
};
