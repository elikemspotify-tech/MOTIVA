import React from 'react';
import { Compass, Layers, LogOut, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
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

  const isActive = (prefix: string) =>
    prefix === '/' ? currentPath === '/' : currentPath.startsWith(prefix);

  return (
    <div className="min-h-screen flex flex-col bg-[#F2EBDD] text-[#141414] motiva-grain">
      {/* Top Bar Contract: 3 clean zones (Wordmark — 5 nav links — 1 primary action) */}
      <header className="sticky top-0 z-40 border-b border-[#141414]/15 bg-[#F2EBDD]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-13 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#141414] whitespace-nowrap shrink-0"
          >
            MOTIVA
          </button>

          {/* Zone 2: 5 concise single-line text nav links (Desktop/Tablet) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#141414]/75"
          >
            <button
              type="button"
              onClick={() => onNavigate('/discover')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#141414] ${
                isActive('/discover') ? 'text-[#141414] underline decoration-2 underline-offset-8 decoration-[#6548F5]' : ''
              }`}
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/radar')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#141414] ${
                isActive('/radar') ? 'text-[#141414] underline decoration-2 underline-offset-8 decoration-[#6548F5]' : ''
              }`}
            >
              Radar
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/playground')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#141414] ${
                isActive('/playground') ? 'text-[#141414] underline decoration-2 underline-offset-8 decoration-[#6548F5]' : ''
              }`}
            >
              Playground
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/my-space')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#141414] ${
                isActive('/my-space') ? 'text-[#141414] underline decoration-2 underline-offset-8 decoration-[#6548F5]' : ''
              }`}
            >
              My Space
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#141414] ${
                isActive('/admin') ? 'text-[#141414] underline decoration-2 underline-offset-8 decoration-[#6548F5]' : ''
              }`}
            >
              Editorial
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {session ? (
              <button
                type="button"
                onClick={() => onNavigate(session.role === 'demo_admin' || session.role === 'admin' ? '/admin' : '/my-space')}
                className="min-h-[40px] inline-flex items-center gap-2 border border-[#141414] bg-[#141414] px-3.5 py-2 text-xs font-semibold text-[#D0FF24] hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors whitespace-nowrap shrink-0 max-w-[170px]"
              >
                <span className="truncate">{session.displayName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="min-h-[40px] inline-flex items-center bg-[#141414] px-4 py-2 text-xs font-semibold text-[#F2EBDD] hover:bg-[#6548F5] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Non-sticky Demo Mode Banner (never increases mobile sticky height!) */}
      {session?.isDemo && (
        <div className="border-b border-[#141414] bg-[#D0FF24] text-[#141414] px-4 py-2">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <span className="bg-[#141414] text-[#D0FF24] px-2 py-0.5 font-bold uppercase tracking-wider">
                DEMO MODE
              </span>
              <span>
                {session.role === 'demo_admin'
                  ? 'Demo Admin Sandbox — edits are isolated from production records.'
                  : 'Demo Creative Account (Kwame Mensah, Accra) — sample data isolated from production.'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {session.role === 'demo_admin' && (
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="font-semibold underline underline-offset-4"
                >
                  Open Editorial Desk
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 font-semibold hover:underline underline-offset-4"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Exit Demo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Comprehensive Editorial Footer */}
      <footer className="border-t border-[#141414]/20 bg-[#141414] text-[#F2EBDD] pb-24 md:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#F2EBDD]/15">
            <div className="md:col-span-5">
              <p className="font-display text-2xl font-extrabold tracking-tight text-[#D0FF24]">
                MOTIVA
              </p>
              <p className="mt-2 text-xs font-mono uppercase tracking-widest text-[#C7A56B]">
                DISCOVER. DEVELOP. ACTIVATE.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#F2EBDD]/75 max-w-md">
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
                      Discover Opportunities
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigate('/radar')} className="hover:text-[#D0FF24]">
                      Opportunity Radar
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigate('/playground')} className="hover:text-[#D0FF24]">
                      Creative Playground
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
                      About MOTIVA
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

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#F2EBDD]/55">
            <p>MOTIVA — Your Talent. Your Next Move.</p>
            <p>MOTIVA verifies source provenance honestly and never fabricates opportunities.</p>
          </div>
        </div>
      </footer>

      {/* Persistent Mobile Bottom Navigation Bar (4 destinations, respects safe areas) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#141414]/20 bg-[#F2EBDD]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-14 items-center">
          <button
            type="button"
            onClick={() => onNavigate('/discover')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              isActive('/discover') || currentPath === '/'
                ? 'text-[#6548F5] font-semibold'
                : 'text-[#141414]/70'
            }`}
          >
            <Compass className="w-5 h-5" aria-hidden="true" />
            <span>Discover</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/playground')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              isActive('/playground')
                ? 'text-[#6548F5] font-semibold'
                : 'text-[#141414]/70'
            }`}
          >
            <Layers className="w-5 h-5" aria-hidden="true" />
            <span>Playground</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/my-space')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              isActive('/my-space')
                ? 'text-[#6548F5] font-semibold'
                : 'text-[#141414]/70'
            }`}
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span>My Space</span>
          </button>

          <button
            type="button"
            onClick={() => (session ? onNavigate('/dna') : openAuthModal())}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              isActive('/dna') || isActive('/admin')
                ? 'text-[#6548F5] font-semibold'
                : 'text-[#141414]/70'
            }`}
          >
            <User className="w-5 h-5" aria-hidden="true" />
            <span>Profile</span>
          </button>
        </div>
      </nav>

      <SignInModal onNavigate={onNavigate} />
    </div>
  );
}
