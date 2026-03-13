import User from '../models/user.model.js';
import { AppError } from '../middlewares/error.middleware.js';

const userService = {
    getProfile: async (userId) => {
        const user = await User.findById(userId);
        if (!user) throw new AppError(404, 'User not found');
        return user;
    },

    searchUsers: async (query, requestingUserId) => {
        if (!query || query.trim().length < 2) {
            throw new AppError(400, 'Search query must be at least 2 characters');
        }

        const searchRegex = new RegExp(query.trim(), 'i');
        return User.find({
            _id: { $ne: requestingUserId },
            $or: [{ username: searchRegex }, { email: searchRegex }],
        }).select('username email avatar isOnline lastSeen');
    },

    getOnlineUsers: async (requestingUserId) => {
        return User.find({
            isOnline: true,
            _id: { $ne: requestingUserId },
        }).select('username avatar isOnline lastSeen');
    },
};

export default userService;
