import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const { Schema, model } = mongoose;

const refreshTokenSchema = new Schema(
    {
        token: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
    },
    { _id: false },
);

const userSchema = new Schema(
    {
        username: {
            type: String,
            required: [true, 'Username is required'],
            unique: true,
            trim: true,
            minlength: [3, 'Username must be at least 3 characters'],
            maxlength: [30, 'Username cannot exceed 30 characters'],
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [8, 'Password must be at least 8 characters'],
            select: false,
        },
        avatar: { type: String, default: '' },
        isOnline: { type: Boolean, default: false },
        lastSeen: { type: Date, default: Date.now },
        refreshTokens: { type: [refreshTokenSchema], select: false, default: [] },
    },
    {
        timestamps: true,
        toJSON: {
            transform(_, ret) {
                const { password, refreshTokens, __v, ...safe } = ret;
                return safe;
            },
        },
    },
);

userSchema.pre('save', async function hashPassword(next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 12);
    next();
});

userSchema.methods.comparePassword = function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

userSchema.index({ isOnline: 1 });
const User = model('User', userSchema);

export default User;
