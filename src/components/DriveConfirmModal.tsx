import React from 'react';
import { Cloud, Trash2, UploadCloud, DownloadCloud, AlertTriangle, Loader2 } from 'lucide-react';
import { FullUserSession } from '../utils/storage';
import { DRIVE_SAVE_FILENAME } from '../utils/googleDriveSync';

export type PendingDriveAction =
  | {
      mode: 'save';
      sessionToSave: FullUserSession;
      fileExists: boolean;
      existingDriveXp?: number;
      existingDriveLessons?: number;
      driveFileId?: string | null;
    }
  | {
      mode: 'conflict';
      localSession: FullUserSession;
      driveSession: FullUserSession;
      driveFileId: string;
      driveModifiedTime?: string;
    }
  | {
      mode: 'import_overwrite';
      importedSession: FullUserSession;
      driveFileId?: string | null;
    }
  | {
      mode: 'reset_delete';
    };

interface DriveConfirmModalProps {
  action: PendingDriveAction;
  userEmail?: string;
  isBusy: boolean;
  onConfirmWrite: (session: FullUserSession, knownFileId?: string | null) => Promise<void>;
  onLoadDriveSession: (session: FullUserSession, fileId: string) => void;
  onConfirmDelete: () => Promise<void>;
  onCancel: () => void;
}

function countLessons(session: FullUserSession): number {
  const byLang = session.stats?.completedLessonsByLang;
  if (byLang) {
    const sum = Object.values(byLang).reduce(
      (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
      0
    );
    if (sum > 0) return sum;
  }
  return (session.completedLessonIds || []).length;
}

export const DriveConfirmModal: React.FC<DriveConfirmModalProps> = ({
  action,
  userEmail,
  isBusy,
  onConfirmWrite,
  onLoadDriveSession,
  onConfirmDelete,
  onCancel,
}) => {
  return (
    <div className="fixed inset-0 z-50 kigo-modal-safe-top flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-5 space-y-4 shadow-2xl">
        {action.mode === 'save' && (
          <>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  {action.fileExists
                    ? 'Mettre à jour votre sauvegarde Google Drive ?'
                    : 'Créer une sauvegarde sur Google Drive ?'}
                </h3>
                <p className="text-xs text-slate-400 truncate">
                  {userEmail || 'Compte Google'} · {DRIVE_SAVE_FILENAME}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <p className="text-slate-300 leading-relaxed">
                {action.fileExists
                  ? `Le fichier privé « ${DRIVE_SAVE_FILENAME} » dans votre espace Google Drive va être remplacé par votre progression actuelle.`
                  : `Un fichier privé « ${DRIVE_SAVE_FILENAME} » va être créé dans votre espace d'application Google Drive.`}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Progression à envoyer</span>
                  <span className="font-bold text-emerald-400 tabular-nums">
                    {action.sessionToSave.stats.xp} XP · {countLessons(action.sessionToSave)} leçons
                  </span>
                </div>
                {action.fileExists && (
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Actuellement sur Drive</span>
                    <span className="font-bold text-slate-200 tabular-nums">
                      {action.existingDriveXp ?? 0} XP · {action.existingDriveLessons ?? 0} leçons
                    </span>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug pt-0.5">
                Inclus : progression multi-langues · paramètres audio & voix · sélections (langue, unité, onglet, scénario) · conversations tuteur IA.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={onCancel}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition cursor-pointer disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                id="confirm-drive-write-btn"
                type="button"
                disabled={isBusy}
                onClick={() => void onConfirmWrite(action.sessionToSave, action.driveFileId)}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirmer</span>
              </button>
            </div>
          </>
        )}

        {action.mode === 'conflict' && (
          <>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
                <Cloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Choisir la sauvegarde à conserver
                </h3>
                <p className="text-xs text-slate-400 truncate">
                  {userEmail || 'Compte Google'} · {DRIVE_SAVE_FILENAME}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Une sauvegarde existe déjà dans votre Google Drive. Voulez-vous restaurer celle de Google Drive sur cet appareil, ou remplacer le fichier Drive par votre progression locale ?
            </p>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-slate-950 border border-cyan-500/30">
                <span className="text-[10px] font-bold text-cyan-400 uppercase block">Google Drive</span>
                <span className="text-sm font-bold text-white block mt-1 tabular-nums">
                  {action.driveSession.stats.xp} XP
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {countLessons(action.driveSession)} leçons · Niv. {action.driveSession.stats.level}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950 border border-emerald-500/30">
                <span className="text-[10px] font-bold text-emerald-400 uppercase block">Appareil local</span>
                <span className="text-sm font-bold text-white block mt-1 tabular-nums">
                  {action.localSession.stats.xp} XP
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {countLessons(action.localSession)} leçons · Niv. {action.localSession.stats.level}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                id="confirm-drive-load-btn"
                type="button"
                disabled={isBusy}
                onClick={() => onLoadDriveSession(action.driveSession, action.driveFileId)}
                className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                <DownloadCloud className="w-4 h-4" />
                <span>Charger la sauvegarde Google Drive</span>
              </button>

              <button
                id="confirm-drive-overwrite-btn"
                type="button"
                disabled={isBusy}
                onClick={() => void onConfirmWrite(action.localSession, action.driveFileId)}
                className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                <span>Remplacer Google Drive par l'appareil local</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={onCancel}
                className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </>
        )}

        {action.mode === 'import_overwrite' && (
          <>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Mettre à jour Google Drive après restauration ?
                </h3>
                <p className="text-xs text-slate-400 truncate">
                  {userEmail || 'Compte Google'} · {DRIVE_SAVE_FILENAME}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Votre sauvegarde JSON ({action.importedSession.stats.xp} XP, {countLessons(action.importedSession)} leçons) a été restaurée localement. Voulez-vous également remplacer « {DRIVE_SAVE_FILENAME} » sur Google Drive ?
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={onCancel}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition cursor-pointer"
              >
                Garder en local
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onConfirmWrite(action.importedSession, action.driveFileId)}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Mettre à jour Drive</span>
              </button>
            </div>
          </>
        )}

        {action.mode === 'reset_delete' && (
          <>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Supprimer la sauvegarde sur Google Drive ?
                </h3>
                <p className="text-xs text-slate-400 truncate">
                  {userEmail || 'Compte Google'} · {DRIVE_SAVE_FILENAME}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Votre profil local a été réinitialisé à 0 XP. Souhaitez-vous également supprimer le fichier « {DRIVE_SAVE_FILENAME} » de votre espace privé Google Drive ? Cette suppression cloud est définitive.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={onCancel}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition cursor-pointer"
              >
                Conserver sur Drive
              </button>
              <button
                id="confirm-drive-delete-btn"
                type="button"
                disabled={isBusy}
                onClick={() => void onConfirmDelete()}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                <span>Supprimer de Drive</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
