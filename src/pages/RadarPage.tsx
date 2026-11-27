import React, { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2, HelpCircle, Radar, Search, AlertTriangle } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ExpandableSection,
  MountStaggerGrid,
  PanelReveal,
  StaggerGrid,
  StaggerItem,
} from '../components/MotionPrimitives';
import { ReliabilityStamp } from '../components/ReliabilityBadge';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { RadarDiscoveryResponse } from '../types/motiva';

interface RadarStrategy {
  id: string;
  label: string;
  query: string;
  focus: string;
}

export function RadarPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { session } = useAuth();
  const shouldReduce = useReducedMotion();
  const [strategies, setStrategies] = useState<RadarStrategy[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [customQuery, setCustomQuery] = useState('');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RadarDiscoveryResponse | null>(null);

  useEffect(() => {
    apiFetch<{ strategies: RadarStrategy[] }>('/api/radar/strategies')
      .then((res) => {
        setStrategies(res.strategies);
        if (res.strategies[0]) setSelectedId(res.strategies[0].id);
      })
      .catch(() => {});
  }, []);

  const runDiscovery = async (strategyId?: string, queryText?: string) => {
    setRunning(true);
    setError(null);
    try {
      const res = await apiFetch<RadarDiscoveryResponse>(
        '/api/radar/discover',
        {
          method: 'POST',
          body: JSON.stringify({
            strategyId: strategyId || undefined,
            query: queryText?.trim() || undefined,
          }),
        },
        session?.token
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gemini Radar discovery failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customQuery.trim()) return;
    void runDiscovery(undefined, customQuery);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="border-b border-[#141414]/15 pb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-[#6548F5]">
          Gemini Opportunity Radar
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
          Live Web Discovery & Evidence Investigation
        </h1>
        <p className="mt-3 max-w-3xl text-sm sm:text-base leading-relaxed text-[#141414]/80">
          Powered by Gemini with live Google Search grounding. Every candidate is investigated
          individually for source provenance, eligibility, and official destination—never invented.
          Verified and Verifiable discoveries publish automatically; Unverified candidates are held
          out of public discovery for editorial inspection.
        </p>
      </div>

      {/* Custom Targeted Search */}
      <form onSubmit={handleCustomSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#141414]/50 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={customQuery}
            onChange={(e) => setCustomQuery(e.target.value)}
            placeholder="Run a targeted search (e.g. 'animation fellowships open to Ghanaian creatives 2026')..."
            className="w-full min-h-[48px] border border-[#141414]/30 bg-white pl-10 pr-4 text-sm"
          />
        </div>
        <motion.button
          type="submit"
          whileTap={shouldReduce ? undefined : { scale: 0.97 }}
          disabled={running || !customQuery.trim()}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#141414] px-6 text-sm font-bold text-[#D0FF24] hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          <Radar className={`w-4 h-4 ${running ? 'animate-spin' : ''}`} />
          {running ? 'Investigating Live Web...' : 'Run Targeted Scan'}
        </motion.button>
      </form>

      {/* Preset Targeted Strategies */}
      <div className="mt-8">
        <h2 className="font-display text-lg font-bold">
          Targeted Discovery Strategies (Ghana, Africa & International)
        </h2>
        <StaggerGrid className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {strategies.map((s) => {
            const active = selectedId === s.id;
            return (
              <StaggerItem key={s.id}>
                <div
                  className={`h-full border p-4 flex flex-col justify-between transition-colors ${
                    active
                      ? 'border-[#141414] bg-white'
                      : 'border-[#141414]/20 bg-[#F2EBDD]/60 hover:border-[#141414]'
                  }`}
                >
                  <div>
                    <p className="font-mono text-[11px] uppercase text-[#547B70]">{s.focus}</p>
                    <p className="mt-1 font-display font-bold text-base">{s.label}</p>
                    <p className="mt-1.5 text-xs text-[#141414]/65 line-clamp-2">{s.query}</p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                    disabled={running}
                    onClick={() => {
                      setSelectedId(s.id);
                      void runDiscovery(s.id);
                    }}
                    className="mt-4 min-h-[42px] w-full bg-[#141414] text-[#F2EBDD] text-xs font-semibold hover:bg-[#D0FF24] hover:text-[#141414] transition-colors disabled:opacity-50"
                  >
                    {running && active ? 'Scanning Google Search...' : 'Scan This Strategy'}
                  </motion.button>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>

      <ExpandableSection isOpen={Boolean(error)}>
        {error && (
          <div className="mt-6 border border-[#FF6848] bg-[#FF6848]/12 p-4 text-sm text-[#141414]">
            {error}
          </div>
        )}
      </ExpandableSection>

      {/* Discovery Output */}
      <AnimatePresence mode="wait">
        {result && (
          <PanelReveal
            key={`radar-res-${result.discoveredCount}-${result.publishedCount}`}
            className="mt-10 border-t border-[#141414]/20 pt-8 space-y-6"
          >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="border border-[#141414]/20 bg-white p-4">
              <p className="font-mono text-[11px] uppercase text-[#141414]/60">Candidates Found</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {result.discoveredCount}
              </p>
            </div>
            <div className="border border-[#547B70] bg-[#547B70]/10 p-4">
              <p className="font-mono text-[11px] uppercase text-[#547B70]">Auto-Published</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {result.publishedCount}
              </p>
            </div>
            <div className="border border-[#141414]/30 bg-white p-4">
              <p className="font-mono text-[11px] uppercase text-[#141414]/60">Held (Unverified)</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {result.heldInternalCount}
              </p>
            </div>
            <div className="border border-[#6548F5]/40 bg-[#6548F5]/10 p-4">
              <p className="font-mono text-[11px] uppercase text-[#6548F5]">Duplicates Merged</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {result.mergedDuplicatesCount}
              </p>
            </div>
          </div>

          {result.groundingUrls.length > 0 && (
            <div className="border border-[#141414]/20 bg-white p-4 min-w-0">
              <p className="font-mono text-xs uppercase tracking-wider text-[#547B70]">
                Live Google Search Grounding Sources ({result.groundingUrls.length})
              </p>
              <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {result.groundingUrls.map((g, i) => (
                  <li key={i} className="min-w-0 overflow-hidden">
                    <a
                      href={g.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#6548F5] hover:underline max-w-full"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{g.title || g.uri}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold">Investigated Candidates</h3>
            {result.results.length === 0 ? (
              <p className="text-sm text-[#141414]/75">
                No structured opportunities could be confidently extracted from this query without
                inventing details. Try refining the query.
              </p>
            ) : (
              <MountStaggerGrid className="space-y-4">
                {result.results.map(({ opportunity, disposition }) => (
                  <StaggerItem key={opportunity.id}>
                    <div className="border border-[#141414]/20 bg-white p-4 sm:p-5 space-y-3 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <ReliabilityStamp
                          status={opportunity.verificationStatus}
                          isDemoData={opportunity.isDemoData}
                          expiryStatus={opportunity.expiryStatus}
                        />
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold">
                          {disposition === 'published' && (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-[#547B70]" />
                              Auto-Published to Public Feed
                            </>
                          )}
                          {disposition === 'internal_only' && (
                            <>
                              <HelpCircle className="w-4 h-4 text-[#FF6848]" />
                              Held Out of Public Feed (Editorial Review Only)
                            </>
                          )}
                          {disposition === 'merged_duplicate' && (
                            <>
                              <AlertTriangle className="w-4 h-4 text-[#6548F5]" />
                              Duplicate Detected · Sources Merged
                            </>
                          )}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-display text-lg font-bold">{opportunity.title}</h4>
                        <p className="text-sm font-semibold text-[#141414]/75">
                          {opportunity.organisation} · {opportunity.location} · Due {opportunity.deadline}
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-[#141414]/80">
                        <strong>Evidence Reasoning:</strong> {opportunity.verificationExplanation}
                      </p>

                      {opportunity.missingInfo.length > 0 && (
                        <p className="text-xs text-[#FF6848]">
                          <strong>Missing Info:</strong> {opportunity.missingInfo.join(', ')}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-3 pt-2">
                        {opportunity.publicationStatus === 'published' && (
                          <motion.button
                            type="button"
                            whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                            onClick={() => onNavigate(`/opportunities/${opportunity.id}`)}
                            className="min-h-[40px] bg-[#141414] px-4 text-xs font-semibold text-[#D0FF24] hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors"
                          >
                            Open Public Listing
                          </motion.button>
                        )}
                        {opportunity.applicationUrl && (
                          <motion.a
                            whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                            href={opportunity.applicationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] inline-flex items-center gap-1 border border-[#141414]/30 px-4 text-xs font-semibold hover:bg-[#D0FF24] transition-colors"
                          >
                            Official Source Link
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </motion.a>
                        )}
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </MountStaggerGrid>
            )}
          </div>
          </PanelReveal>
        )}
      </AnimatePresence>
    </div>
  );
}
