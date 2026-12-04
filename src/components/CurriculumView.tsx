import React, { useEffect, useState } from 'react';
import {
  Check,
  Lock,
  Play,
  Sparkles,
  BookOpen,
  Headphones,
  Zap,
  Target,
  Crown,
  Unlock,
  Layers,
  Compass,
  ArrowUpRight,
  Mic,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Unit, Lesson, UserStats, UnitCategory, VocabularyCard } from '../types';
import { UNITS_DATA, SUPPORTED_LANGUAGES } from '../data/learningData';
import { sounds } from '../utils/audio';
import { UNIT_CATEGORIES, getUnitCategory } from '../utils/levels';
import { UnitGuidebookModal } from './UnitGuidebookModal';
import { DictationPracticeModal } from './DictationPracticeModal';
import { TimedChallengeModal } from './TimedChallengeModal';
import { UnitUnlockModal } from './UnitUnlockModal';
import { LevelProgressionModal } from './LevelProgressionModal';
import { VocabularyVaultModal } from './VocabularyVaultModal';
import { QuickVocabQuizModal } from './QuickVocabQuizModal';

interface CurriculumViewProps {
  stats: UserStats;
  completedLessonIds: string[];
  vocabularyCards: VocabularyCard[];
  onUpdateCardMastery: (cardId: string, level: 'nouveau' | 'consolidation' | 'maitrise') => void;
  onSelectLesson: (lesson: Lesson) => void;
  onOpenAIConversation: () => void;
  onAwardXp: (amount: number) => void;
  onAwardGems: (amount: number) => void;
  onUnlockUnitWithGems: (unitId: string, costGems: number) => boolean;
  onPracticeActivityCompleted?: (activityType: 'dictation' | 'timed' | 'vocab_quiz') => void;
  onStartRecap?: (level: number) => void;
  onResetProgress?: () => void;
  onForceSync?: () => void;
  isDbSynced?: boolean;
}

const RECAP_LEVELS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75];

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  stats,
  completedLessonIds,
  vocabularyCards,
  onUpdateCardMastery,
  onSelectLesson,
  onOpenAIConversation,
  onAwardXp,
  onAwardGems,
  onUnlockUnitWithGems,
  onPracticeActivityCompleted,
  onStartRecap,
  onResetProgress,
}) => {
  const languageId = stats.selectedLanguage;
  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.id === languageId) || SUPPORTED_LANGUAGES[0];
  const units: Unit[] = UNITS_DATA[languageId] || UNITS_DATA.es;

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<UnitCategory | 'all'>('all');
  const [selectedUnitId, setSelectedUnitId] = useState<string>(units[0]?.id || '');
  const [showAllRecaps, setShowAllRecaps] = useState<boolean>(false);
  const [activeGuidebookUnit, setActiveGuidebookUnit] = useState<Unit | null>(null);
  const [showDictationModal, setShowDictationModal] = useState<boolean>(false);
  const [dictationMode, setDictationMode] = useState<'all' | 'vocal'>('all');
  const [showTimedModal, setShowTimedModal] = useState<boolean>(false);
  const [showLevelModal, setShowLevelModal] = useState<boolean>(false);
  const [showVocabVault, setShowVocabVault] = useState<boolean>(false);
  const [showQuickVocabQuiz, setShowQuickVocabQuiz] = useState<boolean>(false);
  const [lockedModalUnit, setLockedModalUnit] = useState<Unit | null>(null);
  const [unlockedCelebration, setUnlockedCelebration] = useState<string | null>(null);

  const dailyGoal = stats.dailyXpGoal || 50;
  const dailyProgress = Math.min(dailyGoal, stats.dailyXpProgress || 0);
  const dailyPercent = Math.round((dailyProgress / dailyGoal) * 100);

  const filteredUnits =
    activeCategoryFilter === 'all'
      ? units
      : units.filter((u) => getUnitCategory(u) === activeCategoryFilter);

  useEffect(() => {
    if (!filteredUnits.some((u) => u.id === selectedUnitId)) {
      setSelectedUnitId(filteredUnits[0]?.id || '');
    }
  }, [languageId, activeCategoryFilter, filteredUnits, selectedUnitId]);

  const selectedUnit = filteredUnits.find((u) => u.id === selectedUnitId) || filteredUnits[0];
  const visibleUnits = selectedUnit ? [selectedUnit] : [];

  const isUnitUnlocked = (unit: Unit): boolean => {
    if (unit.unitNumber === 1) return true;
    if (stats.unlockedUnitIds?.includes(unit.id)) return true;
    if (unit.requiredXp !== undefined && stats.xp >= unit.requiredXp) return true;
    const prevUnit = units.find((u) => u.unitNumber === unit.unitNumber - 1);
    if (prevUnit && prevUnit.lessons.every((l) => completedLessonIds.includes(l.id))) {
      return true;
    }
    return false;
  };

  const handleUnlockUnitAction = (unitId: string) => {
    const success = onUnlockUnitWithGems(unitId, 0);
    if (success) {
      const targetUnit = units.find((u) => u.id === unitId);
      setUnlockedCelebration(
        `L'Unité ${targetUnit?.unitCode || targetUnit?.unitNumber || ''} est désormais accessible.`
      );
      setTimeout(() => setUnlockedCelebration(null), 4000);
    }
    return success;
  };

  const totalLessonsInCurriculum = units.reduce((acc, u) => acc + u.lessons.length, 0);
  const userCompletedInLang = units.reduce(
    (acc, u) => acc + u.lessons.filter((l) => completedLessonIds.includes(l.id)).length,
    0
  );
  const masteryPercentage = Math.round(
    (userCompletedInLang / Math.max(1, totalLessonsInCurriculum)) * 100
  );

  const nextUnlockedRecap = RECAP_LEVELS.find(
    (lvl) => stats.level >= lvl && !(stats.recapCompletedLevels || []).includes(lvl)
  );
  const completedRecapsCount = (stats.recapCompletedLevels || []).length;

  return (
    <div className="bg-slate-950 pb-10">
      {unlockedCelebration && (
        <div className="fixed top-[calc(var(--kigo-safe-top)+4rem)] left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-emerald-950 border border-emerald-500/60 text-emerald-200 text-xs font-semibold shadow-2xl">
          {unlockedCelebration}
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 lg:py-7 lg:grid lg:grid-cols-12 lg:gap-7 items-start">
        {/* LEFT / PRIMARY COLUMN: Curriculum & Practice */}
        <div className="lg:col-span-8 space-y-5">
          {/* Compact Overview Banner */}
          <section className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-indigo-400">Cadre CECRL</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {currentLang.flag} {currentLang.name} ({currentLang.nativeName})
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Parcours d'apprentissage
                </h1>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
                <Compass className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>A1 Découverte à B2 Avancé</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Progression globale</span>
                <span className="font-mono text-emerald-400 font-semibold tabular-nums">
                  {masteryPercentage}% · {userCompletedInLang}/{totalLessonsInCurriculum} leçons
                </span>
              </div>
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${masteryPercentage}%` }}
                />
              </div>
            </div>
          </section>

          {/* Unit Filter + Selector */}
          <section className="space-y-3">
            <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto scrollbar-none text-xs">
              <button
                type="button"
                onClick={() => {
                  sounds.playTap();
                  setActiveCategoryFilter('all');
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl font-medium whitespace-nowrap transition cursor-pointer shrink-0 ${
                  activeCategoryFilter === 'all'
                    ? 'bg-slate-800 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Tout ({units.length})
              </button>
              {UNIT_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    sounds.playTap();
                    setActiveCategoryFilter(cat.id);
                  }}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl font-medium whitespace-nowrap transition cursor-pointer shrink-0 ${
                    activeCategoryFilter === cat.id
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat.name} · {cat.cefr}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-200">Sélectionner une unité</div>
                <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  {filteredUnits.length} unité{filteredUnits.length > 1 ? 's' : ''} disponible
                  {filteredUnits.length > 1 ? 's' : ''}
                </div>
              </div>
              <select
                aria-label="Choisir une unité"
                value={selectedUnit?.id || ''}
                onChange={(event) => setSelectedUnitId(event.target.value)}
                className="w-full sm:max-w-md min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-emerald-500"
              >
                {filteredUnits.map((unit) => {
                  const done = unit.lessons.filter((lesson) =>
                    completedLessonIds.includes(lesson.id)
                  ).length;
                  const locked = !isUnitUnlocked(unit);
                  const label = unit.unitCode || String(unit.unitNumber);
                  return (
                    <option key={unit.id} value={unit.id}>
                      {unit.isRecapUnit
                        ? `Récap ${label} · ${unit.title}${locked ? ' · Verrouillé' : ''} · ${done}/${unit.lessons.length}`
                        : `Unité ${label} · ${unit.title}${locked ? ' · Verrouillée' : ''} · ${done}/${unit.lessons.length}`}
                    </option>
                  );
                })}
              </select>
            </div>
          </section>

          {/* Active Unit Card (Primary Focal Anchor) */}
          <section className="space-y-4">
            {visibleUnits.map((unit) => {
              const unlocked = isUnitUnlocked(unit);
              const completedCount = unit.lessons.filter((l) =>
                completedLessonIds.includes(l.id)
              ).length;
              const isUnitCompleted = completedCount === unit.lessons.length;
              const unitDisplayCode = unit.unitCode || String(unit.unitNumber);

              return (
                <div
                  key={unit.id}
                  className={`rounded-3xl border transition-all duration-200 overflow-hidden ${
                    unlocked
                      ? unit.isRecapUnit
                        ? 'bg-gradient-to-b from-amber-950/20 via-slate-900 to-slate-900 border-amber-500/35'
                        : 'bg-slate-900 border-slate-800'
                      : 'bg-slate-950 border-slate-800/80 opacity-85'
                  }`}
                >
                  <div className="p-5 border-b border-slate-800 flex items-start justify-between gap-4 flex-wrap sm:flex-nowrap">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs flex-wrap">
                        <span
                          className={`font-semibold ${
                            unit.isRecapUnit ? 'text-amber-300' : 'text-emerald-400'
                          }`}
                        >
                          {unit.isRecapUnit
                            ? `Récapitulatif ${unitDisplayCode}`
                            : `Unité ${unitDisplayCode}`}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-400">
                          {unit.categoryLabel || 'Section Fondations'}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          {completedCount}/{unit.lessons.length} validées
                        </span>
                        {isUnitCompleted && (
                          <>
                            <span className="text-slate-600" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" /> Terminée
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                        {unit.title}
                      </h2>
                      <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                        {unit.description}
                      </p>
                    </div>

                    {unit.guidebook && (
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playTap();
                          setActiveGuidebookUnit(unit);
                        }}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-2 transition active:scale-95 shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-4 h-4 text-indigo-400" />
                        <span>Mémo grammaire</span>
                      </button>
                    )}
                  </div>

                  <div className="p-5">
                    {unlocked ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {unit.lessons.map((lesson) => {
                          const isCompleted = completedLessonIds.includes(lesson.id);
                          const isChest = lesson.isChest;

                          return (
                            <button
                              type="button"
                              key={lesson.id}
                              onClick={() => {
                                sounds.playTap();
                                onSelectLesson(lesson);
                              }}
                              className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer group active:scale-[0.99] flex items-center justify-between gap-3 ${
                                isCompleted
                                  ? 'bg-slate-950/90 border-slate-800 hover:border-emerald-500/45'
                                  : 'bg-slate-950 border-slate-800 hover:border-indigo-500/50'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm transition ${
                                    isCompleted
                                      ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
                                      : 'bg-slate-900 border border-slate-700 text-slate-200 group-hover:border-indigo-400'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <Check className="w-5 h-5 stroke-[2.5]" />
                                  ) : isChest ? (
                                    '🎁'
                                  ) : (
                                    <Play className="w-4 h-4 fill-current ml-0.5" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-white group-hover:text-indigo-300 transition truncate">
                                    {lesson.title}
                                  </div>
                                  <div className="text-xs text-slate-400 truncate mt-0.5">
                                    {lesson.description}
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <span className="text-xs font-semibold text-amber-400 block tabular-nums">
                                  +{lesson.xpReward} XP
                                </span>
                                <span className="text-[11px] text-slate-500 block tabular-nums">
                                  {lesson.exercises.length} ex.
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-8 px-4 text-center space-y-3">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400">
                          <Lock className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-sm font-bold text-slate-200">Unité verrouillée</h3>
                          <p className="text-xs text-slate-400 max-w-sm mx-auto">
                            Terminez l'unité précédente ou débloquez-la directement pour pratiquer ce chapitre.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            sounds.playTap();
                            setLockedModalUnit(unit);
                          }}
                          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition active:scale-95 cursor-pointer"
                        >
                          <Unlock className="w-4 h-4" />
                          <span>Accéder à l'unité</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Compact Training Workshops Bar */}
          <section className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Ateliers d'entraînement</h2>
              <span className="text-xs text-slate-400">Pratique ciblée</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                id="curriculum-trigger-dictation-btn"
                onClick={() => {
                  sounds.playTap();
                  setDictationMode('all');
                  setShowDictationModal(true);
                }}
                className="min-h-[56px] p-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-left transition group active:scale-[0.99] flex items-center gap-3 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 group-hover:text-cyan-300 transition truncate">
                    Atelier Dictée
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">Écoute et transcription</div>
                </div>
              </button>

              <button
                type="button"
                id="curriculum-trigger-vocal-btn"
                onClick={() => {
                  sounds.playTap();
                  setDictationMode('vocal');
                  setShowDictationModal(true);
                }}
                className="min-h-[56px] p-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/40 text-left transition group active:scale-[0.99] flex items-center gap-3 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                  <Mic className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 group-hover:text-emerald-300 transition truncate">
                    Test Vocal Oral
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">Prononciation et diction</div>
                </div>
              </button>

              <button
                type="button"
                id="curriculum-trigger-timed-btn"
                onClick={() => {
                  sounds.playTap();
                  setShowTimedModal(true);
                }}
                className="min-h-[56px] p-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-left transition group active:scale-[0.99] flex items-center gap-3 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 group-hover:text-amber-300 transition truncate">
                    Défi Chronométré
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">Réflexes et vitesse</div>
                </div>
              </button>

              <button
                type="button"
                id="curriculum-trigger-vocab-quiz-btn"
                onClick={() => {
                  sounds.playTap();
                  setShowQuickVocabQuiz(true);
                }}
                className="min-h-[56px] p-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-left transition group active:scale-[0.99] flex items-center gap-3 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 group-hover:text-indigo-300 transition truncate">
                    Quiz Vocabulaire
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">5 questions ciblées</div>
                </div>
              </button>
            </div>
          </section>

          {/* Compact Collapsible Recapitulatif Section */}
          <section className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                  <Crown className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Récapitulatifs d'apprentissage</h2>
                  <p className="text-xs text-slate-400 tabular-nums">
                    Mélange de défis déjà vus · {completedRecapsCount}/15 validés
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sounds.playTap();
                  setShowAllRecaps(!showAllRecaps);
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              >
                <span>{showAllRecaps ? 'Masquer' : 'Voir les bilans'}</span>
                {showAllRecaps ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            {nextUnlockedRecap && (
              <button
                type="button"
                id="launch-ready-recap-btn"
                onClick={() => {
                  sounds.playTap();
                  if (onStartRecap) onStartRecap(nextUnlockedRecap);
                }}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition active:scale-98"
              >
                <Crown className="w-4 h-4 fill-slate-950" />
                <span>Lancer le Récapitulatif #{nextUnlockedRecap / 5} disponible</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            )}

            {showAllRecaps && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-800">
                {RECAP_LEVELS.map((recapLvl, idx) => {
                  const isUnlocked = stats.level >= recapLvl;
                  const isDone = (stats.recapCompletedLevels || []).includes(recapLvl);
                  const bilanIndex = idx + 1;

                  return (
                    <button
                      type="button"
                      key={recapLvl}
                      id={`quick-recap-chip-${recapLvl}`}
                      disabled={!isUnlocked}
                      onClick={() => {
                        sounds.playTap();
                        if (isUnlocked && onStartRecap) {
                          onStartRecap(recapLvl);
                        }
                      }}
                      className={`min-h-[48px] p-2 rounded-xl text-xs font-bold transition flex flex-col items-center justify-center gap-0.5 ${
                        isDone
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 cursor-pointer'
                          : isUnlocked
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-slate-950 border border-slate-800 text-slate-500 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <span>Récap {bilanIndex}</span>
                      <span className="text-[10px] font-medium">
                        {isDone ? 'Validé' : isUnlocked ? 'Prêt' : 'Verrouillé'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN: Study Companion Deck */}
        <aside className="mt-6 lg:mt-0 lg:col-span-4 space-y-5">
          {/* Daily Goal Gauge */}
          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-200">Objectif quotidien</h3>
              </div>
              <span className="text-xs font-bold text-emerald-400 tabular-nums">
                {dailyPercent}%
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-800"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-emerald-500 transition-all duration-500"
                    strokeDasharray={`${dailyPercent}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <span className="absolute text-xs font-bold text-white tabular-nums">
                  {dailyProgress}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-bold text-white block tabular-nums">
                  {dailyProgress >= dailyGoal
                    ? "Objectif atteint aujourd'hui !"
                    : `Encore ${dailyGoal - dailyProgress} XP aujourd'hui`}
                </span>
                <span className="text-xs text-slate-400 block leading-snug">
                  Quelques minutes chaque jour suffisent pour ancrer vos acquis.
                </span>
              </div>
            </div>
          </div>

          {/* SRS Vocabulary Vault */}
          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold text-slate-200">Coffre lexical SRS</h3>
              </div>
              <span className="text-xs font-mono text-indigo-300 font-semibold tabular-nums">
                {vocabularyCards.length} mots
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[11px] text-rose-400 font-medium block">À revoir</span>
                <span className="font-bold text-white tabular-nums">
                  {vocabularyCards.filter((c) => c.masteryLevel === 'nouveau').length}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[11px] text-amber-400 font-medium block">En cours</span>
                <span className="font-bold text-white tabular-nums">
                  {vocabularyCards.filter((c) => c.masteryLevel === 'consolidation').length}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[11px] text-emerald-400 font-medium block">Acquis</span>
                <span className="font-bold text-white tabular-nums">
                  {vocabularyCards.filter((c) => c.masteryLevel === 'maitrise').length}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="open-flashcards-vault-btn"
                onClick={() => {
                  sounds.playTap();
                  setShowVocabVault(true);
                }}
                className="min-h-[42px] py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
              >
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                <span>Flashcards</span>
              </button>

              <button
                type="button"
                id="open-consolidation-quiz-btn"
                onClick={() => {
                  sounds.playTap();
                  setShowQuickVocabQuiz(true);
                }}
                className="min-h-[42px] py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
              >
                <Zap className="w-3.5 h-3.5 fill-slate-950" />
                <span>Quiz 5 Q</span>
              </button>
            </div>
          </div>

          {/* Mentors */}
          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-200">Tuteurs de conversation</h3>
              <span className="text-xs text-emerald-400 font-medium">Disponibles</span>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  sounds.playTap();
                  onOpenAIConversation();
                }}
                className="w-full text-left p-3 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 flex items-center justify-between gap-3 cursor-pointer group transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/src/assets/images/avatar_mentor_sophia_1790607434283.jpg"
                    alt="Sophia Mentor"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white group-hover:text-indigo-300 transition">
                      Prof. Sophia
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      Conversation et grammaire
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  sounds.playTap();
                  onOpenAIConversation();
                }}
                className="w-full text-left p-3 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 flex items-center justify-between gap-3 cursor-pointer group transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/src/assets/images/avatar_mentor_marcus_1790607445462.jpg"
                    alt="Marcus Coach"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white group-hover:text-indigo-300 transition">
                      Coach Marcus
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      Mises en situation réelles
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition shrink-0" />
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Modals */}
      {activeGuidebookUnit && (
        <UnitGuidebookModal
          unit={activeGuidebookUnit}
          languageId={languageId}
          onClose={() => setActiveGuidebookUnit(null)}
        />
      )}

      {showDictationModal && (
        <DictationPracticeModal
          languageId={languageId}
          modeFilter={dictationMode}
          onAwardXp={(amount) => {
            onAwardXp(amount);
            onPracticeActivityCompleted?.('dictation');
          }}
          onAwardGems={onAwardGems}
          onClose={() => setShowDictationModal(false)}
        />
      )}

      {showTimedModal && (
        <TimedChallengeModal
          languageId={languageId}
          onAwardXp={(amount) => {
            onAwardXp(amount);
            onPracticeActivityCompleted?.('timed');
          }}
          onAwardGems={onAwardGems}
          onClose={() => setShowTimedModal(false)}
        />
      )}

      {lockedModalUnit && (
        <UnitUnlockModal
          unit={lockedModalUnit}
          stats={stats}
          onUnlockWithGems={handleUnlockUnitAction}
          onClose={() => setLockedModalUnit(null)}
        />
      )}

      {showLevelModal && (
        <LevelProgressionModal
          xp={stats.xp}
          onResetProgress={onResetProgress}
          onClose={() => setShowLevelModal(false)}
        />
      )}

      {showVocabVault && (
        <VocabularyVaultModal
          languageId={languageId}
          cards={vocabularyCards}
          onUpdateCardMastery={onUpdateCardMastery}
          onAwardXp={onAwardXp}
          onClose={() => setShowVocabVault(false)}
        />
      )}

      {showQuickVocabQuiz && (
        <QuickVocabQuizModal
          languageId={languageId}
          cards={vocabularyCards}
          onUpdateCardMastery={onUpdateCardMastery}
          onAwardXp={(amount) => {
            onAwardXp(amount);
            onPracticeActivityCompleted?.('vocab_quiz');
          }}
          onAwardGems={onAwardGems}
          onClose={() => setShowQuickVocabQuiz(false)}
        />
      )}
    </div>
  );
};
