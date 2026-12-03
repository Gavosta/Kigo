import React from 'react';
import { Lock, Gem, Zap, Check, X, ShieldAlert, Sparkles, Trophy } from 'lucide-react';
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
  const costGems = unit.unlockCostGems || 40;
  const currentXp = stats.xp;
  const currentGems = stats.gems;
  const canAffordGems = currentGems >= costGems;
  const xpNeeded = Math.max(0, requiredXp - currentXp);
  const xpPercent = Math.min(100, Math.round((currentXp / requiredXp) * 100));

  const handleUnlockClick = () => {
    const success = onUnlockWithGems(unit.id, costGems);
    if (success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700/80 p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase text-amber-400">Unité Verrouillée</span>
              <h3 className="text-sm font-black text-white">Unité {unit.unitNumber} : {unit.title}</h3>
            </div>
          </div>
          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          {unit.description}
        </p>

        {/* Option 1: Progression par XP (Automatique & Gratuite) */}
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-emerald-400" />
              Option 1 : Progression par XP
            </span>
            <span className="text-[11px] font-black text-emerald-400">
              {currentXp} / {requiredXp} XP
            </span>
          </div>

          <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
              style={{ width: `${xpPercent}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-400">
            {xpNeeded > 0
              ? `Plus que ${xpNeeded} XP pour le déblocage automatique ! Continuez vos leçons pour progresser.`
              : 'Seuil XP atteint ! Cette unité sera débloquée.'}
          </p>
        </div>

        {/* Option 2: Déblocage Immédiat avec des Gemmes / Points */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-950/40 to-slate-950 border border-cyan-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
              <Gem className="w-4 h-4 text-cyan-400" />
              Option 2 : Déblocage Instantané
            </span>
            <span className="text-xs font-black text-cyan-400 flex items-center gap-1">
              {costGems} 💎
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Votre solde de gemmes :</span>
            <span className="font-black text-slate-200">{currentGems} 💎</span>
          </div>

          <button
            id={`confirm-unlock-unit-${unit.id}`}
            disabled={!canAffordGems}
            onClick={handleUnlockClick}
            className={`w-full py-2.5 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition active:scale-95 ${
              canAffordGems
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 hover:brightness-110 shadow-lg shadow-cyan-500/20'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {canAffordGems
                ? `Débloquer maintenant (${costGems} 💎)`
                : `Il vous manque ${costGems - currentGems} 💎`}
            </span>
          </button>
        </div>

        {/* Footer info */}
        <div className="text-center">
          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="text-xs text-slate-400 hover:text-slate-200 underline"
          >
            Continuer l'entraînement
          </button>
        </div>
      </div>
    </div>
  );
};
