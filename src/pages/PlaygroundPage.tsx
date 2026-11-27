import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ExpandableSection,
  MOTIVA_EASE,
  MountStaggerGrid,
  PanelReveal,
  StaggerItem,
} from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { MOTIVA_CHALLENGES } from '../server/seedData';
import { ChallengeProgress, PlaygroundChallenge } from '../types/motiva';

export function PlaygroundPage() {
  const { session, updatePlaygroundProgress, openAuthModal } = useAuth();
  const shouldReduce = useReducedMotion();
  const [challenges, setChallenges] = useState<PlaygroundChallenge[]>(MOTIVA_CHALLENGES);
  const [activeId, setActiveId] = useState<string>(MOTIVA_CHALLENGES[0].id);
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');

  const [ideaInput, setIdeaInput] = useState('');
  const [brainstormOutput, setBrainstormOutput] = useState<string | null>(null);
  const [brainstorming, setBrainstorming] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  useEffect(() => {
    apiFetch<{ challenges: PlaygroundChallenge[] }>('/api/playground/challenges')
      .then((res) => setChallenges(res.challenges))
      .catch(() => {});
  }, []);

  const activeChallenge = challenges.find((c) => c.id === activeId) || challenges[0];
  const currentProgress: ChallengeProgress = session?.playgroundProgress?.[activeChallenge.id] || {
    challengeId: activeChallenge.id,
    completedChecklistIndices: [],
    status: 'not_started',
    personalNotes: '',
    updatedAt: new Date().toISOString(),
  };

  useEffect(() => {
    setNotesDraft(currentProgress.personalNotes || '');
    setBrainstormOutput(null);
    setSaveFeedback(null);
  }, [activeChallenge.id, currentProgress.personalNotes]);

  const openMobileDetail = (challengeId: string) => {
    setActiveId(challengeId);
    setMobileView('detail');
    window.scrollTo({ top: 0, behavior: shouldReduce ? 'auto' : 'smooth' });
  };

  const toggleChecklistItem = async (idx: number) => {
    if (!session) {
      openAuthModal();
      return;
    }
    const exists = currentProgress.completedChecklistIndices.includes(idx);
    const nextIndices = exists
      ? currentProgress.completedChecklistIndices.filter((i) => i !== idx)
      : [...currentProgress.completedChecklistIndices, idx];

    const nextStatus =
      nextIndices.length === activeChallenge.checklist.length
        ? 'completed'
        : nextIndices.length > 0
        ? 'in_progress'
        : 'not_started';

    try {
      await updatePlaygroundProgress(activeChallenge.id, {
        challengeId: activeChallenge.id,
        completedChecklistIndices: nextIndices,
        status: nextStatus,
        personalNotes: notesDraft,
        updatedAt: new Date().toISOString(),
      });
      setSaveFeedback('Progress saved.');
    } catch (err) {
      setSaveFeedback(err instanceof Error ? err.message : 'Could not save progress.');
    }
  };

  const handleSaveNotes = async () => {
    if (!session) {
      openAuthModal();
      return;
    }
    try {
      await updatePlaygroundProgress(activeChallenge.id, {
        ...currentProgress,
        status:
          currentProgress.status === 'not_started' ? 'in_progress' : currentProgress.status,
        personalNotes: notesDraft,
        updatedAt: new Date().toISOString(),
      });
      setSaveFeedback('Reflection notes saved.');
    } catch (err) {
      setSaveFeedback(err instanceof Error ? err.message : 'Unable to save notes.');
    }
  };

  const handleBrainstorm = async () => {
    setBrainstorming(true);
    setBrainstormOutput(null);
    try {
      const res = await apiFetch<{ ideas: string }>(
        `/api/playground/${encodeURIComponent(activeChallenge.id)}/brainstorm`,
        {
          method: 'POST',
          body: JSON.stringify({ idea: ideaInput }),
        },
        session?.token
      );
      setBrainstormOutput(res.ideas);
    } catch (err) {
      setBrainstormOutput(
        err instanceof Error ? err.message : 'Brainstorming assistant unavailable.'
      );
    } finally {
      setBrainstorming(false);
    }
  };

  const completedCount = currentProgress.completedChecklistIndices.length;
  const totalChecklist = activeChallenge.checklist.length || 1;
  const progressPct = Math.round((completedCount / totalChecklist) * 100);

  const renderChallengeDetail = () => (
    <div className="space-y-5 min-w-0">
      <div className="border border-[#141414] bg-white p-4 sm:p-7 min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="border border-[#141414] bg-[#D0FF24] px-2 py-0.5 font-bold text-[#141414]">
            MOTIVA PRACTICE BRIEF
          </span>
          <span className="text-[#547B70] font-semibold">{activeChallenge.discipline}</span>
          <span className="inline-flex items-center gap-1 text-[#141414]/70">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {activeChallenge.duration}
          </span>
        </div>

        <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold break-words">
          {activeChallenge.title}
        </h2>
        <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#141414]/85 break-words">
          {activeChallenge.brief}
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-b border-[#141414]/15 py-4 text-xs sm:text-sm">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase text-[#547B70] font-semibold">
              Creative Objective
            </p>
            <p className="mt-1 text-[#141414]/80 break-words">
              {activeChallenge.creativeObjective}
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase text-[#547B70] font-semibold flex items-center gap-1">
              <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Suggested Everyday Tools
            </p>
            <ul className="mt-1 space-y-0.5 text-[#141414]/80 list-disc pl-4">
              {activeChallenge.suggestedTools.map((t, i) => (
                <li key={i} className="break-words">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="font-display text-lg font-bold">Step-by-Step Guide</h3>
          <ol className="mt-2.5 space-y-2.5 text-sm text-[#141414]/85 list-decimal pl-5">
            {activeChallenge.steps.map((step, i) => (
              <li key={i} className="leading-relaxed break-words">
                {step}
              </li>
            ))}
          </ol>
        </div>

        {/* Interactive Completion Checklist */}
        <div className="mt-6 pt-5 border-t border-[#141414]/15">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold">Completion Checklist</h3>
            <span className="font-mono text-xs tabular-nums text-[#547B70] font-semibold">
              {completedCount}/{activeChallenge.checklist.length} ({progressPct}%)
            </span>
          </div>

          <div className="mt-2 h-1.5 w-full bg-[#141414]/10 overflow-hidden">
            <motion.div
              className="h-full bg-[#547B70]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={shouldReduce ? { duration: 0 } : { duration: 0.3, ease: MOTIVA_EASE }}
            />
          </div>

          <div className="mt-3.5 space-y-2">
            {activeChallenge.checklist.map((item, idx) => {
              const checked = currentProgress.completedChecklistIndices.includes(idx);
              return (
                <motion.button
                  key={idx}
                  type="button"
                  whileTap={shouldReduce ? undefined : { scale: 0.985 }}
                  onClick={() => void toggleChecklistItem(idx)}
                  className={`w-full min-h-[48px] flex items-center gap-3 border p-3 text-left text-xs sm:text-sm transition-colors ${
                    checked
                      ? 'border-[#547B70] bg-[#547B70]/10 font-medium'
                      : 'border-[#141414]/20 hover:border-[#141414]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 flex items-center justify-center border shrink-0 transition-colors ${
                      checked
                        ? 'bg-[#547B70] border-[#547B70] text-white'
                        : 'border-[#141414]/40'
                    }`}
                  >
                    <AnimatePresence initial={false}>
                      {checked && (
                        <motion.span
                          initial={shouldReduce ? false : { scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={shouldReduce ? { opacity: 0 } : { scale: 0.5, opacity: 0 }}
                          transition={{ duration: 0.16, ease: MOTIVA_EASE }}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                  <span className="min-w-0 break-words">{item}</span>
                </motion.button>
              );
            })}
          </div>

          <div className="mt-5">
            <label className="block text-xs font-mono uppercase text-[#141414]/65">
              Studio Notes & Reflection
            </label>
            <textarea
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              rows={3}
              placeholder="Jot down your concept, location, or rough ideas..."
              className="mt-1.5 w-full border border-[#141414]/25 p-3 text-sm"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={handleSaveNotes}
                className="min-h-[44px] w-full sm:w-auto bg-[#141414] px-5 text-xs font-semibold text-[#F2EBDD] hover:bg-[#547B70] transition-colors"
              >
                {session ? 'Save Notes' : 'Sign In / Demo Mode to Save'}
              </motion.button>
              <AnimatePresence>
                {saveFeedback && (
                  <motion.span
                    initial={shouldReduce ? false : { opacity: 0, x: 6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="text-xs font-mono text-[#547B70]"
                  >
                    {saveFeedback}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Gemini Brainstorming Assistant */}
      <div className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-4 sm:p-6 min-w-0">
        <p className="font-mono text-xs uppercase tracking-widest text-[#D0FF24]">
          Gemini Playground Collaborator
        </p>
        <h3 className="mt-1 font-display text-lg sm:text-xl font-bold">
          Brainstorm Angles for This Exercise
        </h3>
        <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={ideaInput}
            onChange={(e) => setIdeaInput(e.target.value)}
            placeholder="Optional: city, mood, or constraint..."
            className="flex-1 min-h-[48px] bg-[#222] border border-[#F2EBDD]/25 px-3.5 text-sm text-[#F2EBDD] placeholder:text-[#F2EBDD]/45 min-w-0"
          />
          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.97 }}
            onClick={handleBrainstorm}
            disabled={brainstorming}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#D0FF24] px-5 text-xs font-bold text-[#141414] hover:bg-[#F2EBDD] disabled:opacity-60 whitespace-nowrap transition-colors"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            {brainstorming ? 'Brainstorming...' : 'Generate Ideas'}
          </motion.button>
        </div>
        <ExpandableSection isOpen={Boolean(brainstormOutput)}>
          {brainstormOutput && (
            <PanelReveal className="mt-4 pt-4 border-t border-[#F2EBDD]/15 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap text-[#F2EBDD]/90 break-words">
              {brainstormOutput}
            </PanelReveal>
          )}
        </ExpandableSection>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Header (condensed when viewing mobile detail) */}
      <div
        className={`border-b border-[#141414]/15 pb-5 ${
          mobileView === 'detail' ? 'hidden lg:block' : 'block'
        }`}
      >
        <p className="font-mono text-xs uppercase tracking-widest text-[#FF6848]">
          Creative Playground
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
          Practice Briefs & Creative Experiments
        </h1>
        <p className="mt-2 max-w-3xl text-xs sm:text-base text-[#141414]/80 leading-relaxed">
          Original MOTIVA skill-building exercises to create portfolio pieces before external
          deadlines open. They do not offer external funding or prizes.
        </p>
      </div>

      {/* MOBILE EXPERIENCE (< lg): Card Deck -> Focused Challenge Detail */}
      <div className="lg:hidden mt-5">
        <AnimatePresence mode="wait" initial={false}>
          {mobileView === 'list' ? (
            <motion.div
              key="mobile-challenge-list"
              initial={shouldReduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <MountStaggerGrid className="space-y-4">
                {challenges.map((ch, idx) => {
                  const prog = session?.playgroundProgress?.[ch.id];
                  const doneSteps = prog?.completedChecklistIndices?.length || 0;
                  const isDone = prog?.status === 'completed';
                  const isInProgress = prog?.status === 'in_progress';
                  const ctaLabel = isDone
                    ? 'Review Challenge'
                    : isInProgress
                    ? 'Continue Challenge'
                    : 'Start Challenge';

                  return (
                    <StaggerItem key={ch.id}>
                      <article className="border border-[#141414]/25 bg-white p-4 flex flex-col gap-3 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="text-[#547B70] font-semibold">
                            0{idx + 1} · {ch.discipline}
                          </span>
                          {isDone ? (
                            <span className="inline-flex items-center gap-1 text-[#547B70] font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Completed
                            </span>
                          ) : isInProgress ? (
                            <span className="text-[#6548F5] font-bold tabular-nums">
                              In Progress ({doneSteps}/{ch.checklist.length})
                            </span>
                          ) : (
                            <span className="text-[#141414]/55">Not Started</span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <h2 className="font-display text-lg font-extrabold leading-snug break-words">
                            {ch.title}
                          </h2>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#141414]/75 line-clamp-3 break-words">
                            {ch.brief}
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-[#141414]/10 flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-1 text-xs font-mono text-[#141414]/70">
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            {ch.duration}
                          </span>
                          <motion.button
                            type="button"
                            whileTap={shouldReduce ? undefined : { scale: 0.96 }}
                            onClick={() => openMobileDetail(ch.id)}
                            className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs font-bold transition-colors shrink-0 ${
                              isInProgress
                                ? 'bg-[#6548F5] text-[#F2EBDD]'
                                : 'bg-[#141414] text-[#D0FF24]'
                            }`}
                          >
                            {ctaLabel}
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </motion.button>
                        </div>
                      </article>
                    </StaggerItem>
                  );
                })}
              </MountStaggerGrid>
            </motion.div>
          ) : (
            <motion.div
              key={`mobile-challenge-detail-${activeChallenge.id}`}
              initial={shouldReduce ? false : { opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={shouldReduce ? undefined : { opacity: 0, x: -12 }}
              transition={{ duration: 0.22, ease: MOTIVA_EASE }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#141414]/15">
                <motion.button
                  type="button"
                  whileTap={shouldReduce ? undefined : { scale: 0.96 }}
                  onClick={() => setMobileView('list')}
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-[#141414]"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  All Challenges
                </motion.button>
                <span className="font-mono text-[11px] text-[#141414]/65">
                  Challenge {challenges.findIndex((c) => c.id === activeChallenge.id) + 1} of{' '}
                  {challenges.length}
                </span>
              </div>

              {renderChallengeDetail()}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* DESKTOP EXPERIENCE (lg+): Classic 2-Column Master-Detail Workspace */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-8 mt-8">
        <div className="lg:col-span-4 space-y-2.5">
          {challenges.map((ch) => {
            const prog = session?.playgroundProgress?.[ch.id];
            const active = ch.id === activeChallenge.id;
            return (
              <motion.button
                key={ch.id}
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.985 }}
                onClick={() => setActiveId(ch.id)}
                className={`w-full text-left p-4 border transition-colors ${
                  active
                    ? 'bg-[#141414] text-[#F2EBDD] border-[#141414]'
                    : 'bg-white text-[#141414] border-[#141414]/20 hover:border-[#141414]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className={active ? 'text-[#D0FF24]' : 'text-[#547B70]'}>
                    {ch.discipline}
                  </span>
                  {prog?.status === 'completed' && (
                    <span className="inline-flex items-center gap-1 text-[#D0FF24]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Done
                    </span>
                  )}
                  {prog?.status === 'in_progress' && (
                    <span className={active ? 'text-[#C7A56B]' : 'text-[#6548F5]'}>
                      In Progress ({prog.completedChecklistIndices.length}/{ch.checklist.length})
                    </span>
                  )}
                </div>
                <p className="mt-1 font-display font-bold text-base">{ch.title}</p>
                <p className={`mt-1 text-xs ${active ? 'text-[#F2EBDD]/70' : 'text-[#141414]/65'}`}>
                  {ch.duration} · MOTIVA Practice Exercise
                </p>
              </motion.button>
            );
          })}
        </div>

        <div className="lg:col-span-8 min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeChallenge.id}
              initial={shouldReduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: MOTIVA_EASE }}
            >
              {renderChallengeDetail()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

