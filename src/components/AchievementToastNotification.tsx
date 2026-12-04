import React from 'react';
import { Trophy, Sparkles, X, ChevronRight } from 'lucide-react';
import { Achievement } from '../types';
import { sounds } from '../utils/audio';

interface AchievementToastNotificationProps {
  achievement: Achievement;
  onOpenModal: () => void;
  onDismiss: () => void;
}

export const AchievementToastNotification: React.FC<AchievementToastNotificationProps> = ({
  achievement,
  onOpenModal,
  onDismiss,
}) => {
  return (
    <div
      id="achievement-toast-banner"
      className="fixed top-[calc(var(--kigo-safe-top)+4rem)] left-1/2 -translate-x-1/2 z-50 max-w-sm w-[92%] sm:w-auto px-4 py-3 rounded-2xl bg-slate-900/95 border-2 border-amber-400 text-white shadow-2xl backdrop-blur-md flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-4 animate-gold-aura cursor-pointer group"
      onClick={() => {
        sounds.playTap();
        onOpenModal();
      }}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-300 shrink-0">
          <Trophy className="w-5 h-5 text-amber-400 fill-amber-400" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
              Succès Débloqué !
            </span>
            <Sparkles className="w-3 h-3 text-amber-400" />
          </div>
          <h4 className="text-xs font-bold text-white group-hover:text-amber-200 transition">
            {achievement.title}
          </h4>
          <span className="text-[10px] text-amber-300 font-bold tabular-nums">
            Palier {achievement.tier} · +{achievement.rewardXp || 80} XP
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <span className="text-[11px] font-bold text-amber-400 group-hover:underline hidden sm:inline">
          Voir
        </span>
        <ChevronRight className="w-4 h-4 text-amber-400 group-hover:translate-x-0.5 transition" />
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          className="p-1 text-slate-400 hover:text-white rounded-lg ml-1"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
