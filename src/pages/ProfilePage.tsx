import {
  ArrowRight,
  Compass,
  Edit3,
  FilePlus2,
  Info,
  LogOut,
  Radar,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { EditorialReveal } from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';

export function ProfilePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const {
    session,
    authConfig,
    googleAuthReady,
    openAuthModal,
    loginDemoUser,
    loginDemoAdmin,
    logout,
    guestBookmarks,
  } = useAuth();
  const shouldReduce = useReducedMotion();

  const dna = session?.creativeDNA;
  const bookmarkCount = session ? session.bookmarks.length : guestBookmarks.length;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      {/* Identity Card */}
      <section className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-5 sm:p-7">
        <p className="font-mono text-[11px] uppercase tracking-widest text-[#D0FF24]">
          {session
            ? session.isDemo
              ? 'Demo Session · Isolated Sandbox'
              : session.role === 'admin'
              ? 'Editorial Supervisor'
              : session.role === 'google_user'
              ? 'Google Account · Persistent Profile'
              : 'Active Creator Profile'
            : 'Public Visitor'}
        </p>

        <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold">
          {session ? dna?.displayName || session.displayName : 'Your MOTIVA Profile'}
        </h1>

        {session?.email && (
          <p className="mt-1 text-xs font-mono text-[#F2EBDD]/65">{session.email}</p>
        )}

        {dna ? (
          <p className="mt-1.5 text-xs sm:text-sm text-[#F2EBDD]/80">
            {dna.location}, {dna.country} · {dna.experienceLevel} · {dna.preferredFormat}
          </p>
        ) : (
          <p className="mt-2 text-xs sm:text-sm text-[#F2EBDD]/75">
            {session?.role === 'google_user'
              ? 'Your Google account is connected. Set up your Creative DNA to unlock tailored opportunity matching and track your growth.'
              : 'Public browsing requires no login. Sign in with Google, jump into the Demo Account, or create your Creative DNA in under two minutes.'}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2.5">
          {session ? (
            <>
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={() => onNavigate('/dna')}
                className="min-h-[44px] inline-flex items-center gap-2 bg-[#D0FF24] text-[#141414] px-4 text-xs font-bold hover:bg-[#F2EBDD] transition-colors"
              >
                <Edit3 className="w-4 h-4" />
                {dna ? 'Edit Creative DNA' : 'Set Up Creative DNA'}
              </motion.button>
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={() => onNavigate('/my-space')}
                className="min-h-[44px] inline-flex items-center gap-2 border border-[#F2EBDD]/35 px-4 text-xs font-semibold text-[#F2EBDD] hover:border-[#D0FF24] transition-colors"
              >
                Open My Space
              </motion.button>
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={logout}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-xs font-mono text-[#FF6848]"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </motion.button>
            </>
          ) : (
            <>
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={openAuthModal}
                className="min-h-[46px] inline-flex items-center gap-2 bg-[#D0FF24] text-[#141414] px-4 text-xs sm:text-sm font-bold hover:bg-[#F2EBDD] transition-colors"
              >
                Sign In / Continue with Google
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={() => void loginDemoUser().then(() => onNavigate('/my-space'))}
                className="min-h-[46px] inline-flex items-center gap-2 border border-[#F2EBDD]/35 px-4 text-xs sm:text-sm font-semibold text-[#F2EBDD] hover:border-[#D0FF24] transition-colors"
              >
                <UserCheck className="w-4 h-4 text-[#D0FF24]" />
                Explore with Demo Account
              </motion.button>
            </>
          )}
        </div>
      </section>

      {/* Creative DNA Snapshot */}
      {dna && (
        <section className="border border-[#141414]/20 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Creative DNA Snapshot</h2>
            <button
              type="button"
              onClick={() => onNavigate('/dna')}
              className="text-xs font-semibold text-[#6548F5] underline underline-offset-4"
            >
              Refine
            </button>
          </div>
          <div className="space-y-3 text-xs sm:text-sm">
            <div>
              <p className="font-mono text-[11px] uppercase text-[#547B70]">Disciplines</p>
              <p className="mt-1 font-medium">{dna.interests.join(' · ')}</p>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase text-[#547B70]">Skills</p>
              <p className="mt-1 text-[#141414]/80">{dna.skills.join(' · ')}</p>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase text-[#547B70]">Desired Opportunities</p>
              <p className="mt-1 text-[#141414]/80">{dna.desiredOpportunityTypes.join(' · ')}</p>
            </div>
          </div>
        </section>
      )}

      {/* Quick Ecosystem Links (clean mobile touch rows) */}
      <EditorialReveal>
        <section className="border border-[#141414]/20 bg-white divide-y divide-[#141414]/15">
          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.988 }}
            onClick={() => onNavigate('/dna')}
            className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between text-left hover:bg-[#F2EBDD]/50 transition-colors"
          >
            <span className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-[#6548F5] shrink-0" />
              <span>
                <span className="block text-sm font-bold">Creative DNA Onboarding</span>
                <span className="block text-xs text-[#141414]/65">
                  Customise your disciplines, skills & goals
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#141414]/50 shrink-0" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.988 }}
            onClick={() => onNavigate('/radar')}
            className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between text-left hover:bg-[#F2EBDD]/50 transition-colors"
          >
            <span className="flex items-center gap-3">
              <Radar className="w-5 h-5 text-[#547B70] shrink-0" />
              <span>
                <span className="block text-sm font-bold">Gemini Opportunity Radar</span>
                <span className="block text-xs text-[#141414]/65">
                  Scan live Google Search for verified programmes
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#141414]/50 shrink-0" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.988 }}
            onClick={() => onNavigate('/submit')}
            className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between text-left hover:bg-[#F2EBDD]/50 transition-colors"
          >
            <span className="flex items-center gap-3">
              <FilePlus2 className="w-5 h-5 text-[#FF6848] shrink-0" />
              <span>
                <span className="block text-sm font-bold">Submit an Opportunity</span>
                <span className="block text-xs text-[#141414]/65">
                  Route a call through Gemini evidence checks
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#141414]/50 shrink-0" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.988 }}
            onClick={() => onNavigate('/discover')}
            className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between text-left hover:bg-[#F2EBDD]/50 transition-colors"
          >
            <span className="flex items-center gap-3">
              <Compass className="w-5 h-5 text-[#141414] shrink-0" />
              <span>
                <span className="block text-sm font-bold">
                  Saved Opportunities ({bookmarkCount})
                </span>
                <span className="block text-xs text-[#141414]/65">
                  Browse or revisit your bookmarked calls
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#141414]/50 shrink-0" />
          </motion.button>
        </section>
      </EditorialReveal>

      {/* Presentation & Editorial Access (kept out of customer bottom bar!) */}
      <EditorialReveal delay={0.05}>
        <section className="border border-[#6548F5]/40 bg-[#6548F5]/8 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#6548F5]" />
            <h2 className="font-display text-base font-bold">
              Editorial Desk & Presentation Mode
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[#141414]/80">
            Supervise Gemini discoveries, inspect sources, resolve user reports, and test corrections
            safely in Demo Admin mode without touching production data.
          </p>
          <div className="flex flex-wrap gap-2.5">
            {session?.role === 'demo_admin' || session?.role === 'admin' ? (
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={() => onNavigate('/admin')}
                className="min-h-[44px] bg-[#6548F5] text-[#F2EBDD] px-4 text-xs font-bold hover:bg-[#141414] transition-colors"
              >
                Open Editorial Desk
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={() => void loginDemoAdmin().then(() => onNavigate('/admin'))}
                className="min-h-[44px] bg-[#6548F5] text-[#F2EBDD] px-4 text-xs font-bold hover:bg-[#141414] transition-colors"
              >
                Open Demo Admin Sandbox
              </motion.button>
            )}
            <motion.button
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              onClick={() => onNavigate('/how-it-works')}
              className="min-h-[44px] inline-flex items-center gap-1.5 border border-[#141414]/25 bg-white px-4 text-xs font-semibold hover:border-[#141414] transition-colors"
            >
              <Info className="w-3.5 h-3.5" />
              How MOTIVA Verifies
            </motion.button>
          </div>
          {authConfig && (
            <p className="text-[11px] font-mono text-[#141414]/60">
              Storage: {authConfig.persistenceMode} · Google Sign-In:{' '}
              {googleAuthReady ? 'Enabled (Firebase Auth)' : 'Not configured'}
            </p>
          )}
        </section>
      </EditorialReveal>
    </div>
  );
}
