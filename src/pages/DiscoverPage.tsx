import { useCallback, useEffect, useState } from 'react';
import { Radar, Search, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { StaggerGrid, StaggerItem } from '../components/MotionPrimitives';
import { OpportunityCard } from '../components/OpportunityCard';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Opportunity, RadarDiscoveryResponse } from '../types/motiva';

const CATEGORIES = [
  'All',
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

const DISCIPLINES = [
  'All',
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

export function DiscoverPage({
  initialQueryString,
  onNavigate,
}: {
  initialQueryString: string;
  onNavigate: (path: string) => void;
}) {
  const { session } = useAuth();
  const shouldReduce = useReducedMotion();
  const params = new URLSearchParams(initialQueryString);

  const [q, setQ] = useState(params.get('q') || '');
  const [discipline, setDiscipline] = useState(params.get('discipline') || 'All');
  const [category, setCategory] = useState(params.get('category') || 'All');
  const [region, setRegion] = useState(params.get('region') || 'All');
  const [country, setCountry] = useState('');
  const [remoteStatus, setRemoteStatus] = useState('All');
  const [experience, setExperience] = useState('All');
  const [education, setEducation] = useState('All');
  const [eligibility, setEligibility] = useState('');
  const [reliability, setReliability] = useState('All');
  const [deadlineWindow, setDeadlineWindow] = useState<
    'all' | 'closing_soon' | 'this_month' | 'rolling'
  >('all');
  const [sort, setSort] = useState(params.get('sort') || 'recently_published');
  const [showFilters, setShowFilters] = useState(false);

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [radarRunning, setRadarRunning] = useState(false);
  const [radarNotice, setRadarNotice] = useState<string | null>(null);

  const activeFilterCount = [
    discipline !== 'All',
    region !== 'All',
    country.trim() !== '',
    remoteStatus !== 'All',
    experience !== 'All',
    education !== 'All',
    eligibility.trim() !== '',
    reliability !== 'All',
    deadlineWindow !== 'all',
  ].filter(Boolean).length;

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setError(null);
    const sp = new URLSearchParams();
    if (q.trim()) sp.set('q', q.trim());
    if (discipline !== 'All') sp.set('discipline', discipline);
    if (category !== 'All') sp.set('category', category);
    if (region !== 'All') sp.set('region', region);
    if (country.trim()) sp.set('country', country.trim());
    if (remoteStatus !== 'All') sp.set('remoteStatus', remoteStatus);
    if (experience !== 'All') sp.set('experience', experience);
    if (education !== 'All') sp.set('education', education);
    if (eligibility.trim()) sp.set('eligibility', eligibility.trim());
    if (reliability !== 'All') sp.set('reliability', reliability);
    if (deadlineWindow !== 'all') sp.set('deadlineWindow', deadlineWindow);
    sp.set('sort', sort);

    try {
      const res = await apiFetch<{ opportunities: Opportunity[] }>(
        `/api/opportunities?${sp.toString()}`,
        {},
        session?.token
      );
      setOpportunities(res.opportunities);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load opportunities.');
    } finally {
      setLoading(false);
    }
  }, [
    q,
    discipline,
    category,
    region,
    country,
    remoteStatus,
    experience,
    education,
    eligibility,
    reliability,
    deadlineWindow,
    sort,
    session?.token,
  ]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchOpportunities();
    }, 150);
    return () => clearTimeout(t);
  }, [fetchOpportunities]);

  const handleQuickRadarScan = async () => {
    setRadarRunning(true);
    setRadarNotice(null);
    const query =
      q.trim() ||
      (discipline !== 'All'
        ? `${discipline} grants fellowships competitions open to Ghana and African applicants 2026 2027`
        : 'creative grants fellowships residencies open to Ghana and African applicants 2026 2027');

    try {
      const res = await apiFetch<RadarDiscoveryResponse>(
        '/api/radar/discover',
        {
          method: 'POST',
          body: JSON.stringify({ query }),
        },
        session?.token
      );
      setRadarNotice(
        `Gemini Radar scanned live web (${res.groundingUrls.length} sources): ${res.publishedCount} published automatically, ${res.heldInternalCount} held as unverified.`
      );
      await fetchOpportunities();
    } catch (err) {
      setRadarNotice(err instanceof Error ? err.message : 'Gemini Radar scan failed.');
    } finally {
      setRadarRunning(false);
    }
  };

  const resetFilters = () => {
    setQ('');
    setDiscipline('All');
    setCategory('All');
    setRegion('All');
    setCountry('');
    setRemoteStatus('All');
    setExperience('All');
    setEducation('All');
    setEligibility('');
    setReliability('All');
    setDeadlineWindow('all');
    setSort('recently_published');
  };

  const filterFields = (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
      <label className="block">
        <span className="font-mono uppercase text-[11px] text-[#141414]/65">Discipline</span>
        <select
          value={discipline}
          onChange={(e) => setDiscipline(e.target.value)}
          className="mt-1 w-full min-h-[44px] border border-[#141414]/25 bg-[#F2EBDD]/40 px-3 text-sm"
        >
          {DISCIPLINES.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="font-mono uppercase text-[11px] text-[#141414]/65">Region</span>
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="mt-1 w-full min-h-[44px] border border-[#141414]/25 bg-[#F2EBDD]/40 px-3 text-sm"
        >
          <option value="All">All Regions</option>
          <option value="Ghana">Ghana</option>
          <option value="Africa">Africa</option>
          <option value="International">International / Remote</option>
        </select>
      </label>

      <label className="block">
        <span className="font-mono uppercase text-[11px] text-[#141414]/65">Country</span>
        <input
          type="text"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          placeholder="e.g. Ghana, Kenya, Global"
          className="mt-1 w-full min-h-[44px] border border-[#141414]/25 bg-[#F2EBDD]/40 px-3 text-sm"
        />
      </label>

      <label className="block">
        <span className="font-mono uppercase text-[11px] text-[#141414]/65">Format</span>
        <select
          value={remoteStatus}
          onChange={(e) => setRemoteStatus(e.target.value)}
          className="mt-1 w-full min-h-[44px] border border-[#141414]/25 bg-[#F2EBDD]/40 px-3 text-sm"
        >
          <option value="All">Remote & In-Person</option>
          <option value="Remote">Remote</option>
          <option value="In-Person">In-Person</option>
          <option value="Hybrid">Hybrid</option>
        </select>
      </label>

      <label className="block">
        <span className="font-mono uppercase text-[11px] text-[#141414]/65">Experience</span>
        <select
          value={experience}
          onChange={(e) => setExperience(e.target.value)}
          className="mt-1 w-full min-h-[44px] border border-[#141414]/25 bg-[#F2EBDD]/40 px-3 text-sm"
        >
          <option value="All">All Experience Levels</option>
          <option value="Emerging / Entry">Emerging / Entry</option>
          <option value="Early Career">Early Career</option>
          <option value="Mid-Career">Mid-Career</option>
          <option value="All Levels">Open to All Levels</option>
        </select>
      </label>

      <label className="block">
        <span className="font-mono uppercase text-[11px] text-[#141414]/65">Education</span>
        <select
          value={education}
          onChange={(e) => setEducation(e.target.value)}
          className="mt-1 w-full min-h-[44px] border border-[#141414]/25 bg-[#F2EBDD]/40 px-3 text-sm"
        >
          <option value="All">Any Education</option>
          <option value="no_degree">No Formal Degree Required</option>
          <option value="bachelor">Undergraduate / Bachelor</option>
        </select>
      </label>

      <label className="block">
        <span className="font-mono uppercase text-[11px] text-[#141414]/65">Deadline</span>
        <select
          value={deadlineWindow}
          onChange={(e) =>
            setDeadlineWindow(
              e.target.value as 'all' | 'closing_soon' | 'this_month' | 'rolling'
            )
          }
          className="mt-1 w-full min-h-[44px] border border-[#141414]/25 bg-[#F2EBDD]/40 px-3 text-sm"
        >
          <option value="all">All Active Deadlines</option>
          <option value="closing_soon">Closing Within 7 Days</option>
          <option value="this_month">This Month</option>
          <option value="rolling">Rolling Deadlines</option>
        </select>
      </label>

      <label className="block">
        <span className="font-mono uppercase text-[11px] text-[#141414]/65">Reliability</span>
        <select
          value={reliability}
          onChange={(e) => setReliability(e.target.value)}
          className="mt-1 w-full min-h-[44px] border border-[#141414]/25 bg-[#F2EBDD]/40 px-3 text-sm"
        >
          <option value="All">Verified & Verifiable</option>
          <option value="VERIFIED">Verified Only</option>
          <option value="VERIFIABLE">Verifiable Only</option>
        </select>
      </label>

      <label className="block sm:col-span-2">
        <span className="font-mono uppercase text-[11px] text-[#141414]/65">
          Eligibility Keyword
        </span>
        <input
          type="text"
          value={eligibility}
          onChange={(e) => setEligibility(e.target.value)}
          placeholder="e.g. portfolio, women, 18-35"
          className="mt-1 w-full min-h-[44px] border border-[#141414]/25 bg-[#F2EBDD]/40 px-3 text-sm"
        />
      </label>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Compact Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-5 border-b border-[#141414]/15">
        <div>
          <p className="font-mono text-[11px] sm:text-xs uppercase tracking-widest text-[#547B70]">
            Public Discovery
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Discover Opportunities
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleQuickRadarScan}
            disabled={radarRunning}
            className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-[#6548F5] px-4 py-2 text-xs font-bold text-[#F2EBDD] hover:bg-[#141414] transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            <Radar className={`w-4 h-4 ${radarRunning ? 'animate-spin' : ''}`} aria-hidden="true" />
            {radarRunning ? 'Scanning Web...' : 'Run Gemini Radar'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/submit')}
            className="min-h-[44px] inline-flex items-center border border-[#141414]/30 px-4 py-2 text-xs font-semibold hover:border-[#141414] transition-colors whitespace-nowrap"
          >
            Submit Call
          </button>
        </div>
      </div>

      {radarNotice && (
        <div className="mt-4 border border-[#6548F5] bg-[#6548F5]/10 px-4 py-3 text-xs sm:text-sm text-[#141414] flex items-start justify-between gap-3">
          <span>{radarNotice}</span>
          <button
            type="button"
            onClick={() => setRadarNotice(null)}
            aria-label="Dismiss radar notice"
            className="shrink-0 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Controls */}
      <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#141414]/50 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search opportunities, organisations, cities..."
            aria-label="Search opportunities"
            className="w-full min-h-[48px] border border-[#141414]/25 bg-white pl-10 pr-4 text-sm text-[#141414] placeholder:text-[#141414]/45"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort opportunities"
            className="flex-1 sm:flex-initial min-h-[48px] border border-[#141414]/25 bg-white px-3 text-xs sm:text-sm font-medium text-[#141414]"
          >
            <option value="recently_published">Newest</option>
            <option value="closing_soon">Closing Soon</option>
            <option value="recently_checked">Recently Checked</option>
            <option value="recently_discovered">Recently Discovered</option>
          </select>

          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-expanded={showFilters}
            className={`min-h-[48px] inline-flex items-center gap-2 border px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              showFilters || activeFilterCount > 0
                ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                : 'bg-white text-[#141414] border-[#141414]/25 hover:border-[#141414]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>
        </div>
      </div>

      {/* Horizontal Category Filter Rail */}
      <div
        role="tablist"
        aria-label="Filter by opportunity category"
        className="mt-3.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {CATEGORIES.map((c) => {
          const active = category === c;
          return (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(c)}
              className={`relative min-h-[40px] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                  : 'bg-[#F2EBDD] text-[#141414]/80 border-[#141414]/20 hover:border-[#141414]'
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      {/* Active Discipline Chip Indicator if selected */}
      {discipline !== 'All' && (
        <div className="mt-2.5 flex items-center gap-2 text-xs">
          <span className="font-mono text-[#141414]/70">Discipline:</span>
          <button
            type="button"
            onClick={() => setDiscipline('All')}
            className="min-h-[34px] inline-flex items-center gap-1.5 bg-[#6548F5] text-[#F2EBDD] px-3 font-semibold"
          >
            <span>{discipline}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Desktop Inline Filter Panel */}
      {showFilters && (
        <div className="hidden md:block mt-4 border border-[#141414]/20 bg-white p-5">
          {filterFields}
          <div className="mt-4 pt-3 border-t border-[#141414]/15 flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[40px] text-xs font-semibold underline underline-offset-4 hover:text-[#FF6848]"
            >
              Reset All Filters
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Sheet Filter Drawer */}
      <AnimatePresence>
        {showFilters && (
          <div className="md:hidden fixed inset-0 z-50 flex items-end bg-[#141414]/70 backdrop-blur-xs">
            <motion.div
              initial={shouldReduce ? false : { y: '100%' }}
              animate={{ y: 0 }}
              exit={shouldReduce ? undefined : { y: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-h-[85vh] flex flex-col bg-[#F2EBDD] border-t border-[#141414] rounded-t-2xl shadow-2xl"
            >
              <div className="px-5 pt-3 pb-3 border-b border-[#141414]/15">
                <div className="w-10 h-1 bg-[#141414]/25 rounded-full mx-auto mb-3" />
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold">Filter Opportunities</h2>
                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    aria-label="Close filters"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5">{filterFields}</div>

              <div className="p-4 pb-safe border-t border-[#141414]/15 bg-white flex items-center gap-3">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[48px] px-4 border border-[#141414]/30 text-xs font-semibold"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="flex-1 min-h-[48px] bg-[#141414] text-[#D0FF24] text-sm font-bold"
                >
                  Show {opportunities.length} Results
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Results Count */}
      <div className="mt-5 flex items-center justify-between text-xs font-mono text-[#141414]/70">
        <span className="tabular-nums">
          {loading ? 'Loading listings...' : `${opportunities.length} active opportunities`}
        </span>
      </div>

      {/* Results Grid */}
      {error ? (
        <div className="mt-5 border border-[#FF6848] bg-[#FF6848]/10 p-5 text-sm">{error}</div>
      ) : loading ? (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 border border-[#141414]/15 bg-[#141414]/5 animate-pulse" />
          ))}
        </div>
      ) : opportunities.length === 0 ? (
        <div className="mt-6 border border-[#141414]/20 bg-white p-6 sm:p-8 text-center">
          <p className="font-display text-xl font-bold">No matching active opportunities</p>
          <p className="mt-2 text-sm text-[#141414]/75 max-w-md mx-auto">
            Try clearing filters, or scan the live web with Gemini Radar for this discipline.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] border border-[#141414] px-5 py-2 text-xs font-semibold"
            >
              Reset All Filters
            </button>
            <button
              type="button"
              onClick={handleQuickRadarScan}
              disabled={radarRunning}
              className="min-h-[44px] bg-[#6548F5] px-5 py-2 text-xs font-bold text-[#F2EBDD]"
            >
              {radarRunning ? 'Scanning...' : 'Search Web with Gemini Radar'}
            </button>
          </div>
        </div>
      ) : (
        <StaggerGrid className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {opportunities.map((opp) => (
            <StaggerItem key={opp.id}>
              <OpportunityCard opportunity={opp} onNavigate={onNavigate} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}
    </div>
  );
}
