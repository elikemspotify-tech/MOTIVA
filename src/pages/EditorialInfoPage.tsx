import { motion, useReducedMotion } from 'motion/react';

export function EditorialInfoPage({
  page,
  onNavigate,
}: {
  page: 'about' | 'how-it-works' | 'contact' | 'privacy' | 'terms';
  onNavigate: (path: string) => void;
}) {
  const shouldReduce = useReducedMotion();
  const content: Record<
    typeof page,
    { kicker: string; title: string; paragraphs: string[] }
  > = {
    about: {
      kicker: 'About MOTIVA',
      title: 'Discover. Develop. Activate.',
      paragraphs: [
        'MOTIVA is a creative opportunity discovery and talent development ecosystem built for emerging designers, photographers, filmmakers, musicians, writers, developers, animators, fashion creators, and creative entrepreneurs.',
        'Anchored in Ghana while surfacing opportunities across Africa and globally, MOTIVA combines live Gemini web investigation with transparent reliability labels so young creatives never waste energy on unverified flyers or expired portals.',
      ],
    },
    'how-it-works': {
      kicker: 'Verification & Publishing Architecture',
      title: 'How MOTIVA Investigates Opportunities',
      paragraphs: [
        '1. Targeted Discovery: Gemini searches official organisations, universities, embassies, foundations, cultural institutions, and traceable newsletters using Google Search grounding.',
        '2. Evidence Classification: Each opportunity is assessed on source quality and provenance—never repetition count—and classified as Verified, Verifiable (published with a clear caution notice), or Unverified (held internally out of public discovery).',
        '3. Automatic Publishing & Expiry: Verified and Verifiable listings publish immediately without waiting for human gatekeepers, and automatically leave active discovery once their deadline date passes in local time (such as Africa/Accra).',
      ],
    },
    contact: {
      kicker: 'Contact & Partnerships',
      title: 'Reach the MOTIVA Editorial Team',
      paragraphs: [
        'Cultural institutions, foundations, universities, and creative collectives can submit calls directly through the Opportunity Submission pipeline for automated evidence investigation.',
        'If you spot an inaccurate deadline or suspicious external destination on any listing, use the Report button on that opportunity detail page for immediate editorial review.',
      ],
    },
    privacy: {
      kicker: 'Privacy First',
      title: 'Minimal Data, Zero Document Collection',
      paragraphs: [
        'You can browse MOTIVA’s entire public opportunity discovery feed without registering or signing in.',
        'When you create a Creative DNA profile, we collect only creative disciplines, skills, location context, and goals to power personalised guidance. MOTIVA never collects government IDs, private application essays, or financial documents, and never submits applications on your behalf.',
      ],
    },
    terms: {
      kicker: 'Terms & Honest Disclaimers',
      title: 'Transparency Over Guarantees',
      paragraphs: [
        'MOTIVA links you directly to official external announcement and application destinations. Always verify final submission rules on the hosting organisation’s official portal before applying.',
        'AI tools inside MOTIVA—including the Opportunity Decoder, Matchmaker, and Creative Coach—rely strictly on listing evidence and user-provided facts, and never guarantee acceptance or funding outcomes.',
      ],
    },
  };

  const info = content[page];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <p className="font-mono text-xs uppercase tracking-widest text-[#547B70]">{info.kicker}</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold">{info.title}</h1>
      <div className="mt-6 space-y-4 text-sm sm:text-base leading-relaxed text-[#141414]/85">
        {info.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <div className="mt-8 pt-6 border-t border-[#141414]/15 flex flex-wrap gap-3">
        <motion.button
          type="button"
          whileTap={shouldReduce ? undefined : { scale: 0.97 }}
          onClick={() => onNavigate('/discover')}
          className="min-h-[44px] bg-[#141414] text-[#D0FF24] px-5 text-xs font-bold hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors"
        >
          Explore Opportunities
        </motion.button>
        <motion.button
          type="button"
          whileTap={shouldReduce ? undefined : { scale: 0.97 }}
          onClick={() => onNavigate('/submit')}
          className="min-h-[44px] border border-[#141414]/30 px-5 text-xs font-semibold hover:border-[#141414] transition-colors"
        >
          Submit an Opportunity
        </motion.button>
      </div>
    </div>
  );
}
