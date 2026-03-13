import mongoose from 'mongoose';

const { Schema, model } = mongoose;


export const MESSAGE_STATUS = Object.freeze({
    SENT: 'sent',
    DELIVERED: 'delivered',
    READ: 'read',
});

export const getConversationId = (userIdA, userIdB) =>
    [userIdA.toString(), userIdB.toString()].sort().join('_');

const messageSchema = new Schema(
    {
        conversationId: { type: String, required: true, index: true },
        sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        receiver: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        content: {
            type: String,
            required: [true, 'Message content cannot be empty'],
            trim: true,
            maxlength: [5_000, 'Message cannot exceed 5000 characters'],
        },
        status: {
            type: String,
            enum: Object.values(MESSAGE_STATUS),
            default: MESSAGE_STATUS.SENT,
        },
        deliveredAt: { type: Date },
        readAt: { type: Date },
    },
    { timestamps: true },
);

messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });
messageSchema.index({ receiver: 1 });
messageSchema.statics.getConversationId = getConversationId;

const Message = model('Message', messageSchema);

export default Message;
