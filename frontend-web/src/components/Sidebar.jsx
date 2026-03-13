// src/components/Sidebar.jsx
// Conversation list sidebar with search, online indicators, and user profile footer.

import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const getInitials = (name = '') => name.charAt(0).toUpperCase();

const ConversationItem = ({ convo, isActive, onClick }) => {
    const lastMsg = convo.lastMessage;
    const otherUser = convo.otherUser;

    return (
        <div className={`conversation-item ${isActive ? 'active' : ''}`} onClick={onClick}>
            <div className="avatar-wrap">
                <div className="avatar">{getInitials(otherUser?.username)}</div>
                {otherUser?.isOnline && <div className="online-dot" />}
            </div>
            <div className="conversation-info">
                <div className="conversation-name">{otherUser?.username || 'Unknown'}</div>
                <div className="conversation-last-msg">
                    {lastMsg?.content?.slice(0, 45) || 'No messages yet'}
                </div>
            </div>
            <div className="conversation-meta">
                {lastMsg?.createdAt && (
                    <div className="conversation-time">
                        {format(new Date(lastMsg.createdAt), 'HH:mm')}
                    </div>
                )}
            </div>
        </div>
    );
};

export default function Sidebar({ activeConvo, onSelectConvo, onlineUsers }) {
    const { user, logout } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);

    const loadConversations = useCallback(async () => {
        try {
            const { data } = await api.get('/chat/conversations');
            // Map raw aggregation to a friendlier shape
            const mapped = data.data.conversations.map((c) => {
                const lm = c.lastMessage;
                const isSender = lm.sender.toString() === user._id;
                const other = isSender ? c.receiverInfo?.[0] : c.senderInfo?.[0];
                if (other && onlineUsers) {
                    other.isOnline = onlineUsers.has(other._id?.toString());
                }
                return { conversationId: c._id, lastMessage: lm, otherUser: other };
            });
            setConversations(mapped);
        } catch (err) {
            console.error('Failed to load conversations:', err);
        }
    }, [user, onlineUsers]);

    useEffect(() => {
        loadConversations();
    }, [loadConversations]);

    useEffect(() => {
        if (searchQuery.length < 2) {
            setSearchResults([]);
            return;
        }
        const timer = setTimeout(async () => {
            try {
                const { data } = await api.get(`/users/search?q=${searchQuery}`);
                setSearchResults(data.data.users);
            } catch {
                setSearchResults([]);
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const handleSearchSelect = (foundUser) => {
        setSearchQuery('');
        setSearchResults([]);
        onSelectConvo({ otherUser: foundUser, conversationId: null });
    };

    return (
        <div className="sidebar">
            {/* Header */}
            <div className="sidebar-header">
                <span className="sidebar-title">💬 Chats</span>
            </div>

            {/* Search */}
            <div className="search-bar">
                <div className="search-input-wrap">
                    <span className="search-icon">🔍</span>
                    <input
                        className="search-input"
                        placeholder="Search users…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                {/* Search results */}
                {searchResults.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                        {searchResults.map((u) => (
                            <div
                                key={u._id}
                                className="conversation-item"
                                onClick={() => handleSearchSelect(u)}
                            >
                                <div className="avatar-wrap">
                                    <div className="avatar">{getInitials(u.username)}</div>
                                    {u.isOnline && <div className="online-dot" />}
                                </div>
                                <div className="conversation-info">
                                    <div className="conversation-name">{u.username}</div>
                                    <div className="conversation-last-msg">{u.email}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Conversation List */}
            <div className="conversations-list">
                {conversations.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 24, color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                        Search for someone to start chatting
                    </div>
                ) : (
                    conversations.map((c) => (
                        <ConversationItem
                            key={c.conversationId}
                            convo={c}
                            isActive={activeConvo?.otherUser?._id === c.otherUser?._id}
                            onClick={() => onSelectConvo(c)}
                        />
                    ))
                )}
            </div>

            {/* Footer */}
            <div className="sidebar-footer">
                <div className="avatar" style={{ width: 36, height: 36, fontSize: '0.85rem' }}>
                    {getInitials(user?.username)}
                </div>
                <div className="sidebar-footer-info">
                    <div className="sidebar-footer-name">{user?.username}</div>
                    <div className="sidebar-footer-status">● Online</div>
                </div>
                <button className="btn-icon" onClick={logout} title="Logout">⎋</button>
            </div>
        </div>
    );
}
