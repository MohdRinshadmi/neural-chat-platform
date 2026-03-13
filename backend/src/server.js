import http from 'http';
import mongoose from 'mongoose';
import app from './app.js';
import connectDB from './config/db.js';
import { initSocketServer } from './socket/socketServer.js';
import env from './config/env.js';
import logger from './utils/logger.js';
const server = http.createServer(app);

initSocketServer(server);

const start = async () => {
    await connectDB();

    server.listen(env.PORT, () => {
        logger.info(`🚀 Server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
        logger.info(`📡 Health check: http://localhost:${env.PORT}/health`);
    });
};

start();

const gracefulShutdown = (signal) => {
    logger.warn(`Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
        logger.info('HTTP server closed');
        mongoose.connection.close(false).then(() => {
            logger.info('MongoDB connection closed');
            process.exit(0);
        });
    });

    // Force shutdown after 10s
    setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
    }, 10_000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.once('SIGUSR2', () => {
    server.close(() => {
        mongoose.connection.close(false).then(() => {
            process.kill(process.pid, 'SIGUSR2');
        });
    });
});

process.on('uncaughtException', (/** @type {Error} */ err) => {
    logger.error(`Uncaught Exception: ${err.message}`, { stack: err.stack });
    process.exit(1);
});

process.on('unhandledRejection', (/** @type {any} */ reason) => {
    logger.error(`Unhandled Rejection: ${reason instanceof Error ? reason.message : reason}`);
    process.exit(1);
});
