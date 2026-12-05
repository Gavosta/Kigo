import React, { useState, useMemo } from 'react';
import {
  X,
  History,
  CheckCircle2,
  Sparkles,
  Award,
  Zap,
  Flame,
  Search,
  ArrowUpDown,
  Filter,
  Calendar,
  Clock,
  BookOpen,
  ChevronRight,
  ChevronDown,
  Check,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import { LessonHistoryEntry, SupportedLanguageId } from '../types';
import { SUPPORTED_LANGUAGES } from '../data/learningData';
import { sounds } from '../utils/audio';
import { calculateLessonHistoryStats, formatHistoryDate } from '../utils/lessonHistory';

interface LessonHistoryModalProps {
  history: LessonHistoryEntry[];
  currentLanguageId: SupportedLanguageId;
  onClose: () => void;
  onSelectLanguageFilter?: (lang: SupportedLanguageId | 'all') => void;
}

type SortOption = 'date_desc' | 'date_asc' | 'score_desc' | 'xp_desc';

export const LessonHistoryModal: React.FC<LessonHistoryModalProps> = ({
  history,
  currentLanguageId,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('all');
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const [filterOnlyPerfect, setFilterOnlyPerfect] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');

  // Overall Stats
  const stats = useMemo(() => calculateLessonHistoryStats(history), [history]);

  // Filtered & Sorted list
  const filteredHistory = useMemo(() => {
    let result = [...history];

    // Language filter
    if (selectedLanguage !== 'all') {
      result = result.filter((item) => item.languageId === selectedLanguage);
    }

    // Perfect filter
    if (filterOnlyPerfect) {
      result = result.filter((item) => item.isPerfect || item.score === 100);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.lessonTitle.toLowerCase().includes(q) ||
          (item.unitTitle && item.unitTitle.toLowerCase().includes(q)) ||
          (item.languageName && item.languageName.toLowerCase().includes(q))
      );
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'date_desc') return b.completedAt - a.completedAt;
      if (sortBy === 'date_asc') return a.completedAt - b.completedAt;
      if (sortBy === 'score_desc') return b.score - a.score || b.completedAt - a.completedAt;
      if (sortBy === 'xp_desc') return b.xpEarned - a.xpEarned || b.completedAt - a.completedAt;
      return 0;
    });

    return result;
  }, [history, selectedLanguage, filterOnlyPerfect, searchQuery, sortBy]);

  const getScoreBadge = (score: number, isPerfect: boolean) => {
    if (isPerfect || score === 100) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm shadow-emerald-500/10">
          <Sparkles className="w-3 h-3 text-emerald-400" />
          <span>100% • Parfait</span>
        </span>
      );
    }
    if (score >= 80) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
          <CheckCircle2 className="w-3 h-3 text-cyan-400" />
          <span>{score}% • Excellent</span>
        </span>
      );
    }
    if (score >= 60) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-300 border border-amber-500/30">
          <span>{score}% • Réussi</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-rose-500/20 text-rose-300 border border-rose-500/30">
        <span>{score}% • À perfectionner</span>
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800/90 flex items-center justify-between bg-slate-900/95 sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <span>Historique des Leçons</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {history.length}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Suivi chronologique de vos sessions et scores de précision
              </p>
            </div>
          </div>

          <button
            id="close-lesson-history-modal-btn"
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition active:scale-95"
            title="Fermer l'historique"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Summary Statistics Banner */}
        <div className="p-4 bg-slate-950/60 border-b border-slate-800/80 grid grid-cols-4 gap-2 text-center">
          <div className="p-2.5 rounded-2xl bg-slate-900/90 border border-slate-800">
            <div className="text-base font-black text-white">{stats.total}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Leçons</div>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-900/90 border border-slate-800">
            <div className="text-base font-black text-cyan-400">{stats.averageScore}%</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Moyenne</div>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-900/90 border border-slate-800">
            <div className="text-base font-black text-emerald-400 flex items-center justify-center gap-0.5">
              <span>{stats.perfectCount}</span>
              <Sparkles className="w-3 h-3 text-emerald-400" />
            </div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Sans faute</div>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-900/90 border border-slate-800">
            <div className="text-base font-black text-amber-400">+{stats.totalXp}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">XP Gagné</div>
          </div>
        </div>

        {/* Controls Toolbar: Search & Filters */}
        <div className="p-3.5 bg-slate-900/80 border-b border-slate-800 space-y-2.5">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une leçon ou une unité..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-8 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter options row */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 py-0.5 max-w-full">
              {/* Language filter compact dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playTap();
                    setShowLangDropdown((prev) => !prev);
                  }}
                  className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-semibold rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {selectedLanguage === 'all'
                      ? '🌍 Toutes les langues'
                      : (() => {
                          const l = SUPPORTED_LANGUAGES.find((x) => x.id === selectedLanguage);
                          return l ? `${l.flag} ${l.name}` : '🌍 Toutes les langues';
                        })()}
                  </span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>
                {showLangDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setShowLangDropdown(false)}
                    />
                    <div className="absolute left-0 mt-1 w-52 max-h-56 overflow-y-auto rounded-xl border border-slate-700 bg-slate-950 p-1 shadow-2xl z-40 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playTap();
                          setSelectedLanguage('all');
                          setShowLangDropdown(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                          selectedLanguage === 'all'
                            ? 'bg-cyan-500/20 text-cyan-300 font-bold'
                            : 'text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <span>🌍 Toutes les langues</span>
                        {selectedLanguage === 'all' && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                      </button>
                      {SUPPORTED_LANGUAGES.map((lang) => (
                        <button
                          key={lang.id}
                          type="button"
                          onClick={() => {
                            sounds.playTap();
                            setSelectedLanguage(lang.id);
                            setShowLangDropdown(false);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                            selectedLanguage === lang.id
                              ? 'bg-cyan-500/20 text-cyan-300 font-bold'
                              : 'text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          <span>
                            {lang.flag} {lang.name}
                          </span>
                          {selectedLanguage === lang.id && (
                            <Check className="w-3.5 h-3.5 text-cyan-400" />
                          )}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Only 100% toggle */}
              <button
                onClick={() => {
                  sounds.playTap();
                  setFilterOnlyPerfect((prev) => !prev);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 border ${
                  filterOnlyPerfect
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3 h-3 text-emerald-400" />
                <span>100% Parfait</span>
              </button>
            </div>

            {/* Sort order selector */}
            <div className="flex items-center gap-1 text-slate-400 text-xs shrink-0">
              <ArrowUpDown className="w-3 h-3 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => {
                  sounds.playTap();
                  setSortBy(e.target.value as SortOption);
                }}
                className="bg-slate-950 border border-slate-800 text-slate-300 text-xs font-semibold rounded-xl px-2 py-1.5 focus:outline-none focus:border-cyan-500"
              >
                <option value="date_desc">📅 Plus récentes</option>
                <option value="date_asc">📅 Plus anciennes</option>
                <option value="score_desc">🏆 Meilleur score</option>
                <option value="xp_desc">⚡ Plus d'XP</option>
              </select>
            </div>
          </div>
        </div>

        {/* History List Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 divide-y divide-slate-800/40">
          {filteredHistory.length === 0 ? (
            /* Empty State */
            <div className="text-center py-12 px-4 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-center text-slate-400">
                <BookOpen className="w-7 h-7 stroke-[1.5]" />
              </div>
              <h3 className="text-sm font-bold text-white">
                {history.length === 0
                  ? 'Aucune leçon complétée pour le moment'
                  : 'Aucune leçon ne correspond aux filtres'}
              </h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                {history.length === 0
                  ? 'Lancez et validez votre première leçon depuis le parcours pour voir vos scores et statistiques s’afficher ici.'
                  : 'Essayez de réinitialiser vos critères de recherche ou de langue.'}
              </p>
              {history.length > 0 && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedLanguage('all');
                    setFilterOnlyPerfect(false);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold transition"
                >
                  Réinitialiser les filtres
                </button>
              )}
            </div>
          ) : (
            filteredHistory.map((item) => {
              const dateInfo = formatHistoryDate(item.completedAt);
              const lang = SUPPORTED_LANGUAGES.find((l) => l.id === item.languageId);

              return (
                <div
                  key={item.id}
                  className="pt-3 first:pt-0 p-3 rounded-2xl bg-slate-950/40 border border-slate-800/80 hover:border-slate-700 transition space-y-2.5"
                >
                  {/* Top line: Date and Language Flag */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{item.languageFlag || lang?.flag || '🌐'}</span>
                      <span className="text-[11px] font-bold text-slate-300">
                        {item.languageName || lang?.name || item.languageId}
                      </span>
                      {item.unitTitle && (
                        <>
                          <span className="text-slate-600">•</span>
                          <span className="text-[11px] text-slate-400 truncate max-w-[140px] sm:max-w-[200px]">
                            {item.unitTitle}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>{dateInfo.relative}</span>
                    </div>
                  </div>

                  {/* Main Info: Lesson Title & Score Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-white leading-snug truncate">
                        {item.lessonTitle}
                      </h4>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                        <span>
                          {item.mistakesCount === 0
                            ? '0 erreur'
                            : `${item.mistakesCount} faute${item.mistakesCount > 1 ? 's' : ''}`}
                        </span>
                        <span>•</span>
                        <span>{item.totalExercises} questions</span>
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-1">
                      {getScoreBadge(item.score, item.isPerfect)}
                    </div>
                  </div>

                  {/* Accuracy Bar */}
                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        item.score === 100
                          ? 'bg-emerald-400'
                          : item.score >= 80
                          ? 'bg-cyan-400'
                          : item.score >= 60
                          ? 'bg-amber-400'
                          : 'bg-rose-400'
                      }`}
                      style={{ width: `${Math.max(8, item.score)}%` }}
                    />
                  </div>

                  {/* Footer: Rewards gained */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-900/90 text-xs">
                    <span className="text-[11px] text-slate-500">Récompense obtenue</span>
                    <div className="flex items-center gap-3 font-black text-[11px]">
                      <span className="text-amber-400 flex items-center gap-0.5 tabular-nums">
                        <Zap className="w-3 h-3 fill-amber-400" />
                        +{item.xpEarned} XP
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-slate-900/90 border-t border-slate-800 text-center">
          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition active:scale-98"
          >
            Fermer l'historique
          </button>
        </div>
      </div>
    </div>
  );
};
