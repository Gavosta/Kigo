import React, { useState, useEffect } from 'react';
import {
  Zap,
  Flame,
  BookOpen,
  Sparkles,
  RotateCcw,
  Cloud,
  CloudCheck,
  RefreshCw,
  Download,
  Upload,
  Globe2,
  Mail,
  AlertTriangle,
  ArrowDownCircle,
  CheckCircle2,
  Smartphone,
  Monitor,
  Volume2,
  DownloadCloud,
  LogOut,
  SlidersHorizontal,
  Bell,
} from 'lucide-react';
import { UserStats, ShopItem, LessonHistoryEntry, UserPreferences } from '../types';
import { SUPPORTED_LANGUAGES, UNITS_DATA } from '../data/learningData';
import { sounds, speakText } from '../utils/audio';
import { VoiceManager } from './VoiceManager';
import {
  checkForAppUpdate,
  installAppUpdateInApp,
  AppUpdateInfo,
  UpdateProgressEvent,
  CURRENT_APP_VERSION,
  isElectronDesktop,
} from '../utils/appUpdate';
import type { GoogleUser } from '../utils/googleAuth';
import { GoogleSignInButton } from './GoogleSignInButton';
import { API_BASE_URL } from '../utils/api';

interface ShopAndProfileViewProps {
  stats: UserStats;
  completedLessonsCount: number;
  lessonHistory?: LessonHistoryEntry[];
  onBuyItem?: (item: ShopItem) => void;
  onResetProgress: () => void;
  onForceSync?: () => void | Promise<void>;
  onInspectDrive?: () => void | Promise<void>;
  onImportBackup?: (jsonStr: string) => boolean;
  onOpenAccountModal?: () => void;
  authUser?: GoogleUser | null;
  needsDriveAuth?: boolean;
  hasPendingDriveSync?: boolean;
  onGoogleSignIn?: () => Promise<void>;
  onGoogleSignOut?: () => Promise<void>;
  preferences?: UserPreferences;
  onUpdatePreferences?: (patch: Partial<UserPreferences>) => void;
  onVoiceSettingsChange?: () => void;
}

export const ShopAndProfileView: React.FC<ShopAndProfileViewProps> = ({
  stats,
  completedLessonsCount,
  lessonHistory = [],
  onResetProgress,
  onForceSync,
  onInspectDrive,
  onImportBackup,
  onOpenAccountModal,
  authUser = null,
  needsDriveAuth = true,
  hasPendingDriveSync = false,
  onGoogleSignIn,
  onGoogleSignOut,
  preferences,
  onUpdatePreferences,
  onVoiceSettingsChange,
}) => {
  const [dailyTip, setDailyTip] = useState<{
    phrase: string;
    phonetic: string;
    meaning: string;
    context: string;
  } | null>(null);
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState<boolean>(false);
  const [importJsonText, setImportJsonText] = useState<string>('');
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo>({
    currentVersion: CURRENT_APP_VERSION,
    latestVersion: null,
    hasUpdate: false,
    configured: false,
    apkUrl: null,
    apkName: null,
    winExeUrl: null,
    winExeName: null,
    winPortableUrl: null,
    winPortableName: null,
    releaseUrl: null,
    releaseNotes: '',
    publishedAt: null,
  });
  const [checkingUpdate, setCheckingUpdate] = useState<boolean>(false);
  const [installingUpdate, setInstallingUpdate] = useState<boolean>(false);
  const [updateProgress, setUpdateProgress] = useState<UpdateProgressEvent | null>(null);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const [updateIsError, setUpdateIsError] = useState<boolean>(false);
  const isWindowsDesktop = isElectronDesktop();

  const currentLang =
    SUPPORTED_LANGUAGES.find((l) => l.id === stats.selectedLanguage) || SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/daily-tip?language=${encodeURIComponent(currentLang.name)}`)
      .then((res) => res.json())
      .then((data) => setDailyTip(data))
      .catch(() => {});
  }, [currentLang.name]);

  const runUpdateCheck = async (forceRefresh = false) => {
    setCheckingUpdate(true);
    setUpdateMessage(null);
    try {
      const info = await checkForAppUpdate(forceRefresh);
      setUpdateInfo(info);
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleInstallInAppUpdate = async () => {
    if (installingUpdate) return;
    sounds.playTap();
    setInstallingUpdate(true);
    setUpdateMessage(null);
    setUpdateIsError(false);
    setUpdateProgress({ progress: 5, status: 'downloading', message: 'Préparation de la mise à jour…' });
    try {
      const res = await installAppUpdateInApp(updateInfo, (evt) => {
        setUpdateProgress(evt);
      });
      setUpdateMessage(res.message);
      setUpdateIsError(!res.ok);
      if (res.ok) {
        sounds.playVictory();
      } else {
        sounds.playIncorrect();
      }
    } finally {
      setInstallingUpdate(false);
    }
  };

  useEffect(() => {
    void runUpdateCheck(false);
  }, []);

  const handleManualSync = () => {
    sounds.playTap();
    if (onForceSync) {
      void onForceSync();
    }
  };

  const handleGoogleConnect = async () => {
    if (!onGoogleSignIn) return;
    sounds.playTap();
    setGoogleError(null);
    setGoogleLoading(true);
    try {
      await onGoogleSignIn();
      sounds.playVictory();
    } catch (err: any) {
      const msg = String(err?.message || err || '');
      if (!/cancel|dismiss|closed|annul/i.test(msg)) {
        setGoogleError(msg || 'Connexion Google Drive impossible.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleExportBackup = () => {
    sounds.playTap();
    try {
      const backupData = {
        stats,
        lessonHistory,
        exportDate: new Date().toISOString(),
        version: CURRENT_APP_VERSION,
      };
      const jsonStr = JSON.stringify(backupData, null, 2);
      navigator.clipboard.writeText(jsonStr);
      setSyncToast('Sauvegarde copiée dans le presse-papier');
      setTimeout(() => setSyncToast(null), 4000);
    } catch {
      setSyncToast('Impossible de copier automatiquement.');
      setTimeout(() => setSyncToast(null), 3000);
    }
  };

  const handleExecuteImport = () => {
    setImportError(null);
    if (!importJsonText.trim()) return;
    if (onImportBackup) {
      const success = onImportBackup(importJsonText);
      if (success) {
        setShowImportModal(false);
        setSyncToast('Compte restauré localement avec succès');
        setTimeout(() => setSyncToast(null), 3000);
      } else {
        setImportError('Format de sauvegarde JSON invalide.');
      }
    }
  };

  return (
    <div className="bg-slate-950 pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols): Identity, Built-in Voices, App Updates */}
        <div className="lg:col-span-7 space-y-5">
          {/* Profile Summary Card */}
          <section className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={stats.avatar}
                alt={stats.username}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-400/70 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h1 className="text-lg font-bold text-white truncate">{stats.username}</h1>
                <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap mt-0.5">
                  <span className="text-emerald-400 font-semibold tabular-nums">Niveau {stats.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {currentLang.flag} {currentLang.name}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800">
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center">
                <div className="flex items-center justify-center gap-1.5 text-amber-400 text-sm font-bold tabular-nums">
                  <Flame className="w-4 h-4 fill-amber-400" />
                  <span>{stats.streak} j</span>
                </div>
                <span className="text-[11px] text-slate-400 block mt-0.5">Série active</span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center">
                <div className="flex items-center justify-center gap-1.5 text-violet-400 text-sm font-bold tabular-nums">
                  <Zap className="w-4 h-4 fill-violet-400" />
                  <span>{stats.xp}</span>
                </div>
                <span className="text-[11px] text-slate-400 block mt-0.5">Expérience XP</span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center">
                <div className="flex items-center justify-center gap-1.5 text-emerald-400 text-sm font-bold tabular-nums">
                  <BookOpen className="w-4 h-4" />
                  <span>{completedLessonsCount}</span>
                </div>
                <span className="text-[11px] text-slate-400 block mt-0.5">Leçons faites</span>
              </div>
            </div>
          </section>

          {/* Built-in Voices */}
          <VoiceManager
            defaultLanguage={stats.selectedLanguage}
            onVoiceSettingsChange={onVoiceSettingsChange}
          />

          {/* Synchronized Preferences & Interface */}
          {preferences && onUpdatePreferences && (
            <section className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-300 flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Paramètres & Interface</h2>
                  <p className="text-[11px] text-slate-400">
                    Préférences sauvegardées sur cet appareil et synchronisées avec Google Drive
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      key: 'soundEffectsEnabled',
                      label: 'Effets sonores',
                      desc: 'Sons de réussite, clics et récompenses',
                      icon: Bell,
                      value: preferences.soundEffectsEnabled,
                    },
                    {
                      key: 'autoSpeakEnabled',
                      label: 'Lecture auto du tuteur',
                      desc: 'Lire automatiquement les réponses IA',
                      icon: Volume2,
                      value: preferences.autoSpeakEnabled,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      id={`pref-toggle-${item.key}`}
                      role="switch"
                      aria-checked={item.value}
                      onClick={() => {
                        const nextValue = !item.value;
                        onUpdatePreferences({ [item.key]: nextValue });
                        if (item.key !== 'soundEffectsEnabled' || nextValue) {
                          sounds.playTap();
                        }
                      }}
                      className={`p-3 rounded-2xl border text-left transition flex items-center justify-between gap-3 cursor-pointer ${
                        item.value
                          ? 'bg-emerald-950/25 border-emerald-500/35'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            item.value ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-100 truncate">{item.label}</div>
                          <div className="text-[11px] text-slate-400 leading-snug">{item.desc}</div>
                        </div>
                      </div>
                      <span
                        className={`w-9 h-5 rounded-full p-0.5 shrink-0 transition-colors flex items-center ${
                          item.value ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* In-App Update Card */}
          <section
            id="app-update-card"
            className={`p-5 rounded-3xl border space-y-3 ${
              updateInfo.hasUpdate
                ? 'bg-amber-950/20 border-amber-500/40'
                : 'bg-slate-900 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    updateInfo.hasUpdate
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/15 text-emerald-400'
                  }`}
                >
                  {isWindowsDesktop ? (
                    <Monitor className="w-5 h-5" />
                  ) : (
                    <Smartphone className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Mise à jour de l'application</h2>
                  <p className="text-xs text-slate-400 tabular-nums">
                    Version installée : <span className="text-slate-200 font-semibold">{updateInfo.currentVersion}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                id="check-app-update-btn"
                disabled={checkingUpdate}
                onClick={() => {
                  sounds.playTap();
                  void runUpdateCheck(true);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-cyan-400 ${checkingUpdate ? 'animate-spin' : ''}`}
                />
                <span>{checkingUpdate ? 'Vérification...' : 'Vérifier'}</span>
              </button>
            </div>

            {updateInfo.hasUpdate ? (
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <ArrowDownCircle className="w-4 h-4 shrink-0" />
                  <span>Nouvelle version disponible : {updateInfo.latestVersion}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Installez la mise à jour directement dans Kigo sans quitter l'application : vos voix et votre progression restent intactes.
                </p>

                {updateProgress && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-amber-200 font-semibold">
                      <span>{updateProgress.message || 'Mise à jour en cours…'}</span>
                      <span className="tabular-nums">{updateProgress.progress}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all duration-200"
                        style={{ width: `${Math.min(100, Math.max(0, updateProgress.progress))}%` }}
                      />
                    </div>
                  </div>
                )}

                {updateMessage && (
                  <p className={`text-xs font-semibold ${updateIsError ? 'text-rose-400' : 'text-emerald-300'}`}>
                    {updateMessage}
                  </p>
                )}

                <button
                  type="button"
                  id="install-inapp-update-btn"
                  disabled={installingUpdate}
                  onClick={() => void handleInstallInAppUpdate()}
                  className="min-h-[44px] w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer"
                >
                  {installingUpdate ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>
                    {installingUpdate
                      ? 'Mise à jour en cours…'
                      : `Mettre à jour maintenant (${updateInfo.latestVersion})`}
                  </span>
                </button>
              </div>
            ) : (
              <div className="px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                <span className="text-emerald-400 font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {checkingUpdate
                      ? 'Recherche de mise à jour en cours…'
                      : updateInfo.error
                      ? updateInfo.error
                      : updateInfo.latestVersion
                      ? `À jour (${updateInfo.latestVersion})`
                      : 'Application à jour'}
                  </span>
                </span>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Google Drive Cloud Save, Tracked Languages, Tip, Reset */}
        <div className="lg:col-span-5 space-y-5">
          {/* Account & Google Drive AppData Save */}
          <section className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                  {authUser && !needsDriveAuth ? (
                    <CloudCheck className="w-5 h-5" />
                  ) : (
                    <Cloud className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Compte & Google Drive</h2>
                  <span
                    className={`text-xs font-medium ${
                      authUser && !needsDriveAuth
                        ? 'text-emerald-400'
                        : authUser
                        ? 'text-amber-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {authUser && !needsDriveAuth
                      ? hasPendingDriveSync
                        ? 'Modifications à envoyer sur Drive'
                        : 'Sauvegarde Google Drive prête'
                      : authUser
                      ? 'Reconnexion Google Drive requise'
                      : 'Non connecté à Google Drive'}
                  </span>
                </div>
              </div>

              {authUser && !needsDriveAuth && (
                <button
                  type="button"
                  id="force-sync-btn"
                  onClick={handleManualSync}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sauvegarder</span>
                </button>
              )}
            </div>

            {authUser && !needsDriveAuth ? (
              <div className="space-y-2.5">
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-slate-300 min-w-0">
                    <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-semibold text-slate-100 truncate">
                      {authUser.email}
                    </span>
                  </div>
                  {onGoogleSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playTap();
                        void onGoogleSignOut();
                      }}
                      className="min-h-[34px] px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>Déconnecter</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {onInspectDrive && (
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playTap();
                        void onInspectDrive();
                      }}
                      className="min-h-[40px] py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-cyan-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <DownloadCloud className="w-3.5 h-3.5" />
                      <span>Vérifier Drive</span>
                    </button>
                  )}
                  {onOpenAccountModal && (
                    <button
                      type="button"
                      id="profile-reconnect-account-btn"
                      onClick={() => {
                        sounds.playTap();
                        onOpenAccountModal();
                      }}
                      className="min-h-[40px] py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-semibold transition cursor-pointer"
                    >
                      Gérer le compte
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-400 leading-relaxed">
                  {authUser
                    ? `Session rechargée pour ${authUser.email}. Reconnectez votre compte pour synchroniser votre progression, paramètres, voix, sélections et conversations IA dans Google Drive.`
                    : 'Vos progrès sont stockés localement. Connectez votre compte Google pour synchroniser votre progression, paramètres, voix, sélections et conversations IA dans Google Drive.'}
                </p>
                {onGoogleSignIn && (
                  <GoogleSignInButton
                    id="profile-google-signin-btn"
                    onClick={() => void handleGoogleConnect()}
                    loading={googleLoading}
                    label={authUser ? 'Reconnecter Google Drive' : 'Continuer avec Google'}
                  />
                )}
                {googleError && (
                  <p className="text-xs text-rose-400 font-semibold">{googleError}</p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-slate-800/80">
              <button
                type="button"
                id="export-backup-btn"
                onClick={handleExportBackup}
                className="min-h-[42px] py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
              >
                <Download className="w-4 h-4 text-cyan-400" />
                <span>Exporter</span>
              </button>

              <button
                type="button"
                id="import-backup-btn"
                onClick={() => setShowImportModal(true)}
                className="min-h-[42px] py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-amber-400" />
                <span>Restaurer</span>
              </button>
            </div>
          </section>

          {/* Languages Overview */}
          <section className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-bold text-white">Langues suivies</h2>
              </div>
              <span className="text-xs text-slate-400 tabular-nums">
                {SUPPORTED_LANGUAGES.length} langues
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const lessonsForThisLang =
                  stats.completedLessonsByLang?.[lang.id]?.length ||
                  (lang.id === stats.selectedLanguage ? completedLessonsCount : 0);
                const isCurrent = stats.selectedLanguage === lang.id;
                const totalUnits = (UNITS_DATA[lang.id] || []).length;

                return (
                  <div
                    key={lang.id}
                    className={`p-2.5 rounded-xl border text-xs ${
                      isCurrent
                        ? 'bg-emerald-950/30 border-emerald-500/35'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-sm leading-none">{lang.flag}</span>
                      {isCurrent && (
                        <span className="text-[10px] text-emerald-400 font-semibold">Active</span>
                      )}
                    </div>
                    <div className="font-semibold text-slate-100 truncate">{lang.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      {lessonsForThisLang} leçons · {totalUnits} unités
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Daily Proverb */}
          {dailyTip && (
            <section className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Expression du jour · {currentLang.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => speakText(dailyTip.phrase, stats.selectedLanguage)}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Écouter</span>
                </button>
              </div>

              <div className="text-sm font-bold text-white leading-snug">
                « {dailyTip.phrase} »
              </div>
              <div className="text-xs text-slate-300">{dailyTip.meaning}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{dailyTip.context}</p>
            </section>
          )}

          {/* Reset Profile */}
          <section className="p-5 rounded-3xl bg-slate-900 border border-rose-500/25 space-y-3">
            <div className="flex items-center gap-2 text-rose-400">
              <AlertTriangle className="w-4 h-4" />
              <h2 className="text-sm font-bold">Réinitialisation</h2>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Remettre votre progression à 0 XP et reprendre le parcours depuis la première unité.
            </p>
            <button
              type="button"
              id="reset-profile-to-level0-btn"
              onClick={() => setShowResetConfirmModal(true)}
              className="min-h-[44px] w-full py-2.5 px-4 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/35 text-rose-300 text-xs font-bold flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Réinitialiser mon profil</span>
            </button>
          </section>
        </div>
      </div>

      {/* Sync Toast Notification */}
      {syncToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-emerald-600 text-white font-semibold text-xs shadow-2xl flex items-center gap-2">
          <CloudCheck className="w-4 h-4" />
          <span>{syncToast}</span>
        </div>
      )}

      {/* Import Backup Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 kigo-modal-safe-top flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700 p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-amber-400" />
              <span>Restaurer une sauvegarde</span>
            </h3>
            <p className="text-xs text-slate-400">
              Collez ici le JSON exporté pour récupérer vos statistiques et progrès.
            </p>
            <textarea
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder="Collez ici votre JSON..."
              rows={5}
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
            />
            {importError && <p className="text-xs text-rose-400 font-semibold">{importError}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setImportError(null);
                  setShowImportModal(false);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleExecuteImport}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs hover:bg-cyan-400 cursor-pointer"
              >
                Restaurer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 kigo-modal-safe-top flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-rose-500/35 p-5 space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-bold text-white">Réinitialiser votre profil ?</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Votre progression sera remise à <strong className="text-emerald-400">0 XP</strong> et vos leçons validées seront effacées pour recommencer depuis le début.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                id="cancel-reset-modal-btn"
                onClick={() => setShowResetConfirmModal(false)}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                id="confirm-reset-profile-btn"
                onClick={() => {
                  setShowResetConfirmModal(false);
                  onResetProgress();
                  setSyncToast('Profil réinitialisé');
                  setTimeout(() => setSyncToast(null), 3500);
                }}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition active:scale-95 cursor-pointer"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
