// src/pages/AuthPage.jsx
// Login + Register page with tabbed UI.

import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
    const [tab, setTab] = useState('login');
    const [form, setForm] = useState({ username: '', email: '', password: '' });
    const { login, register, loading, error, clearError } = useAuth();

    const handleChange = (e) => {
        clearError();
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (tab === 'login') {
            await login({ email: form.email, password: form.password });
        } else {
            await register(form);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-logo">
                    <h1>💬 ChatApp</h1>
                    <p>Real-time messaging, reimagined</p>
                </div>

                <div className="auth-tabs">
                    <button className={`auth-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => setTab('login')}>
                        Sign In
                    </button>
                    <button className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => setTab('register')}>
                        Sign Up
                    </button>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <form onSubmit={handleSubmit}>
                    {tab === 'register' && (
                        <div className="form-group">
                            <label className="form-label">Username</label>
                            <input
                                className="form-input"
                                name="username"
                                placeholder="e.g. johndoe"
                                value={form.username}
                                onChange={handleChange}
                                required
                                minLength={3}
                            />
                        </div>
                    )}

                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <input
                            className="form-input"
                            type="email"
                            name="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            className="form-input"
                            type="password"
                            name="password"
                            placeholder="••••••••"
                            value={form.password}
                            onChange={handleChange}
                            required
                            minLength={8}
                        />
                    </div>

                    <button className="btn btn-primary" type="submit" disabled={loading}>
                        {loading ? '⏳ Loading…' : tab === 'login' ? '→ Sign In' : '→ Create Account'}
                    </button>
                </form>
            </div>
        </div>
    );
}
