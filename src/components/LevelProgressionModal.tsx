import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Trophy,
  Crown,
  Sparkles,
  CheckCircle2,
  Lock,
  ArrowRight,
  Zap,
  RotateCcw,
  Gem,
  ChevronDown,
  Target,
  Compass,
} from 'lucide-react';
import {
  calculateLevelInfo,
  UNIT_CATEGORIES,
  LEVEL_THRESHOLDS,
  LevelThreshold,
} from '../utils/levels';
import { sounds } from '../utils/audio';

interface LevelProgressionModalProps {
  xp: number;
  recapCompletedLevels?: number[];
  onStartRecap?: (level: number) => void;
  onClose: () => void;
  onResetProgress?: () => void;
}

type LevelFilterTab =
  | 'focus'
  | 'recaps'
  | 'range_1_10'
  | 'range_11_20'
  | 'range_21_30'
  | 'range_31_40'
  | 'range_41_50'
  | 'range_51_60'
  | 'range_61_75'
  | 'all';

export const LevelProgressionModal: React.FC<LevelProgressionModalProps> = ({
  xp,
  recapCompletedLevels = [],
  onStartRecap,
  onClose,
  onResetProgress,
}) => {
  const currentInfo = calculateLevelInfo(xp);
  const [activeTab, setActiveTab] = useState<LevelFilterTab>('focus');
  const [selectedJumpLevel, setSelectedJumpLevel] = useState<number>(currentInfo.level);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const currentLevelRowRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to current level row when switching to 'all'
  useEffect(() => {
    if (activeTab === 'all' && currentLevelRowRef.current) {
      currentLevelRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeTab]);

  // Find the highest unlocked recap level that has not been done yet, or the closest one
  const nextRecapThreshold = LEVEL_THRESHOLDS.find(
    (t) => t.isRecapLevel && t.level > currentInfo.level
  );
  const currentRecapAvailable = LEVEL_THRESHOLDS.find(
    (t) => t.isRecapLevel && t.level <= currentInfo.level && !recapCompletedLevels.includes(t.level)
  );

  // Filter levels based on the active tab
  const displayedLevels: LevelThreshold[] = (() => {
    switch (activeTab) {
      case 'focus':
        // Shows current level + adjacent milestones + closest recap, zero scrolling needed!
        return LEVEL_THRESHOLDS.filter((lvl) => {
          const isCurrent = lvl.level === currentInfo.level;
          const isNext = lvl.level === currentInfo.level + 1;
          const isPrev = lvl.level === Math.max(0, currentInfo.level - 1);
          const isRecap = lvl.isRecapLevel && Math.abs(lvl.level - currentInfo.level) <= 5;
          return isCurrent || isNext || isPrev || isRecap;
        });

      case 'recaps':
        // Shows all 15 recap levels
        return LEVEL_THRESHOLDS.filter((lvl) => lvl.isRecapLevel);

      case 'range_1_10':
        return LEVEL_THRESHOLDS.filter((lvl) => lvl.level >= 0 && lvl.level <= 10);

      case 'range_11_20':
        return LEVEL_THRESHOLDS.filter((lvl) => lvl.level >= 11 && lvl.level <= 20);

      case 'range_21_30':
        return LEVEL_THRESHOLDS.filter((lvl) => lvl.level >= 21 && lvl.level <= 30);

      case 'range_31_40':
        return LEVEL_THRESHOLDS.filter((lvl) => lvl.level >= 31 && lvl.level <= 40);

      case 'range_41_50':
        return LEVEL_THRESHOLDS.filter((lvl) => lvl.level >= 41 && lvl.level <= 50);

      case 'range_51_60':
        return LEVEL_THRESHOLDS.filter((lvl) => lvl.level >= 51 && lvl.level <= 60);

      case 'range_61_75':
        return LEVEL_THRESHOLDS.filter((lvl) => lvl.level >= 61 && lvl.level <= 75);

      case 'all':
      default:
        return LEVEL_THRESHOLDS;
    }
  })();

  const handleSelectJump = (levelNum: number) => {
    sounds.playTap();
    setSelectedJumpLevel(levelNum);

    // Automatically switch to the range containing that level
    if (levelNum <= 10) setActiveTab('range_1_10');
    else if (levelNum <= 20) setActiveTab('range_11_20');
    else if (levelNum <= 30) setActiveTab('range_21_30');
    else if (levelNum <= 40) setActiveTab('range_31_40');
    else if (levelNum <= 50) setActiveTab('range_41_50');
    else if (levelNum <= 60) setActiveTab('range_51_60');
    else setActiveTab('range_61_75');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 kigo-modal-safe-top bg-slate-950/85 backdrop-blur-md">
      <div className="w-full max-w-lg max-h-[88vh] rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Échelle des Niveaux Kigo</h3>
              <p className="text-[11px] text-slate-400">
                75 Niveaux • 15 Bilans de récapitulation (tous les 5 niveaux)
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User Current Level Executive Status Banner */}
        <div className="p-4 bg-gradient-to-br from-emerald-950/60 via-slate-900 to-indigo-950/50 border-b border-slate-800 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{currentInfo.categoryBadge}</span>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 block">
                  Votre Statut Actuel
                </span>
                <h4 className="text-base font-black text-white flex items-center gap-1.5">
                  <span>Niveau {currentInfo.level} • {currentInfo.title}</span>
                  {currentInfo.isRecapLevel && (
                    <Crown className="w-4 h-4 text-amber-400 fill-amber-400 inline" />
                  )}
                </h4>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-black text-amber-400">{xp} XP Total</span>
              <span className="text-[10px] text-slate-400 block">{currentInfo.categoryName}</span>
            </div>
          </div>

          {/* Progress Bar to next level */}
          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-300">
                Progression vers Niveau {Math.min(50, currentInfo.level + 1)}
              </span>
              <span className="font-black text-emerald-400">
                {currentInfo.progressPercent}% ({currentInfo.xpToNextLevel} XP requis)
              </span>
            </div>
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                style={{ width: `${currentInfo.progressPercent}%` }}
              />
            </div>
          </div>

          {/* Direct Recap Action: If a recap challenge is available right now, display it with zero scrolling needed! */}
          {currentRecapAvailable && onStartRecap && (
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-between gap-2 shadow-sm">
              <div className="flex items-center gap-2 min-w-0">
                <Crown className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                <span className="text-xs font-black text-amber-300 truncate tabular-nums">
                  Bilan Niv. {currentRecapAvailable.level} disponible (+{currentRecapAvailable.recapRewardXp || 40} XP)
                </span>
              </div>
              <button
                onClick={() => {
                  sounds.playTap();
                  onClose();
                  onStartRecap(currentRecapAvailable.level);
                }}
                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shrink-0 transition active:scale-95 shadow-md cursor-pointer"
              >
                Lancer le bilan
              </button>
            </div>
          )}
        </div>

        {/* OPTIMIZED FAST SELECTOR BAR (No endless scrolling required!) */}
        <div className="p-2.5 bg-slate-950 border-b border-slate-800 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase font-black tracking-wider text-slate-400">
              Sélecteur Rapide
            </span>

            {/* Direct Level Picker Dropdown */}
            <div className="relative">
              <select
                id="direct-level-jump-select"
                value={selectedJumpLevel}
                onChange={(e) => handleSelectJump(Number(e.target.value))}
                className="text-[11px] font-bold bg-slate-900 border border-slate-700 text-slate-200 rounded-xl px-2.5 py-1 appearance-none pr-6 cursor-pointer hover:border-slate-500 transition focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {LEVEL_THRESHOLDS.map((lvl) => (
                  <option key={lvl.level} value={lvl.level}>
                    Niveau {lvl.level} : {lvl.title} {lvl.isRecapLevel ? '👑' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Quick Segment Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            <button
              onClick={() => {
                sounds.playTap();
                setActiveTab('focus');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 transition flex items-center gap-1 cursor-pointer ${
                activeTab === 'focus'
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>Mon Niveau</span>
            </button>

            <button
              onClick={() => {
                sounds.playTap();
                setActiveTab('recaps');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 transition flex items-center gap-1 cursor-pointer ${
                activeTab === 'recaps'
                  ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                  : 'bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 border border-amber-500/30'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Récapitulatifs (15)</span>
            </button>

            <button
              onClick={() => {
                sounds.playTap();
                setActiveTab('range_1_10');
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                activeTab === 'range_1_10'
                  ? 'bg-slate-700 text-white font-black'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
            >
              1–10
            </button>

            <button
              onClick={() => {
                sounds.playTap();
                setActiveTab('range_11_20');
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                activeTab === 'range_11_20'
                  ? 'bg-slate-700 text-white font-black'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
            >
              11–20
            </button>

            <button
              onClick={() => {
                sounds.playTap();
                setActiveTab('range_21_30');
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                activeTab === 'range_21_30'
                  ? 'bg-slate-700 text-white font-black'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
            >
              21–30
            </button>

            <button
              onClick={() => {
                sounds.playTap();
                setActiveTab('range_31_40');
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                activeTab === 'range_31_40'
                  ? 'bg-slate-700 text-white font-black'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
            >
              31–40
            </button>

            <button
              onClick={() => {
                sounds.playTap();
                setActiveTab('range_41_50');
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                activeTab === 'range_41_50'
                  ? 'bg-slate-700 text-white font-black'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
            >
              41–50
            </button>

            <button
              onClick={() => {
                sounds.playTap();
                setActiveTab('range_51_60');
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                activeTab === 'range_51_60'
                  ? 'bg-slate-700 text-white font-black'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
            >
              51–60
            </button>

            <button
              onClick={() => {
                sounds.playTap();
                setActiveTab('range_61_75');
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                activeTab === 'range_61_75'
                  ? 'bg-slate-700 text-white font-black'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
            >
              61–75
            </button>

            <button
              onClick={() => {
                sounds.playTap();
                setActiveTab('all');
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-indigo-600 text-white font-black'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
            >
              Tous (75)
            </button>
          </div>
        </div>

        {/* Scrollable Filtered Levels List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {displayedLevels.map((lvl) => {
            const isCompleted = xp >= lvl.minXp && lvl.level < currentInfo.level;
            const isCurrent = lvl.level === currentInfo.level;
            const isLocked = lvl.level > currentInfo.level;
            const isRecapDone = recapCompletedLevels.includes(lvl.level);
            const isRecapAvailable = !isLocked && lvl.isRecapLevel;
            const cat = UNIT_CATEGORIES.find((c) => c.id === lvl.category);

            if (lvl.isRecapLevel) {
              // SPECIAL RECAP LEVEL CARD
              return (
                <div
                  key={lvl.level}
                  ref={isCurrent ? currentLevelRowRef : null}
                  id={`recap-level-row-${lvl.level}`}
                  className={`p-3.5 rounded-2xl border transition space-y-2.5 ${
                    isRecapAvailable
                      ? 'bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-900 border-amber-500/60 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/30'
                      : isLocked
                      ? 'bg-slate-950/40 border-slate-800/80 opacity-70'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 shadow-md ${
                          isRecapAvailable
                            ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950 ring-2 ring-amber-400/50'
                            : 'bg-slate-800 border border-slate-700 text-amber-400'
                        }`}
                      >
                        <Crown className="w-5 h-5 fill-current" />
                      </div>

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" />
                            Niveau de Récapitulation • Palier {lvl.level}
                          </span>
                          {isCurrent && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded-md bg-emerald-500/20 text-emerald-300 font-black">
                              ACTUEL
                            </span>
                          )}
                        </div>

                        <h4 className="text-xs sm:text-sm font-black text-white">
                          {lvl.recapTitle || `Bilan Palier ${lvl.level} : ${lvl.title}`}
                        </h4>
                        <p className="text-[11px] text-slate-300 leading-snug">
                          {lvl.recapDescription || lvl.description}
                        </p>
                      </div>
                    </div>

                    {/* XP reward */}
                    <div className="text-right shrink-0 flex flex-col items-end gap-0.5">
                      <span className="text-xs font-black text-amber-300 tabular-nums">
                        +{lvl.recapRewardXp || 40} XP
                      </span>
                    </div>
                  </div>

                  {/* Recap Action / Status Button */}
                  <div className="pt-1 flex items-center justify-between gap-3 border-t border-slate-800/80">
                    <span className="text-[10px] font-bold text-slate-400">
                      {isLocked ? (
                        <span className="flex items-center gap-1">
                          <Lock className="w-3 h-3 text-slate-500" /> Atteindre {lvl.minXp} XP (Niv. {lvl.level})
                        </span>
                      ) : isRecapDone ? (
                        <span className="text-emerald-400 flex items-center gap-1 font-black">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Bilan Validé
                        </span>
                      ) : (
                        <span className="text-amber-300 font-bold">
                          ✨ Défi Récapitulatif Débloqué !
                        </span>
                      )}
                    </span>

                    {onStartRecap && !isLocked && (
                      <button
                        onClick={() => {
                          sounds.playTap();
                          onClose();
                          onStartRecap(lvl.level);
                        }}
                        className={`px-3 py-1.5 rounded-xl font-black text-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5 ${
                          isRecapDone
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                            : 'bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 shadow-md shadow-amber-400/25'
                        }`}
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>{isRecapDone ? 'Refaire le bilan' : 'Passer le bilan'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            // STANDARD LEVEL CARD
            return (
              <div
                key={lvl.level}
                ref={isCurrent ? currentLevelRowRef : null}
                className={`p-3 rounded-2xl border transition flex items-center justify-between gap-3 ${
                  isCurrent
                    ? 'bg-emerald-500/10 border-emerald-500/40 shadow-lg shadow-emerald-500/5 ring-1 ring-emerald-500/30'
                    : isCompleted
                    ? 'bg-slate-900/60 border-slate-800/80 text-slate-300'
                    : 'bg-slate-950/40 border-slate-850 opacity-70'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                      isCurrent
                        ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-400/50'
                        : isCompleted
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : isLocked ? (
                      <Lock className="w-4 h-4 text-slate-500" />
                    ) : (
                      lvl.level
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-black text-xs text-white">
                        Niveau {lvl.level} : {lvl.title}
                      </span>
                      {isCurrent && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded-md bg-emerald-500/20 text-emerald-300 font-black">
                          ACTUEL
                        </span>
                      )}
                      <span className="text-[9px] px-1.5 py-0.2 rounded-md bg-slate-800 text-slate-400 font-bold">
                        {cat?.shortName}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 truncate mt-0.5">{lvl.description}</p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className={`text-xs font-black block ${isCurrent ? 'text-emerald-400' : 'text-slate-300'}`}>
                    {lvl.minXp} XP
                  </span>
                  <span className="text-[9px] text-slate-500">
                    {isCompleted ? 'Validé' : isCurrent ? 'En cours' : `+${lvl.minXp - xp} XP`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 space-y-2 shrink-0">
          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition active:scale-98 cursor-pointer"
          >
            Continuer à pratiquer
          </button>

          {onResetProgress && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-1.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-[11px] font-bold flex items-center justify-center gap-1.5 transition active:scale-98 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
              <span>Réinitialiser mon profil</span>
            </button>
          )}

          {onResetProgress && confirmReset && (
            <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-center justify-between gap-2">
              <span className="text-[11px] text-rose-200 font-semibold">
                Remettre le profil à 0 XP ?
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetProgress();
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  Confirmer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
