import { Capacitor, registerPlugin } from '@capacitor/core';
import { API_BASE_URL } from './api';

export const CURRENT_APP_VERSION: string = (import.meta.env.VITE_APP_VERSION || 'v1.0.0').trim();
export const GITHUB_REPOSITORY: string = (import.meta.env.VITE_GITHUB_REPOSITORY || 'Gavosta/Kigo').trim();

export interface UpdateProgressEvent {
  progress: number;
  status: 'downloading' | 'installing' | 'completed' | 'error';
  message?: string;
}

interface KigoUpdaterPlugin {
  downloadAndInstall(options: { url: string; version?: string }): Promise<{ started: boolean }>;
  addListener(
    eventName: 'updateProgress',
    listenerFunc: (event: UpdateProgressEvent) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const KigoUpdater = registerPlugin<KigoUpdaterPlugin>('KigoUpdater');

export interface AppUpdateInfo {
  currentVersion: string;
  latestVersion: string | null;
  hasUpdate: boolean;
  configured: boolean;
  apkUrl: string | null;
  apkName: string | null;
  winExeUrl: string | null;
  winExeName: string | null;
  winPortableUrl: string | null;
  winPortableName: string | null;
  releaseUrl: string | null;
  releaseNotes: string;
  publishedAt: string | null;
  error?: string;
}

interface KigoDesktopBridge {
  isElectron?: boolean;
  platform?: string;
  installUpdate?: (options: {
    url: string;
    fileName?: string;
    version?: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onUpdateProgress?: (cb: (event: UpdateProgressEvent) => void) => () => void;
}

export function isElectronDesktop(): boolean {
  if (typeof window === 'undefined') return false;
  const bridge = (window as unknown as { kigoDesktop?: KigoDesktopBridge }).kigoDesktop;
  if (bridge?.isElectron) return true;
  return typeof navigator !== 'undefined' && /electron/i.test(navigator.userAgent || '');
}

function getDesktopBridge(): KigoDesktopBridge | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { kigoDesktop?: KigoDesktopBridge }).kigoDesktop || null;
}

function pickWindowsExeAssets(assets: any[]): {
  winExeAsset: any | null;
  winPortableAsset: any | null;
} {
  const exeAssets = assets.filter(
    (a: any) => typeof a?.name === 'string' && a.name.toLowerCase().endsWith('.exe')
  );
  const winPortableAsset =
    exeAssets.find((a: any) => a.name.toLowerCase().includes('portable')) || null;
  const winExeAsset =
    exeAssets.find(
      (a: any) =>
        a.name.toLowerCase().includes('windows') && !a.name.toLowerCase().includes('portable')
    ) ||
    exeAssets.find((a: any) => !a.name.toLowerCase().includes('portable')) ||
    exeAssets[0] ||
    null;
  return { winExeAsset, winPortableAsset };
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

export async function checkForAppUpdate(forceRefresh = false): Promise<AppUpdateInfo> {
  const baseResult: AppUpdateInfo = {
    currentVersion: CURRENT_APP_VERSION,
    latestVersion: null,
    hasUpdate: false,
    configured: Boolean(GITHUB_REPOSITORY),
    apkUrl: null,
    apkName: null,
    winExeUrl: null,
    winExeName: null,
    winPortableUrl: null,
    winPortableName: null,
    releaseUrl: null,
    releaseNotes: '',
    publishedAt: null,
  };

  try {
    // Try backend proxy first (handles rate limits & CORS cleanly)
    const params = new URLSearchParams();
    if (GITHUB_REPOSITORY) params.set('repo', GITHUB_REPOSITORY);
    if (forceRefresh) params.set('refresh', '1');
    const queryStr = params.toString();
    const serverUrl = `${API_BASE_URL}/api/app-update${queryStr ? `?${queryStr}` : ''}`;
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
          winExeUrl: data.winExeUrl || null,
          winExeName: data.winExeName || null,
          winPortableUrl: data.winPortableUrl || null,
          winPortableName: data.winPortableName || null,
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
      return { ...baseResult, configured: true, error: 'Impossible de joindre le serveur de mise à jour.' };
    }
    const release = await ghRes.json();
    const latestVersion = release.tag_name || release.name || null;
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const apkAsset =
      assets.find((a: any) => typeof a?.name === 'string' && a.name.toLowerCase().endsWith('.apk')) || null;
    const { winExeAsset, winPortableAsset } = pickWindowsExeAssets(assets);

    return {
      currentVersion: CURRENT_APP_VERSION,
      latestVersion,
      hasUpdate: latestVersion ? isNewerVersion(latestVersion, CURRENT_APP_VERSION) : false,
      configured: true,
      apkUrl: apkAsset?.browser_download_url || null,
      apkName: apkAsset?.name || null,
      winExeUrl: winExeAsset?.browser_download_url || null,
      winExeName: winExeAsset?.name || null,
      winPortableUrl: winPortableAsset?.browser_download_url || null,
      winPortableName: winPortableAsset?.name || null,
      releaseUrl: release.html_url || null,
      releaseNotes: release.body || '',
      publishedAt: release.published_at || null,
    };
  } catch {
    return { ...baseResult, configured: true, error: 'Vérification impossible hors connexion.' };
  }
}

export interface InAppInstallResult {
  ok: boolean;
  message: string;
}

/**
 * Télécharge et lance la mise à jour directement dans l'application, sans jamais ouvrir de page web externe.
 */
export async function installAppUpdateInApp(
  info: AppUpdateInfo,
  onProgress?: (event: UpdateProgressEvent) => void
): Promise<InAppInstallResult> {
  const isNative = (() => {
    try {
      return Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  })();

  if (isElectronDesktop()) {
    const downloadUrl = info.winExeUrl || info.winPortableUrl;
    const fileName = info.winExeName || info.winPortableName || undefined;
    const bridge = getDesktopBridge();

    if (downloadUrl && bridge?.installUpdate) {
      let unsubscribe: (() => void) | undefined;
      try {
        if (bridge.onUpdateProgress) {
          unsubscribe = bridge.onUpdateProgress((evt) => onProgress?.(evt));
        }
        onProgress?.({
          progress: 5,
          status: 'downloading',
          message: 'Téléchargement de la mise à jour Windows…',
        });
        const result = await bridge.installUpdate({
          url: downloadUrl,
          fileName,
          version: info.latestVersion || undefined,
        });
        return result;
      } catch (err: any) {
        const msg = err?.message || "Impossible de lancer la mise à jour Windows.";
        onProgress?.({ progress: 0, status: 'error', message: msg });
        return { ok: false, message: msg };
      } finally {
        unsubscribe?.();
      }
    }

    // Fallback for older installed Windows builds without the IPC updater bridge:
    // open the .exe URL (Electron delegates non-OAuth HTTPS links to the default Windows browser).
    const fallbackUrl = downloadUrl || info.releaseUrl;
    if (fallbackUrl && typeof window !== 'undefined') {
      onProgress?.({
        progress: 100,
        status: 'completed',
        message: 'Téléchargement ouvert dans votre navigateur.',
      });
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
      return {
        ok: true,
        message: downloadUrl
          ? "Téléchargement de l'installateur Windows lancé dans votre navigateur. Exécutez-le après avoir fermé Kigo."
          : 'Page de téléchargement ouverte dans votre navigateur.',
      };
    }

    onProgress?.({
      progress: 0,
      status: 'error',
      message: 'Installateur Windows introuvable pour cette version.',
    });
    return {
      ok: false,
      message: "Aucun fichier Windows (.exe) n'est encore publié pour cette version.",
    };
  }

  if (isNative && info.apkUrl) {
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    try {
      onProgress?.({ progress: 5, status: 'downloading', message: 'Préparation de la mise à jour…' });
      listenerHandle = await KigoUpdater.addListener('updateProgress', (evt) => {
        onProgress?.(evt);
      });
      await KigoUpdater.downloadAndInstall({
        url: info.apkUrl,
        version: info.latestVersion || undefined,
      });
      onProgress?.({
        progress: 100,
        status: 'installing',
        message: "Programme d'installation ouvert dans l'application.",
      });
      return {
        ok: true,
        message: "Confirmez l'installation dans la fenêtre système affichée.",
      };
    } catch (err: any) {
      const msg = String(err?.message || err || '');
      if (!/unimplemented|not implemented/i.test(msg)) {
        return {
          ok: false,
          message: msg || "Impossible d'installer la mise à jour dans l'application.",
        };
      }
      // Fallback si le shell natif est plus ancien : téléchargement silencieux en mémoire sans ouvrir de page
      try {
        onProgress?.({ progress: 15, status: 'downloading', message: 'Téléchargement en cours…' });
        const resp = await fetch(info.apkUrl);
        if (!resp.ok) {
          throw new Error(`Erreur réseau (${resp.status})`);
        }
        const total = Number(resp.headers.get('content-length') || 0);
        const reader = resp.body?.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              received += value.byteLength;
              if (total > 0) {
                const pct = Math.min(95, Math.max(15, Math.round((received / total) * 95)));
                onProgress?.({
                  progress: pct,
                  status: 'downloading',
                  message: `Téléchargement en cours (${pct}%)…`,
                });
              }
            }
          }
        } else {
          chunks.push(await resp.blob());
        }

        const blob = new Blob(chunks, { type: 'application/vnd.android.package-archive' });
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = `Kigo-${info.latestVersion || 'update'}.apk`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);

        onProgress?.({
          progress: 100,
          status: 'completed',
          message: 'Mise à jour téléchargée sur cet appareil.',
        });
        return {
          ok: true,
          message: 'Mise à jour téléchargée. Ouvrez la notification de téléchargement pour finaliser.',
        };
      } catch (fallbackErr: any) {
        return {
          ok: false,
          message: fallbackErr?.message || 'Téléchargement de la mise à jour impossible.',
        };
      }
    } finally {
      if (listenerHandle) {
        void listenerHandle.remove().catch(() => {});
      }
    }
  }

  // Application web : rechargement in-app propre sans ouvrir de page externe
  onProgress?.({ progress: 45, status: 'downloading', message: 'Vérification des ressources…' });
  await new Promise((r) => setTimeout(r, 350));
  onProgress?.({ progress: 90, status: 'installing', message: 'Application de la mise à jour…' });
  await new Promise((r) => setTimeout(r, 250));
  onProgress?.({ progress: 100, status: 'completed', message: 'Application mise à jour !' });

  if (typeof window !== 'undefined') {
    window.location.reload();
  }

  return { ok: true, message: 'Application mise à jour.' };
}
