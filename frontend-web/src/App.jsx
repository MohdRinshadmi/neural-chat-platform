// src/App.jsx
// Root component — handles routing between auth and chat views,
// manages socket connection, and tracks online users.

import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5023';

export default function App() {
    const { user } = useAuth();
    const [activeConvo, setActiveConvo] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const socketRef = useRef(null);

    // ─── Socket.IO Connection ───────────────────────────────────────────────────
    useEffect(() => {
        if (!user) return;

        const accessToken = localStorage.getItem('accessToken');
        const socket = io(SOCKET_URL, {
            auth: { token: accessToken },
            transports: ['websocket'],
            reconnectionAttempts: 5,
        });

        socketRef.current = socket;

        socket.on('connect', () => console.log('✅ Socket connected'));
        socket.on('disconnect', () => console.warn('Socket disconnected'));
        socket.on('connect_error', (e) => console.error('Socket error:', e.message));

        socket.on('user_online', ({ userId }) => {
            setOnlineUsers((prev) => new Set([...prev, userId]));
        });

        socket.on('user_offline', ({ userId }) => {
            setOnlineUsers((prev) => {
                const next = new Set(prev);
                next.delete(userId);
                return next;
            });
        });

        return () => {
            socket.disconnect();
        };
    }, [user]);

    if (!user) return <AuthPage />;

    return (
        <div className="app-layout">
            <Sidebar
                activeConvo={activeConvo}
                onSelectConvo={setActiveConvo}
                onlineUsers={onlineUsers}
            />
            <ChatWindow
                convo={activeConvo}
                socket={socketRef.current}
            />
        </div>
    );
}
