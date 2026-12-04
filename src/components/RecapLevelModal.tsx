import React, { useState, useEffect } from 'react';
import {
  X,
  Trophy,
  Crown,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Volume2,
  ArrowRight,
  Zap,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Exercise, SupportedLanguageId } from '../types';
import { getRecapExercisesForLevel } from '../utils/recapExercises';
import { getRecapLevelThreshold } from '../utils/levels';
import { sounds, speakText } from '../utils/audio';
import { matchesBaseText } from '../utils/textNormalization';

interface RecapLevelModalProps {
  level: number;
  languageId: SupportedLanguageId;
  onClose: () => void;
  onComplete: (level: number, rewardGems: number, rewardXp: number) => void;
}

export const RecapLevelModal: React.FC<RecapLevelModalProps> = ({
  level,
  languageId,
  onClose,
  onComplete,
}) => {
  const threshold = getRecapLevelThreshold(level);
  const exercises: Exercise[] = getRecapExercisesForLevel(level, languageId);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const currentExercise = exercises[currentIndex] || exercises[0];
  const rewardGems = threshold?.recapRewardGems || 100;
  const rewardXp = threshold?.recapRewardXp || 40;

  // Reset answer states on next question
  const resetQuestionState = () => {
    setSelectedOption(null);
    setSelectedWords([]);
    setIsAnswerChecked(false);
    setIsCorrect(false);
  };

  const handleSelectOption = (option: string) => {
    if (isAnswerChecked) return;
    sounds.playTap();
    setSelectedOption(option);
  };

  const handleToggleWord = (word: string, index: number) => {
    if (isAnswerChecked) return;
    sounds.playTap();
    setSelectedWords((prev) =>
      prev.includes(word) ? prev.filter((w, i) => !(w === word && i === prev.indexOf(word))) : [...prev, word]
    );
  };

  const handleCheckAnswer = () => {
    if (isAnswerChecked) return;

    let userCorrect = false;

    if (currentExercise.type === 'word_order' || currentExercise.type === 'translate') {
      const formedAnswer = selectedWords.join(' ').trim();
      const expected = Array.isArray(currentExercise.correctAnswer)
        ? currentExercise.correctAnswer[0]
        : currentExercise.correctAnswer;
      userCorrect = matchesBaseText(
        formedAnswer,
        expected,
        currentExercise.acceptableVariations
      ).isMatch;
    } else {
      const chosen = selectedOption || '';
      const expected = Array.isArray(currentExercise.correctAnswer)
        ? currentExercise.correctAnswer[0]
        : currentExercise.correctAnswer;
      userCorrect = matchesBaseText(
        chosen,
        expected,
        currentExercise.acceptableVariations
      ).isMatch;
    }

    setIsAnswerChecked(true);
    setIsCorrect(userCorrect);

    if (userCorrect) {
      sounds.playCorrect();
      setCorrectCount((prev) => prev + 1);
    } else {
      sounds.playIncorrect();
    }
  };

  const handleNextQuestion = () => {
    sounds.playTap();
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((prev) => prev + 1);
      resetQuestionState();
    } else {
      // Completed recap test!
      setIsFinished(true);
      sounds.playVictory();
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#fbbf24', '#06b6d4', '#10b981', '#ec4899'],
      });
    }
  };

  const handleFinishRecap = () => {
    sounds.playGems();
    onComplete(level, rewardGems, rewardXp);
  };

  const handleSpeakPhrase = (text: string) => {
    speakText(text, languageId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 kigo-modal-safe-top bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-in fade-in">
      <div className="relative w-full max-w-lg bg-slate-900 border-2 border-amber-500/60 rounded-3xl shadow-2xl overflow-hidden flex flex-col my-auto animate-gold-aura">
        {/* Top Header */}
        <div className="p-4 border-b border-amber-500/30 bg-gradient-to-r from-amber-950/70 via-slate-900 to-indigo-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-300 shadow-md">
              <Crown className="w-5 h-5 text-amber-400 fill-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  Récapitulatif d'Apprentissage
                </span>
                <Sparkles className="w-3 h-3 text-amber-400" />
              </div>
              <h3 className="text-sm sm:text-base font-black text-white">
                {threshold?.recapTitle || `Grand Bilan de Révision`}
              </h3>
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

        {/* Modal Body */}
        {!isFinished ? (
          <div className="p-4 sm:p-6 space-y-5">
            {/* Step Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-bold">
                  Question {currentIndex + 1} sur {exercises.length}
                </span>
                <span className="text-amber-400 font-black">
                  {Math.round(((currentIndex + 1) / exercises.length) * 100)}%
                </span>
              </div>
              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-yellow-400 rounded-full transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / exercises.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Question Card */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm sm:text-base font-bold text-white leading-snug">
                  {currentExercise.question}
                </h4>
                {currentExercise.promptAudioText && (
                  <button
                    onClick={() => handleSpeakPhrase(currentExercise.promptAudioText!)}
                    className="p-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0 transition"
                    title="Écouter la prononciation"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {currentExercise.translation && (
                <p className="text-xs text-slate-400 italic">
                  Indication : « {currentExercise.translation} »
                </p>
              )}
            </div>

            {/* Answer Options */}
            {(currentExercise.type === 'word_order' || currentExercise.type === 'translate') ? (
              <div className="space-y-3">
                <div className="min-h-12 p-3 rounded-2xl bg-slate-950/90 border border-slate-800 flex flex-wrap gap-2 items-center">
                  {selectedWords.length === 0 ? (
                    <span className="text-xs text-slate-500 italic">
                      Cliquez sur les mots ci-dessous pour former la phrase...
                    </span>
                  ) : (
                    selectedWords.map((word, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleToggleWord(word, idx)}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs shadow-sm hover:bg-amber-400 transition"
                      >
                        {word}
                      </button>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {(currentExercise.options || []).map((word, idx) => {
                    const isUsed = selectedWords.includes(word);
                    return (
                      <button
                        key={idx}
                        disabled={isAnswerChecked || isUsed}
                        onClick={() => handleToggleWord(word, idx)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
                          isUsed
                            ? 'bg-slate-900 border-slate-800 text-slate-600 opacity-40 cursor-not-allowed'
                            : 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700 active:scale-95'
                        }`}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(currentExercise.options || []).map((option, idx) => {
                  const isSelected = selectedOption === option;
                  let btnStyle = 'bg-slate-950/60 border-slate-800 text-slate-200 hover:bg-slate-800';

                  if (isAnswerChecked) {
                    const expected = Array.isArray(currentExercise.correctAnswer)
                      ? currentExercise.correctAnswer[0]
                      : currentExercise.correctAnswer;
                    if (option.trim().toLowerCase() === expected.trim().toLowerCase()) {
                      btnStyle = 'bg-emerald-950/80 border-emerald-500 text-emerald-300 font-bold';
                    } else if (isSelected) {
                      btnStyle = 'bg-rose-950/80 border-rose-500 text-rose-300 font-bold';
                    }
                  } else if (isSelected) {
                    btnStyle = 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold ring-2 ring-amber-400/30';
                  }

                  return (
                    <button
                      key={idx}
                      disabled={isAnswerChecked}
                      onClick={() => handleSelectOption(option)}
                      className={`p-3 rounded-2xl border text-left text-xs sm:text-sm transition flex items-center justify-between gap-2 cursor-pointer ${btnStyle}`}
                    >
                      <span>{option}</span>
                      {isSelected && !isAnswerChecked && (
                        <div className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Answer Feedback Banner */}
            {isAnswerChecked && (
              <div
                className={`p-3.5 rounded-2xl border flex items-start gap-2.5 animate-in fade-in ${
                  isCorrect
                    ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
                }`}
              >
                {isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5 text-xs">
                  <h5 className="font-bold">
                    {isCorrect ? 'Excellente réponse !' : 'Oups, ce n\'est pas tout à fait ça.'}
                  </h5>
                  <p className="text-slate-300">{currentExercise.explanation}</p>
                </div>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="pt-2">
              {!isAnswerChecked ? (
                <button
                  id="recap-check-btn"
                  disabled={!selectedOption && selectedWords.length === 0}
                  onClick={handleCheckAnswer}
                  className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-black text-sm tracking-wide transition shadow-lg shadow-amber-500/25 active:scale-98 cursor-pointer"
                >
                  Vérifier ma réponse
                </button>
              ) : (
                <button
                  id="recap-next-btn"
                  onClick={handleNextQuestion}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-sm tracking-wide transition shadow-lg shadow-emerald-500/25 active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>
                    {currentIndex + 1 < exercises.length ? 'Question suivante' : 'Finaliser le bilan'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* COMPLETION CELEBRATION SCREEN                                            */
          /* ========================================================================= */
          <div className="p-6 text-center space-y-6">
            <div className="relative my-2 flex justify-center">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-amber-500/30 via-yellow-400/20 to-amber-300/30 border-2 border-amber-400 flex items-center justify-center shadow-2xl shadow-amber-500/40 ring-8 ring-amber-500/10">
                <Crown className="w-12 h-12 text-amber-400 fill-amber-400" />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 inline-block">
                Bilan d'Apprentissage Validé !
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-white">
                Félicitations pour cette révision !
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 max-w-sm mx-auto leading-relaxed">
                Vous avez réussi avec brio ce grand récapitulatif mixte. Vos acquis sont désormais solidement consolidés !
              </p>
            </div>

            {/* Score & Rewards Box */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-amber-500/40 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300 px-2">
                <span>Score de réussite :</span>
                <span className="text-emerald-400 font-black text-sm">
                  {correctCount} / {exercises.length} correctes ({Math.round((correctCount / exercises.length) * 100)}%)
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <span className="text-base font-black text-emerald-300 tabular-nums">
                    {correctCount} / {exercises.length} réussis
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 flex items-center justify-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400 fill-amber-400" />
                  <span className="text-base font-black text-amber-300 tabular-nums">+{rewardXp} XP</span>
                </div>
              </div>
            </div>

            <button
              id="recap-claim-rewards-btn"
              onClick={handleFinishRecap}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm tracking-wide transition shadow-xl shadow-amber-500/30 active:scale-98 cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-slate-950 fill-slate-950" />
              <span>Encaisser & Valider le Récapitulatif</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
