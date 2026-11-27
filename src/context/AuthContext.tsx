import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { apiFetch } from '../lib/api';
import {
  firebaseConfigError,
  frontendFirebaseProjectId,
  isFirebaseConfigured,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeToFirebaseAuth,
} from '../lib/firebase';
import { ChallengeProgress, CreativeDNA, UserSession } from '../types/motiva';

export interface AuthConfig {
  googleAuthConfigured: boolean;
  firebaseProjectId?: string | null;
  firebaseEnvMismatch?: boolean;
  adminPasscodeConfigured: boolean;
  geminiConfigured: boolean;
  persistenceMode: 'local-json' | 'memory-fallback';
}

interface AuthContextValue {
  session: UserSession | null;
  authConfig: AuthConfig | null;
  googleAuthReady: boolean;
  firebaseMismatchMessage: string | null;
  authLoading: boolean;
  guestBookmarks: string[];
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  loginWithGoogle: () => Promise<UserSession>;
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
  const [authLoading, setAuthLoading] = useState(false);
  const [guestBookmarks, setGuestBookmarks] = useState<string[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const sessionRef = useRef<UserSession | null>(null);
  const googleSignInInFlightRef = useRef(false);

  const applySession = useCallback((next: UserSession | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  useEffect(() => {
    apiFetch<AuthConfig>('/api/auth/config')
      .then(setAuthConfig)
      .catch(() => {
        setAuthConfig({
          googleAuthConfigured: isFirebaseConfigured,
          firebaseProjectId: frontendFirebaseProjectId,
          firebaseEnvMismatch: false,
          adminPasscodeConfigured: false,
          geminiConfigured: false,
          persistenceMode: 'memory-fallback',
        });
      });
  }, []);

  const firebaseMismatchMessage = React.useMemo(() => {
    if (firebaseConfigError) return firebaseConfigError;
    if (
      authConfig?.firebaseProjectId &&
      frontendFirebaseProjectId &&
      authConfig.firebaseProjectId !== frontendFirebaseProjectId
    ) {
      return `Firebase project mismatch: frontend is using "${frontendFirebaseProjectId}" while backend expects "${authConfig.firebaseProjectId}". Update FIREBASE_PROJECT_ID and VITE_FIREBASE_* on Vercel to use the exact same Firebase project ID.`;
    }
    if (authConfig?.firebaseEnvMismatch) {
      return 'Server environment has conflicting FIREBASE_PROJECT_ID and VITE_FIREBASE_PROJECT_ID values.';
    }
    return null;
  }, [authConfig]);

  // Restore an existing Firebase Google session seamlessly without overriding Demo/Admin sessions
  useEffect(() => {
    if (!isFirebaseConfigured || firebaseMismatchMessage) return;

    const unsubscribe = subscribeToFirebaseAuth((firebaseUser) => {
      if (!firebaseUser) {
        if (sessionRef.current?.role === 'google_user') {
          applySession(null);
        }
        return;
      }

      if (googleSignInInFlightRef.current || sessionRef.current) {
        return;
      }

      setAuthLoading(true);
      firebaseUser
        .getIdToken()
        .then((idToken) =>
          apiFetch<{ session: UserSession }>('/api/auth/firebase', {
            method: 'POST',
            body: JSON.stringify({ idToken }),
          })
        )
        .then((res) => {
          if (!sessionRef.current) {
            applySession(res.session);
          }
        })
        .catch(() => {
          // Non-fatal: user remains a public visitor and can explicitly click Continue with Google
        })
        .finally(() => {
          setAuthLoading(false);
        });
    });

    return unsubscribe;
  }, [applySession, firebaseMismatchMessage]);

  const googleAuthReady =
    isFirebaseConfigured &&
    !firebaseMismatchMessage &&
    (authConfig ? authConfig.googleAuthConfigured : true);

  const openAuthModal = useCallback(() => setIsAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);

  const loginWithGoogle = useCallback(async () => {
    if (firebaseMismatchMessage) {
      throw new Error(firebaseMismatchMessage);
    }
    googleSignInInFlightRef.current = true;
    setAuthLoading(true);
    try {
      const { idToken } = await signInWithGooglePopup();
      const res = await apiFetch<{ session: UserSession }>('/api/auth/firebase', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      });
      applySession(res.session);
      setIsAuthModalOpen(false);
      return res.session;
    } finally {
      googleSignInInFlightRef.current = false;
      setAuthLoading(false);
    }
  }, [applySession, firebaseMismatchMessage]);

  const loginDemoUser = useCallback(async () => {
    const res = await apiFetch<{ session: UserSession }>('/api/auth/demo-user', {
      method: 'POST',
    });
    applySession(res.session);
    setIsAuthModalOpen(false);
    return res.session;
  }, [applySession]);

  const loginDemoAdmin = useCallback(async () => {
    const res = await apiFetch<{ session: UserSession }>('/api/auth/demo-admin', {
      method: 'POST',
    });
    applySession(res.session);
    setIsAuthModalOpen(false);
    return res.session;
  }, [applySession]);

  const loginLocalCreator = useCallback(
    async (dna: CreativeDNA) => {
      const res = await apiFetch<{ session: UserSession }>('/api/auth/local-creator', {
        method: 'POST',
        body: JSON.stringify({ creativeDNA: dna }),
      });
      applySession(res.session);
      setIsAuthModalOpen(false);
      return res.session;
    },
    [applySession]
  );

  const loginAdminPasscode = useCallback(
    async (passcode: string) => {
      const res = await apiFetch<{ session: UserSession }>('/api/auth/admin-login', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      applySession(res.session);
      setIsAuthModalOpen(false);
      return res.session;
    },
    [applySession]
  );

  const logout = useCallback(() => {
    applySession(null);
    void signOutFirebase();
  }, [applySession]);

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
      applySession(res.session);
    },
    [session, loginLocalCreator, applySession]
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
      const nextSession = sessionRef.current
        ? { ...sessionRef.current, bookmarks: res.bookmarks }
        : null;
      applySession(nextSession);
    },
    [session, applySession]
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
      const nextSession = sessionRef.current
        ? { ...sessionRef.current, playgroundProgress: res.playgroundProgress }
        : null;
      applySession(nextSession);
    },
    [session, applySession]
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        authConfig,
        googleAuthReady,
        firebaseMismatchMessage,
        authLoading,
        guestBookmarks,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        loginWithGoogle,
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
