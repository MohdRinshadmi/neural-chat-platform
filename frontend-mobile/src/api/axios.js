// src/api/axios.js — React Native Axios with SecureStore token management

import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = 'http://YOUR_BACKEND_IP:5001/api'; // ← Update IP for physical devices

const api = axios.create({
    baseURL: BASE_URL,
    headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
    const token = await SecureStore.getItemAsync('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

let isRefreshing = false;
let queue = [];

api.interceptors.response.use(
    (r) => r,
    async (error) => {
        const original = error.config;
        if (error.response?.status === 401 && error.response?.data?.code === 'TOKEN_EXPIRED' && !original._retry) {
            if (isRefreshing) {
                return new Promise((resolve, reject) => queue.push({ resolve, reject }))
                    .then((t) => { original.headers.Authorization = `Bearer ${t}`; return api(original); });
            }
            original._retry = true;
            isRefreshing = true;
            try {
                const refreshToken = await SecureStore.getItemAsync('refreshToken');
                const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
                const { accessToken, refreshToken: newRT } = data.data;
                await SecureStore.setItemAsync('accessToken', accessToken);
                await SecureStore.setItemAsync('refreshToken', newRT);
                queue.forEach((p) => p.resolve(accessToken));
                queue = [];
                original.headers.Authorization = `Bearer ${accessToken}`;
                return api(original);
            } catch (e) {
                queue.forEach((p) => p.reject(e));
                queue = [];
                await SecureStore.deleteItemAsync('accessToken');
                return Promise.reject(e);
            } finally { isRefreshing = false; }
        }
        return Promise.reject(error);
    }
);

export default api;
