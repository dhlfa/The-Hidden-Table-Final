import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import type { AuthUser } from '../types';
import { getCurrentUser, loginWithGoogle as loginWithGoogleApi, logout as logoutApi } from '../services/authApi';
import { getSessionToken, setSessionToken, clearSessionToken } from '../services/session';

interface AuthContextValue {
  currentUser: AuthUser | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  /** True only while the very first session check (on app load) is in flight. */
  authLoading: boolean;
  /** True while a login/logout/refresh request is in flight, for button-level spinners. */
  actionPending: boolean;
  authError: string | null;
  loginWithGoogle: (idToken: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  /** Set by MainChamber right after a successful login when guest data exists, consumed by the migration modal. */
  pendingMigration: boolean;
  setPendingMigration: (value: boolean) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [actionPending, setActionPending] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingMigration, setPendingMigration] = useState(false);
  const initRan = useRef(false);

  useEffect(() => {
    // Guard against React Strict Mode's intentional double-invoke of effects in dev.
    if (initRan.current) return;
    initRan.current = true;

    let cancelled = false;
    (async () => {
      if (!getSessionToken()) {
        if (!cancelled) setAuthLoading(false);
        return;
      }
      try {
        const user = await getCurrentUser();
        if (cancelled) return;
        if (user) {
          setCurrentUser(user);
        } else {
          // Invalid/expired token — silently drop back to guest mode.
          clearSessionToken();
        }
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const loginWithGoogle = useCallback(async (idToken: string) => {
    setActionPending(true);
    setAuthError(null);
    try {
      const { user, sessionToken } = await loginWithGoogleApi(idToken);
      setSessionToken(sessionToken);
      setCurrentUser(user);
      return user;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal masuk dengan Google.';
      setAuthError(message);
      throw error;
    } finally {
      setActionPending(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setActionPending(true);
    try {
      await logoutApi().catch(() => undefined);
    } finally {
      clearSessionToken();
      setCurrentUser(null);
      setActionPending(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getSessionToken()) return;
    const user = await getCurrentUser();
    if (user) {
      setCurrentUser(user);
    } else {
      clearSessionToken();
      setCurrentUser(null);
    }
  }, []);

  const value: AuthContextValue = {
    currentUser,
    isAuthenticated: currentUser !== null,
    isGuest: currentUser === null,
    authLoading,
    actionPending,
    authError,
    loginWithGoogle,
    logout,
    refreshUser,
    pendingMigration,
    setPendingMigration,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
