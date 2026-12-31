import type { FullUserSession } from './storage';
import { clearGoogleDriveToken } from './googleAuth';
import { getInAppVoiceSettings, getVoicePreferences } from './audio';
import { CURRENT_APP_VERSION } from './appUpdate';

export const DRIVE_SAVE_FILENAME = 'kigo-save-v1.json';

interface DriveFileEntry {
  id: string;
  name?: string;
  modifiedTime?: string;
}

export interface DriveInspectResult {
  fileId: string | null;
  modifiedTime?: string;
  session: FullUserSession | null;
  needsAuth?: boolean;
  error?: string;
}

export interface DriveWriteResult {
  ok: boolean;
  fileId?: string;
  modifiedTime?: string;
  needsAuth?: boolean;
  error?: string;
}

export interface DriveDeleteResult {
  ok: boolean;
  deletedCount?: number;
  needsAuth?: boolean;
  error?: string;
}

async function listDriveSaveFiles(
  accessToken: string
): Promise<{ files: DriveFileEntry[]; needsAuth?: boolean; error?: string }> {
  const query = encodeURIComponent(`name='${DRIVE_SAVE_FILENAME}' and trashed=false`);
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id,name,modifiedTime)&orderBy=modifiedTime%20desc&q=${query}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    clearGoogleDriveToken();
    return { files: [], needsAuth: true };
  }

  if (res.status === 403) {
    return {
      files: [],
      error: "Accès à Google Drive refusé. Reconnectez-vous en autorisant l'accès privé à l'application.",
    };
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return { files: [], error: errText || `Erreur Google Drive (${res.status})` };
  }

  const data = await res.json();
  const files = Array.isArray(data?.files) ? (data.files as DriveFileEntry[]) : [];
  return { files };
}

export async function inspectGoogleDriveSave(accessToken: string): Promise<DriveInspectResult> {
  try {
    const listed = await listDriveSaveFiles(accessToken);
    if (listed.needsAuth) {
      return { fileId: null, session: null, needsAuth: true };
    }
    if (listed.error) {
      return { fileId: null, session: null, error: listed.error };
    }

    const latest = listed.files[0];
    if (!latest?.id) {
      return { fileId: null, session: null };
    }

    const mediaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(latest.id)}?alt=media`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (mediaRes.status === 401) {
      clearGoogleDriveToken();
      return { fileId: null, session: null, needsAuth: true };
    }

    if (!mediaRes.ok) {
      return {
        fileId: latest.id,
        modifiedTime: latest.modifiedTime,
        session: null,
        error: `Impossible de lire la sauvegarde Google Drive (${mediaRes.status}).`,
      };
    }

    const parsed = (await mediaRes.json()) as FullUserSession;
    return {
      fileId: latest.id,
      modifiedTime: latest.modifiedTime,
      session: parsed,
    };
  } catch (err: any) {
    return {
      fileId: null,
      session: null,
      error: err?.message || 'Erreur réseau Google Drive.',
    };
  }
}

export async function writeSaveToGoogleDrive(
  accessToken: string,
  session: FullUserSession,
  knownFileId?: string | null
): Promise<DriveWriteResult> {
  try {
    let targetFileId = knownFileId || null;
    if (!targetFileId) {
      const listed = await listDriveSaveFiles(accessToken);
      if (listed.needsAuth) {
        return { ok: false, needsAuth: true };
      }
      if (listed.error) {
        return { ok: false, error: listed.error };
      }
      targetFileId = listed.files[0]?.id || null;
    }

    const trimmedThreads: Record<string, any[]> = {};
    if (session.aiChatThreads && typeof session.aiChatThreads === 'object') {
      const entries = Object.entries(session.aiChatThreads).slice(0, 24);
      for (const [key, list] of entries) {
        if (Array.isArray(list) && list.length > 0) {
          trimmedThreads[key] = list.slice(-30);
        }
      }
    }

    const voicePrefs = session.preferences?.voicePreferencesByLang || getVoicePreferences();
    const compactPayload = {
      ...session,
      lessonHistory: (session.lessonHistory || []).slice(0, 250),
      voiceSettings: session.voiceSettings || getInAppVoiceSettings(),
      preferences: session.preferences
        ? {
            ...session.preferences,
            voicePreferencesByLang: voicePrefs,
          }
        : undefined,
      aiChatThreads: trimmedThreads,
      appVersion: CURRENT_APP_VERSION,
      devicePlatform:
        typeof navigator !== 'undefined' ? navigator.platform || 'web' : 'web',
      savedAt: Date.now(),
    };
    const serialized = JSON.stringify(compactPayload);

    if (targetFileId) {
      const patchRes = await fetch(
        `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(targetFileId)}?uploadType=media&fields=id,modifiedTime`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: serialized,
        }
      );

      if (patchRes.status === 401) {
        clearGoogleDriveToken();
        return { ok: false, needsAuth: true };
      }

      if (!patchRes.ok) {
        const msg = await patchRes.text().catch(() => '');
        return { ok: false, error: msg || `Échec mise à jour Drive (${patchRes.status})` };
      }

      const data = await patchRes.json().catch(() => ({}));
      return {
        ok: true,
        fileId: data?.id || targetFileId,
        modifiedTime: data?.modifiedTime,
      };
    }

    const boundary = 'kigo_drive_appdata_boundary_2026';
    const metadata = JSON.stringify({
      name: DRIVE_SAVE_FILENAME,
      parents: ['appDataFolder'],
      mimeType: 'application/json',
    });

    const multipartBody = [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      metadata,
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      serialized,
      `--${boundary}--`,
    ].join('\r\n');

    const postRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );

    if (postRes.status === 401) {
      clearGoogleDriveToken();
      return { ok: false, needsAuth: true };
    }

    if (!postRes.ok) {
      const msg = await postRes.text().catch(() => '');
      return { ok: false, error: msg || `Échec création Drive (${postRes.status})` };
    }

    const data = await postRes.json().catch(() => ({}));
    return {
      ok: true,
      fileId: data?.id,
      modifiedTime: data?.modifiedTime,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Erreur réseau Google Drive.' };
  }
}

export async function deleteGoogleDriveSave(accessToken: string): Promise<DriveDeleteResult> {
  try {
    const listed = await listDriveSaveFiles(accessToken);
    if (listed.needsAuth) {
      return { ok: false, needsAuth: true };
    }
    if (listed.error) {
      return { ok: false, error: listed.error };
    }

    let deletedCount = 0;
    for (const file of listed.files) {
      const delRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      if (delRes.status === 401) {
        clearGoogleDriveToken();
        return { ok: false, needsAuth: true };
      }
      if (delRes.ok || delRes.status === 404) {
        deletedCount += 1;
      }
    }

    return { ok: true, deletedCount };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Erreur suppression Google Drive.' };
  }
}
