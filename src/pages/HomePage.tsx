import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Calendar, Compass, Layers, Radar, Sparkles, UserCheck } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  EditorialReveal,
  KineticGeometry,
  MOTIVA_EASE,
  MountStaggerGrid,
  StaggerGrid,
  StaggerItem,
} from '../components/MotionPrimitives';
import { OpportunityCard } from '../components/OpportunityCard';
import { ReliabilityStamp } from '../components/ReliabilityBadge';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { MOTIVA_CHALLENGES } from '../server/seedData';
import { Discipline, Opportunity } from '../types/motiva';

const DISCIPLINE_INDEX: { name: Discipline; note: string }[] = [
  { name: 'Graphic Design', note: 'Identity, print, type' },
  { name: 'Illustration', note: 'Editorial, concept art' },
  { name: 'Photography', note: 'Documentary, portrait' },
  { name: 'Film & Video', note: 'Directing, film labs' },
  { name: 'Music & Sound', note: 'Production, sonic art' },
  { name: 'Writing & Literature', note: 'Fiction, essays, press' },
  { name: 'Content Creation', note: 'Digital storytelling' },
  { name: 'Software & Creative Tech', note: 'Interactive code, XR' },
  { name: 'Animation', note: '2D, 3D, stop-motion' },
  { name: 'Fashion & Textiles', note: 'Garment, weaving, craft' },
  { name: 'Visual Arts', note: 'Sculpture, mixed media' },
  { name: 'Entrepreneurship', note: 'Creative ventures' },
];

export function HomePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { session, loginDemoUser } = useAuth();
  const shouldReduce = useReducedMotion();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<{ opportunities: Opportunity[] }>(
      '/api/opportunities?sort=recently_published',
      {},
      session?.token
    )
      .then((res) => {
        if (active) setOpportunities(res.opportunities);
      })
      .catch(() => {
        if (active) setOpportunities([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session?.token]);

  const featured = opportunities.slice(0, 3);
  const closingSoon = opportunities.filter((o) => o.expiryStatus === 'closing_soon');
  const latest = opportunities.slice(0, 4);

  return (
    <div>
      {/* HERO SECTION: Distinct mobile-first composition expanding to desktop asymmetric split */}
      <section className="relative overflow-hidden bg-[#141414] text-[#F2EBDD] motiva-grain-dark border-b border-[#F2EBDD]/15">
        <div className="absolute -right-20 -top-16 w-[300px] h-[300px] md:w-[520px] md:h-[520px] opacity-40 md:opacity-60">
          <KineticGeometry />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <motion.p
                  initial={shouldReduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: MOTIVA_EASE }}
                  className="font-mono text-[11px] sm:text-sm tracking-[0.2em] uppercase text-[#D0FF24]"
                >
                  DISCOVER. DEVELOP. ACTIVATE.
                </motion.p>

                <motion.h1
                  initial={shouldReduce ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.08, ease: MOTIVA_EASE }}
                  className="mt-3 font-display text-[clamp(2.15rem,10.5vw,5.25rem)] font-extrabold leading-[0.95] tracking-tight text-[#F2EBDD] text-balance"
                >
                  YOUR TALENT.{' '}
                  <span className="text-[#D0FF24] block sm:inline">YOUR NEXT MOVE.</span>
                </motion.h1>

                {/* Mobile-only compact visual artwork nestled right under headline */}
                <motion.div
                  initial={shouldReduce ? false : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.14, ease: MOTIVA_EASE }}
                  className="mt-5 lg:hidden relative aspect-[16/10] w-full border border-[#F2EBDD]/20 bg-[#1f1f1f] overflow-hidden"
                >
                  <img
                    src="/src/assets/images/hero_afrofuturist_editorial_1795783865434.jpg"
                    alt="Contemporary Ghanaian creative director in an Accra studio holding a medium-format camera"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/85 via-transparent to-transparent" />
                  <p className="absolute bottom-3 left-3.5 right-3.5 font-mono text-[10px] uppercase tracking-widest text-[#D0FF24]">
                    Ghana · Pan-Africa · Global Remote
                  </p>
                </motion.div>

                <motion.p
                  initial={shouldReduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.16, ease: MOTIVA_EASE }}
                  className="mt-4 sm:mt-6 max-w-2xl text-sm sm:text-lg leading-relaxed text-[#F2EBDD]/82"
                >
                  Discover verified grants, residencies, fellowships, and open calls in Ghana,
                  across Africa, and worldwide—understand your eligibility honestly, and sharpen
                  your creative practice before applying.
                </motion.p>
              </div>

              <motion.div
                initial={shouldReduce ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.24, ease: MOTIVA_EASE }}
                className="mt-6 sm:mt-8 pt-5 border-t border-[#F2EBDD]/15 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3"
              >
                <motion.button
                  type="button"
                  whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                  onClick={() => onNavigate('/discover')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#D0FF24] px-5 py-3 text-sm font-bold text-[#141414] hover:bg-[#F2EBDD] transition-colors whitespace-nowrap shrink-0"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  Explore Opportunities
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                  onClick={() => onNavigate('/dna')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 border border-[#F2EBDD]/40 px-5 py-3 text-sm font-semibold text-[#F2EBDD] hover:border-[#D0FF24] hover:text-[#D0FF24] transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  Build Creative DNA
                </motion.button>

                {!session && (
                  <motion.button
                    type="button"
                    whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                    onClick={() => void loginDemoUser().then(() => onNavigate('/my-space'))}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 text-xs font-mono uppercase tracking-wider text-[#C7A56B] hover:text-[#D0FF24] px-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <UserCheck className="w-4 h-4" aria-hidden="true" />
                    Explore with Demo Account
                  </motion.button>
                )}
              </motion.div>
            </div>

            {/* Desktop Editorial Visual Frame */}
            <motion.div
              initial={shouldReduce ? false : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.12, ease: MOTIVA_EASE }}
              className="hidden lg:flex lg:col-span-5 flex-col"
            >
              <div className="relative flex-1 min-h-[380px] border border-[#F2EBDD]/20 bg-[#1f1f1f] overflow-hidden">
                <img
                  src="/src/assets/images/hero_afrofuturist_editorial_1795783865434.jpg"
                  alt="Contemporary Ghanaian creative director in an Accra studio holding a medium-format camera"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/85 via-[#141414]/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-[#D0FF24]">
                    Accra · Lagos · Nairobi · Global
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#F2EBDD]">
                    Open public discovery. Evidence-first verification.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION A: FEATURED OPPORTUNITIES (Swipeable deck on mobile, 3-col grid on desktop) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 border-b border-[#141414]/15">
        <EditorialReveal>
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] sm:text-xs uppercase tracking-widest text-[#547B70]">
                01. Featured
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-4xl font-extrabold tracking-tight">
                Active Opportunities
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/discover')}
              className="min-h-[44px] inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#141414] hover:text-[#6548F5] whitespace-nowrap shrink-0"
            >
              See all
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </EditorialReveal>

        <AnimatePresence mode="wait" initial={false}>
          {loading ? (
            <motion.div
              key="featured-loading"
              initial={shouldReduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={shouldReduce ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-60 border border-[#141414]/15 bg-[#141414]/5 animate-pulse" />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="featured-loaded"
              initial={shouldReduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.22, ease: MOTIVA_EASE }}
            >
              <MountStaggerGrid className="mt-6 flex md:grid md:grid-cols-3 gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 pb-2 md:pb-0">
                {featured.map((opp) => (
                  <StaggerItem
                    key={opp.id}
                    className="w-[86vw] max-w-[360px] md:w-auto md:max-w-none shrink-0 snap-start"
                  >
                    <OpportunityCard opportunity={opp} onNavigate={onNavigate} />
                  </StaggerItem>
                ))}
              </MountStaggerGrid>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* CLOSING SOON STRIP */}
      {closingSoon.length > 0 && (
        <section className="bg-[#FF6848]/12 border-b border-[#141414]/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <EditorialReveal>
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs uppercase tracking-widest font-bold text-[#141414] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#FF6848]" aria-hidden="true" />
                  Closing Soon
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/discover?sort=closing_soon')}
                  className="text-xs font-semibold underline underline-offset-4 active:scale-[0.97] transition-transform"
                >
                  All deadlines
                </button>
              </div>
            </EditorialReveal>

            <StaggerGrid className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {closingSoon.map((opp) => (
                <StaggerItem key={opp.id}>
                  <motion.button
                    type="button"
                    whileHover={shouldReduce ? undefined : { y: -2 }}
                    whileTap={shouldReduce ? undefined : { scale: 0.985 }}
                    transition={{ duration: 0.18, ease: MOTIVA_EASE }}
                    onClick={() => onNavigate(`/opportunities/${opp.id}`)}
                    className="w-full h-full text-left border border-[#141414]/25 bg-[#F2EBDD] p-4 hover:border-[#141414] transition-colors flex flex-col justify-between gap-2"
                  >
                    <ReliabilityStamp
                      status={opp.verificationStatus}
                      isDemoData={opp.isDemoData}
                      expiryStatus={opp.expiryStatus}
                    />
                    <div>
                      <p className="font-display font-bold text-base leading-snug">{opp.title}</p>
                      <p className="mt-1 text-xs font-mono text-[#141414]/75 tabular-nums">
                        {opp.organisation} · Due {opp.deadline} ({opp.timezone})
                      </p>
                    </div>
                  </motion.button>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </section>
      )}

      {/* SECTION B: DISCOVER BY DISCIPLINE (2-col compact on mobile, 4-col on desktop) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 border-b border-[#141414]/15">
        <EditorialReveal>
          <p className="font-mono text-[11px] sm:text-xs uppercase tracking-widest text-[#6548F5]">
            02. Creative Disciplines
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-4xl font-extrabold tracking-tight max-w-2xl text-balance">
            Built for Every Creative Practice
          </h2>
        </EditorialReveal>

        <StaggerGrid className="mt-6 grid grid-cols-2 lg:grid-cols-4 border-t border-l border-[#141414]/15">
          {DISCIPLINE_INDEX.map((item) => (
            <StaggerItem key={item.name}>
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.975 }}
                onClick={() => onNavigate(`/discover?discipline=${encodeURIComponent(item.name)}`)}
                className="w-full h-full min-h-[84px] text-left p-3.5 sm:p-5 border-r border-b border-[#141414]/15 bg-[#F2EBDD] hover:bg-[#141414] hover:text-[#F2EBDD] transition-colors group flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span className="font-display text-sm sm:text-base font-bold leading-snug">
                    {item.name}
                  </span>
                  <ArrowUpRight
                    className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D0FF24] transition-all shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <span className="mt-1.5 text-[11px] sm:text-xs text-[#141414]/65 group-hover:text-[#F2EBDD]/70">
                  {item.note}
                </span>
              </motion.button>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* SECTION C: THE OPPORTUNITY RADAR */}
      <section className="bg-[#141414] text-[#F2EBDD] border-b border-[#F2EBDD]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            <div className="lg:col-span-6 order-2 lg:order-1 flex flex-col justify-between">
              <EditorialReveal>
                <p className="font-mono text-[11px] sm:text-xs uppercase tracking-widest text-[#D0FF24]">
                  03. The Opportunity Radar
                </p>
                <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance">
                  Live Google Search Discovery with Honest Evidence Checks
                </h2>
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#F2EBDD]/80">
                  Gemini searches official foundations, universities, embassies, and cultural
                  programmes, classifying each find transparently by source quality—never by
                  repetition.
                </p>
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5 border-t border-[#F2EBDD]/15 pt-4 text-xs">
                  <div>
                    <p className="font-mono font-bold text-[#D0FF24]">VERIFIED</p>
                    <p className="mt-0.5 text-[#F2EBDD]/70">
                      Official source & destination confirmed. Auto-published.
                    </p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-[#FF6848]">VERIFIABLE</p>
                    <p className="mt-0.5 text-[#F2EBDD]/70">
                      Credible evidence found; published with caution banner.
                    </p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-[#C7A56B]">UNVERIFIED</p>
                    <p className="mt-0.5 text-[#F2EBDD]/70">
                      Insufficient evidence; kept out of public discovery.
                    </p>
                  </div>
                </div>
              </EditorialReveal>

              <div className="mt-6">
                <motion.button
                  type="button"
                  whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                  onClick={() => onNavigate('/radar')}
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#6548F5] px-6 py-3 text-sm font-bold text-[#F2EBDD] hover:bg-[#D0FF24] hover:text-[#141414] transition-colors"
                >
                  <Radar className="w-4 h-4" aria-hidden="true" />
                  Launch Opportunity Radar
                </motion.button>
              </div>
            </div>

            <EditorialReveal delay={0.08} className="lg:col-span-6 order-1 lg:order-2">
              <div className="aspect-[16/9] lg:aspect-auto lg:h-full border border-[#F2EBDD]/20 overflow-hidden bg-[#1e1e1e]">
                <img
                  src="/src/assets/images/radar_abstract_sculpture_1795783866568.jpg"
                  alt="Afrofuturist obsidian stone and brass sculptural rings illuminated by electric lime light"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* SECTION D: CREATIVE PLAYGROUND PREVIEW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 border-b border-[#141414]/15">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <EditorialReveal delay={0.06} className="lg:col-span-5">
            <div className="aspect-[4/3] lg:aspect-auto lg:h-full border border-[#141414]/20 overflow-hidden bg-[#141414]/5">
              <img
                src="/src/assets/images/playground_studio_craft_1795783867813.jpg"
                alt="Overhead workspace with film strips, architectural sketches, portable synthesizer, and woven textile"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </EditorialReveal>

          <div className="lg:col-span-7 flex flex-col justify-between">
            <EditorialReveal>
              <p className="font-mono text-[11px] sm:text-xs uppercase tracking-widest text-[#FF6848]">
                04. Creative Playground
              </p>
              <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance">
                Practise Before the Opportunity Opens
              </h2>
              <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#141414]/80">
                Original MOTIVA-created challenges built for everyday tools—clearly distinct from
                external funded calls.
              </p>

              <div className="mt-5 divide-y divide-[#141414]/15 border-t border-b border-[#141414]/15">
                {MOTIVA_CHALLENGES.slice(0, 3).map((ch) => (
                  <motion.button
                    key={ch.id}
                    type="button"
                    whileTap={shouldReduce ? undefined : { scale: 0.985 }}
                    onClick={() => onNavigate('/playground')}
                    className="w-full min-h-[56px] py-3.5 flex items-center justify-between gap-3 text-left hover:text-[#6548F5] transition-colors group"
                  >
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm sm:text-base truncate">
                        {ch.title}
                      </p>
                      <p className="text-xs font-mono text-[#141414]/65">
                        {ch.discipline} · {ch.duration}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </motion.button>
                ))}
              </div>
            </EditorialReveal>

            <div className="mt-6">
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={() => onNavigate('/playground')}
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#141414] px-6 py-3 text-sm font-bold text-[#F2EBDD] hover:bg-[#6548F5] transition-colors"
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
                Enter Creative Playground
              </motion.button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION E: CREATIVE DEVELOPMENT FEATURES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 border-b border-[#141414]/15">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-7 order-2 lg:order-1 flex flex-col justify-between">
            <EditorialReveal>
              <p className="font-mono text-[11px] sm:text-xs uppercase tracking-widest text-[#547B70]">
                05. Your Next Move
              </p>
              <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance">
                Turn Creative DNA into Action
              </h2>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border border-[#141414]/20 bg-white p-4">
                  <p className="font-display font-bold text-base">AI Opportunity Matchmaker</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#141414]/75">
                    Separates topical relevance from verified eligibility—zero invented percentages.
                  </p>
                </div>
                <div className="border border-[#141414]/20 bg-white p-4">
                  <p className="font-display font-bold text-base">Creative Coach</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#141414]/75">
                    Draft artist bios and project pitches strictly from your real experience.
                  </p>
                </div>
                <div className="border border-[#141414]/20 bg-white p-4">
                  <p className="font-display font-bold text-base">Growth Map</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#141414]/75">
                    Practical sequential steps linking portfolio work to live open calls.
                  </p>
                </div>
                <div className="border border-[#141414]/20 bg-white p-4">
                  <p className="font-display font-bold text-base">Opportunity Decoder</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#141414]/75">
                    Turns dense official announcements into clear preparation checklists.
                  </p>
                </div>
              </div>
            </EditorialReveal>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={() => onNavigate('/dna')}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#D0FF24] border border-[#141414] px-6 py-3 text-sm font-bold text-[#141414] hover:bg-[#141414] hover:text-[#D0FF24] transition-colors"
              >
                Build Creative DNA
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={() => onNavigate('/submit')}
                className="min-h-[48px] inline-flex items-center justify-center border border-[#141414]/35 px-5 py-3 text-sm font-semibold hover:border-[#141414] transition-colors"
              >
                Submit an Opportunity
              </motion.button>
            </div>
          </div>

          <EditorialReveal delay={0.08} className="lg:col-span-5 order-1 lg:order-2">
            <div className="aspect-[4/3] lg:aspect-auto lg:h-full border border-[#141414]/20 overflow-hidden bg-[#141414]/5">
              <img
                src="/src/assets/images/creative_dna_portrait_1795783867492.jpg"
                alt="Handwoven West African geometric textile intersected by ultraviolet and warm gold light"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* SECTION F: LATEST OPPORTUNITIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <EditorialReveal>
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] sm:text-xs uppercase tracking-widest text-[#C7A56B]">
                06. Latest
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Recently Checked
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/discover?sort=recently_checked')}
              className="min-h-[44px] inline-flex items-center gap-1 text-xs sm:text-sm font-semibold hover:text-[#6548F5] whitespace-nowrap active:scale-[0.97] transition-all"
            >
              View feed
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </EditorialReveal>

        {!loading && latest.length > 0 && (
          <StaggerGrid className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {latest.map((opp) => (
              <StaggerItem key={opp.id}>
                <OpportunityCard opportunity={opp} onNavigate={onNavigate} compact />
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}
      </section>
    </div>
  );
}
