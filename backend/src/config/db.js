import mongoose from 'mongoose';
import env from './env.js';
import logger from '../utils/logger.js';

const RETRY_DELAY_MS = 5_000;
const MAX_RETRIES = 5;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectDB = async (attempt = 1) => {
    try {
        await mongoose.connect(env.MONGO_URI, {
            serverSelectionTimeoutMS: 5_000,
            maxPoolSize: env.isProd ? 50 : 10,
        });
        logger.info('✅ MongoDB connected successfully');
    } catch (error) {
        logger.error(`❌ MongoDB connection failed (attempt ${attempt}/${MAX_RETRIES}): ${error.message}`);

        if (attempt < MAX_RETRIES) {
            logger.info(`🔄 Retrying in ${RETRY_DELAY_MS / 1_000}s…`);
            await sleep(RETRY_DELAY_MS);
            return connectDB(attempt + 1);
        }
        logger.error('💀 Max MongoDB connection retries reached. Exiting.');
        process.exit(1);
    }
};

mongoose.connection.on('disconnected', () => {
    logger.warn('⚠️  MongoDB disconnected');
});

mongoose.connection.on('error', (/** @type {Error} */ err) => {
    logger.error(`MongoDB error: ${err.message}`);
});

export default connectDB;
