import React, { useState } from 'react';
import {
  X,
  User,
  Mail,
  ShieldCheck,
  RotateCcw,
  Check,
  Sparkles,
  ArrowRight,
  Flame,
  Zap,
  Globe2,
  Trophy,
  PlusCircle,
  LogIn,
  LogOut,
  RefreshCw,
  Clock,
  Loader2,
} from 'lucide-react';
import { UserStats } from '../types';
import { getSavedAccounts, SavedAccountSummary } from '../utils/storage';
import { sounds } from '../utils/audio';
import type { GoogleUser } from '../utils/googleAuth';
import { VoiceManager } from './VoiceManager';

interface AccountModalProps {
  stats: UserStats;
  onClose: () => void;
  onSwitchAccount: (email: string, username?: string) => void;
  onForceSync: () => void;
  authUser: GoogleUser | null;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  stats,
  onClose,
  onSwitchAccount,
  onForceSync,
  authUser,
  onGoogleSignIn,
  onGoogleSignOut,
}) => {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  const savedAccounts = getSavedAccounts();
  const currentEmail = (stats.email || 'Beauparlant224@gmail.com').toLowerCase();

  const handleConnect = (emailToUse: string, nameToUse?: string) => {
    if (!emailToUse.trim()) return;
    sounds.playVictory();
    onSwitchAccount(emailToUse.trim(), nameToUse?.trim());
    onClose();
  };

  const handleManualSync = () => {
    sounds.playTap();
    onForceSync();
    setSyncStatusMsg('Progression synchronisée et sauvegardée avec succès ! ☁️');
    setTimeout(() => setSyncStatusMsg(null), 3000);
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
      // Annulation volontaire par l'utilisateur : pas d'erreur à afficher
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-emerald-950/50 via-slate-900 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white">Connexion & Profil</h2>
              <p className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Sauvegarde automatique active
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sync Toast */}
        {syncStatusMsg && (
          <div className="bg-emerald-500/20 border-b border-emerald-500/30 px-4 py-2 text-xs text-emerald-300 font-semibold text-center animate-in fade-in">
            {syncStatusMsg}
          </div>
        )}

        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          <VoiceManager />
          {/* Active Profile Card */}
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider flex items-center justify-between">
              <span>Compte actuellement actif</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <Check className="w-3 h-3" /> Enregistrement continu
              </span>
            </div>

            <div className="flex items-center gap-3">
              <img
                src={stats.avatar}
                alt={stats.username}
                className="w-12 h-12 rounded-full border-2 border-emerald-400 ring-2 ring-emerald-400/20 object-cover"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black text-white truncate">{stats.username}</h3>
                  <span className="text-[10px] px-2 py-0.2 rounded-md bg-indigo-500/20 text-indigo-300 font-bold">
                    Niv. {stats.level}
                  </span>
                </div>
                <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                  <Mail className="w-3 h-3 shrink-0" />
                  <span className="truncate">{stats.email || 'Beauparlant224@gmail.com'}</span>
                </div>
              </div>
            </div>

            {/* Quick stats badges */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-center">
              <div className="p-1.5 rounded-xl bg-slate-900">
                <div className="text-xs font-black text-violet-400 flex items-center justify-center gap-1">
                  <Zap className="w-3 h-3 fill-violet-400" />
                  <span>{stats.xp}</span>
                </div>
                <span className="text-[9px] text-slate-400">Total XP</span>
              </div>
              <div className="p-1.5 rounded-xl bg-slate-900">
                <div className="text-xs font-black text-amber-400 flex items-center justify-center gap-1">
                  <Flame className="w-3 h-3 fill-amber-400" />
                  <span>{stats.streak} j</span>
                </div>
                <span className="text-[9px] text-slate-400">Série</span>
              </div>
              <div className="p-1.5 rounded-xl bg-slate-900">
                <div className="text-xs font-black text-cyan-400">
                  {stats.gems} 💎
                </div>
                <span className="text-[9px] text-slate-400">Gemmes</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Dernière synchro : {formatLastActive(stats.lastSyncTimestamp)}
              </span>

              <button
                id="modal-force-sync-btn"
                onClick={handleManualSync}
                className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 transition active:scale-95"
              >
                <RefreshCw className="w-3 h-3 text-emerald-400" />
                <span>Sauvegarder</span>
              </button>
            </div>
          </div>

          {/* Google account sync */}
          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2.5">
            {authUser ? (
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
                      <Check className="w-3 h-3 shrink-0" />
                      <span className="truncate">Synchronisé avec Google • {authUser.email}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleGoogleLogout}
                  className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Se déconnecter de Google</span>
                </button>
              </>
            ) : (
              <>
                <p className="text-[11px] text-slate-400">
                  Connectez-vous avec Google pour sauvegarder votre progression dans le cloud et la retrouver sur tous vos appareils.
                </p>
                <button
                  id="google-sign-in-btn"
                  onClick={handleGoogle}
                  disabled={googleLoading}
                  className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-black text-xs flex items-center justify-center gap-2 shadow-md active:scale-95 transition"
                >
                  {googleLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <svg viewBox="0 0 48 48" className="w-4 h-4" aria-hidden="true">
                      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
                      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
                      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.300 2.3-6.3 0-11.6-4.1-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z" />
                    </svg>
                  )}
                  <span>{googleLoading ? 'Connexion en cours…' : 'Continuer avec Google'}</span>
                </button>
                {googleError && (
                  <p className="text-[11px] text-rose-400 font-semibold">{googleError}</p>
                )}
              </>
            )}
          </div>

          {/* Reconnect / Switch Account Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-300 flex items-center gap-1.5">
                <LogIn className="w-3.5 h-3.5 text-cyan-400" />
                <span>Se Reconnecter ou Changer de Compte</span>
              </h4>
              <button
                onClick={() => setIsCreatingNew(!isCreatingNew)}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-bold transition flex items-center gap-1"
              >
                {isCreatingNew ? 'Voir comptes enregistrés' : '+ Nouveau compte'}
              </button>
            </div>

            {/* If creating / entering new email */}
            {isCreatingNew ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleConnect(emailInput, usernameInput);
                }}
                className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3"
              >
                <p className="text-[11px] text-slate-400">
                  Saisissez votre adresse courriel pour vous reconnecter à votre progression enregistrée ou pour démarrer un nouveau profil :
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

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-cyan-500/20 active:scale-95 transition"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Se connecter & Charger la progression</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Saved Accounts List on this Device */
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
                            className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-white truncate">
                                {acc.username}
                              </span>
                              <span className="text-[9px] px-1.5 py-0.2 rounded-md bg-slate-800 text-slate-300 font-bold">
                                Niv. {acc.level}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {acc.email} • {acc.xp} XP • {acc.totalCompletedLessons} leçons
                            </div>
                          </div>
                        </div>

                        {isCurrent ? (
                          <span className="text-[10px] px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 font-black shrink-0 flex items-center gap-1">
                            <Check className="w-3 h-3" /> Connecté
                          </span>
                        ) : (
                          <button
                            onClick={() => handleConnect(acc.email, acc.username)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-slate-200 text-xs font-bold shrink-0 transition active:scale-95 flex items-center gap-1"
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
                    Votre progression actuelle est sauvegardée en permanence sur cet appareil.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Toutes les données sont conservées automatiquement.</span>
          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
