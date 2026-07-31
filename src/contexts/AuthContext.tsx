import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, resolveMode, tokenStore, type Mode } from '@/services/api';
import type { User } from '@/types';

interface AuthValue {
  user: User | null;
  mode: Mode;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<void>;
  register: (input: {
    full_name: string; email: string; password: string; institution?: string; invite_code?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  /** True when this account owns the deployment and may manage other people. */
  isOwner: boolean;
}

const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<Mode>('unknown');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const m = await resolveMode();
      if (!alive) return;
      setMode(m);
      if (!tokenStore.get()) {
        setLoading(false);
        return;
      }
      try {
        const me = await authApi.me();
        if (alive) setUser(me);
      } catch {
        tokenStore.clear();
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string, remember = false) => {
    const res = await authApi.login(email, password, remember);
    setUser(res.user);
  }, []);

  const register = useCallback<AuthValue['register']>(async (input) => {
    const res = await authApi.register(input);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, mode, loading, login, register, logout, isOwner: user?.role === 'admin' }),
    [user, mode, loading, login, register, logout],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
