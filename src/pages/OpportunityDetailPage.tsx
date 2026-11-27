import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  CheckSquare,
  Flag,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { OpportunityCard } from '../components/OpportunityCard';
import { ReliabilityStamp } from '../components/ReliabilityBadge';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Opportunity } from '../types/motiva';

interface DecodedOutput {
  plainSummary: string;
  whoThisIsFor: string[];
  whatYouNeedToPrepare: string[];
  missingOrUncertain: string[];
  honestCaveat: string;
}

export function OpportunityDetailPage({
  opportunityId,
  onNavigate,
}: {
  opportunityId: string;
  onNavigate: (path: string) => void;
}) {
  const { session, isBookmarked, toggleBookmark } = useAuth();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [related, setRelated] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [decoded, setDecoded] = useState<DecodedOutput | null>(null);
  const [decoding, setDecoding] = useState(false);
  const [decodeError, setDecodeError] = useState<string | null>(null);

  const [rechecking, setRechecking] = useState(false);
  const [recheckMsg, setRecheckMsg] = useState<string | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Broken or suspicious link');
  const [reportDesc, setReportDesc] = useState('');
  const [reportSent, setReportSent] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setDecoded(null);
    setRecheckMsg(null);
    apiFetch<{ opportunity: Opportunity; related: Opportunity[] }>(
      `/api/opportunities/${encodeURIComponent(opportunityId)}`,
      {},
      session?.token
    )
      .then((res) => {
        if (active) {
          setOpportunity(res.opportunity);
          setRelated(res.related);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Opportunity not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [opportunityId, session?.token]);

  const handleDecode = async () => {
    if (!opportunity) return;
    setDecoding(true);
    setDecodeError(null);
    try {
      const res = await apiFetch<{ decoded: DecodedOutput }>(
        `/api/opportunities/${encodeURIComponent(opportunity.id)}/decode`,
        { method: 'POST' },
        session?.token
      );
      setDecoded(res.decoded);
    } catch (err) {
      setDecodeError(err instanceof Error ? err.message : 'Unable to decode listing.');
    } finally {
      setDecoding(false);
    }
  };

  const handleRecheck = async () => {
    if (!opportunity) return;
    setRechecking(true);
    setRecheckMsg(null);
    try {
      const res = await apiFetch<{
        recheck: { statusNote: string };
        opportunity: Opportunity;
      }>(
        `/api/opportunities/${encodeURIComponent(opportunity.id)}/recheck`,
        { method: 'POST' },
        session?.token
      );
      setOpportunity(res.opportunity);
      setRecheckMsg(res.recheck.statusNote);
    } catch (err) {
      setRecheckMsg(err instanceof Error ? err.message : 'Recheck failed.');
    } finally {
      setRechecking(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opportunity || !reportDesc.trim()) return;
    try {
      await apiFetch(
        `/api/opportunities/${encodeURIComponent(opportunity.id)}/report`,
        {
          method: 'POST',
          body: JSON.stringify({ reason: reportReason, description: reportDesc }),
        },
        session?.token
      );
      setReportSent(true);
      setReportDesc('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-4">
        <div className="h-8 w-40 bg-[#141414]/10 animate-pulse" />
        <div className="h-64 bg-[#141414]/5 animate-pulse" />
      </div>
    );
  }

  if (error || !opportunity) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <button
          type="button"
          onClick={() => onNavigate('/discover')}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold hover:text-[#6548F5]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Discover
        </button>
        <div className="mt-6 border border-[#141414]/20 bg-white p-6">
          <h1 className="font-display text-2xl font-bold">Opportunity Unavailable</h1>
          <p className="mt-2 text-sm text-[#141414]/75">
            {error || 'This listing may be held internally as unverified or removed.'}
          </p>
        </div>
      </div>
    );
  }

  const bookmarked = isBookmarked(opportunity.id);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <button
        type="button"
        onClick={() => onNavigate('/discover')}
        className="min-h-[44px] inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#141414]/75 hover:text-[#141414]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Discovery Feed
      </button>

      {/* Mandatory Verifiable User-Facing Warning */}
      {opportunity.verificationStatus === 'VERIFIABLE' && (
        <div
          role="alert"
          className="mt-4 border-2 border-[#FF6848] bg-[#FF6848]/14 p-4 sm:p-5 text-[#141414]"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#FF6848] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-display font-bold text-sm sm:text-base">
                Verification in progress
              </p>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed">
                Verification in progress. We found evidence of this opportunity, but some details
                have not yet been independently confirmed. Check the original source before taking
                action.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Demo Data Transparency Notice */}
      {opportunity.isDemoData && (
        <div className="mt-4 border border-[#6548F5] bg-[#6548F5]/10 px-4 py-3 text-xs sm:text-sm text-[#141414]">
          <strong>DEMO DATA:</strong> This seeded record demonstrates MOTIVA’s structure and
          reliability workflows. No external application link is fabricated here—run the{' '}
          <button
            type="button"
            onClick={() => onNavigate('/radar')}
            className="font-semibold underline underline-offset-4 text-[#6548F5]"
          >
            Gemini Opportunity Radar
          </button>{' '}
          to discover live web-grounded opportunities with genuine official URLs.
        </div>
      )}

      {/* Header & Primary Metadata */}
      <header className="mt-6 pb-6 border-b border-[#141414]/15">
        <ReliabilityStamp
          status={opportunity.verificationStatus}
          isDemoData={opportunity.isDemoData}
          expiryStatus={opportunity.expiryStatus}
        />

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#141414]/70">
          <span>{opportunity.category}</span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.discipline}</span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.remoteStatus}</span>
        </div>

        <h1 className="mt-2 font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight text-balance">
          {opportunity.title}
        </h1>
        <p className="mt-2 text-base sm:text-lg font-semibold text-[#141414]/85">
          {opportunity.organisation}
        </p>

        {/* Key Facts Grid */}
        <dl className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-[#141414]/15 pt-5 text-xs sm:text-sm">
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#141414]/55">Location</dt>
            <dd className="mt-1 font-semibold">
              {opportunity.location !== 'Not specified' ? opportunity.location : opportunity.country}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#141414]/55">Deadline</dt>
            <dd className="mt-1 font-mono font-semibold tabular-nums">
              {opportunity.deadline} ({opportunity.timezone})
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#141414]/55">Discovered</dt>
            <dd className="mt-1 font-mono tabular-nums">
              {new Date(opportunity.discoveredAt).toLocaleDateString('en-GB')}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#141414]/55">Last Checked</dt>
            <dd className="mt-1 font-mono tabular-nums">
              {new Date(opportunity.lastCheckedAt).toLocaleDateString('en-GB')}
            </dd>
          </div>
        </dl>

        {/* Action Row */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {opportunity.applicationUrl ? (
            <a
              href={opportunity.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] inline-flex items-center gap-2 bg-[#D0FF24] border border-[#141414] px-6 py-3 text-sm font-bold text-[#141414] hover:bg-[#141414] hover:text-[#D0FF24] transition-colors"
            >
              Apply on Official Destination
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
          ) : (
            <span className="min-h-[48px] inline-flex items-center border border-[#141414]/25 bg-[#141414]/5 px-5 py-3 text-xs font-mono text-[#141414]/70">
              {opportunity.isDemoData
                ? 'Demo sample — no external application URL'
                : 'Direct application link not specified — inspect source below'}
            </span>
          )}

          <button
            type="button"
            onClick={() => void toggleBookmark(opportunity.id)}
            className={`min-h-[48px] inline-flex items-center gap-2 border px-5 py-3 text-sm font-semibold transition-colors ${
              bookmarked
                ? 'bg-[#6548F5] text-[#F2EBDD] border-[#6548F5]'
                : 'border-[#141414] text-[#141414] hover:bg-[#141414] hover:text-[#F2EBDD]'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={bookmarked ? 'currentColor' : 'none'} />
            {bookmarked ? 'Saved' : 'Save Opportunity'}
          </button>

          <button
            type="button"
            onClick={handleRecheck}
            disabled={rechecking}
            className="min-h-[48px] inline-flex items-center gap-2 border border-[#141414]/30 px-4 py-3 text-xs font-semibold hover:border-[#141414] disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${rechecking ? 'animate-spin' : ''}`} />
            {rechecking ? 'Rechecking...' : 'Recheck Listing'}
          </button>
        </div>

        {recheckMsg && (
          <p className="mt-3 text-xs bg-white border border-[#141414]/20 p-3">
            <strong>Recheck Update:</strong> {recheckMsg}
          </p>
        )}
      </header>

      {/* Main Content Hierarchy */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          <section>
            <h2 className="font-display text-xl font-bold">Overview</h2>
            <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#141414]/85">
              {opportunity.description}
            </p>
          </section>

          {/* AI Opportunity Decoder */}
          <section className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#D0FF24]">
                  Gemini Plain-Language Breakdown
                </p>
                <h2 className="mt-1 font-display text-xl font-bold">AI Opportunity Decoder</h2>
              </div>
              <button
                type="button"
                onClick={handleDecode}
                disabled={decoding}
                className="min-h-[44px] inline-flex items-center gap-2 bg-[#D0FF24] px-4 py-2 text-xs font-bold text-[#141414] hover:bg-[#F2EBDD] transition-colors disabled:opacity-60 whitespace-nowrap self-start sm:self-auto"
              >
                <Sparkles className="w-4 h-4" />
                {decoding ? 'Decoding...' : decoded ? 'Re-run Decoder' : 'Decode This Listing'}
              </button>
            </div>

            {decodeError && (
              <p className="mt-3 text-xs text-[#FF6848]">{decodeError}</p>
            )}

            {!decoded && !decoding && (
              <p className="mt-3 text-xs sm:text-sm text-[#F2EBDD]/75">
                Translates this listing into clear eligibility takeaways and preparation actions
                using only verified listing facts—never guessing requirements or promising
                acceptance.
              </p>
            )}

            {decoded && (
              <div className="mt-5 space-y-4 pt-4 border-t border-[#F2EBDD]/15 text-sm">
                <p className="leading-relaxed text-[#F2EBDD]/90">{decoded.plainSummary}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="font-mono text-xs uppercase text-[#D0FF24] mb-1.5">
                      Who This Is For
                    </p>
                    <ul className="space-y-1 text-xs text-[#F2EBDD]/80 list-disc pl-4">
                      {decoded.whoThisIsFor.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-mono text-xs uppercase text-[#D0FF24] mb-1.5">
                      What to Prepare
                    </p>
                    <ul className="space-y-1 text-xs text-[#F2EBDD]/80 list-disc pl-4">
                      {decoded.whatYouNeedToPrepare.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {decoded.missingOrUncertain.length > 0 && (
                  <div>
                    <p className="font-mono text-xs uppercase text-[#FF6848] mb-1">
                      Missing or Uncertain Details
                    </p>
                    <ul className="space-y-1 text-xs text-[#F2EBDD]/80 list-disc pl-4">
                      {decoded.missingOrUncertain.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="text-xs italic text-[#C7A56B] border-t border-[#F2EBDD]/15 pt-3">
                  {decoded.honestCaveat}
                </p>
              </div>
            )}
          </section>

          {/* Eligibility & Requirements */}
          <section className="space-y-4 border-t border-[#141414]/15 pt-6">
            <h2 className="font-display text-xl font-bold">Eligibility & Details</h2>
            <dl className="divide-y divide-[#141414]/15 border-t border-b border-[#141414]/15 text-sm">
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-semibold text-[#141414]/70">Eligible Applicants</dt>
                <dd className="sm:col-span-2">{opportunity.eligibility}</dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-semibold text-[#141414]/70">Eligible Countries</dt>
                <dd className="sm:col-span-2">{opportunity.eligibleCountries.join(', ')}</dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-semibold text-[#141414]/70">Experience & Qualifications</dt>
                <dd className="sm:col-span-2">
                  {opportunity.experience} · {opportunity.qualifications}
                </dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-semibold text-[#141414]/70">Age & Education</dt>
                <dd className="sm:col-span-2">
                  Age: {opportunity.ageRequirement} · Education: {opportunity.educationRequirement}
                </dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-semibold text-[#141414]/70">Benefits / Funding</dt>
                <dd className="sm:col-span-2">{opportunity.benefits}</dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-semibold text-[#141414]/70">Application Instructions</dt>
                <dd className="sm:col-span-2">{opportunity.applicationInstructions}</dd>
              </div>
            </dl>
          </section>

          {/* Before You Apply */}
          <section className="border border-[#141414]/20 bg-white p-5">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-[#547B70]" aria-hidden="true" />
              Before You Apply
            </h2>
            <ul className="mt-3 space-y-2 text-xs sm:text-sm text-[#141414]/80 list-disc pl-5">
              <li>
                MOTIVA never collects your private application documents or submits applications on
                your behalf—always apply directly through the official destination.
              </li>
              <li>
                Verify the deadline in local timezone ({opportunity.timezone}):{' '}
                <strong className="font-mono">{opportunity.deadline}</strong>.
              </li>
              <li>
                Prepare materials in My Space using the Creative Coach if you need feedback on your
                bio or project statement.
              </li>
            </ul>
          </section>
        </div>

        {/* Evidence & Source Provenance Rail */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="border border-[#141414]/20 bg-white p-5">
            <p className="font-mono text-xs uppercase tracking-wider text-[#547B70]">
              Evidence & Provenance
            </p>
            <h3 className="mt-1 font-display text-lg font-bold">Reliability Assessment</h3>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#141414]/80">
              {opportunity.verificationExplanation}
            </p>

            {opportunity.missingInfo.length > 0 && (
              <div className="mt-4 pt-3 border-t border-[#141414]/15">
                <p className="font-mono text-[11px] uppercase text-[#FF6848] font-semibold">
                  Missing Information
                </p>
                <ul className="mt-1 text-xs space-y-1 text-[#141414]/75 list-disc pl-4">
                  {opportunity.missingInfo.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            {opportunity.conflictingInfo.length > 0 && (
              <div className="mt-4 pt-3 border-t border-[#141414]/15">
                <p className="font-mono text-[11px] uppercase text-[#FF6848] font-semibold">
                  Conflicting Information
                </p>
                <ul className="mt-1 text-xs space-y-1 text-[#141414]/75 list-disc pl-4">
                  {opportunity.conflictingInfo.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-[#141414]/15">
              <p className="font-mono text-[11px] uppercase text-[#141414]/60 font-semibold">
                Supporting Sources ({opportunity.supportingSources.length})
              </p>
              <div className="mt-2 space-y-2.5">
                {opportunity.supportingSources.map((src) => (
                  <div key={src.id} className="text-xs border border-[#141414]/15 p-2.5 bg-[#F2EBDD]/40">
                    <p className="font-semibold">{src.sourceName}</p>
                    <p className="text-[11px] font-mono text-[#141414]/60">{src.sourceType}</p>
                    <p className="mt-1 text-[#141414]/75">{src.evidenceSummary}</p>
                    {src.sourceUrl && (
                      <a
                        href={src.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 font-semibold text-[#6548F5] hover:underline"
                      >
                        Original Source
                        <ArrowUpRight className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Report Inaccurate or Suspicious Opportunity */}
          <div className="border border-[#141414]/20 bg-white p-5">
            <button
              type="button"
              onClick={() => setShowReport((v) => !v)}
              className="w-full min-h-[44px] flex items-center justify-between text-xs font-semibold text-[#141414]"
            >
              <span className="inline-flex items-center gap-2">
                <Flag className="w-4 h-4 text-[#FF6848]" aria-hidden="true" />
                Report Inaccurate or Suspicious Listing
              </span>
              <span>{showReport ? '−' : '+'}</span>
            </button>

            {showReport && (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-3 border-t border-[#141414]/15 pt-3">
                {reportSent ? (
                  <p className="text-xs text-[#547B70] font-semibold">
                    Report submitted to MOTIVA Editorial Desk for review. Thank you.
                  </p>
                ) : (
                  <>
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full min-h-[44px] border border-[#141414]/25 px-3 text-xs bg-[#F2EBDD]/40"
                    >
                      <option>Broken or suspicious link</option>
                      <option>Expired or closed early</option>
                      <option>Inaccurate eligibility or deadline</option>
                      <option>Duplicate listing</option>
                      <option>Potential scam or impersonation</option>
                    </select>
                    <textarea
                      value={reportDesc}
                      onChange={(e) => setReportDesc(e.target.value)}
                      rows={3}
                      required
                      placeholder="Describe what looks inaccurate or suspicious..."
                      className="w-full border border-[#141414]/25 p-2.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="w-full min-h-[44px] bg-[#141414] text-[#F2EBDD] text-xs font-semibold hover:bg-[#FF6848] hover:text-[#141414] transition-colors"
                    >
                      Submit Report
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        </aside>
      </div>

      {/* Related Opportunities */}
      {related.length > 0 && (
        <section className="mt-12 pt-8 border-t border-[#141414]/15">
          <h2 className="font-display text-2xl font-bold">Related Opportunities</h2>
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
            {related.map((r) => (
              <OpportunityCard key={r.id} opportunity={r} onNavigate={onNavigate} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
