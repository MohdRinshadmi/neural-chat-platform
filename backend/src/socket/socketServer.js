import { Server } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt.js';
import User from '../models/user.model.js';
import registerChatSocketHandlers from './chat.socket.js';
import logger from '../utils/logger.js';
import env from '../config/env.js';

export const onlineUsers = new Map();

export const initSocketServer = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: env.CLIENT_URL,
            methods: ['GET', 'POST'],
            credentials: true,
        },
        pingTimeout: 60_000,
        pingInterval: 25_000,
    });

    io.use((socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token) {
            return next(new Error('Authentication token missing'));
        }
        try {
            const decoded = verifyAccessToken(token);
            socket.user = decoded;
            next();
        } catch {
            next(new Error('Invalid or expired token'));
        }
    });

    io.on('connection', async (socket) => {
        const userId = socket.user.id.toString();
        const username = socket.user.username;

        logger.info(`🔌 User connected: ${username} (${socket.id})`);

        onlineUsers.set(userId, socket.id);

        await User.findByIdAndUpdate(userId, { isOnline: true });

        socket.broadcast.emit('user_online', { userId, username });

        registerChatSocketHandlers(io, socket, onlineUsers);

        socket.on('disconnect', async (reason) => {
            logger.info(`🔌 User disconnected: ${username} — reason: ${reason}`);

            onlineUsers.delete(userId);
            await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: new Date() });

            io.emit('user_offline', { userId, username });
        });
    });

    logger.info('⚡ Socket.IO server initialised');
    return io;
};
