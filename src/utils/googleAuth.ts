import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/drive.appdata'] as const;

export interface GoogleUser {
  email: string;
  name: string;
  picture: string | null;
  sub: string;
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({ prompt: 'select_account' });

let isSigningIn = false;
// Keep OAuth access token strictly in memory (never in localStorage or sessionStorage).
let cachedAccessToken: string | null = null;

function mapFirebaseUser(user: User | null): GoogleUser | null {
  if (!user || !user.email) return null;
  return {
    email: user.email.toLowerCase(),
    name: user.displayName || user.email.split('@')[0],
    picture: user.photoURL || null,
    sub: user.uid,
  };
}

export function initGoogleAuth(
  onAuthSuccess?: (user: GoogleUser, accessToken: string) => void,
  onNeedsAuth?: (user: GoogleUser | null) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    const mapped = mapFirebaseUser(user);
    if (user && mapped) {
      if (cachedAccessToken) {
        onAuthSuccess?.(mapped, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onNeedsAuth?.(mapped);
      }
    } else {
      cachedAccessToken = null;
      onNeedsAuth?.(null);
    }
  });
}

export async function signInWithGoogle(): Promise<{ user: GoogleUser; accessToken: string }> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Impossible d'obtenir l'accès à Google Drive.");
    }
    const mapped = mapFirebaseUser(result.user);
    if (!mapped) {
      throw new Error('Adresse e-mail Google introuvable.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: mapped, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getGoogleDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearGoogleDriveToken(): void {
  cachedAccessToken = null;
}

export function getCachedGoogleUser(): GoogleUser | null {
  return mapFirebaseUser(auth.currentUser);
}

export async function signOutFromGoogle(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}
