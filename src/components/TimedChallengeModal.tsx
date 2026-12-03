import React, { useState, useEffect } from 'react';
import { X, Zap, Clock, Trophy, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';
import { SupportedLanguageId } from '../types';
import { sounds, speakText } from '../utils/audio';

interface TimedQuestion {
  id: string;
  prompt: string;
  options: string[];
  correct: string;
  audioText?: string;
}

const TIMED_QUESTIONS: Partial<Record<SupportedLanguageId, TimedQuestion[]>> = {
  es: [
    { id: 't1', prompt: 'Traduction de "Bonjour" (le matin)', options: ['Buenos días', 'Buenas tardes', 'Buenas noches'], correct: 'Buenos días', audioText: 'Buenos días' },
    { id: 't2', prompt: 'Comment dire "Merci" ?', options: ['Gracias', 'De nada', 'Por favor'], correct: 'Gracias', audioText: 'Gracias' },
    { id: 't3', prompt: 'Que signifie "Un café solo" ?', options: ['Un espresso', 'Un café au lait', 'Un thé glacé'], correct: 'Un espresso', audioText: 'Un café solo' },
    { id: 't4', prompt: 'Traduisez : "Je m\'appelle"', options: ['Me llamo', 'Tengo', 'Soy de'], correct: 'Me llamo', audioText: 'Me llamo' },
    { id: 't5', prompt: 'Formule pour l\'addition :', options: ['La cuenta, por favor', 'La carta, gracias', 'Quiero agua'], correct: 'La cuenta, por favor', audioText: 'La cuenta, por favor' },
    { id: 't6', prompt: 'Comment dire "De rien" ?', options: ['De nada', 'Por favor', 'Hasta luego'], correct: 'De nada', audioText: 'De nada' },
    { id: 't7', prompt: 'Traduction de "Au revoir" :', options: ['Adiós', 'Hola', 'Mucho gusto'], correct: 'Adiós', audioText: 'Adiós' },
  ],
  en: [
    { id: 't1', prompt: 'How do you say "Merci" ?', options: ['Thank you', 'Please', 'Excuse me'], correct: 'Thank you', audioText: 'Thank you' },
    { id: 't2', prompt: 'Meaning of "Good morning" :', options: ['Bonjour (matin)', 'Bonne nuit', 'Bonne soirée'], correct: 'Bonjour (matin)', audioText: 'Good morning' },
    { id: 't3', prompt: 'Polite order phrase :', options: ['Could I have...', 'Give me now', 'I want fast'], correct: 'Could I have...', audioText: 'Could I have' },
    { id: 't4', prompt: 'Translate "Au revoir" :', options: ['Goodbye', 'Welcome', 'See you yesterday'], correct: 'Goodbye', audioText: 'Goodbye' },
  ],
  ja: [
    { id: 't1', prompt: 'Salutation courante de jour :', options: ['こんにちは', 'こんばんは', 'さようなら'], correct: 'こんにちは', audioText: 'こんにちは' },
    { id: 't2', prompt: 'Expression de remerciement :', options: ['ありがとう', 'すみません', 'はい'], correct: 'ありがとう', audioText: 'ありがとう' },
    { id: 't3', prompt: 'Comment dire "Pardon / Excusez-moi" ?', options: ['すみません', 'いいえ', 'おはよう'], correct: 'すみません', audioText: 'すみません' },
  ],
  it: [
    { id: 't1', prompt: 'Salutation universelle :', options: ['Ciao', 'Arrivederci', 'Grazie'], correct: 'Ciao', audioText: 'Ciao' },
    { id: 't2', prompt: 'Comment dire "Merci" ?', options: ['Grazie', 'Prego', 'Per favore'], correct: 'Grazie', audioText: 'Grazie' },
    { id: 't3', prompt: 'Comment dire "De rien" ?', options: ['Prego', 'Scusi', 'Buona sera'], correct: 'Prego', audioText: 'Prego' },
  ],
  de: [
    { id: 't1', prompt: 'Salutation le matin :', options: ['Guten Morgen', 'Gute Nacht', 'Auf Wiedersehen'], correct: 'Guten Morgen', audioText: 'Guten Morgen' },
    { id: 't2', prompt: 'Comment dire "Merci" ?', options: ['Danke', 'Bitte', 'Hallo'], correct: 'Danke', audioText: 'Danke' },
    { id: 't3', prompt: 'Comment dire "S\'il vous plaît" ?', options: ['Bitte', 'Tschüss', 'Ja'], correct: 'Bitte', audioText: 'Bitte' },
  ],
  fr: [
    { id: 't1', prompt: 'Salutation matinale :', options: ['Bonjour', 'Bonsoir', 'À demain'], correct: 'Bonjour', audioText: 'Bonjour' },
    { id: 't2', prompt: 'Politesse élémentaire :', options: ['Merci', 'Au revoir', 'Pardon'], correct: 'Merci', audioText: 'Merci' },
  ],
};

interface TimedChallengeModalProps {
  languageId: SupportedLanguageId;
  onClose: () => void;
  onAwardXp: (amount: number) => void;
  onAwardGems: (amount: number) => void;
}

export const TimedChallengeModal: React.FC<TimedChallengeModalProps> = ({
  languageId,
  onClose,
  onAwardXp,
  onAwardGems,
}) => {
  const questions = TIMED_QUESTIONS[languageId] || TIMED_QUESTIONS.es;
  const [timeLeft, setTimeLeft] = useState(45);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  const currentQ = questions[currentIdx % questions.length];

  // Timer loop
  useEffect(() => {
    if (isFinished) return;
    if (timeLeft <= 0) {
      handleFinish();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, isFinished]);

  const handleSelect = (option: string) => {
    if (feedback !== null || isFinished) return;
    setSelectedOption(option);

    if (option === currentQ.correct) {
      sounds.playCorrect();
      setScore((s) => s + 1);
      setFeedback('correct');
      if (currentQ.audioText) {
        speakText(currentQ.audioText, languageId, 'normal');
      }
    } else {
      sounds.playIncorrect();
      setFeedback('wrong');
    }

    setTimeout(() => {
      setFeedback(null);
      setSelectedOption(null);
      setCurrentIdx((i) => i + 1);
    }, 600);
  };

  const handleFinish = () => {
    setIsFinished(true);
    sounds.playVictory();
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
    });
    const xpWon = score * 15;
    const gemsWon = Math.max(5, score * 2);
    onAwardXp(xpWon);
    onAwardGems(gemsWon);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col max-w-md mx-auto overflow-hidden animate-in fade-in duration-200">
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between">
        <button
          id="close-timed-challenge-btn"
          onClick={() => {
            sounds.playTap();
            onClose();
          }}
          className="p-1.5 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-400 font-black text-sm">
          <Clock className="w-4 h-4 animate-spin-slow" />
          <span>{timeLeft}s</span>
        </div>

        <div className="flex items-center gap-1 text-sm font-black text-emerald-400">
          <Trophy className="w-4 h-4" />
          <span>{score} pts</span>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 p-5 flex flex-col justify-center">
        {isFinished ? (
          <div className="text-center py-6 space-y-6 animate-in zoom-in-95">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-4xl shadow-xl shadow-amber-500/10">
              ⚡
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">Chrono Terminé !</h2>
              <p className="text-slate-400 text-xs mt-1">
                Vous avez répondu correctement à {score} questions en un temps record.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="text-[10px] text-slate-400 font-bold block">XP GAGNÉS</span>
                <span className="text-xl font-black text-amber-400">+{score * 15} XP</span>
              </div>
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="text-[10px] text-slate-400 font-bold block">BONUS GEMMES</span>
                <span className="text-xl font-black text-cyan-400">+{Math.max(5, score * 2)} 💎</span>
              </div>
            </div>

            <button
              id="finish-timed-challenge-btn"
              onClick={onClose}
              className="w-full max-w-xs mx-auto py-3.5 px-6 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm tracking-wide shadow-lg shadow-amber-500/20 active:scale-95 transition"
            >
              Collecter les récompenses
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header prompt */}
            <div className="text-center space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                Défi Éclair • Question {currentIdx + 1}
              </span>
              <h3 className="text-lg font-black text-white">{currentQ.prompt}</h3>
            </div>

            {/* Answer Options */}
            <div className="space-y-3">
              {currentQ.options.map((option, idx) => {
                const isSelected = selectedOption === option;
                const isCorrectAnswer = option === currentQ.correct;

                let btnStyle = 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700';
                if (feedback && isSelected) {
                  btnStyle =
                    feedback === 'correct'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                      : 'bg-rose-500/20 border-rose-500 text-rose-300';
                } else if (feedback && isCorrectAnswer) {
                  btnStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-300';
                }

                return (
                  <button
                    key={idx}
                    id={`timed-option-${idx}`}
                    onClick={() => handleSelect(option)}
                    className={`w-full p-4 rounded-2xl border font-bold text-sm text-left transition active:scale-98 shadow-sm flex items-center justify-between ${btnStyle}`}
                  >
                    <span>{option}</span>
                    {feedback && isCorrectAnswer && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    )}
                    {feedback === 'wrong' && isSelected && (
                      <AlertCircle className="w-5 h-5 text-rose-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
