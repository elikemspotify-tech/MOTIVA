import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Compass,
  Edit3,
  Layers,
  Map as MapIcon,
  MessageSquare,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  EditorialReveal,
  ExpandableSection,
  MOTIVA_EASE,
  MountStaggerGrid,
  PanelReveal,
  StaggerGrid,
  StaggerItem,
} from '../components/MotionPrimitives';
import { OpportunityCard } from '../components/OpportunityCard';
import { ReliabilityStamp } from '../components/ReliabilityBadge';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { MOTIVA_CHALLENGES } from '../server/seedData';
import { MatchmakerResult, Opportunity } from '../types/motiva';

export function MySpacePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { session, openAuthModal, loginDemoUser } = useAuth();
  const shouldReduce = useReducedMotion();
  const [savedOpps, setSavedOpps] = useState<Opportunity[]>([]);
  const [recentOpps, setRecentOpps] = useState<Opportunity[]>([]);
  const [matches, setMatches] = useState<MatchmakerResult[]>([]);
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  const [coachMode, setCoachMode] = useState('Artist Bio');
  const [coachPrompt, setCoachPrompt] = useState('');
  const [coachReply, setCoachReply] = useState<string | null>(null);
  const [coaching, setCoaching] = useState(false);

  useEffect(() => {
    if (!session) return;
    apiFetch<{ saved: Opportunity[] }>('/api/profile/saved', {}, session.token)
      .then((res) => setSavedOpps(res.saved))
      .catch(() => setSavedOpps([]));

    apiFetch<{ opportunities: Opportunity[] }>('/api/opportunities?includeExpired=true', {}, session.token)
      .then((res) => {
        const map = new Map(res.opportunities.map((o) => [o.id, o]));
        const rec = session.recentlyViewed
          .map((id) => map.get(id))
          .filter((o): o is Opportunity => Boolean(o));
        setRecentOpps(rec);
      })
      .catch(() => {});
  }, [session]);

  const runMatchmaker = async () => {
    if (!session?.creativeDNA) return;
    setMatching(true);
    setMatchError(null);
    try {
      const res = await apiFetch<{ matches: MatchmakerResult[] }>(
        '/api/matchmaker',
        {
          method: 'POST',
          body: JSON.stringify({ creativeDNA: session.creativeDNA }),
        },
        session.token
      );
      setMatches(res.matches);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Unable to run Matchmaker.');
    } finally {
      setMatching(false);
    }
  };

  const handleCoachSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coachPrompt.trim()) return;
    setCoaching(true);
    setCoachReply(null);
    try {
      const res = await apiFetch<{ reply: string }>(
        '/api/coach',
        {
          method: 'POST',
          body: JSON.stringify({
            mode: coachMode,
            prompt: coachPrompt,
            opportunityId: savedOpps[0]?.id,
          }),
        },
        session?.token
      );
      setCoachReply(res.reply);
    } catch (err) {
      setCoachReply(err instanceof Error ? err.message : 'Creative Coach unavailable.');
    } finally {
      setCoaching(false);
    }
  };

  if (!session) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="border border-[#141414] bg-white p-6 sm:p-10">
          <p className="font-mono text-xs uppercase tracking-widest text-[#6548F5]">
            My Space · Personal Development Hub
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold">
            Unlock Your Personalised Creative Workspace
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#141414]/80 max-w-2xl">
            Public browsing is always open without signing in. Enter Demo Mode to explore a
            pre-populated workspace immediately, or create your own Creative DNA profile with zero
            registration friction.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <motion.button
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              onClick={() => void loginDemoUser()}
              className="min-h-[48px] inline-flex items-center gap-2 bg-[#D0FF24] border border-[#141414] px-5 py-3 text-sm font-bold text-[#141414] hover:bg-[#141414] hover:text-[#D0FF24] transition-colors"
            >
              <UserCheck className="w-4 h-4" />
              Explore with Demo Account
            </motion.button>
            <motion.button
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              onClick={() => onNavigate('/dna')}
              className="min-h-[48px] inline-flex items-center gap-2 bg-[#141414] px-5 py-3 text-sm font-semibold text-[#F2EBDD] hover:bg-[#6548F5] transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#D0FF24]" />
              Build Your Creative DNA
            </motion.button>
            <motion.button
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              onClick={openAuthModal}
              className="min-h-[48px] inline-flex items-center border border-[#141414]/30 px-5 py-3 text-sm font-semibold"
            >
              Sign In Options
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  const dna = session.creativeDNA;
  const upcomingDeadlines = savedOpps
    .filter((o) => o.expiryStatus !== 'expired' && o.deadline !== 'Not specified')
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  const primaryDiscipline = dna?.interests?.[0] || 'Creative Practice';
  const growthSteps = [
    {
      step: '01',
      title: `Assemble a focused 5–8 piece ${primaryDiscipline} portfolio`,
      note: 'Suggestion: Curate cohesive work rather than uploading everything you have made.',
      actionLabel: 'Draft Bio with Coach',
      action: () => setCoachMode('Portfolio Review'),
    },
    {
      step: '02',
      title: 'Complete one MOTIVA Creative Playground brief',
      note: 'Suggestion: Use a timed constraint exercise to add fresh, original process work.',
      actionLabel: 'Open Playground',
      action: () => onNavigate('/playground'),
    },
    {
      step: '03',
      title: 'Run AI Matchmaker against active published listings',
      note: 'Suggestion: Separate topical interest from verified eligibility before investing application time.',
      actionLabel: 'Run Matchmaker',
      action: () => void runMatchmaker(),
    },
    {
      step: '04',
      title: 'Prepare an honest artist biography and project statement',
      note: 'Suggestion: Keep a base 150-word bio ready to tailor for each official portal.',
      actionLabel: 'Draft Bio',
      action: () => setCoachMode('Artist Bio'),
    },
    {
      step: '05',
      title: 'Apply directly via verified official destinations before local deadlines',
      note: 'Suggestion: Double-check Verifiable listings at their original announcement source first.',
      actionLabel: 'Discover Open Calls',
      action: () => onNavigate('/discover'),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Creative DNA Profile Summary */}
      <section className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-4 sm:p-8 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] sm:text-xs uppercase tracking-widest text-[#D0FF24]">
              My Space ·{' '}
              {session.isDemo
                ? 'Demo Creative Session'
                : session.role === 'google_user'
                ? 'Google Creative Session'
                : 'Creator Session'}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-4xl font-extrabold break-words">
              {dna?.displayName || session.displayName}
            </h1>
            {dna && (
              <p className="mt-1.5 text-xs sm:text-sm text-[#F2EBDD]/75 break-words">
                {dna.location}, {dna.country} · {dna.experienceLevel} · Prefers {dna.preferredFormat}
              </p>
            )}
          </div>
          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.97 }}
            onClick={() => onNavigate('/dna')}
            className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-[#F2EBDD]/35 px-4 py-2 text-xs font-semibold text-[#F2EBDD] hover:border-[#D0FF24] hover:text-[#D0FF24] transition-colors"
          >
            <Edit3 className="w-4 h-4 shrink-0" />
            Edit Creative DNA
          </motion.button>
        </div>

        {dna ? (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#F2EBDD]/15 pt-4 text-xs sm:text-sm">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase text-[#C7A56B]">Disciplines</p>
              <p className="mt-1 text-[#F2EBDD]/90 break-words">{dna.interests.join(' · ')}</p>
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase text-[#C7A56B]">Core Skills</p>
              <p className="mt-1 text-[#F2EBDD]/90 break-words">{dna.skills.join(' · ')}</p>
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase text-[#C7A56B]">Active Goal</p>
              <p className="mt-1 text-[#F2EBDD]/90 break-words">
                {dna.goals[0] || 'Explore open calls'}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <button
              type="button"
              onClick={() => onNavigate('/dna')}
              className="min-h-[44px] w-full sm:w-auto bg-[#D0FF24] text-[#141414] px-5 text-xs font-bold"
            >
              Complete Creative DNA Setup
            </button>
          </div>
        )}
      </section>

      {/* Mobile Quick Deadlines Strip (immediately visible on phones before long sections) */}
      {upcomingDeadlines.length > 0 && (
        <section className="lg:hidden border border-[#141414]/20 bg-white p-4 space-y-2.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#FF6848] shrink-0" aria-hidden="true" />
              Upcoming Deadlines ({upcomingDeadlines.length})
            </h2>
          </div>
          <ul className="divide-y divide-[#141414]/10 text-xs">
            {upcomingDeadlines.slice(0, 3).map((o) => (
              <li key={o.id} className="py-2">
                <button
                  type="button"
                  onClick={() => onNavigate(`/opportunities/${o.id}`)}
                  className="w-full min-h-[40px] flex items-center justify-between gap-3 text-left"
                >
                  <span className="font-semibold text-[#141414] line-clamp-1 min-w-0">
                    {o.title}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#FF6848] shrink-0">
                    {o.deadline}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* AI Opportunity Matchmaker */}
      <section className="border border-[#141414]/20 bg-white p-4 sm:p-7 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-widest text-[#6548F5]">
              Gemini Intelligence
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold">
              AI Opportunity Matchmaker
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#141414]/75 leading-relaxed">
              Compares your Creative DNA against active listings—separating topical relevance from
              verified eligibility, with zero invented percentages.
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.97 }}
            onClick={runMatchmaker}
            disabled={matching || !dna}
            className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#6548F5] px-5 text-xs sm:text-sm font-bold text-[#F2EBDD] hover:bg-[#141414] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            {matching ? 'Analysing Fit...' : 'Match Real Opportunities'}
          </motion.button>
        </div>

        <ExpandableSection isOpen={Boolean(matchError)}>
          {matchError && <p className="mt-4 text-xs text-[#FF6848]">{matchError}</p>}
        </ExpandableSection>

        <AnimatePresence initial={false}>
          {matches.length > 0 && (
            <PanelReveal key="matchmaker-results" className="mt-6 border-t border-[#141414]/15 pt-5">
              <MountStaggerGrid className="space-y-4">
                {matches.map((m) => (
                  <StaggerItem key={m.opportunityId}>
                    <div className="border border-[#141414]/20 bg-[#F2EBDD]/40 p-4 sm:p-5 space-y-3 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ReliabilityStamp status={m.verificationStatus} />
                    <span className="border border-[#141414] bg-[#D0FF24] px-2 py-0.5 text-[11px] font-mono font-bold">
                      {m.topicalRelevance}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/opportunities/${m.opportunityId}`)}
                    className="min-h-[40px] inline-flex items-center gap-1 text-xs font-bold underline underline-offset-4 hover:text-[#6548F5]"
                  >
                    Open Listing
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="min-w-0">
                  <h3 className="font-display text-base sm:text-lg font-bold break-words">
                    {m.opportunityTitle}
                  </h3>
                  <p className="text-xs font-semibold text-[#141414]/70 break-words">
                    {m.organisation}
                  </p>
                </div>

                <p className="text-xs sm:text-sm text-[#141414]/85 break-words">{m.whyRelevant}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-2 border-t border-[#141414]/10">
                  <div className="min-w-0">
                    <p className="font-mono uppercase text-[11px] text-[#547B70] font-semibold">
                      Appears Satisfied
                    </p>
                    <ul className="mt-1 space-y-0.5 list-disc pl-4">
                      {m.satisfiedEligibility.map((s, i) => (
                        <li key={i} className="break-words">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono uppercase text-[11px] text-[#FF6848] font-semibold">
                      Unknown / Check Source
                    </p>
                    <ul className="mt-1 space-y-0.5 list-disc pl-4">
                      {m.unknownRequirements.length > 0 ? (
                        m.unknownRequirements.map((u, i) => (
                          <li key={i} className="break-words">
                            {u}
                          </li>
                        ))
                      ) : (
                        <li>None noted</li>
                      )}
                    </ul>
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono uppercase text-[11px] text-[#6548F5] font-semibold">
                      Preparation Actions
                    </p>
                    <ul className="mt-1 space-y-0.5 list-disc pl-4">
                      {m.preparationSteps.map((p, i) => (
                        <li key={i} className="break-words">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                    </div>
                  </StaggerItem>
                ))}
              </MountStaggerGrid>
            </PanelReveal>
          )}
        </AnimatePresence>
      </section>

      {/* Saved Opportunities & Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        <section className="lg:col-span-8 space-y-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-[#6548F5] shrink-0" />
              Saved ({savedOpps.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/discover')}
              className="min-h-[40px] text-xs font-semibold underline underline-offset-4 active:scale-[0.97] transition-transform"
            >
              Explore more
            </button>
          </div>

          {savedOpps.length === 0 ? (
            <div className="border border-[#141414]/20 bg-white p-5 text-sm text-[#141414]/75">
              You have not saved any opportunities yet. Bookmark listings from Discover to track
              their deadlines here.
            </div>
          ) : (
            <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedOpps.map((opp) => (
                <StaggerItem key={opp.id}>
                  <OpportunityCard opportunity={opp} onNavigate={onNavigate} compact />
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}
        </section>

        <aside className="lg:col-span-4 space-y-5 min-w-0">
          <div className="hidden lg:block border border-[#141414]/20 bg-white p-5">
            <h3 className="font-display text-lg font-bold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#FF6848]" />
              Upcoming Deadlines
            </h3>
            {upcomingDeadlines.length === 0 ? (
              <p className="mt-2 text-xs text-[#141414]/70">
                Save opportunities with dates to track upcoming deadlines.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#141414]/15 text-xs">
                {upcomingDeadlines.map((o) => (
                  <li key={o.id} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/opportunities/${o.id}`)}
                      className="text-left hover:text-[#6548F5]"
                    >
                      <span className="block font-mono font-bold tabular-nums text-[#FF6848]">
                        {o.deadline} ({o.timezone})
                      </span>
                      <span className="block font-semibold mt-0.5">{o.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Playground Progress */}
          <div className="border border-[#141414]/20 bg-white p-4 sm:p-5">
            <h3 className="font-display text-lg font-bold flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#547B70] shrink-0" />
              Playground Progress
            </h3>
            <div className="mt-3 space-y-3 text-xs">
              {MOTIVA_CHALLENGES.map((ch) => {
                const p = session.playgroundProgress[ch.id];
                const doneCount = p?.completedChecklistIndices?.length || 0;
                const pct = Math.round((doneCount / ch.checklist.length) * 100);
                return (
                  <div key={ch.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium min-w-0">{ch.title}</span>
                      <span className="font-mono tabular-nums text-[#141414]/65 shrink-0">
                        {doneCount}/{ch.checklist.length}
                      </span>
                    </div>
                    <div className="h-1 w-full bg-[#141414]/10 overflow-hidden">
                      <motion.div
                        className="h-full bg-[#547B70]"
                        initial={false}
                        animate={{ width: `${pct}%` }}
                        transition={shouldReduce ? { duration: 0 } : { duration: 0.35, ease: MOTIVA_EASE }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <motion.button
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              onClick={() => onNavigate('/playground')}
              className="mt-4 w-full min-h-[44px] bg-[#141414] text-[#F2EBDD] text-xs font-semibold hover:bg-[#547B70] transition-colors"
            >
              Open Playground
            </motion.button>
          </div>

          {recentOpps.length > 0 && (
            <div className="border border-[#141414]/20 bg-white p-4 sm:p-5">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#C7A56B] shrink-0" />
                Recently Viewed
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {recentOpps.slice(0, 4).map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/opportunities/${r.id}`)}
                      className="min-h-[36px] text-left font-medium hover:text-[#6548F5] underline underline-offset-4 break-words"
                    >
                      {r.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Growth Map (Practical Suggestions) */}
      <EditorialReveal>
        <section className="border border-[#141414]/20 bg-white p-4 sm:p-7 min-w-0">
          <p className="font-mono text-xs uppercase tracking-widest text-[#547B70]">
            Growth Map · Practical Suggestions
          </p>
          <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold flex items-center gap-2">
            <MapIcon className="w-5 h-5 text-[#547B70] shrink-0" />
            Your Suggested Next Steps
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#141414]/75">
            Every milestone below is an actionable suggestion tailored to your Creative DNA—never a
            fabricated programme or guaranteed outcome.
          </p>

          <StaggerGrid className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {growthSteps.map((item) => (
              <StaggerItem key={item.step}>
                <div className="h-full border border-[#141414]/20 bg-[#F2EBDD]/40 p-4 flex flex-col justify-between min-w-0">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#6548F5]">{item.step}</p>
                    <p className="mt-1.5 font-display font-bold text-sm leading-snug break-words">
                      {item.title}
                    </p>
                    <p className="mt-2 text-xs text-[#141414]/70 break-words">{item.note}</p>
                  </div>
                  <button
                    type="button"
                    onClick={item.action}
                    className="mt-4 min-h-[40px] text-left text-xs font-bold underline underline-offset-4 hover:text-[#6548F5] active:scale-[0.97] transition-transform"
                  >
                    {item.actionLabel}
                  </button>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>
      </EditorialReveal>

      {/* AI Creative Coach */}
      <EditorialReveal>
        <section className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-4 sm:p-7 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs uppercase tracking-widest text-[#D0FF24]">
                Gemini Creative Coach
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#D0FF24] shrink-0" />
                Prepare Bios, Statements & Pitches Honestly
              </h2>
            </div>
            <select
              value={coachMode}
              onChange={(e) => setCoachMode(e.target.value)}
              aria-label="Coaching focus"
              className="min-h-[46px] w-full sm:w-auto bg-[#222] border border-[#F2EBDD]/25 px-3 text-xs sm:text-sm text-[#F2EBDD]"
            >
              <option>Artist Bio</option>
              <option>Personal Statement</option>
              <option>Project Description</option>
              <option>Portfolio Review</option>
              <option>Creative Ideation</option>
              <option>Interview Preparation</option>
              <option>Application Preparation</option>
            </select>
          </div>

          <form onSubmit={handleCoachSubmit} className="mt-4 space-y-3">
            <textarea
              value={coachPrompt}
              onChange={(e) => setCoachPrompt(e.target.value)}
              rows={3}
              placeholder="Share your real projects, themes, or draft text. MOTIVA will never fabricate awards or credentials..."
              className="w-full bg-[#222] border border-[#F2EBDD]/25 p-3.5 text-sm text-[#F2EBDD] placeholder:text-[#F2EBDD]/45"
            />
            <motion.button
              type="submit"
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              disabled={coaching || !coachPrompt.trim()}
              className="min-h-[48px] w-full sm:w-auto bg-[#D0FF24] px-6 text-xs sm:text-sm font-bold text-[#141414] hover:bg-[#F2EBDD] transition-colors disabled:opacity-50"
            >
              {coaching ? 'Coaching...' : `Get ${coachMode} Guidance`}
            </motion.button>
          </form>

          <ExpandableSection isOpen={Boolean(coachReply)}>
            {coachReply && (
              <PanelReveal className="mt-5 pt-5 border-t border-[#F2EBDD]/15 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap text-[#F2EBDD]/90 break-words">
                {coachReply}
              </PanelReveal>
            )}
          </ExpandableSection>
        </section>
      </EditorialReveal>
    </div>
  );
}
