import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User as FirebaseUser,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/drive.appdata'] as const;

export interface GoogleUser {
  email: string;
  name: string;
  picture: string | null;
  sub: string;
}

const GOOGLE_USER_PROFILE_KEY = 'kigo_google_user_profile_v1';

// Keep OAuth access token strictly in memory (never in localStorage or sessionStorage).
let cachedAccessToken: string | null = null;
let cachedUser: GoogleUser | null = loadStoredGoogleProfile();
let nativeInitialized = false;
let isSigningIn = false;

function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

const firebaseApp = !isNativePlatform()
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;

function createGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

function getGoogleClientId(): string {
  const fromEnv = (import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || '').trim();
  const fromConfig = String(
    (firebaseConfig as { oAuthClientId?: string }).oAuthClientId || ''
  ).trim();
  return fromEnv || fromConfig;
}

function mapFirebaseUser(user: FirebaseUser): GoogleUser | null {
  const email = (user.email || '').trim().toLowerCase();
  if (!email) return null;
  return {
    email,
    name: user.displayName || email.split('@')[0],
    picture: user.photoURL || null,
    sub: user.uid || email,
  };
}

function loadStoredGoogleProfile(): GoogleUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GOOGLE_USER_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === 'string' && parsed.email.includes('@')) {
      return {
        email: parsed.email.toLowerCase(),
        name: String(parsed.name || parsed.email.split('@')[0]),
        picture: typeof parsed.picture === 'string' ? parsed.picture : null,
        sub: String(parsed.sub || parsed.email),
      };
    }
  } catch {
    // ignore invalid cache
  }
  return null;
}

function saveStoredGoogleProfile(user: GoogleUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!user) {
      window.localStorage.removeItem(GOOGLE_USER_PROFILE_KEY);
    } else {
      window.localStorage.setItem(GOOGLE_USER_PROFILE_KEY, JSON.stringify(user));
    }
  } catch {
    // ignore storage quota errors
  }
}

async function ensureNativeGoogleInitialized(): Promise<void> {
  if (nativeInitialized) return;
  const webClientId = getGoogleClientId();
  if (!webClientId) {
    throw new Error('Identifiant client Google manquant.');
  }
  await SocialLogin.initialize({
    google: {
      webClientId,
      mode: 'online',
    },
  });
  nativeInitialized = true;
}

async function fetchGoogleUserInfo(accessToken: string): Promise<GoogleUser> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    throw new Error('Impossible de récupérer les informations du compte Google.');
  }
  const data = await res.json();
  const email = String(data?.email || '').trim().toLowerCase();
  if (!email) {
    throw new Error('Adresse e-mail Google introuvable.');
  }
  return {
    email,
    name: String(data?.name || data?.given_name || email.split('@')[0]),
    picture: typeof data?.picture === 'string' ? data.picture : null,
    sub: String(data?.sub || email),
  };
}

export function initGoogleAuth(
  onAuthSuccess?: (user: GoogleUser, accessToken: string) => void,
  onNeedsAuth?: (user: GoogleUser | null) => void
): () => void {
  let cancelled = false;

  if (!isNativePlatform() && firebaseAuth) {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (fbUser) => {
      if (cancelled) return;
      if (fbUser) {
        const mapped = mapFirebaseUser(fbUser) || cachedUser;
        if (mapped) {
          cachedUser = mapped;
          saveStoredGoogleProfile(mapped);
        }
        if (mapped && cachedAccessToken) {
          onAuthSuccess?.(mapped, cachedAccessToken);
        } else if (!isSigningIn) {
          cachedAccessToken = null;
          onNeedsAuth?.(mapped);
        }
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        cachedUser = null;
        saveStoredGoogleProfile(null);
        onNeedsAuth?.(null);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }

  const user = cachedUser;
  if (user && cachedAccessToken) {
    onAuthSuccess?.(user, cachedAccessToken);
  } else {
    onNeedsAuth?.(user);
    if (user && isNativePlatform()) {
      void (async () => {
        try {
          await ensureNativeGoogleInitialized();
          const authCode = await SocialLogin.getAuthorizationCode({ provider: 'google' });
          if (!cancelled && authCode?.accessToken) {
            cachedAccessToken = authCode.accessToken;
            onAuthSuccess?.(user, authCode.accessToken);
          }
        } catch {
          // User needs to tap Continue with Google when token is missing or expired
        }
      })();
    }
  }

  return () => {
    cancelled = true;
  };
}

async function signInNativeAndroid(): Promise<{ user: GoogleUser; accessToken: string }> {
  await ensureNativeGoogleInitialized();

  let res;
  try {
    res = await SocialLogin.login({
      provider: 'google',
      options: {
        scopes: [...SCOPES],
        style: 'standard',
        filterByAuthorizedAccounts: false,
      },
    });
  } catch (err: any) {
    const rawMsg = String(err?.message || err || '');
    const lower = rawMsg.toLowerCase();
    if (lower.includes('cancel') || lower.includes('user_canceled')) {
      throw new Error('Connexion Google annulée.');
    }
    throw new Error(rawMsg || 'Connexion Google impossible sur cet appareil.');
  }

  if (res.result.responseType !== 'online') {
    throw new Error("Réponse Google inattendue lors de l'authentification.");
  }

  let accessToken = res.result.accessToken?.token || '';
  if (!accessToken) {
    try {
      const authCode = await SocialLogin.getAuthorizationCode({ provider: 'google' });
      if (authCode?.accessToken) {
        accessToken = authCode.accessToken;
      }
    } catch {
      // handled below if still missing
    }
  }

  if (!accessToken) {
    throw new Error("Impossible d'obtenir l'accès à Google Drive.");
  }

  const profile = res.result.profile;
  let mapped: GoogleUser;
  if (profile?.email) {
    const email = profile.email.trim().toLowerCase();
    mapped = {
      email,
      name: profile.name || profile.givenName || email.split('@')[0],
      picture: profile.imageUrl || null,
      sub: profile.id || email,
    };
  } else {
    mapped = await fetchGoogleUserInfo(accessToken);
  }

  cachedAccessToken = accessToken;
  cachedUser = mapped;
  saveStoredGoogleProfile(mapped);
  return { user: mapped, accessToken };
}

async function signInWebGoogle(): Promise<{ user: GoogleUser; accessToken: string }> {
  if (!firebaseAuth) {
    throw new Error('Service de connexion Google indisponible dans ce navigateur.');
  }

  isSigningIn = true;
  try {
    const provider = createGoogleProvider();
    const result = await signInWithPopup(firebaseAuth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken || '';

    if (!accessToken) {
      throw new Error("Impossible d'obtenir l'accès à Google Drive.");
    }

    const mapped = mapFirebaseUser(result.user) || (await fetchGoogleUserInfo(accessToken));
    cachedAccessToken = accessToken;
    cachedUser = mapped;
    saveStoredGoogleProfile(mapped);
    return { user: mapped, accessToken };
  } catch (err: any) {
    const code = String(err?.code || '');
    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      throw new Error('Connexion Google annulée.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'La fenêtre Google a été bloquée par le navigateur. Autorisez les pop-ups et réessayez.'
      );
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      throw new Error(
        host
          ? `Ce domaine (${host}) n'est pas autorisé pour la connexion Google.`
          : "Ce domaine n'est pas autorisé pour la connexion Google."
      );
    }
    throw new Error(err?.message || 'Connexion Google impossible.');
  } finally {
    isSigningIn = false;
  }
}

export async function signInWithGoogle(): Promise<{ user: GoogleUser; accessToken: string }> {
  if (isNativePlatform()) {
    return signInNativeAndroid();
  }
  return signInWebGoogle();
}

export function getGoogleDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearGoogleDriveToken(): void {
  cachedAccessToken = null;
}

export function getCachedGoogleUser(): GoogleUser | null {
  return cachedUser;
}

export async function signOutFromGoogle(): Promise<void> {
  cachedAccessToken = null;
  cachedUser = null;
  saveStoredGoogleProfile(null);

  if (isNativePlatform()) {
    try {
      await SocialLogin.logout({ provider: 'google' });
    } catch {
      // ignore native logout errors
    }
    return;
  }

  if (firebaseAuth) {
    try {
      await firebaseAuth.signOut();
    } catch {
      // ignore signOut errors
    }
  }
}
