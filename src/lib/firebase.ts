import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

try {
  if (firebaseConfig.apiKey && firebaseConfig.projectId) {
    appInstance = initializeApp(firebaseConfig);
    dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId || undefined);
    authInstance = getAuth(appInstance);
  }
} catch (err) {
  console.warn('Firebase initialization skipped; running in local market mode.', err);
}

export const db = dbInstance;
export const auth = authInstance;
export const isFirebaseConfigured = Boolean(appInstance && dbInstance && authInstance);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
}

export function logFirestoreIssue(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const info: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
  };
  console.warn(`[PetalKart Cloud -> Local fallback] ${operationType} ${path ?? ''}:`, info.error);
  return info;
}

export function formatFriendlyError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('Quota exceeded')) {
    return 'Cloud database quota reached — using live local storage instead.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'This domain is not authorized for Google Sign-In yet. Use Instant Local Sign-In below to explore everything immediately.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Sign-in window was closed before completing.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'Pop-up was blocked by your browser. Please allow pop-ups or use Instant Local Sign-In.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Google Sign-In is disabled in this Firebase project. You can use Instant Local Sign-In instead.';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Cloud permissions rejected this request. Switched seamlessly to your local PetalKart workspace.';
  }
  if (raw.includes('network-request-failed') || raw.includes('offline')) {
    return 'Unable to reach Firebase right now. Working offline with instant local persistence.';
  }
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed.error) return parsed.error;
  } catch {
    // Plain error string
  }
  return raw || 'Something went wrong. Please try again.';
}
