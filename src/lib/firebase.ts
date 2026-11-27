import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
}

function cleanEnv(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val.trim().replace(/^["']|["']$/g, '').trim();
}

// Optional local/AI Studio config bundled safely without breaking builds if omitted on Vercel
const configModules = import.meta.glob<{ default?: Partial<FirebaseWebConfig> }>(
  '/firebase-applet-config.json',
  { eager: true }
);
const bundledConfig = configModules['/firebase-applet-config.json']?.default || {};

const envApiKey = cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY);
const envAuthDomain = cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
const envProjectId = cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID);
const envAppId = cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID);
const envStorageBucket = cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET);
const envMessagingSenderId = cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID);
const envMeasurementId = cleanEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID);

const hasAllEnvCore = Boolean(envApiKey && envAuthDomain && envProjectId && envAppId);
const hasAnyEnvCore = Boolean(envApiKey || envAuthDomain || envProjectId || envAppId);

let resolvedConfig: FirebaseWebConfig;
let configError: string | null = null;

if (hasAllEnvCore) {
  // Full VITE_FIREBASE_* override: never mix fields with firebase-applet-config.json
  resolvedConfig = {
    apiKey: envApiKey,
    authDomain: envAuthDomain,
    projectId: envProjectId,
    appId: envAppId,
    storageBucket: envStorageBucket || undefined,
    messagingSenderId: envMessagingSenderId || undefined,
    measurementId: envMeasurementId || undefined,
  };
} else if (hasAnyEnvCore) {
  // Partial VITE_FIREBASE_* vars: only merge with bundledConfig if they target the same project
  const bundledProjectId = cleanEnv(bundledConfig.projectId);
  const bundledAuthDomain = cleanEnv(bundledConfig.authDomain);
  const bundledApiKey = cleanEnv(bundledConfig.apiKey);
  const bundledAppId = cleanEnv(bundledConfig.appId);

  const conflictsWithBundled =
    (envProjectId && bundledProjectId && envProjectId !== bundledProjectId) ||
    (envAuthDomain && bundledAuthDomain && envAuthDomain !== bundledAuthDomain) ||
    (envApiKey && bundledApiKey && envApiKey !== bundledApiKey) ||
    (envAppId && bundledAppId && envAppId !== bundledAppId);

  if (conflictsWithBundled || !bundledProjectId) {
    configError =
      'Incomplete VITE_FIREBASE_* configuration: set all of VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, and VITE_FIREBASE_APP_ID for the same Firebase project.';
    resolvedConfig = {
      apiKey: envApiKey,
      authDomain: envAuthDomain,
      projectId: envProjectId,
      appId: envAppId,
    };
  } else {
    resolvedConfig = {
      apiKey: bundledApiKey,
      authDomain: bundledAuthDomain,
      projectId: bundledProjectId,
      appId: bundledAppId,
      storageBucket: envStorageBucket || cleanEnv(bundledConfig.storageBucket) || undefined,
      messagingSenderId:
        envMessagingSenderId || cleanEnv(bundledConfig.messagingSenderId) || undefined,
      measurementId: envMeasurementId || cleanEnv(bundledConfig.measurementId) || undefined,
    };
  }
} else {
  resolvedConfig = {
    apiKey: cleanEnv(bundledConfig.apiKey),
    authDomain: cleanEnv(bundledConfig.authDomain),
    projectId: cleanEnv(bundledConfig.projectId),
    appId: cleanEnv(bundledConfig.appId),
    storageBucket: cleanEnv(bundledConfig.storageBucket) || undefined,
    messagingSenderId: cleanEnv(bundledConfig.messagingSenderId) || undefined,
    measurementId: cleanEnv(bundledConfig.measurementId) || undefined,
  };
}

export const frontendFirebaseProjectId: string | null = resolvedConfig.projectId || null;
export const firebaseConfigError: string | null = configError;

export const isFirebaseConfigured = Boolean(
  !configError &&
    resolvedConfig.apiKey &&
    resolvedConfig.authDomain &&
    resolvedConfig.projectId &&
    resolvedConfig.appId
);

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;

if (isFirebaseConfigured) {
  firebaseApp = getApps().length > 0 ? getApp() : initializeApp(resolvedConfig);
  firebaseAuth = getAuth(firebaseApp);
}

export { firebaseApp, firebaseAuth };

function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before completing.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in popup is already open. Please close it and try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Firebase Google Sign-In yet. Add this hostname in Firebase Console -> Authentication -> Settings -> Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not enabled for this Firebase project.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Google Authentication. Check your connection and try again.';
    case 'auth/invalid-api-key':
      return 'Firebase API key is invalid or missing. Check your Firebase Web configuration.';
    default:
      return err instanceof Error && err.message
        ? err.message
        : 'Google sign-in failed. Please try again.';
  }
}

export async function signInWithGooglePopup(): Promise<{ idToken: string; user: User }> {
  if (!firebaseAuth) {
    throw new Error(
      configError ||
        'Firebase Google Sign-In is not configured in this environment. Set VITE_FIREBASE_* environment variables or include firebase-applet-config.json.'
    );
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const credential = await signInWithPopup(firebaseAuth, provider);
    const idToken = await credential.user.getIdToken();
    return { idToken, user: credential.user };
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function signOutFirebase(): Promise<void> {
  if (!firebaseAuth) return;
  try {
    if (firebaseAuth.currentUser) {
      await signOut(firebaseAuth);
    }
  } catch {
    // Non-fatal: MOTIVA memory session is always cleared alongside Firebase sign-out
  }
}

export function subscribeToFirebaseAuth(callback: (user: User | null) => void): () => void {
  if (!firebaseAuth) return () => {};
  return onAuthStateChanged(firebaseAuth, callback);
}
