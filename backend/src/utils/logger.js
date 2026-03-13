import { createLogger, format, transports } from 'winston';
import 'winston-daily-rotate-file';
import env from '../config/env.js';

const { combine, timestamp, printf, colorize, errors } = format;

const logFormat = printf(({ level, message, timestamp, stack }) =>
    `${timestamp} [${level}]: ${stack ?? message}`
);

const fileFormat = combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    logFormat,
);

const consoleFormat = combine(
    colorize(),
    timestamp({ format: 'HH:mm:ss' }),
    errors({ stack: true }),
    logFormat,
);

const rotatingFile = (filenamePattern, level) =>
    new transports.DailyRotateFile({
        filename: filenamePattern,
        datePattern: 'YYYY-MM-DD',
        maxFiles: '14d',
        format: fileFormat,
        ...(level && { level }),
    });

// ─── Logger ───────────────────────────────────────────────────────────────────

const logger = createLogger({
    level: env.isDev ? 'debug' : 'info',
    transports: [
        new transports.Console({ format: consoleFormat }),
        rotatingFile('logs/error-%DATE%.log', 'error'),
        rotatingFile('logs/combined-%DATE%.log'),
    ],
});

export default logger;
