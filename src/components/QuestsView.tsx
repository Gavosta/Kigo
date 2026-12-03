import React, { useState, useEffect, useMemo } from 'react';
import {
  Target,
  Flame,
  Bot,
  Zap,
  Gift,
  CheckCircle2,
  Award,
  Sparkles,
  Trophy,
  Gem,
  Clock,
  Calendar,
  Lock,
  BookOpen,
  Crown,
  ChevronRight,
  ShieldCheck,
  Volume2,
  Layers,
  RefreshCw,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  DailyQuest,
  Achievement,
  UserStats,
  WeeklyChallengesState,
  LessonHistoryEntry,
  VocabularyCard,
} from '../types';
import { sounds } from '../utils/audio';
import { formatTimeUntilNextMonday, calculateThreeDaySuccessRate } from '../utils/weeklyChallenges';
import { analyzeUserLessonPreferences } from '../utils/dailyQuests';

interface QuestsViewProps {
  stats: UserStats;
  quests: DailyQuest[];
  achievements: Achievement[];
  weeklyState: WeeklyChallengesState;
  lessonHistory?: LessonHistoryEntry[];
  vocabularyCards?: VocabularyCard[];
  onClaimQuest: (questId: string) => void;
  onClaimWeeklyChallenge: (challengeId: string) => void;
  onClaimWeeklyBonus: () => void;
  onOpenMysteryChest: () => void;
  onRerollDailyQuests?: () => void;
  onOpenAchievementCelebration?: (achievement: Achievement) => void;
  onRecalibrateWeeklyChallenges?: () => void;
  hasClaimedMysteryChest: boolean;
}

export const QuestsView: React.FC<QuestsViewProps> = ({
  stats,
  quests,
  achievements,
  weeklyState,
  lessonHistory = [],
  vocabularyCards = [],
  onClaimQuest,
  onClaimWeeklyChallenge,
  onClaimWeeklyBonus,
  onOpenMysteryChest,
  onRerollDailyQuests,
  onOpenAchievementCelebration,
  onRecalibrateWeeklyChallenges,
  hasClaimedMysteryChest,
}) => {
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly' | 'achievements'>('weekly');

  // Compute user's preferred lesson types for daily quests customization
  const preferences = useMemo(
    () => analyzeUserLessonPreferences(lessonHistory, stats, vocabularyCards),
    [lessonHistory, stats, vocabularyCards]
  );

  // Compute 3-day lesson success rate for weekly challenges personalization
  const threeDayPerf = useMemo(
    () => calculateThreeDaySuccessRate(lessonHistory),
    [lessonHistory]
  );

  // Live countdown to next Monday
  const [countdown, setCountdown] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    formattedString: string;
  }>(() => formatTimeUntilNextMonday(weeklyState.expiresAt));

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(formatTimeUntilNextMonday(weeklyState.expiresAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [weeklyState.expiresAt]);

  const handleClaimDaily = (questId: string) => {
    sounds.playGems();
    confetti({
      particleCount: 50,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#06b6d4', '#f59e0b', '#10b981'],
    });
    onClaimQuest(questId);
  };

  const handleClaimWeekly = (challengeId: string) => {
    sounds.playGems();
    confetti({
      particleCount: 75,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#38bdf8', '#a855f7', '#fbbf24', '#34d399'],
    });
    onClaimWeeklyChallenge(challengeId);
  };

  const handleClaimWeeklyGrandBonus = () => {
    sounds.playVictory();
    confetti({
      particleCount: 120,
      spread: 100,
      origin: { y: 0.5 },
      colors: ['#fbbf24', '#f43f5e', '#38bdf8', '#10b981', '#a855f7'],
    });
    onClaimWeeklyBonus();
  };

  const handleChestClick = () => {
    if (hasClaimedMysteryChest) return;
    sounds.playVictory();
    confetti({
      particleCount: 80,
      spread: 90,
      origin: { y: 0.5 },
      colors: ['#06b6d4', '#ec4899', '#f59e0b'],
    });
    onOpenMysteryChest();
  };

  // Calculations for Weekly Progress
  const totalWeekly = weeklyState.challenges.length;
  const completedWeekly = weeklyState.challenges.filter((c) => c.completed).length;
  const claimedWeekly = weeklyState.challenges.filter((c) => c.claimed).length;
  const unclaimedWeeklyCount = weeklyState.challenges.filter((c) => c.completed && !c.claimed).length;
  const unclaimedDailyCount = quests.filter((q) => q.completed && !q.claimed).length;

  const allWeeklyDone = totalWeekly > 0 && completedWeekly === totalWeekly;
  const canClaimGrandBonus = allWeeklyDone && !weeklyState.allBonusClaimed;

  const totalPossibleWeeklyGems = weeklyState.challenges.reduce((sum, c) => sum + c.rewardGems, 0) + (weeklyState.allBonusGems || 500);

  return (
    <div className="flex flex-col max-w-xl mx-auto bg-slate-950 pb-20">
      {/* Daily Chest banner */}
      <div className="p-4 bg-gradient-to-r from-cyan-950/40 via-slate-900 to-indigo-950/40 border-b border-slate-800">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-black text-cyan-400 tracking-wider">
              Cadeau du Jour
            </span>
            <h2 className="text-sm font-black text-white">Coffre Mystère de Kigo</h2>
            <p className="text-[11px] text-slate-400">Ouvre ton coffre pour gagner des gemmes & XP !</p>
          </div>

          <button
            id="open-mystery-chest-btn"
            disabled={hasClaimedMysteryChest}
            onClick={handleChestClick}
            className={`p-3 rounded-2xl border transition-all active:scale-95 flex flex-col items-center justify-center ${
              hasClaimedMysteryChest
                ? 'bg-slate-800 border-slate-700 text-slate-500 opacity-60'
                : 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-500/40 text-cyan-300 shadow-lg shadow-cyan-500/20 animate-pulse'
            }`}
          >
            <Gift className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-black">
              {hasClaimedMysteryChest ? 'Ouvert' : 'Ouvrir'}
            </span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 pt-3 pb-1">
        <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-2xl border border-slate-800">
          {/* Daily Quests Tab */}
          <button
            id="tab-daily-quests-btn"
            onClick={() => {
              sounds.playTap();
              setActiveTab('daily');
            }}
            className={`relative py-1.5 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'daily'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-black'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>Missions</span>
            {unclaimedDailyCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            )}
          </button>

          {/* Weekly Challenges Tab */}
          <button
            id="tab-weekly-challenges-btn"
            onClick={() => {
              sounds.playTap();
              setActiveTab('weekly');
            }}
            className={`relative py-1.5 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'weekly'
                ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-md shadow-cyan-500/25 font-black'
                : 'text-cyan-400 hover:text-cyan-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
            <span>Défis Hebdo</span>
            {unclaimedWeeklyCount > 0 || canClaimGrandBonus ? (
              <span className="px-1.5 py-0.2 text-[9px] font-black rounded-full bg-amber-400 text-slate-950 animate-bounce">
                {unclaimedWeeklyCount + (canClaimGrandBonus ? 1 : 0)}
              </span>
            ) : null}
          </button>

          {/* Achievements Tab */}
          <button
            id="tab-achievements-btn"
            onClick={() => {
              sounds.playTap();
              setActiveTab('achievements');
            }}
            className={`py-1.5 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'achievements'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-black'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Trophées</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3 flex-1">
        {/* ========================================================================= */}
        {/* WEEKLY CHALLENGES SECTION                                                */}
        {/* ========================================================================= */}
        {activeTab === 'weekly' && (
          <div className="space-y-4">
            {/* Header info banner with reset timer */}
            <div className="p-4 rounded-3xl bg-gradient-to-br from-indigo-950/70 via-slate-900 to-cyan-950/60 border border-cyan-500/30 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 bg-cyan-500/10 rounded-full blur-xl pointer-events-none" />
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-cyan-400" />
                      Semaine {weeklyState.weekId}
                    </span>
                    <span className="text-[10px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Gem className="w-3 h-3 text-cyan-300" />
                      Jusqu'à +{totalPossibleWeeklyGems} 💎
                    </span>
                  </div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    Défis Hebdomadaires
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Accomplis les défis avant la réinitialisation de chaque <span className="text-cyan-300 font-bold">lundi à 00:00</span> pour remporter des récompenses exclusives en gemmes !
                  </p>
                </div>

                {/* Reset countdown box */}
                <div className="bg-slate-950/80 border border-cyan-500/20 rounded-2xl p-2.5 text-center shrink-0 min-w-[130px] shadow-inner">
                  <div className="text-[10px] font-bold text-slate-400 flex items-center justify-center gap-1">
                    <Clock className="w-3 h-3 text-cyan-400" />
                    Reset dans
                  </div>
                  <div className="text-sm font-black text-cyan-300 tracking-tight font-mono">
                    {countdown.formattedString}
                  </div>
                  <div className="text-[9px] text-slate-500">Chaque lundi 00:00</div>
                </div>
              </div>

              {/* Weekly progress bar */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-400 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Progression de la semaine :
                </span>
                <span className="font-black text-white">
                  {completedWeekly} / {totalWeekly} réussis
                </span>
              </div>
              <div className="mt-1.5 w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-gradient-to-r from-emerald-500 via-cyan-400 to-indigo-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.round((completedWeekly / totalWeekly) * 100)}%` }}
                />
              </div>
            </div>

            {/* GRAND PRIX HEBDOMADAIRE (Diamond Chest Bonus) */}
            <div
              className={`p-4 rounded-3xl border transition-all ${
                canClaimGrandBonus
                  ? 'bg-gradient-to-r from-amber-500/20 via-cyan-500/20 to-indigo-500/20 border-amber-400 shadow-lg shadow-amber-500/20 ring-2 ring-amber-400/50'
                  : weeklyState.allBonusClaimed
                  ? 'bg-slate-900/60 border-slate-800 text-slate-500'
                  : 'bg-slate-900 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl shrink-0 ${
                      canClaimGrandBonus
                        ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950 shadow-lg shadow-amber-500/30 animate-bounce'
                        : weeklyState.allBonusClaimed
                        ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-400'
                        : 'bg-slate-800 border border-slate-700 text-slate-400'
                    }`}
                  >
                    {weeklyState.allBonusClaimed ? '👑' : '💎'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs sm:text-sm font-black text-white">
                        Grand Prix de la Semaine
                      </h4>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                        +{weeklyState.allBonusGems || 500} 💎
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Complète tous les 5 défis hebdomadaires pour débloquer le trésor ultime !
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {canClaimGrandBonus ? (
                    <button
                      id="claim-weekly-grand-bonus-btn"
                      onClick={handleClaimWeeklyGrandBonus}
                      className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black text-xs shadow-lg shadow-amber-400/25 active:scale-95 transition cursor-pointer"
                    >
                      Réclamer 🎁
                    </button>
                  ) : weeklyState.allBonusClaimed ? (
                    <span className="text-xs text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/20">
                      <CheckCircle2 className="w-4 h-4" /> Réclamé
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold bg-slate-800/80 px-2.5 py-1 rounded-xl">
                      <Lock className="w-3.5 h-3.5" />
                      <span>{completedWeekly}/5</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3-Day Success Rate Calibration Card */}
            <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span>Personnalisation selon les 3 derniers jours</span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border flex items-center gap-1 ${
                      threeDayPerf.tier === 'elite'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : threeDayPerf.tier === 'support'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    }`}
                  >
                    {threeDayPerf.tier === 'elite' && '👑'}
                    {threeDayPerf.tier === 'standard' && '⚡'}
                    {threeDayPerf.tier === 'support' && '🌱'}
                    {threeDayPerf.tierLabel}
                  </span>

                  {onRecalibrateWeeklyChallenges && (
                    <button
                      id="recalibrate-weekly-btn"
                      onClick={() => {
                        sounds.playTap();
                        onRecalibrateWeeklyChallenges();
                      }}
                      title="Recalibrer les défis selon vos performances récentes"
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold flex items-center gap-1 transition active:scale-95 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Recalibrer</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    Taux de réussite aux leçons (72h) :
                  </span>
                  <span className="font-black text-white text-sm">
                    {threeDayPerf.successRate}% ({threeDayPerf.lessonsCount} leçon{threeDayPerf.lessonsCount > 1 ? 's' : ''} analysée{threeDayPerf.lessonsCount > 1 ? 's' : ''})
                  </span>
                </div>

                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      threeDayPerf.tier === 'elite'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                        : threeDayPerf.tier === 'support'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                        : 'bg-gradient-to-r from-cyan-400 to-indigo-400'
                    }`}
                    style={{ width: `${Math.min(100, threeDayPerf.successRate)}%` }}
                  />
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {threeDayPerf.description}
                </p>
              </div>
            </div>

            {/* LIST OF WEEKLY CHALLENGES */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-semibold">
                <span className="uppercase text-[10px] font-black tracking-wider text-slate-500">
                  Défis Actifs
                </span>
                <span className="text-[11px] text-cyan-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" /> Progression enregistrée automatiquement
                </span>
              </div>

              {weeklyState.challenges.map((ch) => {
                const percent = Math.min(100, Math.round((ch.progress / ch.target) * 100));
                const canClaim = ch.completed && !ch.claimed;

                return (
                  <div
                    key={ch.id}
                    id={`weekly-challenge-${ch.id}`}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      ch.claimed
                        ? 'bg-slate-900/60 border-slate-800/80 opacity-75'
                        : canClaim
                        ? 'bg-slate-900/90 border-cyan-500/50 shadow-lg shadow-cyan-500/10 ring-1 ring-cyan-500/30'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`p-2.5 rounded-2xl border shrink-0 text-lg flex items-center justify-center ${
                            ch.category === 'xp'
                              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                              : ch.category === 'streak'
                              ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                              : ch.category === 'lessons'
                              ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                              : ch.category === 'perfection'
                              ? 'bg-pink-500/10 border-pink-500/30 text-pink-400'
                              : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                          }`}
                        >
                          {ch.icon === 'Zap' && <Zap className="w-5 h-5 text-amber-400" />}
                          {ch.icon === 'Flame' && <Flame className="w-5 h-5 text-orange-400" />}
                          {ch.icon === 'BookOpen' && <BookOpen className="w-5 h-5 text-indigo-400" />}
                          {ch.icon === 'Sparkles' && <Sparkles className="w-5 h-5 text-pink-400" />}
                          {ch.icon === 'Bot' && <Bot className="w-5 h-5 text-cyan-400" />}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs sm:text-sm font-bold text-white">
                              {ch.title}
                            </h4>
                            <span className="text-[10px]">{ch.badge}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 leading-tight">
                            {ch.description}
                          </p>
                          {ch.performanceNote && (
                            <span className="text-[10px] text-amber-300 font-semibold flex items-center gap-1 mt-1">
                              <Sparkles className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                              <span>{ch.performanceNote}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Gems reward badge */}
                      <div className="shrink-0">
                        <span className="text-xs font-black text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-1 rounded-xl shadow-sm flex items-center gap-1">
                          +{ch.rewardGems} 💎
                        </span>
                      </div>
                    </div>

                    {/* Progress bar + action button */}
                    <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center gap-3">
                      <div className="flex-1 bg-slate-800 h-2.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            ch.completed
                              ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50'
                              : 'bg-cyan-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>

                      <span className="text-[11px] font-bold text-slate-300 shrink-0">
                        {ch.progress} / {ch.target} {ch.unit}
                      </span>

                      {canClaim ? (
                        <button
                          id={`claim-weekly-${ch.id}`}
                          onClick={() => handleClaimWeekly(ch.id)}
                          className="px-3 py-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-[11px] shadow-md shadow-emerald-500/25 active:scale-95 transition"
                        >
                          Réclamer
                        </button>
                      ) : ch.claimed ? (
                        <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Reçu
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-bold shrink-0">
                          {percent}%
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Informational banner about Monday reset */}
            <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-2xl text-[11px] text-slate-400 flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-white font-bold">Cycle hebdomadaire automatique :</span> Les défis sont renouvelés chaque <strong className="text-cyan-300">lundi à 00:00</strong>. Toute gemme réclamée est sauvegardée de façon permanente sur ton profil !
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* DAILY QUESTS SECTION                                                     */}
        {/* ========================================================================= */}
        {activeTab === 'daily' && (
          <div className="space-y-3.5">
            {/* Preferences & Daily Rotation Banner */}
            <div className="p-4 rounded-3xl bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 border border-amber-500/30 space-y-2.5 shadow-md">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Défis Quotidiens Personnalisés</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                    <Clock className="w-3 h-3 text-cyan-400" /> Renouvelé à minuit
                  </span>
                  {onRerollDailyQuests && (
                    <button
                      id="reroll-daily-quests-btn"
                      onClick={() => {
                        sounds.playTap();
                        onRerollDailyQuests();
                      }}
                      title="Générer de nouveaux défis aléatoires"
                      className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-bold flex items-center gap-1 transition active:scale-95 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Renouveler</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Detected learning preference banner */}
              <div className="p-2.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-white text-[11px]">
                  <Target className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Préférence d'apprentissage détectée :</span>
                  <span className="text-amber-300 font-black px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/30">
                    {preferences.label}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-tight">
                  {preferences.description}. Les objectifs du jour intègrent vos formats d'exercices favoris.
                </p>
              </div>
            </div>

            {/* Quests Cards List */}
            {quests.map((quest) => {
              const percent = Math.min(100, Math.round((quest.progress / quest.target) * 100));
              const canClaim = quest.completed && !quest.claimed;

              return (
                <div
                  key={quest.id}
                  className={`p-3.5 rounded-2xl border space-y-2.5 transition ${
                    quest.isPersonalized
                      ? 'bg-gradient-to-r from-amber-950/20 via-slate-900 to-slate-900 border-amber-500/40 shadow-sm shadow-amber-500/5'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  {/* Top personalized badge if applicable */}
                  {quest.isPersonalized && (
                    <div className="flex items-center gap-1.5 pb-0.5">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        <span>{quest.preferredTypeLabel || 'Recommandé selon vos préférences'}</span>
                      </span>
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`p-2 rounded-xl border shrink-0 ${
                          quest.isPersonalized
                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                            : 'bg-slate-800 border-slate-700 text-cyan-300'
                        }`}
                      >
                        {quest.icon === 'Flame' && <Flame className="w-4 h-4" />}
                        {quest.icon === 'Bot' && <Bot className="w-4 h-4" />}
                        {quest.icon === 'Zap' && <Zap className="w-4 h-4" />}
                        {quest.icon === 'BookOpen' && <BookOpen className="w-4 h-4" />}
                        {quest.icon === 'Sparkles' && <Sparkles className="w-4 h-4" />}
                        {quest.icon === 'CheckCircle2' && <CheckCircle2 className="w-4 h-4" />}
                        {quest.icon === 'Award' && <Award className="w-4 h-4" />}
                        {quest.icon === 'Volume2' && <Volume2 className="w-4 h-4" />}
                        {quest.icon === 'Layers' && <Layers className="w-4 h-4" />}
                        {quest.icon === 'Trophy' && <Trophy className="w-4 h-4" />}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>{quest.title}</span>
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {quest.description}
                        </p>
                      </div>
                    </div>

                    {/* Rewards pill */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-black text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-lg border border-cyan-500/20">
                        +{quest.rewardGems} 💎
                      </span>
                      <span className="text-[10px] font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20">
                        +{quest.rewardXp} XP
                      </span>
                    </div>
                  </div>

                  {/* Progress bar + Claim button */}
                  <div className="flex items-center gap-3 pt-1">
                    <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          quest.completed
                            ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50'
                            : quest.isPersonalized
                            ? 'bg-gradient-to-r from-amber-400 to-emerald-400'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 shrink-0">
                      {quest.progress} / {quest.target}
                    </span>

                    {canClaim ? (
                      <button
                        id={`claim-quest-${quest.id}`}
                        onClick={() => handleClaimDaily(quest.id)}
                        className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] shadow-sm shadow-emerald-500/20 active:scale-95 transition cursor-pointer"
                      >
                        Réclamer
                      </button>
                    ) : quest.claimed ? (
                      <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Obtenu
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ========================================================================= */}
        {/* ACHIEVEMENTS SECTION                                                     */}
        {/* ========================================================================= */}
        {activeTab === 'achievements' && (
          <div className="space-y-3.5">
            {/* Achievements Summary Banner */}
            {(() => {
              const unlockedCount = achievements.filter((a) => a.unlocked || a.progress >= a.max).length;
              const totalCount = achievements.length;
              const percent = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

              return (
                <div className="p-4 rounded-3xl bg-gradient-to-br from-amber-950/40 via-slate-900 to-indigo-950/40 border border-amber-500/30 space-y-2.5 shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                        <Trophy className="w-4 h-4 text-amber-400 fill-amber-400" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-white">Galerie des Trophées</h4>
                        <span className="text-[10px] text-slate-400">Accomplissements & récompenses</span>
                      </div>
                    </div>

                    <span className="text-xs font-black text-amber-300 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30">
                      {unlockedCount} / {totalCount} débloqués
                    </span>
                  </div>

                  <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="bg-gradient-to-r from-amber-500 to-yellow-400 h-full rounded-full transition-all duration-500 shadow-sm shadow-amber-500/50"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <p className="text-[10px] text-slate-400 leading-tight">
                    Chaque seuil atteint débloque instantanément une notification avec animation festive, des gemmes et de l'XP !
                  </p>
                </div>
              );
            })()}

            {/* Achievements Cards List */}
            {achievements.map((ach) => {
              const isDone = ach.unlocked || ach.progress >= ach.max;
              const percent = Math.min(100, Math.round((ach.progress / ach.max) * 100));

              return (
                <div
                  key={ach.id}
                  id={`achievement-card-${ach.id}`}
                  onClick={() => {
                    if (isDone && onOpenAchievementCelebration) {
                      sounds.playTap();
                      onOpenAchievementCelebration(ach);
                    }
                  }}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    isDone
                      ? 'bg-gradient-to-r from-amber-950/30 via-slate-900 to-slate-900 border-amber-500/50 shadow-md shadow-amber-500/10 cursor-pointer hover:border-amber-400'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-xl shrink-0 ${
                          isDone
                            ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950 shadow-md shadow-amber-500/30 ring-2 ring-amber-400/50'
                            : 'bg-slate-800 border border-slate-700 text-slate-500'
                        }`}
                      >
                        {ach.icon === 'Flame' && '🔥'}
                        {ach.icon === 'Bot' && '🤖'}
                        {ach.icon === 'Trophy' && '🏆'}
                        {ach.icon === 'CheckCircle2' && '🎯'}
                        {ach.icon === 'Compass' && '🧭'}
                        {ach.icon === 'Zap' && '⚡'}
                        {ach.icon === 'Sparkles' && '✨'}
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-xs sm:text-sm font-bold text-white">{ach.title}</h4>
                          {isDone ? (
                            <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-black border border-amber-500/40 flex items-center gap-1">
                              <Sparkles className="w-2.5 h-2.5" />
                              DÉBLOQUÉ
                            </span>
                          ) : (
                            <span className="text-[9px] px-1.5 py-0.2 rounded-md bg-slate-800 text-slate-400 font-medium">
                              Palier {ach.tier}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 leading-snug">{ach.description}</p>
                      </div>
                    </div>

                    {/* Rewards badge */}
                    <div className="text-right shrink-0 flex flex-col items-end gap-1">
                      <span className="text-[10px] font-black text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-lg border border-cyan-500/20">
                        +{ach.rewardGems || 50} 💎
                      </span>
                      <span className="text-[9px] font-bold text-amber-400">
                        +{ach.rewardXp || 80} XP
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center gap-3">
                    <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isDone
                            ? 'bg-gradient-to-r from-amber-400 to-yellow-400 shadow-sm shadow-amber-500/50'
                            : 'bg-cyan-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 shrink-0">
                      {ach.progress} / {ach.max} ({percent}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
