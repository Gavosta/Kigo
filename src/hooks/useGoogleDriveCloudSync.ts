import { useState } from 'react';
import { PendingDriveAction } from '../components/DriveConfirmModal';
import { UserStats } from '../types';
import { getGoogleDriveAccessToken, GoogleUser } from '../utils/googleAuth';
import {
  DEFAULT_USER_EMAIL,
  FullUserSession,
  deleteCloudSaveInGoogleDrive,
  inspectProgressFromGoogleDrive,
  sanitizeLoadedAccount,
  saveAiChatThreads,
  saveUserProgress,
  syncProgressWithGoogleDrive,
} from '../utils/storage';
import { setAllVoicePreferences, setSoundEffectsEnabled, sounds } from '../utils/audio';

interface UseGoogleDriveCloudSyncParams {
  stats: UserStats;
  authUser: GoogleUser | null;
  buildCurrentSessionSnapshot: (overrideStats?: UserStats) => FullUserSession;
  setStats: (updater: UserStats | ((prev: UserStats) => UserStats)) => void;
  setNeedsDriveAuth: (needs: boolean) => void;
  setShowAccountModal: (show: boolean) => void;
  applySession: (session: FullUserSession) => void;
  triggerAutoSaveToast: (msg?: string) => void;
  showWelcomeBanner: (msg: string) => void;
}

export function useGoogleDriveCloudSync({
  stats,
  authUser,
  buildCurrentSessionSnapshot,
  setStats,
  setNeedsDriveAuth,
  setShowAccountModal,
  applySession,
  triggerAutoSaveToast,
  showWelcomeBanner,
}: UseGoogleDriveCloudSyncParams) {
  const [driveFileId, setDriveFileId] = useState<string | null>(null);
  const [hasPendingDriveSync, setHasPendingDriveSync] = useState<boolean>(false);
  const [pendingDriveAction, setPendingDriveAction] = useState<PendingDriveAction | null>(null);
  const [driveBusy, setDriveBusy] = useState<boolean>(false);

  const handleInspectDrive = async () => {
    sounds.playTap();
    const token = getGoogleDriveAccessToken();
    if (!token) {
      setNeedsDriveAuth(true);
      setShowAccountModal(true);
      triggerAutoSaveToast('Reconnectez votre compte Google pour accéder à Google Drive.');
      return;
    }

    const res = await inspectProgressFromGoogleDrive(token);
    if (res.needsAuth) {
      setNeedsDriveAuth(true);
      setShowAccountModal(true);
      triggerAutoSaveToast('Session Google expirée — reconnectez votre compte.');
      return;
    }
    if (res.error) {
      triggerAutoSaveToast(res.error);
      return;
    }
    if (res.fileId) {
      setDriveFileId(res.fileId);
    }

    const localSession = buildCurrentSessionSnapshot();
    if (res.session && res.fileId) {
      setPendingDriveAction({
        mode: 'conflict',
        localSession,
        driveSession: res.session,
        driveFileId: res.fileId,
        driveModifiedTime: res.modifiedTime,
      });
    } else {
      setPendingDriveAction({
        mode: 'save',
        sessionToSave: localSession,
        fileExists: false,
      });
    }
  };

  const handleForceSync = async () => {
    sounds.playTap();
    const currentSession = buildCurrentSessionSnapshot({
      ...stats,
      lastSyncTimestamp: Date.now(),
    });
    saveUserProgress(currentSession);

    const token = getGoogleDriveAccessToken();
    if (!token) {
      setNeedsDriveAuth(true);
      setShowAccountModal(true);
      triggerAutoSaveToast('Connectez Google pour sauvegarder dans votre Google Drive.');
      return;
    }

    const inspectRes = await inspectProgressFromGoogleDrive(token);
    if (inspectRes.needsAuth) {
      setNeedsDriveAuth(true);
      setShowAccountModal(true);
      triggerAutoSaveToast('Session Google expirée — reconnectez votre compte.');
      return;
    }

    if (inspectRes.fileId) {
      setDriveFileId(inspectRes.fileId);
    }

    const driveLessons =
      Object.values(inspectRes.session?.stats?.completedLessonsByLang || {}).reduce(
        (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
        0
      ) || (inspectRes.session?.completedLessonIds || []).length;

    setPendingDriveAction({
      mode: 'save',
      sessionToSave: currentSession,
      fileExists: Boolean(inspectRes.fileId),
      existingDriveXp: inspectRes.session?.stats?.xp ?? 0,
      existingDriveLessons: driveLessons,
      driveFileId: inspectRes.fileId || driveFileId,
    });
  };

  const handleConfirmDriveWrite = async (
    sessionToWrite: FullUserSession,
    knownFileId?: string | null
  ) => {
    const token = getGoogleDriveAccessToken();
    if (!token) {
      setPendingDriveAction(null);
      setNeedsDriveAuth(true);
      setShowAccountModal(true);
      triggerAutoSaveToast('Reconnectez Google Drive pour finaliser la sauvegarde.');
      return;
    }

    setDriveBusy(true);
    try {
      const syncedSession: FullUserSession = {
        ...sessionToWrite,
        stats: {
          ...sessionToWrite.stats,
          syncStatus: 'synced',
          lastSyncTimestamp: Date.now(),
        },
      };
      const result = await syncProgressWithGoogleDrive(
        syncedSession,
        knownFileId ?? driveFileId,
        token
      );
      if (result.needsAuth) {
        setNeedsDriveAuth(true);
        setPendingDriveAction(null);
        setShowAccountModal(true);
        triggerAutoSaveToast('Session Google expirée — veuillez vous reconnecter.');
        return;
      }
      if (!result.ok) {
        triggerAutoSaveToast(result.error || 'Échec de la sauvegarde sur Google Drive.');
        return;
      }

      if (result.fileId) setDriveFileId(result.fileId);
      setHasPendingDriveSync(false);
      setStats(syncedSession.stats);
      saveUserProgress(syncedSession);
      setPendingDriveAction(null);
      sounds.playVictory();
      triggerAutoSaveToast('Progression sauvegardée dans votre Google Drive ☁️');
    } finally {
      setDriveBusy(false);
    }
  };

  const handleConfirmLoadDriveSession = (driveSession: FullUserSession, fileId: string) => {
    const emailToUse = authUser?.email || driveSession.stats.email || DEFAULT_USER_EMAIL;
    const normalized = sanitizeLoadedAccount(
      {
        ...driveSession,
        stats: {
          ...driveSession.stats,
          email: emailToUse,
          username: authUser?.name || driveSession.stats.username,
          avatar: authUser?.picture || driveSession.stats.avatar,
          syncStatus: 'synced',
          lastSyncTimestamp: Date.now(),
        },
      },
      emailToUse
    );
    setDriveFileId(fileId);
    setHasPendingDriveSync(false);
    if (normalized.aiChatThreads) {
      saveAiChatThreads(normalized.aiChatThreads);
    }
    if (normalized.preferences) {
      setSoundEffectsEnabled(normalized.preferences.soundEffectsEnabled);
      if (normalized.preferences.voicePreferencesByLang) {
        setAllVoicePreferences(normalized.preferences.voicePreferencesByLang);
      }
    }
    applySession(normalized);
    saveUserProgress(normalized);
    setPendingDriveAction(null);
    sounds.playVictory();
    showWelcomeBanner(
      `Sauvegarde Google Drive chargée (Niveau ${normalized.stats.level}, ${normalized.stats.xp} XP).`
    );
    triggerAutoSaveToast('Sauvegarde restaurée depuis Google Drive ☁️');
  };

  const handleConfirmDriveDelete = async () => {
    const token = getGoogleDriveAccessToken();
    if (!token) {
      setPendingDriveAction(null);
      setNeedsDriveAuth(true);
      triggerAutoSaveToast('Session Google expirée — fichier cloud non modifié.');
      return;
    }

    setDriveBusy(true);
    try {
      const res = await deleteCloudSaveInGoogleDrive(token);
      if (res.needsAuth) {
        setNeedsDriveAuth(true);
        setPendingDriveAction(null);
        triggerAutoSaveToast('Session Google expirée — reconnectez-vous pour supprimer sur Drive.');
        return;
      }
      setDriveFileId(null);
      setHasPendingDriveSync(false);
      setPendingDriveAction(null);
      triggerAutoSaveToast('Sauvegarde supprimée de votre Google Drive.');
    } finally {
      setDriveBusy(false);
    }
  };

  return {
    driveFileId,
    setDriveFileId,
    hasPendingDriveSync,
    setHasPendingDriveSync,
    pendingDriveAction,
    setPendingDriveAction,
    driveBusy,
    handleInspectDrive,
    handleForceSync,
    handleConfirmDriveWrite,
    handleConfirmLoadDriveSession,
    handleConfirmDriveDelete,
  };
}
