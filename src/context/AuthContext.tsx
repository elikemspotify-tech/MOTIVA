import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { ChallengeProgress, CreativeDNA, UserSession } from '../types/motiva';

export interface AuthConfig {
  googleAuthConfigured: boolean;
  adminPasscodeConfigured: boolean;
  geminiConfigured: boolean;
  persistenceMode: 'local-json' | 'memory-fallback';
}

interface AuthContextValue {
  session: UserSession | null;
  authConfig: AuthConfig | null;
  guestBookmarks: string[];
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  loginDemoUser: () => Promise<UserSession>;
  loginDemoAdmin: () => Promise<UserSession>;
  loginLocalCreator: (dna: CreativeDNA) => Promise<UserSession>;
  loginAdminPasscode: (passcode: string) => Promise<UserSession>;
  logout: () => void;
  updateDna: (dna: CreativeDNA) => Promise<void>;
  toggleBookmark: (opportunityId: string) => Promise<void>;
  isBookmarked: (opportunityId: string) => boolean;
  updatePlaygroundProgress: (
    challengeId: string,
    progress: ChallengeProgress
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Token lives strictly in React memory (never persisted in localStorage/sessionStorage)
  const [session, setSession] = useState<UserSession | null>(null);
  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);
  const [guestBookmarks, setGuestBookmarks] = useState<string[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    apiFetch<AuthConfig>('/api/auth/config')
      .then(setAuthConfig)
      .catch(() => {
        setAuthConfig({
          googleAuthConfigured: false,
          adminPasscodeConfigured: false,
          geminiConfigured: false,
          persistenceMode: 'memory-fallback',
        });
      });
  }, []);

  const openAuthModal = useCallback(() => setIsAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);

  const loginDemoUser = useCallback(async () => {
    const res = await apiFetch<{ session: UserSession }>('/api/auth/demo-user', {
      method: 'POST',
    });
    setSession(res.session);
    setIsAuthModalOpen(false);
    return res.session;
  }, []);

  const loginDemoAdmin = useCallback(async () => {
    const res = await apiFetch<{ session: UserSession }>('/api/auth/demo-admin', {
      method: 'POST',
    });
    setSession(res.session);
    setIsAuthModalOpen(false);
    return res.session;
  }, []);

  const loginLocalCreator = useCallback(async (dna: CreativeDNA) => {
    const res = await apiFetch<{ session: UserSession }>('/api/auth/local-creator', {
      method: 'POST',
      body: JSON.stringify({ creativeDNA: dna }),
    });
    setSession(res.session);
    setIsAuthModalOpen(false);
    return res.session;
  }, []);

  const loginAdminPasscode = useCallback(async (passcode: string) => {
    const res = await apiFetch<{ session: UserSession }>('/api/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
    setSession(res.session);
    setIsAuthModalOpen(false);
    return res.session;
  }, []);

  const logout = useCallback(() => {
    setSession(null);
  }, []);

  const updateDna = useCallback(
    async (dna: CreativeDNA) => {
      if (!session) {
        await loginLocalCreator(dna);
        return;
      }
      const res = await apiFetch<{ session: UserSession }>(
        '/api/profile/dna',
        {
          method: 'PUT',
          body: JSON.stringify({ creativeDNA: dna }),
        },
        session.token
      );
      setSession(res.session);
    },
    [session, loginLocalCreator]
  );

  const toggleBookmark = useCallback(
    async (opportunityId: string) => {
      if (!session) {
        setGuestBookmarks((prev) =>
          prev.includes(opportunityId)
            ? prev.filter((id) => id !== opportunityId)
            : [opportunityId, ...prev]
        );
        return;
      }
      const res = await apiFetch<{ bookmarks: string[] }>(
        `/api/bookmarks/${encodeURIComponent(opportunityId)}`,
        { method: 'POST' },
        session.token
      );
      setSession((prev) => (prev ? { ...prev, bookmarks: res.bookmarks } : null));
    },
    [session]
  );

  const isBookmarked = useCallback(
    (opportunityId: string) => {
      if (session) return session.bookmarks.includes(opportunityId);
      return guestBookmarks.includes(opportunityId);
    },
    [session, guestBookmarks]
  );

  const updatePlaygroundProgress = useCallback(
    async (challengeId: string, progress: ChallengeProgress) => {
      if (!session) {
        setIsAuthModalOpen(true);
        throw new Error('Sign in or enter Demo Mode to save Playground progress.');
      }
      const res = await apiFetch<{ playgroundProgress: Record<string, ChallengeProgress> }>(
        `/api/playground/progress/${encodeURIComponent(challengeId)}`,
        {
          method: 'PUT',
          body: JSON.stringify(progress),
        },
        session.token
      );
      setSession((prev) =>
        prev ? { ...prev, playgroundProgress: res.playgroundProgress } : null
      );
    },
    [session]
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        authConfig,
        guestBookmarks,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        loginDemoUser,
        loginDemoAdmin,
        loginLocalCreator,
        loginAdminPasscode,
        logout,
        updateDna,
        toggleBookmark,
        isBookmarked,
        updatePlaygroundProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
