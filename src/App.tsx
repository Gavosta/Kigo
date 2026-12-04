import React, { useState, useEffect, useRef } from 'react';
import { HeaderBar } from './components/HeaderBar';
import { BottomNavBar, TabType } from './components/BottomNavBar';
import { CurriculumView } from './components/CurriculumView';
import { AIConversationView } from './components/AIConversationView';
import { LeaderboardView } from './components/LeaderboardView';
import { QuestsView } from './components/QuestsView';
import { ShopAndProfileView } from './components/ShopAndProfileView';
import { LessonModal } from './components/LessonModal';
import { LevelProgressionModal } from './components/LevelProgressionModal';
import { AccountModal } from './components/AccountModal';
import { getAuthSession, signInWithGoogle, signOutFromGoogle, GoogleUser } from './utils/googleAuth';
import {
  UserStats,
  Lesson,
  SupportedLanguageId,
  DailyQuest,
  Achievement,
  FriendLeaderboardUser,
  ShopItem,
  VocabularyCard,
  WeeklyChallengesState,
  LessonHistoryEntry,
} from './types';
import {
  INITIAL_DAILY_QUESTS,
  INITIAL_ACHIEVEMENTS,
  INITIAL_LEADERBOARD,
  INITIAL_VOCABULARY_CARDS,
  UNITS_DATA,
} from './data/learningData';
import { sounds } from './utils/audio';
import { calculateLevelInfo } from './utils/levels';
import {
  loadUserProgress,
  saveUserProgress,
  createDefaultStats,
  DEFAULT_USER_EMAIL,
  DEFAULT_USERNAME,
  syncProgressWithDatabase,
  syncNowWithDatabase,
  fetchProgressFromDatabase,
  getSavedAccounts,
  FullUserSession,
} from './utils/storage';
import { createInitialWeeklyState, syncWeeklyState, getTodayDateString } from './utils/weeklyChallenges';
import { createLessonHistoryEntry } from './utils/lessonHistory';
import {
  syncDailyQuests,
  generateDailyQuests,
  analyzeUserLessonPreferences,
  updateDailyQuestsProgress,
} from './utils/dailyQuests';
import { evaluateAchievements } from './utils/achievements';
import { AchievementRewardModal } from './components/AchievementRewardModal';
import { AchievementToastNotification } from './components/AchievementToastNotification';
import { RecapLevelModal } from './components/RecapLevelModal';
import { CloudCheck, Check, Sparkles, X } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('learn');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [showLevelModal, setShowLevelModal] = useState<boolean>(false);
  const [showAccountModal, setShowAccountModal] = useState<boolean>(false);
  const [autoSaveToast, setAutoSaveToast] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<GoogleUser | null>(() => getAuthSession()?.user ?? null);
  const [welcomeBanner, setWelcomeBanner] = useState<string | null>(null);
  const toastTimeoutRef = useRef<any>(null);

  // Load initial persistent session (or fallback to clean Level 0 profile)
  const initialSession = useRef(loadUserProgress()).current;
  const initialPrefs = useRef(
    analyzeUserLessonPreferences(
      initialSession.lessonHistory || [],
      initialSession.stats,
      initialSession.vocabularyCards || []
    )
  ).current;
  const initialDailySync = useRef(
    syncDailyQuests(initialSession.quests || [], initialPrefs)
  ).current;

  const [stats, setStats] = useState<UserStats>(initialSession.stats);
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(initialSession.completedLessonIds);
  const [vocabularyCards, setVocabularyCards] = useState<VocabularyCard[]>(initialSession.vocabularyCards);
  const [quests, setQuests] = useState<DailyQuest[]>(initialDailySync.quests);
  const [weeklyState, setWeeklyState] = useState<WeeklyChallengesState>(
    initialSession.weeklyChallenges || createInitialWeeklyState(initialSession.lessonHistory || [])
  );
  const [achievements, setAchievements] = useState<Achievement[]>(initialSession.achievements);
  const [leaderboard, setLeaderboard] = useState<FriendLeaderboardUser[]>(initialSession.leaderboard);
  const [hasClaimedMysteryChest, setHasClaimedMysteryChest] = useState<boolean>(initialSession.hasClaimedMysteryChest);
  const [lessonHistory, setLessonHistory] = useState<LessonHistoryEntry[]>(initialSession.lessonHistory || []);

  // Achievement notification & celebration states
  const [unlockedAchievementQueue, setUnlockedAchievementQueue] = useState<Achievement[]>([]);
  const [currentAchievementCelebration, setCurrentAchievementCelebration] = useState<Achievement | null>(null);
  const [achievementToast, setAchievementToast] = useState<Achievement | null>(null);
  const achievementToastTimeoutRef = useRef<any>(null);

  // Recap milestone challenge state
  const [activeRecapLevel, setActiveRecapLevel] = useState<number | null>(null);

  const handleCompleteRecapLevel = (level: number, rewardGems: number, rewardXp: number) => {
    awardGems(rewardGems);
    awardXp(rewardXp);

    const prevRecaps = stats.recapCompletedLevels || [];
    const updatedRecaps = prevRecaps.includes(level) ? prevRecaps : [...prevRecaps, level];
    const newStats: UserStats = {
      ...stats,
      gems: stats.gems + rewardGems,
      xp: stats.xp + rewardXp,
      level: calculateLevelInfo(stats.xp + rewardXp).level,
      recapCompletedLevels: updatedRecaps,
      lastSyncTimestamp: Date.now(),
      syncStatus: 'synced',
    };

    setStats(newStats);
    setActiveRecapLevel(null);

    // Save and push to server DB immediately
    void syncNowWithDatabase({
      stats: newStats,
      completedLessonIds,
      vocabularyCards,
      quests,
      achievements,
      leaderboard,
      hasClaimedMysteryChest,
      weeklyChallenges: weeklyState,
      lessonHistory,
    });

    triggerAutoSaveToast(
      `Récapitulatif validé avec brio ! (+${rewardXp} XP)`
    );
  };

  const triggerAchievementToast = (ach: Achievement) => {
    setAchievementToast(ach);
    if (achievementToastTimeoutRef.current) clearTimeout(achievementToastTimeoutRef.current);
    achievementToastTimeoutRef.current = setTimeout(() => {
      setAchievementToast(null);
    }, 6500);
  };

  const handleClaimAchievementCelebration = () => {
    setUnlockedAchievementQueue((prev) => {
      const remaining = prev.slice(1);
      if (remaining.length > 0) {
        setCurrentAchievementCelebration(remaining[0]);
      } else {
        setCurrentAchievementCelebration(null);
      }
      return remaining;
    });
  };

  const handleCloseAchievementCelebration = () => {
    setCurrentAchievementCelebration(null);
    setUnlockedAchievementQueue([]);
  };

  const handleRecalibrateWeeklyChallenges = () => {
    sounds.playTap();
    const newState = createInitialWeeklyState(lessonHistory);
    setWeeklyState(newState);
    triggerAutoSaveToast(
      `Défis hebdomadaires recalibrés (${newState.threeDaySuccessRate}% de réussite sur 3 jours) ! 🎯`
    );
  };

  // Auto-sync weekly reset on mount, database hydration & daily quests
  useEffect(() => {
    setWeeklyState((prev) => syncWeeklyState(prev, lessonHistory));

    const prefs = analyzeUserLessonPreferences(lessonHistory, stats, vocabularyCards);
    const { quests: syncedQuests, hasReset } = syncDailyQuests(quests, prefs);
    if (hasReset) {
      setQuests(syncedQuests);
      triggerAutoSaveToast('Nouveaux défis du jour générés selon vos préférences ! 🎯');
    }

    // Hydrate progress from persistent database if server has saved data
    const emailToSync = stats.email || DEFAULT_USER_EMAIL;
    fetchProgressFromDatabase(emailToSync)
      .then((dbSession) => {
        if (dbSession && dbSession.stats) {
          const dbXp = dbSession.stats.xp || 0;
          const currentXp = stats.xp || 0;
          const dbLessonsCount = (dbSession.completedLessonIds || []).length;
          const currentLessonsCount = completedLessonIds.length;

          // If database has more progression or local was an empty initial profile
          if (dbXp > currentXp || dbLessonsCount > currentLessonsCount) {
            setStats(dbSession.stats);
            setCompletedLessonIds(dbSession.completedLessonIds || []);
            setVocabularyCards(dbSession.vocabularyCards || []);
            if (dbSession.quests) setQuests(dbSession.quests);
            if (dbSession.weeklyChallenges) setWeeklyState(dbSession.weeklyChallenges);
            if (dbSession.achievements) setAchievements(dbSession.achievements);
            if (dbSession.leaderboard) setLeaderboard(dbSession.leaderboard);
            if (dbSession.lessonHistory) setLessonHistory(dbSession.lessonHistory);
            triggerAutoSaveToast('Progression synchronisée avec la base de données Kigo ! ☁️');
          } else {
            // Push current state to server DB to ensure 100% sync
            syncNowWithDatabase({
              stats,
              completedLessonIds,
              vocabularyCards,
              quests,
              achievements,
              leaderboard,
              hasClaimedMysteryChest,
              weeklyChallenges: weeklyState,
              lessonHistory,
            });
          }
        }
      })
      .catch((err) => {
        console.warn('Initial database fetch note:', err);
      });

    // Handle pagehide & mobile app backgrounding to guarantee zero progress loss
    const flushSyncKeepalive = () => {
      void syncNowWithDatabase(
        {
          stats,
          completedLessonIds,
          vocabularyCards,
          quests,
          achievements,
          leaderboard,
          hasClaimedMysteryChest,
          weeklyChallenges: weeklyState,
          lessonHistory,
        },
        true
      );
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSyncKeepalive();
      }
    };
    window.addEventListener('pagehide', flushSyncKeepalive);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushSyncKeepalive);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleForceSync = async () => {
    sounds.playTap();
    const currentSession: FullUserSession = {
      stats: {
        ...stats,
        syncStatus: 'synced',
        lastSyncTimestamp: Date.now(),
      },
      completedLessonIds,
      vocabularyCards,
      quests,
      achievements,
      leaderboard,
      hasClaimedMysteryChest,
      weeklyChallenges: weeklyState,
      lessonHistory,
    };
    saveUserProgress(currentSession);
    const ok = await syncNowWithDatabase(currentSession);
    setStats((prev) => ({
      ...prev,
      syncStatus: 'synced',
      lastSyncTimestamp: Date.now(),
    }));
    if (ok) {
      triggerAutoSaveToast('Base de données Kigo synchronisée avec succès (0 perte de données) ☁️');
    } else {
      triggerAutoSaveToast('Progression sauvegardée localement (prêt pour la synchronisation) ☁️');
    }
  };

  const triggerAutoSaveToast = (msg = 'Progression sauvegardée automatiquement ☁️') => {
    setAutoSaveToast(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setAutoSaveToast(null);
    }, 2500);
  };

  // Immediate automatic progress saving across all metrics & account archive
  useEffect(() => {
    saveUserProgress({
      stats,
      completedLessonIds,
      vocabularyCards,
      quests,
      achievements,
      leaderboard,
      hasClaimedMysteryChest,
      weeklyChallenges: weeklyState,
      lessonHistory,
    });
  }, [stats, completedLessonIds, vocabularyCards, quests, achievements, leaderboard, hasClaimedMysteryChest, weeklyState, lessonHistory]);

  // Dynamic live synchronization of Achievements with rewards & notification triggers
  useEffect(() => {
    const evalContext = {
      stats,
      completedLessonIds,
      vocabularyCards,
      lessonHistory,
      leaderboard,
    };

    const { updatedAchievements, newlyUnlocked } = evaluateAchievements(achievements, evalContext);

    // Check if progress or status changed
    const hasChanges =
      updatedAchievements.length !== achievements.length ||
      updatedAchievements.some((ach, idx) => {
        const prev = achievements[idx];
        return !prev || prev.progress !== ach.progress || prev.unlocked !== ach.unlocked;
      });

    if (hasChanges) {
      setAchievements(updatedAchievements);
    }

    if (newlyUnlocked.length > 0) {
      const totalGemsWon = newlyUnlocked.reduce((acc, a) => acc + (a.rewardGems || 50), 0);
      const totalXpWon = newlyUnlocked.reduce((acc, a) => acc + (a.rewardXp || 80), 0);

      // Award achievement bonus rewards
      awardGems(totalGemsWon);
      awardXp(totalXpWon);

      setUnlockedAchievementQueue((q) => [...q, ...newlyUnlocked]);
      setCurrentAchievementCelebration((c) => c || newlyUnlocked[0]);
      triggerAchievementToast(newlyUnlocked[0]);
      triggerAutoSaveToast(`${newlyUnlocked.length} nouveau(x) succès débloqué(s) (+${totalXpWon} XP)`);
    }
  }, [
    stats.streak,
    stats.aiChatsCount,
    stats.xp,
    stats.unlockedUnitIds,
    stats.perfectLessonsCount,
    leaderboard,
    vocabularyCards,
    completedLessonIds.length,
    lessonHistory.length,
  ]);

  // Award XP and calculate progression
  const awardXp = (amount: number) => {
    setStats((prev) => {
      const newXp = prev.xp + amount;
      const newWeeklyXp = prev.weeklyXp + amount;
      const newLevel = calculateLevelInfo(newXp).level;
      const newDailyProgress = Math.min(prev.dailyXpGoal || 50, (prev.dailyXpProgress || 0) + amount);
      const newMonthlyXp = (prev.monthlyChallengeXp || 0) + amount;

      // Update user in leaderboard
      setLeaderboard((lPrev) =>
        lPrev.map((u) => (u.isCurrentUser ? { ...u, xp: u.xp + amount } : u))
      );

      if (newLevel > prev.level) {
        if (newLevel % 5 === 0) {
          setTimeout(() => {
            triggerAutoSaveToast(
              `👑 Niveau ${newLevel} franchi ! Votre Grand Niveau de Récapitulation est débloqué !`
            );
          }, 400);
        } else {
          setTimeout(() => {
            triggerAutoSaveToast(`🎉 Félicitations ! Vous avez atteint le Niveau ${newLevel} !`);
          }, 400);
        }
      }

      return {
        ...prev,
        xp: newXp,
        weeklyXp: newWeeklyXp,
        level: newLevel,
        dailyXpProgress: newDailyProgress,
        monthlyChallengeXp: newMonthlyXp,
        lastSyncTimestamp: Date.now(),
        syncStatus: 'synced',
      };
    });

    // Update quest (XP category)
    setQuests((prev) => updateDailyQuestsProgress(prev, 'xp', amount));

    // Update weekly XP challenge (Grand Marathon d'XP)
    setWeeklyState((wPrev) => {
      const synced = syncWeeklyState(wPrev);
      return {
        ...synced,
        challenges: synced.challenges.map((c) => {
          if (c.category === 'xp') {
            const nextVal = c.progress + amount;
            return {
              ...c,
              progress: nextVal,
              completed: nextVal >= c.target,
            };
          }
          return c;
        }),
      };
    });

    triggerAutoSaveToast(`+${amount} XP enregistrés automatiquement ☁️`);
  };

  const awardGems = (amount: number) => {
    setStats((prev) => ({
      ...prev,
      gems: prev.gems + amount,
      lastSyncTimestamp: Date.now(),
    }));
    triggerAutoSaveToast();
  };

  // Update card mastery in Spaced Repetition (SRS)
  const handleUpdateCardMastery = (cardId: string, level: 'nouveau' | 'consolidation' | 'maitrise') => {
    setVocabularyCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? {
              ...c,
              masteryLevel: level,
              timesReviewed: c.timesReviewed + 1,
              lastReviewed: Date.now(),
            }
          : c
      )
    );
    // Update daily vocabulary quest
    setQuests((prev) => updateDailyQuestsProgress(prev, 'vocabulary', 1));
    triggerAutoSaveToast('Carte de vocabulaire mémorisée 🧠');
  };

  // Lesson completed handler
  const handleLessonCompleted = (
    xpReward: number,
    gemReward: number,
    scoreDetails?: { score: number; mistakes: number; total: number }
  ) => {
    if (!activeLesson) return;

    const lessonId = activeLesson.id;
    awardXp(xpReward);

    const currentLang = stats.selectedLanguage;
    const currentUnit = (UNITS_DATA[currentLang] || []).find((u) => u.id === activeLesson.unitId);

    // Record in date-sorted lesson history
    const historyEntry = createLessonHistoryEntry(
      activeLesson,
      currentUnit,
      currentLang,
      scoreDetails,
      xpReward,
      gemReward
    );
    setLessonHistory((prev) => [historyEntry, ...prev]);

    const isLessonPerfect = scoreDetails ? scoreDetails.mistakes === 0 : true;

    setStats((prev) => {
      const lang = prev.selectedLanguage;
      const prevForLang = prev.completedLessonsByLang?.[lang] || [];
      const updatedForLang = prevForLang.includes(lessonId)
        ? prevForLang
        : [...prevForLang, lessonId];

      // Keep active list synchronized
      setCompletedLessonIds(updatedForLang);

      return {
        ...prev,
        gems: prev.gems + gemReward,
        streak: prev.streakActiveToday ? prev.streak : prev.streak + 1,
        streakActiveToday: true,
        lastSyncTimestamp: Date.now(),
        syncStatus: 'synced',
        completedLessonsByLang: {
          ...(prev.completedLessonsByLang || {}),
          [lang]: updatedForLang,
        },
        perfectLessonsCount: (prev.perfectLessonsCount || 0) + (isLessonPerfect ? 1 : 0),
      };
    });

    // Update daily quests (lesson and perfection categories)
    setQuests((prev) => {
      let updated = updateDailyQuestsProgress(prev, 'lesson', 1);
      if (isLessonPerfect) {
        updated = updateDailyQuestsProgress(updated, 'perfection', 1);
      }
      return updated;
    });

    // Update weekly challenges (lessons, perfection, streak days)
    setWeeklyState((wPrev) => {
      const synced = syncWeeklyState(wPrev);
      const today = getTodayDateString();
      const currentDays = synced.daysActiveThisWeek || [];
      const updatedDays = currentDays.includes(today) ? currentDays : [...currentDays, today];

      return {
        ...synced,
        daysActiveThisWeek: updatedDays,
        challenges: synced.challenges.map((c) => {
          if (c.category === 'lessons') {
            const nextVal = c.progress + 1;
            return { ...c, progress: nextVal, completed: nextVal >= c.target };
          }
          if (c.category === 'perfection') {
            if (isLessonPerfect) {
              const nextVal = c.progress + 1;
              return { ...c, progress: nextVal, completed: nextVal >= c.target };
            }
            return c;
          }
          if (c.category === 'streak') {
            const dayCount = updatedDays.length;
            return {
              ...c,
              progress: Math.min(c.target, dayCount),
              completed: dayCount >= c.target,
            };
          }
          return c;
        }),
      };
    });

    setActiveLesson(null);
    triggerAutoSaveToast('Leçon terminée & progression sauvegardée ☁️');
  };

  // Language change (accurately loads that specific language's lessons without losing other languages)
  const handleLanguageChange = (langId: SupportedLanguageId) => {
    setStats((prev) => {
      const lessonsForNewLang = prev.completedLessonsByLang?.[langId] || [];
      setCompletedLessonIds(lessonsForNewLang);

      return {
        ...prev,
        selectedLanguage: langId,
        lastSyncTimestamp: Date.now(),
        syncStatus: 'synced',
      };
    });
    triggerAutoSaveToast(`Langue changée. Progression synchronisée.`);
  };

  // Unit unlocking with gems
  const handleUnlockUnitWithGems = (unitId: string, costGems: number): boolean => {
    if (stats.gems < costGems) {
      sounds.playIncorrect();
      return false;
    }

    sounds.playGems();
    setStats((prev) => {
      const currentUnlocked = prev.unlockedUnitIds || [];
      const updatedUnlocked = currentUnlocked.includes(unitId)
        ? currentUnlocked
        : [...currentUnlocked, unitId];

      return {
        ...prev,
        gems: prev.gems - costGems,
        unlockedUnitIds: updatedUnlocked,
        lastSyncTimestamp: Date.now(),
        syncStatus: 'synced',
      };
    });

    triggerAutoSaveToast('Unité débloquée et sauvegardée 🔓');
    return true;
  };

  const handleImportBackup = (jsonStr: string): boolean => {
    try {
      const parsed = JSON.parse(jsonStr);
      const importedStats = parsed.stats || parsed;
      if (!importedStats.xp && importedStats.xp !== 0) return false;
      if (!importedStats.selectedLanguage) return false;

      setStats(importedStats);
      if (importedStats.completedLessonsByLang) {
        setCompletedLessonIds(importedStats.completedLessonsByLang[importedStats.selectedLanguage] || []);
      }
      if (Array.isArray(parsed.lessonHistory)) {
        setLessonHistory(parsed.lessonHistory);
      }
      sounds.playVictory();
      triggerAutoSaveToast('Sauvegarde restaurée avec succès ! 🎉');
      return true;
    } catch {
      return false;
    }
  };

  const handleLoseHeart = () => {
    setStats((prev) => ({
      ...prev,
      hearts: Math.max(0, prev.hearts - 1),
    }));
    triggerAutoSaveToast();
  };

  const handleRefillHearts = () => {
    if (stats.gems >= 80) {
      sounds.playGems();
      setStats((prev) => ({
        ...prev,
        gems: prev.gems - 80,
        hearts: prev.maxHearts,
        lastSyncTimestamp: Date.now(),
      }));
      triggerAutoSaveToast('Cœurs rechargés 💖');
    }
  };

  const handleIncrementAIQuest = () => {
    setStats((prev) => ({
      ...prev,
      aiChatsCount: (prev.aiChatsCount || 0) + 1,
      lastSyncTimestamp: Date.now(),
    }));

    setQuests((prev) => updateDailyQuestsProgress(prev, 'conversation', 1));

    // Update weekly AI challenge (Maître de la Conversation)
    setWeeklyState((wPrev) => {
      const synced = syncWeeklyState(wPrev);
      return {
        ...synced,
        challenges: synced.challenges.map((c) => {
          if (c.category === 'ai') {
            const nextVal = c.progress + 1;
            return { ...c, progress: nextVal, completed: nextVal >= c.target };
          }
          return c;
        }),
      };
    });

    triggerAutoSaveToast();
  };

  const handleClaimQuest = (questId: string) => {
    const quest = quests.find((q) => q.id === questId);
    if (!quest || !quest.completed || quest.claimed) return;

    sounds.playGems();
    awardXp(quest.rewardXp);
    awardGems(quest.rewardGems);

    setQuests((prev) =>
      prev.map((q) => (q.id === questId ? { ...q, claimed: true } : q))
    );
    triggerAutoSaveToast(`Mission validée (+${quest.rewardXp} XP)`);
  };

  const handleRerollDailyQuests = () => {
    sounds.playTap();
    const prefs = analyzeUserLessonPreferences(lessonHistory, stats, vocabularyCards);
    const randomOffset = Math.floor(Math.random() * 10000) + 1;
    const freshQuests = generateDailyQuests(prefs, getTodayDateString(), randomOffset);
    setQuests(freshQuests);
    triggerAutoSaveToast('Nouveaux défis quotidiens générés');
  };

  const handlePracticeActivityCompleted = (activityType: 'dictation' | 'timed' | 'vocab_quiz') => {
    if (activityType === 'dictation') {
      setQuests((prev) => updateDailyQuestsProgress(prev, 'dictation', 1));
    } else if (activityType === 'timed') {
      setQuests((prev) => updateDailyQuestsProgress(prev, 'timed', 1));
    } else if (activityType === 'vocab_quiz') {
      setQuests((prev) => updateDailyQuestsProgress(prev, 'vocabulary', 1));
    }
  };

  const handleClaimWeeklyChallenge = (challengeId: string) => {
    const challenge = weeklyState.challenges.find((c) => c.id === challengeId);
    if (!challenge || !challenge.completed || challenge.claimed) return;

    sounds.playGems();
    awardXp(challenge.rewardGems || 100);

    setWeeklyState((prev) => ({
      ...prev,
      challenges: prev.challenges.map((c) =>
        c.id === challengeId ? { ...c, claimed: true } : c
      ),
    }));
    triggerAutoSaveToast(`Défi hebdo validé (+${challenge.rewardGems || 100} XP)`);
  };

  const handleClaimWeeklyBonus = () => {
    if (weeklyState.allBonusClaimed) return;
    const allDone = weeklyState.challenges.every((c) => c.completed);
    if (!allDone) return;

    const bonusXp = weeklyState.allBonusGems || 500;
    sounds.playVictory();
    awardXp(bonusXp);

    setWeeklyState((prev) => ({
      ...prev,
      allBonusClaimed: true,
    }));
    triggerAutoSaveToast(`Grand Prix Hebdomadaire obtenu (+${bonusXp} XP)`);
  };

  const handleOpenMysteryChest = () => {
    if (hasClaimedMysteryChest) return;
    sounds.playVictory();
    awardXp(120);
    setHasClaimedMysteryChest(true);
    triggerAutoSaveToast('Coffre quotidien ouvert (+120 XP)');
  };

  // Add friend (by username or ID) with automatic persistence
  const handleAddFriend = (nameOrId: string) => {
    sounds.playTap();
    setLeaderboard((prev) => {
      const match = prev.find(
        (u) => u.id === nameOrId || u.name.toLowerCase() === nameOrId.toLowerCase()
      );
      if (match) {
        return prev.map((u) => (u.id === match.id ? { ...u, isFriend: true } : u));
      }

      const initialChar = nameOrId.trim().slice(0, 2).toUpperCase() || 'AM';
      const newFriend: FriendLeaderboardUser = {
        id: `friend-${Date.now()}`,
        name: nameOrId.trim(),
        avatar: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="%23f59e0b"/><text x="50%" y="54%" font-family="system-ui, sans-serif" font-weight="bold" font-size="24" fill="%23ffffff" dominant-baseline="middle" text-anchor="middle">${encodeURIComponent(initialChar)}</text></svg>`,
        xp: Math.floor(Math.random() * 80) + 30,
        streak: Math.floor(Math.random() * 4) + 1,
        isFriend: true,
        isCurrentUser: false,
        cheersReceived: 0,
      };
      return [newFriend, ...prev];
    });

    triggerAutoSaveToast(`Ami "${nameOrId}" ajouté à votre cercle !`);
  };

  const handleSendCheer = (userId: string) => {
    sounds.playTap();
    setLeaderboard((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, cheersReceived: (u.cheersReceived || 0) + 1 }
          : u
      )
    );
  };

  const handleBuyItem = (item: ShopItem) => {
    setStats((prev) => {
      let newHearts = prev.hearts;
      let newFreezes = prev.streakFreezes;

      if (item.category === 'hearts') {
        newHearts = prev.maxHearts;
      } else if (item.category === 'streak') {
        newFreezes = prev.streakFreezes + 1;
      }

      return {
        ...prev,
        gems: prev.gems - item.cost,
        hearts: newHearts,
        streakFreezes: newFreezes,
        lastSyncTimestamp: Date.now(),
      };
    });
    triggerAutoSaveToast(`Article "${item.title}" acheté et sauvegardé !`);
  };

  // Full reset to Level 0 (0 XP)
  const handleResetProgress = () => {
    const defaultStats = createDefaultStats(stats.email || DEFAULT_USER_EMAIL, stats.username || DEFAULT_USERNAME);
    defaultStats.selectedLanguage = stats.selectedLanguage || 'es';

    const cleanLeaderboard = INITIAL_LEADERBOARD.map((u) =>
      u.isCurrentUser ? { ...u, xp: 0, streak: 0 } : u
    );

    const freshWeekly = createInitialWeeklyState();
    const freshPrefs = analyzeUserLessonPreferences([], defaultStats, INITIAL_VOCABULARY_CARDS);
    const freshQuests = generateDailyQuests(freshPrefs);

    setStats(defaultStats);
    setCompletedLessonIds([]);
    setVocabularyCards(INITIAL_VOCABULARY_CARDS);
    setQuests(freshQuests);
    setWeeklyState(freshWeekly);
    setAchievements(INITIAL_ACHIEVEMENTS);
    setLeaderboard(cleanLeaderboard);
    setHasClaimedMysteryChest(false);
    setLessonHistory([]);

    saveUserProgress({
      stats: defaultStats,
      completedLessonIds: [],
      vocabularyCards: INITIAL_VOCABULARY_CARDS,
      quests: freshQuests,
      achievements: INITIAL_ACHIEVEMENTS,
      leaderboard: cleanLeaderboard,
      hasClaimedMysteryChest: false,
      weeklyChallenges: freshWeekly,
      lessonHistory: [],
    });

    sounds.playVictory();
    triggerAutoSaveToast('Profil réinitialisé au Niveau 0 (0 XP).');
  };

  // Applique une session complète à l'état de l'application
  const applySession = (session: FullUserSession) => {
    const sessionPrefs = analyzeUserLessonPreferences(
      session.lessonHistory || [],
      session.stats,
      session.vocabularyCards || []
    );
    const { quests: syncedAccountQuests } = syncDailyQuests(session.quests || [], sessionPrefs);

    setStats(session.stats);
    setCompletedLessonIds(session.completedLessonIds);
    setVocabularyCards(session.vocabularyCards);
    setQuests(syncedAccountQuests);
    setWeeklyState(
      session.weeklyChallenges || createInitialWeeklyState(session.lessonHistory || [])
    );
    setAchievements(session.achievements);
    setLeaderboard(session.leaderboard);
    setHasClaimedMysteryChest(session.hasClaimedMysteryChest);
    setLessonHistory(session.lessonHistory || []);
  };

  // Reconnection & Account Switcher: Restores the exact saved progress for that account
  const handleSwitchAccount = (email: string, username?: string) => {
    const targetEmail = email.trim().toLowerCase();
    const session = loadUserProgress(targetEmail);

    if (username && username.trim()) {
      session.stats.username = username.trim();
    }
    session.stats.email = email.trim();

    applySession(session);

    setWelcomeBanner(
      `Bon retour parmi nous, ${session.stats.username} ! Votre progression (Niveau ${session.stats.level}, ${session.stats.xp} XP) a été entièrement restaurée.`
    );
    setTimeout(() => setWelcomeBanner(null), 6000);
    triggerAutoSaveToast('Compte reconnecté • Progression restaurée ☁️');
  };

  // Connexion Google : lie le compte, récupère la progression du serveur et la fusionne avec celle de l'appareil
  const handleGoogleSignIn = async () => {
    const wasAlreadyLinked = Boolean(getAuthSession());
    const auth = await signInWithGoogle(); // lève une erreur affichée dans le modal
    const email = auth.user.email.trim().toLowerCase();

    const progressScore = (s: FullUserSession) =>
      (s.stats?.xp || 0) * 1000 + (s.completedLessonIds?.length || 0);

    // Candidats : progression du serveur, archive locale de ce compte, progression actuelle (1ère liaison seulement)
    const candidates: FullUserSession[] = [];

    const serverSession = await fetchProgressFromDatabase(email);
    if (serverSession?.stats) candidates.push(serverSession);

    if (getSavedAccounts().some((a) => a.email.toLowerCase() === email)) {
      candidates.push(loadUserProgress(email));
    }

    const currentIsThisAccount = (stats.email || '').trim().toLowerCase() === email;
    if (currentIsThisAccount || !wasAlreadyLinked) {
      candidates.push({
        stats,
        completedLessonIds,
        vocabularyCards,
        quests,
        achievements,
        leaderboard,
        hasClaimedMysteryChest,
        weeklyChallenges: weeklyState,
        lessonHistory,
      });
    }

    const best =
      candidates.sort((x, y) => progressScore(y) - progressScore(x))[0] ||
      loadUserProgress(email);

    const merged: FullUserSession = {
      ...best,
      stats: {
        ...best.stats,
        email: auth.user.email,
        username: auth.user.name || best.stats.username,
        avatar: auth.user.picture || best.stats.avatar,
        syncStatus: 'synced',
        lastSyncTimestamp: Date.now(),
      },
    };

    setAuthUser(auth.user);
    applySession(merged);
    saveUserProgress(merged);
    const ok = await syncNowWithDatabase(merged);

    setWelcomeBanner(
      `Bienvenue, ${merged.stats.username} ! Votre compte Google est lié (Niveau ${merged.stats.level}, ${merged.stats.xp} XP).`
    );
    setTimeout(() => setWelcomeBanner(null), 6000);
    triggerAutoSaveToast(
      ok
        ? 'Compte Google connecté • Progression synchronisée ☁️'
        : 'Compte Google connecté • Synchronisation en attente (serveur injoignable)'
    );
  };

  const handleGoogleSignOut = async () => {
    await signOutFromGoogle();
    setAuthUser(null);
    triggerAutoSaveToast('Déconnecté de Google • Progression conservée sur cet appareil');
  };

  const hasUnclaimedQuests =
    quests.some((q) => q.completed && !q.claimed) ||
    weeklyState.challenges.some((c) => c.completed && !c.claimed) ||
    (weeklyState.challenges.every((c) => c.completed) && !weeklyState.allBonusClaimed);

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-slate-950 text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-white">
      {/* Permanent Safe Area Guard (keeps clock, Wi-Fi and cellular status bar always unobstructed) */}
      <div className="kigo-top-safe-guard" aria-hidden="true" />

      {/* Top Header Bar */}
      <HeaderBar
        stats={stats}
        onLanguageChange={handleLanguageChange}
        onOpenShop={() => setActiveTab('shop_profile')}
        onOpenLevelModal={() => setShowLevelModal(true)}
        onOpenAccountModal={() => setShowAccountModal(true)}
        onForceSync={handleForceSync}
      />

      {/* Reconnection Welcome Banner */}
      {welcomeBanner && (
        <div className="shrink-0 bg-emerald-950/90 border-b border-emerald-500/40 px-4 py-2.5 text-xs text-emerald-200 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold">{welcomeBanner}</span>
          </div>
          <button
            onClick={() => setWelcomeBanner(null)}
            className="text-emerald-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating Auto-Save Live Toast */}
      {autoSaveToast && (
        <div className="fixed top-[calc(var(--kigo-safe-top)+4rem)] right-4 z-40 px-3.5 py-2 rounded-xl bg-slate-900/95 border border-emerald-500/35 text-emerald-300 text-xs font-semibold shadow-xl flex items-center gap-2 backdrop-blur-md">
          <CloudCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{autoSaveToast}</span>
        </div>
      )}

      {/* Main View Area (only this container scrolls, never over top status bar) */}
      <main className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden overscroll-contain">
        {activeTab === 'learn' && (
          <CurriculumView
            stats={stats}
            completedLessonIds={completedLessonIds}
            vocabularyCards={vocabularyCards}
            onUpdateCardMastery={handleUpdateCardMastery}
            onSelectLesson={(lesson) => setActiveLesson(lesson)}
            onOpenAIConversation={() => setActiveTab('ai_chat')}
            onAwardXp={awardXp}
            onAwardGems={awardGems}
            onUnlockUnitWithGems={handleUnlockUnitWithGems}
            onPracticeActivityCompleted={handlePracticeActivityCompleted}
            onResetProgress={handleResetProgress}
            onStartRecap={(lvl) => setActiveRecapLevel(lvl)}
            onForceSync={handleForceSync}
            isDbSynced={stats.syncStatus === 'synced'}
          />
        )}

        {activeTab === 'ai_chat' && (
          <div className="h-full max-w-4xl mx-auto p-3 sm:p-5">
            <AIConversationView
              languageId={stats.selectedLanguage}
              onAwardXp={awardXp}
              onIncrementAIQuest={handleIncrementAIQuest}
            />
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="max-w-4xl mx-auto py-5 px-4 sm:px-6 pb-10">
            <LeaderboardView
              stats={stats}
              leaderboard={leaderboard}
              onAddFriend={handleAddFriend}
              onSendCheer={handleSendCheer}
            />
          </div>
        )}

        {activeTab === 'quests' && (
          <div className="max-w-5xl mx-auto py-5 px-4 sm:px-6 pb-10">
            <QuestsView
              stats={stats}
              quests={quests}
              achievements={achievements}
              weeklyState={weeklyState}
              lessonHistory={lessonHistory}
              vocabularyCards={vocabularyCards}
              onClaimQuest={handleClaimQuest}
              onClaimWeeklyChallenge={handleClaimWeeklyChallenge}
              onClaimWeeklyBonus={handleClaimWeeklyBonus}
              onOpenMysteryChest={handleOpenMysteryChest}
              onRerollDailyQuests={handleRerollDailyQuests}
              onOpenAchievementCelebration={(ach) => setCurrentAchievementCelebration(ach)}
              onRecalibrateWeeklyChallenges={handleRecalibrateWeeklyChallenges}
              hasClaimedMysteryChest={hasClaimedMysteryChest}
            />
          </div>
        )}

        {activeTab === 'shop_profile' && (
          <div className="max-w-5xl mx-auto py-5 px-4 sm:px-6 pb-10">
            <ShopAndProfileView
              stats={stats}
              completedLessonsCount={completedLessonIds.length}
              lessonHistory={lessonHistory}
              onBuyItem={handleBuyItem}
              onResetProgress={handleResetProgress}
              onForceSync={handleForceSync}
              onImportBackup={handleImportBackup}
              onOpenAccountModal={() => setShowAccountModal(true)}
            />
          </div>
        )}
      </main>

      {/* Bottom Mobile Navigation */}
      <BottomNavBar
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        hasUnclaimedQuests={hasUnclaimedQuests}
      />

      {/* Interactive Lesson Modal */}
      {activeLesson && (
        <LessonModal
          lesson={activeLesson}
          languageId={stats.selectedLanguage}
          hearts={stats.hearts}
          onComplete={handleLessonCompleted}
          onLoseHeart={handleLoseHeart}
          onRefillHearts={handleRefillHearts}
          onClose={() => setActiveLesson(null)}
        />
      )}

      {/* Level Progression Ladder Modal */}
      {showLevelModal && (
        <LevelProgressionModal
          xp={stats.xp}
          recapCompletedLevels={stats.recapCompletedLevels || []}
          onStartRecap={(lvl) => setActiveRecapLevel(lvl)}
          onClose={() => setShowLevelModal(false)}
          onResetProgress={handleResetProgress}
        />
      )}

      {/* Recap Milestone Review Modal */}
      {activeRecapLevel !== null && (
        <RecapLevelModal
          level={activeRecapLevel}
          languageId={stats.selectedLanguage}
          onClose={() => setActiveRecapLevel(null)}
          onComplete={handleCompleteRecapLevel}
        />
      )}

      {/* Account Login, Reconnection & Profile Modal */}
      {showAccountModal && (
        <AccountModal
          stats={stats}
          onClose={() => setShowAccountModal(false)}
          onSwitchAccount={handleSwitchAccount}
          onForceSync={handleForceSync}
          authUser={authUser}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleSignOut={handleGoogleSignOut}
        />
      )}

      {/* Floating Achievement Unlock Notification Toast */}
      {achievementToast && !currentAchievementCelebration && (
        <AchievementToastNotification
          achievement={achievementToast}
          onOpenModal={() => {
            setCurrentAchievementCelebration(achievementToast);
            setAchievementToast(null);
          }}
          onDismiss={() => setAchievementToast(null)}
        />
      )}

      {/* Full Celebration Modal with Confetti & Rewards for newly unlocked achievements */}
      {currentAchievementCelebration && (
        <AchievementRewardModal
          achievement={currentAchievementCelebration}
          queueCount={unlockedAchievementQueue.length}
          onClaim={handleClaimAchievementCelebration}
          onClose={handleCloseAchievementCelebration}
        />
      )}
    </div>
  );
};
