import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Send } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ExpandableSection, PanelReveal } from '../components/MotionPrimitives';
import { ReliabilityStamp } from '../components/ReliabilityBadge';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Opportunity } from '../types/motiva';

export function SubmitOpportunityPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { session } = useAuth();
  const shouldReduce = useReducedMotion();
  const [title, setTitle] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [category, setCategory] = useState('Creative Open Calls');
  const [description, setDescription] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [applicationUrl, setApplicationUrl] = useState('');
  const [deadline, setDeadline] = useState('');
  const [contactInfo, setContactInfo] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    opportunity: Opportunity;
    disposition: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const res = await apiFetch<{ opportunity: Opportunity; disposition: string }>(
        '/api/submissions',
        {
          method: 'POST',
          body: JSON.stringify({
            title,
            organisation,
            category,
            description,
            sourceUrl,
            applicationUrl,
            deadline,
            contactInfo,
          }),
        },
        session?.token
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit opportunity.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="border-b border-[#141414]/15 pb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-[#547B70]">
          Community & Organisation Submissions
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold">
          Submit an Opportunity
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#141414]/80">
          Community submissions are never treated as automatically verified. Every submission runs
          through MOTIVA’s Gemini Google Search investigation and evidence classification pipeline:
          Verified and Verifiable listings publish automatically, while Unverified candidates stay
          internal for review.
        </p>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {result ? (
          <PanelReveal
            key="submit-result"
            className="mt-6 border border-[#141414] bg-white p-6 space-y-4"
          >
            <ReliabilityStamp
              status={result.opportunity.verificationStatus}
              expiryStatus={result.opportunity.expiryStatus}
            />
            <h2 className="font-display text-2xl font-bold">{result.opportunity.title}</h2>
            <p className="text-sm text-[#141414]/80">
              {result.opportunity.verificationExplanation}
            </p>

            <div className="border border-[#141414]/15 bg-[#F2EBDD]/60 p-4 text-xs sm:text-sm">
              {result.disposition === 'published' ? (
                <p className="flex items-center gap-2 font-semibold text-[#547B70]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Automatically published to MOTIVA public discovery ({result.opportunity.verificationStatus}).
                </p>
              ) : (
                <p className="flex items-center gap-2 font-semibold text-[#FF6848]">
                  <HelpCircle className="w-4 h-4 shrink-0" />
                  Held in internal Editorial Desk queue because supporting external evidence was insufficient ({result.opportunity.verificationStatus}).
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              {result.disposition === 'published' && (
                <motion.button
                  type="button"
                  whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                  onClick={() => onNavigate(`/opportunities/${result.opportunity.id}`)}
                  className="min-h-[44px] inline-flex items-center gap-2 bg-[#141414] px-5 text-xs font-bold text-[#D0FF24] hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors"
                >
                  View Published Listing
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              )}
              <motion.button
                type="button"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                onClick={() => {
                  setResult(null);
                  setTitle('');
                  setOrganisation('');
                  setDescription('');
                  setSourceUrl('');
                  setApplicationUrl('');
                  setDeadline('');
                }}
                className="min-h-[44px] border border-[#141414]/30 px-5 text-xs font-semibold hover:border-[#141414] transition-colors"
              >
                Submit Another
              </motion.button>
            </div>
          </PanelReveal>
        ) : (
          <motion.form
            key="submit-form"
            initial={shouldReduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            onSubmit={handleSubmit}
            className="mt-6 border border-[#141414]/20 bg-white p-5 sm:p-7 space-y-4"
          >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-mono uppercase text-[#141414]/70">
                Opportunity Title *
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Accra Young Filmmakers Lab"
                className="mt-1 w-full min-h-[46px] border border-[#141414]/25 px-3 text-sm"
              />
            </label>

            <label className="block">
              <span className="text-xs font-mono uppercase text-[#141414]/70">
                Organisation *
              </span>
              <input
                type="text"
                required
                value={organisation}
                onChange={(e) => setOrganisation(e.target.value)}
                placeholder="Host organisation or institution"
                className="mt-1 w-full min-h-[46px] border border-[#141414]/25 px-3 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-mono uppercase text-[#141414]/70">
                Opportunity Type
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full min-h-[46px] border border-[#141414]/25 px-3 text-sm bg-white"
              >
                <option>Creative Open Calls</option>
                <option>Grants</option>
                <option>Fellowships</option>
                <option>Residencies</option>
                <option>Competitions</option>
                <option>Internships</option>
                <option>Scholarships</option>
                <option>Training Programmes</option>
                <option>Workshops</option>
                <option>Accelerators</option>
                <option>Entrepreneurship Support</option>
                <option>Mentorship</option>
                <option>Awards</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-mono uppercase text-[#141414]/70">
                Deadline (YYYY-MM-DD or Rolling)
              </span>
              <input
                type="text"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                placeholder="2027-01-15"
                className="mt-1 w-full min-h-[46px] border border-[#141414]/25 px-3 text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-mono uppercase text-[#141414]/70">Description *</span>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Who is eligible, what does the programme offer, and how do applicants participate?"
              className="mt-1 w-full border border-[#141414]/25 p-3 text-sm"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-mono uppercase text-[#141414]/70">
                Official Source URL
              </span>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full min-h-[46px] border border-[#141414]/25 px-3 text-sm"
              />
            </label>

            <label className="block">
              <span className="text-xs font-mono uppercase text-[#141414]/70">
                Official Application URL
              </span>
              <input
                type="url"
                value={applicationUrl}
                onChange={(e) => setApplicationUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full min-h-[46px] border border-[#141414]/25 px-3 text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-mono uppercase text-[#141414]/70">
              Submitter Contact (Optional, kept private)
            </span>
            <input
              type="text"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="Email or organisation handle for follow-up"
              className="mt-1 w-full min-h-[46px] border border-[#141414]/25 px-3 text-sm"
            />
          </label>

          <ExpandableSection isOpen={Boolean(error)}>
            {error && <p className="text-xs text-[#FF6848]">{error}</p>}
          </ExpandableSection>

          <motion.button
            type="submit"
            whileTap={shouldReduce ? undefined : { scale: 0.97 }}
            disabled={submitting}
            className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#141414] px-6 text-sm font-bold text-[#D0FF24] hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors disabled:opacity-60"
          >
            <Send className="w-4 h-4 shrink-0" />
            {submitting ? 'Investigating with Gemini Search...' : 'Submit for Investigation'}
          </motion.button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
