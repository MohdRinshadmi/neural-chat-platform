import userService from '../services/user.service.js';

const userController = {
    getProfile: async (req, res, next) => {
        try {
            const { id } = (req).user;
            const user = await userService.getProfile(id);
            res.status(200).json({ success: true, data: { user } });
        } catch (error) { next(error); }
    },

    searchUsers: async (req, res, next) => {
        try {
            const q = (req.query.q);
            const { id } = (req).user;
            const users = await userService.searchUsers(q, id);
            res.status(200).json({ success: true, data: { users } });
        } catch (error) { next(error); }
    },

    getOnlineUsers: async (req, res, next) => {
        try {
            const { id } = (req).user;
            const users = await userService.getOnlineUsers(id);
            res.status(200).json({ success: true, data: { users } });
        } catch (error) { next(error); }
    },
};

export default userController;
