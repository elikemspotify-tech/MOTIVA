import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  ActivityLog,
  ChallengeProgress,
  CreativeDNA,
  ExpiryStatus,
  Opportunity,
  OpportunityFilters,
  PublicationStatus,
  SessionRole,
  UserReport,
  UserSession,
  VerificationStatus,
} from '../types/motiva.js';
import {
  MOTIVA_CHALLENGES,
  SEED_ACTIVITY_LOGS,
  SEED_DEMO_CREATIVE_DNA,
  SEED_OPPORTUNITIES,
  SEED_REPORTS,
} from './seedData.js';

interface PersistedDatabase {
  opportunities: Opportunity[];
  reports: UserReport[];
  activityLogs: ActivityLog[];
  localUsers: Record<
    string,
    {
      userId: string;
      displayName: string;
      email?: string;
      photoUrl?: string;
      role?: SessionRole;
      authProvider?: 'google' | 'local';
      creativeDNA: CreativeDNA | null;
      bookmarks: string[];
      recentlyViewed: string[];
      playgroundProgress: Record<string, ChallengeProgress>;
    }
  >;
}

interface DemoSandbox {
  opportunities: Opportunity[];
  reports: UserReport[];
  activityLogs: ActivityLog[];
  creativeDNA: CreativeDNA;
  bookmarks: string[];
  recentlyViewed: string[];
  playgroundProgress: Record<string, ChallengeProgress>;
}

function resolveSessionSecret(): string {
  if (process.env.SESSION_SECRET) {
    return process.env.SESSION_SECRET;
  }
  // In serverless environments (e.g., Vercel) multiple function instances must validate
  // tokens issued by other instances even when SESSION_SECRET is not explicitly configured.
  const runtimeSeed = [
    process.env.VERCEL_DEPLOYMENT_ID,
    process.env.VERCEL_PROJECT_ID,
    process.env.VERCEL_GIT_REPO_ID,
    process.env.VERCEL_URL,
    process.env.GEMINI_API_KEY,
    process.env.VERCEL ? process.cwd() : '',
  ]
    .filter(Boolean)
    .join('|');
  if (runtimeSeed) {
    return crypto.createHash('sha256').update(runtimeSeed).digest('hex');
  }
  return crypto.randomBytes(32).toString('hex');
}

const SESSION_SECRET = resolveSessionSecret();

const DB_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DB_DIR, 'motiva-db.json');

let persistenceMode: 'local-json' | 'memory-fallback' = 'memory-fallback';

function clone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

/**
 * Evaluate timezone-aware expiry for an opportunity.
 * Date-only deadlines (YYYY-MM-DD) remain active throughout the stated date
 * in the opportunity's local timezone (defaulting to Africa/Accra for Ghana)
 * and expire only after that date has passed.
 */
export function computeExpiryStatus(
  deadline: string,
  timezone = 'Africa/Accra'
): ExpiryStatus {
  if (!deadline || deadline === 'Not specified' || deadline === 'Rolling') {
    return 'active';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(deadline.trim());
  if (!match) {
    return 'active';
  }

  let todayInTz: string;
  try {
    todayInTz = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    todayInTz = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  if (todayInTz > deadline) {
    return 'expired';
  }

  const d1 = new Date(`${todayInTz}T00:00:00Z`).getTime();
  const d2 = new Date(`${deadline}T00:00:00Z`).getTime();
  const diffDays = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
  if (diffDays <= 7) {
    return 'closing_soon';
  }
  return 'active';
}

export function validateExternalUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === 'not specified') return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function loadInitialDatabase(): PersistedDatabase {
  const defaultDb: PersistedDatabase = {
    opportunities: clone(SEED_OPPORTUNITIES),
    reports: clone(SEED_REPORTS),
    activityLogs: clone(SEED_ACTIVITY_LOGS),
    localUsers: {},
  };

  if (process.env.VERCEL) {
    persistenceMode = 'memory-fallback';
    return defaultDb;
  }

  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedDatabase;
      persistenceMode = 'local-json';
      return {
        opportunities: parsed.opportunities || clone(SEED_OPPORTUNITIES),
        reports: parsed.reports || clone(SEED_REPORTS),
        activityLogs: parsed.activityLogs || clone(SEED_ACTIVITY_LOGS),
        localUsers: parsed.localUsers || {},
      };
    }
    fs.mkdirSync(DB_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb, null, 2), 'utf-8');
    persistenceMode = 'local-json';
  } catch {
    persistenceMode = 'memory-fallback';
  }
  return defaultDb;
}

const db: PersistedDatabase = loadInitialDatabase();
const demoSandboxes = new Map<string, DemoSandbox>();

function saveDatabase() {
  if (persistenceMode !== 'local-json') return;
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    persistenceMode = 'memory-fallback';
  }
}

export function getPersistenceMode() {
  return persistenceMode;
}

function createDemoSandbox(): DemoSandbox {
  return {
    opportunities: clone(db.opportunities),
    reports: clone(db.reports),
    activityLogs: clone(db.activityLogs),
    creativeDNA: clone(SEED_DEMO_CREATIVE_DNA),
    bookmarks: [
      'demo-verified-accra-residency',
      'demo-verifiable-film-fellowship',
      'demo-expired-sound-lab',
    ],
    recentlyViewed: [
      'demo-verified-accra-residency',
      'demo-verified-global-design-grant',
    ],
    playgroundProgress: {
      'challenge-60s-neighbourhood': {
        challengeId: 'challenge-60s-neighbourhood',
        completedChecklistIndices: [0, 1],
        status: 'in_progress',
        personalNotes: 'Scouted Jamestown harbour morning light and trotro rhythm.',
        updatedAt: '2026-11-26T15:00:00Z',
      },
      'challenge-design-without-words': {
        challengeId: 'challenge-design-without-words',
        completedChecklistIndices: [0, 1, 2, 3],
        status: 'completed',
        personalNotes: 'Completed geometric poster study for Accra night transit.',
        updatedAt: '2026-11-22T12:00:00Z',
      },
    },
  };
}

export interface SignedTokenPayload {
  sid: string;
  uid: string;
  role: SessionRole;
  isDemo: boolean;
  displayName: string;
  email?: string;
  photoUrl?: string;
  authProvider?: 'google' | 'demo' | 'local' | 'admin';
  iat: number;
}

export function signSessionToken(payload: SignedTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SignedTokenPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const bufA = Buffer.from(sig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SignedTokenPayload;
  } catch {
    return null;
  }
}

export function createDemoSession(role: 'demo_user' | 'demo_admin'): UserSession {
  const sid = `demo-${crypto.randomUUID()}`;
  const sandbox = createDemoSandbox();
  demoSandboxes.set(sid, sandbox);

  const isAdmin = role === 'demo_admin';
  const payload: SignedTokenPayload = {
    sid,
    uid: isAdmin ? 'demo-admin-editor' : 'demo-creative-accra',
    role,
    isDemo: true,
    displayName: isAdmin ? 'Demo Editorial Supervisor' : 'Kwame Mensah',
    iat: Date.now(),
  };

  return {
    token: signSessionToken(payload),
    userId: payload.uid,
    role,
    isDemo: true,
    displayName: payload.displayName,
    authProvider: 'demo',
    creativeDNA: clone(sandbox.creativeDNA),
    bookmarks: [...sandbox.bookmarks],
    recentlyViewed: [...sandbox.recentlyViewed],
    playgroundProgress: clone(sandbox.playgroundProgress),
  };
}

export function createLocalCreatorSession(creativeDNA?: CreativeDNA): UserSession {
  const uid = `creator-${crypto.randomUUID().slice(0, 8)}`;
  const displayName = creativeDNA?.displayName || 'Emerging Creator';
  db.localUsers[uid] = {
    userId: uid,
    displayName,
    role: 'local_creator',
    authProvider: 'local',
    creativeDNA: creativeDNA || null,
    bookmarks: [],
    recentlyViewed: [],
    playgroundProgress: {},
  };
  saveDatabase();

  const payload: SignedTokenPayload = {
    sid: uid,
    uid,
    role: 'local_creator',
    isDemo: false,
    displayName,
    authProvider: 'local',
    iat: Date.now(),
  };

  return {
    token: signSessionToken(payload),
    userId: uid,
    role: 'local_creator',
    isDemo: false,
    displayName,
    authProvider: 'local',
    creativeDNA: creativeDNA || null,
    bookmarks: [],
    recentlyViewed: [],
    playgroundProgress: {},
  };
}

export function createOrResumeGoogleUserSession(profile: {
  uid: string;
  email?: string;
  displayName: string;
  photoUrl?: string;
}): UserSession {
  const uid = `google-${profile.uid}`;
  let user = db.localUsers[uid];
  if (!user) {
    user = {
      userId: uid,
      displayName: profile.displayName || 'MOTIVA Creator',
      email: profile.email,
      photoUrl: profile.photoUrl,
      role: 'google_user',
      authProvider: 'google',
      creativeDNA: null,
      bookmarks: [],
      recentlyViewed: [],
      playgroundProgress: {},
    };
    db.localUsers[uid] = user;
  } else {
    user.email = profile.email ?? user.email;
    user.photoUrl = profile.photoUrl ?? user.photoUrl;
    user.role = 'google_user';
    user.authProvider = 'google';
    if (!user.creativeDNA?.displayName && profile.displayName) {
      user.displayName = profile.displayName;
    }
  }
  saveDatabase();

  const displayName = user.creativeDNA?.displayName || user.displayName;
  const payload: SignedTokenPayload = {
    sid: uid,
    uid,
    role: 'google_user',
    isDemo: false,
    displayName,
    email: user.email,
    photoUrl: user.photoUrl,
    authProvider: 'google',
    iat: Date.now(),
  };

  return {
    token: signSessionToken(payload),
    userId: uid,
    role: 'google_user',
    isDemo: false,
    displayName,
    email: user.email,
    photoUrl: user.photoUrl,
    authProvider: 'google',
    creativeDNA: user.creativeDNA ? clone(user.creativeDNA) : null,
    bookmarks: [...user.bookmarks],
    recentlyViewed: [...user.recentlyViewed],
    playgroundProgress: clone(user.playgroundProgress),
  };
}

export function createProductionAdminSession(): UserSession {
  const payload: SignedTokenPayload = {
    sid: `admin-${crypto.randomUUID().slice(0, 8)}`,
    uid: 'motiva-chief-editor',
    role: 'admin',
    isDemo: false,
    displayName: 'MOTIVA Editorial Lead',
    authProvider: 'admin',
    iat: Date.now(),
  };
  return {
    token: signSessionToken(payload),
    userId: payload.uid,
    role: 'admin',
    isDemo: false,
    displayName: payload.displayName,
    authProvider: 'admin',
    creativeDNA: null,
    bookmarks: [],
    recentlyViewed: [],
    playgroundProgress: {},
  };
}

export function getSessionFromToken(token: string | undefined): UserSession | null {
  const payload = verifySessionToken(token);
  if (!payload) return null;

  if (payload.isDemo) {
    let sandbox = demoSandboxes.get(payload.sid);
    if (!sandbox) {
      sandbox = createDemoSandbox();
      demoSandboxes.set(payload.sid, sandbox);
    }
    return {
      token: token!,
      userId: payload.uid,
      role: payload.role,
      isDemo: true,
      displayName: payload.displayName,
      authProvider: 'demo',
      creativeDNA: clone(sandbox.creativeDNA),
      bookmarks: [...sandbox.bookmarks],
      recentlyViewed: [...sandbox.recentlyViewed],
      playgroundProgress: clone(sandbox.playgroundProgress),
    };
  }

  if (payload.role === 'admin') {
    return {
      token: token!,
      userId: payload.uid,
      role: 'admin',
      isDemo: false,
      displayName: payload.displayName,
      authProvider: 'admin',
      creativeDNA: null,
      bookmarks: [],
      recentlyViewed: [],
      playgroundProgress: {},
    };
  }

  const resolvedRole: SessionRole =
    payload.role === 'google_user' ? 'google_user' : 'local_creator';
  const resolvedProvider: 'google' | 'local' =
    resolvedRole === 'google_user' ? 'google' : 'local';

  let user = db.localUsers[payload.uid];
  if (!user) {
    user = {
      userId: payload.uid,
      displayName: payload.displayName,
      email: payload.email,
      photoUrl: payload.photoUrl,
      role: resolvedRole,
      authProvider: resolvedProvider,
      creativeDNA: null,
      bookmarks: [],
      recentlyViewed: [],
      playgroundProgress: {},
    };
    db.localUsers[payload.uid] = user;
  }
  return {
    token: token!,
    userId: user.userId,
    role: user.role || resolvedRole,
    isDemo: false,
    displayName: user.creativeDNA?.displayName || user.displayName,
    email: user.email || payload.email,
    photoUrl: user.photoUrl || payload.photoUrl,
    authProvider: user.authProvider || resolvedProvider,
    creativeDNA: user.creativeDNA ? clone(user.creativeDNA) : null,
    bookmarks: [...user.bookmarks],
    recentlyViewed: [...user.recentlyViewed],
    playgroundProgress: clone(user.playgroundProgress),
  };
}

function getScopedCollections(session: UserSession | null): {
  opportunities: Opportunity[];
  reports: UserReport[];
  activityLogs: ActivityLog[];
  isSandbox: boolean;
  sandbox?: DemoSandbox;
} {
  if (session?.isDemo) {
    const payload = verifySessionToken(session.token);
    if (payload) {
      let sandbox = demoSandboxes.get(payload.sid);
      if (!sandbox) {
        sandbox = createDemoSandbox();
        demoSandboxes.set(payload.sid, sandbox);
      }
      return {
        opportunities: sandbox.opportunities,
        reports: sandbox.reports,
        activityLogs: sandbox.activityLogs,
        isSandbox: true,
        sandbox,
      };
    }
  }
  return {
    opportunities: db.opportunities,
    reports: db.reports,
    activityLogs: db.activityLogs,
    isSandbox: false,
  };
}

/**
 * Evaluates expiries across all opportunities in the target collection.
 */
export function evaluateExpiries(opportunities: Opportunity[], logs: ActivityLog[]): boolean {
  let changed = false;
  for (const opp of opportunities) {
    const computed = computeExpiryStatus(opp.deadline, opp.timezone);
    if (opp.expiryStatus !== computed) {
      const prev = opp.expiryStatus;
      opp.expiryStatus = computed;
      opp.updatedAt = new Date().toISOString();
      changed = true;
      if (computed === 'expired' && prev !== 'expired') {
        logs.unshift({
          id: `log-${crypto.randomUUID().slice(0, 8)}`,
          actor: 'MOTIVA Auto-Expiry Engine',
          action: `Automatically expired after deadline (${opp.deadline} ${opp.timezone})`,
          target: opp.title,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }
  return changed;
}

export function listPublicOpportunities(
  filters: OpportunityFilters,
  session: UserSession | null
): Opportunity[] {
  const scope = getScopedCollections(session);
  const changed = evaluateExpiries(scope.opportunities, scope.activityLogs);
  if (changed && !scope.isSandbox) saveDatabase();

  let items = scope.opportunities.filter((o) => {
    // Unverified opportunities are NEVER publicly published
    if (o.verificationStatus === 'UNVERIFIED') return false;
    if (o.publicationStatus !== 'published') return false;
    if (!filters.includeExpired && o.expiryStatus === 'expired') return false;
    return true;
  });

  if (filters.q) {
    const q = filters.q.toLowerCase();
    items = items.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        o.organisation.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q) ||
        o.discipline.toLowerCase().includes(q) ||
        o.country.toLowerCase().includes(q) ||
        o.location.toLowerCase().includes(q)
    );
  }

  if (filters.discipline && filters.discipline !== 'All') {
    const d = filters.discipline.toLowerCase();
    items = items.filter(
      (o) =>
        o.discipline.toLowerCase() === d ||
        o.eligibleDisciplines.some((ed) => ed.toLowerCase() === d)
    );
  }

  if (filters.category && filters.category !== 'All') {
    items = items.filter((o) => o.category === filters.category);
  }

  if (filters.country && filters.country !== 'All') {
    const c = filters.country.toLowerCase();
    items = items.filter(
      (o) =>
        o.country.toLowerCase().includes(c) ||
        o.eligibleCountries.some((ec) => ec.toLowerCase().includes(c) || ec.toLowerCase() === 'global')
    );
  }

  if (filters.region && filters.region !== 'All') {
    const r = filters.region.toLowerCase();
    if (r === 'ghana') {
      items = items.filter(
        (o) =>
          o.country.toLowerCase().includes('ghana') ||
          o.eligibleCountries.some((ec) => ec.toLowerCase().includes('ghana'))
      );
    } else if (r === 'africa') {
      items = items.filter(
        (o) =>
          o.country.toLowerCase().includes('africa') ||
          o.country.toLowerCase().includes('ghana') ||
          o.country.toLowerCase().includes('nigeria') ||
          o.country.toLowerCase().includes('kenya') ||
          o.eligibleCountries.some((ec) =>
            ['africa', 'west africa', 'ghana', 'nigeria', 'kenya', 'south africa'].some((k) =>
              ec.toLowerCase().includes(k)
            )
          )
      );
    } else if (r === 'international') {
      items = items.filter(
        (o) =>
          o.remoteStatus === 'Remote' ||
          o.country.toLowerCase().includes('international') ||
          o.eligibleCountries.some((ec) => ec.toLowerCase().includes('global'))
      );
    }
  }

  if (filters.remoteStatus && filters.remoteStatus !== 'All') {
    items = items.filter((o) => o.remoteStatus === filters.remoteStatus);
  }

  if (filters.experience && filters.experience !== 'All') {
    items = items.filter((o) => o.experience === filters.experience);
  }

  if (filters.education && filters.education !== 'All') {
    const ed = filters.education.toLowerCase();
    if (ed === 'no_degree') {
      items = items.filter(
        (o) =>
          o.educationRequirement.toLowerCase().includes('not required') ||
          o.educationRequirement.toLowerCase().includes('not specified') ||
          o.educationRequirement.toLowerCase().includes('portfolio')
      );
    } else {
      items = items.filter((o) => o.educationRequirement.toLowerCase().includes(ed));
    }
  }

  if (filters.eligibility) {
    const el = filters.eligibility.toLowerCase();
    items = items.filter((o) => o.eligibility.toLowerCase().includes(el));
  }

  if (filters.reliability && filters.reliability !== 'All') {
    items = items.filter((o) => o.verificationStatus === filters.reliability);
  }

  if (filters.deadlineWindow && filters.deadlineWindow !== 'all') {
    if (filters.deadlineWindow === 'closing_soon') {
      items = items.filter((o) => o.expiryStatus === 'closing_soon');
    } else if (filters.deadlineWindow === 'rolling') {
      items = items.filter((o) => o.deadline === 'Rolling');
    } else if (filters.deadlineWindow === 'this_month') {
      const now = new Date();
      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      items = items.filter((o) => o.deadline.startsWith(ym));
    }
  }

  // Sorting
  const sort = filters.sort || 'recently_published';
  items.sort((a, b) => {
    if (sort === 'closing_soon') {
      const da = /^\d{4}-\d{2}-\d{2}$/.test(a.deadline) ? a.deadline : '9999-12-31';
      const dbStr = /^\d{4}-\d{2}-\d{2}$/.test(b.deadline) ? b.deadline : '9999-12-31';
      return da.localeCompare(dbStr);
    }
    if (sort === 'recently_checked') {
      return b.lastCheckedAt.localeCompare(a.lastCheckedAt);
    }
    if (sort === 'recently_discovered') {
      return b.discoveredAt.localeCompare(a.discoveredAt);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });

  return items;
}

export function getOpportunityById(id: string, session: UserSession | null): Opportunity | null {
  const scope = getScopedCollections(session);
  evaluateExpiries(scope.opportunities, scope.activityLogs);
  const found = scope.opportunities.find((o) => o.id === id) || null;
  if (!found) return null;

  const isPrivileged = session?.role === 'admin' || session?.role === 'demo_admin';
  if (!isPrivileged && found.verificationStatus === 'UNVERIFIED') {
    return null;
  }
  return found;
}

export function getSavedOpportunitiesForSession(session: UserSession | null): Opportunity[] {
  if (!session) return [];
  const scope = getScopedCollections(session);
  evaluateExpiries(scope.opportunities, scope.activityLogs);
  return scope.opportunities.filter(
    (o) =>
      session.bookmarks.includes(o.id) &&
      o.verificationStatus !== 'UNVERIFIED' &&
      o.publicationStatus !== 'archived'
  );
}

function normalizeStr(s: string | null | undefined): string {
  return (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function findDuplicateOpportunity(
  candidate: {
    title: string;
    organisation: string;
    deadline: string;
    sourceUrl: string | null;
    applicationUrl: string | null;
  },
  existingList: Opportunity[]
): Opportunity | null {
  const candTitle = normalizeStr(candidate.title);
  const candOrg = normalizeStr(candidate.organisation);
  const candApp = candidate.applicationUrl?.toLowerCase().replace(/\/+$/, '');
  const candSrc = candidate.sourceUrl?.toLowerCase().replace(/\/+$/, '');

  for (const opp of existingList) {
    const oppApp = opp.applicationUrl?.toLowerCase().replace(/\/+$/, '');
    const oppSrc = opp.sourceUrl?.toLowerCase().replace(/\/+$/, '');

    if (candApp && oppApp && candApp === oppApp) return opp;
    if (candSrc && oppSrc && candSrc === oppSrc) return opp;

    const oppTitle = normalizeStr(opp.title);
    const oppOrg = normalizeStr(opp.organisation);
    if (
      candTitle &&
      oppTitle &&
      (candTitle === oppTitle ||
        (candTitle.includes(oppTitle) && oppTitle.length > 12) ||
        (oppTitle.includes(candTitle) && candTitle.length > 12)) &&
      candOrg === oppOrg
    ) {
      return opp;
    }
  }
  return null;
}

export function upsertDiscoveredOpportunity(
  opp: Opportunity,
  session: UserSession | null,
  actor = 'Gemini Opportunity Radar'
): { opportunity: Opportunity; disposition: 'published' | 'internal_only' | 'merged_duplicate' | 'expired' } {
  const scope = getScopedCollections(session);
  opp.expiryStatus = computeExpiryStatus(opp.deadline, opp.timezone);

  // Automatic publishing policy
  if (opp.verificationStatus === 'UNVERIFIED') {
    opp.publicationStatus = 'internal_only';
  } else {
    opp.publicationStatus = 'published';
  }

  const dup = findDuplicateOpportunity(opp, scope.opportunities);
  if (dup) {
    // Merge supporting sources instead of creating a duplicate
    const existingUrls = new Set(dup.supportingSources.map((s) => s.sourceUrl || s.sourceName));
    for (const s of opp.supportingSources) {
      if (!existingUrls.has(s.sourceUrl || s.sourceName)) {
        dup.supportingSources.push(s);
      }
    }
    dup.lastCheckedAt = new Date().toISOString();
    dup.updatedAt = new Date().toISOString();
    if (!dup.applicationUrl && opp.applicationUrl) dup.applicationUrl = opp.applicationUrl;
    if (!dup.sourceUrl && opp.sourceUrl) dup.sourceUrl = opp.sourceUrl;

    scope.activityLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      actor,
      action: 'Merged duplicate source reference',
      target: dup.title,
      timestamp: new Date().toISOString(),
    });
    if (!scope.isSandbox) saveDatabase();
    return { opportunity: dup, disposition: 'merged_duplicate' };
  }

  scope.opportunities.unshift(opp);
  scope.activityLogs.unshift({
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    actor,
    action:
      opp.publicationStatus === 'published'
        ? `Auto-published (${opp.verificationStatus})`
        : `Held internally (${opp.verificationStatus})`,
    target: opp.title,
    timestamp: new Date().toISOString(),
  });
  if (!scope.isSandbox) saveDatabase();

  const disposition =
    opp.expiryStatus === 'expired'
      ? 'expired'
      : opp.publicationStatus === 'internal_only'
      ? 'internal_only'
      : 'published';

  return { opportunity: opp, disposition };
}

export function updateCreativeDNA(session: UserSession, dna: CreativeDNA): UserSession {
  const updatedDna: CreativeDNA = { ...dna, updatedAt: new Date().toISOString() };
  if (session.isDemo) {
    const payload = verifySessionToken(session.token);
    const sandbox = payload ? demoSandboxes.get(payload.sid) : undefined;
    if (sandbox) {
      sandbox.creativeDNA = updatedDna;
      return {
        ...session,
        displayName: updatedDna.displayName || session.displayName,
        creativeDNA: clone(updatedDna),
      };
    }
  }
  const user = db.localUsers[session.userId];
  if (user) {
    user.creativeDNA = updatedDna;
    user.displayName = updatedDna.displayName || user.displayName;
    saveDatabase();
  }
  return {
    ...session,
    displayName: updatedDna.displayName || session.displayName,
    creativeDNA: updatedDna,
  };
}

export function toggleBookmark(session: UserSession, opportunityId: string): string[] {
  if (session.isDemo) {
    const payload = verifySessionToken(session.token);
    const sandbox = payload ? demoSandboxes.get(payload.sid) : undefined;
    if (sandbox) {
      if (sandbox.bookmarks.includes(opportunityId)) {
        sandbox.bookmarks = sandbox.bookmarks.filter((id) => id !== opportunityId);
      } else {
        sandbox.bookmarks.unshift(opportunityId);
      }
      return [...sandbox.bookmarks];
    }
  }
  const user = db.localUsers[session.userId];
  if (user) {
    if (user.bookmarks.includes(opportunityId)) {
      user.bookmarks = user.bookmarks.filter((id) => id !== opportunityId);
    } else {
      user.bookmarks.unshift(opportunityId);
    }
    saveDatabase();
    return [...user.bookmarks];
  }
  return [];
}

export function recordRecentlyViewed(session: UserSession, opportunityId: string): string[] {
  if (session.isDemo) {
    const payload = verifySessionToken(session.token);
    const sandbox = payload ? demoSandboxes.get(payload.sid) : undefined;
    if (sandbox) {
      sandbox.recentlyViewed = [
        opportunityId,
        ...sandbox.recentlyViewed.filter((id) => id !== opportunityId),
      ].slice(0, 12);
      return [...sandbox.recentlyViewed];
    }
  }
  const user = db.localUsers[session.userId];
  if (user) {
    user.recentlyViewed = [
      opportunityId,
      ...user.recentlyViewed.filter((id) => id !== opportunityId),
    ].slice(0, 12);
    saveDatabase();
    return [...user.recentlyViewed];
  }
  return [];
}

export function updatePlaygroundProgress(
  session: UserSession,
  challengeId: string,
  progress: ChallengeProgress
): Record<string, ChallengeProgress> {
  if (session.isDemo) {
    const payload = verifySessionToken(session.token);
    const sandbox = payload ? demoSandboxes.get(payload.sid) : undefined;
    if (sandbox) {
      sandbox.playgroundProgress[challengeId] = progress;
      return clone(sandbox.playgroundProgress);
    }
  }
  const user = db.localUsers[session.userId];
  if (user) {
    user.playgroundProgress[challengeId] = progress;
    saveDatabase();
    return clone(user.playgroundProgress);
  }
  return {};
}

export function createUserReport(
  report: Omit<UserReport, 'id' | 'createdAt' | 'status'>,
  session: UserSession | null
): UserReport {
  const scope = getScopedCollections(session);
  const created: UserReport = {
    ...report,
    id: `rep-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
    status: 'open',
  };
  scope.reports.unshift(created);
  scope.activityLogs.unshift({
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    actor: session?.displayName || 'Public Visitor',
    action: `Submitted report (${report.reason})`,
    target: report.opportunityTitle,
    timestamp: new Date().toISOString(),
  });
  if (!scope.isSandbox) saveDatabase();
  return created;
}

export function getAdminOverview(session: UserSession) {
  const scope = getScopedCollections(session);
  const changed = evaluateExpiries(scope.opportunities, scope.activityLogs);
  if (changed && !scope.isSandbox) saveDatabase();

  const all = scope.opportunities;
  const nowMs = Date.now();
  const needsRecheck = all.filter((o) => {
    const nextMs = new Date(o.nextCheckAt).getTime();
    return o.expiryStatus !== 'expired' && (o.verificationStatus === 'VERIFIABLE' || nextMs <= nowMs);
  });

  return {
    isDemoSandbox: scope.isSandbox,
    persistenceMode,
    counts: {
      total: all.length,
      publishedVerified: all.filter(
        (o) =>
          o.publicationStatus === 'published' &&
          o.verificationStatus === 'VERIFIED' &&
          o.expiryStatus !== 'expired'
      ).length,
      publishedVerifiable: all.filter(
        (o) =>
          o.publicationStatus === 'published' &&
          o.verificationStatus === 'VERIFIABLE' &&
          o.expiryStatus !== 'expired'
      ).length,
      unverifiedCandidates: all.filter((o) => o.verificationStatus === 'UNVERIFIED').length,
      expired: all.filter((o) => o.expiryStatus === 'expired').length,
      needsRecheck: needsRecheck.length,
      openReports: scope.reports.filter((r) => r.status === 'open').length,
      archived: all.filter((o) => o.publicationStatus === 'archived').length,
    },
    opportunities: all,
    reports: scope.reports,
    activityLogs: scope.activityLogs.slice(0, 40),
  };
}

export function adminUpdateOpportunity(
  id: string,
  patch: Partial<{
    title: string;
    organisation: string;
    description: string;
    eligibility: string;
    deadline: string;
    timezone: string;
    location: string;
    country: string;
    benefits: string;
    applicationUrl: string | null;
    sourceUrl: string | null;
    verificationStatus: VerificationStatus;
    verificationExplanation: string;
    publicationStatus: PublicationStatus;
    flaggedSuspicious: boolean;
  }>,
  session: UserSession
): Opportunity | null {
  const scope = getScopedCollections(session);
  const opp = scope.opportunities.find((o) => o.id === id);
  if (!opp) return null;

  if (patch.title !== undefined) opp.title = patch.title.trim();
  if (patch.organisation !== undefined) opp.organisation = patch.organisation.trim();
  if (patch.description !== undefined) opp.description = patch.description.trim();
  if (patch.eligibility !== undefined) opp.eligibility = patch.eligibility.trim();
  if (patch.deadline !== undefined) opp.deadline = patch.deadline.trim();
  if (patch.timezone !== undefined) opp.timezone = patch.timezone.trim();
  if (patch.location !== undefined) opp.location = patch.location.trim();
  if (patch.country !== undefined) opp.country = patch.country.trim();
  if (patch.benefits !== undefined) opp.benefits = patch.benefits.trim();
  if (patch.applicationUrl !== undefined) {
    opp.applicationUrl = validateExternalUrl(patch.applicationUrl);
  }
  if (patch.sourceUrl !== undefined) {
    opp.sourceUrl = validateExternalUrl(patch.sourceUrl);
  }
  if (patch.verificationStatus !== undefined) {
    opp.verificationStatus = patch.verificationStatus;
    if (patch.verificationStatus === 'UNVERIFIED') {
      opp.publicationStatus = 'internal_only';
    }
  }
  if (patch.verificationExplanation !== undefined) {
    opp.verificationExplanation = patch.verificationExplanation.trim();
  }
  if (patch.publicationStatus !== undefined) {
    // Enforce core policy: UNVERIFIED cannot be published publicly
    if (opp.verificationStatus === 'UNVERIFIED' && patch.publicationStatus === 'published') {
      opp.publicationStatus = 'internal_only';
    } else {
      opp.publicationStatus = patch.publicationStatus;
    }
  }
  if (patch.flaggedSuspicious !== undefined) {
    opp.flaggedSuspicious = patch.flaggedSuspicious;
    if (patch.flaggedSuspicious) {
      opp.verificationStatus = 'UNVERIFIED';
      opp.publicationStatus = 'internal_only';
    }
  }

  opp.expiryStatus = computeExpiryStatus(opp.deadline, opp.timezone);
  opp.updatedAt = new Date().toISOString();

  scope.activityLogs.unshift({
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    actor: session.displayName,
    action: `Updated listing (${opp.verificationStatus} / ${opp.publicationStatus})`,
    target: opp.title,
    timestamp: new Date().toISOString(),
  });

  if (!scope.isSandbox) saveDatabase();
  return opp;
}

export function adminDeleteOpportunity(id: string, session: UserSession): boolean {
  const scope = getScopedCollections(session);
  const idx = scope.opportunities.findIndex((o) => o.id === id);
  if (idx === -1) return false;
  const [removed] = scope.opportunities.splice(idx, 1);
  scope.activityLogs.unshift({
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    actor: session.displayName,
    action: 'Removed inaccurate listing',
    target: removed.title,
    timestamp: new Date().toISOString(),
  });
  if (!scope.isSandbox) saveDatabase();
  return true;
}

export function adminResolveReport(
  reportId: string,
  status: 'reviewed' | 'resolved',
  session: UserSession
): UserReport | null {
  const scope = getScopedCollections(session);
  const rep = scope.reports.find((r) => r.id === reportId);
  if (!rep) return null;
  rep.status = status;
  scope.activityLogs.unshift({
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    actor: session.displayName,
    action: `Marked user report ${status}`,
    target: rep.opportunityTitle,
    timestamp: new Date().toISOString(),
  });
  if (!scope.isSandbox) saveDatabase();
  return rep;
}

export function getChallenges() {
  return MOTIVA_CHALLENGES;
}
