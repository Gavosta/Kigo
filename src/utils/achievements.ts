import {
  Achievement,
  UserStats,
  VocabularyCard,
  LessonHistoryEntry,
  FriendLeaderboardUser,
} from '../types';
import { INITIAL_ACHIEVEMENTS } from '../data/learningData';

export interface AchievementEvaluationContext {
  stats: UserStats;
  completedLessonIds: string[];
  vocabularyCards: VocabularyCard[];
  lessonHistory: LessonHistoryEntry[];
  leaderboard?: FriendLeaderboardUser[];
}

/**
 * Checks all achievement conditions against the user's latest stats & activities.
 * Returns the updated achievements array and any achievements newly unlocked in this evaluation.
 */
export function evaluateAchievements(
  currentAchievements: Achievement[] = INITIAL_ACHIEVEMENTS,
  context: AchievementEvaluationContext
): {
  updatedAchievements: Achievement[];
  newlyUnlocked: Achievement[];
} {
  const { stats, vocabularyCards, leaderboard = [] } = context;

  // Compute metrics
  const currentStreak = stats.streak || 0;
  const aiChats = stats.aiChatsCount || 0;
  const perfectLessons = stats.perfectLessonsCount || 0;
  const totalXp = stats.xp || 0;
  const unlockedUnitsCount = 1 + (stats.unlockedUnitIds?.length || 0);
  const masteredVocabCount = vocabularyCards.filter(
    (c) => c.masteryLevel === 'maitrise'
  ).length;

  // Determine user rank in leaderboard
  const sortedLeaderboard = [...leaderboard].sort((a, b) => b.xp - a.xp);
  const currentUserRank = sortedLeaderboard.findIndex((u) => u.isCurrentUser);
  const isTopThreeInLeague = currentUserRank >= 0 && currentUserRank < 3;

  // Ensure all initial achievements exist in current list (for schema migration)
  const achievementMap = new Map<string, Achievement>();
  currentAchievements.forEach((a) => achievementMap.set(a.id, a));

  INITIAL_ACHIEVEMENTS.forEach((initAch) => {
    if (!achievementMap.has(initAch.id)) {
      achievementMap.set(initAch.id, { ...initAch });
    }
  });

  const updatedAchievements: Achievement[] = [];
  const newlyUnlocked: Achievement[] = [];

  achievementMap.forEach((ach) => {
    let currentProgress = ach.progress;

    switch (ach.id) {
      case 'ach-streak':
        currentProgress = currentStreak;
        break;
      case 'ach-polyglot':
        currentProgress = aiChats;
        break;
      case 'ach-league':
        currentProgress = isTopThreeInLeague ? 1 : 0;
        break;
      case 'ach-perfection':
        currentProgress = perfectLessons;
        break;
      case 'ach-unlocker':
        currentProgress = unlockedUnitsCount;
        break;
      case 'ach-vocab':
        currentProgress = masteredVocabCount;
        break;
      case 'ach-xp':
        currentProgress = totalXp;
        break;
      default:
        // By category fallback
        if (ach.category === 'streak') currentProgress = currentStreak;
        else if (ach.category === 'polyglot') currentProgress = aiChats;
        else if (ach.category === 'perfection') currentProgress = perfectLessons;
        else if (ach.category === 'vocab') currentProgress = masteredVocabCount;
        else if (ach.category === 'xp') currentProgress = totalXp;
        break;
    }

    const clampedProgress = Math.min(ach.max, Math.max(ach.progress, currentProgress));
    const isNowCompleted = clampedProgress >= ach.max;
    const wasAlreadyUnlocked = ach.unlocked;

    const updatedAch: Achievement = {
      ...ach,
      progress: clampedProgress,
      unlocked: wasAlreadyUnlocked || isNowCompleted,
      unlockedAt: wasAlreadyUnlocked
        ? ach.unlockedAt
        : isNowCompleted
        ? Date.now()
        : undefined,
      rewardGems: ach.rewardGems || 50,
      rewardXp: ach.rewardXp || 25,
    };

    if (!wasAlreadyUnlocked && isNowCompleted) {
      newlyUnlocked.push(updatedAch);
    }

    updatedAchievements.push(updatedAch);
  });

  return {
    updatedAchievements,
    newlyUnlocked,
  };
}
