// src/components/ChatWindow.jsx
// The main chat area: message list, typing indicator, and message input.

import { useState, useEffect, useRef, useCallback } from 'react';
import { format } from 'date-fns';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const getInitials = (name = '') => name.charAt(0).toUpperCase();

const ReadReceipt = ({ status }) => {
    if (status === 'read') return <span className="read-receipt status-read" title="Read">✓✓</span>;
    if (status === 'delivered') return <span className="read-receipt status-delivered" title="Delivered">✓✓</span>;
    return <span className="read-receipt status-sent" title="Sent">✓</span>;
};

const MessageBubble = ({ message, isSent }) => (
    <div className={`message-row ${isSent ? 'sent' : 'received'}`}>
        <div className={`message-bubble ${isSent ? 'sent' : 'received'}`}>
            <div>{message.content}</div>
            <div className="message-meta">
                <span className="message-time">
                    {format(new Date(message.createdAt || Date.now()), 'HH:mm')}
                </span>
                {isSent && <ReadReceipt status={message.status} />}
            </div>
        </div>
    </div>
);

const TypingIndicator = ({ username }) => (
    <div className="typing-indicator">
        <div className="typing-dots">
            <div className="typing-dot" />
            <div className="typing-dot" />
            <div className="typing-dot" />
        </div>
        <span>{username} is typing…</span>
    </div>
);

export default function ChatWindow({ convo, socket }) {
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [partnerTyping, setPartnerTyping] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loadingHistory, setLoadingHistory] = useState(false);

    const messagesEndRef = useRef(null);
    const typingTimerRef = useRef(null);
    const textareaRef = useRef(null);

    const otherUser = convo?.otherUser;
    const isOnline = otherUser?.isOnline;

    // ─── Load chat history ──────────────────────────────────────────────────────
    const loadHistory = useCallback(async (pageNum = 1) => {
        if (!otherUser?._id || loadingHistory) return;
        setLoadingHistory(true);
        try {
            const { data } = await api.get(`/chat/history/${otherUser._id}?page=${pageNum}&limit=30`);
            const newMessages = data.data.messages;
            setMessages((prev) => pageNum === 1 ? newMessages : [...newMessages, ...prev]);
            setHasMore(data.data.pagination.hasMore);
        } catch (err) {
            console.error('Failed to load history:', err);
        } finally {
            setLoadingHistory(false);
        }
    }, [otherUser?._id]); // eslint-disable-line

    useEffect(() => {
        setMessages([]);
        setPage(1);
        if (otherUser?._id) loadHistory(1);
    }, [otherUser?._id]); // eslint-disable-line

    // ─── Socket event listeners ─────────────────────────────────────────────────
    useEffect(() => {
        if (!socket) return;

        const handleReceive = (msg) => {
            if (msg.sender?._id === otherUser?._id || msg.sender === otherUser?._id) {
                setMessages((prev) => [...prev, msg]);
                setPartnerTyping(false);
                // Send read receipt
                if (socket.sendMessageRead) {
                    socket.sendMessageRead(msg.conversationId, msg.sender?._id || msg.sender);
                }
            }
        };

        const handleSent = (msg) => {
            setMessages((prev) =>
                prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]
            );
        };

        const handleTyping = ({ senderId }) => {
            if (senderId === otherUser?._id) setPartnerTyping(true);
        };

        const handleStopTyping = ({ senderId }) => {
            if (senderId === otherUser?._id) setPartnerTyping(false);
        };

        const handleStatusUpdate = ({ messageId, status }) => {
            setMessages((prev) =>
                prev.map((m) => (m._id === messageId ? { ...m, status } : m))
            );
        };

        const handleMessagesRead = ({ conversationId }) => {
            setMessages((prev) =>
                prev.map((m) =>
                    m.conversationId === conversationId ? { ...m, status: 'read' } : m
                )
            );
        };

        socket.on?.('receive_message', handleReceive);
        socket.on?.('message_sent', handleSent);
        socket.on?.('typing', handleTyping);
        socket.on?.('stop_typing', handleStopTyping);
        socket.on?.('message_status_updated', handleStatusUpdate);
        socket.on?.('messages_read', handleMessagesRead);

        return () => {
            socket.off?.('receive_message', handleReceive);
            socket.off?.('message_sent', handleSent);
            socket.off?.('typing', handleTyping);
            socket.off?.('stop_typing', handleStopTyping);
            socket.off?.('message_status_updated', handleStatusUpdate);
            socket.off?.('messages_read', handleMessagesRead);
        };
    }, [socket, otherUser?._id]); // eslint-disable-line

    // Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, partnerTyping]);

    // ─── Send message ───────────────────────────────────────────────────────────
    const handleSend = useCallback(() => {
        const content = input.trim();
        if (!content || !otherUser?._id) return;

        // Optimistic UI update
        const optimistic = {
            _id: `temp-${Date.now()}`,
            sender: { _id: user._id },
            content,
            status: 'sent',
            createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, optimistic]);
        setInput('');

        // Emit via socket
        if (socket?.emit) socket.emit('send_message', { receiverId: otherUser._id, content });
        clearTypingTimer();
    }, [input, otherUser?._id, socket, user._id]); // eslint-disable-line

    // ─── Typing detection ───────────────────────────────────────────────────────
    const clearTypingTimer = () => {
        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };

    const handleInputChange = (e) => {
        setInput(e.target.value);
        if (!isTyping && otherUser?._id) {
            setIsTyping(true);
            socket?.emit?.('typing', { receiverId: otherUser._id });
        }
        clearTypingTimer();
        typingTimerRef.current = setTimeout(() => {
            setIsTyping(false);
            socket?.emit?.('stop_typing', { receiverId: otherUser._id });
        }, 2000);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // ─── No active conversation ─────────────────────────────────────────────────
    if (!convo) {
        return (
            <div className="chat-window">
                <div className="empty-state">
                    <div className="empty-icon">💬</div>
                    <h3>Select a conversation</h3>
                    <p>Choose from your existing chats or search for someone new</p>
                </div>
            </div>
        );
    }

    return (
        <div className="chat-window">
            {/* Header */}
            <div className="chat-header">
                <div className="avatar-wrap">
                    <div className="avatar">{getInitials(otherUser?.username)}</div>
                    {isOnline && <div className="online-dot" />}
                </div>
                <div className="chat-header-info">
                    <div className="chat-header-name">{otherUser?.username}</div>
                    <div className={`chat-header-status ${isOnline ? 'status-online' : ''}`}>
                        {isOnline ? '● Online' : '○ Offline'}
                    </div>
                </div>
            </div>

            {/* Messages */}
            <div className="messages-container">
                {hasMore && (
                    <button
                        onClick={() => { const next = page + 1; setPage(next); loadHistory(next); }}
                        style={{ alignSelf: 'center', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-full)', padding: '6px 16px', color: 'var(--color-text-secondary)', fontSize: '0.8rem', cursor: 'pointer', marginBottom: 8 }}
                    >
                        {loadingHistory ? 'Loading…' : '↑ Load older messages'}
                    </button>
                )}

                {messages.map((msg) => {
                    const isSent = (msg.sender?._id || msg.sender) === user._id;
                    return <MessageBubble key={msg._id} message={msg} isSent={isSent} />;
                })}

                {partnerTyping && <TypingIndicator username={otherUser?.username} />}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="message-input-area">
                <div className="message-input-row">
                    <textarea
                        ref={textareaRef}
                        className="message-input"
                        placeholder={`Message ${otherUser?.username}…`}
                        value={input}
                        onChange={handleInputChange}
                        onKeyDown={handleKeyDown}
                        rows={1}
                    />
                    <button className="send-btn" onClick={handleSend} disabled={!input.trim()}>
                        ➤
                    </button>
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginTop: 4, paddingLeft: 4 }}>
                    Press Enter to send · Shift+Enter for new line
                </div>
            </div>
        </div>
    );
}
