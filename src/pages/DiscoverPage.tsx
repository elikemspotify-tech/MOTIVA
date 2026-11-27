import { useCallback, useEffect, useState } from 'react';
import { Radar, Search, SlidersHorizontal, X } from 'lucide-react';
import { StaggerGrid, StaggerItem } from '../components/MotionPrimitives';
import { OpportunityCard } from '../components/OpportunityCard';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Opportunity, RadarDiscoveryResponse } from '../types/motiva';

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

const CATEGORIES = [
  'All',
  'Internships',
  'Scholarships',
  'Grants',
  'Fellowships',
  'Competitions',
  'Creative Open Calls',
  'Residencies',
  'Training Programmes',
  'Workshops',
  'Accelerators',
  'Entrepreneurship Support',
  'Mentorship',
  'Awards',
];

export function DiscoverPage({
  initialQueryString,
  onNavigate,
}: {
  initialQueryString: string;
  onNavigate: (path: string) => void;
}) {
  const { session } = useAuth();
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
  const [deadlineWindow, setDeadlineWindow] = useState<'all' | 'closing_soon' | 'this_month' | 'rolling'>('all');
  const [sort, setSort] = useState(params.get('sort') || 'recently_published');
  const [showFilters, setShowFilters] = useState(false);

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [radarRunning, setRadarRunning] = useState(false);
  const [radarNotice, setRadarNotice] = useState<string | null>(null);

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
        `Gemini Radar scanned live Google Search (${res.groundingUrls.length} sources): ${res.publishedCount} published automatically, ${res.heldInternalCount} held as unverified, ${res.mergedDuplicatesCount} duplicates merged.`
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#141414]/15">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#547B70]">
            Public Discovery Feed
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Discover Opportunities
          </h1>
          <p className="mt-2 text-sm text-[#141414]/75 max-w-2xl">
            Verified and Verifiable listings automatically leave discovery after their local
            deadline expires. Unverified candidates stay out of public results.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleQuickRadarScan}
            disabled={radarRunning}
            className="min-h-[44px] inline-flex items-center gap-2 bg-[#6548F5] px-4 py-2.5 text-xs font-bold text-[#F2EBDD] hover:bg-[#141414] transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            <Radar className="w-4 h-4" aria-hidden="true" />
            {radarRunning ? 'Scanning Live Web...' : 'Run Live Gemini Radar'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/submit')}
            className="min-h-[44px] inline-flex items-center border border-[#141414]/30 px-4 py-2.5 text-xs font-semibold hover:border-[#141414] transition-colors whitespace-nowrap"
          >
            Submit Opportunity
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

      {/* Search + Sort + Filter Toggle */}
      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#141414]/50 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by keyword, organisation, city, or discipline..."
            aria-label="Search opportunities"
            className="w-full min-h-[46px] border border-[#141414]/25 bg-white pl-10 pr-4 text-sm text-[#141414] placeholder:text-[#141414]/45"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort opportunities"
            className="min-h-[46px] border border-[#141414]/25 bg-white px-3 text-xs sm:text-sm font-medium text-[#141414]"
          >
            <option value="recently_published">Sort: Recently Published</option>
            <option value="closing_soon">Sort: Closing Soon</option>
            <option value="recently_checked">Sort: Recently Checked</option>
            <option value="recently_discovered">Sort: Recently Discovered</option>
          </select>

          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-expanded={showFilters}
            className={`min-h-[46px] inline-flex items-center gap-2 border px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              showFilters
                ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                : 'bg-white text-[#141414] border-[#141414]/25 hover:border-[#141414]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            Filters
          </button>
        </div>
      </div>

      {/* Horizontal Discipline Filter Rail (Mobile-friendly) */}
      <div
        role="tablist"
        aria-label="Filter by discipline"
        className="mt-4 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        {DISCIPLINES.map((d) => {
          const active = discipline === d;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setDiscipline(d)}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                  : 'bg-[#F2EBDD] text-[#141414]/80 border-[#141414]/20 hover:border-[#141414]'
              }`}
            >
              {d}
            </button>
          );
        })}
      </div>

      {/* Expanded Multi-Dimensional Filter Grid */}
      {showFilters && (
        <div className="mt-4 border border-[#141414]/20 bg-white p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            <label className="block">
              <span className="font-mono uppercase text-[11px] text-[#141414]/65">
                Opportunity Type
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full min-h-[44px] border border-[#141414]/25 bg-[#F2EBDD]/40 px-3 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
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
              <span className="font-mono uppercase text-[11px] text-[#141414]/65">
                Country Filter
              </span>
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
              <span className="font-mono uppercase text-[11px] text-[#141414]/65">
                Experience Level
              </span>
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
              <span className="font-mono uppercase text-[11px] text-[#141414]/65">
                Education Requirement
              </span>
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
              <span className="font-mono uppercase text-[11px] text-[#141414]/65">
                Reliability Status
              </span>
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
          </div>

          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#141414]/15">
            <label className="flex items-center gap-2 text-xs">
              <span className="font-mono uppercase text-[11px] text-[#141414]/65">
                Eligibility Keyword:
              </span>
              <input
                type="text"
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value)}
                placeholder="e.g. portfolio, women, 18-35"
                className="min-h-[40px] border border-[#141414]/25 px-3 text-xs"
              />
            </label>

            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[40px] text-xs font-semibold underline underline-offset-4 hover:text-[#FF6848] self-start sm:self-auto"
            >
              Reset All Filters
            </button>
          </div>
        </div>
      )}

      {/* Results Count */}
      <div className="mt-6 flex items-center justify-between text-xs font-mono text-[#141414]/70">
        <span className="tabular-nums">
          {loading ? 'Loading listings...' : `${opportunities.length} active opportunities`}
        </span>
      </div>

      {/* Results Grid */}
      {error ? (
        <div className="mt-6 border border-[#FF6848] bg-[#FF6848]/10 p-5 text-sm">
          {error}
        </div>
      ) : loading ? (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-72 border border-[#141414]/15 bg-[#141414]/5 animate-pulse" />
          ))}
        </div>
      ) : opportunities.length === 0 ? (
        <div className="mt-8 border border-[#141414]/20 bg-white p-8 text-center">
          <p className="font-display text-xl font-bold">No matching active opportunities</p>
          <p className="mt-2 text-sm text-[#141414]/75 max-w-md mx-auto">
            Try clearing a filter, or run Gemini Opportunity Radar to search the live web for this
            discipline or region.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] border border-[#141414] px-5 py-2 text-xs font-semibold"
            >
              Reset Filters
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
        <StaggerGrid className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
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
