import mongoose from 'mongoose';
import chatService from '../services/chat.service.js';

const chatController = {
    getChatHistory: async (req, res, next) => {
        try {
            const { userId: otherUserId } = req.params;
            const page = parseInt((req.query.page) || '1', 10);
            const limit = parseInt((req.query.limit) || '30', 10);
            const { id: userId } = req.user;

            const result = await chatService.getChatHistory({ userId, otherUserId, page, limit });
            res.status(200).json({ success: true, data: result });
        } catch (error) { next(error); }
    },

    getConversationList: async (req, res, next) => {
        try {
            const { id } = req.user;
            const userId = mongoose.Types.ObjectId.createFromHexString(id);

            const conversations = await chatService.getConversationList(userId);
            res.status(200).json({ success: true, data: { conversations } });
        } catch (error) { next(error); }
    },

    markAsRead: async (req, res, next) => {
        try {
            const { conversationId } = req.body;
            const { id: readerId } = req.user;

            await chatService.markAsRead({ conversationId, readerId });
            res.status(200).json({ success: true, message: 'Messages marked as read' });
        } catch (error) { next(error); }
    },
};

export default chatController;
