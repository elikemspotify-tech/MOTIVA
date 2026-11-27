export type Discipline =
  | 'Graphic Design'
  | 'Illustration'
  | 'Photography'
  | 'Film & Video'
  | 'Music & Sound'
  | 'Writing & Literature'
  | 'Content Creation'
  | 'Software & Creative Tech'
  | 'Animation'
  | 'Fashion & Textiles'
  | 'Visual Arts'
  | 'Entrepreneurship'
  | 'Multidisciplinary';

export type OpportunityCategory =
  | 'Internships'
  | 'Scholarships'
  | 'Grants'
  | 'Fellowships'
  | 'Competitions'
  | 'Creative Open Calls'
  | 'Residencies'
  | 'Training Programmes'
  | 'Workshops'
  | 'Accelerators'
  | 'Entrepreneurship Support'
  | 'Mentorship'
  | 'Awards'
  | 'Other';

export type VerificationStatus = 'VERIFIED' | 'VERIFIABLE' | 'UNVERIFIED';
export type PublicationStatus = 'published' | 'internal_only' | 'archived';
export type ExpiryStatus = 'active' | 'closing_soon' | 'expired';
export type RemoteStatus = 'Remote' | 'In-Person' | 'Hybrid' | 'Not specified';
export type ExperienceLevel =
  | 'Emerging / Entry'
  | 'Early Career'
  | 'Mid-Career'
  | 'All Levels'
  | 'Not specified';

export interface SupportingSource {
  id: string;
  sourceName: string;
  sourceUrl: string | null;
  sourceType:
    | 'Official Website'
    | 'University'
    | 'Foundation'
    | 'NGO'
    | 'Embassy / International'
    | 'Creative Institution'
    | 'Industry / Company'
    | 'Government / Public'
    | 'Official Newsletter'
    | 'Traceable Social'
    | 'Community Submission'
    | 'Demo Sample';
  evidenceSummary: string;
  checkedAt: string;
}

export interface Opportunity {
  id: string;
  title: string;
  organisation: string;
  category: OpportunityCategory;
  discipline: Discipline;
  eligibleDisciplines: string[];
  description: string;
  eligibility: string;
  qualifications: string;
  experience: ExperienceLevel;
  ageRequirement: string;
  educationRequirement: string;
  benefits: string;
  applicationInstructions: string;
  location: string;
  country: string;
  eligibleCountries: string[];
  remoteStatus: RemoteStatus;
  deadline: string; // YYYY-MM-DD or 'Rolling' or 'Not specified'
  timezone: string; // e.g., 'Africa/Accra'
  applicationUrl: string | null;
  sourceUrl: string | null;
  officialSourceName: string;
  supportingSources: SupportingSource[];
  verificationStatus: VerificationStatus;
  verificationExplanation: string;
  missingInfo: string[];
  conflictingInfo: string[];
  publicationStatus: PublicationStatus;
  discoveredAt: string;
  lastCheckedAt: string;
  nextCheckAt: string;
  expiryStatus: ExpiryStatus;
  isDemoData: boolean;
  demoLabel?: string;
  flaggedSuspicious?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreativeDNA {
  displayName: string;
  interests: Discipline[];
  skills: string[];
  experienceLevel: ExperienceLevel;
  country: string;
  location: string;
  goals: string[];
  desiredOpportunityTypes: OpportunityCategory[];
  preferredFormat: 'Remote' | 'In-Person' | 'Hybrid' | 'Any';
  updatedAt: string;
}

export interface PlaygroundChallenge {
  id: string;
  title: string;
  discipline: Discipline;
  brief: string;
  duration: string;
  suggestedTools: string[];
  creativeObjective: string;
  steps: string[];
  checklist: string[];
  isMotivaOriginal: true;
}

export interface ChallengeProgress {
  challengeId: string;
  completedChecklistIndices: number[];
  status: 'not_started' | 'in_progress' | 'completed';
  personalNotes: string;
  updatedAt: string;
}

export interface UserReport {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  reason:
    | 'Broken or suspicious link'
    | 'Expired or closed early'
    | 'Inaccurate eligibility or deadline'
    | 'Duplicate listing'
    | 'Potential scam or impersonation';
  description: string;
  createdAt: string;
  status: 'open' | 'reviewed' | 'resolved';
}

export interface ActivityLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

export type SessionRole =
  | 'guest'
  | 'demo_user'
  | 'demo_admin'
  | 'admin'
  | 'local_creator'
  | 'google_user';

export interface UserSession {
  token: string;
  userId: string;
  role: SessionRole;
  isDemo: boolean;
  displayName: string;
  email?: string;
  photoUrl?: string;
  authProvider?: 'google' | 'demo' | 'local' | 'admin';
  creativeDNA: CreativeDNA | null;
  bookmarks: string[];
  recentlyViewed: string[];
  playgroundProgress: Record<string, ChallengeProgress>;
}

export interface OpportunityFilters {
  q?: string;
  discipline?: string;
  category?: string;
  country?: string;
  region?: string;
  remoteStatus?: string;
  experience?: string;
  education?: string;
  eligibility?: string;
  reliability?: string;
  deadlineWindow?: 'all' | 'closing_soon' | 'this_month' | 'rolling';
  sort?: 'recently_published' | 'closing_soon' | 'recently_checked' | 'recently_discovered';
  includeExpired?: boolean;
}

export interface MatchmakerResult {
  opportunityId: string;
  opportunityTitle: string;
  organisation: string;
  verificationStatus: VerificationStatus;
  topicalRelevance: 'Strong Fit' | 'Aligned' | 'Exploratory';
  whyRelevant: string;
  matchingSkillsOrInterests: string[];
  satisfiedEligibility: string[];
  unknownRequirements: string[];
  unmetConditions: string[];
  preparationSteps: string[];
}

export interface RadarDiscoveryResponse {
  queryUsed: string;
  discoveredCount: number;
  publishedCount: number;
  heldInternalCount: number;
  mergedDuplicatesCount: number;
  groundingUrls: { title: string; uri: string }[];
  results: {
    opportunity: Opportunity;
    disposition: 'published' | 'internal_only' | 'merged_duplicate' | 'expired';
  }[];
}
