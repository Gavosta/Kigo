import React from 'react';
import { Lock, Zap, X, Sparkles } from 'lucide-react';
import { Unit, UserStats } from '../types';
import { sounds } from '../utils/audio';

interface UnitUnlockModalProps {
  unit: Unit;
  stats: UserStats;
  onClose: () => void;
  onUnlockWithGems: (unitId: string, costGems: number) => boolean;
}

export const UnitUnlockModal: React.FC<UnitUnlockModalProps> = ({
  unit,
  stats,
  onClose,
  onUnlockWithGems,
}) => {
  const requiredXp = unit.requiredXp || 120;
  const currentXp = stats.xp;
  const xpNeeded = Math.max(0, requiredXp - currentXp);
  const xpPercent = Math.min(100, Math.round((currentXp / requiredXp) * 100));

  const handleUnlockClick = () => {
    const success = onUnlockWithGems(unit.id, 0);
    if (success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 kigo-modal-safe-top bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700/80 p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase text-amber-400">
                Unité verrouillée
              </span>
              <h3 className="text-sm font-bold text-white">
                Unité {unit.unitCode || unit.unitNumber} : {unit.title}
              </h3>
            </div>
          </div>
          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-slate-800 text-slate-400 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{unit.description}</p>

        {/* Progression par XP */}
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-emerald-400" />
              Progression XP requise
            </span>
            <span className="text-xs font-extrabold text-emerald-400 tabular-nums">
              {currentXp} / {requiredXp} XP
            </span>
          </div>

          <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
              style={{ width: `${xpPercent}%` }}
            />
          </div>

          <p className="text-xs text-slate-400">
            {xpNeeded > 0
              ? `Plus que ${xpNeeded} XP pour le déblocage automatique, ou accédez-y dès maintenant.`
              : 'Seuil XP atteint ! Cette unité peut être ouverte immédiatement.'}
          </p>
        </div>

        {/* Accès direct sans boutique */}
        <button
          id={`confirm-unlock-unit-${unit.id}`}
          onClick={handleUnlockClick}
          className="w-full min-h-[44px] py-3 px-4 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-2 transition active:scale-95 bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Ouvrir cette unité maintenant</span>
        </button>

        <div className="text-center">
          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
          >
            Continuer l'unité en cours
          </button>
        </div>
      </div>
    </div>
  );
};
