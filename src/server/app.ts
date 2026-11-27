import crypto from 'crypto';
import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import {
  adminDeleteOpportunity,
  adminResolveReport,
  adminUpdateOpportunity,
  computeExpiryStatus,
  createDemoSession,
  createLocalCreatorSession,
  createOrResumeGoogleUserSession,
  createProductionAdminSession,
  createUserReport,
  getAdminOverview,
  getChallenges,
  getOpportunityById,
  getPersistenceMode,
  getSavedOpportunitiesForSession,
  getSessionFromToken,
  listPublicOpportunities,
  recordRecentlyViewed,
  toggleBookmark,
  updateCreativeDNA,
  updatePlaygroundProgress,
  upsertDiscoveredOpportunity,
  validateExternalUrl,
} from './store.js';
import {
  getFirebaseServerConfigStatus,
  verifyFirebaseIdToken,
} from './firebaseAuth.js';
import {
  TARGETED_RADAR_STRATEGIES,
  brainstormChallengeWithGemini,
  coachWithGemini,
  decodeOpportunityWithGemini,
  investigateCommunitySubmission,
  matchOpportunitiesWithGemini,
  recheckOpportunityWithGemini,
  runRadarDiscovery,
} from './geminiService.js';
import type { CreativeDNA, Opportunity, UserSession } from '../types/motiva.js';

dotenv.config();

export const app = express();
app.use(express.json({ limit: '1mb' }));

interface AuthedRequest extends Request {
  session?: UserSession | null;
}

function getReqSession(req: Request): UserSession | null {
  return (req as unknown as AuthedRequest).session ?? null;
}

function attachSession(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  (req as unknown as AuthedRequest).session = getSessionFromToken(token);
  next();
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!getReqSession(req)) {
    res.status(401).json({ error: 'Authentication required. Sign in or enter Demo Mode.' });
    return;
  }
  next();
}

function requireAdminOrDemoAdmin(req: Request, res: Response, next: NextFunction) {
  const session = getReqSession(req);
  if (!session || (session.role !== 'admin' && session.role !== 'demo_admin')) {
    res.status(403).json({
      error: 'Editorial Desk access requires an authenticated editor or Demo Admin session.',
    });
    return;
  }
  next();
}

app.use('/api', attachSession as express.RequestHandler);

// Health & Auth provider status
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    persistenceMode: getPersistenceMode(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/auth/config', (_req, res) => {
  const firebaseStatus = getFirebaseServerConfigStatus();
  res.json({
    googleAuthConfigured: Boolean(firebaseStatus.projectId),
    firebaseProjectId: firebaseStatus.projectId,
    firebaseEnvMismatch: firebaseStatus.envMismatch,
    adminPasscodeConfigured: Boolean(process.env.ADMIN_PASSCODE),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    persistenceMode: getPersistenceMode(),
  });
});

app.get('/api/auth/session', (req: Request, res: Response) => {
  const session = getReqSession(req);
  if (!session) {
    res.json({ authenticated: false, session: null });
    return;
  }
  res.json({ authenticated: true, session });
});

app.post('/api/auth/demo-user', (_req, res) => {
  const session = createDemoSession('demo_user');
  res.json({ session });
});

app.post('/api/auth/demo-admin', (_req, res) => {
  const session = createDemoSession('demo_admin');
  res.json({ session });
});

app.post('/api/auth/local-creator', (req, res) => {
  const dna = req.body?.creativeDNA as CreativeDNA | undefined;
  const session = createLocalCreatorSession(dna);
  res.json({ session });
});

app.post('/api/auth/firebase', async (req, res) => {
  const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
  if (!idToken) {
    res.status(400).json({ error: 'Firebase ID token is required.' });
    return;
  }
  try {
    const verified = await verifyFirebaseIdToken(idToken);
    const session = createOrResumeGoogleUserSession({
      uid: verified.uid,
      email: verified.email,
      displayName: verified.displayName,
      photoUrl: verified.photoUrl,
    });
    res.json({ session });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Firebase authentication failed.';
    const status = message.includes('not configured') ? 503 : 401;
    res.status(status).json({ error: message });
  }
});

app.post('/api/auth/admin-login', (req, res) => {
  const expected = process.env.ADMIN_PASSCODE;
  if (!expected) {
    res.status(503).json({
      error:
        'Production Editorial Desk passcode is not configured (ADMIN_PASSCODE unset). Use Demo Admin to explore the isolated sandbox.',
    });
    return;
  }
  const supplied = String(req.body?.passcode || '');
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(401).json({ error: 'Invalid editorial passcode.' });
    return;
  }
  const session = createProductionAdminSession();
  res.json({ session });
});

// Public Opportunity Discovery
app.get('/api/opportunities', (req, res) => {
  const session = getReqSession(req);
  const items = listPublicOpportunities(
    {
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
      discipline: typeof req.query.discipline === 'string' ? req.query.discipline : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      country: typeof req.query.country === 'string' ? req.query.country : undefined,
      region: typeof req.query.region === 'string' ? req.query.region : undefined,
      remoteStatus: typeof req.query.remoteStatus === 'string' ? req.query.remoteStatus : undefined,
      experience: typeof req.query.experience === 'string' ? req.query.experience : undefined,
      education: typeof req.query.education === 'string' ? req.query.education : undefined,
      eligibility: typeof req.query.eligibility === 'string' ? req.query.eligibility : undefined,
      reliability: typeof req.query.reliability === 'string' ? req.query.reliability : undefined,
      deadlineWindow:
        typeof req.query.deadlineWindow === 'string'
          ? (req.query.deadlineWindow as 'all' | 'closing_soon' | 'this_month' | 'rolling')
          : 'all',
      sort:
        typeof req.query.sort === 'string'
          ? (req.query.sort as
              | 'recently_published'
              | 'closing_soon'
              | 'recently_checked'
              | 'recently_discovered')
          : 'recently_published',
      includeExpired: req.query.includeExpired === 'true',
    },
    session
  );
  res.json({ opportunities: items });
});

app.get('/api/opportunities/:id', (req, res) => {
  const session = getReqSession(req);
  const opp = getOpportunityById(req.params.id, session);
  if (!opp) {
    res.status(404).json({ error: 'Opportunity not found or held internally.' });
    return;
  }
  if (session) {
    recordRecentlyViewed(session, opp.id);
  }
  const allPublic = listPublicOpportunities({}, session);
  const related = allPublic
    .filter((o) => o.id !== opp.id && (o.discipline === opp.discipline || o.category === opp.category))
    .slice(0, 3);

  res.json({ opportunity: opp, related });
});

// Opportunity Decoder (Gemini)
app.post('/api/opportunities/:id/decode', async (req, res) => {
  const session = getReqSession(req);
  const opp = getOpportunityById(req.params.id, session);
  if (!opp) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  try {
    const decoded = await decodeOpportunityWithGemini(opp);
    res.json({ decoded });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to decode opportunity.';
    res.status(500).json({ error: message });
  }
});

// Opportunity Recheck (Gemini)
app.post('/api/opportunities/:id/recheck', async (req, res) => {
  const session = getReqSession(req);
  const opp = getOpportunityById(req.params.id, session);
  if (!opp) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  try {
    const result = await recheckOpportunityWithGemini(opp);
    const nowIso = new Date().toISOString();
    opp.lastCheckedAt = nowIso;
    opp.nextCheckAt = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString();
    if (result.detectedDeadline && /^\d{4}-\d{2}-\d{2}$/.test(result.detectedDeadline)) {
      opp.deadline = result.detectedDeadline;
    }
    if (result.closedEarly) {
      opp.expiryStatus = 'expired';
    } else {
      opp.expiryStatus = computeExpiryStatus(opp.deadline, opp.timezone);
    }
    res.json({ recheck: result, opportunity: opp });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to recheck opportunity.';
    res.status(500).json({ error: message });
  }
});

// Reports
app.post('/api/opportunities/:id/report', (req, res) => {
  const session = getReqSession(req);
  const opp = getOpportunityById(req.params.id, session);
  if (!opp) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  const reason = req.body?.reason;
  const description = String(req.body?.description || '').trim();
  if (!reason || !description) {
    res.status(400).json({ error: 'Please select a reason and describe the issue.' });
    return;
  }
  const report = createUserReport(
    {
      opportunityId: opp.id,
      opportunityTitle: opp.title,
      reason,
      description,
    },
    session
  );
  res.status(201).json({ report });
});

// Gemini Opportunity Radar
app.get('/api/radar/strategies', (_req, res) => {
  res.json({ strategies: TARGETED_RADAR_STRATEGIES });
});

app.post('/api/radar/discover', async (req, res) => {
  const session = getReqSession(req);
  const strategyId = typeof req.body?.strategyId === 'string' ? req.body.strategyId : '';
  const customQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';

  const strategy = TARGETED_RADAR_STRATEGIES.find((s) => s.id === strategyId);
  const queryToRun = customQuery || strategy?.query || TARGETED_RADAR_STRATEGIES[0].query;

  try {
    const { candidates, groundingUrls } = await runRadarDiscovery(queryToRun);
    const results = candidates.map((cand) =>
      upsertDiscoveredOpportunity(cand, session, 'Gemini Opportunity Radar')
    );

    res.json({
      queryUsed: queryToRun,
      discoveredCount: results.length,
      publishedCount: results.filter((r) => r.disposition === 'published').length,
      heldInternalCount: results.filter((r) => r.disposition === 'internal_only').length,
      mergedDuplicatesCount: results.filter((r) => r.disposition === 'merged_duplicate').length,
      groundingUrls,
      results,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini Radar discovery failed.';
    res.status(500).json({ error: message });
  }
});

// Community Opportunity Submission -> goes through Gemini investigation pipeline
app.post('/api/submissions', async (req, res) => {
  const session = getReqSession(req);
  const { title, organisation, description, category, sourceUrl, applicationUrl, deadline, contactInfo } =
    req.body || {};

  if (!title || !organisation || !description) {
    res.status(400).json({ error: 'Title, organisation, and description are required.' });
    return;
  }

  try {
    const investigated = await investigateCommunitySubmission({
      title: String(title),
      organisation: String(organisation),
      description: String(description),
      category: String(category || 'Creative Open Calls'),
      sourceUrl: String(sourceUrl || ''),
      applicationUrl: String(applicationUrl || ''),
      deadline: String(deadline || ''),
      contactInfo: String(contactInfo || ''),
    });

    const outcome = upsertDiscoveredOpportunity(investigated, session, 'Community Submission Pipeline');
    res.status(201).json({
      opportunity: outcome.opportunity,
      disposition: outcome.disposition,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Submission investigation failed.';
    res.status(500).json({ error: message });
  }
});

// Creative DNA, Bookmarks, Saved, Matchmaker, Coach, Playground
app.put('/api/profile/dna', requireAuth as express.RequestHandler, (req, res) => {
  const session = getReqSession(req)!;
  const dna = req.body?.creativeDNA as CreativeDNA;
  if (!dna || !Array.isArray(dna.interests)) {
    res.status(400).json({ error: 'Valid Creative DNA payload required.' });
    return;
  }
  const updated = updateCreativeDNA(session, dna);
  res.json({ session: updated });
});

app.get('/api/profile/saved', requireAuth as express.RequestHandler, (req, res) => {
  const session = getReqSession(req)!;
  const saved = getSavedOpportunitiesForSession(session);
  res.json({ saved });
});

app.post('/api/bookmarks/:opportunityId', requireAuth as express.RequestHandler, (req, res) => {
  const session = getReqSession(req)!;
  const bookmarks = toggleBookmark(session, req.params.opportunityId);
  res.json({ bookmarks });
});

app.post('/api/matchmaker', async (req, res) => {
  const session = getReqSession(req);
  const dna = (req.body?.creativeDNA as CreativeDNA) || session?.creativeDNA;
  if (!dna) {
    res.status(400).json({ error: 'Create your Creative DNA profile first to run Matchmaker.' });
    return;
  }
  const activeOpps = listPublicOpportunities({}, session);
  try {
    const matches = await matchOpportunitiesWithGemini(dna, activeOpps);
    res.json({ matches });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI Matchmaker failed.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/coach', async (req, res) => {
  const session = getReqSession(req);
  const mode = String(req.body?.mode || 'Creative Ideation');
  const userPrompt = String(req.body?.prompt || '').trim();
  const opportunityId = typeof req.body?.opportunityId === 'string' ? req.body.opportunityId : '';

  if (!userPrompt) {
    res.status(400).json({ error: 'Please share what you are working on or preparing.' });
    return;
  }

  const opportunityContext = opportunityId ? getOpportunityById(opportunityId, session) : null;
  try {
    const reply = await coachWithGemini({
      mode,
      userPrompt,
      dna: session?.creativeDNA || null,
      opportunityContext,
    });
    res.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Creative Coach request failed.';
    res.status(500).json({ error: message });
  }
});

// Playground
app.get('/api/playground/challenges', (_req, res) => {
  res.json({ challenges: getChallenges() });
});

app.put(
  '/api/playground/progress/:challengeId',
  requireAuth as express.RequestHandler,
  (req, res) => {
    const session = getReqSession(req)!;
    const progress = updatePlaygroundProgress(session, req.params.challengeId, {
      challengeId: req.params.challengeId,
      completedChecklistIndices: Array.isArray(req.body?.completedChecklistIndices)
        ? req.body.completedChecklistIndices
        : [],
      status: req.body?.status || 'in_progress',
      personalNotes: String(req.body?.personalNotes || ''),
      updatedAt: new Date().toISOString(),
    });
    res.json({ playgroundProgress: progress });
  }
);

app.post('/api/playground/:challengeId/brainstorm', async (req, res) => {
  const session = getReqSession(req);
  const challenge = getChallenges().find((c) => c.id === req.params.challengeId);
  if (!challenge) {
    res.status(404).json({ error: 'Challenge not found.' });
    return;
  }
  try {
    const ideas = await brainstormChallengeWithGemini(
      challenge,
      session?.creativeDNA || null,
      String(req.body?.idea || '')
    );
    res.json({ ideas });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Brainstorm failed.';
    res.status(500).json({ error: message });
  }
});

// Protected Editorial Desk Routes
app.get('/api/admin/overview', requireAdminOrDemoAdmin as express.RequestHandler, (req, res) => {
  const session = getReqSession(req)!;
  res.json(getAdminOverview(session));
});

app.post('/api/admin/opportunities', requireAdminOrDemoAdmin as express.RequestHandler, (req, res) => {
  const session = getReqSession(req)!;
  const body = req.body || {};
  if (!body.title || !body.organisation) {
    res.status(400).json({ error: 'Title and organisation are required.' });
    return;
  }
  const nowIso = new Date().toISOString();
  const deadline = String(body.deadline || 'Not specified');
  const timezone = String(body.timezone || 'Africa/Accra');
  const verificationStatus =
    body.verificationStatus === 'VERIFIED' ||
    body.verificationStatus === 'VERIFIABLE' ||
    body.verificationStatus === 'UNVERIFIED'
      ? body.verificationStatus
      : 'VERIFIABLE';

  const opp: Opportunity = {
    id: `ed-${crypto.randomUUID().slice(0, 10)}`,
    title: String(body.title).trim(),
    organisation: String(body.organisation).trim(),
    category: body.category || 'Creative Open Calls',
    discipline: body.discipline || 'Multidisciplinary',
    eligibleDisciplines: [body.discipline || 'Multidisciplinary'],
    description: String(body.description || 'Not specified'),
    eligibility: String(body.eligibility || 'Not specified'),
    qualifications: String(body.qualifications || 'Not specified'),
    experience: body.experience || 'Not specified',
    ageRequirement: String(body.ageRequirement || 'Not specified'),
    educationRequirement: String(body.educationRequirement || 'Not specified'),
    benefits: String(body.benefits || 'Not specified'),
    applicationInstructions: String(body.applicationInstructions || 'See official source.'),
    location: String(body.location || 'Not specified'),
    country: String(body.country || 'Ghana'),
    eligibleCountries: [String(body.country || 'Ghana')],
    remoteStatus: body.remoteStatus || 'Not specified',
    deadline,
    timezone,
    applicationUrl: validateExternalUrl(body.applicationUrl),
    sourceUrl: validateExternalUrl(body.sourceUrl),
    officialSourceName: String(body.officialSourceName || body.organisation),
    supportingSources: [
      {
        id: `src-${crypto.randomUUID().slice(0, 8)}`,
        sourceName: String(body.officialSourceName || body.organisation),
        sourceUrl: validateExternalUrl(body.sourceUrl),
        sourceType: 'Official Website',
        evidenceSummary: String(body.verificationExplanation || 'Added via Editorial Desk.'),
        checkedAt: nowIso,
      },
    ],
    verificationStatus,
    verificationExplanation: String(
      body.verificationExplanation || 'Created by editorial supervisor.'
    ),
    missingInfo: [],
    conflictingInfo: [],
    publicationStatus: verificationStatus === 'UNVERIFIED' ? 'internal_only' : 'published',
    discoveredAt: nowIso,
    lastCheckedAt: nowIso,
    nextCheckAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    expiryStatus: computeExpiryStatus(deadline, timezone),
    isDemoData: session.isDemo,
    demoLabel: session.isDemo ? 'DEMO SESSION EDIT' : undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const outcome = upsertDiscoveredOpportunity(opp, session, session.displayName);
  res.status(201).json(outcome);
});

app.patch(
  '/api/admin/opportunities/:id',
  requireAdminOrDemoAdmin as express.RequestHandler,
  (req, res) => {
    const session = getReqSession(req)!;
    const updated = adminUpdateOpportunity(req.params.id, req.body || {}, session);
    if (!updated) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    res.json({ opportunity: updated });
  }
);

app.delete(
  '/api/admin/opportunities/:id',
  requireAdminOrDemoAdmin as express.RequestHandler,
  (req, res) => {
    const session = getReqSession(req)!;
    const deleted = adminDeleteOpportunity(req.params.id, session);
    if (!deleted) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    res.json({ ok: true });
  }
);

app.patch(
  '/api/admin/reports/:id',
  requireAdminOrDemoAdmin as express.RequestHandler,
  (req, res) => {
    const session = (req as AuthedRequest).session!;
    const status = req.body?.status === 'resolved' ? 'resolved' : 'reviewed';
    const updated = adminResolveReport(req.params.id, status, session);
    if (!updated) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    res.json({ report: updated });
  }
);

export default app;
