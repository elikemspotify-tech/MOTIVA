import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  CreativeDNA,
  Discipline,
  ExperienceLevel,
  MatchmakerResult,
  Opportunity,
  OpportunityCategory,
  PlaygroundChallenge,
  RemoteStatus,
  VerificationStatus,
} from '../types/motiva.js';
import { computeExpiryStatus, validateExternalUrl } from './store.js';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets or .env.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export const TARGETED_RADAR_STRATEGIES = [
  {
    id: 'ghana-youth-enterprise',
    label: 'Ghana Youth Creative & Entrepreneurship Funding',
    query:
      'youth entrepreneurship funding grants creative programmes in Ghana Accra 2026 2027 official application',
    focus: 'Ghana & West Africa',
  },
  {
    id: 'africa-design-competitions',
    label: 'Graphic Design & Visual Arts Open Calls (Africa)',
    query:
      'graphic design visual arts competitions open calls accepting African applicants 2026 2027 official website',
    focus: 'Pan-African & Global',
  },
  {
    id: 'photography-grants',
    label: 'Photography Grants & Documentary Fellowships',
    query:
      'photography grants documentary fellowships emerging African photographers 2026 2027 official call',
    focus: 'Africa & International',
  },
  {
    id: 'film-fellowships-africa',
    label: 'Film & Moving Image Fellowships in Africa',
    query:
      'film fellowships screenwriting labs African filmmakers 2026 2027 official announcement',
    focus: 'Africa',
  },
  {
    id: 'international-residencies',
    label: 'International Creative Residencies (Open Globally)',
    query:
      'international artist creative residencies funded open to African applicants 2026 2027',
    focus: 'International',
  },
  {
    id: 'music-dev-programmes',
    label: 'Music & Sound Development Programmes',
    query:
      'music fellowship residency emerging musicians Africa Ghana 2026 2027 official application',
    focus: 'Africa & Remote',
  },
  {
    id: 'remote-african-internships',
    label: 'Remote Creative & Tech Internships Open to Africa',
    query:
      'remote design software creative internships fellowships open to African applicants 2026 2027',
    focus: 'Remote',
  },
  {
    id: 'writing-competitions',
    label: 'Writing & Literature Prizes for Emerging Writers',
    query:
      'writing competitions literary prizes fellowships African writers 2026 2027 official submission',
    focus: 'Africa & International',
  },
  {
    id: 'tech-creative-innovation',
    label: 'Creative Technology & Innovation Grants',
    query:
      'technology creative innovation grants fellowships Africa 2026 2027 official portal',
    focus: 'Pan-African & Remote',
  },
];

const DISCIPLINES: Discipline[] = [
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

const CATEGORIES: OpportunityCategory[] = [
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
  'Other',
];

function sanitizeDiscipline(val: string | undefined): Discipline {
  if (!val) return 'Multidisciplinary';
  const match = DISCIPLINES.find((d) => d.toLowerCase() === val.toLowerCase().trim());
  return match || 'Multidisciplinary';
}

function sanitizeCategory(val: string | undefined): OpportunityCategory {
  if (!val) return 'Creative Open Calls';
  const match = CATEGORIES.find((c) => c.toLowerCase() === val.toLowerCase().trim());
  return match || 'Other';
}

function sanitizeExperience(val: string | undefined): ExperienceLevel {
  const allowed: ExperienceLevel[] = [
    'Emerging / Entry',
    'Early Career',
    'Mid-Career',
    'All Levels',
    'Not specified',
  ];
  if (!val) return 'Not specified';
  const match = allowed.find((e) => e.toLowerCase() === val.toLowerCase().trim());
  return match || 'Not specified';
}

function sanitizeRemoteStatus(val: string | undefined): RemoteStatus {
  const allowed: RemoteStatus[] = ['Remote', 'In-Person', 'Hybrid', 'Not specified'];
  if (!val) return 'Not specified';
  const match = allowed.find((r) => r.toLowerCase() === val.toLowerCase().trim());
  return match || 'Not specified';
}

function sanitizeVerification(val: string | undefined): VerificationStatus {
  if (val === 'VERIFIED' || val === 'VERIFIABLE' || val === 'UNVERIFIED') {
    return val;
  }
  return 'VERIFIABLE';
}

export async function runRadarDiscovery(searchQuery: string): Promise<{
  candidates: Opportunity[];
  groundingUrls: { title: string; uri: string }[];
}> {
  const ai = getGeminiClient();
  const todayIso = new Date().toISOString().slice(0, 10);

  // Step 1: Google Search grounding
  const searchPrompt = `Today's date is ${todayIso}.
Search the live web for real, currently active or upcoming creative opportunities matching:
"${searchQuery}"

Focus on opportunities accessible to creatives in Ghana, across Africa, or open internationally/remotely.
Look for official organisation websites, foundations, universities, embassies, cultural institutions, NGOs, or traceable programmes.
For each opportunity you find, report:
- Exact opportunity title and hosting organisation
- Opportunity type and eligible creative disciplines
- Country/location and remote vs in-person format
- Stated eligibility, age, education, and experience requirements
- Benefits or funding (only if explicitly stated)
- Exact deadline date (or whether rolling/not specified)
- Official announcement URL and application URL found in search results
- Any missing or conflicting details across sources.
Do NOT invent any opportunity, deadline, or URL.`;

  const searchResp = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: searchPrompt,
    config: {
      tools: [{ googleSearch: {} }],
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const searchText = searchResp.text || '';
  const rawChunks =
    searchResp.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const groundingUrls: { title: string; uri: string }[] = [];
  const seenUris = new Set<string>();

  for (const ch of rawChunks) {
    const uri = validateExternalUrl(ch?.web?.uri);
    if (uri && !seenUris.has(uri)) {
      seenUris.add(uri);
      groundingUrls.push({
        title: ch?.web?.title || uri,
        uri,
      });
    }
  }

  if (!searchText.trim()) {
    return { candidates: [], groundingUrls };
  }

  // Step 2: Structured extraction & strict evidence-based classification
  const extractionPrompt = `You are MOTIVA's Evidence & Verification Analyst. Today's date is ${todayIso}.
Extract up to 4 distinct creative opportunities from the Google Search findings below.

STRICT RULES:
1. NEVER invent or guess any opportunity, organisation, deadline, or URL.
2. Only use URLs that appear in the provided Grounded Source URLs list below, or set URL fields to "Not specified" if unavailable.
3. Use "Not specified" whenever a detail cannot be confirmed from the text.
4. Assign verificationStatus strictly by SOURCE QUALITY & PROVENANCE (NOT by how many sites repeat the text):
   - "VERIFIED": Identifiable organisation + authoritative official announcement/portal URL present in grounded sources + consistent eligibility/deadline details.
   - "VERIFIABLE": Credible evidence of a real programme exists, but a key detail (direct application URL, exact deadline, or primary announcement) is missing or has minor conflicts.
   - "UNVERIFIED": Insufficient reliable evidence, untraceable organisation, suspicious link, or unresolvable conflicts.
5. For date-only deadlines, format as YYYY-MM-DD when known; otherwise "Rolling" or "Not specified".
6. Use timezone "Africa/Accra" for Ghanaian listings or appropriate local IANA timezone (default "UTC").

Grounded Source URLs:
${groundingUrls.map((g, i) => `[${i + 1}] ${g.title} -> ${g.uri}`).join('\n') || 'None returned'}

Search Findings:
${searchText}`;

  const structuredResp = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: extractionPrompt,
    config: {
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            organisation: { type: Type.STRING },
            category: { type: Type.STRING },
            discipline: { type: Type.STRING },
            eligibleDisciplines: { type: Type.ARRAY, items: { type: Type.STRING } },
            description: { type: Type.STRING },
            eligibility: { type: Type.STRING },
            qualifications: { type: Type.STRING },
            experience: { type: Type.STRING },
            ageRequirement: { type: Type.STRING },
            educationRequirement: { type: Type.STRING },
            benefits: { type: Type.STRING },
            applicationInstructions: { type: Type.STRING },
            location: { type: Type.STRING },
            country: { type: Type.STRING },
            eligibleCountries: { type: Type.ARRAY, items: { type: Type.STRING } },
            remoteStatus: { type: Type.STRING },
            deadline: { type: Type.STRING },
            timezone: { type: Type.STRING },
            officialSourceName: { type: Type.STRING },
            sourceType: { type: Type.STRING },
            sourceUrl: { type: Type.STRING },
            applicationUrl: { type: Type.STRING },
            verificationStatus: { type: Type.STRING },
            verificationExplanation: { type: Type.STRING },
            evidenceSummary: { type: Type.STRING },
            missingInfo: { type: Type.ARRAY, items: { type: Type.STRING } },
            conflictingInfo: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'title',
            'organisation',
            'category',
            'discipline',
            'description',
            'verificationStatus',
            'verificationExplanation',
          ],
        },
      },
    },
  });

  let parsed: Record<string, unknown>[] = [];
  try {
    parsed = JSON.parse((structuredResp.text || '[]').trim()) as Record<string, unknown>[];
  } catch {
    parsed = [];
  }

  const nowIso = new Date().toISOString();
  const nextCheckIso = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString();
  const allowedUrlSet = new Set(groundingUrls.map((g) => g.uri));

  const candidates: Opportunity[] = [];
  for (const item of parsed) {
    const title = String(item.title || '').trim();
    const organisation = String(item.organisation || '').trim();
    if (!title || !organisation || title.toLowerCase() === 'not specified') continue;

    // Ensure URLs strictly come from validated grounded URLs
    const rawSrc = validateExternalUrl(String(item.sourceUrl || ''));
    const rawApp = validateExternalUrl(String(item.applicationUrl || ''));
    const sourceUrl =
      rawSrc && (allowedUrlSet.size === 0 || allowedUrlSet.has(rawSrc))
        ? rawSrc
        : groundingUrls[0]?.uri || null;
    const applicationUrl =
      rawApp && (allowedUrlSet.size === 0 || allowedUrlSet.has(rawApp))
        ? rawApp
        : sourceUrl;

    let verificationStatus = sanitizeVerification(String(item.verificationStatus || ''));
    // Guardrail: never mark VERIFIED if no grounded source URL exists
    if (verificationStatus === 'VERIFIED' && !sourceUrl) {
      verificationStatus = 'VERIFIABLE';
    }

    const deadline = String(item.deadline || 'Not specified').trim() || 'Not specified';
    const country = String(item.country || 'Not specified').trim() || 'Not specified';
    const timezone =
      String(item.timezone || '').trim() ||
      (country.toLowerCase().includes('ghana') ? 'Africa/Accra' : 'UTC');

    const opp: Opportunity = {
      id: `radar-${crypto.randomUUID().slice(0, 10)}`,
      title,
      organisation,
      category: sanitizeCategory(String(item.category || '')),
      discipline: sanitizeDiscipline(String(item.discipline || '')),
      eligibleDisciplines: Array.isArray(item.eligibleDisciplines)
        ? item.eligibleDisciplines.map(String).slice(0, 6)
        : [sanitizeDiscipline(String(item.discipline || ''))],
      description: String(item.description || 'Not specified'),
      eligibility: String(item.eligibility || 'Not specified'),
      qualifications: String(item.qualifications || 'Not specified'),
      experience: sanitizeExperience(String(item.experience || '')),
      ageRequirement: String(item.ageRequirement || 'Not specified'),
      educationRequirement: String(item.educationRequirement || 'Not specified'),
      benefits: String(item.benefits || 'Not specified'),
      applicationInstructions: String(
        item.applicationInstructions || 'Review the official announcement source for submission instructions.'
      ),
      location: String(item.location || 'Not specified'),
      country,
      eligibleCountries: Array.isArray(item.eligibleCountries)
        ? item.eligibleCountries.map(String).slice(0, 10)
        : [country],
      remoteStatus: sanitizeRemoteStatus(String(item.remoteStatus || '')),
      deadline,
      timezone,
      applicationUrl,
      sourceUrl,
      officialSourceName: String(item.officialSourceName || organisation),
      supportingSources: [
        {
          id: `src-${crypto.randomUUID().slice(0, 8)}`,
          sourceName: String(item.officialSourceName || organisation),
          sourceUrl,
          sourceType: 'Official Website',
          evidenceSummary: String(
            item.evidenceSummary || item.verificationExplanation || 'Discovered via Google Search grounding.'
          ),
          checkedAt: nowIso,
        },
      ],
      verificationStatus,
      verificationExplanation: String(
        item.verificationExplanation || 'Evaluated by Gemini Opportunity Radar.'
      ),
      missingInfo: Array.isArray(item.missingInfo) ? item.missingInfo.map(String) : [],
      conflictingInfo: Array.isArray(item.conflictingInfo) ? item.conflictingInfo.map(String) : [],
      publicationStatus: verificationStatus === 'UNVERIFIED' ? 'internal_only' : 'published',
      discoveredAt: nowIso,
      lastCheckedAt: nowIso,
      nextCheckAt: nextCheckIso,
      expiryStatus: computeExpiryStatus(deadline, timezone),
      isDemoData: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    candidates.push(opp);
  }

  return { candidates, groundingUrls };
}

export async function investigateCommunitySubmission(input: {
  title: string;
  organisation: string;
  description: string;
  category: string;
  sourceUrl: string;
  applicationUrl: string;
  deadline: string;
  contactInfo?: string;
}): Promise<Opportunity> {
  const ai = getGeminiClient();
  const validSource = validateExternalUrl(input.sourceUrl);
  const validApp = validateExternalUrl(input.applicationUrl);

  const prompt = `Investigate this community-submitted creative opportunity using Google Search to check its authenticity, official source, deadline, and eligibility.
Submitted Title: ${input.title}
Submitted Organisation: ${input.organisation}
Submitted Type: ${input.category}
Submitted Description: ${input.description}
Submitted Source URL: ${validSource || 'None provided'}
Submitted Application URL: ${validApp || 'None provided'}
Submitted Deadline: ${input.deadline || 'Not specified'}

Assess whether authoritative external evidence confirms this opportunity, partially supports it, or fails to verify it.`;

  const searchResp = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const chunks = searchResp.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const groundedLinks = chunks
    .map((c) => ({ title: c?.web?.title || '', uri: validateExternalUrl(c?.web?.uri) }))
    .filter((c): c is { title: string; uri: string } => Boolean(c.uri));

  const classifyResp = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Based ONLY on the submitted details and these Google Search verification findings, classify the submission as VERIFIED, VERIFIABLE, or UNVERIFIED.
Never upgrade to VERIFIED without credible independent or official evidence. If evidence is insufficient, classify UNVERIFIED.

Findings:
${searchResp.text || 'No corroborating search results returned.'}

Grounded Links:
${groundedLinks.map((l) => `${l.title}: ${l.uri}`).join('\n') || 'None'}`,
    config: {
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          verificationStatus: { type: Type.STRING },
          verificationExplanation: { type: Type.STRING },
          evidenceSummary: { type: Type.STRING },
          discipline: { type: Type.STRING },
          country: { type: Type.STRING },
          location: { type: Type.STRING },
          remoteStatus: { type: Type.STRING },
          eligibility: { type: Type.STRING },
          missingInfo: { type: Type.ARRAY, items: { type: Type.STRING } },
          conflictingInfo: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['verificationStatus', 'verificationExplanation', 'evidenceSummary'],
      },
    },
  });

  let meta: Record<string, unknown> = {};
  try {
    meta = JSON.parse((classifyResp.text || '{}').trim()) as Record<string, unknown>;
  } catch {
    meta = {};
  }

  let status = sanitizeVerification(String(meta.verificationStatus || 'UNVERIFIED'));
  if (!validSource && groundedLinks.length === 0 && status === 'VERIFIED') {
    status = 'VERIFIABLE';
  }

  const nowIso = new Date().toISOString();
  const deadline = input.deadline?.trim() || 'Not specified';
  const country = String(meta.country || 'Not specified');
  const timezone = country.toLowerCase().includes('ghana') ? 'Africa/Accra' : 'UTC';

  return {
    id: `sub-${crypto.randomUUID().slice(0, 10)}`,
    title: input.title.trim(),
    organisation: input.organisation.trim(),
    category: sanitizeCategory(input.category),
    discipline: sanitizeDiscipline(String(meta.discipline || '')),
    eligibleDisciplines: [sanitizeDiscipline(String(meta.discipline || ''))],
    description: input.description.trim(),
    eligibility: String(meta.eligibility || 'Not specified'),
    qualifications: 'Not specified',
    experience: 'Not specified',
    ageRequirement: 'Not specified',
    educationRequirement: 'Not specified',
    benefits: 'Not specified',
    applicationInstructions: 'Follow the official source or application link provided.',
    location: String(meta.location || 'Not specified'),
    country,
    eligibleCountries: [country],
    remoteStatus: sanitizeRemoteStatus(String(meta.remoteStatus || '')),
    deadline,
    timezone,
    applicationUrl: validApp || validSource || groundedLinks[0]?.uri || null,
    sourceUrl: validSource || groundedLinks[0]?.uri || null,
    officialSourceName: input.organisation.trim(),
    supportingSources: [
      {
        id: `src-${crypto.randomUUID().slice(0, 8)}`,
        sourceName: 'Community Submission + Gemini Check',
        sourceUrl: validSource || groundedLinks[0]?.uri || null,
        sourceType: 'Community Submission',
        evidenceSummary: String(
          meta.evidenceSummary || 'Investigated through MOTIVA submission pipeline.'
        ),
        checkedAt: nowIso,
      },
    ],
    verificationStatus: status,
    verificationExplanation: String(
      meta.verificationExplanation || 'Investigated via community submission pipeline.'
    ),
    missingInfo: Array.isArray(meta.missingInfo) ? meta.missingInfo.map(String) : [],
    conflictingInfo: Array.isArray(meta.conflictingInfo) ? meta.conflictingInfo.map(String) : [],
    publicationStatus: status === 'UNVERIFIED' ? 'internal_only' : 'published',
    discoveredAt: nowIso,
    lastCheckedAt: nowIso,
    nextCheckAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    expiryStatus: computeExpiryStatus(deadline, timezone),
    isDemoData: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function recheckOpportunityWithGemini(opp: Opportunity): Promise<{
  statusNote: string;
  detectedDeadline?: string;
  closedEarly?: boolean;
  updatedExplanation?: string;
}> {
  const ai = getGeminiClient();
  const prompt = `Recheck the current status of this creative opportunity using Google Search:
Title: ${opp.title}
Organisation: ${opp.organisation}
Recorded Deadline: ${opp.deadline}
Source URL: ${opp.sourceUrl || 'Not specified'}
Application URL: ${opp.applicationUrl || 'Not specified'}

Check if the deadline changed, if applications closed early, if the announcement page moved/was removed, or if details remain active.`;

  const resp = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const structured = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Summarize this recheck finding as JSON:
${resp.text || 'No new information found.'}`,
    config: {
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          statusNote: { type: Type.STRING },
          detectedDeadline: { type: Type.STRING },
          closedEarly: { type: Type.BOOLEAN },
          updatedExplanation: { type: Type.STRING },
        },
        required: ['statusNote', 'closedEarly'],
      },
    },
  });

  try {
    return JSON.parse((structured.text || '{}').trim());
  } catch {
    return {
      statusNote: resp.text || 'Recheck completed.',
      closedEarly: false,
    };
  }
}

export async function decodeOpportunityWithGemini(opp: Opportunity): Promise<{
  plainSummary: string;
  whoThisIsFor: string[];
  whatYouNeedToPrepare: string[];
  missingOrUncertain: string[];
  honestCaveat: string;
}> {
  const ai = getGeminiClient();
  const prompt = `You are MOTIVA's Opportunity Decoder.
Explain this opportunity in clear, encouraging, plain English for an emerging creative.

STRICT HONESTY RULES:
- Use ONLY the facts provided in the listing JSON below.
- NEVER invent eligibility rules, prize amounts, deadlines, or application steps that are not stated.
- NEVER guarantee acceptance or claim the reader automatically qualifies.
- Clearly highlight missing or uncertain details.

Listing Data:
${JSON.stringify(
  {
    title: opp.title,
    organisation: opp.organisation,
    category: opp.category,
    discipline: opp.discipline,
    description: opp.description,
    eligibility: opp.eligibility,
    qualifications: opp.qualifications,
    experience: opp.experience,
    ageRequirement: opp.ageRequirement,
    educationRequirement: opp.educationRequirement,
    benefits: opp.benefits,
    applicationInstructions: opp.applicationInstructions,
    deadline: opp.deadline,
    timezone: opp.timezone,
    location: opp.location,
    remoteStatus: opp.remoteStatus,
    verificationStatus: opp.verificationStatus,
    verificationExplanation: opp.verificationExplanation,
    missingInfo: opp.missingInfo,
    conflictingInfo: opp.conflictingInfo,
    isDemoData: opp.isDemoData,
  },
  null,
  2
)}`;

  const resp = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          plainSummary: { type: Type.STRING },
          whoThisIsFor: { type: Type.ARRAY, items: { type: Type.STRING } },
          whatYouNeedToPrepare: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingOrUncertain: { type: Type.ARRAY, items: { type: Type.STRING } },
          honestCaveat: { type: Type.STRING },
        },
        required: [
          'plainSummary',
          'whoThisIsFor',
          'whatYouNeedToPrepare',
          'missingOrUncertain',
          'honestCaveat',
        ],
      },
    },
  });

  return JSON.parse((resp.text || '{}').trim());
}

export async function matchOpportunitiesWithGemini(
  dna: CreativeDNA,
  opportunities: Opportunity[]
): Promise<MatchmakerResult[]> {
  if (opportunities.length === 0) return [];
  const ai = getGeminiClient();

  const compactOpps = opportunities.slice(0, 12).map((o) => ({
    id: o.id,
    title: o.title,
    organisation: o.organisation,
    category: o.category,
    discipline: o.discipline,
    eligibleDisciplines: o.eligibleDisciplines,
    eligibility: o.eligibility,
    ageRequirement: o.ageRequirement,
    educationRequirement: o.educationRequirement,
    experience: o.experience,
    country: o.country,
    eligibleCountries: o.eligibleCountries,
    remoteStatus: o.remoteStatus,
    deadline: o.deadline,
    verificationStatus: o.verificationStatus,
    missingInfo: o.missingInfo,
  }));

  const prompt = `You are MOTIVA's AI Opportunity Matchmaker.
Compare this creator's Creative DNA with the ACTUAL published opportunities in the database.

STRICT RULES:
1. Recommend ONLY opportunities present in the provided list (preserve exact opportunityId).
2. Distinguish topical relevance from actual eligibility.
3. NEVER invent match percentages or numerical scores.
4. NEVER guarantee acceptance.
5. Explicitly list which eligibility conditions appear satisfied, which are unknown/not specified, and which appear unmet.

Creative DNA:
${JSON.stringify(dna, null, 2)}

Actual Published Opportunities:
${JSON.stringify(compactOpps, null, 2)}`;

  const resp = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            opportunityId: { type: Type.STRING },
            topicalRelevance: { type: Type.STRING },
            whyRelevant: { type: Type.STRING },
            matchingSkillsOrInterests: { type: Type.ARRAY, items: { type: Type.STRING } },
            satisfiedEligibility: { type: Type.ARRAY, items: { type: Type.STRING } },
            unknownRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
            unmetConditions: { type: Type.ARRAY, items: { type: Type.STRING } },
            preparationSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'opportunityId',
            'topicalRelevance',
            'whyRelevant',
            'matchingSkillsOrInterests',
            'satisfiedEligibility',
            'unknownRequirements',
            'unmetConditions',
            'preparationSteps',
          ],
        },
      },
    },
  });

  const raw = JSON.parse((resp.text || '[]').trim()) as Array<Record<string, unknown>>;
  const oppMap = new Map(opportunities.map((o) => [o.id, o]));

  const results: MatchmakerResult[] = [];
  for (const r of raw) {
    const opp = oppMap.get(String(r.opportunityId));
    if (!opp) continue;
    const rel = String(r.topicalRelevance || 'Aligned');
    results.push({
      opportunityId: opp.id,
      opportunityTitle: opp.title,
      organisation: opp.organisation,
      verificationStatus: opp.verificationStatus,
      topicalRelevance:
        rel === 'Strong Fit' || rel === 'Aligned' || rel === 'Exploratory' ? rel : 'Aligned',
      whyRelevant: String(r.whyRelevant || ''),
      matchingSkillsOrInterests: Array.isArray(r.matchingSkillsOrInterests)
        ? r.matchingSkillsOrInterests.map(String)
        : [],
      satisfiedEligibility: Array.isArray(r.satisfiedEligibility)
        ? r.satisfiedEligibility.map(String)
        : [],
      unknownRequirements: Array.isArray(r.unknownRequirements)
        ? r.unknownRequirements.map(String)
        : [],
      unmetConditions: Array.isArray(r.unmetConditions) ? r.unmetConditions.map(String) : [],
      preparationSteps: Array.isArray(r.preparationSteps) ? r.preparationSteps.map(String) : [],
    });
  }
  return results;
}

export async function coachWithGemini(input: {
  mode: string;
  userPrompt: string;
  dna: CreativeDNA | null;
  opportunityContext?: Opportunity | null;
}): Promise<string> {
  const ai = getGeminiClient();

  const prompt = `You are MOTIVA's Creative Coach—practical, encouraging, honest, and grounded in contemporary African & global creative practice.
Coaching Focus: ${input.mode}

STRICT INTEGRITY RULES:
- Base drafts, bios, statements, and advice ONLY on information supplied by the user and their Creative DNA below.
- NEVER fabricate awards, degrees, exhibitions, clients, or credentials.
- If key details are missing from the user's input, use clear bracketed placeholders like [insert project title] and ask 1–2 crisp follow-up questions.
- Keep advice actionable and structured.

User Creative DNA:
${input.dna ? JSON.stringify(input.dna, null, 2) : 'No Creative DNA profile created yet.'}

${
  input.opportunityContext
    ? `Target Opportunity Context:\n${JSON.stringify(
        {
          title: input.opportunityContext.title,
          organisation: input.opportunityContext.organisation,
          eligibility: input.opportunityContext.eligibility,
          applicationInstructions: input.opportunityContext.applicationInstructions,
        },
        null,
        2
      )}`
    : ''
}

Creator Request:
${input.userPrompt}`;

  const resp = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  return resp.text || 'Unable to generate coaching response right now.';
}

export async function brainstormChallengeWithGemini(
  challenge: PlaygroundChallenge,
  dna: CreativeDNA | null,
  userIdea: string
): Promise<string> {
  const ai = getGeminiClient();
  const prompt = `You are MOTIVA's Creative Playground collaborator.
Help this creator brainstorm original concepts for the MOTIVA-created practice challenge "${challenge.title}" (${challenge.discipline}).
Note: This is a self-development exercise by MOTIVA (not an external competition or funded prize).

Challenge Brief: ${challenge.brief}
Duration: ${challenge.duration}
Suggested Tools: ${challenge.suggestedTools.join(', ')}

Creator Context:
${dna ? `Interests: ${dna.interests.join(', ')} | Location: ${dna.location}, ${dna.country}` : 'Emerging creator'}

Creator's Starting Thought / Question:
${userIdea || 'Give me 3 concrete, locally grounded concept angles I can execute within the time limit.'}

Offer 3 distinct, practical concept directions, a rapid 30-minute execution plan, and one unexpected constraint to push originality.`;

  const resp = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  return resp.text || 'Unable to brainstorm right now.';
}
