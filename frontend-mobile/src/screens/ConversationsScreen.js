// src/screens/ConversationsScreen.js
// Shows the list of conversations and a search bar to find new users.

import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, FlatList, TouchableOpacity, StyleSheet,
    TextInput, ActivityIndicator, RefreshControl,
} from 'react-native';
import { format } from 'date-fns';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Avatar = ({ name, isOnline, size = 44 }) => (
    <View style={{ position: 'relative' }}>
        <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>
                {name?.charAt(0).toUpperCase()}
            </Text>
        </View>
        {isOnline && <View style={styles.onlineDot} />}
    </View>
);

export default function ConversationsScreen({ navigation, onlineUsers = new Set() }) {
    const { user, logout } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [search, setSearch] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const loadConversations = useCallback(async () => {
        try {
            const { data } = await api.get('/chat/conversations');
            const mapped = data.data.conversations.map((c) => {
                const lm = c.lastMessage;
                const isSender = lm.sender.toString() === user._id;
                const other = isSender ? c.receiverInfo?.[0] : c.senderInfo?.[0];
                return { conversationId: c._id, lastMessage: lm, otherUser: other };
            });
            setConversations(mapped);
        } catch (e) { console.error(e); }
    }, [user]);

    useEffect(() => { loadConversations(); }, [loadConversations]);

    useEffect(() => {
        if (search.length < 2) { setSearchResults([]); return; }
        const t = setTimeout(async () => {
            try {
                const { data } = await api.get(`/users/search?q=${search}`);
                setSearchResults(data.data.users);
            } catch { setSearchResults([]); }
        }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const onRefresh = async () => {
        setRefreshing(true);
        await loadConversations();
        setRefreshing(false);
    };

    const openChat = (otherUser) => {
        navigation.navigate('Chat', { otherUser });
        setSearch('');
        setSearchResults([]);
    };

    const renderItem = ({ item }) => {
        const other = item.otherUser;
        const isOnline = onlineUsers.has(other?._id?.toString());
        return (
            <TouchableOpacity style={styles.item} onPress={() => openChat(other)}>
                <Avatar name={other?.username} isOnline={isOnline} />
                <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>{other?.username}</Text>
                    <Text style={styles.itemLast} numberOfLines={1}>
                        {item.lastMessage?.content?.slice(0, 50) || ''}
                    </Text>
                </View>
                <Text style={styles.itemTime}>
                    {item.lastMessage?.createdAt ? format(new Date(item.lastMessage.createdAt), 'HH:mm') : ''}
                </Text>
            </TouchableOpacity>
        );
    };

    const renderSearchResult = ({ item }) => (
        <TouchableOpacity style={styles.item} onPress={() => openChat(item)}>
            <Avatar name={item.username} isOnline={onlineUsers.has(item._id)} />
            <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.username}</Text>
                <Text style={styles.itemLast}>{item.email}</Text>
            </View>
        </TouchableOpacity>
    );

    const data = search.length >= 2 ? searchResults : conversations;
    const renderFn = search.length >= 2 ? renderSearchResult : renderItem;

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>💬 Chats</Text>
                <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
                    <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={styles.searchWrap}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search users…"
                    placeholderTextColor="#555d72"
                    value={search}
                    onChangeText={setSearch}
                />
            </View>

            {/* List */}
            <FlatList
                data={data}
                keyExtractor={(item) => item._id || item.conversationId || item.otherUser?._id}
                renderItem={renderFn}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6c63ff" />}
                ListEmptyComponent={
                    <Text style={styles.emptyText}>
                        {search.length >= 2 ? 'No users found' : 'No conversations yet'}
                    </Text>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0d0f14' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 60, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' },
    headerTitle: { fontSize: 22, fontWeight: '700', color: '#a78bfa' },
    logoutBtn: { padding: 8 },
    logoutText: { color: '#ff5c7a', fontSize: 13, fontWeight: '600' },
    searchWrap: { padding: 12, paddingTop: 10 },
    searchInput: { backgroundColor: '#1a1e2a', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, color: '#e8eaf0', fontSize: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)' },
    avatar: { backgroundColor: '#6c63ff', alignItems: 'center', justifyContent: 'center' },
    onlineDot: { position: 'absolute', bottom: 1, right: 1, width: 11, height: 11, borderRadius: 6, backgroundColor: '#10d48e', borderWidth: 2, borderColor: '#0d0f14' },
    itemInfo: { flex: 1, minWidth: 0 },
    itemName: { color: '#e8eaf0', fontWeight: '600', fontSize: 15 },
    itemLast: { color: '#8b92a8', fontSize: 12, marginTop: 2 },
    itemTime: { color: '#555d72', fontSize: 11 },
    emptyText: { textAlign: 'center', color: '#555d72', marginTop: 60, fontSize: 14 },
});
