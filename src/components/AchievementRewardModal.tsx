import React, { useEffect } from 'react';
import { Trophy, Sparkles, Gem, Zap, X, Award, CheckCircle2, Flame, Bot, Compass } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Achievement } from '../types';
import { sounds } from '../utils/audio';

interface AchievementRewardModalProps {
  achievement: Achievement;
  queueCount?: number;
  onClaim: () => void;
  onClose: () => void;
}

export const AchievementRewardModal: React.FC<AchievementRewardModalProps> = ({
  achievement,
  queueCount = 0,
  onClaim,
  onClose,
}) => {
  // Fire confetti and play fanfare on open
  useEffect(() => {
    sounds.playVictory();

    // Multi-stage confetti celebration
    const end = Date.now() + 1200;
    const colors = ['#f59e0b', '#fbbf24', '#06b6d4', '#10b981', '#ec4899', '#8b5cf6'];

    (function frame() {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.6 },
        colors,
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.6 },
        colors,
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    })();
  }, [achievement.id]);

  const getAchievementIcon = () => {
    switch (achievement.icon) {
      case 'Flame':
        return <Flame className="w-12 h-12 text-amber-300 fill-amber-400 drop-shadow-[0_0_15px_rgba(245,158,11,0.9)]" />;
      case 'Bot':
        return <Bot className="w-12 h-12 text-violet-300 drop-shadow-[0_0_15px_rgba(139,92,246,0.9)]" />;
      case 'CheckCircle2':
        return <CheckCircle2 className="w-12 h-12 text-emerald-300 drop-shadow-[0_0_15px_rgba(16,185,129,0.9)]" />;
      case 'Compass':
        return <Compass className="w-12 h-12 text-cyan-300 drop-shadow-[0_0_15px_rgba(6,182,212,0.9)]" />;
      case 'Zap':
        return <Zap className="w-12 h-12 text-yellow-300 fill-yellow-400 drop-shadow-[0_0_15px_rgba(234,179,8,0.9)]" />;
      case 'Sparkles':
        return <Sparkles className="w-12 h-12 text-pink-300 drop-shadow-[0_0_15px_rgba(236,72,153,0.9)]" />;
      default:
        return <Trophy className="w-12 h-12 text-amber-300 fill-amber-400 drop-shadow-[0_0_15px_rgba(245,158,11,0.9)]" />;
    }
  };

  const gems = achievement.rewardGems || 50;
  const xp = achievement.rewardXp || 80;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm sm:max-w-md bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border border-amber-500/50 rounded-3xl p-6 text-center shadow-2xl overflow-hidden animate-gold-aura animate-badge-pop">
        {/* Background rotating radiance rays */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 overflow-hidden">
          <div className="w-[420px] h-[420px] rounded-full bg-[conic-gradient(from_0deg,#f59e0b_0deg,transparent_60deg,#f59e0b_120deg,transparent_180deg,#f59e0b_240deg,transparent_300deg,#f59e0b_360deg)] animate-spin-slow blur-sm" />
        </div>

        {/* Close icon button */}
        <button
          id="close-achievement-modal-btn"
          onClick={() => {
            sounds.playTap();
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header Tag */}
        <div className="relative inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-black tracking-wide uppercase shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
          <span>Succès Débloqué !</span>
          {queueCount > 1 && (
            <span className="ml-1 px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
              +{queueCount - 1}
            </span>
          )}
        </div>

        {/* Central Trophy / Badge Icon with Floating Animation */}
        <div className="relative my-6 flex justify-center">
          <div className="relative w-28 h-28 rounded-full bg-gradient-to-tr from-amber-600/30 via-amber-400/20 to-yellow-300/30 border-2 border-amber-400/60 flex items-center justify-center shadow-2xl shadow-amber-500/30 ring-8 ring-amber-500/10">
            <div className="animate-trophy-hover">
              {getAchievementIcon()}
            </div>
            {/* Shimmer sparkle */}
            <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-black text-[11px] shadow-md">
              ★
            </div>
          </div>
        </div>

        {/* Achievement Details */}
        <div className="relative space-y-2 mb-6">
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            {achievement.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 font-medium px-4 leading-relaxed">
            {achievement.description}
          </p>

          <div className="pt-2 flex items-center justify-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              Objectif Atteint ({achievement.max}/{achievement.max})
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[11px] font-bold">
              Palier {achievement.tier}
            </span>
          </div>
        </div>

        {/* Reward Pills */}
        <div className="relative p-3.5 rounded-2xl bg-slate-950/80 border border-amber-500/30 space-y-2 mb-6 shadow-inner">
          <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block">
            Récompense Spéciale Encaissée
          </span>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 flex items-center justify-center gap-2">
              <Gem className="w-4 h-4 text-cyan-400 fill-cyan-400" />
              <span className="text-base font-black text-cyan-300">+{gems} 💎</span>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-500/30 flex items-center justify-center gap-2">
              <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span className="text-base font-black text-amber-300">+{xp} XP</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="relative">
          <button
            id="claim-achievement-reward-btn"
            onClick={() => {
              sounds.playGems();
              onClaim();
            }}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm tracking-wide transition-all shadow-xl shadow-amber-500/30 active:scale-98 cursor-pointer flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-slate-950 fill-slate-950" />
            <span>
              {queueCount > 1
                ? `Réclamer & voir le suivant (${queueCount - 1} restant)`
                : 'Formidable, continuer !'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
