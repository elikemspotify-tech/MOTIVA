import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, KeyRound, ShieldCheck, Sparkles, UserCheck, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { ExpandableSection, MOTIVA_EASE } from './MotionPrimitives';

export function SignInModal({ onNavigate }: { onNavigate: (path: string) => void }) {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authConfig,
    googleAuthReady,
    firebaseMismatchMessage,
    loginWithGoogle,
    loginDemoUser,
    loginDemoAdmin,
    loginAdminPasscode,
  } = useAuth();
  const shouldReduce = useReducedMotion();

  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [googleNotice, setGoogleNotice] = useState(false);
  const [showAdminInput, setShowAdminInput] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isAuthModalOpen, closeAuthModal]);

  const handleGoogleClick = async () => {
    setError(null);
    setGoogleNotice(false);
    if (firebaseMismatchMessage) {
      setError(firebaseMismatchMessage);
      return;
    }
    if (!googleAuthReady) {
      setGoogleNotice(true);
      return;
    }
    setLoadingRole('google');
    try {
      await loginWithGoogle();
      onNavigate('/my-space');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setLoadingRole(null);
    }
  };

  const handleDemoUser = async () => {
    setError(null);
    setLoadingRole('demo_user');
    try {
      await loginDemoUser();
      onNavigate('/my-space');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to enter Demo Account.');
    } finally {
      setLoadingRole(null);
    }
  };

  const handleDemoAdmin = async () => {
    setError(null);
    setLoadingRole('demo_admin');
    try {
      await loginDemoAdmin();
      onNavigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to enter Demo Admin.');
    } finally {
      setLoadingRole(null);
    }
  };

  const handleAdminPasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoadingRole('admin');
    try {
      await loginAdminPasscode(passcode);
      setPasscode('');
      onNavigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Editorial sign-in failed.');
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="motiva-signin-title"
          initial={shouldReduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduce ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.18, ease: MOTIVA_EASE }}
          onClick={closeAuthModal}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141414]/80 backdrop-blur-sm p-0 sm:p-4"
        >
          <motion.div
            initial={shouldReduce ? false : { y: 32, opacity: 0, scale: 0.985 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={shouldReduce ? { opacity: 0 } : { y: 24, opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.24, ease: MOTIVA_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-[#F2EBDD] text-[#141414] border-t sm:border border-[#141414] rounded-t-2xl sm:rounded-none p-5 sm:p-7 pb-safe shadow-2xl"
          >
            <div className="sm:hidden w-10 h-1 bg-[#141414]/25 rounded-full mx-auto mb-4" />

            <div className="flex items-start justify-between gap-4 border-b border-[#141414]/15 pb-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-[#547B70]">
                  MOTIVA Access
                </p>
                <h2
                  id="motiva-signin-title"
                  className="mt-1 font-display text-xl sm:text-2xl font-extrabold"
                >
                  Your Creative Workspace
                </h2>
              </div>
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.92 }}
                onClick={closeAuthModal}
                aria-label="Close sign in dialog"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-[#141414]/20 hover:bg-[#141414] hover:text-[#F2EBDD] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <p className="mt-4 text-xs sm:text-sm leading-relaxed text-[#141414]/80">
              Public opportunity browsing never requires an account. Sign in to unlock personalised
              Creative DNA matching, saved deadlines, Playground progress, or editorial oversight.
            </p>

            <ExpandableSection isOpen={Boolean(error)}>
              {error && (
                <div className="mt-4 flex items-start gap-2.5 border border-[#FF6848] bg-[#FF6848]/12 p-3 text-xs text-[#141414]">
                  <AlertCircle className="w-4 h-4 text-[#FF6848] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </ExpandableSection>

            <div className="mt-5 space-y-3">
              {/* 1. Continue with Google */}
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.985 }}
                onClick={handleGoogleClick}
                disabled={loadingRole !== null}
                className="w-full min-h-[48px] flex items-center justify-between border border-[#141414] bg-white px-4 py-3 text-sm font-semibold text-[#141414] hover:bg-[#F2EBDD] transition-colors disabled:opacity-60"
              >
                <span className="flex items-center gap-3">
                  <span className="w-5 h-5 flex items-center justify-center font-display font-bold text-[#6548F5]">
                    G
                  </span>
                  <span>
                    {loadingRole === 'google'
                      ? 'Signing in with Google...'
                      : 'Continue with Google'}
                  </span>
                </span>
                <span className="text-[11px] font-mono text-[#141414]/60">
                  {firebaseMismatchMessage
                    ? 'Config Mismatch'
                    : googleAuthReady
                    ? 'Google OAuth'
                    : 'Not Configured'}
                </span>
              </motion.button>

              <ExpandableSection isOpen={googleNotice}>
                <div className="border border-[#141414]/25 bg-[#141414]/5 p-3.5 text-xs leading-relaxed text-[#141414]">
                  <p className="font-semibold">
                    Google Sign-In is not configured in this deployment.
                  </p>
                  <p className="mt-1 text-[#141414]/75">
                    Add your Firebase Web configuration (<code>VITE_FIREBASE_*</code> environment
                    variables or <code>firebase-applet-config.json</code>) to enable Google Sign-In.
                    Meanwhile, use <strong>Explore with Demo Account</strong> below for instant
                    access.
                  </p>
                </div>
              </ExpandableSection>

              {/* 2. Explore with Demo Account */}
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.985 }}
                onClick={handleDemoUser}
                disabled={loadingRole !== null}
                className="w-full min-h-[54px] flex items-center justify-between gap-2 bg-[#D0FF24] border border-[#141414] px-4 py-3 text-left text-sm font-bold text-[#141414] hover:bg-[#141414] hover:text-[#D0FF24] transition-colors disabled:opacity-60"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <UserCheck className="w-5 h-5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block">
                      {loadingRole === 'demo_user'
                        ? 'Entering Demo Account...'
                        : 'Explore with Demo Account'}
                    </span>
                    <span className="block text-[11px] font-normal opacity-80">
                      Pre-loaded Accra Creative DNA, bookmarks & Playground progress
                    </span>
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </motion.button>

              {/* 3. Create Local Creative DNA */}
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.985 }}
                onClick={() => {
                  closeAuthModal();
                  onNavigate('/dna');
                }}
                className="w-full min-h-[48px] flex items-center justify-between gap-2 border border-[#141414] bg-[#141414] px-4 py-3 text-left text-xs sm:text-sm font-semibold text-[#F2EBDD] hover:bg-[#6548F5] transition-colors"
              >
                <span className="flex items-center gap-3">
                  <Sparkles className="w-4 h-4 text-[#D0FF24] shrink-0" />
                  <span>Build My Own Creative DNA (No Registration)</span>
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </motion.button>
            </div>

            {/* 4. Separate Demo Admin Option */}
            <div className="mt-6 pt-5 border-t border-[#141414]/15">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#141414]/65">
                Presentation & Editorial Supervision
              </p>
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.985 }}
                onClick={handleDemoAdmin}
                disabled={loadingRole !== null}
                className="mt-2.5 w-full min-h-[52px] flex items-center justify-between gap-2 border border-[#6548F5] bg-[#6548F5]/10 px-4 py-3 text-left text-sm font-semibold text-[#141414] hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors disabled:opacity-60"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <ShieldCheck className="w-5 h-5 text-[#6548F5] shrink-0" />
                  <span className="min-w-0">
                    <span className="block">
                      {loadingRole === 'demo_admin'
                        ? 'Loading Demo Admin...'
                        : 'Demo Admin (Presentation Sandbox)'}
                    </span>
                    <span className="block text-[11px] font-normal opacity-80">
                      Isolated Editorial Desk for testing verification & reports
                    </span>
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </motion.button>

              <button
                type="button"
                onClick={() => setShowAdminInput((v) => !v)}
                className="mt-3 min-h-[40px] inline-flex items-center gap-1.5 text-xs font-mono text-[#141414]/70 hover:text-[#141414] underline underline-offset-4 active:scale-[0.98] transition-transform"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {showAdminInput ? 'Hide Editorial Passcode Login' : 'Editorial Staff Passcode Login'}
              </button>

              <ExpandableSection isOpen={showAdminInput}>
                <form onSubmit={handleAdminPasscodeSubmit} className="mt-3 flex gap-2">
                  <input
                    type="password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder={
                      authConfig?.adminPasscodeConfigured
                        ? 'Enter server ADMIN_PASSCODE'
                        : 'ADMIN_PASSCODE not configured'
                    }
                    className="flex-1 min-h-[44px] border border-[#141414]/30 bg-white px-3 text-sm text-[#141414]"
                  />
                  <motion.button
                    type="submit"
                    whileTap={shouldReduce ? undefined : { scale: 0.96 }}
                    disabled={loadingRole !== null || !passcode}
                    className="min-h-[44px] bg-[#141414] px-4 text-xs font-semibold text-[#F2EBDD] hover:bg-[#547B70] disabled:opacity-50 transition-colors"
                  >
                    Verify
                  </motion.button>
                </form>
              </ExpandableSection>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
