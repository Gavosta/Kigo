import {
  DailyQuest,
  LessonHistoryEntry,
  QuestCategory,
  UserStats,
  VocabularyCard,
} from '../types';
import { getTodayDateString } from './weeklyChallenges';

export interface UserLearningPreferences {
  primaryPreference: QuestCategory;
  secondaryPreference: QuestCategory;
  counts: Record<QuestCategory, number>;
  label: string;
  description: string;
}

/**
 * Analyzes the user's past actions and determines their preferred lesson / practice types.
 */
export function analyzeUserLessonPreferences(
  history: LessonHistoryEntry[] = [],
  stats: UserStats,
  vocabularyCards: VocabularyCard[] = []
): UserLearningPreferences {
  const counts: Record<QuestCategory, number> = {
    vocabulary: 0,
    dictation: 0,
    conversation: (stats.aiChatsCount || 0) * 3,
    perfection: (stats.perfectLessonsCount || 0) * 2,
    word_order: 0,
    timed: 0,
    lesson: 0,
    xp: Math.floor((stats.xp || 0) / 40),
  };

  // Inspect vocabulary cards in consolidation or mastery
  const activeVocabCount = vocabularyCards.filter(
    (c) => c.masteryLevel === 'consolidation' || c.masteryLevel === 'maitrise'
  ).length;
  counts.vocabulary += activeVocabCount * 2;

  // Inspect lesson history
  history.forEach((entry) => {
    counts.lesson += 2;
    if (entry.isPerfect || entry.score === 100) {
      counts.perfection += 3;
    }
    const titleLower = (entry.lessonTitle || '').toLowerCase();
    const unitLower = (entry.unitTitle || '').toLowerCase();

    if (titleLower.includes('vocabulaire') || unitLower.includes('vocabulaire') || titleLower.includes('mots')) {
      counts.vocabulary += 3;
    }
    if (titleLower.includes('dialogue') || titleLower.includes('conversation')) {
      counts.conversation += 2;
    }
    if (titleLower.includes('dictée') || titleLower.includes('écoute') || titleLower.includes('oral')) {
      counts.dictation += 3;
    }
    if (titleLower.includes('phrase') || titleLower.includes('grammaire') || titleLower.includes('syntaxe')) {
      counts.word_order += 2;
    }
  });

  // If user explicitly set preferredLessonType, give it a substantial boost
  if (stats.preferredLessonType && stats.preferredLessonType in counts) {
    counts[stats.preferredLessonType as QuestCategory] += 10;
  }

  // Sort categories by frequency
  const sorted = (Object.keys(counts) as QuestCategory[]).sort(
    (a, b) => counts[b] - counts[a]
  );

  const primaryPreference = sorted[0] || 'lesson';
  const secondaryPreference = sorted[1] || 'vocabulary';

  const categoryLabels: Record<QuestCategory, { label: string; desc: string }> = {
    vocabulary: {
      label: 'Vocabulaire & Flashcards',
      desc: 'Basé sur vos révisions fréquentes du lexique et du coffre SRS',
    },
    dictation: {
      label: 'Dictée & Écoute',
      desc: 'Basé sur votre entraînement à la transcription et à la compréhension orale',
    },
    conversation: {
      label: 'Conversation avec l’IA',
      desc: 'Basé sur vos échanges réguliers avec les mentors Sophia et Marcus',
    },
    perfection: {
      label: 'Sans Faute & Rigueur',
      desc: 'Basé sur votre quête d’un score parfait de 100% à chaque leçon',
    },
    word_order: {
      label: 'Grammaire & Syntaxe',
      desc: 'Basé sur votre travail d’assemblage et de structure des phrases',
    },
    timed: {
      label: 'Agilité & Vitesse',
      desc: 'Basé sur vos réflexes dans les défis chronométrés',
    },
    lesson: {
      label: 'Parcours & Progression',
      desc: 'Basé sur votre régularité à franchir les leçons du programme',
    },
    xp: {
      label: 'Moisson d’Expérience',
      desc: 'Basé sur votre rythme d’accumulation d’XP',
    },
  };

  return {
    primaryPreference,
    secondaryPreference,
    counts,
    label: categoryLabels[primaryPreference]?.label || 'Apprentissage Global',
    description: categoryLabels[primaryPreference]?.desc || 'Adapté à votre style d’apprentissage',
  };
}

interface QuestTemplate {
  title: string;
  description: string;
  icon: string;
  category: QuestCategory;
  target: number;
  rewardGems: number;
  rewardXp: number;
}

export const QUEST_TEMPLATES: Record<QuestCategory, QuestTemplate[]> = {
  vocabulary: [
    {
      title: 'Test de Vocabulaire Rapide',
      description: 'Complète 2 quiz de vocabulaire en mode consolidation',
      icon: 'BookOpen',
      category: 'vocabulary',
      target: 2,
      rewardGems: 20,
      rewardXp: 10,
    },
    {
      title: 'Maître du Lexique',
      description: 'Fais progresser ou révise 8 termes de vocabulaire',
      icon: 'Sparkles',
      category: 'vocabulary',
      target: 8,
      rewardGems: 25,
      rewardXp: 12,
    },
    {
      title: 'Sprint Flashcards',
      description: 'Consolide au moins 12 mots dans le Coffre Lexical',
      icon: 'BookOpen',
      category: 'vocabulary',
      target: 12,
      rewardGems: 30,
      rewardXp: 16,
    },
  ],
  dictation: [
    {
      title: 'Atelier d’Écoute Active',
      description: 'Complète 1 session de dictée ou d’exercice audio',
      icon: 'Flame',
      category: 'dictation',
      target: 1,
      rewardGems: 20,
      rewardXp: 10,
    },
    {
      title: 'Oreille Absolue',
      description: 'Valide 3 exercices oraux ou dictées avec succès',
      icon: 'Sparkles',
      category: 'dictation',
      target: 3,
      rewardGems: 25,
      rewardXp: 15,
    },
    {
      title: 'Plume et Voix',
      description: 'Réalise 2 sessions de dictée pour affiner ta prononciation',
      icon: 'Flame',
      category: 'dictation',
      target: 2,
      rewardGems: 30,
      rewardXp: 12,
    },
  ],
  conversation: [
    {
      title: 'Bavardage avec l’IA',
      description: 'Échange au moins 4 répliques vocales ou écrites avec Kigo IA',
      icon: 'Bot',
      category: 'conversation',
      target: 4,
      rewardGems: 25,
      rewardXp: 10,
    },
    {
      title: 'Immersion avec le Mentor',
      description: 'Pose au moins 6 questions linguistiques à Sophia ou Marcus',
      icon: 'Bot',
      category: 'conversation',
      target: 6,
      rewardGems: 30,
      rewardXp: 16,
    },
    {
      title: 'Dialogue Fluide',
      description: 'Tiens une conversation active d’au moins 5 échanges en langue cible',
      icon: 'Bot',
      category: 'conversation',
      target: 5,
      rewardGems: 25,
      rewardXp: 12,
    },
  ],
  perfection: [
    {
      title: 'Maîtrise Sans Faute',
      description: 'Termine 2 leçons avec un score parfait de 100%',
      icon: 'Sparkles',
      category: 'perfection',
      target: 2,
      rewardGems: 30,
      rewardXp: 16,
    },
    {
      title: 'Rigueur Exemplaire',
      description: 'Valide 3 leçons avec au moins 80% de précision',
      icon: 'CheckCircle2',
      category: 'perfection',
      target: 3,
      rewardGems: 35,
      rewardXp: 20,
    },
  ],
  word_order: [
    {
      title: 'Architecte des Phrases',
      description: 'Remets en ordre 4 structures de phrases dans les leçons',
      icon: 'Layers',
      category: 'word_order',
      target: 4,
      rewardGems: 20,
      rewardXp: 10,
    },
    {
      title: 'Syntaxe et Fluidité',
      description: 'Complète 2 leçons axées sur la grammaire et la construction',
      icon: 'BookOpen',
      category: 'word_order',
      target: 2,
      rewardGems: 25,
      rewardXp: 12,
    },
  ],
  timed: [
    {
      title: 'Chrono Express',
      description: 'Participe à 2 défis chronométrés de 45 secondes',
      icon: 'Zap',
      category: 'timed',
      target: 2,
      rewardGems: 25,
      rewardXp: 12,
    },
    {
      title: 'Réflexes Éclair',
      description: 'Marque au moins 10 points dans le mode contre-la-montre',
      icon: 'Zap',
      category: 'timed',
      target: 10,
      rewardGems: 30,
      rewardXp: 15,
    },
  ],
  lesson: [
    {
      title: 'Étape du Jour',
      description: 'Termine au moins 2 leçons complètes sur ton parcours',
      icon: 'Flame',
      category: 'lesson',
      target: 2,
      rewardGems: 15,
      rewardXp: 10,
    },
    {
      title: 'Double Ascension',
      description: 'Complète 3 leçons sur ton parcours aujourd’hui',
      icon: 'Flame',
      category: 'lesson',
      target: 3,
      rewardGems: 25,
      rewardXp: 14,
    },
    {
      title: 'Trio d’Apprentissage',
      description: 'Termine 4 leçons complètes pour consolider ton niveau',
      icon: 'Flame',
      category: 'lesson',
      target: 4,
      rewardGems: 35,
      rewardXp: 18,
    },
  ],
  xp: [
    {
      title: 'Moisson de XP',
      description: 'Gagne 35 XP au total aujourd’hui',
      icon: 'Zap',
      category: 'xp',
      target: 35,
      rewardGems: 25,
      rewardXp: 12,
    },
    {
      title: 'Grand Marathon d’XP',
      description: 'Atteins 70 XP d’apprentissage au cours de la journée',
      icon: 'Zap',
      category: 'xp',
      target: 70,
      rewardGems: 35,
      rewardXp: 20,
    },
    {
      title: 'Boost d’Expérience',
      description: 'Récolte 50 XP aujourd’hui',
      icon: 'Zap',
      category: 'xp',
      target: 50,
      rewardGems: 20,
      rewardXp: 15,
    },
  ],
};

/**
 * Hash a string (like date + seed) to pseudo-random numbers
 */
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Generates 3 daily quests for a given date, prioritizing the user's preferred lesson types.
 */
export function generateDailyQuests(
  preferences: UserLearningPreferences,
  dateString: string = getTodayDateString(),
  randomSeedOffset = 0
): DailyQuest[] {
  const seed = hashString(`${dateString}_${randomSeedOffset}`);

  // Quest 1: Highly personalized to primary preferred lesson type
  const primaryCategory = preferences.primaryPreference;
  const primaryPool = QUEST_TEMPLATES[primaryCategory] || QUEST_TEMPLATES.lesson;
  const primaryIndex = seed % primaryPool.length;
  const quest1Template = primaryPool[primaryIndex];

  const quest1: DailyQuest = {
    id: `dq-${dateString}-1`,
    title: quest1Template.title,
    description: quest1Template.description,
    icon: quest1Template.icon,
    category: quest1Template.category,
    progress: 0,
    target: quest1Template.target,
    rewardGems: quest1Template.rewardGems,
    rewardXp: quest1Template.rewardXp,
    completed: false,
    claimed: false,
    dateKey: dateString,
    isPersonalized: true,
    preferredTypeLabel: `Recommandé : ${preferences.label}`,
  };

  // Quest 2: Exploration or secondary preference
  const secondaryCategory = preferences.secondaryPreference !== primaryCategory
    ? preferences.secondaryPreference
    : primaryCategory === 'conversation'
    ? 'vocabulary'
    : 'conversation';

  const secondaryPool = QUEST_TEMPLATES[secondaryCategory] || QUEST_TEMPLATES.vocabulary;
  const secondaryIndex = (seed >> 2) % secondaryPool.length;
  const quest2Template = secondaryPool[secondaryIndex];

  const quest2: DailyQuest = {
    id: `dq-${dateString}-2`,
    title: quest2Template.title,
    description: quest2Template.description,
    icon: quest2Template.icon,
    category: quest2Template.category,
    progress: 0,
    target: quest2Template.target,
    rewardGems: quest2Template.rewardGems,
    rewardXp: quest2Template.rewardXp,
    completed: false,
    claimed: false,
    dateKey: dateString,
    isPersonalized: false,
  };

  // Quest 3: Progress driver (XP or general lessons)
  const thirdCategory: QuestCategory = (seed % 2 === 0) ? 'xp' : 'lesson';
  const thirdPool = QUEST_TEMPLATES[thirdCategory];
  const thirdIndex = (seed >> 4) % thirdPool.length;
  const quest3Template = thirdPool[thirdIndex];

  const quest3: DailyQuest = {
    id: `dq-${dateString}-3`,
    title: quest3Template.title,
    description: quest3Template.description,
    icon: quest3Template.icon,
    category: quest3Template.category,
    progress: 0,
    target: quest3Template.target,
    rewardGems: quest3Template.rewardGems,
    rewardXp: quest3Template.rewardXp,
    completed: false,
    claimed: false,
    dateKey: dateString,
    isPersonalized: false,
  };

  return [quest1, quest2, quest3];
}

/**
 * Checks whether the current daily quests are still valid for today's date.
 * If not, automatically rolls over to a new fresh set of randomized, personalized daily quests.
 */
export function syncDailyQuests(
  currentQuests: DailyQuest[],
  preferences: UserLearningPreferences,
  todayDate: string = getTodayDateString()
): { quests: DailyQuest[]; hasReset: boolean } {
  // If no quests exist or if the first quest's dateKey differs from today
  const isOutdated =
    !currentQuests ||
    currentQuests.length === 0 ||
    currentQuests.some((q) => q.dateKey && q.dateKey !== todayDate);

  if (isOutdated) {
    const newQuests = generateDailyQuests(preferences, todayDate);
    return { quests: newQuests, hasReset: true };
  }

  // Ensure missing fields like dateKey are populated
  const sanitized = currentQuests.map((q) => ({
    ...q,
    dateKey: q.dateKey || todayDate,
  }));

  return { quests: sanitized, hasReset: false };
}

/**
 * Updates daily quests matching a given category by an increment value.
 */
export function updateDailyQuestsProgress(
  currentQuests: DailyQuest[],
  category: QuestCategory,
  increment = 1
): DailyQuest[] {
  return currentQuests.map((q) => {
    // Check either explicit category or legacy ID matching
    const matchesCategory =
      q.category === category ||
      (category === 'lesson' && q.id === 'q1') ||
      (category === 'conversation' && q.id === 'q2') ||
      (category === 'xp' && q.id === 'q3');

    if (!matchesCategory) return q;

    const nextVal = q.progress + increment;
    return {
      ...q,
      progress: nextVal,
      completed: nextVal >= q.target,
    };
  });
}
