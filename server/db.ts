import { DatabaseSync } from "node:sqlite";
import path from "path";
import fs from "fs";

const DB_DIR = path.join(process.cwd(), "data");
const SQLITE_FILE = path.join(DB_DIR, "kigo.db");
const LEGACY_JSON_FILE = path.join(DB_DIR, "user_progress_db.json");

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new DatabaseSync(SQLITE_FILE);

// Enable WAL mode & foreign key integrity for fast concurrent reads/writes
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    email TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    avatar TEXT NOT NULL,
    xp INTEGER NOT NULL DEFAULT 0,
    streak INTEGER NOT NULL DEFAULT 0,
    streak_active_today INTEGER NOT NULL DEFAULT 0,
    selected_language TEXT NOT NULL DEFAULT 'es',
    league TEXT NOT NULL DEFAULT 'Bronze',
    daily_xp_goal INTEGER NOT NULL DEFAULT 50,
    daily_xp_progress INTEGER NOT NULL DEFAULT 0,
    perfect_lessons_count INTEGER NOT NULL DEFAULT 0,
    ai_chats_count INTEGER NOT NULL DEFAULT 0,
    recap_completed_json TEXT NOT NULL DEFAULT '[]',
    completed_by_lang_json TEXT NOT NULL DEFAULT '{}',
    unlocked_units_json TEXT NOT NULL DEFAULT '[]',
    stats_json TEXT NOT NULL DEFAULT '{}',
    voice_settings_json TEXT,
    updated_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS vocabulary_cards (
    user_email TEXT NOT NULL,
    card_id TEXT NOT NULL,
    language_id TEXT NOT NULL DEFAULT 'es',
    target_word TEXT NOT NULL,
    translation TEXT NOT NULL,
    phonetic_ipa TEXT,
    example_sentence TEXT,
    example_translation TEXT,
    mastery_level TEXT NOT NULL DEFAULT 'nouveau',
    times_reviewed INTEGER NOT NULL DEFAULT 0,
    last_reviewed INTEGER,
    PRIMARY KEY (user_email, card_id),
    FOREIGN KEY (user_email) REFERENCES users(email) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_vocab_user_lang
    ON vocabulary_cards(user_email, language_id, mastery_level);

  CREATE TABLE IF NOT EXISTS lesson_history (
    id TEXT NOT NULL,
    user_email TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    unit_id TEXT,
    unit_title TEXT,
    lesson_title TEXT NOT NULL,
    language_id TEXT NOT NULL,
    score INTEGER NOT NULL DEFAULT 100,
    mistakes INTEGER NOT NULL DEFAULT 0,
    total_exercises INTEGER NOT NULL DEFAULT 1,
    accuracy INTEGER NOT NULL DEFAULT 100,
    xp_earned INTEGER NOT NULL DEFAULT 0,
    completed_at INTEGER NOT NULL,
    PRIMARY KEY (user_email, id),
    FOREIGN KEY (user_email) REFERENCES users(email) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_history_user_date
    ON lesson_history(user_email, completed_at DESC);

  CREATE TABLE IF NOT EXISTS user_quests (
    user_email TEXT PRIMARY KEY,
    quests_json TEXT NOT NULL DEFAULT '[]',
    weekly_challenges_json TEXT NOT NULL DEFAULT '{}',
    achievements_json TEXT NOT NULL DEFAULT '[]',
    leaderboard_json TEXT NOT NULL DEFAULT '[]',
    has_claimed_mystery_chest INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (user_email) REFERENCES users(email) ON DELETE CASCADE
  );
`);

const stmtUpsertUser = db.prepare(`
  INSERT INTO users (
    email, username, avatar, xp, streak, streak_active_today,
    selected_language, league, daily_xp_goal, daily_xp_progress,
    perfect_lessons_count, ai_chats_count, recap_completed_json,
    completed_by_lang_json, unlocked_units_json, stats_json,
    voice_settings_json, updated_at, created_at
  ) VALUES (
    ?, ?, ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?,
    ?, ?, ?,
    ?, ?, ?
  )
  ON CONFLICT(email) DO UPDATE SET
    username = excluded.username,
    avatar = excluded.avatar,
    xp = excluded.xp,
    streak = excluded.streak,
    streak_active_today = excluded.streak_active_today,
    selected_language = excluded.selected_language,
    league = excluded.league,
    daily_xp_goal = excluded.daily_xp_goal,
    daily_xp_progress = excluded.daily_xp_progress,
    perfect_lessons_count = excluded.perfect_lessons_count,
    ai_chats_count = excluded.ai_chats_count,
    recap_completed_json = excluded.recap_completed_json,
    completed_by_lang_json = excluded.completed_by_lang_json,
    unlocked_units_json = excluded.unlocked_units_json,
    stats_json = excluded.stats_json,
    voice_settings_json = COALESCE(excluded.voice_settings_json, users.voice_settings_json),
    updated_at = excluded.updated_at
`);

const stmtDeleteUserVocab = db.prepare(`DELETE FROM vocabulary_cards WHERE user_email = ?`);
const stmtInsertVocab = db.prepare(`
  INSERT OR REPLACE INTO vocabulary_cards (
    user_email, card_id, language_id, target_word, translation,
    phonetic_ipa, example_sentence, example_translation,
    mastery_level, times_reviewed, last_reviewed
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const stmtDeleteOldHistory = db.prepare(`DELETE FROM lesson_history WHERE user_email = ?`);
const stmtInsertHistory = db.prepare(`
  INSERT OR REPLACE INTO lesson_history (
    id, user_email, lesson_id, unit_id, unit_title, lesson_title,
    language_id, score, mistakes, total_exercises, accuracy,
    xp_earned, completed_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const stmtUpsertQuests = db.prepare(`
  INSERT INTO user_quests (
    user_email, quests_json, weekly_challenges_json,
    achievements_json, leaderboard_json, has_claimed_mystery_chest, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(user_email) DO UPDATE SET
    quests_json = excluded.quests_json,
    weekly_challenges_json = excluded.weekly_challenges_json,
    achievements_json = excluded.achievements_json,
    leaderboard_json = excluded.leaderboard_json,
    has_claimed_mystery_chest = excluded.has_claimed_mystery_chest,
    updated_at = excluded.updated_at
`);

const stmtGetUser = db.prepare(`SELECT * FROM users WHERE email = ?`);
const stmtGetVocab = db.prepare(`SELECT * FROM vocabulary_cards WHERE user_email = ?`);
const stmtGetHistory = db.prepare(
  `SELECT * FROM lesson_history WHERE user_email = ? ORDER BY completed_at DESC LIMIT 250`
);
const stmtGetQuests = db.prepare(`SELECT * FROM user_quests WHERE user_email = ?`);
const stmtCountUsers = db.prepare(`SELECT COUNT(*) AS count, MAX(updated_at) AS lastSync FROM users`);
const stmtGet72hAnalytics = db.prepare(`
  SELECT
    COUNT(*) AS lessonsCount,
    COALESCE(ROUND(AVG(accuracy)), 100) AS avgAccuracy,
    COALESCE(SUM(xp_earned), 0) AS xpEarned
  FROM lesson_history
  WHERE user_email = ? AND completed_at >= ?
`);
const stmtGetVocabStats = db.prepare(`
  SELECT mastery_level AS level, COUNT(*) AS count
  FROM vocabulary_cards
  WHERE user_email = ?
  GROUP BY mastery_level
`);

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function upsertUserSession(rawEmail: string, payload: any): { updatedAt: number } {
  const email = rawEmail.trim().toLowerCase();
  const now = Date.now();
  const stats = payload?.stats || {};
  const completedLessonsByLang = stats.completedLessonsByLang || {};

  // Ensure current language's completedLessonIds are synced in completedLessonsByLang
  if (stats.selectedLanguage && Array.isArray(payload?.completedLessonIds)) {
    completedLessonsByLang[stats.selectedLanguage] = payload.completedLessonIds;
  }

  db.exec("BEGIN IMMEDIATE");
  try {
    stmtUpsertUser.run(
      email,
      String(stats.username || email.split("@")[0] || "Apprenant"),
      String(stats.avatar || ""),
      Math.max(0, Number(stats.xp || 0)),
      Math.max(0, Number(stats.streak || 0)),
      stats.streakActiveToday ? 1 : 0,
      String(stats.selectedLanguage || "es"),
      String(stats.league || "Bronze"),
      Math.max(10, Number(stats.dailyXpGoal || 50)),
      Math.max(0, Number(stats.dailyXpProgress || 0)),
      Math.max(0, Number(stats.perfectLessonsCount || 0)),
      Math.max(0, Number(stats.aiChatsCount || 0)),
      JSON.stringify(Array.isArray(stats.recapCompletedLevels) ? stats.recapCompletedLevels : []),
      JSON.stringify(completedLessonsByLang),
      JSON.stringify(Array.isArray(stats.unlockedUnitIds) ? stats.unlockedUnitIds : []),
      JSON.stringify({ ...stats, email, lastSyncTimestamp: now, syncStatus: "synced" }),
      payload?.voiceSettings ? JSON.stringify(payload.voiceSettings) : null,
      now,
      now
    );

    if (Array.isArray(payload?.vocabularyCards)) {
      stmtDeleteUserVocab.run(email);
      for (const card of payload.vocabularyCards.slice(0, 600)) {
        if (!card?.id || !card?.targetWord) continue;
        stmtInsertVocab.run(
          email,
          String(card.id),
          String(card.languageId || stats.selectedLanguage || "es"),
          String(card.targetWord),
          String(card.translation || ""),
          card.phoneticIpa ? String(card.phoneticIpa) : null,
          card.exampleSentence ? String(card.exampleSentence) : null,
          card.exampleTranslation ? String(card.exampleTranslation) : null,
          String(card.masteryLevel || "nouveau"),
          Number(card.timesReviewed || 0),
          card.lastReviewed ? Number(card.lastReviewed) : null
        );
      }
    }

    if (Array.isArray(payload?.lessonHistory)) {
      stmtDeleteOldHistory.run(email);
      for (const entry of payload.lessonHistory.slice(0, 250)) {
        if (!entry?.id || !entry?.lessonId) continue;
        const total = Math.max(1, Number(entry.totalExercises || 1));
        const mistakes = Math.max(0, Number(entry.mistakes || 0));
        const accuracy =
          typeof entry.accuracy === "number"
            ? entry.accuracy
            : Math.max(0, Math.round(((total - mistakes) / total) * 100));
        stmtInsertHistory.run(
          String(entry.id),
          email,
          String(entry.lessonId),
          entry.unitId ? String(entry.unitId) : null,
          entry.unitTitle ? String(entry.unitTitle) : null,
          String(entry.lessonTitle || "Leçon Kigo"),
          String(entry.languageId || stats.selectedLanguage || "es"),
          Number(entry.score ?? accuracy),
          mistakes,
          total,
          accuracy,
          Number(entry.xpEarned || 0),
          Number(entry.completedAt || now)
        );
      }
    }

    stmtUpsertQuests.run(
      email,
      JSON.stringify(Array.isArray(payload?.quests) ? payload.quests : []),
      JSON.stringify(payload?.weeklyChallenges || {}),
      JSON.stringify(Array.isArray(payload?.achievements) ? payload.achievements : []),
      JSON.stringify(Array.isArray(payload?.leaderboard) ? payload.leaderboard : []),
      payload?.hasClaimedMysteryChest ? 1 : 0,
      now
    );

    db.exec("COMMIT");
    return { updatedAt: now };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getUserSession(rawEmail: string): any | null {
  const email = rawEmail.trim().toLowerCase();
  const userRow = stmtGetUser.get(email) as any;
  if (!userRow) return null;

  const vocabRows = stmtGetVocab.all(email) as any[];
  const historyRows = stmtGetHistory.all(email) as any[];
  const questRow = stmtGetQuests.get(email) as any;

  const baseStats = safeJsonParse<Record<string, any>>(userRow.stats_json, {});
  const completedLessonsByLang = safeJsonParse<Record<string, string[]>>(
    userRow.completed_by_lang_json,
    {}
  );
  const selectedLang = userRow.selected_language || baseStats.selectedLanguage || "es";

  const stats = {
    ...baseStats,
    email: userRow.email,
    username: userRow.username,
    avatar: userRow.avatar || baseStats.avatar || "",
    xp: userRow.xp,
    streak: userRow.streak,
    streakActiveToday: Boolean(userRow.streak_active_today),
    selectedLanguage: selectedLang,
    league: userRow.league,
    dailyXpGoal: userRow.daily_xp_goal,
    dailyXpProgress: userRow.daily_xp_progress,
    perfectLessonsCount: userRow.perfect_lessons_count,
    aiChatsCount: userRow.ai_chats_count,
    recapCompletedLevels: safeJsonParse<number[]>(userRow.recap_completed_json, []),
    completedLessonsByLang,
    unlockedUnitIds: safeJsonParse<string[]>(userRow.unlocked_units_json, []),
    syncStatus: "synced",
    lastSyncTimestamp: userRow.updated_at,
  };

  const vocabularyCards = vocabRows.map((r) => ({
    id: r.card_id,
    languageId: r.language_id,
    targetWord: r.target_word,
    translation: r.translation,
    phoneticIpa: r.phonetic_ipa || undefined,
    exampleSentence: r.example_sentence || undefined,
    exampleTranslation: r.example_translation || undefined,
    masteryLevel: r.mastery_level,
    timesReviewed: r.times_reviewed,
    lastReviewed: r.last_reviewed || undefined,
  }));

  const lessonHistory = historyRows.map((r) => ({
    id: r.id,
    lessonId: r.lesson_id,
    unitId: r.unit_id || "",
    unitTitle: r.unit_title || "",
    lessonTitle: r.lesson_title,
    languageId: r.language_id,
    score: r.score,
    mistakes: r.mistakes,
    totalExercises: r.total_exercises,
    accuracy: r.accuracy,
    xpEarned: r.xp_earned,
    gemsEarned: 0,
    completedAt: r.completed_at,
  }));

  const voiceSettings = safeJsonParse<any>(userRow.voice_settings_json, null);

  return {
    stats,
    completedLessonIds: completedLessonsByLang[selectedLang] || [],
    vocabularyCards,
    quests: safeJsonParse<any[]>(questRow?.quests_json, []),
    weeklyChallenges: safeJsonParse<any>(questRow?.weekly_challenges_json, undefined),
    achievements: safeJsonParse<any[]>(questRow?.achievements_json, []),
    leaderboard: safeJsonParse<any[]>(questRow?.leaderboard_json, []),
    hasClaimedMysteryChest: Boolean(questRow?.has_claimed_mystery_chest),
    lessonHistory,
    voiceSettings,
    updatedAt: userRow.updated_at,
  };
}

export function getUserAnalytics(rawEmail: string) {
  const email = rawEmail.trim().toLowerCase();
  const cutoff72h = Date.now() - 72 * 60 * 60 * 1000;
  const recent = stmtGet72hAnalytics.get(email, cutoff72h) as any;
  const vocabBreakdown = stmtGetVocabStats.all(email) as any[];
  const userRow = stmtGetUser.get(email) as any;

  return {
    exists: Boolean(userRow),
    updatedAt: userRow?.updated_at || null,
    last72Hours: {
      lessonsCount: Number(recent?.lessonsCount || 0),
      avgAccuracy: Number(recent?.avgAccuracy || 100),
      xpEarned: Number(recent?.xpEarned || 0),
    },
    vocabularyBreakdown: vocabBreakdown.reduce((acc: Record<string, number>, row: any) => {
      acc[row.level] = Number(row.count || 0);
      return acc;
    }, {}),
  };
}

export function getDatabaseStats() {
  const row = stmtCountUsers.get() as any;
  return {
    engine: "sqlite_wal",
    totalAccounts: Number(row?.count || 0),
    lastSync: row?.lastSync ? Number(row.lastSync) : null,
  };
}

// One-time seamless migration from legacy JSON store if present
function migrateLegacyJsonDatabase(): void {
  try {
    if (!fs.existsSync(LEGACY_JSON_FILE)) return;
    const raw = fs.readFileSync(LEGACY_JSON_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    const users = parsed?.users || {};
    for (const [email, session] of Object.entries(users)) {
      if (!email || !session) continue;
      const existing = stmtGetUser.get(email.trim().toLowerCase());
      if (!existing) {
        upsertUserSession(email, session);
      }
    }
  } catch (err) {
    console.warn("Legacy DB migration note:", err);
  }
}

migrateLegacyJsonDatabase();
