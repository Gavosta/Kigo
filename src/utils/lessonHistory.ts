import { Lesson, LessonHistoryEntry, SupportedLanguageId, Unit } from '../types';
import { SUPPORTED_LANGUAGES, UNITS_DATA } from '../data/learningData';

/**
 * Creates a new LessonHistoryEntry from completed lesson data
 */
export function createLessonHistoryEntry(
  lesson: Lesson,
  unit: Unit | undefined,
  languageId: SupportedLanguageId,
  scoreDetails?: { score: number; mistakes: number; total: number },
  xpEarned = lesson.xpReward,
  gemsEarned = lesson.gemReward,
  timestamp = Date.now()
): LessonHistoryEntry {
  const langObj = SUPPORTED_LANGUAGES.find((l) => l.id === languageId);
  const total = scoreDetails?.total ?? lesson.exercises.length ?? 5;
  const mistakes = scoreDetails?.mistakes ?? 0;
  const score = scoreDetails?.score ?? (mistakes === 0 ? 100 : Math.max(0, Math.round(((total - mistakes) / total) * 100)));

  return {
    id: `hist_${timestamp}_${Math.random().toString(36).substring(2, 7)}`,
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    unitId: lesson.unitId || (unit?.id ?? ''),
    unitTitle: unit?.title,
    languageId,
    languageName: langObj?.name || languageId,
    languageFlag: langObj?.flag || '🌐',
    completedAt: timestamp,
    score,
    mistakesCount: mistakes,
    totalExercises: total,
    xpEarned,
    gemsEarned,
    isPerfect: mistakes === 0 && score === 100,
  };
}

/**
 * Generates initial realistic history records for lessons already completed in a user's session
 */
export function synthesizeInitialHistory(
  completedLessonIds: string[],
  languageId: SupportedLanguageId
): LessonHistoryEntry[] {
  if (!completedLessonIds || completedLessonIds.length === 0) return [];

  const langUnits = UNITS_DATA[languageId] || [];
  const entries: LessonHistoryEntry[] = [];
  const now = Date.now();

  completedLessonIds.forEach((id, index) => {
    // Locate the lesson
    let foundLesson: Lesson | undefined;
    let foundUnit: Unit | undefined;

    for (const unit of langUnits) {
      const match = unit.lessons.find((l) => l.id === id);
      if (match) {
        foundLesson = match;
        foundUnit = unit;
        break;
      }
    }

    if (foundLesson) {
      // Simulate staggered completion times (e.g. 2 hours ago, 1 day ago)
      const simulatedTime = now - (index + 1) * (1000 * 60 * 45); // 45m intervals
      entries.push(
        createLessonHistoryEntry(
          foundLesson,
          foundUnit,
          languageId,
          { score: 100, mistakes: 0, total: foundLesson.exercises.length },
          foundLesson.xpReward,
          foundLesson.gemReward,
          simulatedTime
        )
      );
    }
  });

  return entries.sort((a, b) => b.completedAt - a.completedAt);
}

/**
 * Calculates aggregate stats for lesson history
 */
export function calculateLessonHistoryStats(history: LessonHistoryEntry[]) {
  const total = history.length;
  if (total === 0) {
    return {
      total: 0,
      averageScore: 0,
      perfectCount: 0,
      totalXp: 0,
      totalGems: 0,
    };
  }

  const totalScore = history.reduce((sum, h) => sum + h.score, 0);
  const averageScore = Math.round(totalScore / total);
  const perfectCount = history.filter((h) => h.isPerfect || h.score === 100).length;
  const totalXp = history.reduce((sum, h) => sum + (h.xpEarned || 0), 0);
  const totalGems = history.reduce((sum, h) => sum + (h.gemsEarned || 0), 0);

  return {
    total,
    averageScore,
    perfectCount,
    totalXp,
    totalGems,
  };
}

/**
 * Formats timestamps in French with contextual relative dates
 */
export function formatHistoryDate(timestamp: number): { relative: string; date: string; time: string } {
  const dateObj = new Date(timestamp);
  const now = new Date();
  
  const time = dateObj.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const fullDate = dateObj.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  // Calculate day difference
  const isToday =
    dateObj.getDate() === now.getDate() &&
    dateObj.getMonth() === now.getMonth() &&
    dateObj.getFullYear() === now.getFullYear();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    dateObj.getDate() === yesterday.getDate() &&
    dateObj.getMonth() === yesterday.getMonth() &&
    dateObj.getFullYear() === yesterday.getFullYear();

  let relative = fullDate;
  if (isToday) {
    relative = `Aujourd'hui à ${time}`;
  } else if (isYesterday) {
    relative = `Hier à ${time}`;
  } else {
    relative = `${fullDate} à ${time}`;
  }

  return { relative, date: fullDate, time };
}
