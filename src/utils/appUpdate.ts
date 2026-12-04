const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export const CURRENT_APP_VERSION: string = (import.meta.env.VITE_APP_VERSION || 'v1.0.0').trim();
export const GITHUB_REPOSITORY: string = (import.meta.env.VITE_GITHUB_REPOSITORY || '').trim();

export interface AppUpdateInfo {
  currentVersion: string;
  latestVersion: string | null;
  hasUpdate: boolean;
  configured: boolean;
  apkUrl: string | null;
  apkName: string | null;
  releaseUrl: string | null;
  releaseNotes: string;
  publishedAt: string | null;
  error?: string;
}

function parseVersionParts(version: string): number[] {
  return version
    .replace(/^v/i, '')
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map((n) => parseInt(n, 10) || 0);
}

export function isNewerVersion(latest: string, current: string): boolean {
  const a = parseVersionParts(latest);
  const b = parseVersionParts(current);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const va = a[i] || 0;
    const vb = b[i] || 0;
    if (va > vb) return true;
    if (va < vb) return false;
  }
  return false;
}

export async function checkForAppUpdate(): Promise<AppUpdateInfo> {
  const baseResult: AppUpdateInfo = {
    currentVersion: CURRENT_APP_VERSION,
    latestVersion: null,
    hasUpdate: false,
    configured: Boolean(GITHUB_REPOSITORY),
    apkUrl: null,
    apkName: null,
    releaseUrl: null,
    releaseNotes: '',
    publishedAt: null,
  };

  try {
    // Try backend proxy first (handles rate limits & CORS cleanly)
    const serverUrl = `${API_BASE_URL}/api/app-update${
      GITHUB_REPOSITORY ? `?repo=${encodeURIComponent(GITHUB_REPOSITORY)}` : ''
    }`;
    const res = await fetch(serverUrl);
    if (res.ok) {
      const data = await res.json();
      if (data.configured && data.latestVersion) {
        return {
          currentVersion: CURRENT_APP_VERSION,
          latestVersion: data.latestVersion,
          hasUpdate: isNewerVersion(data.latestVersion, CURRENT_APP_VERSION),
          configured: true,
          apkUrl: data.apkUrl || null,
          apkName: data.apkName || null,
          releaseUrl: data.htmlUrl || null,
          releaseNotes: data.releaseNotes || '',
          publishedAt: data.publishedAt || null,
        };
      }
      if (!data.configured && !GITHUB_REPOSITORY) {
        return { ...baseResult, configured: false };
      }
    }
  } catch {
    // Fallback to direct GitHub public API if client has internet without server proxy
  }

  if (!GITHUB_REPOSITORY || !GITHUB_REPOSITORY.includes('/')) {
    return baseResult;
  }

  try {
    const ghRes = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!ghRes.ok) {
      return { ...baseResult, configured: true, error: 'Impossible de joindre GitHub pour le moment.' };
    }
    const release = await ghRes.json();
    const latestVersion = release.tag_name || release.name || null;
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const apkAsset =
      assets.find((a: any) => typeof a?.name === 'string' && a.name.toLowerCase().endsWith('.apk')) || null;

    return {
      currentVersion: CURRENT_APP_VERSION,
      latestVersion,
      hasUpdate: latestVersion ? isNewerVersion(latestVersion, CURRENT_APP_VERSION) : false,
      configured: true,
      apkUrl: apkAsset?.browser_download_url || null,
      apkName: apkAsset?.name || null,
      releaseUrl: release.html_url || null,
      releaseNotes: release.body || '',
      publishedAt: release.published_at || null,
    };
  } catch {
    return { ...baseResult, configured: true, error: 'Vérification impossible hors connexion.' };
  }
}
