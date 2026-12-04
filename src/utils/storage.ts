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
import { getInAppVoiceSettings, setInAppVoiceSettings, InAppVoiceSettings } from './audio';

export const STORAGE_KEY = 'kigo_app_state_v3';
export const ACCOUNT_PREFIX_V4 = 'kigo_account_v4_';
export const ACTIVE_EMAIL_KEY = 'kigo_active_email_v4';
export const ACCOUNTS_INDEX_KEY = 'kigo_accounts_list_v2';
export const DEVICE_ID_KEY = 'kigo_device_id_v1';
export const DEVICE_TOKEN_KEY = 'kigo_device_token_v1';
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
  voiceSettings?: InAppVoiceSettings;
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

function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server-device';
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `kigo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return `kigo-fallback-${Date.now()}`;
  }
}

async function ensureSyncToken(email: string): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  // 1. Prefer Google OAuth signed session token if present
  const googleToken = getAuthToken();
  if (googleToken) return googleToken;

  const cleanEmail = (email || DEFAULT_USER_EMAIL).trim().toLowerCase();

  // 2. Reuse cached device session token for this email
  try {
    const raw = localStorage.getItem(DEVICE_TOKEN_KEY);
    if (raw) {
      const cached = JSON.parse(raw) as { email: string; token: string; savedAt: number };
      if (cached?.email === cleanEmail && cached?.token && Date.now() - cached.savedAt < 20 * 24 * 3600 * 1000) {
        return cached.token;
      }
    }
  } catch {}

  // 3. Request signed device session token from backend SQLite server
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/device`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        deviceId: getOrCreateDeviceId(),
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.success && data?.token) {
      try {
        localStorage.setItem(
          DEVICE_TOKEN_KEY,
          JSON.stringify({ email: cleanEmail, token: data.token, savedAt: Date.now() })
        );
      } catch {}
      return data.token as string;
    }
  } catch {
    // Offline mode: localStorage keeps full data safely
  }
  return null;
}

let dbSyncDebounceTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Synchronizes user progress with the server SQLite database (POST /api/progress/sync).
 */
export async function syncProgressWithDatabase(
  session: FullUserSession,
  keepalive = false
): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  const email = session.stats?.email || DEFAULT_USER_EMAIL;
  const token = await ensureSyncToken(email);
  if (!token) return false;

  const payloadToSync: FullUserSession = {
    ...session,
    lessonHistory: (session.lessonHistory || []).slice(0, 250),
    voiceSettings: session.voiceSettings || getInAppVoiceSettings(),
  };

  try {
    const res = await fetch(`${API_BASE_URL}/api/progress/sync`, {
      method: 'POST',
      keepalive,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payloadToSync),
    });

    if (res.status === 401) {
      clearAuthSession();
      try {
        localStorage.removeItem(DEVICE_TOKEN_KEY);
      } catch {}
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

export async function syncNowWithDatabase(
  session: FullUserSession,
  keepalive = false
): Promise<boolean> {
  return syncProgressWithDatabase(session, keepalive);
}

/**
 * Retrieves the latest progress of the account from the SQLite database (GET /api/progress/me).
 */
export async function fetchProgressFromDatabase(email?: string): Promise<FullUserSession | null> {
  if (typeof window === 'undefined') return null;

  const targetEmail = email || DEFAULT_USER_EMAIL;
  const token = await ensureSyncToken(targetEmail);
  if (!token) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/api/progress/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 401) {
      clearAuthSession();
      try {
        localStorage.removeItem(DEVICE_TOKEN_KEY);
      } catch {}
      return null;
    }
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const data = json.data as FullUserSession;
        if (data.voiceSettings) {
          setInAppVoiceSettings(data.voiceSettings);
        }
        return data;
      }
    }
  } catch (err) {
    console.warn('Error fetching progress from database:', err);
  }
  return null;
}

/**
 * Saves all user progress into one compact versioned store per account,
 * updates the accounts index, and schedules SQLite sync.
 */
export function saveUserProgress(session: FullUserSession): void {
  if (typeof window === 'undefined') return;

  try {
    const email = (session.stats.email || DEFAULT_USER_EMAIL).trim();
    const normalizedEmail = email.toLowerCase();
    const accountKeyV4 = `${ACCOUNT_PREFIX_V4}${normalizedEmail}`;
    const trimmedHistory = (session.lessonHistory || []).slice(0, 250);

    const accountPayload = {
      ...session,
      lessonHistory: trimmedHistory,
      voiceSettings: session.voiceSettings || getInAppVoiceSettings(),
      savedAt: Date.now(),
    };

    localStorage.setItem(ACTIVE_EMAIL_KEY, email);
    localStorage.setItem(accountKeyV4, JSON.stringify(accountPayload));

    updateAccountsIndex(session.stats, session.completedLessonIds);

    if (dbSyncDebounceTimer) clearTimeout(dbSyncDebounceTimer);
    dbSyncDebounceTimer = setTimeout(() => {
      void syncProgressWithDatabase(accountPayload);
    }, 800);
  } catch (err) {
    console.error('Error saving user progress:', err);
  }
}

function updateAccountsIndex(stats: UserStats, completedLessons: string[]): void {
  try {
    const email = (stats.email || DEFAULT_USER_EMAIL).trim().toLowerCase();
    const rawIndex = localStorage.getItem(ACCOUNTS_INDEX_KEY);
    const accounts: SavedAccountSummary[] = rawIndex ? JSON.parse(rawIndex) : [];

    const totalLessons =
      Object.values(stats.completedLessonsByLang || {}).reduce(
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

export function getSavedAccounts(): SavedAccountSummary[] {
  if (typeof window === 'undefined') return [];
  try {
    const rawV2 = localStorage.getItem(ACCOUNTS_INDEX_KEY);
    if (rawV2) return JSON.parse(rawV2);
    const rawLegacy = localStorage.getItem('kigo_accounts_list_v1');
    if (rawLegacy) {
      localStorage.setItem(ACCOUNTS_INDEX_KEY, rawLegacy);
      return JSON.parse(rawLegacy);
    }
  } catch {}
  return [];
}

function sanitizeLoadedAccount(parsed: any, activeEmail: string): FullUserSession {
  const st: UserStats = {
    ...createDefaultStats(parsed.stats.email || activeEmail, parsed.stats.username),
    ...parsed.stats,
    level: calculateLevelInfo(parsed.stats.xp || 0).level,
  };

  const currentLang = st.selectedLanguage || 'es';
  const langCompleted = st.completedLessonsByLang?.[currentLang] || parsed.completedLessonIds || [];
  const loadedHistory =
    Array.isArray(parsed.lessonHistory) && parsed.lessonHistory.length > 0
      ? parsed.lessonHistory
      : synthesizeInitialHistory(langCompleted, currentLang);

  if (parsed.voiceSettings) {
    setInAppVoiceSettings(parsed.voiceSettings);
  }

  return {
    stats: st,
    completedLessonIds: langCompleted,
    vocabularyCards:
      Array.isArray(parsed.vocabularyCards) && parsed.vocabularyCards.length > 0
        ? parsed.vocabularyCards
        : INITIAL_VOCABULARY_CARDS,
    quests: Array.isArray(parsed.quests) && parsed.quests.length > 0 ? parsed.quests : INITIAL_DAILY_QUESTS,
    achievements:
      Array.isArray(parsed.achievements) && parsed.achievements.length > 0
        ? parsed.achievements
        : INITIAL_ACHIEVEMENTS,
    leaderboard:
      Array.isArray(parsed.leaderboard) && parsed.leaderboard.length > 0
        ? parsed.leaderboard
        : INITIAL_LEADERBOARD,
    hasClaimedMysteryChest: Boolean(parsed.hasClaimedMysteryChest),
    weeklyChallenges: syncWeeklyState(parsed.weeklyChallenges),
    lessonHistory: loadedHistory,
    voiceSettings: parsed.voiceSettings || getInAppVoiceSettings(),
  };
}

/**
 * Loads a user session from consolidated v4 storage, migrating legacy v3 keys seamlessly if present.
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
    const activeEmail =
      targetEmail ||
      localStorage.getItem(ACTIVE_EMAIL_KEY) ||
      localStorage.getItem(`${STORAGE_KEY}_active_email`) ||
      DEFAULT_USER_EMAIL;
    const normalizedEmail = activeEmail.trim().toLowerCase();

    // 1. Consolidated v4 storage
    const v4Data = localStorage.getItem(`${ACCOUNT_PREFIX_V4}${normalizedEmail}`);
    if (v4Data) {
      const parsed = JSON.parse(v4Data);
      if (parsed?.stats) {
        return sanitizeLoadedAccount(parsed, activeEmail);
      }
    }

    // 2. Migrate legacy account archive key
    const legacyAccountData = localStorage.getItem(`kigo_account_${normalizedEmail}`);
    if (legacyAccountData) {
      const parsed = JSON.parse(legacyAccountData);
      if (parsed?.stats) {
        const migrated = sanitizeLoadedAccount(parsed, activeEmail);
        saveUserProgress(migrated);
        return migrated;
      }
    }

    // 3. Migrate fragmented v3 keys
    const savedStats = localStorage.getItem(`${STORAGE_KEY}_stats`);
    if (savedStats) {
      const st: UserStats = JSON.parse(savedStats);
      st.level = calculateLevelInfo(st.xp || 0).level;
      if (!st.email) st.email = activeEmail;
      if (!st.completedLessonsByLang) st.completedLessonsByLang = {};

      const currentLang = st.selectedLanguage || 'es';
      const savedCompleted = localStorage.getItem(`${STORAGE_KEY}_completed_lessons`);
      const completedList: string[] =
        st.completedLessonsByLang[currentLang] || (savedCompleted ? JSON.parse(savedCompleted) : []);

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

      const migrated: FullUserSession = {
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
      saveUserProgress(migrated);
      return migrated;
    }
  } catch (err) {
    console.warn('Failed to load user progress, using fresh default:', err);
  }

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
