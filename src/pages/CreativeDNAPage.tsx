import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ExpandableSection, MOTIVA_EASE } from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { CreativeDNA, Discipline, ExperienceLevel, OpportunityCategory } from '../types/motiva';

const ALL_DISCIPLINES: Discipline[] = [
  'Graphic Design',
  'Illustration',
  'Photography',
  'Film & Video',
  'Music & Sound',
  'Writing & Literature',
  'Content Creation',
  'Software & Creative Tech',
  'Animation',
  'Fashion & Textiles',
  'Visual Arts',
  'Entrepreneurship',
  'Multidisciplinary',
];

const ALL_TYPES: OpportunityCategory[] = [
  'Grants',
  'Residencies',
  'Fellowships',
  'Competitions',
  'Creative Open Calls',
  'Internships',
  'Scholarships',
  'Training Programmes',
  'Workshops',
  'Accelerators',
  'Entrepreneurship Support',
  'Mentorship',
  'Awards',
];

const SUGGESTED_SKILLS = [
  'Editorial Layout',
  'Brand Identity',
  'Documentary Photography',
  'Video Editing',
  'Sound Design',
  'Creative Writing',
  '3D & Motion Graphics',
  'UI/UX Prototyping',
  'Illustration & Character Art',
  'Textile & Pattern Design',
  'Creative Direction',
  'Community Storytelling',
];

export function CreativeDNAPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { session, updateDna, loginDemoUser } = useAuth();
  const shouldReduce = useReducedMotion();
  const existing = session?.creativeDNA;

  const [step, setStep] = useState(1);
  const totalSteps = 4;

  const [displayName, setDisplayName] = useState(existing?.displayName || '');
  const [country, setCountry] = useState(existing?.country || 'Ghana');
  const [location, setLocation] = useState(existing?.location || 'Accra');
  const [interests, setInterests] = useState<Discipline[]>(existing?.interests || ['Graphic Design']);
  const [skills, setSkills] = useState<string[]>(existing?.skills || ['Visual Storytelling']);
  const [customSkill, setCustomSkill] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    existing?.experienceLevel || 'Early Career'
  );
  const [preferredFormat, setPreferredFormat] = useState<'Remote' | 'In-Person' | 'Hybrid' | 'Any'>(
    existing?.preferredFormat || 'Any'
  );
  const [desiredTypes, setDesiredTypes] = useState<OpportunityCategory[]>(
    existing?.desiredOpportunityTypes || ['Grants', 'Residencies', 'Fellowships']
  );
  const [goalsText, setGoalsText] = useState(
    existing?.goals?.join('\n') ||
      'Build a focused portfolio\nApply for funded pan-African creative programmes'
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goStep = (next: number) => {
    setStep(next);
    window.scrollTo({ top: 0, behavior: shouldReduce ? 'auto' : 'smooth' });
  };

  const toggleItem = <T extends string>(list: T[], val: T, setter: (next: T[]) => void) => {
    if (list.includes(val)) {
      if (list.length > 1) setter(list.filter((i) => i !== val));
    } else {
      setter([...list, val]);
    }
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed || skills.includes(trimmed)) return;
    setSkills([...skills, trimmed]);
    setCustomSkill('');
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    const dna: CreativeDNA = {
      displayName: displayName.trim() || 'Emerging Creator',
      interests,
      skills,
      experienceLevel,
      country: country.trim() || 'Ghana',
      location: location.trim() || 'Accra',
      goals: goalsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      desiredOpportunityTypes: desiredTypes,
      preferredFormat,
      updatedAt: new Date().toISOString(),
    };

    try {
      await updateDna(dna);
      onNavigate('/my-space');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save Creative DNA.');
    } finally {
      setSaving(false);
    }
  };

  const stepLabels = ['Origin', 'Practice', 'Format', 'Goals'];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-widest text-[#6548F5]">
            Creative DNA · Step {step} of {totalSteps}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-4xl font-extrabold">
            {existing ? 'Refine Your Creative DNA' : 'Build Your Creative DNA'}
          </h1>
        </div>
        {!session && (
          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.97 }}
            onClick={() => void loginDemoUser().then(() => onNavigate('/my-space'))}
            className="min-h-[44px] w-full sm:w-auto border border-[#141414] bg-[#D0FF24] px-3.5 text-xs font-bold hover:bg-[#141414] hover:text-[#D0FF24] transition-colors"
          >
            Load Demo Profile Instead
          </motion.button>
        )}
      </div>

      {/* Step Taps + Animated Progress Bar */}
      <div className="mt-5 grid grid-cols-4 gap-1.5">
        {stepLabels.map((lbl, idx) => {
          const sNum = idx + 1;
          const active = sNum === step;
          const done = sNum < step;
          return (
            <motion.button
              key={lbl}
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.96 }}
              onClick={() => goStep(sNum)}
              className={`min-h-[40px] px-1.5 text-[11px] font-mono border transition-colors truncate ${
                active
                  ? 'bg-[#141414] text-[#D0FF24] border-[#141414] font-bold'
                  : done
                  ? 'bg-[#6548F5]/12 text-[#141414] border-[#6548F5]/40 font-semibold'
                  : 'bg-white text-[#141414]/60 border-[#141414]/15'
              }`}
            >
              0{sNum} {lbl}
            </motion.button>
          );
        })}
      </div>

      <div className="mt-2 h-2 w-full bg-[#141414]/10 overflow-hidden">
        <motion.div
          className="h-full bg-[#6548F5]"
          initial={false}
          animate={{ width: `${(step / totalSteps) * 100}%` }}
          transition={shouldReduce ? { duration: 0 } : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <div className="mt-5 border border-[#141414]/20 bg-white p-4 sm:p-8 min-w-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`dna-step-${step}`}
            initial={shouldReduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduce ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: MOTIVA_EASE }}
          >
            {step === 1 && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold">01. Where You Create From</h2>
                <p className="text-xs sm:text-sm text-[#141414]/75 leading-relaxed">
                  We only ask what helps match local, pan-African, and international remote
                  opportunities—never private documents or IDs.
                </p>
                <label className="block">
                  <span className="text-xs font-mono uppercase text-[#141414]/70">
                    Creative Name or Alias
                  </span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Ama Boateng"
                    className="mt-1.5 w-full min-h-[48px] border border-[#141414]/25 px-3.5 text-sm"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-mono uppercase text-[#141414]/70">Country</span>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="e.g. Ghana"
                      className="mt-1.5 w-full min-h-[48px] border border-[#141414]/25 px-3.5 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-mono uppercase text-[#141414]/70">
                      City / Region
                    </span>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Accra, Kumasi, Tamale"
                      className="mt-1.5 w-full min-h-[48px] border border-[#141414]/25 px-3.5 text-sm"
                    />
                  </label>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold">02. Creative Disciplines</h2>
                  <p className="mt-1 text-xs sm:text-sm text-[#141414]/75">
                    Select all creative practices you work in or want to explore.
                  </p>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ALL_DISCIPLINES.map((d) => {
                      const selected = interests.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleItem(interests, d, setInterests)}
                          className={`min-h-[48px] px-3.5 py-2.5 border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${
                            selected
                              ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                              : 'bg-[#F2EBDD]/40 text-[#141414] border-[#141414]/20 hover:border-[#141414]'
                          }`}
                        >
                          <span className="min-w-0 break-words">{d}</span>
                          {selected && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#141414]/15">
                  <h3 className="font-display text-lg font-bold">Core Skills</h3>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SUGGESTED_SKILLS.map((sk) => {
                      const selected = skills.includes(sk);
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => toggleItem(skills, sk, setSkills)}
                          className={`min-h-[46px] px-3.5 py-2 border text-left text-xs sm:text-sm flex items-center justify-between gap-2 ${
                            selected
                              ? 'border-[#6548F5] bg-[#6548F5]/12 font-semibold text-[#141414]'
                              : 'border-[#141414]/20 text-[#141414]/80'
                          }`}
                        >
                          <span className="min-w-0 break-words">{sk}</span>
                          {selected && <Check className="w-4 h-4 text-[#6548F5] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={customSkill}
                      onChange={(e) => setCustomSkill(e.target.value)}
                      placeholder="Add another skill..."
                      className="flex-1 min-w-0 min-h-[46px] border border-[#141414]/25 px-3 text-sm"
                    />
                    <button
                      type="button"
                      onClick={addCustomSkill}
                      className="min-h-[46px] bg-[#141414] text-[#F2EBDD] px-4 text-xs font-semibold shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold">03. Experience & Format</h2>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(
                      [
                        'Emerging / Entry',
                        'Early Career',
                        'Mid-Career',
                        'All Levels',
                      ] as ExperienceLevel[]
                    ).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setExperienceLevel(lvl)}
                        className={`min-h-[48px] px-4 border text-left text-sm font-semibold ${
                          experienceLevel === lvl
                            ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                            : 'border-[#141414]/20 hover:border-[#141414]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#141414]/15">
                  <h3 className="font-display text-lg font-bold">Preferred Participation Format</h3>
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(['Any', 'Remote', 'In-Person', 'Hybrid'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setPreferredFormat(fmt)}
                        className={`min-h-[48px] border text-sm font-semibold ${
                          preferredFormat === fmt
                            ? 'bg-[#6548F5] text-[#F2EBDD] border-[#6548F5]'
                            : 'border-[#141414]/20'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#141414]/15">
                  <h3 className="font-display text-lg font-bold">Desired Opportunity Types</h3>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ALL_TYPES.map((t) => {
                      const selected = desiredTypes.includes(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleItem(desiredTypes, t, setDesiredTypes)}
                          className={`min-h-[46px] px-3.5 border text-left text-xs sm:text-sm flex items-center justify-between gap-2 ${
                            selected
                              ? 'bg-[#D0FF24]/40 border-[#141414] font-semibold'
                              : 'border-[#141414]/20'
                          }`}
                        >
                          <span className="min-w-0 break-words">{t}</span>
                          {selected && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold">04. Creative Goals & Summary</h2>
                <p className="text-xs sm:text-sm text-[#141414]/75">
                  List one goal per line. Your Matchmaker, Growth Map, and Creative Coach will use
                  these without inventing credentials.
                </p>
                <textarea
                  value={goalsText}
                  onChange={(e) => setGoalsText(e.target.value)}
                  rows={4}
                  className="w-full border border-[#141414]/25 p-3.5 text-sm leading-relaxed"
                />
                <div className="border border-[#141414]/15 bg-[#F2EBDD]/60 p-4 text-xs space-y-1.5 break-words">
                  <p>
                    <strong>Profile:</strong> {displayName || 'Emerging Creator'} ({location},{' '}
                    {country})
                  </p>
                  <p>
                    <strong>Disciplines:</strong> {interests.join(', ')}
                  </p>
                  <p>
                    <strong>Format:</strong> {preferredFormat} · {experienceLevel}
                  </p>
                </div>
                <ExpandableSection isOpen={Boolean(error)}>
                  {error && <p className="text-xs text-[#FF6848]">{error}</p>}
                </ExpandableSection>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Controls */}
        <div className="mt-8 pt-5 border-t border-[#141414]/15 flex flex-wrap items-center justify-between gap-3">
          {step > 1 ? (
            <motion.button
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              onClick={() => goStep(step - 1)}
              className="min-h-[48px] inline-flex items-center gap-2 border border-[#141414]/30 px-4 sm:px-5 text-xs sm:text-sm font-semibold hover:border-[#141414] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </motion.button>
          ) : (
            <div />
          )}

          {step < totalSteps ? (
            <motion.button
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              onClick={() => goStep(step + 1)}
              className="min-h-[48px] inline-flex items-center gap-2 bg-[#141414] px-5 sm:px-6 text-xs sm:text-sm font-bold text-[#D0FF24] hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              disabled={saving}
              onClick={handleSave}
              className="min-h-[48px] inline-flex items-center gap-2 bg-[#D0FF24] border border-[#141414] px-5 sm:px-6 text-xs sm:text-sm font-bold text-[#141414] hover:bg-[#141414] hover:text-[#D0FF24] transition-colors disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              {saving ? 'Saving...' : 'Save & Open My Space'}
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}
