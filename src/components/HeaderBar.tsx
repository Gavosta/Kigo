import React, { useState } from 'react';
import {
  Flame,
  Gem,
  Heart,
  ChevronDown,
  Sparkles,
  Shield,
  CloudCheck,
  Check,
  Trophy,
  Crown,
  Database,
  User,
  X,
  Calendar,
  Zap,
} from 'lucide-react';
import { UserStats, Language } from '../types';
import { SUPPORTED_LANGUAGES } from '../data/learningData';
import { sounds } from '../utils/audio';
import { calculateLevelInfo } from '../utils/levels';

interface HeaderBarProps {
  stats: UserStats;
  onLanguageChange: (langId: Language['id']) => void;
  onOpenShop: () => void;
  onOpenLevelModal?: () => void;
  onOpenAccountModal?: () => void;
  onForceSync?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  stats,
  onLanguageChange,
  onOpenShop,
  onOpenLevelModal,
  onOpenAccountModal,
  onForceSync,
}) => {
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showStreakModal, setShowStreakModal] = useState(false);
  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.id === stats.selectedLanguage) || SUPPORTED_LANGUAGES[0];
  const levelInfo = calculateLevelInfo(stats.xp);

  const isFieryStreak = stats.streak > 3;

  const handleLangSelect = (langId: Language['id']) => {
    sounds.playTap();
    onLanguageChange(langId);
    setShowLangMenu(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-2.5">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
        {/* Left: Brand mark & Language selector */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <img
              src="/kigo-logo.png"
              alt="Logo Kigo"
              className="h-8 w-8 rounded-xl object-cover shadow-lg shadow-cyan-950/30"
            />
            <span className="font-extrabold tracking-tight text-white text-base sm:text-lg">
              Kigo
            </span>
            <span className="hidden sm:inline-block text-[11px] font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-md">
              Pro Studio
            </span>
          </div>

          <div className="relative">
            <button
              id="language-selector-btn"
              onClick={() => {
                sounds.playTap();
                setShowLangMenu(!showLangMenu);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 transition active:scale-95 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <span className="text-base leading-none">{currentLang.flag}</span>
              <span className="hidden xs:inline">{currentLang.name}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {showLangMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowLangMenu(false)}
                />
                <div className="absolute left-0 mt-2 w-64 max-h-80 overflow-y-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-150 divide-y divide-slate-800">
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Langue d'apprentissage</span>
                    <span className="text-[10px] text-emerald-400 font-bold">{SUPPORTED_LANGUAGES.length} langues</span>
                  </div>
                  <div className="py-1 space-y-0.5">
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <button
                        key={lang.id}
                        onClick={() => handleLangSelect(lang.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-medium transition cursor-pointer ${
                          stats.selectedLanguage === lang.id
                            ? 'bg-emerald-950/60 text-emerald-300 font-bold border border-emerald-800/50'
                            : 'hover:bg-slate-800 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{lang.flag}</span>
                          <div>
                            <span className="block font-bold">{lang.name}</span>
                            <span className="text-[10px] text-slate-400">{lang.nativeName}</span>
                          </div>
                        </div>
                        {stats.selectedLanguage === lang.id && (
                          <Check className="w-4 h-4 text-emerald-400" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Level, Streak, Gems, Hearts */}
        <div className="flex items-center gap-2">
          {/* Level Pill */}
          <button
            id="header-level-pill"
            onClick={() => {
              sounds.playTap();
              if (onOpenLevelModal) onOpenLevelModal();
              else onOpenShop();
            }}
            title={
              levelInfo.isRecapLevel
                ? `👑 NIVEAU DE RÉCAPITULATION ${levelInfo.level} DÉBLOQUÉ ! Cliquez pour ouvrir l'échelle et passer le bilan.`
                : `Niveau ${levelInfo.level} • ${levelInfo.title} (${stats.xp} XP total)`
            }
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-bold text-xs cursor-pointer transition active:scale-95 ${
              levelInfo.isRecapLevel
                ? 'bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 border border-amber-400 text-amber-300 ring-1 ring-amber-400/40 shadow-sm shadow-amber-500/20 animate-pulse'
                : 'bg-indigo-950/40 hover:bg-indigo-900/40 border border-indigo-800/50 text-indigo-300'
            }`}
          >
            {levelInfo.isRecapLevel ? (
              <Crown className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            ) : (
              <Trophy className="w-3.5 h-3.5 text-indigo-400" />
            )}
            <span>Niv. {levelInfo.level}</span>
            {levelInfo.isRecapLevel && (
              <Sparkles className="w-3 h-3 text-amber-400" />
            )}
          </button>

          {/* Visual Streak Counter Pill with Fire Animation */}
          <button
            id="streak-counter-pill"
            onClick={() => {
              sounds.playTap();
              setShowStreakModal(true);
            }}
            title={`Série d'apprentissage : ${stats.streak} jour${stats.streak > 1 ? 's' : ''} consécutif${stats.streak > 1 ? 's' : ''}${isFieryStreak ? ' • Série ardente active 🔥' : ''}`}
            className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer select-none active:scale-95 ${
              isFieryStreak
                ? 'bg-gradient-to-r from-amber-950/80 via-orange-950/90 to-red-950/80 border border-orange-500/80 text-amber-200 animate-fire-glow shadow-md shadow-orange-950/50'
                : 'bg-amber-950/30 hover:bg-amber-900/40 border border-amber-800/40 text-amber-300'
            }`}
          >
            {/* Animated fire embers rising when streak > 3 */}
            {isFieryStreak && (
              <div className="absolute inset-0 pointer-events-none overflow-visible">
                <span className="absolute top-0 left-2 w-1.5 h-1.5 rounded-full bg-amber-300 opacity-90 animate-ember-1" />
                <span className="absolute top-1 left-4 w-1 h-1 rounded-full bg-orange-400 opacity-80 animate-ember-2" />
                <span className="absolute -top-0.5 left-6 w-1.5 h-1.5 rounded-full bg-yellow-200 opacity-90 animate-ember-3" />
              </div>
            )}

            {/* Flame Icon with Fire Animation when streak > 3 */}
            <div className={`relative flex items-center justify-center shrink-0 ${isFieryStreak ? 'animate-fire-flicker' : ''}`}>
              <Flame
                className={`w-4 h-4 transition-all ${
                  isFieryStreak
                    ? 'text-amber-300 fill-orange-500 drop-shadow-[0_0_8px_rgba(249,115,22,0.9)]'
                    : stats.streak > 0
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-slate-500'
                }`}
              />
            </div>

            {/* Streak Number & Label */}
            <div className="flex items-center gap-1 leading-none">
              <span className={`tabular-nums font-black ${isFieryStreak ? 'text-amber-200' : 'text-amber-300'}`}>
                {stats.streak}
              </span>
              <span className="text-[11px] font-semibold text-amber-300/80">
                {stats.streak > 1 ? 'jours' : 'j'}
              </span>
            </div>

            {/* Shield Freeze Icon */}
            {stats.streakFreezes > 0 && (
              <span title="Protection de série active" className="inline-flex">
                <Shield className="w-3 h-3 text-cyan-400 fill-cyan-400/30" />
              </span>
            )}
          </button>

          {/* Gems Counter */}
          <div
            id="gems-counter-pill"
            title={`${stats.gems} gemmes d'apprentissage`}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-cyan-950/30 border border-cyan-800/40 text-cyan-300 font-bold text-xs cursor-pointer hover:bg-cyan-900/40 transition"
            onClick={onOpenShop}
          >
            <Gem className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400" />
            <span>{stats.gems}</span>
          </div>

          {/* Hearts / Stamina */}
          <div
            id="hearts-counter-pill"
            title={`${stats.hearts} / ${stats.maxHearts} cœurs de pratique`}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-950/30 border border-rose-800/40 text-rose-300 font-bold text-xs cursor-pointer hover:bg-rose-900/40 transition"
            onClick={onOpenShop}
          >
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>{stats.hearts}</span>
          </div>

          {/* Cloud Auto-Save & Database Sync Indicator */}
          <button
            id="header-cloud-sync-btn"
            onClick={() => {
              sounds.playTap();
              if (onForceSync) onForceSync();
              else if (onOpenAccountModal) onOpenAccountModal();
              else onOpenShop();
            }}
            title={`Compte: ${stats.email || 'Beauparlant224@gmail.com'} • Synchronisé avec la base de données Kigo (cliquez pour forcer la synchronisation)`}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-800/50 text-emerald-300 font-bold text-xs cursor-pointer transition active:scale-95"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px]">BDD Synchronisée</span>
          </button>
        </div>
      </div>

      {/* Streak Information & Milestones Modal */}
      {showStreakModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center ${
                    isFieryStreak
                      ? 'bg-orange-500/20 border border-orange-500/40 text-orange-400'
                      : 'bg-amber-500/20 border border-amber-500/30 text-amber-400'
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
                  <h3 className="text-sm font-black text-white">Série d'Apprentissage</h3>
                  <span className="text-[11px] text-slate-400">Régularité et constance quotidienne</span>
                </div>
              </div>

              <button
                id="close-streak-modal-btn"
                onClick={() => {
                  sounds.playTap();
                  setShowStreakModal(false);
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Streak Hero Card with Fire Animation if > 3 */}
            <div
              className={`p-5 rounded-3xl text-center space-y-2 relative overflow-hidden ${
                isFieryStreak
                  ? 'bg-gradient-to-b from-orange-950/50 via-slate-900 to-slate-950 border border-orange-500/50 animate-fire-glow'
                  : 'bg-gradient-to-b from-amber-950/40 to-slate-900 border border-amber-500/30'
              }`}
            >
              {/* Embers container */}
              {isFieryStreak && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  <span className="absolute bottom-6 left-1/3 w-1.5 h-1.5 rounded-full bg-amber-300 opacity-80 animate-ember-1" />
                  <span className="absolute bottom-8 left-1/2 w-2 h-2 rounded-full bg-orange-400 opacity-80 animate-ember-2" />
                  <span className="absolute bottom-5 right-1/3 w-1.5 h-1.5 rounded-full bg-yellow-200 opacity-90 animate-ember-3" />
                </div>
              )}

              <div className="relative inline-flex items-center justify-center p-3 mb-1">
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center ${
                    isFieryStreak
                      ? 'bg-gradient-to-tr from-red-600/30 via-orange-500/40 to-amber-400/40 ring-4 ring-orange-500/30'
                      : 'bg-amber-500/15 ring-2 ring-amber-500/30'
                  }`}
                >
                  <Flame
                    className={`w-10 h-10 ${
                      isFieryStreak
                        ? 'text-amber-300 fill-orange-500 animate-fire-flicker drop-shadow-[0_0_12px_rgba(249,115,22,1)]'
                        : 'text-amber-400 fill-amber-400'
                    }`}
                  />
                </div>
              </div>

              <div className="text-3xl font-black text-white tracking-tight flex items-center justify-center gap-1.5">
                <span>{stats.streak}</span>
                <span className="text-lg font-bold text-amber-300">
                  jour{stats.streak > 1 ? 's' : ''} consécutif{stats.streak > 1 ? 's' : ''}
                </span>
              </div>

              {isFieryStreak ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/20 border border-orange-500/40 text-orange-200 text-xs font-black">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Série Ardente Active (+ de 3 jours) !</span>
                </div>
              ) : (
                <p className="text-xs text-amber-300/90 font-medium">
                  Atteignez plus de 3 jours consécutifs pour débloquer la Flamme Ardente animée !
                </p>
              )}
            </div>

            {/* Today status */}
            <div
              className={`p-3 rounded-2xl border text-xs flex items-center gap-2.5 ${
                stats.streakActiveToday
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                  : 'bg-amber-950/40 border-amber-500/40 text-amber-200'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                  stats.streakActiveToday
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-amber-500/20 text-amber-400'
                }`}
              >
                {stats.streakActiveToday ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : (
                  <Calendar className="w-4 h-4" />
                )}
              </div>
              <div className="text-[11px] leading-snug">
                {stats.streakActiveToday ? (
                  <span>
                    <strong>Objectif du jour accompli !</strong> Votre flamme est alimentée pour aujourd'hui.
                  </span>
                ) : (
                  <span>
                    <strong>Session du jour en attente :</strong> Complétez une leçon aujourd'hui pour faire passer votre série à {stats.streak + 1} jours !
                  </span>
                )}
              </div>
            </div>

            {/* Streak Freeze & Protection */}
            <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-cyan-400 fill-cyan-400/20" />
                <div>
                  <span className="font-bold text-slate-200">Gels de série (Protection)</span>
                  <p className="text-[10px] text-slate-400">Protège votre série si vous manquez un jour</p>
                </div>
              </div>
              <span className="font-black text-cyan-300 px-2 py-0.5 rounded-lg bg-cyan-950/60 border border-cyan-800/40">
                {stats.streakFreezes} actif{stats.streakFreezes > 1 ? 's' : ''}
              </span>
            </div>

            {/* Milestone Ladder */}
            <div className="p-3 rounded-2xl bg-slate-950/40 border border-slate-800 space-y-2">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                Jalons de Série
              </span>
              <div className="grid grid-cols-4 gap-1.5 text-center text-[10px]">
                <div
                  className={`p-1.5 rounded-xl border ${
                    stats.streak >= 1
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="font-bold">1 jour</div>
                  <div className="text-[9px]">Départ</div>
                </div>
                <div
                  className={`p-1.5 rounded-xl border ${
                    stats.streak > 3
                      ? 'bg-orange-950/60 border-orange-500/50 text-orange-300 font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="font-bold">4 jours</div>
                  <div className="text-[9px]">🔥 Ardente</div>
                </div>
                <div
                  className={`p-1.5 rounded-xl border ${
                    stats.streak >= 7
                      ? 'bg-amber-950/50 border-amber-500/40 text-amber-300'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="font-bold">7 jours</div>
                  <div className="text-[9px]">1 Semaine</div>
                </div>
                <div
                  className={`p-1.5 rounded-xl border ${
                    stats.streak >= 30
                      ? 'bg-purple-950/50 border-purple-500/40 text-purple-300'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="font-bold">30 jours</div>
                  <div className="text-[9px]">Légende</div>
                </div>
              </div>
            </div>

            {/* Action button */}
            <button
              id="confirm-streak-modal-btn"
              onClick={() => {
                sounds.playTap();
                setShowStreakModal(false);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs transition shadow-md active:scale-98"
            >
              Compris, continuer à pratiquer
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
