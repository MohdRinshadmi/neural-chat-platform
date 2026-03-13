// src/screens/ChatScreen.js
// Full-featured React Native chat screen with message bubbles,
// typing indicator, read receipts, and real-time socket events.

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
    KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { format } from 'date-fns';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

// ─── Read Receipt ──────────────────────────────────────────
const ReadReceipt = ({ status }) => {
    const color = status === 'read' ? '#10d48e' : status === 'delivered' ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.35)';
    return <Text style={{ color, fontSize: 11, marginLeft: 4 }}>{status === 'sent' ? '✓' : '✓✓'}</Text>;
};

// ─── Typing Indicator ──────────────────────────────────────
const TypingIndicator = () => (
    <View style={styles.typingWrap}>
        <View style={styles.typingBubble}>
            <Text style={styles.typingText}>Typing...</Text>
        </View>
    </View>
);

// ─── Message Bubble ────────────────────────────────────────
const MessageBubble = ({ message, isSent }) => (
    <View style={[styles.msgRow, isSent ? styles.msgRowSent : styles.msgRowReceived]}>
        <View style={[styles.bubble, isSent ? styles.bubbleSent : styles.bubbleReceived]}>
            <Text style={[styles.bubbleText, !isSent && { color: '#e8eaf0' }]}>{message.content}</Text>
            <View style={styles.bubbleMeta}>
                <Text style={styles.msgTime}>{format(new Date(message.createdAt || Date.now()), 'HH:mm')}</Text>
                {isSent && <ReadReceipt status={message.status} />}
            </View>
        </View>
    </View>
);

export default function ChatScreen({ route, socket }) {
    const { otherUser } = route.params;
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [partnerTyping, setPartnerTyping] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    const flatListRef = useRef(null);
    const typingTimer = useRef(null);

    // ─── Load History ────────────────────────────────────────
    const loadHistory = useCallback(async (p = 1) => {
        if (loading) return;
        setLoading(true);
        try {
            const { data } = await api.get(`/chat/history/${otherUser._id}?page=${p}&limit=30`);
            const msgs = data.data.messages;
            setMessages((prev) => p === 1 ? msgs : [...msgs, ...prev]);
            setHasMore(data.data.pagination.hasMore);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [otherUser._id]); // eslint-disable-line

    useEffect(() => { loadHistory(1); }, [otherUser._id]); // eslint-disable-line

    // ─── Socket Events ───────────────────────────────────────
    useEffect(() => {
        if (!socket) return;

        const handleReceive = (msg) => {
            if (msg.sender?._id === otherUser._id || msg.sender === otherUser._id) {
                setMessages((prev) => [...prev, msg]);
                setPartnerTyping(false);
                socket.emit('message_read', { conversationId: msg.conversationId, senderId: otherUser._id });
            }
        };
        const handleSent = (msg) => setMessages((p) => p.some((m) => m._id === msg._id) ? p : [...p, msg]);
        const handleTyping = ({ senderId }) => { if (senderId === otherUser._id) setPartnerTyping(true); };
        const handleStopTyping = ({ senderId }) => { if (senderId === otherUser._id) setPartnerTyping(false); };
        const handleStatus = ({ messageId, status }) =>
            setMessages((p) => p.map((m) => m._id === messageId ? { ...m, status } : m));
        const handleRead = () =>
            setMessages((p) => p.map((m) => ({ ...m, status: 'read' })));

        socket.on('receive_message', handleReceive);
        socket.on('message_sent', handleSent);
        socket.on('typing', handleTyping);
        socket.on('stop_typing', handleStopTyping);
        socket.on('message_status_updated', handleStatus);
        socket.on('messages_read', handleRead);

        return () => {
            socket.off('receive_message', handleReceive);
            socket.off('message_sent', handleSent);
            socket.off('typing', handleTyping);
            socket.off('stop_typing', handleStopTyping);
            socket.off('message_status_updated', handleStatus);
            socket.off('messages_read', handleRead);
        };
    }, [socket, otherUser._id]); // eslint-disable-line

    // ─── Send ────────────────────────────────────────────────
    const handleSend = () => {
        const content = input.trim();
        if (!content) return;
        const optimistic = { _id: `temp-${Date.now()}`, sender: user._id, content, status: 'sent', createdAt: new Date().toISOString() };
        setMessages((p) => [...p, optimistic]);
        setInput('');
        socket?.emit('send_message', { receiverId: otherUser._id, content });
        clearTimeout(typingTimer.current);
        socket?.emit('stop_typing', { receiverId: otherUser._id });
        setIsTyping(false);
    };

    // ─── Typing ──────────────────────────────────────────────
    const handleInputChange = (text) => {
        setInput(text);
        if (!isTyping) { socket?.emit('typing', { receiverId: otherUser._id }); setIsTyping(true); }
        clearTimeout(typingTimer.current);
        typingTimer.current = setTimeout(() => {
            socket?.emit('stop_typing', { receiverId: otherUser._id });
            setIsTyping(false);
        }, 2000);
    };

    const renderItem = ({ item }) => (
        <MessageBubble message={item} isSent={(item.sender?._id || item.sender) === user._id} />
    );

    const ListHeader = () => hasMore ? (
        <TouchableOpacity onPress={() => { const next = page + 1; setPage(next); loadHistory(next); }} style={styles.loadMore}>
            {loading ? <ActivityIndicator color="#6c63ff" size="small" /> : <Text style={styles.loadMoreText}>↑ Load older</Text>}
        </TouchableOpacity>
    ) : null;

    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
            <FlatList
                ref={flatListRef}
                data={[...messages, ...(partnerTyping ? ['typing'] : [])]}
                keyExtractor={(item, i) => (typeof item === 'string' ? 'typing' : item._id || String(i))}
                renderItem={({ item }) => typeof item === 'string' ? <TypingIndicator /> : renderItem({ item })}
                ListHeaderComponent={<ListHeader />}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
                contentContainerStyle={styles.msgList}
            />

            {/* Input */}
            <View style={styles.inputRow}>
                <TextInput
                    style={styles.input}
                    placeholder={`Message ${otherUser.username}…`}
                    placeholderTextColor="#555d72"
                    value={input}
                    onChangeText={handleInputChange}
                    multiline
                />
                <TouchableOpacity style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]} onPress={handleSend} disabled={!input.trim()}>
                    <Text style={styles.sendIcon}>➤</Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0d0f14' },
    msgList: { padding: 12, gap: 6, paddingBottom: 4 },
    msgRow: { marginVertical: 2 },
    msgRowSent: { alignItems: 'flex-end' },
    msgRowReceived: { alignItems: 'flex-start' },
    bubble: { maxWidth: '75%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
    bubbleSent: { backgroundColor: '#6c63ff', borderBottomRightRadius: 4 },
    bubbleReceived: { backgroundColor: '#1e2233', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
    bubbleText: { color: '#fff', fontSize: 15, lineHeight: 22 },
    bubbleMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4 },
    msgTime: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
    typingWrap: { alignItems: 'flex-start', marginVertical: 4 },
    typingBubble: { backgroundColor: '#1e2233', borderRadius: 18, borderBottomLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
    typingText: { color: '#8b92a8', fontSize: 13, fontStyle: 'italic' },
    loadMore: { alignItems: 'center', paddingVertical: 12 },
    loadMoreText: { color: '#6c63ff', fontSize: 13, fontWeight: '600' },
    inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, backgroundColor: '#13161e', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
    input: { flex: 1, backgroundColor: '#1a1e2a', borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, color: '#e8eaf0', fontSize: 15, maxHeight: 120, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#6c63ff', alignItems: 'center', justifyContent: 'center', shadowColor: '#6c63ff', shadowOpacity: 0.4, shadowRadius: 8, elevation: 5 },
    sendBtnDisabled: { opacity: 0.4, shadowOpacity: 0 },
    sendIcon: { color: '#fff', fontSize: 16 },
});
