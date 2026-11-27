import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Compass, Layers, Radar, Sparkles, UserCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  EditorialReveal,
  KineticGeometry,
  MOTIVA_EASE,
  StaggerGrid,
  StaggerItem,
} from '../components/MotionPrimitives';
import { OpportunityCard } from '../components/OpportunityCard';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { MOTIVA_CHALLENGES } from '../server/seedData';
import { Discipline, Opportunity } from '../types/motiva';

const DISCIPLINE_INDEX: { name: Discipline; note: string }[] = [
  { name: 'Graphic Design', note: 'Identity, print, editorial, type' },
  { name: 'Illustration', note: 'Editorial, book, concept art' },
  { name: 'Photography', note: 'Documentary, portrait, fine art' },
  { name: 'Film & Video', note: 'Directing, cinematography, labs' },
  { name: 'Music & Sound', note: 'Production, scoring, sonic art' },
  { name: 'Writing & Literature', note: 'Fiction, essays, cultural criticism' },
  { name: 'Content Creation', note: 'Digital storytelling & audio-visual' },
  { name: 'Software & Creative Tech', note: 'Interactive code, XR, design tools' },
  { name: 'Animation', note: '2D, 3D, stop-motion, motion' },
  { name: 'Fashion & Textiles', note: 'Garment design, weaving, craft' },
  { name: 'Visual Arts', note: 'Sculpture, painting, mixed media' },
  { name: 'Entrepreneurship', note: 'Creative ventures & cultural labs' },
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
  const latest = opportunities.slice(0, 4);

  return (
    <div>
      {/* HERO SECTION: Obsidian Afrofuturist Editorial Opening */}
      <section className="relative overflow-hidden bg-[#141414] text-[#F2EBDD] motiva-grain-dark border-b border-[#F2EBDD]/15">
        <div className="hidden md:block absolute -right-24 -top-20 w-[520px] h-[520px] opacity-60">
          <KineticGeometry />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <motion.p
                  initial={shouldReduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: MOTIVA_EASE }}
                  className="font-mono text-xs sm:text-sm tracking-[0.22em] uppercase text-[#D0FF24]"
                >
                  DISCOVER. DEVELOP. ACTIVATE.
                </motion.p>

                <motion.h1
                  initial={shouldReduce ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.08, ease: MOTIVA_EASE }}
                  className="mt-4 font-display text-[clamp(2.5rem,7vw,5.25rem)] font-extrabold leading-[0.95] tracking-tight text-[#F2EBDD] text-balance"
                >
                  YOUR TALENT.{' '}
                  <span className="text-[#D0FF24] block sm:inline">YOUR NEXT MOVE.</span>
                </motion.h1>

                <motion.p
                  initial={shouldReduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.16, ease: MOTIVA_EASE }}
                  className="mt-6 max-w-2xl text-base sm:text-lg leading-relaxed text-[#F2EBDD]/82"
                >
                  MOTIVA is an AI-powered creative opportunity and talent development ecosystem.
                  Discover verified grants, residencies, fellowships, and open calls in Ghana,
                  across Africa, and worldwide—understand your eligibility honestly, and sharpen
                  your practice before you apply.
                </motion.p>
              </div>

              <motion.div
                initial={shouldReduce ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.24, ease: MOTIVA_EASE }}
                className="mt-8 pt-6 border-t border-[#F2EBDD]/15 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3"
              >
                <button
                  type="button"
                  onClick={() => onNavigate('/discover')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#D0FF24] px-6 py-3 text-sm font-bold text-[#141414] hover:bg-[#F2EBDD] transition-colors whitespace-nowrap shrink-0"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  Explore Opportunities
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/dna')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 border border-[#F2EBDD]/40 px-6 py-3 text-sm font-semibold text-[#F2EBDD] hover:border-[#D0FF24] hover:text-[#D0FF24] transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  Build Your Creative DNA
                </button>

                {!session && (
                  <button
                    type="button"
                    onClick={() => void loginDemoUser().then(() => onNavigate('/my-space'))}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 text-xs font-mono uppercase tracking-wider text-[#C7A56B] hover:text-[#D0FF24] px-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <UserCheck className="w-4 h-4" aria-hidden="true" />
                    Try Demo Account
                  </button>
                )}
              </motion.div>
            </div>

            {/* Asymmetric Editorial Visual Frame */}
            <motion.div
              initial={shouldReduce ? false : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.12, ease: MOTIVA_EASE }}
              className="lg:col-span-5 flex flex-col"
            >
              <div className="relative flex-1 min-h-[300px] sm:min-h-[380px] border border-[#F2EBDD]/20 bg-[#1f1f1f] overflow-hidden">
                <img
                  src="/src/assets/images/hero_afrofuturist_editorial_1795783865434.jpg"
                  alt="Contemporary Ghanaian creative director in an Accra studio holding a medium-format camera"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/85 via-[#141414]/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5 flex items-end justify-between gap-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[#D0FF24]">
                      Accra · Lagos · Nairobi · Global
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#F2EBDD]">
                      Open public discovery. Evidence-first verification.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION A: FEATURED OPPORTUNITIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-b border-[#141414]/15">
        <EditorialReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#547B70]">
                01. Featured Opportunities
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight">
                Active Discovery Feed
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/discover')}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#141414] hover:text-[#6548F5] transition-colors self-start sm:self-auto"
            >
              Browse all opportunities
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </EditorialReveal>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 border border-[#141414]/15 bg-[#141414]/5 animate-pulse" />
            ))}
          </div>
        ) : (
          <StaggerGrid className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {featured.map((opp) => (
              <StaggerItem key={opp.id}>
                <OpportunityCard opportunity={opp} onNavigate={onNavigate} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}
      </section>

      {/* SECTION B: DISCOVER BY DISCIPLINE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-b border-[#141414]/15">
        <EditorialReveal>
          <p className="font-mono text-xs uppercase tracking-widest text-[#6548F5]">
            02. Discover by Discipline
          </p>
          <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight max-w-2xl text-balance">
            Built for Every Emerging Creative Practice
          </h2>
        </EditorialReveal>

        <StaggerGrid className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#141414]/15">
          {DISCIPLINE_INDEX.map((item) => (
            <StaggerItem key={item.name}>
              <button
                type="button"
                onClick={() => onNavigate(`/discover?discipline=${encodeURIComponent(item.name)}`)}
                className="w-full h-full min-h-[92px] text-left p-4 sm:p-5 border-r border-b border-[#141414]/15 bg-[#F2EBDD] hover:bg-[#141414] hover:text-[#F2EBDD] transition-colors group flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-base font-bold">{item.name}</span>
                  <ArrowUpRight
                    className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:text-[#D0FF24] shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <span className="mt-2 text-xs text-[#141414]/65 group-hover:text-[#F2EBDD]/70">
                  {item.note}
                </span>
              </button>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* SECTION C: THE OPPORTUNITY RADAR */}
      <section className="bg-[#141414] text-[#F2EBDD] border-b border-[#F2EBDD]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between">
              <EditorialReveal>
                <p className="font-mono text-xs uppercase tracking-widest text-[#D0FF24]">
                  03. The Opportunity Radar
                </p>
                <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance">
                  Live Google Search Discovery with Honest Evidence Checks
                </h2>
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#F2EBDD]/80">
                  MOTIVA uses Gemini with live Google Search grounding to investigate official
                  foundations, universities, embassies, cultural institutes, and remote open calls.
                  Every discovery is classified by source provenance—Verified, Verifiable with a
                  transparent caution notice, or held internally as Unverified.
                </p>
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#F2EBDD]/15 pt-5 text-xs">
                  <div>
                    <p className="font-mono font-bold text-[#D0FF24]">VERIFIED</p>
                    <p className="mt-1 text-[#F2EBDD]/70">
                      Authoritative source & official destination confirmed. Auto-published.
                    </p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-[#FF6848]">VERIFIABLE</p>
                    <p className="mt-1 text-[#F2EBDD]/70">
                      Credible evidence found; published with clear uncertainty notice.
                    </p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-[#C7A56B]">UNVERIFIED</p>
                    <p className="mt-1 text-[#F2EBDD]/70">
                      Insufficient evidence; excluded from public discovery for review.
                    </p>
                  </div>
                </div>
              </EditorialReveal>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => onNavigate('/radar')}
                  className="min-h-[48px] inline-flex items-center gap-2 bg-[#6548F5] px-6 py-3 text-sm font-bold text-[#F2EBDD] hover:bg-[#D0FF24] hover:text-[#141414] transition-colors"
                >
                  <Radar className="w-4 h-4" aria-hidden="true" />
                  Launch Opportunity Radar
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[240px] border border-[#F2EBDD]/20 overflow-hidden bg-[#1e1e1e]">
                <img
                  src="/src/assets/images/radar_abstract_sculpture_1795783866568.jpg"
                  alt="Afrofuturist obsidian stone and brass sculptural rings illuminated by electric lime light"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION D: CREATIVE PLAYGROUND */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-b border-[#141414]/15">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="h-full min-h-[240px] border border-[#141414]/20 overflow-hidden bg-[#141414]/5">
              <img
                src="/src/assets/images/playground_studio_craft_1795783867813.jpg"
                alt="Overhead workspace with film strips, architectural sketches, portable synthesizer, and woven textile"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 order-1 lg:order-2 flex flex-col justify-between">
            <EditorialReveal>
              <p className="font-mono text-xs uppercase tracking-widest text-[#FF6848]">
                04. Creative Playground
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance">
                Practise Before the Opportunity Opens
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#141414]/80">
                Original MOTIVA-created exercises designed to help you build portfolio work using
                everyday tools—clearly distinct from external funded competitions.
              </p>

              <div className="mt-6 divide-y divide-[#141414]/15 border-t border-b border-[#141414]/15">
                {MOTIVA_CHALLENGES.slice(0, 3).map((ch) => (
                  <div
                    key={ch.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-display font-bold text-base">{ch.title}</p>
                      <p className="text-xs font-mono text-[#141414]/65">
                        {ch.discipline} · {ch.duration} · MOTIVA Original Practice
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('/playground')}
                      className="min-h-[40px] self-start sm:self-auto text-xs font-semibold underline underline-offset-4 hover:text-[#6548F5]"
                    >
                      Open Brief
                    </button>
                  </div>
                ))}
              </div>
            </EditorialReveal>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => onNavigate('/playground')}
                className="min-h-[48px] inline-flex items-center gap-2 bg-[#141414] px-6 py-3 text-sm font-bold text-[#F2EBDD] hover:bg-[#6548F5] transition-colors"
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
                Enter Creative Playground
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION E: YOUR NEXT MOVE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-b border-[#141414]/15">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <EditorialReveal>
              <p className="font-mono text-xs uppercase tracking-widest text-[#547B70]">
                05. Your Next Move
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance">
                Turn Creative DNA into Concrete Action
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#141414]/80">
                Optional, private, and built around your real strengths. Map your skills and goals
                once to unlock tailored guidance across four tools:
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-[#141414]/20 p-4">
                  <p className="font-display font-bold text-base">AI Opportunity Matchmaker</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#141414]/75">
                    Separates topical interest from verified eligibility conditions—with zero
                    invented match scores.
                  </p>
                </div>
                <div className="border border-[#141414]/20 p-4">
                  <p className="font-display font-bold text-base">Creative Coach</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#141414]/75">
                    Draft artist bios, personal statements, and project pitches strictly from your
                    own real experiences.
                  </p>
                </div>
                <div className="border border-[#141414]/20 p-4">
                  <p className="font-display font-bold text-base">Growth Map</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#141414]/75">
                    Practical sequential suggestions connecting portfolio building, challenges, and
                    real open calls.
                  </p>
                </div>
                <div className="border border-[#141414]/20 p-4">
                  <p className="font-display font-bold text-base">Opportunity Decoder</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#141414]/75">
                    Translates dense call announcements into plain-language readiness checklists.
                  </p>
                </div>
              </div>
            </EditorialReveal>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/dna')}
                className="min-h-[48px] inline-flex items-center gap-2 bg-[#D0FF24] border border-[#141414] px-6 py-3 text-sm font-bold text-[#141414] hover:bg-[#141414] hover:text-[#D0FF24] transition-colors"
              >
                Create Creative DNA
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/submit')}
                className="min-h-[48px] inline-flex items-center gap-2 border border-[#141414]/35 px-5 py-3 text-sm font-semibold hover:border-[#141414] transition-colors"
              >
                Submit an Opportunity
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="h-full min-h-[240px] border border-[#141414]/20 overflow-hidden bg-[#141414]/5">
              <img
                src="/src/assets/images/creative_dna_portrait_1795783867492.jpg"
                alt="Handwoven West African geometric textile intersected by ultraviolet and warm gold light"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION F: LATEST OPPORTUNITIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <EditorialReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#C7A56B]">
                06. Latest Opportunities
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Recently Checked & Published
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/discover?sort=recently_checked')}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold hover:text-[#6548F5] transition-colors self-start sm:self-auto"
            >
              View full discovery feed
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </EditorialReveal>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
          {latest.map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} onNavigate={onNavigate} compact />
          ))}
        </div>
      </section>
    </div>
  );
}
