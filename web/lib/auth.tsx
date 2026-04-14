'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api';

interface AuthUser { id: string; email: string }

interface AuthCtx {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

const STORAGE_KEY = 'autodeals_token';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = window.localStorage.getItem(STORAGE_KEY);
    if (!t) { setLoading(false); return; }
    setToken(t);
    api<AuthUser>('/auth/me')
      .then(setUser)
      .catch(() => {
        window.localStorage.removeItem(STORAGE_KEY);
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAuth = useCallback(async (path: string, email: string, password: string) => {
    const res = await api<{ token: string; user: AuthUser }>(`/auth/${path}`, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    window.localStorage.setItem(STORAGE_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
  }, []);

  const login = useCallback((e: string, p: string) => handleAuth('login', e, p), [handleAuth]);
  const signup = useCallback((e: string, p: string) => handleAuth('signup', e, p), [handleAuth]);

  const logout = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, token, loading, login, signup, logout }}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
