import {
  UserStats,
  VocabularyCard,
  DailyQuest,
  Achievement,
  FriendLeaderboardUser,
  SupportedLanguageId,
  WeeklyChallengesState,
  LessonHistoryEntry,
} from '../types';
import {
  INITIAL_DAILY_QUESTS,
  INITIAL_ACHIEVEMENTS,
  INITIAL_LEADERBOARD,
  INITIAL_VOCABULARY_CARDS,
} from '../data/learningData';
import { calculateLevelInfo } from './levels';
import { createInitialWeeklyState, syncWeeklyState } from './weeklyChallenges';
import { synthesizeInitialHistory } from './lessonHistory';
import { API_BASE_URL } from './api';
import { getAuthToken, clearAuthSession } from './googleAuth';

export const STORAGE_KEY = 'kigo_app_state_v3';
export const ACCOUNTS_INDEX_KEY = 'kigo_accounts_list_v1';
export const DEFAULT_USER_EMAIL = 'Beauparlant224@gmail.com';
export const DEFAULT_USERNAME = 'Beauparlant';

export interface SavedAccountSummary {
  email: string;
  username: string;
  avatar: string;
  xp: number;
  level: number;
  streak: number;
  gems: number;
  selectedLanguage: SupportedLanguageId;
  totalCompletedLessons: number;
  lastSaved: number;
}

export interface FullUserSession {
  stats: UserStats;
  completedLessonIds: string[];
  vocabularyCards: VocabularyCard[];
  quests: DailyQuest[];
  achievements: Achievement[];
  leaderboard: FriendLeaderboardUser[];
  hasClaimedMysteryChest: boolean;
  weeklyChallenges: WeeklyChallengesState;
  lessonHistory: LessonHistoryEntry[];
}

const DEFAULT_AVATAR =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="%2310b981"/><text x="50%" y="54%" font-family="system-ui, sans-serif" font-weight="bold" font-size="24" fill="%23ffffff" dominant-baseline="middle" text-anchor="middle">MOI</text></svg>';

export const createDefaultStats = (email = DEFAULT_USER_EMAIL, username = DEFAULT_USERNAME): UserStats => ({
  email,
  xp: 0,
  streak: 0,
  streakActiveToday: false,
  streakFreezes: 0,
  gems: 50,
  hearts: 5,
  maxHearts: 5,
  level: 0,
  league: 'Bronze',
  selectedLanguage: 'es',
  weeklyXp: 0,
  username,
  avatar: DEFAULT_AVATAR,
  unlockedUnitIds: [
    'es-u1', 'en-u1', 'fr-u1', 'ja-u1', 'it-u1', 'de-u1',
    'pt-u1', 'zh-u1', 'ar-u1', 'ru-u1', 'ko-u1', 'nl-u1',
  ],
  syncStatus: 'synced',
  lastSyncTimestamp: Date.now(),
  completedLessonsByLang: {},
  dailyXpGoal: 50,
  dailyXpProgress: 0,
  speedPreference: 'normal',
  monthlyChallengeXp: 0,
  monthlyChallengeTarget: 1000,
  monthlyBadgeClaimed: false,
  perfectLessonsCount: 0,
  aiChatsCount: 0,
});

let dbSyncDebounceTimer: any = null;

/**
 * Synchronizes user progress with the server database (POST /api/progress/sync).
 * Nécessite une connexion Google : sans session, la progression reste locale.
 */
export async function syncProgressWithDatabase(session: FullUserSession): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  const token = getAuthToken();
  if (!token) return false;

  try {
    const res = await fetch(`${API_BASE_URL}/api/progress/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(session),
    });

    if (res.status === 401) {
      clearAuthSession();
      return false;
    }
    if (res.ok) {
      const data = await res.json();
      return Boolean(data.success);
    }
  } catch (err) {
    console.warn('Database background sync not available (running local mode):', err);
  }
  return false;
}

/**
 * Immediately synchronizes user progress with the server database without debouncing.
 */
export async function syncNowWithDatabase(session: FullUserSession): Promise<boolean> {
  return syncProgressWithDatabase(session);
}

/**
 * Retrieves the latest progress of the signed-in Google account (GET /api/progress/me).
 * Le paramètre email est conservé pour compatibilité ; le compte est déterminé par la session.
 */
export async function fetchProgressFromDatabase(_email?: string): Promise<FullUserSession | null> {
  if (typeof window === 'undefined') return null;

  const token = getAuthToken();
  if (!token) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/api/progress/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 401) {
      clearAuthSession();
      return null;
    }
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data as FullUserSession;
      }
    }
  } catch (err) {
    console.warn('Error fetching progress from database:', err);
  }
  return null;
}

/**
 * Saves all user progress to localStorage immediately, archives by account email/username,
 * and synchronizes with the server database to prevent any progress loss.
 */
export function saveUserProgress(session: FullUserSession): void {
  if (typeof window === 'undefined') return;

  try {
    const email = session.stats.email || DEFAULT_USER_EMAIL;
    const accountKey = `kigo_account_${email.trim().toLowerCase()}`;

    // 1. Save active working state
    localStorage.setItem(`${STORAGE_KEY}_stats`, JSON.stringify(session.stats));
    localStorage.setItem(`${STORAGE_KEY}_completed_lessons`, JSON.stringify(session.completedLessonIds));
    localStorage.setItem(`${STORAGE_KEY}_vocab`, JSON.stringify(session.vocabularyCards));
    localStorage.setItem(`${STORAGE_KEY}_quests`, JSON.stringify(session.quests));
    localStorage.setItem(`${STORAGE_KEY}_weekly_challenges`, JSON.stringify(session.weeklyChallenges));
    localStorage.setItem(`${STORAGE_KEY}_achievements`, JSON.stringify(session.achievements));
    localStorage.setItem(`${STORAGE_KEY}_lesson_history`, JSON.stringify(session.lessonHistory || []));
    localStorage.setItem(`${STORAGE_KEY}_leaderboard`, JSON.stringify(session.leaderboard));
    localStorage.setItem(`${STORAGE_KEY}_chest`, JSON.stringify(session.hasClaimedMysteryChest));
    localStorage.setItem(`${STORAGE_KEY}_active_email`, email);

    // 2. Save full account archive
    const accountPayload = {
      ...session,
      savedAt: Date.now(),
    };
    localStorage.setItem(accountKey, JSON.stringify(accountPayload));

    // 3. Update saved accounts index
    updateAccountsIndex(session.stats, session.completedLessonIds);

    // 4. Synchronize with server database (debounced to avoid spamming network)
    if (dbSyncDebounceTimer) clearTimeout(dbSyncDebounceTimer);
    dbSyncDebounceTimer = setTimeout(() => {
      syncProgressWithDatabase(session);
    }, 1000);
  } catch (err) {
    console.error('Error saving user progress:', err);
  }
}

/**
 * Updates the list of known saved accounts on this device.
 */
function updateAccountsIndex(stats: UserStats, completedLessons: string[]): void {
  try {
    const email = (stats.email || DEFAULT_USER_EMAIL).trim().toLowerCase();
    const rawIndex = localStorage.getItem(ACCOUNTS_INDEX_KEY);
    let accounts: SavedAccountSummary[] = rawIndex ? JSON.parse(rawIndex) : [];

    const totalLessons = Object.values(stats.completedLessonsByLang || {}).reduce(
      (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
      0
    ) || completedLessons.length;

    const summary: SavedAccountSummary = {
      email: stats.email || DEFAULT_USER_EMAIL,
      username: stats.username || DEFAULT_USERNAME,
      avatar: stats.avatar || DEFAULT_AVATAR,
      xp: stats.xp || 0,
      level: calculateLevelInfo(stats.xp || 0).level,
      streak: stats.streak || 0,
      gems: stats.gems || 0,
      selectedLanguage: stats.selectedLanguage || 'es',
      totalCompletedLessons: totalLessons,
      lastSaved: Date.now(),
    };

    const existingIdx = accounts.findIndex((a) => a.email.toLowerCase() === email);
    if (existingIdx >= 0) {
      accounts[existingIdx] = summary;
    } else {
      accounts.unshift(summary);
    }

    localStorage.setItem(ACCOUNTS_INDEX_KEY, JSON.stringify(accounts));
  } catch {}
}

/**
 * Retrieves the list of all saved accounts on this device.
 */
export function getSavedAccounts(): SavedAccountSummary[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ACCOUNTS_INDEX_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

/**
 * Loads a user session from storage, either for the active user or for a specific email.
 */
export function loadUserProgress(targetEmail?: string): FullUserSession {
  const fallbackEmail = targetEmail || DEFAULT_USER_EMAIL;

  if (typeof window === 'undefined') {
    return {
      stats: createDefaultStats(fallbackEmail),
      completedLessonIds: [],
      vocabularyCards: INITIAL_VOCABULARY_CARDS,
      quests: INITIAL_DAILY_QUESTS,
      achievements: INITIAL_ACHIEVEMENTS,
      leaderboard: INITIAL_LEADERBOARD,
      hasClaimedMysteryChest: false,
      weeklyChallenges: createInitialWeeklyState(),
      lessonHistory: [],
    };
  }

  try {
    // Check if targetEmail requested or active email stored
    const activeEmail = targetEmail || localStorage.getItem(`${STORAGE_KEY}_active_email`) || DEFAULT_USER_EMAIL;
    const accountKey = `kigo_account_${activeEmail.trim().toLowerCase()}`;
    const accountData = localStorage.getItem(accountKey);

    if (accountData) {
      const parsed = JSON.parse(accountData);
      if (parsed.stats) {
        // Sanitize and ensure full fields
        const st: UserStats = {
          ...createDefaultStats(parsed.stats.email || activeEmail, parsed.stats.username),
          ...parsed.stats,
          level: calculateLevelInfo(parsed.stats.xp || 0).level,
        };

        const currentLang = st.selectedLanguage || 'es';
        const langCompleted = st.completedLessonsByLang?.[currentLang] || parsed.completedLessonIds || [];
        const loadedHistory = Array.isArray(parsed.lessonHistory) && parsed.lessonHistory.length > 0
          ? parsed.lessonHistory
          : synthesizeInitialHistory(langCompleted, currentLang);

        return {
          stats: st,
          completedLessonIds: langCompleted,
          vocabularyCards: parsed.vocabularyCards || INITIAL_VOCABULARY_CARDS,
          quests: parsed.quests || INITIAL_DAILY_QUESTS,
          achievements: parsed.achievements || INITIAL_ACHIEVEMENTS,
          leaderboard: parsed.leaderboard || INITIAL_LEADERBOARD,
          hasClaimedMysteryChest: Boolean(parsed.hasClaimedMysteryChest),
          weeklyChallenges: syncWeeklyState(parsed.weeklyChallenges),
          lessonHistory: loadedHistory,
        };
      }
    }

    // Otherwise try legacy/active keys
    const savedStats = localStorage.getItem(`${STORAGE_KEY}_stats`);
    if (savedStats) {
      const st: UserStats = JSON.parse(savedStats);
      st.level = calculateLevelInfo(st.xp || 0).level;
      if (!st.email) st.email = activeEmail;
      if (!st.completedLessonsByLang) st.completedLessonsByLang = {};

      const currentLang = st.selectedLanguage || 'es';
      const savedCompleted = localStorage.getItem(`${STORAGE_KEY}_completed_lessons`);
      const completedList: string[] = st.completedLessonsByLang[currentLang] || (savedCompleted ? JSON.parse(savedCompleted) : []);

      let vocab = INITIAL_VOCABULARY_CARDS;
      let quests = INITIAL_DAILY_QUESTS;
      let achs = INITIAL_ACHIEVEMENTS;
      let board = INITIAL_LEADERBOARD;
      let chest = false;
      let weekly = createInitialWeeklyState();
      let history: LessonHistoryEntry[] = [];

      try {
        const v = localStorage.getItem(`${STORAGE_KEY}_vocab`);
        if (v) vocab = JSON.parse(v);
        const q = localStorage.getItem(`${STORAGE_KEY}_quests`);
        if (q) quests = JSON.parse(q);
        const a = localStorage.getItem(`${STORAGE_KEY}_achievements`);
        if (a) achs = JSON.parse(a);
        const l = localStorage.getItem(`${STORAGE_KEY}_leaderboard`);
        if (l) board = JSON.parse(l);
        const c = localStorage.getItem(`${STORAGE_KEY}_chest`);
        if (c) chest = JSON.parse(c);
        const w = localStorage.getItem(`${STORAGE_KEY}_weekly_challenges`);
        if (w) weekly = syncWeeklyState(JSON.parse(w));
        const h = localStorage.getItem(`${STORAGE_KEY}_lesson_history`);
        if (h) history = JSON.parse(h);
      } catch {}

      if (history.length === 0 && completedList.length > 0) {
        history = synthesizeInitialHistory(completedList, currentLang);
      }

      return {
        stats: st,
        completedLessonIds: completedList,
        vocabularyCards: vocab,
        quests,
        achievements: achs,
        leaderboard: board,
        hasClaimedMysteryChest: chest,
        weeklyChallenges: weekly,
        lessonHistory: history,
      };
    }
  } catch (err) {
    console.warn('Failed to load user progress, using fresh default:', err);
  }

  // Brand new fresh session
  const defaultSt = createDefaultStats(fallbackEmail);
  return {
    stats: defaultSt,
    completedLessonIds: [],
    vocabularyCards: INITIAL_VOCABULARY_CARDS,
    quests: INITIAL_DAILY_QUESTS,
    achievements: INITIAL_ACHIEVEMENTS,
    leaderboard: INITIAL_LEADERBOARD,
    hasClaimedMysteryChest: false,
    weeklyChallenges: createInitialWeeklyState(),
    lessonHistory: [],
  };
}
