import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { API_URL } from '../constants/theme';

const AUTH_USER_KEY = 'fq_auth_user';
const AUTH_TOKEN_KEY = 'fq_auth_token';

type User = {
  user_id: string;
  name: string;
  email: string;
  picture?: string;
  bio?: string;
  username?: string;
  [key: string]: any;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  loginWithGoogle: () => Promise<void>;
  handleGoogleCallback: (sessionId: string) => Promise<User>;
  logout: () => Promise<void>;
  refetchUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const setUser = useCallback(async (userData: User | null, token?: string) => {
    setUserState(userData);
    if (userData) {
      await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
      if (token) await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      await AsyncStorage.removeItem(AUTH_USER_KEY);
      await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
    }
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      // CRITICAL: Skip auth check if we're handling an OAuth callback
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.hash?.includes('session_id=')) {
        setLoading(false);
        return;
      }

      const storedUser = await AsyncStorage.getItem(AUTH_USER_KEY);
      if (storedUser) setUserState(JSON.parse(storedUser));

      const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_URL}/api/auth/me`, { headers });
      if (res.ok) {
        const userData = await res.json();
        setUserState(userData);
        await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
      } else if (res.status === 401 && !storedUser) {
        await setUser(null);
      }
    } catch {
      // Network error — keep stored user
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  useEffect(() => { checkAuth(); }, [checkAuth]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Login failed');
    await setUser(data.user, data.session_token);
    return data.user;
  };

  const register = async (name: string, email: string, password: string): Promise<User> => {
    const res = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Registration failed');
    await setUser(data.user, data.session_token);
    return data.user;
  };

  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  const loginWithGoogle = async () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const redirectUrl = window.location.origin + '/';
      window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
    } else {
      // Native: use expo-web-browser
      const redirectUrl = `${API_URL}/`;
      const result = await WebBrowser.openAuthSessionAsync(
        `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`,
        redirectUrl
      );
      if (result.type === 'success' && result.url) {
        const hash = result.url.split('#')[1] || '';
        const params = new URLSearchParams(hash);
        const sessionId = params.get('session_id');
        if (sessionId) await handleGoogleCallback(sessionId);
      }
    }
  };

  const handleGoogleCallback = async (sessionId: string): Promise<User> => {
    const res = await fetch(`${API_URL}/api/auth/google/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Google login failed');
    await setUser(data.user, data.session_token);
    return data.user;
  };

  const logout = async () => {
    try {
      const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {}
    await setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, handleGoogleCallback, logout, refetchUser: checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};
