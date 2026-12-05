import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import oauthClientConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/drive.appdata'] as const;

export interface GoogleUser {
  email: string;
  name: string;
  picture: string | null;
  sub: string;
}

const GOOGLE_USER_PROFILE_KEY = 'kigo_google_user_profile_v1';
const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

// Keep OAuth access token strictly in memory (never in localStorage or sessionStorage).
let cachedAccessToken: string | null = null;
let cachedUser: GoogleUser | null = loadStoredGoogleProfile();
let nativeInitialized = false;
let gisScriptPromise: Promise<void> | null = null;

function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function getGoogleClientId(): string {
  const fromEnv = (import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || '').trim();
  const fromConfig = String(
    (oauthClientConfig as { oAuthClientId?: string }).oAuthClientId || ''
  ).trim();
  return fromEnv || fromConfig;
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

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Environnement navigateur requis.'));
  }
  const win = window as any;
  if (win.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisScriptPromise) {
    return gisScriptPromise;
  }

  gisScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gisScriptPromise = null;
          reject(new Error('Impossible de charger le service de connexion Google.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisScriptPromise = null;
      reject(new Error('Impossible de charger le service de connexion Google.'));
    };
    document.head.appendChild(script);
  });

  return gisScriptPromise;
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
  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error('Identifiant client Google manquant.');
  }

  await loadGoogleIdentityScript();

  const oauth2 = (window as any).google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) {
    throw new Error('Service de connexion Google indisponible dans ce navigateur.');
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    let settled = false;
    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: `openid email profile ${SCOPES.join(' ')}`,
      callback: (response: any) => {
        if (settled) return;
        settled = true;
        if (response?.error) {
          const errCode = String(response.error);
          if (errCode === 'access_denied' || errCode === 'popup_closed') {
            reject(new Error('Connexion Google annulée.'));
            return;
          }
          reject(new Error(response.error_description || 'Connexion Google refusée.'));
          return;
        }
        if (!response?.access_token) {
          reject(new Error("Impossible d'obtenir l'accès à Google Drive."));
          return;
        }
        resolve(String(response.access_token));
      },
      error_callback: (err: any) => {
        if (settled) return;
        settled = true;
        const type = String(err?.type || '');
        if (type === 'popup_closed') {
          reject(new Error('Connexion Google annulée.'));
        } else if (type === 'popup_failed_to_open') {
          reject(
            new Error(
              'La fenêtre Google a été bloquée par le navigateur. Autorisez les pop-ups et réessayez.'
            )
          );
        } else {
          reject(new Error('Connexion Google impossible.'));
        }
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });

  const mapped = await fetchGoogleUserInfo(accessToken);
  cachedAccessToken = accessToken;
  cachedUser = mapped;
  saveStoredGoogleProfile(mapped);
  return { user: mapped, accessToken };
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
  const tokenToRevoke = cachedAccessToken;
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

  if (tokenToRevoke && typeof window !== 'undefined') {
    try {
      const oauth2 = (window as any).google?.accounts?.oauth2;
      oauth2?.revoke?.(tokenToRevoke, () => {});
    } catch {
      // ignore revoke errors
    }
  }
}
