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
  Clock,
  Calendar,
  Lock,
  BookOpen,
  Crown,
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
  QuestsSubTab,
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
  initialTab?: QuestsSubTab;
  onSubTabChange?: (tab: QuestsSubTab) => void;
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
  initialTab = 'weekly',
  onSubTabChange,
}) => {
  const [activeTab, setActiveTab] = useState<QuestsSubTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const preferences = useMemo(
    () => analyzeUserLessonPreferences(lessonHistory, stats, vocabularyCards),
    [lessonHistory, stats, vocabularyCards]
  );

  const threeDayPerf = useMemo(
    () => calculateThreeDaySuccessRate(lessonHistory),
    [lessonHistory]
  );

  const [countdown, setCountdown] = useState(() =>
    formatTimeUntilNextMonday(weeklyState.expiresAt)
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(formatTimeUntilNextMonday(weeklyState.expiresAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [weeklyState.expiresAt]);

  const handleClaimDaily = (questId: string) => {
    sounds.playGems();
    confetti({
      particleCount: 45,
      spread: 65,
      origin: { y: 0.6 },
      colors: ['#06b6d4', '#f59e0b', '#10b981'],
    });
    onClaimQuest(questId);
  };

  const handleClaimWeekly = (challengeId: string) => {
    sounds.playGems();
    confetti({
      particleCount: 65,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#38bdf8', '#a855f7', '#fbbf24', '#34d399'],
    });
    onClaimWeeklyChallenge(challengeId);
  };

  const handleClaimWeeklyGrandBonus = () => {
    sounds.playVictory();
    confetti({
      particleCount: 100,
      spread: 95,
      origin: { y: 0.5 },
      colors: ['#fbbf24', '#f43f5e', '#38bdf8', '#10b981'],
    });
    onClaimWeeklyBonus();
  };

  const handleChestClick = () => {
    if (hasClaimedMysteryChest) return;
    sounds.playVictory();
    confetti({
      particleCount: 70,
      spread: 85,
      origin: { y: 0.5 },
      colors: ['#06b6d4', '#f59e0b', '#10b981'],
    });
    onOpenMysteryChest();
  };

  const totalWeekly = weeklyState.challenges.length;
  const completedWeekly = weeklyState.challenges.filter((c) => c.completed).length;
  const unclaimedWeeklyCount = weeklyState.challenges.filter((c) => c.completed && !c.claimed).length;
  const unclaimedDailyCount = quests.filter((q) => q.completed && !q.claimed).length;

  const allWeeklyDone = totalWeekly > 0 && completedWeekly === totalWeekly;
  const canClaimGrandBonus = allWeeklyDone && !weeklyState.allBonusClaimed;
  const totalPossibleWeeklyXp =
    weeklyState.challenges.reduce((sum, c) => sum + c.rewardGems, 0) +
    (weeklyState.allBonusGems || 90);

  return (
    <div className="w-full space-y-5 pb-8">
      {/* En-tête Défis + Coffre du jour */}
      <div className="rounded-3xl bg-slate-900/90 border border-slate-800/90 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
            Objectifs & Progression
          </span>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
            Défis personnalisés
          </h1>
          <p className="text-xs text-slate-400">
            Semaine {weeklyState.weekId} · Réinitialisation dans{' '}
            <span className="text-cyan-300 font-semibold tabular-nums">{countdown.formattedString}</span>
          </p>
        </div>

        {/* Coffre Quotidien XP */}
        <button
          id="open-mystery-chest-btn"
          disabled={hasClaimedMysteryChest}
          onClick={handleChestClick}
          className={`min-h-[48px] px-4 py-3 rounded-2xl border transition flex items-center gap-3 shrink-0 cursor-pointer ${
            hasClaimedMysteryChest
              ? 'bg-slate-950/70 border-slate-800 text-slate-500 cursor-default'
              : 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/40 text-cyan-200 active:scale-[0.98]'
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              hasClaimedMysteryChest ? 'bg-slate-900 text-slate-500' : 'bg-cyan-500 text-slate-950'
            }`}
          >
            <Gift className="w-5 h-5" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-white">
              {hasClaimedMysteryChest ? 'Bonus du jour reçu' : 'Bonus quotidien +15 XP'}
            </div>
            <div className="text-[11px] text-slate-400">
              {hasClaimedMysteryChest ? 'Disponible demain' : 'Toucher pour ouvrir'}
            </div>
          </div>
        </button>
      </div>

      {/* Onglets */}
      <div className="grid grid-cols-3 gap-1.5 bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800">
        <button
          id="tab-weekly-challenges-btn"
          onClick={() => {
            sounds.playTap();
            setActiveTab('weekly');
            onSubTabChange?.('weekly');
          }}
          className={`min-h-[44px] py-2 px-3 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'weekly'
              ? 'bg-emerald-500 text-slate-950 font-extrabold shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span className="truncate">Défis Hebdo</span>
          {(unclaimedWeeklyCount > 0 || canClaimGrandBonus) && (
            <span className="px-1.5 py-0.5 text-[10px] font-black rounded-full bg-amber-400 text-slate-950 tabular-nums">
              {unclaimedWeeklyCount + (canClaimGrandBonus ? 1 : 0)}
            </span>
          )}
        </button>

        <button
          id="tab-daily-quests-btn"
          onClick={() => {
            sounds.playTap();
            setActiveTab('daily');
            onSubTabChange?.('daily');
          }}
          className={`min-h-[44px] py-2 px-3 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'daily'
              ? 'bg-emerald-500 text-slate-950 font-extrabold shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Target className="w-4 h-4 shrink-0" />
          <span className="truncate">Missions</span>
          {unclaimedDailyCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-black rounded-full bg-amber-400 text-slate-950 tabular-nums">
              {unclaimedDailyCount}
            </span>
          )}
        </button>

        <button
          id="tab-achievements-btn"
          onClick={() => {
            sounds.playTap();
            setActiveTab('achievements');
            onSubTabChange?.('achievements');
          }}
          className={`min-h-[44px] py-2 px-3 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'achievements'
              ? 'bg-emerald-500 text-slate-950 font-extrabold shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trophy className="w-4 h-4 shrink-0" />
          <span className="truncate">Trophées</span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* ONGLET DÉFIS HEBDOMADAIRES                                          */}
      {/* =================================================================== */}
      {activeTab === 'weekly' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Colonne gauche : Synthèse & Calibration 72h */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider">
                    Objectif Hebdo
                  </span>
                  <h2 className="font-display text-lg font-bold text-white mt-0.5">
                    Jusqu'à +{totalPossibleWeeklyXp} XP
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Renouvelé chaque lundi à 00:00 · {completedWeekly}/{totalWeekly} réussis
                  </p>
                </div>
                <div className="px-3 py-2 rounded-2xl bg-slate-950 border border-slate-800 text-right shrink-0">
                  <div className="text-[10px] text-slate-400 font-semibold flex items-center justify-end gap-1">
                    <Clock className="w-3 h-3 text-cyan-400" />
                    <span>Restant</span>
                  </div>
                  <div className="text-xs font-bold text-cyan-300 tabular-nums mt-0.5">
                    {countdown.formattedString}
                  </div>
                </div>
              </div>

              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-cyan-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${totalWeekly > 0 ? Math.round((completedWeekly / totalWeekly) * 100) : 0}%` }}
                />
              </div>

              {/* Grand Prix de la semaine */}
              <div
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  canClaimGrandBonus
                    ? 'bg-amber-500/15 border-amber-400/60'
                    : weeklyState.allBonusClaimed
                    ? 'bg-slate-950/60 border-slate-800'
                    : 'bg-slate-950/80 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      canClaimGrandBonus
                        ? 'bg-amber-400 text-slate-950'
                        : weeklyState.allBonusClaimed
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}
                  >
                    <Crown className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      Grand Prix Hebdomadaire
                    </div>
                    <div className="text-[11px] text-amber-300 font-semibold tabular-nums">
                      +{weeklyState.allBonusGems || 90} XP bonus (5/5 défis)
                    </div>
                  </div>
                </div>

                {canClaimGrandBonus ? (
                  <button
                    id="claim-weekly-grand-bonus-btn"
                    onClick={handleClaimWeeklyGrandBonus}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shrink-0 transition cursor-pointer"
                  >
                    Réclamer
                  </button>
                ) : weeklyState.allBonusClaimed ? (
                  <span className="text-xs text-emerald-400 font-bold flex items-center gap-1 shrink-0">
                    <CheckCircle2 className="w-4 h-4" /> Reçu
                  </span>
                ) : (
                  <span className="text-xs text-slate-500 font-bold flex items-center gap-1 shrink-0 tabular-nums">
                    <Lock className="w-3.5 h-3.5" /> {completedWeekly}/{totalWeekly}
                  </span>
                )}
              </div>
            </div>

            {/* Calibration 72h */}
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-white">Calibration sur 72 heures</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Niveau : <span className="text-cyan-300 font-semibold">{threeDayPerf.tierLabel}</span>
                  </p>
                </div>

                {onRecalibrateWeeklyChallenges && (
                  <button
                    id="recalibrate-weekly-btn"
                    onClick={() => {
                      sounds.playTap();
                      onRecalibrateWeeklyChallenges();
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Recalibrer</span>
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Taux de réussite récent</span>
                  <span className="font-bold text-white tabular-nums">
                    {threeDayPerf.successRate}% · {threeDayPerf.lessonsCount} leçon
                    {threeDayPerf.lessonsCount > 1 ? 's' : ''}
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      threeDayPerf.tier === 'elite'
                        ? 'bg-amber-400'
                        : threeDayPerf.tier === 'support'
                        ? 'bg-emerald-400'
                        : 'bg-cyan-400'
                    }`}
                    style={{ width: `${Math.min(100, threeDayPerf.successRate)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
                  {threeDayPerf.description}
                </p>
              </div>
            </div>
          </div>

          {/* Colonne droite : Liste des défis */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between px-1 text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-400 text-[11px]">
                Défis de la semaine
              </span>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                Sauvegarde automatique
              </span>
            </div>

            {weeklyState.challenges.map((ch) => {
              const percent = Math.min(100, Math.round((ch.progress / Math.max(1, ch.target)) * 100));
              const canClaim = ch.completed && !ch.claimed;

              return (
                <div
                  key={ch.id}
                  id={`weekly-challenge-${ch.id}`}
                  className={`p-4 rounded-2xl border transition ${
                    ch.claimed
                      ? 'bg-slate-900/50 border-slate-800/80 opacity-75'
                      : canClaim
                      ? 'bg-slate-900 border-emerald-500/50'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                        {ch.icon === 'Zap' && <Zap className="w-5 h-5 text-amber-400" />}
                        {ch.icon === 'Flame' && <Flame className="w-5 h-5 text-orange-400" />}
                        {ch.icon === 'BookOpen' && <BookOpen className="w-5 h-5 text-indigo-400" />}
                        {ch.icon === 'Sparkles' && <Sparkles className="w-5 h-5 text-emerald-400" />}
                        {ch.icon === 'Bot' && <Bot className="w-5 h-5 text-cyan-400" />}
                      </div>

                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-white leading-snug">
                          {ch.title}
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                          {ch.description}
                        </p>
                        {ch.performanceNote && (
                          <p className="text-[11px] text-amber-300 mt-1">{ch.performanceNote}</p>
                        )}
                      </div>
                    </div>

                    <span className="text-xs font-extrabold text-amber-300 shrink-0 tabular-nums">
                      +{ch.rewardGems} XP
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800/70 flex items-center gap-3">
                    <div className="flex-1 bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          ch.completed ? 'bg-emerald-400' : 'bg-cyan-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>

                    <span className="text-xs font-semibold text-slate-300 shrink-0 tabular-nums">
                      {ch.progress} / {ch.target} {ch.unit}
                    </span>

                    {canClaim ? (
                      <button
                        id={`claim-weekly-${ch.id}`}
                        onClick={() => handleClaimWeekly(ch.id)}
                        className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs active:scale-95 transition cursor-pointer"
                      >
                        Réclamer
                      </button>
                    ) : ch.claimed ? (
                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-4 h-4" /> Reçu
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500 font-bold shrink-0 tabular-nums">
                        {percent}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET MISSIONS QUOTIDIENNES                                        */}
      {/* =================================================================== */}
      {activeTab === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 p-4 sm:p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Profil d'entraînement
              </span>
              {onRerollDailyQuests && (
                <button
                  id="reroll-daily-quests-btn"
                  onClick={() => {
                    sounds.playTap();
                    onRerollDailyQuests();
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Renouveler</span>
                </button>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1">
              <div className="text-xs font-bold text-white">{preferences.label}</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {preferences.description}. Renouvellement automatique chaque soir à minuit.
              </p>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-3">
            {quests.map((quest) => {
              const percent = Math.min(100, Math.round((quest.progress / Math.max(1, quest.target)) * 100));
              const canClaim = quest.completed && !quest.claimed;

              return (
                <div
                  key={quest.id}
                  className={`p-4 rounded-2xl border space-y-3 transition ${
                    quest.isPersonalized
                      ? 'bg-slate-900 border-amber-500/35'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 flex items-center justify-center shrink-0">
                        {quest.icon === 'Flame' && <Flame className="w-4 h-4 text-orange-400" />}
                        {quest.icon === 'Bot' && <Bot className="w-4 h-4 text-violet-400" />}
                        {quest.icon === 'Zap' && <Zap className="w-4 h-4 text-amber-400" />}
                        {quest.icon === 'BookOpen' && <BookOpen className="w-4 h-4 text-emerald-400" />}
                        {quest.icon === 'Sparkles' && <Sparkles className="w-4 h-4 text-cyan-400" />}
                        {quest.icon === 'CheckCircle2' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        {quest.icon === 'Award' && <Award className="w-4 h-4 text-amber-400" />}
                        {quest.icon === 'Volume2' && <Volume2 className="w-4 h-4 text-cyan-400" />}
                        {quest.icon === 'Layers' && <Layers className="w-4 h-4 text-indigo-400" />}
                        {quest.icon === 'Trophy' && <Trophy className="w-4 h-4 text-amber-400" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white leading-snug">{quest.title}</div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {quest.description}
                          {quest.isPersonalized && quest.preferredTypeLabel
                            ? ` · ${quest.preferredTypeLabel}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-extrabold text-amber-400 shrink-0 tabular-nums">
                      +{quest.rewardXp} XP
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          quest.completed ? 'bg-emerald-400' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-400 shrink-0 tabular-nums">
                      {quest.progress} / {quest.target}
                    </span>

                    {canClaim ? (
                      <button
                        id={`claim-quest-${quest.id}`}
                        onClick={() => handleClaimDaily(quest.id)}
                        className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs active:scale-95 transition cursor-pointer"
                      >
                        Réclamer
                      </button>
                    ) : quest.claimed ? (
                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-4 h-4" /> Obtenu
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET TROPHÉES                                                     */}
      {/* =================================================================== */}
      {activeTab === 'achievements' && (() => {
        const unlockedCount = achievements.filter((a) => a.unlocked || a.progress >= a.max).length;
        const totalCount = achievements.length;
        const percent = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

        return (
          <div className="space-y-4">
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-white">
                      Galerie des Trophées
                    </h2>
                    <p className="text-xs text-slate-400">
                      Accomplissements & bonus d'expérience
                    </p>
                  </div>
                </div>

                <span className="text-sm font-extrabold text-amber-300 tabular-nums">
                  {unlockedCount} / {totalCount}
                </span>
              </div>

              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-gradient-to-r from-amber-500 to-yellow-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {achievements.map((ach) => {
                const isDone = ach.unlocked || ach.progress >= ach.max;
                const achPercent = Math.min(100, Math.round((ach.progress / Math.max(1, ach.max)) * 100));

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
                    className={`p-4 rounded-2xl border transition ${
                      isDone
                        ? 'bg-slate-900 border-amber-500/45 cursor-pointer hover:border-amber-400'
                        : 'bg-slate-900/90 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                            isDone
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-950 border border-slate-800 text-slate-400'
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
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white leading-snug">{ach.title}</div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {ach.description} · {isDone ? 'Débloqué' : `Palier ${ach.tier}`}
                          </p>
                        </div>
                      </div>

                      <span className="text-xs font-extrabold text-amber-400 shrink-0 tabular-nums">
                        +{ach.rewardXp || 25} XP
                      </span>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center gap-3">
                      <div className="flex-1 bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isDone ? 'bg-amber-400' : 'bg-cyan-500'
                          }`}
                          style={{ width: `${achPercent}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-slate-400 shrink-0 tabular-nums">
                        {ach.progress} / {ach.max}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
