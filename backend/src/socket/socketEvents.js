export const SOCKET_EVENTS = Object.freeze({
    // Connection lifecycle
    CONNECT: 'connect',
    DISCONNECT: 'disconnect',

    // Messaging
    SEND_MESSAGE: 'send_message',
    MESSAGE_SENT: 'message_sent',       // Echo back to sender
    RECEIVE_MESSAGE: 'receive_message',    // Deliver to receiver

    // Delivery status
    MESSAGE_DELIVERED: 'message_delivered',
    MESSAGE_READ: 'message_read',
    MESSAGES_READ: 'messages_read', // Bulk read confirmation
    MESSAGE_STATUS_UPDATED: 'message_status_updated',

    // Typing indicators
    TYPING: 'typing',
    STOP_TYPING: 'stop_typing',

    // Presence
    USER_ONLINE: 'user_online',
    USER_OFFLINE: 'user_offline',

    // Errors
    ERROR: 'error',
});

// Provide a default export as well for flexibility
export default SOCKET_EVENTS;
