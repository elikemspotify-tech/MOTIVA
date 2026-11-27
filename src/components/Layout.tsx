import React from 'react';
import { Compass, Layers, LogOut, Sparkles, User } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { MOTIVA_EASE } from './MotionPrimitives';
import { SignInModal } from './SignInModal';

export function Layout({
  currentPath,
  onNavigate,
  children,
}: {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}) {
  const { session, openAuthModal, logout } = useAuth();
  const shouldReduce = useReducedMotion();

  const isActive = (prefix: string) =>
    prefix === '/' ? currentPath === '/' : currentPath.startsWith(prefix);

  const bottomTabs = [
    {
      id: 'discover',
      label: 'Discover',
      path: '/discover',
      active: isActive('/discover') || currentPath === '/' || isActive('/opportunities'),
      icon: Compass,
    },
    {
      id: 'playground',
      label: 'Playground',
      path: '/playground',
      active: isActive('/playground'),
      icon: Layers,
    },
    {
      id: 'my-space',
      label: 'My Space',
      path: '/my-space',
      active: isActive('/my-space'),
      icon: Sparkles,
    },
    {
      id: 'profile',
      label: 'Profile',
      path: '/profile',
      active: isActive('/profile') || isActive('/dna'),
      icon: User,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F2EBDD] text-[#141414] motiva-grain overflow-x-hidden">
      {/* Top Bar: Static on mobile to maximize scroll viewport; sticky on md+ desktop */}
      <header className="md:sticky md:top-0 z-40 border-b border-[#141414]/15 bg-[#F2EBDD]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.96 }}
            onClick={() => onNavigate('/')}
            className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#141414] whitespace-nowrap shrink-0"
          >
            MOTIVA
          </motion.button>

          {/* Zone 2: 5 concise single-line text nav links (Tablet & Desktop) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#141414]/75"
          >
            {[
              { path: '/discover', label: 'Discover' },
              { path: '/radar', label: 'Radar' },
              { path: '/playground', label: 'Playground' },
              { path: '/my-space', label: 'My Space' },
              { path: '/admin', label: 'Editorial' },
            ].map((item) => {
              const active = isActive(item.path);
              return (
                <motion.button
                  key={item.path}
                  type="button"
                  whileTap={shouldReduce ? undefined : { scale: 0.96 }}
                  onClick={() => onNavigate(item.path)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#141414] ${
                    active ? 'text-[#141414] font-semibold' : ''
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-underline"
                      transition={
                        shouldReduce
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 460, damping: 36 }
                      }
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#6548F5]"
                    />
                  )}
                </motion.button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {session ? (
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.96 }}
                onClick={() =>
                  onNavigate(
                    session.role === 'demo_admin' || session.role === 'admin'
                      ? '/admin'
                      : '/profile'
                  )
                }
                className="min-h-[40px] inline-flex items-center gap-2 border border-[#141414] bg-[#141414] px-3 sm:px-3.5 py-2 text-xs font-semibold text-[#D0FF24] hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors whitespace-nowrap shrink-0 max-w-[148px] sm:max-w-[180px]"
              >
                <span className="truncate">{session.displayName}</span>
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.96 }}
                onClick={openAuthModal}
                className="min-h-[40px] inline-flex items-center bg-[#141414] px-4 py-2 text-xs font-semibold text-[#F2EBDD] hover:bg-[#6548F5] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </motion.button>
            )}
          </div>
        </div>
      </header>

      {/* Non-sticky Demo Mode Banner */}
      <AnimatePresence initial={false}>
        {session?.isDemo && (
          <motion.div
            initial={shouldReduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={shouldReduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={shouldReduce ? { duration: 0 } : { duration: 0.22, ease: MOTIVA_EASE }}
            className="overflow-hidden border-b border-[#141414] bg-[#D0FF24] text-[#141414]"
          >
            <div className="px-4 py-2">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  <span className="bg-[#141414] text-[#D0FF24] px-2 py-0.5 font-bold uppercase tracking-wider">
                    DEMO MODE
                  </span>
                  <span className="leading-snug">
                    {session.role === 'demo_admin'
                      ? 'Demo Admin Sandbox — isolated from production.'
                      : 'Demo Account (Kwame Mensah, Accra) — isolated sample data.'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {session.role === 'demo_admin' && (
                    <button
                      type="button"
                      onClick={() => onNavigate('/admin')}
                      className="font-semibold underline underline-offset-4 active:scale-[0.97] transition-transform"
                    >
                      Editorial Desk
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex items-center gap-1 font-semibold hover:underline underline-offset-4 active:scale-[0.97] transition-transform"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    Exit Demo
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Comprehensive Editorial Footer (with safe spacing above mobile bottom nav) */}
      <footer className="border-t border-[#141414]/20 bg-[#141414] text-[#F2EBDD] pb-24 md:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#F2EBDD]/15">
            <div className="md:col-span-5">
              <p className="font-display text-2xl font-extrabold tracking-tight text-[#D0FF24]">
                MOTIVA
              </p>
              <p className="mt-2 text-xs font-mono uppercase tracking-widest text-[#C7A56B]">
                DISCOVER. DEVELOP. ACTIVATE.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#F2EBDD]/75 max-w-md">
                An AI-powered creative opportunity and talent development ecosystem built for young
                creatives in Ghana, across Africa, and globally.
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-[#C7A56B] mb-3">
                  Ecosystem
                </p>
                <ul className="space-y-2.5 text-[#F2EBDD]/80">
                  <li>
                    <button type="button" onClick={() => onNavigate('/discover')} className="hover:text-[#D0FF24]">
                      Discover
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigate('/radar')} className="hover:text-[#D0FF24]">
                      Opportunity Radar
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigate('/playground')} className="hover:text-[#D0FF24]">
                      Playground
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigate('/dna')} className="hover:text-[#D0FF24]">
                      Creative DNA
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-[#C7A56B] mb-3">
                  Platform
                </p>
                <ul className="space-y-2.5 text-[#F2EBDD]/80">
                  <li>
                    <button type="button" onClick={() => onNavigate('/about')} className="hover:text-[#D0FF24]">
                      About
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigate('/how-it-works')} className="hover:text-[#D0FF24]">
                      How It Works
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigate('/submit')} className="hover:text-[#D0FF24]">
                      Submit Opportunity
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigate('/admin')} className="hover:text-[#D0FF24]">
                      Editorial Desk
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-[#C7A56B] mb-3">
                  Trust & Legal
                </p>
                <ul className="space-y-2.5 text-[#F2EBDD]/80">
                  <li>
                    <button type="button" onClick={() => onNavigate('/contact')} className="hover:text-[#D0FF24]">
                      Contact
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-[#D0FF24]">
                      Privacy Policy
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-[#D0FF24]">
                      Terms of Use
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#F2EBDD]/55">
            <p>MOTIVA — Your Talent. Your Next Move.</p>
            <p>Evidence-first verification. Zero fabricated opportunities.</p>
          </div>
        </div>
      </footer>

      {/* Persistent Mobile Bottom Navigation Bar (4 public destinations only, safe-area aware) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#141414]/20 bg-[#F2EBDD]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-[58px] items-center">
          {bottomTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.94 }}
                onClick={() => onNavigate(tab.path)}
                aria-current={tab.active ? 'page' : undefined}
                className={`relative min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
                  tab.active
                    ? 'text-[#141414] font-bold'
                    : 'text-[#141414]/60 font-medium'
                }`}
              >
                {tab.active && (
                  <motion.span
                    layoutId="mobile-bottom-nav-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute top-0 left-3 right-3 h-[3px] bg-[#6548F5]"
                  />
                )}
                <Icon
                  className={`w-5 h-5 transition-colors ${
                    tab.active ? 'text-[#6548F5]' : 'text-[#141414]/60'
                  }`}
                  strokeWidth={tab.active ? 2.4 : 1.9}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full px-1">{tab.label}</span>
              </motion.button>
            );
          })}
        </div>
      </nav>

      <SignInModal onNavigate={onNavigate} />
    </div>
  );
}
