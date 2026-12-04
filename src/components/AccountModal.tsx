import React, { useState } from 'react';
import {
  X,
  User,
  Mail,
  ShieldCheck,
  Check,
  ArrowRight,
  Flame,
  Zap,
  Trophy,
  LogIn,
  LogOut,
  RefreshCw,
  Clock,
  Cloud,
  DownloadCloud,
} from 'lucide-react';
import { UserStats } from '../types';
import { getSavedAccounts } from '../utils/storage';
import { sounds } from '../utils/audio';
import type { GoogleUser } from '../utils/googleAuth';
import { VoiceManager } from './VoiceManager';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AccountModalProps {
  stats: UserStats;
  onClose: () => void;
  onSwitchAccount: (email: string, username?: string) => void;
  onForceSync: () => void | Promise<void>;
  onInspectDrive?: () => void | Promise<void>;
  authUser: GoogleUser | null;
  needsDriveAuth: boolean;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  stats,
  onClose,
  onSwitchAccount,
  onForceSync,
  onInspectDrive,
  authUser,
  needsDriveAuth,
  onGoogleSignIn,
  onGoogleSignOut,
}) => {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  const savedAccounts = getSavedAccounts();
  const currentEmail = (stats.email || 'Beauparlant224@gmail.com').toLowerCase();
  const totalCompletedLessons = Object.values(stats.completedLessonsByLang || {}).reduce<number>(
    (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
    0
  );

  const handleConnect = (emailToUse: string, nameToUse?: string) => {
    if (!emailToUse.trim()) return;
    sounds.playVictory();
    onSwitchAccount(emailToUse.trim(), nameToUse?.trim());
    onClose();
  };

  const handleManualSync = async () => {
    sounds.playTap();
    onClose();
    await onForceSync();
  };

  const handleGoogle = async () => {
    sounds.playTap();
    setGoogleError(null);
    setGoogleLoading(true);
    try {
      await onGoogleSignIn();
      sounds.playVictory();
      onClose();
    } catch (err: any) {
      const msg = String(err?.message || err || '');
      if (!/cancel|dismiss|closed|annul/i.test(msg)) {
        setGoogleError(msg || 'Connexion Google impossible.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleLogout = async () => {
    sounds.playTap();
    await onGoogleSignOut();
  };

  const formatLastActive = (ts?: number) => {
    if (!ts) return 'À l\'instant';
    const diff = Math.floor((Date.now() - ts) / 1000);
    if (diff < 60) return 'À l\'instant';
    if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`;
    return `Il y a ${Math.floor(diff / 3600)} h`;
  };

  return (
    <div className="fixed inset-0 z-50 kigo-modal-safe-top flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-emerald-950/50 via-slate-900 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white">Compte & Google Drive</h2>
              <p className="text-[11px] text-emerald-400 font-semibold">
                {authUser && !needsDriveAuth
                  ? 'Google Drive connecté'
                  : authUser
                  ? 'Reconnexion Google Drive requise'
                  : 'Sauvegarde locale active'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          <VoiceManager defaultLanguage={stats.selectedLanguage} />

          {/* Active Profile Card */}
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider flex items-center justify-between">
              <span>Profil actif</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <Check className="w-3 h-3" /> Cache local actif
              </span>
            </div>

            <div className="flex items-center gap-3">
              <img
                src={stats.avatar}
                alt={stats.username}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full border-2 border-emerald-400 ring-2 ring-emerald-400/20 object-cover"
              />
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-black text-white truncate">{stats.username}</h3>
                <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                  <Mail className="w-3 h-3 shrink-0" />
                  <span className="truncate">{stats.email || 'Beauparlant224@gmail.com'}</span>
                </div>
              </div>
            </div>

            {/* Quick stats badges */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-center">
              <div className="p-2 rounded-xl bg-slate-900">
                <div className="text-xs font-black text-violet-400 flex items-center justify-center gap-1 tabular-nums">
                  <Zap className="w-3 h-3 fill-violet-400" />
                  <span>{stats.xp}</span>
                </div>
                <span className="text-[10px] text-slate-400">Total XP</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-900">
                <div className="text-xs font-black text-amber-400 flex items-center justify-center gap-1 tabular-nums">
                  <Flame className="w-3 h-3 fill-amber-400" />
                  <span>{stats.streak} j</span>
                </div>
                <span className="text-[10px] text-slate-400">Série</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-900">
                <div className="text-xs font-black text-emerald-400 flex items-center justify-center gap-1 tabular-nums">
                  <Trophy className="w-3 h-3" />
                  <span>{totalCompletedLessons}</span>
                </div>
                <span className="text-[10px] text-slate-400">Leçons</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 gap-2 flex-wrap">
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Dernière synchro : {formatLastActive(stats.lastSyncTimestamp)}
              </span>

              <button
                id="modal-force-sync-btn"
                type="button"
                onClick={() => void handleManualSync()}
                className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 transition active:scale-95 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3 text-emerald-400" />
                <span>Sauvegarder sur Drive</span>
              </button>
            </div>
          </div>

          {/* Google Drive Account Section */}
          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
            {authUser && !needsDriveAuth ? (
              <>
                <div className="flex items-center gap-2.5">
                  {authUser.picture ? (
                    <img
                      src={authUser.picture}
                      alt={authUser.name}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover border border-slate-700"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center">
                      <User className="w-4 h-4 text-slate-400" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black text-white truncate">{authUser.name}</div>
                    <div className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 truncate">
                      <Cloud className="w-3 h-3 shrink-0" />
                      <span className="truncate">Google Drive actif · {authUser.email}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {onInspectDrive && (
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playTap();
                        onClose();
                        void onInspectDrive();
                      }}
                      className="min-h-[38px] py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <DownloadCloud className="w-3.5 h-3.5" />
                      <span>Vérifier Drive</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleGoogleLogout()}
                    className="min-h-[38px] py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Déconnecter</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                    <Cloud className="w-4 h-4" />
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {authUser
                      ? `Session rechargée pour ${authUser.email}. Reconnectez votre compte Google pour sauvegarder et restaurer votre progression dans Google Drive.`
                      : 'Connectez-vous avec votre compte Google pour sauvegarder votre progression directement dans votre espace privé Google Drive.'}
                  </p>
                </div>
                <GoogleSignInButton
                  id="google-sign-in-btn"
                  onClick={() => void handleGoogle()}
                  loading={googleLoading}
                  label={authUser ? 'Reconnecter Google Drive' : 'Continuer avec Google'}
                />
                {googleError && (
                  <p className="text-[11px] text-rose-400 font-semibold">{googleError}</p>
                )}
              </>
            )}
          </div>

          {/* Local Profile Switcher */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-300 flex items-center gap-1.5">
                <LogIn className="w-3.5 h-3.5 text-cyan-400" />
                <span>Profils sur cet appareil</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsCreatingNew(!isCreatingNew)}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-bold transition flex items-center gap-1 cursor-pointer"
              >
                {isCreatingNew ? 'Voir profils locaux' : '+ Nouveau profil'}
              </button>
            </div>

            {isCreatingNew ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleConnect(emailInput, usernameInput);
                }}
                className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3"
              >
                <p className="text-[11px] text-slate-400">
                  Saisissez une adresse courriel pour basculer vers un profil local sur cet appareil :
                </p>

                <div className="space-y-2">
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="votre.courriel@exemple.com"
                      className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="Prénom ou Pseudo (optionnel)"
                      className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-cyan-500/20 active:scale-95 transition cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Charger ce profil</span>
                </button>
              </form>
            ) : (
              <div className="space-y-2">
                {savedAccounts.length > 0 ? (
                  savedAccounts.map((acc) => {
                    const isCurrent = acc.email.toLowerCase() === currentEmail;

                    return (
                      <div
                        key={acc.email}
                        className={`p-3 rounded-2xl border transition flex items-center justify-between gap-3 ${
                          isCurrent
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={acc.avatar}
                            alt={acc.username}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-white truncate block">
                              {acc.username}
                            </span>
                            <div className="text-[10px] text-slate-400 truncate">
                              {acc.email} · {acc.xp} XP · {acc.totalCompletedLessons} leçons
                            </div>
                          </div>
                        </div>

                        {isCurrent ? (
                          <span className="text-[10px] px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 font-black shrink-0 flex items-center gap-1">
                            <Check className="w-3 h-3" /> Actif
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleConnect(acc.email, acc.username)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-slate-200 text-xs font-bold shrink-0 transition active:scale-95 flex items-center gap-1 cursor-pointer"
                          >
                            <span>Charger</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="p-3 text-center rounded-2xl bg-slate-950/40 border border-slate-800 text-xs text-slate-400">
                    Votre progression est mise en cache localement en permanence.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Sauvegarde Google Drive privée (AppData).</span>
          <button
            type="button"
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
