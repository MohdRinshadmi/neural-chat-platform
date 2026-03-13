// src/context/AuthContext.js
// React Native auth context using SecureStore for token persistence.

import React, { createContext, useContext, useState, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isInitializing, setIsInitializing] = useState(true);

    // Restore session on app mount
    React.useEffect(() => {
        const restore = async () => {
            try {
                const userStr = await SecureStore.getItemAsync('user');
                if (userStr) setUser(JSON.parse(userStr));
            } finally {
                setIsInitializing(false);
            }
        };
        restore();
    }, []);

    const saveSession = async (userData, accessToken, refreshToken) => {
        await SecureStore.setItemAsync('accessToken', accessToken);
        await SecureStore.setItemAsync('refreshToken', refreshToken);
        await SecureStore.setItemAsync('user', JSON.stringify(userData));
        setUser(userData);
    };

    const register = useCallback(async ({ username, email, password }) => {
        setLoading(true); setError(null);
        try {
            const { data } = await api.post('/auth/register', { username, email, password });
            await saveSession(data.data.user, data.data.accessToken, data.data.refreshToken);
            return true;
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed'); return false;
        } finally { setLoading(false); }
    }, []);

    const login = useCallback(async ({ email, password }) => {
        setLoading(true); setError(null);
        try {
            const { data } = await api.post('/auth/login', { email, password });
            await saveSession(data.data.user, data.data.accessToken, data.data.refreshToken);
            return true;
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed'); return false;
        } finally { setLoading(false); }
    }, []);

    const logout = useCallback(async () => {
        try {
            const refreshToken = await SecureStore.getItemAsync('refreshToken');
            await api.post('/auth/logout', { refreshToken });
        } finally {
            await SecureStore.deleteItemAsync('accessToken');
            await SecureStore.deleteItemAsync('refreshToken');
            await SecureStore.deleteItemAsync('user');
            setUser(null);
        }
    }, []);

    const clearError = () => setError(null);

    return (
        <AuthContext.Provider value={{ user, loading, error, isInitializing, register, login, logout, clearError }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be within AuthProvider');
    return ctx;
};
