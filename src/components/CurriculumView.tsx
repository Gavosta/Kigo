import React, { useState } from 'react';
import {
  Check,
  Star,
  Lock,
  Play,
  Flame,
  Award,
  Sparkles,
  BookOpen,
  ChevronRight,
  Headphones,
  Zap,
  Target,
  Trophy,
  Crown,
  Gem,
  Unlock,
  Filter,
  Layers,
  Volume2,
  Compass,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import { Unit, Lesson, SupportedLanguageId, UserStats, UnitCategory, VocabularyCard } from '../types';
import { UNITS_DATA, SUPPORTED_LANGUAGES } from '../data/learningData';
import { sounds } from '../utils/audio';
import { calculateLevelInfo, UNIT_CATEGORIES, getUnitCategory } from '../utils/levels';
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
  onForceSync,
  isDbSynced = true,
}) => {
  const languageId = stats.selectedLanguage;
  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.id === languageId) || SUPPORTED_LANGUAGES[0];
  const units: Unit[] = UNITS_DATA[languageId] || UNITS_DATA.es;

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<UnitCategory | 'all'>('all');
  const [selectedUnitId, setSelectedUnitId] = useState<string>(units[0]?.id || '');
  const [activeGuidebookUnit, setActiveGuidebookUnit] = useState<Unit | null>(null);
  const [showDictationModal, setShowDictationModal] = useState<boolean>(false);
  const [showTimedModal, setShowTimedModal] = useState<boolean>(false);
  const [showLevelModal, setShowLevelModal] = useState<boolean>(false);
  const [showVocabVault, setShowVocabVault] = useState<boolean>(false);
  const [showQuickVocabQuiz, setShowQuickVocabQuiz] = useState<boolean>(false);
  const [lockedModalUnit, setLockedModalUnit] = useState<Unit | null>(null);
  const [unlockedCelebration, setUnlockedCelebration] = useState<string | null>(null);

  // Derive level info dynamically from XP (starts at Level 0 for fresh profiles)
  const levelInfo = calculateLevelInfo(stats.xp);

  const dailyGoal = stats.dailyXpGoal || 50;
  const dailyProgress = Math.min(dailyGoal, stats.dailyXpProgress || 0);
  const dailyPercent = Math.round((dailyProgress / dailyGoal) * 100);

  // Filtered units based on category
  const filteredUnits = activeCategoryFilter === 'all'
    ? units
    : units.filter((u) => getUnitCategory(u) === activeCategoryFilter);
  const selectedUnit = filteredUnits.find((u) => u.id === selectedUnitId) || filteredUnits[0];
  const visibleUnits = selectedUnit ? [selectedUnit] : [];

  // Check if a unit is unlocked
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

  const handleUnlockWithGemsAction = (unitId: string, costGems: number) => {
    const success = onUnlockUnitWithGems(unitId, costGems);
    if (success) {
      const targetUnit = units.find((u) => u.id === unitId);
      setUnlockedCelebration(`L'Unité ${targetUnit?.unitNumber || ''} est désormais accessible.`);
      setTimeout(() => setUnlockedCelebration(null), 4000);
    }
    return success;
  };

  // CEFR Milestones calculation
  const totalLessonsInCurriculum = units.reduce((acc, u) => acc + u.lessons.length, 0);
  const userCompletedInLang = units.reduce(
    (acc, u) => acc + u.lessons.filter((l) => completedLessonIds.includes(l.id)).length,
    0
  );
  const masteryPercentage = Math.round((userCompletedInLang / Math.max(1, totalLessonsInCurriculum)) * 100);

  return (
    <div className="min-h-[calc(100vh-125px)] bg-slate-950 pb-20">
      {/* Toast celebration */}
      {unlockedCelebration && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-emerald-950 border border-emerald-500 text-emerald-200 text-xs font-semibold shadow-2xl animate-in fade-in slide-in-from-top-2">
          {unlockedCelebration}
        </div>
      )}

      {/* Main Container: Responsive Dual-Column on Desktop (max-w-6xl) / Ergonomic on Mobile */}
      <div className="max-w-6xl mx-auto px-4 py-5 lg:py-8 lg:grid lg:grid-cols-12 lg:gap-8 items-start">
        
        {/* LEFT / CENTER COLUMN: Main Learning Path & Units (8 cols on desktop) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Executive CEFR Framework Banner */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/40 border border-slate-800 space-y-4 shadow-sm">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                    Cadre CECRL Européen
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">·</span>
                  <span className="text-xs text-slate-300 font-medium">
                    {currentLang.name} ({currentLang.nativeName})
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Parcours d'Acquisition Linguistique
                </h1>
              </div>

              {/* CEFR Level Tag */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
                <Compass className="w-4 h-4 text-indigo-400" />
                <span>Niveau Visé : A1 Découverte &gt; B2 Pro</span>
              </div>
            </div>

            {/* Progression Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Maîtrise globale du cursus</span>
                <span className="font-mono text-emerald-400 font-semibold tabular-nums">
                  {masteryPercentage}% ({userCompletedInLang}/{totalLessonsInCurriculum} modules)
                </span>
              </div>
              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${masteryPercentage}%` }}
                />
              </div>
            </div>

            {/* Quick Practice Triggers: Dictation, Chrono & Quick Vocab Test */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
              <button
                type="button"
                id="curriculum-trigger-dictation-btn"
                onClick={() => {
                  sounds.playTap();
                  setShowDictationModal(true);
                }}
                className="p-3 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-left transition group active:scale-98 flex items-center gap-3 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center shrink-0">
                  <Headphones className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-200 group-hover:text-cyan-300 transition truncate">
                    Atelier Dictée
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">Écoute & retranscription</div>
                </div>
              </button>

              <button
                type="button"
                id="curriculum-trigger-timed-btn"
                onClick={() => {
                  sounds.playTap();
                  setShowTimedModal(true);
                }}
                className="p-3 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-left transition group active:scale-98 flex items-center gap-3 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-200 group-hover:text-amber-300 transition truncate">
                    Défi Chronométré
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">60s d'agilité lexicale</div>
                </div>
              </button>

              <button
                type="button"
                id="curriculum-trigger-vocab-quiz-btn"
                onClick={() => {
                  sounds.playTap();
                  setShowQuickVocabQuiz(true);
                }}
                className="p-3 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-amber-500/30 text-left transition group active:scale-98 flex items-center gap-3 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-amber-300 group-hover:text-amber-200 transition truncate flex items-center gap-1.5">
                    <span>Test Vocabulaire Rapide</span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">Quiz 5 Q • Consolidation</div>
                </div>
              </button>
            </div>
          </div>

          {/* BARRE DES NIVEAUX OPTIMISÉE (Accès Direct & Sélecteur Sans Aucun Déplacement) */}
          <div className="p-4 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 space-y-3.5 shadow-lg">
            {/* Header: Level Status & Fast Controls */}
            <div className="flex items-center justify-between flex-wrap gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white font-black text-sm flex items-center justify-center shadow-md">
                  {levelInfo.level}
                </div>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs sm:text-sm font-black text-white">
                      Niveau {levelInfo.level} : {levelInfo.title}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 font-bold">
                      {levelInfo.categoryName}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {stats.xp} XP total • {levelInfo.xpToNextLevel} XP pour Niveau {Math.min(75, levelInfo.level + 1)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Database Sync Badge */}
                <button
                  type="button"
                  id="curriculum-sync-badge-btn"
                  onClick={() => {
                    sounds.playTap();
                    if (onForceSync) onForceSync();
                  }}
                  title="Synchronisation instantanée avec la base de données Kigo"
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span className="hidden xs:inline">BDD Sauvegardée</span>
                </button>

                <button
                  type="button"
                  id="open-full-levels-modal-btn"
                  onClick={() => {
                    sounds.playTap();
                    setShowLevelModal(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-black transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <Trophy className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Échelle 75 Niveaux</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick Level Progression Bar */}
            <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
              <div
                className="bg-gradient-to-r from-indigo-500 via-teal-400 to-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>

            {/* SÉLECTEUR RAPIDE DIRECT SANS DÉPLACEMENT (0 défilement requis) */}
            <div className="pt-1 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                  <Crown className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span>15 Bilans de Récapitulation (tous les 5 niveaux) :</span>
                </div>
                <div className="text-[10px] text-emerald-400 font-medium bg-emerald-950/40 px-2 py-0.5 rounded-md border border-emerald-500/20">
                  ⚡ 0 défilement requis • Tout visible à l'écran
                </div>
              </div>

              {/* Menu Déroulant d'Accès Immédiat en 1 Clic */}
              <div className="relative">
                <select
                  id="instant-recap-dropdown-select"
                  aria-label="Sélectionner directement un palier de récapitulation"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-amber-500/40 text-xs text-amber-200 font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400/50 appearance-none pr-8 transition"
                  defaultValue=""
                  onChange={(e) => {
                    const targetLvl = Number(e.target.value);
                    if (!targetLvl) return;
                    sounds.playTap();
                    if (stats.level >= targetLvl && onStartRecap) {
                      onStartRecap(targetLvl);
                    } else {
                      setShowLevelModal(true);
                    }
                    e.target.value = '';
                  }}
                >
                  <option value="" disabled className="bg-slate-900 text-slate-400">
                    🎯 Choisir un palier sans bouger (Sélection instantanée en 1 clic)...
                  </option>
                  {[5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75].map((recapLvl) => {
                    const isDone = (stats.recapCompletedLevels || []).includes(recapLvl);
                    const isUnlocked = stats.level >= recapLvl;
                    return (
                      <option
                        key={recapLvl}
                        value={recapLvl}
                        className={isDone ? 'bg-slate-900 text-emerald-300' : isUnlocked ? 'bg-slate-900 text-amber-300' : 'bg-slate-900 text-slate-500'}
                      >
                        Niveau {recapLvl} — {isDone ? '👑 Validé (100%)' : isUnlocked ? '⚡ DÉBLOQUÉ (Prêt à passer)' : '🔒 Verrouillé'}
                      </option>
                    );
                  })}
                </select>
                <ChevronRight className="w-4 h-4 text-amber-400 absolute right-2.5 top-1/2 -translate-y-1/2 rotate-90 pointer-events-none" />
              </div>

              {/* Action Directe si un bilan est débloqué et non validé */}
              {(() => {
                const nextUnlockedUncompleted = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75].find(
                  (lvl) => stats.level >= lvl && !(stats.recapCompletedLevels || []).includes(lvl)
                );

                if (nextUnlockedUncompleted) {
                  return (
                    <button
                      type="button"
                      id="launch-ready-recap-btn"
                      onClick={() => {
                        sounds.playTap();
                        if (onStartRecap) onStartRecap(nextUnlockedUncompleted);
                        else setShowLevelModal(true);
                      }}
                      className="w-full py-2 px-3 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 ring-1 ring-amber-300 animate-pulse flex items-center justify-center gap-2 cursor-pointer transition active:scale-98"
                    >
                      <Crown className="w-4 h-4 fill-slate-950" />
                      <span>Bilan Palier {nextUnlockedUncompleted} Débloqué ! Cliquez pour valider (+Gemmes & XP)</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  );
                }
                return null;
              })()}

              {/* Matrice Ergonomique Complète (Zéro Défilement, 15 Paliers Visibles Directement) */}
              <div className="grid grid-cols-5 gap-1.5 pt-1">
                {[5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75].map((recapLvl) => {
                  const isUnlocked = stats.level >= recapLvl;
                  const isDone = (stats.recapCompletedLevels || []).includes(recapLvl);
                  const isCurrent = stats.level === recapLvl;

                  return (
                    <button
                      key={recapLvl}
                      id={`quick-recap-chip-${recapLvl}`}
                      onClick={() => {
                        sounds.playTap();
                        if (isUnlocked && onStartRecap) {
                          onStartRecap(recapLvl);
                        } else {
                          setShowLevelModal(true);
                        }
                      }}
                      title={
                        isDone
                          ? `Bilan Niveau ${recapLvl} validé ! Recliquez pour refaire le test.`
                          : isUnlocked
                          ? `Bilan Niveau ${recapLvl} débloqué ! Cliquez pour passer le quiz.`
                          : `Niveau ${recapLvl} verrouillé (Niveau requis : ${recapLvl})`
                      }
                      className={`p-1.5 sm:p-2 rounded-xl text-[11px] sm:text-xs font-black transition flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 ${
                        isDone
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                          : isUnlocked
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow-md shadow-amber-400/20 ring-1 ring-amber-300 animate-pulse'
                          : isCurrent
                          ? 'bg-indigo-500/25 text-indigo-300 border border-indigo-400/60'
                          : 'bg-slate-950/80 border border-slate-800 text-slate-500 opacity-60 hover:opacity-85'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <Crown className={`w-3 h-3 ${isDone ? 'text-emerald-400' : isUnlocked ? 'fill-slate-950' : 'text-slate-600'}`} />
                        <span>Niv. {recapLvl}</span>
                      </div>
                      <div className="text-[9px] font-bold">
                        {isDone ? (
                          <span className="text-emerald-400 flex items-center gap-0.5">
                            <Check className="w-2.5 h-2.5" /> Fait
                          </span>
                        ) : isUnlocked ? (
                          <span className="text-slate-950 font-black">Prêt !</span>
                        ) : (
                          <span className="text-slate-500 flex items-center gap-0.5">
                            <Lock className="w-2.5 h-2.5" /> Requis
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CEFR Level Segmented Filter */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto text-xs">
            <button
              onClick={() => {
                sounds.playTap();
                setActiveCategoryFilter('all');
              }}
              className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition cursor-pointer ${
                activeCategoryFilter === 'all'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tous les modules ({units.length})
            </button>
            {UNIT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  sounds.playTap();
                  setActiveCategoryFilter(cat.id);
                }}
                className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition cursor-pointer ${
                  activeCategoryFilter === cat.id
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat.name} ({cat.cefr})
              </button>
            ))}
          </div>

          {/* Unit selector: keep the curriculum focused on one unit at a time */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Unité à étudier</div>
              <div className="text-xs text-slate-500 mt-1">{filteredUnits.length} unités dans cette catégorie</div>
            </div>
            <select
              aria-label="Choisir une unité"
              value={selectedUnit?.id || ''}
              onChange={(event) => setSelectedUnitId(event.target.value)}
              className="w-full sm:max-w-md rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm font-semibold text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            >
              {filteredUnits.map((unit) => {
                const done = unit.lessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length;
                const locked = !isUnitUnlocked(unit);
                return <option key={unit.id} value={unit.id}>{`Unité ${unit.unitNumber} · ${unit.title}${locked ? ' · Verrouillée' : ''} · ${done}/${unit.lessons.length} leçons`}</option>;
              })}
            </select>
          </div>

          {/* One selected unit at a time. No long vertical unit roadmap. */}
          <div className="space-y-6">
            {visibleUnits.map((unit, unitIdx) => {
              const unlocked = isUnitUnlocked(unit);
              const completedCount = unit.lessons.filter((l) => completedLessonIds.includes(l.id)).length;
              const isUnitCompleted = completedCount === unit.lessons.length;

              return (
                <div
                  key={unit.id}
                  className={`rounded-3xl border transition-all duration-200 overflow-hidden ${
                    unlocked
                      ? 'bg-slate-900/90 border-slate-800 shadow-sm'
                      : 'bg-slate-950/60 border-slate-900 opacity-60'
                  }`}
                >
                  {/* Unit Header Bar */}
                  <div className="p-5 border-b border-slate-800/80 flex items-start justify-between gap-4 flex-wrap sm:flex-nowrap">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                          Unité {unit.unitNumber}
                        </span>
                        <span className="text-[11px] text-slate-500">·</span>
                        <span className="text-xs text-slate-400 font-medium">
                          {unit.categoryLabel || 'Section Fondations'}
                        </span>
                        {isUnitCompleted && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-semibold px-2 py-0.5 rounded-md bg-emerald-950 border border-emerald-800/50">
                            <Check className="w-3 h-3 stroke-[3]" /> Validée
                          </span>
                        )}
                      </div>
                      <h2 className="text-lg font-bold text-white tracking-tight">
                        {unit.title}
                      </h2>
                      <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                        {unit.description}
                      </p>
                    </div>

                    {/* Guidebook Button */}
                    {unit.guidebook && (
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playTap();
                          setActiveGuidebookUnit(unit);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 shrink-0 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Fiche Grammaire</span>
                      </button>
                    )}
                  </div>

                  {/* Lessons Grid */}
                  <div className="p-5">
                    {unlocked ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {unit.lessons.map((lesson, lIdx) => {
                          const isCompleted = completedLessonIds.includes(lesson.id);
                          const isChest = lesson.isChest;

                          return (
                            <div
                              key={lesson.id}
                              onClick={() => {
                                sounds.playTap();
                                onSelectLesson(lesson);
                              }}
                              className={`p-4 rounded-2xl border transition-all cursor-pointer group active:scale-[0.99] flex items-center justify-between gap-3 ${
                                isCompleted
                                  ? 'bg-slate-950/80 border-slate-800 hover:border-emerald-500/50'
                                  : 'bg-slate-950 border-slate-800/80 hover:border-indigo-500/60 shadow-sm'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs transition ${
                                    isCompleted
                                      ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
                                      : 'bg-slate-900 border border-slate-700 text-slate-300 group-hover:border-indigo-400 group-hover:text-white'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <Check className="w-5 h-5 stroke-[3]" />
                                  ) : isChest ? (
                                    '🎁'
                                  ) : (
                                    <Play className="w-4 h-4 fill-current ml-0.5" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-white group-hover:text-indigo-300 transition truncate">
                                    {lesson.title}
                                  </div>
                                  <div className="text-[11px] text-slate-400 truncate">
                                    {lesson.description}
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <span className="text-xs font-semibold text-amber-400 block tabular-nums">
                                  +{lesson.xpReward} XP
                                </span>
                                <span className="text-[10px] text-slate-500 block">
                                  {lesson.exercises.length} exercices
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* Locked State Card */
                      <div className="py-8 px-4 text-center space-y-3">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500">
                          <Lock className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-sm font-bold text-slate-300">
                            Unité verrouillée
                          </h3>
                          <p className="text-xs text-slate-500 max-w-sm mx-auto">
                            Validez les modules précédents ou débloquez cette unité immédiatement avec vos gemmes.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            sounds.playTap();
                            setLockedModalUnit(unit);
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md transition active:scale-95 cursor-pointer"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Débloquer l'Unité (40 💎)</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Study Companion Deck (4 cols on desktop) */}
        <div className="mt-8 lg:mt-0 lg:col-span-4 space-y-6">

          {/* Daily Goal Circular Gauge Card */}
          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Objectif d'Étude Quotidien
                </h3>
              </div>
              <span className="text-xs font-bold text-emerald-400 tabular-nums">
                {dailyPercent}%
              </span>
            </div>

            <div className="flex items-center gap-4">
              {/* Circular SVG Gauge */}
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
                <span className="absolute text-[11px] font-bold text-white tabular-nums">
                  {dailyProgress}XP
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-bold text-white block">
                  {dailyProgress >= dailyGoal ? 'Objectif atteint aujourd\'hui !' : `${dailyGoal - dailyProgress} XP restants`}
                </span>
                <span className="text-[11px] text-slate-400 block leading-tight">
                  La régularité quotidienne renforce l'ancrage mnésique à long terme.
                </span>
              </div>
            </div>
          </div>

          {/* Spaced Repetition (SRS) Flashcard Vault Deck Card */}
          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Coffre Lexical & SRS
                </h3>
              </div>
              <span className="text-[11px] font-mono text-indigo-300 font-semibold tabular-nums">
                {vocabularyCards.length} mots
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Vos termes acquis sont classés par répétition espacée pour maximiser la rétention active.
            </p>

            <div className="grid grid-cols-3 gap-2 text-center text-xs py-1">
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-rose-400 font-semibold block">À revoir</span>
                <span className="font-bold text-white">
                  {vocabularyCards.filter((c) => c.masteryLevel === 'nouveau').length}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-amber-400 font-semibold block">En cours</span>
                <span className="font-bold text-white">
                  {vocabularyCards.filter((c) => c.masteryLevel === 'consolidation').length}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-emerald-400 font-semibold block">Acquis</span>
                <span className="font-bold text-white">
                  {vocabularyCards.filter((c) => c.masteryLevel === 'maitrise').length}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                id="open-flashcards-vault-btn"
                onClick={() => {
                  sounds.playTap();
                  setShowVocabVault(true);
                }}
                className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700/80 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-98"
              >
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                <span>Flashcards (1 min)</span>
              </button>

              <button
                type="button"
                id="open-consolidation-quiz-btn"
                onClick={() => {
                  sounds.playTap();
                  setShowQuickVocabQuiz(true);
                }}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-98"
              >
                <Zap className="w-3.5 h-3.5 fill-slate-950" />
                <span>Quiz Rapide (5 Q)</span>
              </button>
            </div>
          </div>

          {/* AI Language Mentors (Sophia & Marcus) */}
          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Mentors Linguistiques Dédiés
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold">En ligne</span>
            </div>

            <div className="space-y-2.5">
              <div
                onClick={() => {
                  sounds.playTap();
                  onOpenAIConversation();
                }}
                className="p-2.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800/80 flex items-center justify-between gap-3 cursor-pointer group transition"
              >
                <div className="flex items-center gap-3">
                  <img
                    src="/src/assets/images/avatar_mentor_sophia_1790607434283.jpg"
                    alt="Sophia Mentor"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                  />
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-indigo-300 transition">
                      Prof. Sophia
                    </div>
                    <div className="text-[11px] text-slate-400">Guide de conversation & grammaire</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
              </div>

              <div
                onClick={() => {
                  sounds.playTap();
                  onOpenAIConversation();
                }}
                className="p-2.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800/80 flex items-center justify-between gap-3 cursor-pointer group transition"
              >
                <div className="flex items-center gap-3">
                  <img
                    src="/src/assets/images/avatar_mentor_marcus_1790607445462.jpg"
                    alt="Marcus Coach"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                  />
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-indigo-300 transition">
                      Coach Marcus
                    </div>
                    <div className="text-[11px] text-slate-400">Scénarios pros & mises en situation</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
              </div>
            </div>
          </div>

          {/* Level Progression & Reset Access Card */}
          <div
            id="curriculum-level-card"
            onClick={() => {
              sounds.playTap();
              setShowLevelModal(true);
            }}
            className="p-4 rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 space-y-2.5 transition cursor-pointer group shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-xs">
                  {levelInfo.level}
                </div>
                <div>
                  <div className="text-xs font-bold text-white">
                    Niveau {levelInfo.level} : {levelInfo.title}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {stats.xp} XP total • {levelInfo.xpToNextLevel} XP restant pour Niv. {levelInfo.level + 1}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
            </div>

            <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
              <div
                className="bg-indigo-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>

        </div>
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
          onAwardXp={(amount) => {
            onAwardXp(amount);
            onPracticeActivityCompleted?.('dictation');
          }}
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
          currentGems={stats.gems}
          onUnlockWithGems={handleUnlockWithGemsAction}
          onClose={() => setLockedModalUnit(null)}
        />
      )}

      {showLevelModal && (
        <LevelProgressionModal
          currentXp={stats.xp}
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
