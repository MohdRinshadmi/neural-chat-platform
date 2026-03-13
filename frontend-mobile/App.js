// App.js — Root React Native component.
// Sets up navigation, Socket.IO connection, and online user tracking.

import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { io } from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import AuthScreen from './src/screens/AuthScreen';
import ConversationsScreen from './src/screens/ConversationsScreen';
import ChatScreen from './src/screens/ChatScreen';

const Stack = createNativeStackNavigator();
const SOCKET_URL = 'http://YOUR_BACKEND_IP:5001'; // ← Update for physical devices

const ChatNavigator = () => {
    const { user } = useAuth();
    const socketRef = useRef(null);
    const [onlineUsers, setOnlineUsers] = useState(new Set());

    useEffect(() => {
        if (!user) return;
        let socket;
        const connect = async () => {
            const token = await SecureStore.getItemAsync('accessToken');
            socket = io(SOCKET_URL, {
                auth: { token },
                transports: ['websocket'],
                reconnectionAttempts: 5,
            });
            socketRef.current = socket;
            socket.on('user_online', ({ userId }) =>
                setOnlineUsers((p) => new Set([...p, userId]))
            );
            socket.on('user_offline', ({ userId }) =>
                setOnlineUsers((p) => { const n = new Set(p); n.delete(userId); return n; })
            );
        };
        connect();
        return () => socket?.disconnect();
    }, [user]);

    return (
        <Stack.Navigator
            screenOptions={{
                headerStyle: { backgroundColor: '#13161e' },
                headerTintColor: '#e8eaf0',
                headerTitleStyle: { fontWeight: '700' },
                headerShadowVisible: false,
            }}
        >
            <Stack.Screen name="Conversations" options={{ title: 'Chats', headerShown: false }}>
                {(props) => <ConversationsScreen {...props} onlineUsers={onlineUsers} />}
            </Stack.Screen>
            <Stack.Screen
                name="Chat"
                options={({ route }) => ({
                    title: route.params?.otherUser?.username || 'Chat',
                    headerBackTitle: 'Back',
                })}
            >
                {(props) => <ChatScreen {...props} socket={socketRef.current} />}
            </Stack.Screen>
        </Stack.Navigator>
    );
};

const RootNavigator = () => {
    const { user, isInitializing } = useAuth();
    if (isInitializing) return null;
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            {!user ? (
                <Stack.Screen name="Auth" component={AuthScreen} />
            ) : (
                <Stack.Screen name="Main" component={ChatNavigator} />
            )}
        </Stack.Navigator>
    );
};

export default function App() {
    return (
        <AuthProvider>
            <NavigationContainer>
                <StatusBar style="light" />
                <RootNavigator />
            </NavigationContainer>
        </AuthProvider>
    );
}
