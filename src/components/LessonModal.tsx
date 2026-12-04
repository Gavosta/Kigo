import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  Volume2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  RotateCcw,
  Mic,
  Keyboard,
  Headphones,
  Info,
  Check,
  Zap,
  Gauge,
  SlidersHorizontal,
  BookOpen,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Lesson, Exercise, SupportedLanguageId } from '../types';
import { sounds, speakText } from '../utils/audio';
import { DualSpeedSpeaker } from './DualSpeedSpeaker';
import { AudioWaveformVisualizer } from './AudioWaveformVisualizer';
import { matchesBaseText } from '../utils/textNormalization';

interface LessonModalProps {
  lesson: Lesson;
  languageId: SupportedLanguageId;
  hearts: number;
  onComplete: (xpGained: number, gemsGained: number, scoreDetails?: { score: number; mistakes: number; total: number }) => void;
  onLoseHeart: () => void;
  onRefillHearts: () => void;
  onClose: () => void;
}

export const LessonModal: React.FC<LessonModalProps> = ({
  lesson,
  languageId,
  hearts,
  onComplete,
  onLoseHeart,
  onRefillHearts,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  // Mistake & Score tracking
  const [mistakesSet, setMistakesSet] = useState<Set<number>>(new Set());
  const [totalMistakesCount, setTotalMistakesCount] = useState<number>(0);

  // Word Bank sentence state
  const [wordOrderAnswer, setWordOrderAnswer] = useState<string[]>([]);
  const [availableWords, setAvailableWords] = useState<string[]>([]);
  const [useFreeTyping, setUseFreeTyping] = useState<boolean>(false);

  // Typed input state
  const [typedAnswer, setTypedAnswer] = useState('');

  // Vocal speech recognition state
  const [isListening, setIsListening] = useState(false);
  const [speechTranscript, setSpeechTranscript] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [speechAccuracy, setSpeechAccuracy] = useState<number | null>(null);
  const [highlightedSpeechWords, setHighlightedSpeechWords] = useState<{ word: string; isCorrect: boolean }[]>([]);

  // Match pairs state
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);

  // Audio playing indicator
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Evaluation status: 'answering' | 'correct' | 'incorrect' | 'complete'
  const [status, setStatus] = useState<'answering' | 'correct' | 'incorrect' | 'complete'>('answering');
  const [shake, setShake] = useState(false);
  const [accentNotice, setAccentNotice] = useState<string | null>(null);

  const currentExercise: Exercise = lesson.exercises[currentIndex];
  const progressPercent = Math.round(((currentIndex) / lesson.exercises.length) * 100);

  const shuffledRightPairs = useMemo(() => {
    const pairs = currentExercise.pairs || [];
    if (pairs.length <= 1) return pairs;
    const arr = [...pairs];
    let seed = 0;
    for (let i = 0; i < currentExercise.id.length; i++) {
      seed = (seed * 31 + currentExercise.id.charCodeAt(i)) >>> 0;
    }
    for (let i = arr.length - 1; i > 0; i--) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    // Avoid exact identical order when 2+ pairs exist
    if (arr.every((p, idx) => p.right === pairs[idx].right)) {
      const first = arr.shift()!;
      arr.push(first);
    }
    return arr;
  }, [currentExercise.id, currentExercise.pairs]);

  // Speech recognition compatibility check
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setSpeechSupported(!!SpeechRecognition);
    }
  }, []);

  // Initialize exercise state
  useEffect(() => {
    setSelectedOption(null);
    setSelectedLeft(null);
    setTypedAnswer('');
    setSpeechTranscript('');
    setSpeechAccuracy(null);
    setHighlightedSpeechWords([]);
    setIsListening(false);
    setStatus('answering');
    setAccentNotice(null);
    setUseFreeTyping(false);

    if (currentExercise.type === 'word_order' || currentExercise.type === 'dictation_words') {
      const words = [...(currentExercise.options || [])];
      setAvailableWords(words);
      setWordOrderAnswer([]);
    } else if (currentExercise.type === 'match_pairs') {
      setMatchedPairs([]);
    }

    // Auto-pronounce prompt if available
    if (currentExercise.promptAudioText) {
      setIsPlayingAudio(true);
      speakText(currentExercise.promptAudioText, languageId, 'normal');
      const timer = setTimeout(() => {
        setIsPlayingAudio(false);
      }, 1400);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, currentExercise, languageId]);

  // Handle word order token addition
  const handlePickWord = useCallback((word: string, index: number) => {
    sounds.playTap();
    // Play subtle pronunciation of the chosen word
    speakText(word, languageId, 'normal');
    setAvailableWords((prev) => prev.filter((_, i) => i !== index));
    setWordOrderAnswer((prev) => [...prev, word]);
  }, [languageId]);

  // Handle word token removal
  const handleUnpickWord = useCallback((word: string, index: number) => {
    sounds.playTap();
    setWordOrderAnswer((prev) => prev.filter((_, i) => i !== index));
    setAvailableWords((prev) => [...prev, word]);
  }, []);

  // Handle pair matching
  const handleLeftClick = (leftText: string) => {
    sounds.playTap();
    if (matchedPairs.includes(leftText)) return;
    setSelectedLeft(leftText);
  };

  const handleRightClick = (rightText: string) => {
    if (!selectedLeft) return;
    sounds.playTap();

    const pair = currentExercise.pairs?.find((p) => p.left === selectedLeft);
    if (pair && pair.right === rightText) {
      sounds.playCorrect();
      const updated = [...matchedPairs, selectedLeft];
      setMatchedPairs(updated);
      setSelectedLeft(null);

      if (updated.length === (currentExercise.pairs?.length || 0)) {
        setStatus('correct');
      }
    } else {
      sounds.playIncorrect();
      setShake(true);
      setTimeout(() => setShake(false), 400);
      setSelectedLeft(null);
    }
  };

  // Pronunciation Evaluation calculation
  const evaluateSpeechAccuracy = (transcript: string, target: string) => {
    const cleanT = transcript.toLowerCase().trim().replace(/[.,/#!$%^&*;:{}=\-_`~()¿?¡!]/g, '').split(/\s+/).filter(Boolean);
    const cleanE = target.toLowerCase().trim().replace(/[.,/#!$%^&*;:{}=\-_`~()¿?¡!]/g, '').split(/\s+/).filter(Boolean);

    let matchCount = 0;
    const wordsComparison = cleanE.map((expectedWord) => {
      const isMatch = cleanT.some((spoken) => matchesBaseText(spoken, expectedWord).isMatch);
      if (isMatch) matchCount++;
      return { word: expectedWord, isCorrect: isMatch };
    });

    const accuracy = Math.round((matchCount / Math.max(1, cleanE.length)) * 100);
    setSpeechAccuracy(accuracy);
    setHighlightedSpeechWords(wordsComparison);
    return accuracy;
  };

  // Start Web Speech Recognition
  const startSpeechRecognition = () => {
    setSpeechNotice(null);
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechNotice("Le micro direct n'est pas disponible sur cet appareil. Prononcez la phrase puis validez ci-dessous.");
      return;
    }

    const langMap: Record<string, string> = {
      es: 'es-ES',
      en: 'en-US',
      ja: 'ja-JP',
      it: 'it-IT',
      de: 'de-DE',
      fr: 'fr-FR',
      pt: 'pt-BR',
      zh: 'zh-CN',
      ar: 'ar-SA',
      ru: 'ru-RU',
      ko: 'ko-KR',
      nl: 'nl-NL',
    };

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = langMap[languageId] || 'es-ES';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        sounds.playTap();
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setSpeechTranscript(transcript);
        setIsListening(false);
        sounds.playTap();

        const expected = Array.isArray(currentExercise.correctAnswer)
          ? currentExercise.correctAnswer.join(' ')
          : currentExercise.correctAnswer;
        evaluateSpeechAccuracy(transcript, expected);
      };

      recognition.onerror = () => {
        setIsListening(false);
        setSpeechNotice("Micro indisponible ici : prononcez à voix haute puis utilisez l'auto-évaluation.");
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechNotice("Micro indisponible ici : prononcez à voix haute puis utilisez l'auto-évaluation.");
    }
  };

  // Check / Validate Answer
  const handleCheck = useCallback(() => {
    if (status !== 'answering') return;

    let isCorrect = false;
    let hadExactAccents = true;
    const expected = Array.isArray(currentExercise.correctAnswer)
      ? currentExercise.correctAnswer.join(' ')
      : currentExercise.correctAnswer;

    if (
      currentExercise.type === 'multiple_choice' ||
      currentExercise.type === 'listen_pick'
    ) {
      isCorrect = selectedOption === currentExercise.correctAnswer;
    } else if (currentExercise.type === 'fill_blank') {
      if (selectedOption) {
        const check = matchesBaseText(selectedOption, expected, currentExercise.acceptableVariations);
        isCorrect = check.isMatch;
        hadExactAccents = check.hadExactAccents;
      }
    } else if (
      currentExercise.type === 'word_order' ||
      currentExercise.type === 'dictation_words'
    ) {
      const answerText = useFreeTyping ? typedAnswer : wordOrderAnswer.join(' ');
      const check = matchesBaseText(answerText, expected, currentExercise.acceptableVariations);
      isCorrect = check.isMatch;
      hadExactAccents = check.hadExactAccents;
    } else if (currentExercise.type === 'dictation_typed') {
      const check = matchesBaseText(typedAnswer, expected, currentExercise.acceptableVariations);
      isCorrect = check.isMatch;
      hadExactAccents = check.hadExactAccents;
    } else if (currentExercise.type === 'dictation_vocal') {
      const check = matchesBaseText(speechTranscript, expected, currentExercise.acceptableVariations);
      isCorrect = check.isMatch || (speechAccuracy !== null && speechAccuracy >= 70);
      hadExactAccents = check.hadExactAccents;
    }

    if (isCorrect) {
      sounds.playCorrect();
      if (!hadExactAccents) {
        setAccentNotice(`Variante acceptée ! Orthographe exacte : "${expected}"`);
      } else {
        setAccentNotice(null);
      }
      setStatus('correct');
    } else {
      sounds.playIncorrect();
      setMistakesSet((prev) => new Set(prev).add(currentIndex));
      setTotalMistakesCount((prev) => prev + 1);
      setStatus('incorrect');
      setShake(true);
      setTimeout(() => setShake(false), 400);
      onLoseHeart();
    }
  }, [status, currentExercise, selectedOption, useFreeTyping, typedAnswer, wordOrderAnswer, speechTranscript, speechAccuracy, onLoseHeart, currentIndex]);

  // Next exercise or finish
  const handleNext = useCallback(() => {
    sounds.playTap();
    if (currentIndex + 1 < lesson.exercises.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setStatus('complete');
      sounds.playVictory();
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#10b981', '#6366f1', '#f59e0b'],
      });
    }
  }, [currentIndex, lesson.exercises.length]);

  // Global Keyboard Shortcuts (1-9 to pick word tokens, Backspace to undo, Enter to check/continue)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts if user is typing in a free-text input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (status === 'answering') handleCheck();
          else handleNext();
        }
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (status === 'answering') handleCheck();
        else handleNext();
      } else if (e.key === 'Backspace' && status === 'answering') {
        if (wordOrderAnswer.length > 0) {
          e.preventDefault();
          const lastIdx = wordOrderAnswer.length - 1;
          handleUnpickWord(wordOrderAnswer[lastIdx], lastIdx);
        }
      } else if (status === 'answering' && (currentExercise.type === 'word_order' || currentExercise.type === 'dictation_words')) {
        const num = parseInt(e.key, 10);
        if (!isNaN(num) && num >= 1 && num <= availableWords.length) {
          e.preventDefault();
          handlePickWord(availableWords[num - 1], num - 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, wordOrderAnswer, availableWords, currentExercise.type, handleCheck, handleNext, handlePickWord, handleUnpickWord]);

  const isDictation =
    currentExercise.type === 'dictation_words' ||
    currentExercise.type === 'dictation_typed' ||
    currentExercise.type === 'dictation_vocal';

  return (
    <div className="fixed inset-0 z-50 kigo-modal-safe-top bg-slate-950 flex flex-col justify-between max-w-2xl mx-auto overflow-hidden animate-in fade-in duration-200 border-x border-slate-900/80">
      {/* Top Bar: Clean, Adult Architecture with Progress & Focus Indicator */}
      <div className="px-5 py-3.5 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <button
          id="close-lesson-modal-btn"
          onClick={() => {
            sounds.playTap();
            onClose();
          }}
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 transition active:scale-95"
          title="Fermer la session"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Minimalist Progress Meter */}
        <div className="flex-1 flex items-center gap-3">
          <div className="flex-1 bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-800">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap tabular-nums">
            {currentIndex + 1} / {lesson.exercises.length}
          </span>
        </div>

        {/* Session XP Indicator */}
        <div className="flex items-center gap-1 text-amber-400 font-bold text-xs tabular-nums shrink-0">
          <Zap className="w-4 h-4" />
          <span>+{lesson.xpReward} XP</span>
        </div>
      </div>

      {/* Main Exercise View or Completion Screen */}
      <div className="flex-1 overflow-y-auto px-5 py-6 flex flex-col justify-center">
        {status === 'complete' ? (() => {
          const totalExercisesCount = lesson.exercises.length;
          const exercisesWithErrors = mistakesSet.size;
          const calculatedScore = Math.max(0, Math.round(((totalExercisesCount - exercisesWithErrors) / Math.max(1, totalExercisesCount)) * 100));
          const isPerfectScore = exercisesWithErrors === 0;

          return (
            /* Mature Completion State */
            <div className="text-center py-6 px-4 space-y-5 max-w-md mx-auto">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-lg">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-2xl font-bold text-white tracking-tight">
                  Module validé avec maîtrise
                </h2>
                <p className="text-slate-400 text-xs">
                  Excellente assimilation linguistique. Vos nouveaux acquis ont été synchronisés dans votre historique et coffre SRS.
                </p>
              </div>

              {/* Score & Accuracy Display Card */}
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">Score de la leçon</span>
                  <span
                    className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                      isPerfectScore
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : calculatedScore >= 80
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {isPerfectScore ? '✨ 100% Sans Faute' : `${calculatedScore}%`}
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isPerfectScore
                        ? 'bg-emerald-400'
                        : calculatedScore >= 80
                        ? 'bg-cyan-400'
                        : 'bg-amber-400'
                    }`}
                    style={{ width: `${calculatedScore}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                  <span>{totalExercisesCount - exercisesWithErrors} / {totalExercisesCount} réussis au 1er coup</span>
                  <span>{exercisesWithErrors === 0 ? '0 erreur' : `${exercisesWithErrors} faute${exercisesWithErrors > 1 ? 's' : ''}`}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-left">
                <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-0.5">
                  <span className="text-[11px] font-medium text-slate-400">Expérience acquise</span>
                  <div className="text-xl font-bold text-amber-400 tabular-nums">+{lesson.xpReward} XP</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-0.5">
                  <span className="text-[11px] font-medium text-slate-400">Maîtrise directe</span>
                  <div className="text-xl font-bold text-emerald-400 tabular-nums">
                    {totalExercisesCount - exercisesWithErrors} / {totalExercisesCount}
                  </div>
                </div>
              </div>

              <button
                id="finish-lesson-summary-btn"
                onClick={() => {
                  onComplete(lesson.xpReward, lesson.gemReward, {
                    score: calculatedScore,
                    mistakes: exercisesWithErrors,
                    total: totalExercisesCount,
                  });
                }}
                className="w-full py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm tracking-wide shadow-md active:scale-98 transition cursor-pointer"
              >
                Enregistrer et continuer
              </button>
            </div>
          );
        })() : (
          /* Active Question */
          <div className={`space-y-6 ${shake ? 'animate-bounce' : ''}`}>
            {/* Header: Competency & Exercise Title */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-2">
                  {currentExercise.readingPassage ? (
                    <>
                      <BookOpen className="w-4 h-4 text-amber-400" />
                      <span className="text-amber-400 font-bold">Lecture & Compréhension</span>
                    </>
                  ) : currentExercise.type === 'dictation_vocal' ? (
                    <>
                      <Mic className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400 font-bold">Test vocal & Prononciation</span>
                    </>
                  ) : isDictation || currentExercise.type === 'listen_pick' ? (
                    <>
                      <Headphones className="w-4 h-4 text-cyan-400" />
                      <span className="text-cyan-400 font-bold">
                        {currentExercise.type === 'dictation_typed'
                          ? 'Dictée au clavier'
                          : currentExercise.type === 'dictation_words'
                          ? 'Dictée par mots'
                          : 'Écoute & Compréhension'}
                      </span>
                    </>
                  ) : currentExercise.type === 'match_pairs' ? (
                    <>
                      <Sparkles className="w-4 h-4 text-indigo-400" />
                      <span className="text-indigo-400 font-bold">Association lexicale</span>
                    </>
                  ) : currentExercise.type === 'fill_blank' ? (
                    <span>Exercice {currentIndex + 1} · Phrase à compléter</span>
                  ) : currentExercise.type === 'word_order' ? (
                    <span>Exercice {currentIndex + 1} · Construction de phrase</span>
                  ) : (
                    <span>Exercice {currentIndex + 1} · Défi linguistique</span>
                  )}
                </span>

                {/* Keyboard Helper Badge */}
                {(currentExercise.type === 'word_order' || currentExercise.type === 'dictation_words') && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-500 font-mono">
                    <Keyboard className="w-3 h-3" /> Touches 1-9 ou Retour
                  </span>
                )}
              </div>

              {/* Reading Comprehension Passage Card */}
              {currentExercise.readingPassage && (
                <div className="p-4 rounded-2xl bg-slate-900/95 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="text-xs font-bold text-amber-300 truncate">
                        {currentExercise.readingTitle || 'Texte à lire'}
                      </span>
                    </div>
                    <DualSpeedSpeaker
                      text={currentExercise.promptAudioText || currentExercise.readingPassage}
                      languageCode={languageId}
                      size="sm"
                    />
                  </div>
                  <p className="text-sm sm:text-base leading-relaxed text-slate-100 font-medium">
                    {currentExercise.readingPassage}
                  </p>
                </div>
              )}

              <h3 className="text-xl font-bold text-white tracking-tight leading-snug">
                {currentExercise.question}
              </h3>

              {/* Translation Bar */}
              {currentExercise.translation && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800/90 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="text-slate-400 font-medium">Sens :</span>
                    <span className="font-semibold text-slate-100">"{currentExercise.translation}"</span>
                  </div>
                  {currentExercise.phoneticIpa && (
                    <span className="font-mono text-slate-400 text-[11px] shrink-0">
                      /{currentExercise.phoneticIpa}/
                    </span>
                  )}
                </div>
              )}

              {/* Context Hint */}
              {currentExercise.contextHint && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>{currentExercise.contextHint}</span>
                </div>
              )}
            </div>

            {/* Studio Audio Player (1.0x / 0.7x + Visualizer) */}
            {currentExercise.promptAudioText &&
              (!currentExercise.readingPassage ||
                currentExercise.promptAudioText !== currentExercise.readingPassage) && (
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-400">
                    {isDictation ? 'Écoutez le modèle natif :' : 'Prononciation studio :'}
                  </span>
                </div>
                <DualSpeedSpeaker
                  text={currentExercise.promptAudioText}
                  languageCode={languageId}
                  size={isDictation ? 'lg' : 'md'}
                />
              </div>
            )}

            {/* EXERCISE TYPE 1: Multiple Choice or Fill Blank or Listen Pick */}
            {(currentExercise.type === 'multiple_choice' ||
              currentExercise.type === 'fill_blank' ||
              currentExercise.type === 'listen_pick') && (
              <div className="space-y-2.5">
                {currentExercise.options?.map((option, idx) => {
                  const isSelected = selectedOption === option;
                  return (
                    <button
                      key={idx}
                      id={`exercise-option-${idx}`}
                      disabled={status !== 'answering'}
                      onClick={() => {
                        sounds.playTap();
                        setSelectedOption(option);
                        speakText(option, languageId, 'normal');
                      }}
                      className={`w-full p-4 rounded-xl text-left font-semibold text-sm transition border active:scale-[0.99] flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-950/40 border-emerald-500 text-white shadow-sm'
                          : 'bg-slate-900 border-slate-800/90 hover:border-slate-700 text-slate-200'
                      }`}
                    >
                      <span>{option}</span>
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          isSelected ? 'border-emerald-400 bg-emerald-500' : 'border-slate-700'
                        }`}
                      >
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* EXERCISE TYPE 2: Word Order Sentence Builder (Duolingo Style UPGRADED) */}
            {(currentExercise.type === 'word_order' || currentExercise.type === 'dictation_words') && (
              <div className="space-y-4">
                {/* Mode Switcher: Word Bank ↔ Free Typing */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    {useFreeTyping
                      ? 'Mode clavier libre activé'
                      : 'Banque lexicale interactive'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playTap();
                      setUseFreeTyping(!useFreeTyping);
                    }}
                    className="text-indigo-400 hover:text-indigo-300 font-medium inline-flex items-center gap-1 transition"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{useFreeTyping ? 'Utiliser la banque de mots' : 'Saisir au clavier'}</span>
                  </button>
                </div>

                {useFreeTyping ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      autoFocus
                      disabled={status !== 'answering'}
                      value={typedAnswer}
                      onChange={(e) => setTypedAnswer(e.target.value)}
                      placeholder="Tapez votre traduction ici..."
                      className="w-full p-4 rounded-xl bg-slate-900 border border-slate-700 text-white font-medium text-base placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                    <p className="text-[11px] text-slate-500">
                      Astuce : Appuyez sur Entrée pour valider directement.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Assembled Sentence Tray (Tactile Slots) */}
                    <div className="min-h-[76px] p-3.5 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-wrap gap-2 items-center">
                      {wordOrderAnswer.length === 0 ? (
                        <span className="text-xs text-slate-500 italic">
                          Sélectionnez les termes ci-dessous pour composer la phrase...
                        </span>
                      ) : (
                        wordOrderAnswer.map((word, idx) => (
                          <button
                            key={idx}
                            id={`selected-word-${idx}`}
                            disabled={status !== 'answering'}
                            onClick={() => handleUnpickWord(word, idx)}
                            className="group inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-950/50 border border-emerald-600/70 text-emerald-200 font-semibold text-sm hover:border-rose-500 hover:text-rose-300 transition active:scale-95"
                          >
                            <span>{word}</span>
                            <X className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                          </button>
                        ))
                      )}
                    </div>

                    {/* Word Bank Pool with Hover Audio & Keyboard Indicators */}
                    <div className="flex flex-wrap gap-2 justify-center pt-2">
                      {availableWords.map((word, idx) => (
                        <button
                          key={idx}
                          id={`pool-word-${idx}`}
                          disabled={status !== 'answering'}
                          onClick={() => handlePickWord(word, idx)}
                          title={`Mot ${idx + 1} (Touche ${idx + 1})`}
                          className="group relative px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-slate-500 text-slate-100 font-medium text-sm transition active:scale-95 shadow-sm flex items-center gap-2"
                        >
                          {idx < 9 && (
                            <span className="text-[10px] font-mono text-slate-500 group-hover:text-slate-400">
                              {idx + 1}
                            </span>
                          )}
                          <span>{word}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* EXERCISE TYPE 3: Typed Dictation */}
            {currentExercise.type === 'dictation_typed' && (
              <div className="space-y-3">
                <input
                  type="text"
                  autoFocus
                  id="dictation-typed-input"
                  disabled={status !== 'answering'}
                  value={typedAnswer}
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  placeholder="Tapez le modèle entendu..."
                  className="w-full p-4 rounded-xl bg-slate-900 border border-slate-700 text-white font-medium text-base placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                />
                <p className="text-[11px] text-slate-400">
                  L'orthographe exacte et les règles d'accentuation vous seront précisées lors de l'analyse.
                </p>
              </div>
            )}

            {/* EXERCISE TYPE 4: Vocal Pronunciation & Speech Recognition */}
            {currentExercise.type === 'dictation_vocal' && (
              <div className="space-y-4">
                <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-center">
                  <span className="text-xs text-slate-400 block font-medium">
                    Déclenchez le capteur et prononcez distinctement le modèle :
                  </span>

                  <button
                    type="button"
                    id="dictation-mic-btn"
                    disabled={status !== 'answering'}
                    onClick={startSpeechRecognition}
                    className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 shadow-lg ${
                      isListening
                        ? 'bg-rose-500 text-white ring-4 ring-rose-500/30'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                  >
                    <Mic className="w-8 h-8" />
                  </button>

                  <AudioWaveformVisualizer
                    isActive={isListening}
                    mode="recording"
                    barCount={20}
                    className="max-w-xs mx-auto"
                  />

                  <div className="text-xs font-semibold text-slate-300">
                    {isListening
                      ? '🎙️ Analyse phonétique en temps réel... Parlez'
                      : speechTranscript
                      ? `Transcription : "${speechTranscript}"`
                      : 'Cliquez sur le microphone pour parler'}
                  </div>

                  {/* Pronunciation Accuracy Meter */}
                  {speechAccuracy !== null && (
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-left">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-400">Précision de diction</span>
                        <span
                          className={`font-bold ${
                            speechAccuracy >= 80
                              ? 'text-emerald-400'
                              : speechAccuracy >= 50
                              ? 'text-amber-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {speechAccuracy}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            speechAccuracy >= 80
                              ? 'bg-emerald-500'
                              : speechAccuracy >= 50
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${speechAccuracy}%` }}
                        />
                      </div>

                      {highlightedSpeechWords.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {highlightedSpeechWords.map((item, idx) => (
                            <span
                              key={idx}
                              className={`text-xs px-2 py-0.5 rounded-md font-mono ${
                                item.isCorrect
                                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/40'
                                  : 'bg-amber-950/80 text-amber-300 border border-amber-800/40'
                              }`}
                            >
                              {item.word}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {speechNotice && (
                    <p className="text-[11px] text-amber-300 bg-amber-950/30 border border-amber-500/30 rounded-xl p-2">
                      {speechNotice}
                    </p>
                  )}

                  {status === 'answering' && (
                    <button
                      type="button"
                      onClick={() => {
                        const expected = Array.isArray(currentExercise.correctAnswer)
                          ? currentExercise.correctAnswer.join(' ')
                          : currentExercise.correctAnswer;
                        setSpeechTranscript(expected);
                        setSpeechAccuracy(100);
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer"
                    >
                      J'ai prononcé à voix haute (Remplir pour vérifier)
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* EXERCISE TYPE 5: Match Pairs Matrix */}
            {currentExercise.type === 'match_pairs' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-400">Langue cible</div>
                  {currentExercise.pairs?.map((p, idx) => {
                    const isMatched = matchedPairs.includes(p.left);
                    const isSelected = selectedLeft === p.left;
                    return (
                      <button
                        key={idx}
                        id={`pair-left-${idx}`}
                        disabled={isMatched}
                        onClick={() => handleLeftClick(p.left)}
                        className={`w-full p-3 rounded-xl border text-left font-semibold text-xs transition ${
                          isMatched
                            ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-400 opacity-60'
                            : isSelected
                            ? 'bg-indigo-950/40 border-indigo-500 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        {p.left}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-400">Français</div>
                  {shuffledRightPairs.map((p, idx) => {
                    const isMatched = !!currentExercise.pairs?.some(
                      (pair) => pair.right === p.right && matchedPairs.includes(pair.left)
                    );
                    return (
                      <button
                        key={idx}
                        id={`pair-right-${idx}`}
                        disabled={isMatched || !selectedLeft}
                        onClick={() => handleRightClick(p.right)}
                        className={`w-full p-3 rounded-xl border text-left font-semibold text-xs transition ${
                          isMatched
                            ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-400 opacity-60'
                            : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        {p.right}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action & Linguistic Feedback Drawer */}
      {status !== 'complete' && (
        <div
          className={`p-4 sm:p-5 border-t transition-colors ${
            status === 'correct'
              ? 'bg-emerald-950/90 border-emerald-800/80'
              : status === 'incorrect'
              ? 'bg-rose-950/90 border-rose-800/80'
              : 'bg-slate-950 border-slate-800/80'
          }`}
        >
          {status === 'correct' && (
            <div className="mb-4 space-y-2 text-emerald-400 animate-in fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span className="font-bold text-sm text-emerald-300">
                  Formulation exacte et valide
                </span>
              </div>

              {/* Linguistic & Grammar Breakdown */}
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/50 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-emerald-300 tracking-wider">
                    Modèle de référence :
                  </span>
                  {currentExercise.phoneticIpa && (
                    <span className="font-mono text-emerald-300/80 text-[11px]">
                      /{currentExercise.phoneticIpa}/
                    </span>
                  )}
                </div>
                <div className="font-bold text-sm text-white">
                  {Array.isArray(currentExercise.correctAnswer)
                    ? currentExercise.correctAnswer.join(' ')
                    : currentExercise.correctAnswer}
                </div>

                {accentNotice && (
                  <div className="text-[11px] text-amber-300 font-medium pt-0.5">
                    💡 {accentNotice}
                  </div>
                )}

                {currentExercise.linguisticNote && (
                  <p className="text-[11px] text-emerald-200/90 pt-1 border-t border-emerald-800/40">
                    <span className="font-semibold text-emerald-300">Note linguistique : </span>
                    {currentExercise.linguisticNote}
                  </p>
                )}
                {currentExercise.explanation && !currentExercise.linguisticNote && (
                  <p className="text-[11px] text-emerald-200/90 pt-1 border-t border-emerald-800/40">
                    {currentExercise.explanation}
                  </p>
                )}
              </div>
            </div>
          )}

          {status === 'incorrect' && (
            <div className="mb-4 space-y-2 text-rose-400 animate-in fade-in">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="font-bold text-sm text-rose-300">
                  Écart constaté avec le modèle natif
                </span>
              </div>

              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/60 space-y-1 text-xs">
                <span className="text-[10px] uppercase font-bold text-rose-300 tracking-wider block">
                  Formulation attendue :
                </span>
                <span className="font-bold text-sm text-white block">
                  {Array.isArray(currentExercise.correctAnswer)
                    ? currentExercise.correctAnswer.join(' ')
                    : currentExercise.correctAnswer}
                </span>

                {currentExercise.translation && (
                  <div className="text-xs text-rose-200 pt-1">
                    <span className="text-rose-400 font-medium">Traduction : </span>
                    <span>"{currentExercise.translation}"</span>
                  </div>
                )}

                {currentExercise.explanation && (
                  <p className="text-[11px] text-slate-300 pt-1">{currentExercise.explanation}</p>
                )}
              </div>
            </div>
          )}

          {status === 'answering' ? (
            <button
              id="check-exercise-answer-btn"
              disabled={
                currentExercise.type === 'match_pairs'
                  ? matchedPairs.length !== (currentExercise.pairs?.length || 0)
                  : currentExercise.type === 'word_order' || currentExercise.type === 'dictation_words'
                  ? useFreeTyping
                    ? !typedAnswer.trim()
                    : wordOrderAnswer.length === 0
                  : currentExercise.type === 'dictation_typed'
                  ? !typedAnswer.trim()
                  : currentExercise.type === 'dictation_vocal'
                  ? !speechTranscript.trim()
                  : !selectedOption
              }
              onClick={handleCheck}
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:hover:bg-emerald-500 text-slate-950 font-bold text-sm tracking-wide shadow-md active:scale-98 transition cursor-pointer"
            >
              Vérifier la réponse (Entrée)
            </button>
          ) : (
            <button
              id="continue-next-exercise-btn"
              onClick={handleNext}
              className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm tracking-wide shadow-md active:scale-98 transition flex items-center justify-center gap-2 cursor-pointer ${
                status === 'correct'
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-rose-500 hover:bg-rose-400 text-white'
              }`}
            >
              <span>Continuer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
