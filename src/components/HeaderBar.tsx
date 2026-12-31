import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Flame,
  ChevronDown,
  Sparkles,
  Shield,
  Check,
  X,
  Calendar,
  Zap,
  CloudCheck,
  Cloud,
} from 'lucide-react';
import { UserStats, Language } from '../types';
import { SUPPORTED_LANGUAGES } from '../data/learningData';
import { sounds } from '../utils/audio';

interface HeaderBarProps {
  stats: UserStats;
  activeTabLabel?: string;
  isDriveConnected?: boolean;
  hasPendingDriveSync?: boolean;
  onLanguageChange: (langId: Language['id']) => void;
  onOpenShop?: () => void;
  onOpenLevelModal?: () => void;
  onForceSync?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  stats,
  activeTabLabel,
  isDriveConnected = false,
  hasPendingDriveSync = false,
  onLanguageChange,
  onOpenLevelModal,
  onForceSync,
}) => {
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showStreakModal, setShowStreakModal] = useState(false);
  const currentLang =
    SUPPORTED_LANGUAGES.find((l) => l.id === stats.selectedLanguage) || SUPPORTED_LANGUAGES[0];

  const isFieryStreak = stats.streak > 3;

  const handleLangSelect = (langId: Language['id']) => {
    sounds.playTap();
    onLanguageChange(langId);
    setShowLangMenu(false);
  };

  return (
    <header className="shrink-0 z-30 h-14 bg-slate-950 border-b border-slate-800/80 px-3 sm:px-6 flex items-center">
      <div className="w-full flex items-center justify-between gap-3">
        {/* Zone 1: Brand mark on mobile, section title on desktop */}
        <div className="flex items-center gap-2.5 shrink-0 min-w-0">
          <div className="flex items-center gap-2.5 lg:hidden">
            <img
              src="/favicon-32x32.png"
              alt="Logo Kigo"
              className="h-8 w-8 rounded-xl object-cover shadow-md shadow-cyan-950/30"
            />
            <span className="font-extrabold tracking-tight text-white text-lg whitespace-nowrap">
              Kigo
            </span>
          </div>
          {activeTabLabel && (
            <span className="hidden lg:inline font-display font-bold text-white text-base tracking-tight whitespace-nowrap truncate">
              {activeTabLabel}
            </span>
          )}
        </div>

        {/* Zone 2: Active Language Selector */}
        <div className="relative">
          <button
            id="language-selector-btn"
            type="button"
            onClick={() => {
              sounds.playTap();
              setShowLangMenu(!showLangMenu);
            }}
            className="min-h-[38px] flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 transition active:scale-95 text-xs font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
          >
            <span className="text-base leading-none">{currentLang.flag}</span>
            <span>{currentLang.name}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showLangMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowLangMenu(false)}
              />
              <div className="absolute left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 mt-1.5 w-60 max-h-72 overflow-y-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 p-1 divide-y divide-slate-800">
                <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                  <span>Langue d'apprentissage</span>
                  <span className="text-emerald-400 tabular-nums">{SUPPORTED_LANGUAGES.length}</span>
                </div>
                <div className="py-0.5 space-y-0.5">
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => handleLangSelect(lang.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left text-xs font-medium transition cursor-pointer ${
                        stats.selectedLanguage === lang.id
                          ? 'bg-emerald-950/60 text-emerald-300 font-bold border border-emerald-800/50'
                          : 'hover:bg-slate-800 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base leading-none shrink-0">{lang.flag}</span>
                        <div className="flex items-baseline gap-1.5 min-w-0 truncate">
                          <span className="font-bold truncate">{lang.name}</span>
                          <span className="text-[10px] text-slate-400 truncate">{lang.nativeName}</span>
                        </div>
                      </div>
                      {stats.selectedLanguage === lang.id && (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Zone 3: Quick actions (desktop: Drive + XP + streak; mobile: streak) */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden lg:flex items-center gap-2">
            {onForceSync && (
              <button
                type="button"
                id="header-drive-sync-btn"
                onClick={() => {
                  sounds.playTap();
                  onForceSync();
                }}
                title={
                  isDriveConnected
                    ? hasPendingDriveSync
                      ? 'Synchroniser les modifications sur Google Drive'
                      : 'Google Drive connecté'
                    : 'Connecter Google Drive'
                }
                className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 cursor-pointer whitespace-nowrap ${
                  isDriveConnected
                    ? hasPendingDriveSync
                      ? 'bg-amber-500/10 border-amber-500/35 text-amber-300 hover:bg-amber-500/20'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {isDriveConnected ? (
                  <CloudCheck className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="hidden xl:inline">
                  {isDriveConnected
                    ? hasPendingDriveSync
                      ? 'À synchro'
                      : 'Drive'
                    : 'Drive'}
                </span>
              </button>
            )}
            {onOpenLevelModal && (
              <button
                type="button"
                id="header-level-btn"
                onClick={() => {
                  sounds.playTap();
                  onOpenLevelModal();
                }}
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-violet-300 flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap tabular-nums"
              >
                <Zap className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span>Niv. {stats.level} · {stats.xp} XP</span>
              </button>
            )}
          </div>

          <button
            id="streak-counter-pill"
            type="button"
            onClick={() => {
              sounds.playTap();
              setShowStreakModal(true);
            }}
            title={`Série d'apprentissage : ${stats.streak} jour${stats.streak > 1 ? 's' : ''}`}
            className={`min-h-[38px] relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer select-none active:scale-95 whitespace-nowrap ${
              isFieryStreak
                ? 'bg-gradient-to-r from-amber-950/80 via-orange-950/90 to-red-950/80 border border-orange-500/70 text-amber-200 animate-fire-glow'
                : 'bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-300'
            }`}
          >
            <Flame
              className={`w-4 h-4 shrink-0 ${
                isFieryStreak
                  ? 'text-amber-300 fill-orange-500 animate-fire-flicker'
                  : stats.streak > 0
                  ? 'text-amber-400 fill-amber-400'
                  : 'text-slate-500'
              }`}
            />
            <span className="tabular-nums font-bold">
              {stats.streak} j
            </span>
          </button>
        </div>
      </div>

      {/* Streak Information Modal rendered in portal so it is never clipped by header */}
      {showStreakModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 kigo-modal-safe-top bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setShowStreakModal(false)}
          >
            <div
              className="w-full max-w-md max-h-[calc(100dvh-2rem-var(--kigo-safe-top))] overflow-y-auto bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isFieryStreak
                        ? 'bg-orange-500/20 border border-orange-500/40 text-orange-400'
                        : 'bg-amber-500/15 border border-amber-500/30 text-amber-400'
                    }`}
                  >
                    <Flame
                      className={`w-5 h-5 ${
                        isFieryStreak
                          ? 'fill-orange-500 animate-fire-flicker text-amber-300'
                          : 'fill-amber-400'
                      }`}
                    />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Série d'apprentissage</h3>
                    <span className="text-xs text-slate-400">Régularité quotidienne</span>
                  </div>
                </div>

                <button
                  id="close-streak-modal-btn"
                  type="button"
                  onClick={() => {
                    sounds.playTap();
                    setShowStreakModal(false);
                  }}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div
                className={`p-5 rounded-2xl text-center space-y-2 border ${
                  isFieryStreak
                    ? 'bg-gradient-to-b from-orange-950/40 to-slate-950 border-orange-500/40'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 flex items-center justify-center">
                  <Flame
                    className={`w-8 h-8 ${
                      isFieryStreak
                        ? 'text-amber-300 fill-orange-500 animate-fire-flicker'
                        : 'text-amber-400 fill-amber-400'
                    }`}
                  />
                </div>

                <div className="text-3xl font-extrabold text-white tracking-tight tabular-nums">
                  {stats.streak} jour{stats.streak > 1 ? 's' : ''}
                </div>

                {isFieryStreak ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-300">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>Série ardente active</span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Complétez 4 jours consécutifs pour allumer la flamme ardente.
                  </p>
                )}
              </div>

              <div
                className={`p-3 rounded-2xl border text-xs flex items-center gap-2.5 ${
                  stats.streakActiveToday
                    ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    stats.streakActiveToday
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  {stats.streakActiveToday ? (
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  ) : (
                    <Calendar className="w-4 h-4" />
                  )}
                </div>
                <div className="text-xs leading-snug">
                  {stats.streakActiveToday
                    ? "Objectif du jour accompli : votre série est validée pour aujourd'hui."
                    : `Terminez une leçon aujourd'hui pour passer à ${stats.streak + 1} jour(s).`}
                </div>
              </div>

              {stats.streakFreezes > 0 && (
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-cyan-400" />
                    <span className="font-semibold text-slate-200">Protections actives</span>
                  </div>
                  <span className="font-bold text-cyan-300 tabular-nums">{stats.streakFreezes}</span>
                </div>
              )}

              <button
                id="confirm-streak-modal-btn"
                type="button"
                onClick={() => {
                  sounds.playTap();
                  setShowStreakModal(false);
                }}
                className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition active:scale-98 cursor-pointer"
              >
                Continuer
              </button>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
};
