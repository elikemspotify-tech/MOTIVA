import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Edit3,
  Plus,
  Radar,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ExpandableSection, MOTIVA_EASE, PanelReveal } from '../components/MotionPrimitives';
import { ReliabilityStamp } from '../components/ReliabilityBadge';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import {
  ActivityLog,
  Opportunity,
  PublicationStatus,
  UserReport,
  VerificationStatus,
} from '../types/motiva';

interface AdminOverviewData {
  isDemoSandbox: boolean;
  persistenceMode: 'local-json' | 'memory-fallback';
  counts: {
    total: number;
    publishedVerified: number;
    publishedVerifiable: number;
    unverifiedCandidates: number;
    expired: number;
    needsRecheck: number;
    openReports: number;
    archived: number;
  };
  opportunities: Opportunity[];
  reports: UserReport[];
  activityLogs: ActivityLog[];
}

export function EditorialDeskPage({
  currentPath,
  onNavigate,
}: {
  currentPath: string;
  onNavigate: (path: string) => void;
}) {
  const { session, authConfig, loginDemoAdmin, loginAdminPasscode } = useAuth();
  const shouldReduce = useReducedMotion();
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [oppFilter, setOppFilter] = useState<'all' | 'active' | 'expired' | 'archived'>('all');
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    organisation: '',
    category: 'Creative Open Calls',
    discipline: 'Multidisciplinary',
    country: 'Ghana',
    location: 'Accra',
    deadline: '2027-01-30',
    description: '',
    eligibility: '',
    applicationUrl: '',
    sourceUrl: '',
    verificationStatus: 'VERIFIABLE' as VerificationStatus,
    verificationExplanation: '',
  });

  const [radarScanning, setRadarScanning] = useState(false);

  const isPrivileged = session?.role === 'admin' || session?.role === 'demo_admin';

  const loadOverview = useCallback(async () => {
    if (!session || !isPrivileged) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AdminOverviewData>('/api/admin/overview', {}, session.token);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Editorial Desk.');
    } finally {
      setLoading(false);
    }
  }, [session, isPrivileged]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handlePatchOpportunity = async (
    id: string,
    patch: Record<string, unknown>
  ) => {
    if (!session) return;
    await apiFetch(
      `/api/admin/opportunities/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      session.token
    );
    await loadOverview();
  };

  const handleDeleteOpportunity = async (id: string) => {
    if (!session) return;
    await apiFetch(
      `/api/admin/opportunities/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      session.token
    );
    await loadOverview();
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    await apiFetch(
      '/api/admin/opportunities',
      { method: 'POST', body: JSON.stringify(createForm) },
      session.token
    );
    setShowCreate(false);
    setCreateForm({
      ...createForm,
      title: '',
      organisation: '',
      description: '',
      eligibility: '',
      applicationUrl: '',
      sourceUrl: '',
      verificationExplanation: '',
    });
    await loadOverview();
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOpp) return;
    await handlePatchOpportunity(editingOpp.id, {
      title: editingOpp.title,
      organisation: editingOpp.organisation,
      deadline: editingOpp.deadline,
      eligibility: editingOpp.eligibility,
      applicationUrl: editingOpp.applicationUrl,
      sourceUrl: editingOpp.sourceUrl,
      verificationStatus: editingOpp.verificationStatus,
      verificationExplanation: editingOpp.verificationExplanation,
      publicationStatus: editingOpp.publicationStatus,
    });
    setEditingOpp(null);
  };

  const handleRunRadar = async () => {
    if (!session) return;
    setRadarScanning(true);
    try {
      await apiFetch(
        '/api/radar/discover',
        {
          method: 'POST',
          body: JSON.stringify({
            query: 'creative fellowships grants residencies open to Ghana and Africa 2026 2027',
          }),
        },
        session.token
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Radar scan failed.');
    } finally {
      setRadarScanning(false);
    }
  };

  const handleReportStatus = async (reportId: string, status: 'reviewed' | 'resolved') => {
    if (!session) return;
    await apiFetch(
      `/api/admin/reports/${encodeURIComponent(reportId)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      session.token
    );
    await loadOverview();
  };

  // Protected Gate
  if (!isPrivileged) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="border border-[#141414] bg-white p-6 sm:p-8 space-y-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#6548F5]">
              Protected Administration
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold">
              MOTIVA Editorial Desk
            </h1>
            <p className="mt-2 text-sm text-[#141414]/80">
              Editors supervise reliability classifications, review unverified candidates, inspect
              sources, and resolve user reports without blocking automatic publication of Verified
              and Verifiable listings.
            </p>
          </div>

          <div className="border border-[#6548F5] bg-[#6548F5]/10 p-4 space-y-3">
            <p className="text-xs font-mono uppercase font-bold text-[#6548F5]">
              Hackathon Presentation Access
            </p>
            <p className="text-xs text-[#141414]/80">
              Explore the full Editorial Desk inside an isolated Demo Admin sandbox—changes never
              modify production records.
            </p>
            <button
              type="button"
              onClick={() => void loginDemoAdmin()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#6548F5] text-sm font-bold text-[#F2EBDD] hover:bg-[#141414] transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              Enter Demo Admin Sandbox
            </button>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthError(null);
              try {
                await loginAdminPasscode(passcode);
              } catch (err) {
                setAuthError(err instanceof Error ? err.message : 'Sign in failed.');
              }
            }}
            className="pt-4 border-t border-[#141414]/15 space-y-3"
          >
            <p className="text-xs font-mono uppercase text-[#141414]/65">
              Production Editorial Passcode
            </p>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={
                authConfig?.adminPasscodeConfigured
                  ? 'Enter server ADMIN_PASSCODE'
                  : 'ADMIN_PASSCODE not configured on server'
              }
              className="w-full min-h-[46px] border border-[#141414]/25 px-3 text-sm"
            />
            {authError && <p className="text-xs text-[#FF6848]">{authError}</p>}
            <button
              type="submit"
              disabled={!passcode}
              className="w-full min-h-[46px] bg-[#141414] text-xs font-bold text-[#F2EBDD] disabled:opacity-40"
            >
              Authenticate Production Editor
            </button>
          </form>
        </div>
      </div>
    );
  }

  const subTabs = [
    { path: '/admin', label: 'Overview' },
    { path: '/admin/discovery', label: 'Discovery Queue' },
    { path: '/admin/opportunities', label: 'Opportunities' },
    { path: '/admin/sources', label: 'Sources' },
    { path: '/admin/reports', label: 'Reports' },
    { path: '/admin/settings', label: 'Settings' },
  ];

  const activeTab =
    subTabs.find((t) => currentPath === t.path)?.path || '/admin';

  const opportunities = data?.opportunities || [];
  const filteredOpps = opportunities.filter((o) => {
    if (oppFilter === 'active') return o.expiryStatus !== 'expired' && o.publicationStatus !== 'archived';
    if (oppFilter === 'expired') return o.expiryStatus === 'expired';
    if (oppFilter === 'archived') return o.publicationStatus === 'archived';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#141414]/15 pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#6548F5]">
            Editorial Desk · {data?.isDemoSandbox ? 'DEMO ADMIN SANDBOX' : 'PRODUCTION'}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-4xl font-extrabold">
            Supervision & Verification Console
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.97 }}
            onClick={handleRunRadar}
            disabled={radarScanning}
            className="min-h-[44px] inline-flex items-center gap-2 bg-[#6548F5] px-4 text-xs font-bold text-[#F2EBDD] hover:bg-[#141414] disabled:opacity-50 transition-colors"
          >
            <Radar className={`w-4 h-4 ${radarScanning ? 'animate-spin' : ''}`} />
            {radarScanning ? 'Running Radar...' : 'Run Gemini Radar'}
          </motion.button>
          <motion.button
            type="button"
            whileTap={shouldReduce ? undefined : { scale: 0.97 }}
            onClick={() => void loadOverview()}
            className="min-h-[44px] inline-flex items-center gap-1.5 border border-[#141414]/30 px-3.5 text-xs font-semibold hover:border-[#141414] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </motion.button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="mt-4 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {subTabs.map((t) => {
          const active = activeTab === t.path;
          return (
            <motion.button
              key={t.path}
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.96 }}
              onClick={() => onNavigate(t.path)}
              className={`relative min-h-[42px] px-4 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'text-[#D0FF24] border-[#141414]'
                  : 'bg-white text-[#141414] border-[#141414]/20 hover:border-[#141414]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="editorial-subtab-pill"
                  transition={
                    shouldReduce
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 450, damping: 35 }
                  }
                  className="absolute inset-0 bg-[#141414]"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </motion.button>
          );
        })}
      </div>

      <ExpandableSection isOpen={Boolean(error)}>
        {error && (
          <div className="mt-4 border border-[#FF6848] bg-[#FF6848]/10 p-3 text-xs">{error}</div>
        )}
      </ExpandableSection>

      <AnimatePresence mode="wait" initial={false}>
        <PanelReveal key={activeTab}>
          {/* TAB: OVERVIEW */}
          {activeTab === '/admin' && data && (
        <div className="mt-6 space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="border border-[#141414]/20 bg-white p-3.5 sm:p-4 min-w-0">
              <p className="font-mono text-[10px] sm:text-[11px] uppercase text-[#141414]/60 break-words">
                Total Discovered
              </p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tabular-nums">
                {data.counts.total}
              </p>
            </div>
            <div className="border border-[#547B70] bg-[#547B70]/10 p-4">
              <p className="font-mono text-[11px] uppercase text-[#547B70]">Published Verified</p>
              <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
                {data.counts.publishedVerified}
              </p>
            </div>
            <div className="border border-[#FF6848] bg-[#FF6848]/10 p-4">
              <p className="font-mono text-[11px] uppercase text-[#FF6848]">Published Verifiable</p>
              <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
                {data.counts.publishedVerifiable}
              </p>
            </div>
            <div className="border border-[#141414] bg-[#141414] text-[#F2EBDD] p-4">
              <p className="font-mono text-[11px] uppercase text-[#D0FF24]">Unverified (Internal)</p>
              <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
                {data.counts.unverifiedCandidates}
              </p>
            </div>
            <div className="border border-[#141414]/20 bg-white p-4">
              <p className="font-mono text-[11px] uppercase text-[#141414]/60">Expired Removed</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {data.counts.expired}
              </p>
            </div>
            <div className="border border-[#141414]/20 bg-white p-4">
              <p className="font-mono text-[11px] uppercase text-[#141414]/60">Needs Recheck</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {data.counts.needsRecheck}
              </p>
            </div>
            <div className="border border-[#141414]/20 bg-white p-4">
              <p className="font-mono text-[11px] uppercase text-[#141414]/60">Open User Reports</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {data.counts.openReports}
              </p>
            </div>
            <div className="border border-[#141414]/20 bg-white p-4">
              <p className="font-mono text-[11px] uppercase text-[#141414]/60">Archived</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {data.counts.archived}
              </p>
            </div>
          </div>

          <div className="border border-[#141414]/20 bg-white p-5">
            <h2 className="font-display text-lg font-bold">Recent System & Editorial Activity</h2>
            <ul className="mt-3 divide-y divide-[#141414]/10 text-xs">
              {data.activityLogs.map((log) => (
                <li key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <span className="font-semibold">{log.actor}</span> — {log.action}:{' '}
                    <span className="font-medium">{log.target}</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#141414]/55 tabular-nums">
                    {new Date(log.timestamp).toLocaleString('en-GB')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB: DISCOVERY QUEUE */}
      {activeTab === '/admin/discovery' && (
        <div className="mt-6 space-y-4">
          <p className="text-sm text-[#141414]/80">
            Inspect Gemini discovery evidence, missing details, and unverified candidates held out
            of public discovery. Upgrade or downgrade reliability classifications below.
          </p>
          {opportunities.map((o) => (
            <div key={o.id} className="border border-[#141414]/20 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ReliabilityStamp
                  status={o.verificationStatus}
                  isDemoData={o.isDemoData}
                  expiryStatus={o.expiryStatus}
                />
                <span className="font-mono text-xs text-[#141414]/65">
                  Publication: <strong>{o.publicationStatus}</strong>
                </span>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold">{o.title}</h3>
                <p className="text-xs font-semibold text-[#141414]/75">
                  {o.organisation} · Due {o.deadline} ({o.timezone})
                </p>
              </div>

              <p className="text-xs sm:text-sm text-[#141414]/85">
                <strong>Gemini / Editorial Reasoning:</strong> {o.verificationExplanation}
              </p>

              {o.missingInfo.length > 0 && (
                <p className="text-xs text-[#FF6848]">
                  <strong>Missing Info:</strong> {o.missingInfo.join(' · ')}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#141414]/15">
                <button
                  type="button"
                  onClick={() =>
                    void handlePatchOpportunity(o.id, {
                      verificationStatus: 'VERIFIED',
                      publicationStatus: 'published',
                    })
                  }
                  className="min-h-[40px] border border-[#547B70] bg-[#547B70]/12 px-3 text-xs font-semibold"
                >
                  Mark Verified & Publish
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handlePatchOpportunity(o.id, {
                      verificationStatus: 'VERIFIABLE',
                      publicationStatus: 'published',
                    })
                  }
                  className="min-h-[40px] border border-[#FF6848] bg-[#FF6848]/12 px-3 text-xs font-semibold"
                >
                  Set Verifiable (Caution)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handlePatchOpportunity(o.id, {
                      verificationStatus: 'UNVERIFIED',
                      publicationStatus: 'internal_only',
                    })
                  }
                  className="min-h-[40px] border border-[#141414] px-3 text-xs font-semibold"
                >
                  Hold Unverified
                </button>
                <button
                  type="button"
                  onClick={() => setEditingOpp(o)}
                  className="min-h-[40px] inline-flex items-center gap-1 border border-[#141414]/30 px-3 text-xs font-semibold"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Correct Details
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteOpportunity(o.id)}
                  className="min-h-[40px] inline-flex items-center gap-1 border border-[#FF6848]/50 text-[#FF6848] px-3 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: OPPORTUNITIES */}
      {activeTab === '/admin/opportunities' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'active', 'expired', 'archived'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setOppFilter(f)}
                  className={`min-h-[40px] px-3.5 text-xs font-semibold capitalize border ${
                    oppFilter === f
                      ? 'bg-[#141414] text-[#D0FF24] border-[#141414]'
                      : 'bg-white border-[#141414]/20'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <motion.button
              type="button"
              whileTap={shouldReduce ? undefined : { scale: 0.97 }}
              onClick={() => setShowCreate((v) => !v)}
              className="min-h-[44px] inline-flex items-center gap-1.5 bg-[#D0FF24] border border-[#141414] px-4 text-xs font-bold hover:bg-[#141414] hover:text-[#D0FF24] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create Listing Manually
            </motion.button>
          </div>

          <ExpandableSection isOpen={showCreate}>
            <form
              onSubmit={handleCreateSubmit}
              className="border border-[#141414] bg-white p-5 space-y-3"
            >
              <h3 className="font-display text-lg font-bold">New Editorial Listing</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input
                  required
                  placeholder="Opportunity Title *"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  className="min-h-[42px] border border-[#141414]/25 px-3"
                />
                <input
                  required
                  placeholder="Organisation *"
                  value={createForm.organisation}
                  onChange={(e) => setCreateForm({ ...createForm, organisation: e.target.value })}
                  className="min-h-[42px] border border-[#141414]/25 px-3"
                />
                <input
                  placeholder="Deadline (YYYY-MM-DD)"
                  value={createForm.deadline}
                  onChange={(e) => setCreateForm({ ...createForm, deadline: e.target.value })}
                  className="min-h-[42px] border border-[#141414]/25 px-3"
                />
                <select
                  value={createForm.verificationStatus}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      verificationStatus: e.target.value as VerificationStatus,
                    })
                  }
                  className="min-h-[42px] border border-[#141414]/25 px-3 bg-white"
                >
                  <option value="VERIFIED">VERIFIED</option>
                  <option value="VERIFIABLE">VERIFIABLE</option>
                  <option value="UNVERIFIED">UNVERIFIED (Internal)</option>
                </select>
                <input
                  placeholder="Source URL (https://...)"
                  value={createForm.sourceUrl}
                  onChange={(e) => setCreateForm({ ...createForm, sourceUrl: e.target.value })}
                  className="min-h-[42px] border border-[#141414]/25 px-3"
                />
                <input
                  placeholder="Application URL (https://...)"
                  value={createForm.applicationUrl}
                  onChange={(e) => setCreateForm({ ...createForm, applicationUrl: e.target.value })}
                  className="min-h-[42px] border border-[#141414]/25 px-3"
                />
              </div>
              <textarea
                placeholder="Description"
                rows={3}
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                className="w-full border border-[#141414]/25 p-3 text-xs"
              />
              <motion.button
                type="submit"
                whileTap={shouldReduce ? undefined : { scale: 0.97 }}
                className="min-h-[44px] bg-[#141414] text-[#D0FF24] px-5 text-xs font-bold hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors"
              >
                Save Listing
              </motion.button>
            </form>
          </ExpandableSection>

          <div className="space-y-3">
            {filteredOpps.map((o) => (
              <div
                key={o.id}
                className="border border-[#141414]/20 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <ReliabilityStamp
                    status={o.verificationStatus}
                    isDemoData={o.isDemoData}
                    expiryStatus={o.expiryStatus}
                  />
                  <p className="mt-1.5 font-display font-bold text-base">{o.title}</p>
                  <p className="text-xs text-[#141414]/70">
                    {o.organisation} · Due {o.deadline} · Status: {o.publicationStatus}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingOpp(o)}
                    className="min-h-[40px] border border-[#141414]/30 px-3 text-xs font-semibold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handlePatchOpportunity(o.id, {
                        publicationStatus:
                          o.publicationStatus === 'archived' ? 'published' : 'archived',
                      })
                    }
                    className="min-h-[40px] inline-flex items-center gap-1 border border-[#141414]/30 px-3 text-xs font-semibold"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    {o.publicationStatus === 'archived' ? 'Unarchive' : 'Archive'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: SOURCES */}
      {activeTab === '/admin/sources' && (
        <div className="mt-6 space-y-4">
          {opportunities.map((o) => (
            <div key={o.id} className="border border-[#141414]/20 bg-white p-4 space-y-2">
              <p className="font-display font-bold text-base">{o.title}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {o.supportingSources.map((s) => (
                  <div key={s.id} className="border border-[#141414]/15 bg-[#F2EBDD]/40 p-3 text-xs">
                    <p className="font-semibold">{s.sourceName}</p>
                    <p className="font-mono text-[11px] text-[#547B70]">{s.sourceType}</p>
                    <p className="mt-1 text-[#141414]/80">{s.evidenceSummary}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: REPORTS */}
      {activeTab === '/admin/reports' && (
        <div className="mt-6 space-y-3">
          {!data?.reports.length ? (
            <p className="text-sm text-[#141414]/70">No user reports logged.</p>
          ) : (
            data.reports.map((rep) => (
              <div
                key={rep.id}
                className="border border-[#141414]/20 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-mono text-xs uppercase text-[#FF6848] font-bold">
                    {rep.reason} · {rep.status}
                  </p>
                  <p className="mt-1 font-display font-bold text-base">{rep.opportunityTitle}</p>
                  <p className="mt-1 text-xs text-[#141414]/80">{rep.description}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleReportStatus(rep.id, 'reviewed')}
                    className="min-h-[40px] border border-[#141414]/30 px-3 text-xs font-semibold"
                  >
                    Mark Reviewed
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReportStatus(rep.id, 'resolved')}
                    className="min-h-[40px] inline-flex items-center gap-1 bg-[#547B70] text-white px-3 text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Resolve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: SETTINGS */}
      {activeTab === '/admin/settings' && data && (
        <div className="mt-6 border border-[#141414]/20 bg-white p-4 sm:p-6 space-y-4 text-sm min-w-0">
          <h2 className="font-display text-xl font-bold">System & Publishing Architecture</h2>
          <dl className="divide-y divide-[#141414]/15 border-t border-b border-[#141414]/15 text-xs sm:text-sm">
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="font-semibold">Storage Adapter Mode</dt>
              <dd className="font-mono break-words">{data.persistenceMode}</dd>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="font-semibold">Session Isolation</dt>
              <dd className="font-mono break-words">
                {data.isDemoSandbox ? 'Isolated Demo Admin Sandbox' : 'Production Store'}
              </dd>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="font-semibold">Gemini Radar Grounding</dt>
              <dd className="font-mono break-words">
                {authConfig?.geminiConfigured ? 'Configured Server-Side' : 'Missing GEMINI_API_KEY'}
              </dd>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
              <dt className="font-semibold">Auto-Publishing Policy</dt>
              <dd className="break-words">
                Verified & Verifiable auto-publish; Unverified held internally.
              </dd>
            </div>
          </dl>
        </div>
      )}
        </PanelReveal>
      </AnimatePresence>

      {/* Inline Edit Modal */}
      <AnimatePresence>
        {editingOpp && (
          <motion.div
            initial={shouldReduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: MOTIVA_EASE }}
            onClick={() => setEditingOpp(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/80 p-4"
          >
            <motion.form
              initial={shouldReduce ? false : { opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.22, ease: MOTIVA_EASE }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleEditSave}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#F2EBDD] border border-[#141414] p-6 space-y-3"
            >
              <h3 className="font-display text-xl font-bold">Correct Opportunity Details</h3>
              <label className="block text-xs">
                <span className="font-mono uppercase">Title</span>
                <input
                  value={editingOpp.title}
                  onChange={(e) => setEditingOpp({ ...editingOpp, title: e.target.value })}
                  className="mt-1 w-full min-h-[42px] border border-[#141414]/25 bg-white px-3"
                />
              </label>
              <label className="block text-xs">
                <span className="font-mono uppercase">Organisation</span>
                <input
                  value={editingOpp.organisation}
                  onChange={(e) => setEditingOpp({ ...editingOpp, organisation: e.target.value })}
                  className="mt-1 w-full min-h-[42px] border border-[#141414]/25 bg-white px-3"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="block">
                  <span className="font-mono uppercase">Deadline</span>
                  <input
                    value={editingOpp.deadline}
                    onChange={(e) => setEditingOpp({ ...editingOpp, deadline: e.target.value })}
                    className="mt-1 w-full min-h-[42px] border border-[#141414]/25 bg-white px-3"
                  />
                </label>
                <label className="block">
                  <span className="font-mono uppercase">Reliability</span>
                  <select
                    value={editingOpp.verificationStatus}
                    onChange={(e) =>
                      setEditingOpp({
                        ...editingOpp,
                        verificationStatus: e.target.value as VerificationStatus,
                      })
                    }
                    className="mt-1 w-full min-h-[42px] border border-[#141414]/25 bg-white px-3"
                  >
                    <option value="VERIFIED">VERIFIED</option>
                    <option value="VERIFIABLE">VERIFIABLE</option>
                    <option value="UNVERIFIED">UNVERIFIED</option>
                  </select>
                </label>
              </div>
              <label className="block text-xs">
                <span className="font-mono uppercase">Publication Status</span>
                <select
                  value={editingOpp.publicationStatus}
                  onChange={(e) =>
                    setEditingOpp({
                      ...editingOpp,
                      publicationStatus: e.target.value as PublicationStatus,
                    })
                  }
                  className="mt-1 w-full min-h-[42px] border border-[#141414]/25 bg-white px-3"
                >
                  <option value="published">published</option>
                  <option value="internal_only">internal_only</option>
                  <option value="archived">archived</option>
                </select>
              </label>
              <label className="block text-xs">
                <span className="font-mono uppercase">Verification Explanation</span>
                <textarea
                  rows={3}
                  value={editingOpp.verificationExplanation}
                  onChange={(e) =>
                    setEditingOpp({ ...editingOpp, verificationExplanation: e.target.value })
                  }
                  className="mt-1 w-full border border-[#141414]/25 bg-white p-2.5"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <motion.button
                  type="button"
                  whileTap={shouldReduce ? undefined : { scale: 0.96 }}
                  onClick={() => setEditingOpp(null)}
                  className="min-h-[42px] border border-[#141414]/30 px-4 text-xs font-semibold"
                >
                  Cancel
                </motion.button>
                <motion.button
                  type="submit"
                  whileTap={shouldReduce ? undefined : { scale: 0.96 }}
                  className="min-h-[42px] bg-[#141414] text-[#D0FF24] px-5 text-xs font-bold hover:bg-[#6548F5] hover:text-[#F2EBDD] transition-colors"
                >
                  Save Corrections
                </motion.button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
