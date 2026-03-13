import mongoose from 'mongoose';
import Message, { getConversationId } from '../models/message.model.js';
import { AppError } from '../middlewares/error.middleware.js';

const chatService = {
    sendMessage: async ({ senderId, receiverId, content }) => {
        const conversationId = getConversationId(senderId, receiverId);
        const message = await Message.create({
            conversationId,
            sender: senderId,
            receiver: receiverId,
            content,
            status: 'sent',
        });
        return message.populate(['sender', 'receiver']);
    },

    getChatHistory: ({ userId, otherUserId, page, limit }) => {
        const conversationId = getConversationId(userId, otherUserId);
        const skip = (page - 1) * limit;
        return Message.find({ conversationId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate('sender receiver', 'username avatar isOnline lastSeen');
    },

    markAsRead: async ({ conversationId, readerId }) => {
        await Message.updateMany(
            {
                conversationId,
                receiver: readerId,
                status: { $ne: 'read' },
            },
            {
                $set: { status: 'read', readAt: new Date() },
            }
        );
        return conversationId;
    },

    getConversationList: async (userId) => {
        const objectIdUser = typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId;

        return Message.aggregate([
            {
                $match: {
                    $or: [{ sender: objectIdUser }, { receiver: objectIdUser }]
                }
            },
            {
                $sort: { createdAt: -1 }
            },
            {
                $group: {
                    _id: '$conversationId',
                    lastMessage: { $first: '$$ROOT' }
                }
            },
            {
                $replaceRoot: { newRoot: '$lastMessage' }
            },
            {
                $sort: { createdAt: -1 }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: 'sender',
                    foreignField: '_id',
                    as: 'senderInfo'
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: 'receiver',
                    foreignField: '_id',
                    as: 'receiverInfo'
                }
            },
            {
                $unwind: '$senderInfo'
            },
            {
                $unwind: '$receiverInfo'
            },
            {
                $project: {
                    'senderInfo.password': 0,
                    'senderInfo.refreshTokens': 0,
                    'receiverInfo.password': 0,
                    'receiverInfo.refreshTokens': 0
                }
            }
        ]);
    },

    updateStatus: async (messageId, status) => {
        const message = await Message.findByIdAndUpdate(
            messageId,
            { status },
            { new: true }
        ).populate(['sender', 'receiver']);
        if (!message) throw new AppError(404, 'Message not found');
        return message;
    },
};

export default chatService;
