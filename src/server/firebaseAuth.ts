import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache | null = null;
let cachedBundledProjectId: string | null | undefined;

function cleanEnvValue(val: string | undefined): string | null {
  if (!val) return null;
  const cleaned = val.trim().replace(/^["']|["']$/g, '').trim();
  return cleaned || null;
}

function readProjectIdFromJsonEnv(val: string | undefined, key: 'projectId' | 'project_id'): string | null {
  const cleaned = cleanEnvValue(val);
  if (!cleaned || !cleaned.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    const candidate = parsed[key];
    return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : null;
  } catch {
    return null;
  }
}

function readBundledFirebaseProjectId(): string | null {
  if (cachedBundledProjectId !== undefined) {
    return cachedBundledProjectId;
  }

  // Try direct URL resolution first (traceable by Vercel NFT) then cwd fallback
  try {
    const urlPath = new URL('../../firebase-applet-config.json', import.meta.url);
    if (fs.existsSync(urlPath)) {
      const parsed = JSON.parse(fs.readFileSync(urlPath, 'utf-8')) as { projectId?: unknown };
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        cachedBundledProjectId = parsed.projectId.trim();
        return cachedBundledProjectId;
      }
    }
  } catch {
    // Fall through to cwd path
  }

  try {
    const cwdPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cwdPath)) {
      const parsed = JSON.parse(fs.readFileSync(cwdPath, 'utf-8')) as { projectId?: unknown };
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        cachedBundledProjectId = parsed.projectId.trim();
        return cachedBundledProjectId;
      }
    }
  } catch {
    // Ignore unreadable or missing config file
  }

  cachedBundledProjectId = null;
  return null;
}

export interface FirebaseServerConfigStatus {
  projectId: string | null;
  envMismatch: boolean;
}

export function getFirebaseServerConfigStatus(): FirebaseServerConfigStatus {
  const explicitServerProjectId = cleanEnvValue(process.env.FIREBASE_PROJECT_ID);
  const viteProjectId = cleanEnvValue(process.env.VITE_FIREBASE_PROJECT_ID);
  const nextPublicProjectId = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  const firebaseConfigProjectId = readProjectIdFromJsonEnv(process.env.FIREBASE_CONFIG, 'projectId');
  const serviceAccountProjectId = readProjectIdFromJsonEnv(
    process.env.FIREBASE_SERVICE_ACCOUNT_KEY,
    'project_id'
  );
  const bundledProjectId = readBundledFirebaseProjectId();

  const envMismatch = Boolean(
    explicitServerProjectId && viteProjectId && explicitServerProjectId !== viteProjectId
  );

  const projectId =
    explicitServerProjectId ||
    viteProjectId ||
    nextPublicProjectId ||
    serviceAccountProjectId ||
    firebaseConfigProjectId ||
    bundledProjectId;

  return { projectId, envMismatch };
}

export function getFirebaseProjectId(): string | null {
  return getFirebaseServerConfigStatus().projectId;
}

export function isFirebaseServerConfigured(): boolean {
  return Boolean(getFirebaseProjectId());
}

async function fetchGoogleCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Unable to fetch Google Firebase public signing keys.');
  }

  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  certCache = {
    certs,
    expiresAt: now + Math.max(60, maxAgeSec) * 1000,
  };
  return certs;
}

interface JwtHeader {
  alg?: unknown;
  kid?: unknown;
}

interface FirebaseJwtPayload {
  iss?: unknown;
  aud?: unknown;
  sub?: unknown;
  auth_time?: unknown;
  iat?: unknown;
  exp?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  picture?: unknown;
  firebase?: {
    sign_in_provider?: unknown;
  };
}

export interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  displayName: string;
  photoUrl?: string;
  providerId?: string;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const raw = Buffer.from(segment, 'base64url').toString('utf-8');
  return JSON.parse(raw) as T;
}

function sanitizeProjectIdForDisplay(val: unknown): string {
  if (typeof val !== 'string') return 'unknown';
  return val.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 80) || 'unknown';
}

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser> {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new Error(
      'Firebase project ID is not configured on the server (set FIREBASE_PROJECT_ID).'
    );
  }

  if (typeof idToken !== 'string' || idToken.length === 0 || idToken.length > 16384) {
    throw new Error('Invalid Firebase ID token.');
  }

  const parts = idToken.split('.');
  if (parts.length !== 3 || parts.some((p) => !p)) {
    throw new Error('Malformed Firebase ID token.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: JwtHeader;
  let payload: FirebaseJwtPayload;
  try {
    header = decodeBase64UrlJson<JwtHeader>(headerB64);
    payload = decodeBase64UrlJson<FirebaseJwtPayload>(payloadB64);
  } catch {
    throw new Error('Invalid Firebase ID token encoding.');
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Unsupported Firebase token signature algorithm.');
  }

  let certs = await fetchGoogleCerts(false);
  let pem = certs[header.kid];
  if (!pem) {
    certs = await fetchGoogleCerts(true);
    pem = certs[header.kid];
  }
  if (!pem) {
    throw new Error('Firebase signing key was not recognized.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signature = Buffer.from(signatureB64, 'base64url');
  const signatureValid = verifier.verify(pem, signature);
  if (!signatureValid) {
    throw new Error('Invalid Firebase ID token signature.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec - 30) {
    throw new Error('Firebase session has expired. Please sign in again.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Firebase token issued-at timestamp is invalid.');
  }
  if (typeof payload.auth_time !== 'number' || payload.auth_time > nowSec + 300) {
    throw new Error('Firebase authentication timestamp is invalid.');
  }
  if (payload.aud !== projectId) {
    const tokenAudience = sanitizeProjectIdForDisplay(payload.aud);
    throw new Error(
      `Firebase token audience (${tokenAudience}) does not match this MOTIVA project (${projectId}). Ensure FIREBASE_PROJECT_ID and VITE_FIREBASE_PROJECT_ID match.`
    );
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error(
      `Firebase token issuer does not match this MOTIVA project (${projectId}).`
    );
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) {
    throw new Error('Firebase token subject is missing.');
  }

  const email = typeof payload.email === 'string' && payload.email ? payload.email : undefined;
  const fallbackName = email ? email.split('@')[0] : 'MOTIVA Creator';
  const displayName =
    typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : fallbackName;
  const photoUrl =
    typeof payload.picture === 'string' && payload.picture.startsWith('https://')
      ? payload.picture
      : undefined;
  const providerId =
    typeof payload.firebase?.sign_in_provider === 'string'
      ? payload.firebase.sign_in_provider
      : undefined;

  return {
    uid: payload.sub,
    email,
    emailVerified: Boolean(payload.email_verified),
    displayName,
    photoUrl,
    providerId,
  };
}
