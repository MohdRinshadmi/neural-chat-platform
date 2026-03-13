// src/hooks/useSocket.js
// Manages the Socket.IO connection lifecycle tied to auth state.

import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5023';

export const useSocket = (accessToken, { onMessage, onTyping, onStopTyping, onStatusUpdate, onOnline, onOffline, onMessagesRead } = {}) => {
    const socketRef = useRef(null);

    useEffect(() => {
        if (!accessToken) return;

        const socket = io(SOCKET_URL, {
            auth: { token: accessToken },
            transports: ['websocket'],
            reconnectionAttempts: 5,
            reconnectionDelay: 2000,
        });

        socketRef.current = socket;

        socket.on('connect', () => console.log('✅ Socket connected:', socket.id));
        socket.on('disconnect', (reason) => console.warn('Socket disconnected:', reason));
        socket.on('connect_error', (err) => console.error('Socket auth error:', err.message));

        if (onMessage) socket.on('receive_message', onMessage);
        if (onTyping) socket.on('typing', onTyping);
        if (onStopTyping) socket.on('stop_typing', onStopTyping);
        if (onStatusUpdate) socket.on('message_status_updated', onStatusUpdate);
        if (onOnline) socket.on('user_online', onOnline);
        if (onOffline) socket.on('user_offline', onOffline);
        if (onMessagesRead) socket.on('messages_read', onMessagesRead);

        return () => {
            socket.disconnect();
        };
    }, [accessToken]); // eslint-disable-line

    const sendMessage = useCallback((receiverId, content) => {
        socketRef.current?.emit('send_message', { receiverId, content });
    }, []);

    const sendTyping = useCallback((receiverId) => {
        socketRef.current?.emit('typing', { receiverId });
    }, []);

    const sendStopTyping = useCallback((receiverId) => {
        socketRef.current?.emit('stop_typing', { receiverId });
    }, []);

    const sendMessageRead = useCallback((conversationId, senderId) => {
        socketRef.current?.emit('message_read', { conversationId, senderId });
    }, []);

    return { sendMessage, sendTyping, sendStopTyping, sendMessageRead };
};
