import React, { useState } from 'react';
import { X, Volume2, RotateCcw, Check, Sparkles, BookOpen, Layers, Award, ArrowRight } from 'lucide-react';
import { VocabularyCard, SupportedLanguageId } from '../types';
import { sounds, speakText } from '../utils/audio';

interface VocabularyVaultModalProps {
  languageId: SupportedLanguageId;
  cards: VocabularyCard[];
  onUpdateCardMastery: (cardId: string, level: 'nouveau' | 'consolidation' | 'maitrise') => void;
  onAwardXp: (amount: number) => void;
  onClose: () => void;
}

export const VocabularyVaultModal: React.FC<VocabularyVaultModalProps> = ({
  languageId,
  cards,
  onUpdateCardMastery,
  onAwardXp,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | 'nouveau' | 'consolidation' | 'maitrise'>('all');
  const [drillMode, setDrillMode] = useState(false);
  const [drillIndex, setDrillIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  const filteredCards = cards.filter((c) => {
    if (filter === 'all') return true;
    return c.masteryLevel === filter;
  });

  const activeDrillCard = filteredCards[drillIndex] || filteredCards[0];

  const handleRate = (level: 'nouveau' | 'consolidation' | 'maitrise') => {
    sounds.playTap();
    if (!activeDrillCard) return;

    onUpdateCardMastery(activeDrillCard.id, level);
    setReviewedCount((prev) => prev + 1);

    if (level === 'maitrise') {
      sounds.playCorrect();
      onAwardXp(5);
    }

    setIsFlipped(false);
    if (drillIndex + 1 < filteredCards.length) {
      setDrillIndex((prev) => prev + 1);
    } else {
      // Completed drill batch
      sounds.playVictory();
      setDrillMode(false);
      setDrillIndex(0);
    }
  };

  const handlePlayAudio = (e: React.MouseEvent, text: string) => {
    e.stopPropagation();
    sounds.playTap();
    speakText(text, languageId, 'normal');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 kigo-modal-safe-top animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh]">
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Coffre Vocabulaire & SRS</h2>
              <p className="text-[11px] text-slate-400">Répétition espacée active • {cards.length} termes mémorisés</p>
            </div>
          </div>

          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drill Mode or List View */}
        {drillMode && activeDrillCard ? (
          <div className="p-6 flex-1 flex flex-col items-center justify-between space-y-6 overflow-y-auto">
            <div className="w-full flex items-center justify-between text-xs text-slate-400">
              <span>Carte {drillIndex + 1} sur {filteredCards.length}</span>
              <button
                onClick={() => setDrillMode(false)}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
              >
                Quitter l'entraînement
              </button>
            </div>

            {/* Flashcard with 3D Flip */}
            <div
              onClick={() => {
                sounds.playTap();
                setIsFlipped(!isFlipped);
              }}
              className="w-full min-h-[220px] rounded-2xl bg-gradient-to-b from-slate-800/90 to-slate-900/90 border border-slate-700/80 p-6 flex flex-col items-center justify-center text-center cursor-pointer shadow-lg hover:border-indigo-500/50 transition duration-200 relative group"
            >
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider absolute top-4 left-4">
                {isFlipped ? 'Traduction & Exemple' : 'Terme cible (Touchez pour retourner)'}
              </span>

              {!isFlipped ? (
                <div className="space-y-3">
                  <h3 className="text-3xl font-extrabold text-white tracking-tight">
                    {activeDrillCard.targetWord}
                  </h3>
                  {activeDrillCard.phoneticIpa && (
                    <div className="text-sm font-mono text-indigo-300">
                      /{activeDrillCard.phoneticIpa}/
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handlePlayAudio(e, activeDrillCard.targetWord)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 text-xs font-semibold mt-2 transition"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Prononcer</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <h3 className="text-2xl font-bold text-emerald-400">
                    {activeDrillCard.translation}
                  </h3>
                  {activeDrillCard.exampleSentence && (
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-left space-y-1">
                      <div className="text-slate-200 font-medium">{activeDrillCard.exampleSentence}</div>
                      {activeDrillCard.exampleTranslation && (
                        <div className="text-slate-400 italic">"{activeDrillCard.exampleTranslation}"</div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Self-Rating Rating Buttons */}
            <div className="w-full space-y-2">
              <span className="text-[11px] text-slate-400 block text-center">Évaluez votre niveau de mémorisation :</span>
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleRate('nouveau')}
                  className="py-2.5 px-3 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 text-rose-300 text-xs font-bold transition active:scale-95"
                >
                  À revoir
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('consolidation')}
                  className="py-2.5 px-3 rounded-xl bg-amber-950/40 hover:bg-amber-900/60 border border-amber-800/60 text-amber-300 text-xs font-bold transition active:scale-95"
                >
                  Moyen
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('maitrise')}
                  className="py-2.5 px-3 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/60 text-emerald-300 text-xs font-bold transition active:scale-95"
                >
                  Maîtrisé (+5 XP)
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 flex-1 flex flex-col space-y-4 overflow-y-auto">
            {/* Filter Tabs + Quick Practice CTA */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                {(['all', 'nouveau', 'consolidation', 'maitrise'] as const).map((key) => (
                  <button
                    key={key}
                    onClick={() => {
                      sounds.playTap();
                      setFilter(key);
                    }}
                    className={`px-3 py-1 rounded-lg font-medium transition ${
                      filter === key
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {key === 'all'
                      ? 'Tous'
                      : key === 'nouveau'
                      ? 'À réviser'
                      : key === 'consolidation'
                      ? 'En cours'
                      : 'Maîtrisés'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  sounds.playTap();
                  setDrillMode(true);
                  setDrillIndex(0);
                  setIsFlipped(false);
                }}
                disabled={filteredCards.length === 0}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Session Flashcards (1 min)</span>
              </button>
            </div>

            {/* Vocabulary Card List */}
            {filteredCards.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs space-y-2">
                <BookOpen className="w-8 h-8 mx-auto text-slate-600" />
                <p>Aucun mot dans cette catégorie pour l'instant.</p>
                <p className="text-[11px] text-slate-500">
                  Complétez des leçons pour enrichir votre coffre lexical.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredCards.map((card) => (
                  <div
                    key={card.id}
                    className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 flex items-center justify-between gap-3 group transition"
                  >
                    <div className="space-y-0.5 truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white truncate">
                          {card.targetWord}
                        </span>
                        {card.phoneticIpa && (
                          <span className="text-[10px] font-mono text-slate-400">
                            /{card.phoneticIpa}/
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400 block truncate">
                        {card.translation}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handlePlayAudio(e, card.targetWord)}
                        title="Écouter la prononciation"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>

                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider ${
                          card.masteryLevel === 'maitrise'
                            ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/50'
                            : card.masteryLevel === 'consolidation'
                            ? 'bg-amber-950/80 text-amber-300 border border-amber-800/50'
                            : 'bg-rose-950/80 text-rose-300 border border-rose-800/50'
                        }`}
                      >
                        {card.masteryLevel === 'maitrise'
                          ? 'Acquis'
                          : card.masteryLevel === 'consolidation'
                          ? 'En cours'
                          : 'À revoir'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-900/90 text-right">
          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
