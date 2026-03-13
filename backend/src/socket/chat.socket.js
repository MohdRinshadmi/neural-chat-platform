import chatService from '../services/chat.service.js';
import logger from '../utils/logger.js';

const registerChatSocketHandlers = (io, socket, onlineUsers) => {
    const userId = socket.user.id.toString();
    const username = socket.user.username;

    socket.on('send_message', async ({ receiverId, content }) => {
        try {
            if (!receiverId || !content?.trim()) return;
            const message = await chatService.sendMessage({
                senderId: userId,
                receiverId,
                content: content.trim(),
            });

            const messagePayload = {
                _id: message._id,
                conversationId: message.conversationId,
                sender: message.sender,
                receiver: message.receiver,
                content: message.content,
                status: message.status,
                createdAt: message.createdAt,
            };

            socket.emit('message_sent', messagePayload);

            const receiverSocketId = onlineUsers.get(receiverId.toString());
            if (receiverSocketId) {
                io.to(receiverSocketId).emit('receive_message', messagePayload);
                const updated = await chatService.updateStatus(message._id, 'delivered');
                socket.emit('message_status_updated', {
                    messageId: updated._id,
                    status: updated.status,
                });
            }

            logger.debug(`Message sent: ${userId} → ${receiverId}`);
        } catch (error) {
            logger.error(`send_message error: ${error.message}`);
            socket.emit('error', { message: 'Failed to send message' });
        }
    });

    socket.on('typing', ({ receiverId }) => {
        const receiverSocketId = onlineUsers.get(receiverId?.toString());
        if (receiverSocketId) {
            io.to(receiverSocketId).emit('typing', { senderId: userId, senderUsername: username });
        }
    });

    socket.on('stop_typing', ({ receiverId }) => {
        const receiverSocketId = onlineUsers.get(receiverId?.toString());
        if (receiverSocketId) {
            io.to(receiverSocketId).emit('stop_typing', { senderId: userId });
        }
    });

    socket.on('message_read', async ({ conversationId, senderId }) => {
        try {
            await chatService.markAsRead({ conversationId, readerId: userId });
            const senderSocketId = onlineUsers.get(senderId?.toString());
            if (senderSocketId) {
                io.to(senderSocketId).emit('messages_read', { conversationId, readBy: userId });
            }
        } catch (error) {
            logger.error(`message_read error: ${error.message}`);
        }
    });
    socket.on('message_delivered', async ({ messageId, senderId }) => {
        try {
            const updated = await chatService.updateStatus(messageId, 'delivered');
            const senderSocketId = onlineUsers.get(senderId?.toString());
            if (senderSocketId) {
                io.to(senderSocketId).emit('message_status_updated', {
                    messageId: updated._id,
                    status: updated.status,
                });
            }
        } catch (error) {
            logger.error(`message_delivered error: ${error.message}`);
        }
    });
};

export default registerChatSocketHandlers;
