import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Volume2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Zap,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Award,
  Layers,
  Check,
  Flame,
  HelpCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { VocabularyCard, SupportedLanguageId } from '../types';
import { sounds, speakText } from '../utils/audio';
import { UNITS_DATA, SUPPORTED_LANGUAGES } from '../data/learningData';

interface QuickVocabQuizModalProps {
  languageId: SupportedLanguageId;
  cards: VocabularyCard[];
  onUpdateCardMastery: (cardId: string, level: 'nouveau' | 'consolidation' | 'maitrise') => void;
  onAwardXp: (amount: number) => void;
  onAwardGems: (amount: number) => void;
  onClose: () => void;
}

interface QuizQuestion {
  id: string;
  cardId?: string;
  targetWord: string;
  phoneticIpa?: string;
  correctAnswer: string;
  options: string[];
  exampleSentence?: string;
  exampleTranslation?: string;
  prompt: string;
  type: 'target_to_fr' | 'fr_to_target' | 'audio_pick';
}

export const QuickVocabQuizModal: React.FC<QuickVocabQuizModalProps> = ({
  languageId,
  cards,
  onUpdateCardMastery,
  onAwardXp,
  onAwardGems,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [masteredThisSession, setMasteredThisSession] = useState<string[]>([]);
  const [quizKey, setQuizKey] = useState(0); // for replay

  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.id === languageId) || SUPPORTED_LANGUAGES[0];

  // 1. Generate 5 questions based on consolidation cards
  const questions: QuizQuestion[] = useMemo(() => {
    // Filter consolidation cards for the active language
    const langCards = cards.filter((c) => !c.languageId || c.languageId === languageId);
    let consolidationCards = langCards.filter((c) => c.masteryLevel === 'consolidation');

    // If fewer than 5 consolidation cards, supplement with other cards of the language
    if (consolidationCards.length < 5) {
      const otherCards = langCards.filter((c) => c.masteryLevel !== 'consolidation');
      consolidationCards = [...consolidationCards, ...otherCards];
    }

    // If still fewer than 5, generate synthetic fallback cards from guidebook keyPhrases
    if (consolidationCards.length < 5) {
      const unitList = UNITS_DATA[languageId] || [];
      const extractedCards: VocabularyCard[] = [];
      unitList.forEach((u, uIdx) => {
        u.guidebook?.keyPhrases.forEach((kp, kpIdx) => {
          extractedCards.push({
            id: `guidebook-${uIdx}-${kpIdx}`,
            targetWord: kp.phrase,
            translation: kp.translation,
            languageId,
            masteryLevel: 'consolidation',
            timesReviewed: 1,
          });
        });
      });
      consolidationCards = [...consolidationCards, ...extractedCards];
    }

    // Shuffle and pick 5 cards
    const pool = [...consolidationCards].sort(() => 0.5 - Math.random()).slice(0, 5);

    // All available translations in pool for distractors
    const allTranslations = Array.from(
      new Set(langCards.map((c) => c.translation).filter(Boolean))
    );
    const allTargetWords = Array.from(
      new Set(langCards.map((c) => c.targetWord).filter(Boolean))
    );

    // Fallback distractors if library is small
    const defaultTranslations = [
      'Bonjour / Salut',
      'Merci beaucoup',
      'S\'il vous plaît',
      'Excusez-moi',
      'Ravi de faire votre connaissance',
      'À plus tard',
      'Combien ça coûte ?',
      'Je voudrais commander',
      'Où est la gare ?',
      'Bienvenue',
    ];

    return pool.map((card, idx): QuizQuestion => {
      // Alternate question styles for engagement
      const questionType: 'target_to_fr' | 'fr_to_target' | 'audio_pick' =
        idx % 3 === 0 ? 'target_to_fr' : idx % 3 === 1 ? 'audio_pick' : 'fr_to_target';

      let prompt = `Que signifie « ${card.targetWord} » ?`;
      let correctAnswer = card.translation;
      let distractorPool = allTranslations.filter((t) => t !== card.translation);

      if (distractorPool.length < 3) {
        distractorPool = [...distractorPool, ...defaultTranslations.filter((t) => t !== card.translation)];
      }

      if (questionType === 'fr_to_target') {
        prompt = `Comment traduit-on « ${card.translation} » en ${currentLang.name} ?`;
        correctAnswer = card.targetWord;
        distractorPool = allTargetWords.filter((w) => w !== card.targetWord);
      } else if (questionType === 'audio_pick') {
        prompt = `Écoutez le terme et choisissez sa traduction exacte :`;
        correctAnswer = card.translation;
      }

      // Pick 3 random distractors
      const shuffledDistractors = distractorPool.sort(() => 0.5 - Math.random()).slice(0, 3);
      const options = [correctAnswer, ...shuffledDistractors].sort(() => 0.5 - Math.random());

      return {
        id: `q-${idx}-${card.id}`,
        cardId: card.id,
        targetWord: card.targetWord,
        phoneticIpa: card.phoneticIpa,
        correctAnswer,
        options,
        exampleSentence: card.exampleSentence,
        exampleTranslation: card.exampleTranslation,
        prompt,
        type: questionType,
      };
    });
  }, [cards, languageId, currentLang.name, quizKey]);

  const currentQ = questions[currentIndex] || questions[0];

  // Auto-play audio when audio_pick question is loaded
  useEffect(() => {
    if (currentQ?.type === 'audio_pick' && !isAnswerChecked) {
      speakText(currentQ.targetWord, languageId, 'normal');
    }
  }, [currentIndex, currentQ, languageId, isAnswerChecked]);

  // Keyboard navigation (1-4 to select, Enter to check / next)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isComplete) return;

      if (!isAnswerChecked) {
        const num = parseInt(e.key, 10);
        if (num >= 1 && num <= currentQ.options.length) {
          e.preventDefault();
          sounds.playTap();
          setSelectedOption(currentQ.options[num - 1]);
        }
        if (e.key === 'Enter' && selectedOption) {
          e.preventDefault();
          handleCheckAnswer();
        }
      } else {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleNextQuestion();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAnswerChecked, selectedOption, isComplete, currentQ]);

  const handleCheckAnswer = () => {
    if (!selectedOption || isAnswerChecked) return;

    setIsAnswerChecked(true);
    const isCorrect = selectedOption === currentQ.correctAnswer;

    if (isCorrect) {
      sounds.playCorrect();
      setScore((prev) => prev + 1);

      // Promote to mastery in SRS if card exists!
      if (currentQ.cardId) {
        onUpdateCardMastery(currentQ.cardId, 'maitrise');
        setMasteredThisSession((prev) => [...prev, currentQ.targetWord]);
      }
    } else {
      sounds.playIncorrect();
      // Keep in consolidation
      if (currentQ.cardId) {
        onUpdateCardMastery(currentQ.cardId, 'consolidation');
      }
    }
  };

  const handleNextQuestion = () => {
    sounds.playTap();
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswerChecked(false);
    } else {
      // Completed quiz
      setIsComplete(true);
      const finalScore = score + (selectedOption === currentQ.correctAnswer ? 0 : 0);
      const earnedXp = Math.max(10, finalScore * 6);
      const earnedGems = finalScore >= 4 ? 10 : 5;

      onAwardXp(earnedXp);
      onAwardGems(earnedGems);

      sounds.playVictory();
      if (finalScore >= 3) {
        confetti({
          particleCount: 55,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#06b6d4', '#10b981', '#f59e0b'],
        });
      }
    }
  };

  const handleRestartQuiz = () => {
    sounds.playTap();
    setQuizKey((k) => k + 1);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswerChecked(false);
    setScore(0);
    setIsComplete(false);
    setMasteredThisSession([]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 kigo-modal-safe-top overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white">Test de Vocabulaire Rapide</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Mode Consolidation
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Quiz de 5 questions pour valider l'ancrage en {currentLang.name} {currentLang.flag}
              </p>
            </div>
          </div>

          <button
            id="close-quick-vocab-quiz-btn"
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quiz Body */}
        {!isComplete ? (
          <div className="p-5 flex-1 flex flex-col justify-between space-y-5 overflow-y-auto">
            {/* Progress and Score Header */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-slate-300">
                  Question {currentIndex + 1} / {questions.length}
                </span>
                <span className="font-bold text-amber-400">
                  Score : {score} / {currentIndex + (isAnswerChecked && selectedOption === currentQ.correctAnswer ? 1 : 0)}
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${((currentIndex + (isAnswerChecked ? 1 : 0)) / questions.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Prompt Question Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-800/80 to-slate-950 border border-slate-700/80 text-center space-y-3 relative shadow-inner">
              <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                Terme en consolidation
              </span>

              <div className="flex items-center justify-center gap-3">
                <h4 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {currentQ.targetWord}
                </h4>
                <button
                  type="button"
                  id="quiz-listen-word-btn"
                  onClick={() => speakText(currentQ.targetWord, languageId, 'normal')}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white transition active:scale-95 cursor-pointer"
                  title="Écouter la prononciation"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>

              {currentQ.phoneticIpa && (
                <div className="text-xs font-mono text-indigo-300">
                  /{currentQ.phoneticIpa}/
                </div>
              )}

              <p className="text-xs font-medium text-slate-300 pt-1">
                {currentQ.prompt}
              </p>
            </div>

            {/* Options List */}
            <div className="space-y-2">
              {currentQ.options.map((opt, oIdx) => {
                const isSelected = selectedOption === opt;
                let btnStyle = 'bg-slate-950/70 hover:bg-slate-800/90 border-slate-800 text-slate-200';

                if (isAnswerChecked) {
                  if (opt === currentQ.correctAnswer) {
                    btnStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-200 font-bold';
                  } else if (isSelected) {
                    btnStyle = 'bg-rose-500/20 border-rose-500 text-rose-200';
                  } else {
                    btnStyle = 'bg-slate-950/40 border-slate-900 text-slate-500 opacity-60';
                  }
                } else if (isSelected) {
                  btnStyle = 'bg-amber-500/15 border-amber-500/60 text-amber-200 font-bold';
                }

                return (
                  <button
                    key={opt}
                    disabled={isAnswerChecked}
                    onClick={() => {
                      sounds.playTap();
                      setSelectedOption(opt);
                    }}
                    className={`w-full p-3 rounded-2xl border text-xs sm:text-sm text-left transition flex items-center justify-between cursor-pointer active:scale-98 ${btnStyle}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-slate-800 text-slate-400 font-mono text-[11px] flex items-center justify-center shrink-0">
                        {oIdx + 1}
                      </span>
                      <span className="truncate">{opt}</span>
                    </div>

                    {isAnswerChecked && opt === currentQ.correctAnswer && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Answer Feedback Card when checked */}
            {isAnswerChecked && (
              <div
                className={`p-3.5 rounded-2xl border text-xs space-y-1.5 animate-in fade-in zoom-in-95 ${
                  selectedOption === currentQ.correctAnswer
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  {selectedOption === currentQ.correctAnswer ? (
                    <>
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span>Bravo ! Terme validé et promu au niveau « Maîtrise »</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-rose-400" />
                      <span>Réponse correcte : « {currentQ.correctAnswer} »</span>
                    </>
                  )}
                </div>

                {currentQ.exampleSentence && (
                  <div className="text-[11px] text-slate-300 pt-1 border-t border-slate-800/80">
                    <p className="italic">« {currentQ.exampleSentence} »</p>
                    {currentQ.exampleTranslation && (
                      <p className="text-slate-400 mt-0.5">({currentQ.exampleTranslation})</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons: Check or Next */}
            <div className="pt-2">
              {!isAnswerChecked ? (
                <button
                  id="validate-quiz-answer-btn"
                  disabled={!selectedOption}
                  onClick={handleCheckAnswer}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                    selectedOption
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer shadow-md'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-60'
                  }`}
                >
                  <span>Valider la réponse</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  id="next-quiz-question-btn"
                  onClick={handleNextQuestion}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-2 shadow-md active:scale-98 cursor-pointer"
                >
                  <span>{currentIndex + 1 < questions.length ? 'Question suivante' : 'Voir le bilan du test'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Completion Screen */
          <div className="p-6 flex-1 flex flex-col justify-between space-y-6 text-center overflow-y-auto">
            <div className="space-y-3">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg">
                <Award className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-xl font-black text-white">Test Rapide Terminé !</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Consolidation de vocabulaire en {currentLang.name}
                </p>
              </div>

              {/* Score Display Card */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="text-3xl font-black text-amber-400">{score} / 5</div>
                <div className="text-xs font-bold text-slate-300">
                  {score === 5
                    ? '✨ Parfait ! Tous les termes ont été assimilés avec succès.'
                    : score >= 3
                    ? '👍 Bon résultat ! Vos termes consolidés progressent vers la maîtrise.'
                    : '💪 Continuez à vous entraîner pour ancrer ces termes dans le SRS.'}
                </div>
              </div>

              {/* Rewards Earned */}
              <div className="grid grid-cols-2 gap-3 text-left">
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block font-medium">XP Gagné</span>
                  <span className="text-base font-bold text-amber-400 tabular-nums">+{Math.max(10, score * 6)} XP</span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block font-medium">Termes validés</span>
                  <span className="text-base font-bold text-emerald-400 tabular-nums">{masteredThisSession.length} acquis</span>
                </div>
              </div>

              {/* Mastered Terms in this session */}
              {masteredThisSession.length > 0 && (
                <div className="p-3 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 text-left space-y-1.5">
                  <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{masteredThisSession.length} terme(s) promu(s) en « Maîtrise » :</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {masteredThisSession.map((term) => (
                      <span
                        key={term}
                        className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-200 text-[11px] font-bold border border-emerald-500/30"
                      >
                        {term}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-2">
              <button
                id="replay-vocab-quiz-btn"
                onClick={handleRestartQuiz}
                className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-98"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Rejouer un test (5 nouveaux termes)</span>
              </button>

              <button
                id="finish-vocab-quiz-btn"
                onClick={() => {
                  sounds.playTap();
                  onClose();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold text-xs transition cursor-pointer"
              >
                Retour au parcours d'apprentissage
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
