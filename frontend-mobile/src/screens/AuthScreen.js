// src/screens/AuthScreen.js
// Login/Register screen for React Native.

import React, { useState } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet,
    KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
    Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';

export default function AuthScreen() {
    const [tab, setTab] = useState('login');
    const [form, setForm] = useState({ username: '', email: '', password: '' });
    const { login, register, loading, error } = useAuth();

    const update = (field) => (val) => setForm((f) => ({ ...f, [field]: val }));

    const handleSubmit = async () => {
        const success = tab === 'login'
            ? await login({ email: form.email, password: form.password })
            : await register(form);
        if (!success) Alert.alert('Error', error || 'Something went wrong');
    };

    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                {/* Logo */}
                <View style={styles.logoWrap}>
                    <Text style={styles.logoEmoji}>💬</Text>
                    <Text style={styles.logoTitle}>ChatApp</Text>
                    <Text style={styles.logoSub}>Real-time messaging, reimagined</Text>
                </View>

                {/* Tabs */}
                <View style={styles.tabRow}>
                    <TouchableOpacity style={[styles.tab, tab === 'login' && styles.tabActive]} onPress={() => setTab('login')}>
                        <Text style={[styles.tabText, tab === 'login' && styles.tabTextActive]}>Sign In</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.tab, tab === 'register' && styles.tabActive]} onPress={() => setTab('register')}>
                        <Text style={[styles.tabText, tab === 'register' && styles.tabTextActive]}>Sign Up</Text>
                    </TouchableOpacity>
                </View>

                {/* Form */}
                <View style={styles.card}>
                    {tab === 'register' && (
                        <>
                            <Text style={styles.label}>Username</Text>
                            <TextInput style={styles.input} placeholder="e.g. johndoe" placeholderTextColor="#555d72"
                                value={form.username} onChangeText={update('username')} autoCapitalize="none" />
                        </>
                    )}

                    <Text style={styles.label}>Email</Text>
                    <TextInput style={styles.input} placeholder="you@example.com" placeholderTextColor="#555d72"
                        value={form.email} onChangeText={update('email')} autoCapitalize="none" keyboardType="email-address" />

                    <Text style={styles.label}>Password</Text>
                    <TextInput style={styles.input} placeholder="••••••••" placeholderTextColor="#555d72"
                        value={form.password} onChangeText={update('password')} secureTextEntry />

                    <TouchableOpacity style={styles.btnPrimary} onPress={handleSubmit} disabled={loading}>
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <Text style={styles.btnPrimaryText}>{tab === 'login' ? 'Sign In →' : 'Create Account →'}</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0d0f14' },
    scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    logoWrap: { alignItems: 'center', marginBottom: 32 },
    logoEmoji: { fontSize: 52, marginBottom: 8 },
    logoTitle: { fontSize: 28, fontWeight: '700', color: '#a78bfa', letterSpacing: -0.5 },
    logoSub: { color: '#8b92a8', fontSize: 13, marginTop: 4 },
    tabRow: { flexDirection: 'row', backgroundColor: '#1a1e2a', borderRadius: 12, padding: 4, marginBottom: 20, width: '100%' },
    tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
    tabActive: { backgroundColor: '#6c63ff', shadowColor: '#6c63ff', shadowOpacity: 0.4, shadowRadius: 8, elevation: 5 },
    tabText: { color: '#8b92a8', fontWeight: '600', fontSize: 14 },
    tabTextActive: { color: '#fff' },
    card: { width: '100%', backgroundColor: '#13161e', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
    label: { color: '#8b92a8', fontSize: 13, fontWeight: '600', marginBottom: 6 },
    input: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, color: '#e8eaf0', fontSize: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginBottom: 16 },
    btnPrimary: { backgroundColor: '#6c63ff', borderRadius: 12, paddingVertical: 14, alignItems: 'center', shadowColor: '#6c63ff', shadowOpacity: 0.4, shadowRadius: 10, elevation: 6 },
    btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
