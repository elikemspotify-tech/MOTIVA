import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Clock, Sparkles, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { MOTIVA_CHALLENGES } from '../server/seedData';
import { ChallengeProgress, PlaygroundChallenge } from '../types/motiva';

export function PlaygroundPage() {
  const { session, updatePlaygroundProgress, openAuthModal } = useAuth();
  const [challenges, setChallenges] = useState<PlaygroundChallenge[]>(MOTIVA_CHALLENGES);
  const [activeId, setActiveId] = useState<string>(MOTIVA_CHALLENGES[0].id);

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="border-b border-[#141414]/15 pb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-[#FF6848]">
          Creative Playground
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
          Practice Briefs & Creative Experiments
        </h1>
        <p className="mt-2.5 max-w-3xl text-sm sm:text-base text-[#141414]/80">
          These are original MOTIVA-created skill-building exercises designed to help you build
          portfolio pieces before external deadlines open. They do not offer external funding or
          prizes.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Challenge Selector Rail */}
        <div className="lg:col-span-4 space-y-2.5">
          {challenges.map((ch) => {
            const prog = session?.playgroundProgress?.[ch.id];
            const active = ch.id === activeChallenge.id;
            return (
              <button
                key={ch.id}
                type="button"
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
                      In Progress
                    </span>
                  )}
                </div>
                <p className="mt-1 font-display font-bold text-base">{ch.title}</p>
                <p className={`mt-1 text-xs ${active ? 'text-[#F2EBDD]/70' : 'text-[#141414]/65'}`}>
                  {ch.duration} · MOTIVA Practice Exercise
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Challenge Detail */}
        <div className="lg:col-span-8 space-y-6">
          <div className="border border-[#141414] bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="border border-[#141414] bg-[#D0FF24] px-2 py-0.5 font-bold text-[#141414]">
                MOTIVA ORIGINAL EXERCISE
              </span>
              <span className="text-[#141414]/70">{activeChallenge.discipline}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#141414]/70">
                <Clock className="w-3.5 h-3.5" />
                {activeChallenge.duration}
              </span>
            </div>

            <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold">
              {activeChallenge.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#141414]/85">
              {activeChallenge.brief}
            </p>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-b border-[#141414]/15 py-4 text-xs sm:text-sm">
              <div>
                <p className="font-mono text-[11px] uppercase text-[#547B70] font-semibold">
                  Creative Objective
                </p>
                <p className="mt-1 text-[#141414]/80">{activeChallenge.creativeObjective}</p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase text-[#547B70] font-semibold flex items-center gap-1">
                  <Wrench className="w-3.5 h-3.5" />
                  Suggested Everyday Tools
                </p>
                <ul className="mt-1 space-y-0.5 text-[#141414]/80 list-disc pl-4">
                  {activeChallenge.suggestedTools.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="font-display text-lg font-bold">Step-by-Step Guide</h3>
              <ol className="mt-2.5 space-y-2 text-sm text-[#141414]/85 list-decimal pl-5">
                {activeChallenge.steps.map((step, i) => (
                  <li key={i} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            {/* Interactive Completion Checklist */}
            <div className="mt-6 pt-5 border-t border-[#141414]/15">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">Completion Checklist</h3>
                <span className="font-mono text-xs tabular-nums text-[#141414]/65">
                  {currentProgress.completedChecklistIndices.length}/{activeChallenge.checklist.length}
                </span>
              </div>
              <div className="mt-3 space-y-2">
                {activeChallenge.checklist.map((item, idx) => {
                  const checked = currentProgress.completedChecklistIndices.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void toggleChecklistItem(idx)}
                      className={`w-full min-h-[44px] flex items-center gap-3 border p-3 text-left text-xs sm:text-sm transition-colors ${
                        checked
                          ? 'border-[#547B70] bg-[#547B70]/10 font-medium'
                          : 'border-[#141414]/20 hover:border-[#141414]'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-[#547B70] border-[#547B70] text-white'
                            : 'border-[#141414]/40'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <label className="block text-xs font-mono uppercase text-[#141414]/65">
                  Studio Notes & Reflection
                </label>
                <textarea
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  rows={2}
                  placeholder="Jot down your concept, location, or rough ideas..."
                  className="mt-1.5 w-full border border-[#141414]/25 p-3 text-xs sm:text-sm"
                />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    className="min-h-[40px] bg-[#141414] px-4 text-xs font-semibold text-[#F2EBDD] hover:bg-[#547B70]"
                  >
                    {session ? 'Save Notes' : 'Sign In / Demo Mode to Save'}
                  </button>
                  {saveFeedback && (
                    <span className="text-xs font-mono text-[#547B70]">{saveFeedback}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Gemini Brainstorming Assistant */}
          <div className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-5 sm:p-6">
            <p className="font-mono text-xs uppercase tracking-widest text-[#D0FF24]">
              Gemini Playground Collaborator
            </p>
            <h3 className="mt-1 font-display text-xl font-bold">
              Brainstorm Angles for This Exercise
            </h3>
            <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={ideaInput}
                onChange={(e) => setIdeaInput(e.target.value)}
                placeholder="Optional: describe your city, mood, or tool constraint..."
                className="flex-1 min-h-[44px] bg-[#222] border border-[#F2EBDD]/25 px-3.5 text-sm text-[#F2EBDD] placeholder:text-[#F2EBDD]/45"
              />
              <button
                type="button"
                onClick={handleBrainstorm}
                disabled={brainstorming}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#D0FF24] px-5 text-xs font-bold text-[#141414] hover:bg-[#F2EBDD] disabled:opacity-60 whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                {brainstorming ? 'Brainstorming...' : 'Generate Ideas'}
              </button>
            </div>
            {brainstormOutput && (
              <div className="mt-4 pt-4 border-t border-[#F2EBDD]/15 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap text-[#F2EBDD]/90">
                {brainstormOutput}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
