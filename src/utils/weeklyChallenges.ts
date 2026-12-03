import {
  LessonHistoryEntry,
  WeeklyChallenge,
  WeeklyChallengesState,
} from '../types';

export interface ThreeDayPerformanceSummary {
  successRate: number; // 0-100%
  lessonsCount: number;
  perfectLessonsCount: number;
  tier: 'support' | 'standard' | 'elite';
  tierLabel: string;
  description: string;
}

/**
 * Returns ISO week ID, e.g. "2026-W40"
 */
export function getCurrentWeekId(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Returns timestamp of upcoming Monday at 00:00:00 local time
 */
export function getNextMondayTimestamp(fromTime = Date.now()): number {
  const d = new Date(fromTime);
  const day = d.getDay(); // 0 is Sunday, 1 is Monday ... 6 is Saturday
  const dayOfWeek = day === 0 ? 7 : day;
  const daysUntilNextMonday = 8 - dayOfWeek;

  const nextMonday = new Date(d);
  nextMonday.setDate(d.getDate() + daysUntilNextMonday);
  nextMonday.setHours(0, 0, 0, 0);
  return nextMonday.getTime();
}

/**
 * Returns formatted YYYY-MM-DD for current Monday
 */
export function getCurrentMondayDate(fromTime = Date.now()): string {
  const d = new Date(fromTime);
  const day = d.getDay();
  const dayOfWeek = day === 0 ? 7 : day;
  const daysSinceMonday = dayOfWeek - 1;

  const monday = new Date(d);
  monday.setDate(d.getDate() - daysSinceMonday);
  return monday.toISOString().split('T')[0];
}

/**
 * Returns YYYY-MM-DD string
 */
export function getTodayDateString(fromTime = Date.now()): string {
  return new Date(fromTime).toISOString().split('T')[0];
}

/**
 * Calculates the user's lesson success rate over the last 3 days (72 hours).
 * Falls back to recent history or a balanced baseline if history is sparse.
 */
export function calculateThreeDaySuccessRate(
  lessonHistory: LessonHistoryEntry[] = [],
  nowTimestamp = Date.now()
): ThreeDayPerformanceSummary {
  const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
  const cutoff = nowTimestamp - threeDaysMs;

  // Filter lessons completed within the last 3 days
  const recentLessons = lessonHistory.filter(
    (entry) => entry.completedAt && entry.completedAt >= cutoff
  );

  let successRate = 80;
  let lessonsCount = 0;
  let perfectLessonsCount = 0;

  if (recentLessons.length > 0) {
    lessonsCount = recentLessons.length;
    const totalScore = recentLessons.reduce((sum, e) => sum + (e.score || 0), 0);
    successRate = Math.round(totalScore / recentLessons.length);
    perfectLessonsCount = recentLessons.filter((e) => e.isPerfect || e.score === 100).length;
  } else if (lessonHistory.length > 0) {
    // If no lessons strictly in last 3 days, evaluate the most recent completed lessons (up to 5)
    const fallbackSlice = lessonHistory.slice(0, 5);
    lessonsCount = fallbackSlice.length;
    const totalScore = fallbackSlice.reduce((sum, e) => sum + (e.score || 0), 0);
    successRate = Math.round(totalScore / fallbackSlice.length);
    perfectLessonsCount = fallbackSlice.filter((e) => e.isPerfect || e.score === 100).length;
  }

  // Determine difficulty tier based on success rate
  let tier: 'support' | 'standard' | 'elite' = 'standard';
  let tierLabel = 'Palier Équilibré (Régularité)';
  let description = `Bonne assiduité (${successRate}% de réussite). Défis stimulants pour entretenir la dynamique !`;

  if (successRate >= 85) {
    tier = 'elite';
    tierLabel = 'Palier Élite (Haute Précision)';
    description = `Excellente maîtrise récente (${successRate}% de réussite) ! Défis ambitieux avec récompenses rehaussées.`;
  } else if (successRate < 70) {
    tier = 'support';
    tierLabel = 'Palier Consolidation & Révision';
    description = `Objectifs adaptés pour renforcer les bases en confiance (${successRate}% de réussite récent).`;
  }

  return {
    successRate,
    lessonsCount,
    perfectLessonsCount,
    tier,
    tierLabel,
    description,
  };
}

/**
 * Generates personalized weekly challenges based on the user's lesson success rate over the last 3 days.
 */
export function generatePersonalizedWeeklyChallenges(
  lessonHistory: LessonHistoryEntry[] = [],
  options?: {
    nowTimestamp?: number;
    activeDays?: string[];
  }
): { challenges: WeeklyChallenge[]; summary: ThreeDayPerformanceSummary } {
  const summary = calculateThreeDaySuccessRate(lessonHistory, options?.nowTimestamp);
  const activeDaysCount = options?.activeDays?.length || 1;

  let challenges: WeeklyChallenge[] = [];

  if (summary.tier === 'elite') {
    // High Success Rate (>= 85%): Ambitious goals, high gems payouts
    challenges = [
      {
        id: 'w-xp',
        title: "Grand Marathon d'XP Élite",
        description: 'Gagne 550 XP au cours de la semaine en maintenant ta cadence',
        icon: 'Zap',
        category: 'xp',
        progress: 0,
        target: 550,
        unit: 'XP',
        rewardGems: 380,
        badge: '⚡',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'elite',
        performanceNote: `Calibré pour votre taux de réussite exceptionnel (${summary.successRate}%)`,
      },
      {
        id: 'w-streak',
        title: 'Discipline des Champions',
        description: 'Pratique au moins 5 jours distincts cette semaine',
        icon: 'Flame',
        category: 'streak',
        progress: Math.min(5, activeDaysCount),
        target: 5,
        unit: 'jours',
        rewardGems: 280,
        badge: '🔥',
        completed: activeDaysCount >= 5,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'elite',
        performanceNote: 'Objectif de régularité soutenu',
      },
      {
        id: 'w-lessons',
        title: 'Pionnier des Connaissances',
        description: 'Termine 14 leçons avec succès cette semaine',
        icon: 'BookOpen',
        category: 'lessons',
        progress: 0,
        target: 14,
        unit: 'leçons',
        rewardGems: 320,
        badge: '📚',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'elite',
        performanceNote: 'Cible stimulante adaptée à votre aisance',
      },
      {
        id: 'w-perfection',
        title: 'Maîtrise & Zéro Faute Absolu',
        description: 'Réalise 5 leçons parfaites (100% de précision sans aucune faute)',
        icon: 'Sparkles',
        category: 'perfection',
        progress: 0,
        target: 5,
        unit: 'sans faute',
        rewardGems: 300,
        badge: '✨',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'elite',
        performanceNote: `Basé sur vos ${summary.perfectLessonsCount} sans-faute récents`,
      },
      {
        id: 'w-ai',
        title: 'Conversation Élite avec l’IA',
        description: 'Mène 5 conversations orales ou écrites complètes avec Kigo IA',
        icon: 'Bot',
        category: 'ai',
        progress: 0,
        target: 5,
        unit: 'dialogues',
        rewardGems: 280,
        badge: '🤖',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'elite',
        performanceNote: 'Pratique de l’expression spontanée approfondie',
      },
    ];
  } else if (summary.tier === 'support') {
    // Lower Success Rate (< 70%): Accessible targets, stress-free consolidation, high motivation
    challenges = [
      {
        id: 'w-xp',
        title: 'Élan Quotidien d’XP',
        description: 'Accumule 260 XP au total cette semaine à ton propre rythme',
        icon: 'Zap',
        category: 'xp',
        progress: 0,
        target: 260,
        unit: 'XP',
        rewardGems: 280,
        badge: '⚡',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'support',
        performanceNote: `Calibré pour votre consolidation sereine (${summary.successRate}% récent)`,
      },
      {
        id: 'w-streak',
        title: 'Constance & Présence',
        description: 'Pratique au moins 4 jours cette semaine pour ancrer tes habitudes',
        icon: 'Flame',
        category: 'streak',
        progress: Math.min(4, activeDaysCount),
        target: 4,
        unit: 'jours',
        rewardGems: 260,
        badge: '🔥',
        completed: activeDaysCount >= 4,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'support',
        performanceNote: 'La répétition régulière favorise l’ancrage mnésique',
      },
      {
        id: 'w-lessons',
        title: 'Pas à Pas vers la Maîtrise',
        description: 'Termine 6 leçons complètes pour consolider tes bases',
        icon: 'BookOpen',
        category: 'lessons',
        progress: 0,
        target: 6,
        unit: 'leçons',
        rewardGems: 260,
        badge: '📚',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'support',
        performanceNote: 'Objectif accessible pour prendre le temps d’apprendre',
      },
      {
        id: 'w-perfection',
        title: 'Premières Victoires Sans Faute',
        description: 'Réalise 2 leçons parfaites (100% sans erreur) pour booster ta confiance',
        icon: 'Sparkles',
        category: 'perfection',
        progress: 0,
        target: 2,
        unit: 'sans faute',
        rewardGems: 240,
        badge: '✨',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'support',
        performanceNote: 'Défi conçu pour valoriser la concentration',
      },
      {
        id: 'w-ai',
        title: 'Premiers Échanges avec Kigo IA',
        description: 'Pose au moins 3 questions ou répliques vocales à ton mentor IA',
        icon: 'Bot',
        category: 'ai',
        progress: 0,
        target: 3,
        unit: 'dialogues',
        rewardGems: 250,
        badge: '🤖',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'support',
        performanceNote: 'Dialogue bienveillant et sans jugement avec l’IA',
      },
    ];
  } else {
    // Standard tier (70% - 84%): Balanced challenge
    challenges = [
      {
        id: 'w-xp',
        title: "Grand Marathon d'XP",
        description: 'Gagne 400 XP au cours de la semaine',
        icon: 'Zap',
        category: 'xp',
        progress: 0,
        target: 400,
        unit: 'XP',
        rewardGems: 300,
        badge: '⚡',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'standard',
        performanceNote: `Adapté à votre taux de réussite régulier (${summary.successRate}%)`,
      },
      {
        id: 'w-streak',
        title: 'Assiduité Sans Faille',
        description: 'Pratique au moins 5 jours différents cette semaine',
        icon: 'Flame',
        category: 'streak',
        progress: Math.min(5, activeDaysCount),
        target: 5,
        unit: 'jours',
        rewardGems: 250,
        badge: '🔥',
        completed: activeDaysCount >= 5,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'standard',
        performanceNote: 'Rythme optimal recommandé pour progresser',
      },
      {
        id: 'w-lessons',
        title: 'Explorateur de Savoir',
        description: 'Termine 10 leçons avec succès cette semaine',
        icon: 'BookOpen',
        category: 'lessons',
        progress: 0,
        target: 10,
        unit: 'leçons',
        rewardGems: 250,
        badge: '📚',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'standard',
        performanceNote: 'Défi équilibré pour valider des acquis clés',
      },
      {
        id: 'w-perfection',
        title: 'Excellence & Zéro Faute',
        description: 'Réalise 3 leçons parfaites (100% de précision sans faute)',
        icon: 'Sparkles',
        category: 'perfection',
        progress: 0,
        target: 3,
        unit: 'sans faute',
        rewardGems: 200,
        badge: '✨',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'standard',
        performanceNote: 'Excellence et vigilance récompensées',
      },
      {
        id: 'w-ai',
        title: 'Maître de la Conversation',
        description: 'Échange au moins 4 fois avec Kigo l’IA pour t’entraîner',
        icon: 'Bot',
        category: 'ai',
        progress: 0,
        target: 4,
        unit: 'dialogues',
        rewardGems: 250,
        badge: '🤖',
        completed: false,
        claimed: false,
        isPersonalized: true,
        difficultyTier: 'standard',
        performanceNote: 'Immersion conversationnelle active',
      },
    ];
  }

  return { challenges, summary };
}

/**
 * Legacy fallback helper
 */
export function generateWeeklyChallenges(): WeeklyChallenge[] {
  return generatePersonalizedWeeklyChallenges([]).challenges;
}

/**
 * Creates fresh personalized weekly state
 */
export function createInitialWeeklyState(
  lessonHistory: LessonHistoryEntry[] = [],
  fromTime = Date.now()
): WeeklyChallengesState {
  const today = getTodayDateString(fromTime);
  const { challenges, summary } = generatePersonalizedWeeklyChallenges(lessonHistory, {
    nowTimestamp: fromTime,
    activeDays: [today],
  });

  return {
    weekId: getCurrentWeekId(new Date(fromTime)),
    weekStartDate: getCurrentMondayDate(fromTime),
    expiresAt: getNextMondayTimestamp(fromTime),
    challenges,
    allBonusClaimed: false,
    allBonusGems: summary.tier === 'elite' ? 600 : 500,
    daysActiveThisWeek: [today],
    threeDaySuccessRate: summary.successRate,
    personalizedProfileTier: summary.tier,
    profileLabel: summary.tierLabel,
    lessonsAnalyzedCount: summary.lessonsCount,
  };
}

/**
 * Checks if stored weekly challenges are expired (new Monday arrived).
 * If expired, resets them with fresh personalized challenges based on 3-day success rate.
 */
export function syncWeeklyState(
  existing?: WeeklyChallengesState | null,
  lessonHistory: LessonHistoryEntry[] = []
): WeeklyChallengesState {
  if (!existing || !existing.challenges || !Array.isArray(existing.challenges)) {
    return createInitialWeeklyState(lessonHistory);
  }

  const currentWeek = getCurrentWeekId();
  const now = Date.now();

  // Reset if weekId changed or next Monday has passed
  if (existing.weekId !== currentWeek || (existing.expiresAt && now >= existing.expiresAt)) {
    return createInitialWeeklyState(lessonHistory, now);
  }

  // Ensure current day is included in daysActiveThisWeek
  const today = getTodayDateString();
  const currentDays = existing.daysActiveThisWeek || [];
  const updatedDays = currentDays.includes(today) ? currentDays : [...currentDays, today];

  // Update streak challenge progress to match active days
  const updatedChallenges = existing.challenges.map((ch) => {
    if (ch.category === 'streak') {
      const activeDaysCount = updatedDays.length;
      return {
        ...ch,
        progress: Math.min(ch.target, activeDaysCount),
        completed: activeDaysCount >= ch.target,
      };
    }
    return ch;
  });

  return {
    ...existing,
    daysActiveThisWeek: updatedDays,
    challenges: updatedChallenges,
  };
}

/**
 * Formats time remaining until next Monday reset
 */
export function formatTimeUntilNextMonday(expiresAt: number): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formattedString: string;
} {
  const now = Date.now();
  const diff = Math.max(0, expiresAt - now);

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  let formattedString = '';
  if (days > 0) {
    formattedString = `${days}j ${hours}h ${minutes}m`;
  } else if (hours > 0) {
    formattedString = `${hours}h ${minutes}m ${seconds}s`;
  } else {
    formattedString = `${minutes}m ${seconds}s`;
  }

  return { days, hours, minutes, seconds, formattedString };
}
