import { SocialLogin } from '@capgo/capacitor-social-login';
import { API_BASE_URL } from './api';

/** ID client OAuth de type "Application Web" (Google Cloud Console). */
export const GOOGLE_WEB_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || '';

const AUTH_STORAGE_KEY = 'kigo_auth_session_v1';
const LOCAL_TOKEN = 'local';

export interface GoogleUser {
  email: string;
  name: string;
  picture: string | null;
  sub: string;
}

export interface AuthSession {
  token: string;
  user: GoogleUser;
  savedAt: number;
}

export function getAuthSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.token && parsed?.user?.email ? parsed : null;
  } catch {
    return null;
  }
}

/** Jeton de session pour le serveur ; null en mode local (aucun serveur configuré). */
export function getAuthToken(): string | null {
  const token = getAuthSession()?.token ?? null;
  return token && token !== LOCAL_TOKEN ? token : null;
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {}
}

function saveAuthSession(session: AuthSession): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {}
}

let initPromise: Promise<void> | null = null;

function ensureInitialized(): Promise<void> {
  if (!GOOGLE_WEB_CLIENT_ID) {
    return Promise.reject(
      new Error("La connexion Google n'est pas configurée (VITE_GOOGLE_WEB_CLIENT_ID manquant).")
    );
  }
  if (!initPromise) {
    initPromise = SocialLogin.initialize({
      google: { webClientId: GOOGLE_WEB_CLIENT_ID },
    }).catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

function decodeIdToken(idToken: string): GoogleUser {
  try {
    const payload = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(payload)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );
    const g = JSON.parse(json);
    if (!g.email || !g.sub) throw new Error('incomplete');
    return {
      email: String(g.email).toLowerCase(),
      name: g.name || String(g.email).split('@')[0],
      picture: g.picture || null,
      sub: g.sub,
    };
  } catch {
    throw new Error('Jeton Google illisible.');
  }
}

/**
 * Ouvre la connexion Google (native sur Android, popup Google sur le web),
 * puis échange l'ID token contre une session Kigo vérifiée par le serveur.
 */
export async function signInWithGoogle(): Promise<AuthSession> {
  await ensureInitialized();

  const res: any = await SocialLogin.login({
    provider: 'google',
    options: {},
  });

  const idToken: string | undefined = res?.result?.idToken;
  if (!idToken) {
    throw new Error('Google n’a renvoyé aucun jeton de connexion.');
  }

  // Pas de serveur configuré : on identifie le compte Google sur l'appareil seulement.
  // La progression reste locale et se synchronisera dès que KIGO_API_BASE_URL sera défini.
  if (!API_BASE_URL) {
    const local = decodeIdToken(idToken);
    const session: AuthSession = { token: LOCAL_TOKEN, user: local, savedAt: Date.now() };
    saveAuthSession(session);
    return session;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.token || !data?.user) {
    throw new Error(data?.error || 'Le serveur Kigo a refusé la connexion Google.');
  }

  const session: AuthSession = { token: data.token, user: data.user, savedAt: Date.now() };
  saveAuthSession(session);
  return session;
}

export async function signOutFromGoogle(): Promise<void> {
  clearAuthSession();
  try {
    if (GOOGLE_WEB_CLIENT_ID) {
      await ensureInitialized();
      await SocialLogin.logout({ provider: 'google' });
    }
  } catch {
    // La session locale est déjà effacée : une erreur plugin n'est pas bloquante.
  }
}
