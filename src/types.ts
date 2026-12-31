export type SupportedLanguageId =
  | 'es'
  | 'en'
  | 'ja'
  | 'it'
  | 'de'
  | 'fr'
  | 'pt'
  | 'zh'
  | 'ar'
  | 'ru'
  | 'ko'
  | 'nl';

export interface Language {
  id: SupportedLanguageId;
  name: string;
  flag: string;
  code: string;
  nativeName: string;
  learnersCount: string;
}

export interface UserStats {
  email?: string;
  xp: number;
  streak: number;
  streakActiveToday: boolean;
  streakFreezes: number;
  gems: number;
  hearts: number;
  maxHearts: number;
  level: number;
  league: 'Bronze' | 'Argent' | 'Or' | 'Saphir' | 'Diamant';
  selectedLanguage: SupportedLanguageId;
  weeklyXp: number;
  username: string;
  avatar: string;
  avatarFrame?: string;
  doubleXpUntil?: number; // timestamp
  dailyXpGoal: number;
  dailyXpProgress: number;
  speedPreference: 'normal' | 'turtle';
  monthlyChallengeXp: number;
  monthlyChallengeTarget: number;
  monthlyBadgeClaimed: boolean;
  unlockedUnitIds?: string[];
  lastSyncTimestamp?: number;
  syncStatus?: 'synced' | 'syncing' | 'saved_locally';
  completedLessonsByLang?: Record<string, string[]>;
  perfectLessonsCount?: number;
  aiChatsCount?: number;
  lastQuestsDate?: string;
  preferredLessonType?: string;
  recapCompletedLevels?: number[];
}

export type AppTabId = 'learn' | 'ai_chat' | 'leaderboard' | 'quests' | 'shop_profile';
export type QuestsSubTab = 'daily' | 'weekly' | 'achievements';
export type LeaderboardSubTab = 'league' | 'friends';
export type AITutorLevel = 'débutant' | 'intermédiaire' | 'avancé';

export interface UserPreferences {
  activeTab: AppTabId;
  curriculumCategoryFilter: UnitCategory | 'all';
  selectedUnitIdByLang: Record<string, string>;
  questsActiveTab: QuestsSubTab;
  leaderboardActiveTab: LeaderboardSubTab;
  aiTutorScenarioId: string;
  aiTutorLevel: AITutorLevel;
  soundEffectsEnabled: boolean;
  autoSpeakEnabled: boolean;
  sidebarCollapsed: boolean;
  compactMode: boolean;
  voicePreferencesByLang?: Record<string, string>;
}

export type ExerciseType =
  | 'multiple_choice'
  | 'word_order'
  | 'fill_blank'
  | 'translate'
  | 'listen_pick'
  | 'match_pairs'
  | 'dictation_words'
  | 'dictation_typed'
  | 'dictation_vocal';

export interface Exercise {
  id: string;
  type: ExerciseType;
  question: string;
  translation?: string; // French translation of the phrase or words asked
  questionLang?: string;
  promptAudioText?: string;
  phoneticIpa?: string;
  linguisticNote?: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation?: string;
  contextHint?: string;
  readingTitle?: string;
  readingPassage?: string;
  pairs?: { left: string; right: string }[];
  acceptableVariations?: string[];
}

export interface UnitGuidebook {
  title: string;
  summary: string;
  keyPhrases: { phrase: string; translation: string; audioText?: string }[];
  grammarNotes: string[];
}

export interface Lesson {
  id: string;
  unitId: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  gemReward: number;
  exercises: Exercise[];
  isChest?: boolean;
}

export type UnitCategory = 'debutant' | 'elementaire' | 'intermediaire' | 'avance' | 'expert' | 'maitre';

export interface Unit {
  id: string;
  unitNumber: number;
  unitCode?: string;
  isRecapUnit?: boolean;
  title: string;
  description: string;
  badge: string;
  color: string;
  category?: UnitCategory;
  categoryLabel?: string;
  difficultyLevel?: string;
  sectionNumber?: number;
  requiredXp?: number; // XP threshold to auto-unlock
  unlockCostGems?: number; // Gems required to unlock immediately
  lessons: Lesson[];
  guidebook?: UnitGuidebook;
}

export type QuestCategory =
  | 'lesson'
  | 'vocabulary'
  | 'dictation'
  | 'conversation'
  | 'perfection'
  | 'timed'
  | 'xp'
  | 'word_order';

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  icon: string;
  category?: QuestCategory;
  progress: number;
  target: number;
  rewardGems: number;
  rewardXp: number;
  completed: boolean;
  claimed: boolean;
  dateKey?: string;
  isPersonalized?: boolean;
  preferredTypeLabel?: string;
}

export interface WeeklyChallenge {
  id: string;
  title: string;
  description: string;
  icon: 'Zap' | 'Flame' | 'BookOpen' | 'Sparkles' | 'Bot' | 'Trophy';
  category: 'xp' | 'streak' | 'lessons' | 'perfection' | 'ai';
  progress: number;
  target: number;
  unit: string;
  rewardGems: number;
  badge: string;
  completed: boolean;
  claimed: boolean;
  isPersonalized?: boolean;
  difficultyTier?: 'support' | 'standard' | 'elite';
  performanceNote?: string;
}

export interface WeeklyChallengesState {
  weekId: string;
  weekStartDate: string;
  expiresAt: number;
  challenges: WeeklyChallenge[];
  allBonusClaimed: boolean;
  allBonusGems: number;
  daysActiveThisWeek?: string[]; // ISO date strings (YYYY-MM-DD) user practiced this week
  threeDaySuccessRate?: number; // 0-100 percentage
  personalizedProfileTier?: 'support' | 'standard' | 'elite';
  profileLabel?: string;
  lessonsAnalyzedCount?: number;
}

export interface LessonHistoryEntry {
  id: string;
  lessonId: string;
  lessonTitle: string;
  unitId: string;
  unitTitle?: string;
  languageId: SupportedLanguageId;
  languageName?: string;
  languageFlag?: string;
  completedAt: number; // timestamp in milliseconds
  score: number; // 0-100 percentage
  mistakesCount: number;
  totalExercises: number;
  xpEarned: number;
  gemsEarned: number;
  isPerfect: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  progress: number;
  max: number;
  unlocked: boolean;
  tier: 1 | 2 | 3;
  rewardGems?: number;
  rewardXp?: number;
  unlockedAt?: number;
  category?: 'streak' | 'polyglot' | 'league' | 'perfection' | 'unlocker' | 'vocab' | 'xp';
}

export interface FriendLeaderboardUser {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  streak: number;
  isFriend: boolean;
  isCurrentUser: boolean;
  statusText?: string;
  recentActivity?: string;
  cheersReceived?: number;
}

export interface ConversationMessage {
  id: string;
  sender: 'user' | 'kigo';
  text: string;
  translation?: string;
  correction?: string | null;
  suggestions?: string[];
  timestamp: string;
  audioAvailable?: boolean;
}

export interface ConversationScenario {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  initialKigoMessage: Partial<Record<SupportedLanguageId, { text: string; translation: string; suggestions: string[] }>>;
}

export interface VocabularyCard {
  id: string;
  targetWord: string;
  phoneticIpa?: string;
  translation: string;
  exampleSentence?: string;
  exampleTranslation?: string;
  languageId: SupportedLanguageId;
  masteryLevel: 'nouveau' | 'consolidation' | 'maitrise';
  timesReviewed: number;
  lastReviewed?: number;
}

export interface ShopItem {
  id: string;
  title: string;
  description: string;
  cost: number;
  currency: 'gems';
  icon: string;
  category: 'boost' | 'hearts' | 'streak' | 'customization';
}
