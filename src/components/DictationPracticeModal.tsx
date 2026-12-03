import React, { useState, useEffect } from 'react';
import {
  X,
  Volume2,
  Mic,
  MicOff,
  Keyboard,
  ListFilter,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Headphones,
  RotateCcw,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SupportedLanguageId } from '../types';
import { DualSpeedSpeaker } from './DualSpeedSpeaker';
import { sounds, speakText } from '../utils/audio';
import { matchesBaseText } from '../utils/textNormalization';

interface DictationItem {
  id: string;
  type: 'words' | 'typed' | 'vocal';
  audioText: string;
  question: string;
  translation: string;
  wordPool?: string[];
  correctWords?: string[];
  expectedText: string;
  acceptableAnswers: string[];
  hint: string;
}

const DICTATION_COLLECTION: Partial<Record<SupportedLanguageId, DictationItem[]>> = {
  es: [
    {
      id: 'd-es-1',
      type: 'words',
      audioText: 'Por favor, un café con leche',
      question: 'Sélectionnez les mots dans le bon ordre :',
      translation: 'S\'il vous plaît, un café au lait',
      wordPool: ['Por', 'favor,', 'un', 'café', 'con', 'leche', 'té', 'frío', 'mucho'],
      correctWords: ['Por', 'favor,', 'un', 'café', 'con', 'leche'],
      expectedText: 'Por favor, un café con leche',
      acceptableAnswers: ['por favor un cafe con leche'],
      hint: 'Une commande classique au café espagnol.',
    },
    {
      id: 'd-es-2',
      type: 'typed',
      audioText: 'Buenos días, ¿cómo estás?',
      question: 'Tapez la phrase entendue au clavier :',
      translation: 'Bonjour, comment vas-tu ?',
      expectedText: 'Buenos días, ¿cómo estás?',
      acceptableAnswers: [
        'buenos dias como estas',
        'buenos días cómo estás',
        'Buenos dias, como estas',
        'Buenos días, ¿cómo estás?',
      ],
      hint: 'Salutation matinale.',
    },
    {
      id: 'd-es-3',
      type: 'vocal',
      audioText: 'Mucho gusto en conocerte',
      question: 'Prononcez la phrase au micro après l\'écoute :',
      translation: 'Enchanté de faire votre connaissance',
      expectedText: 'Mucho gusto en conocerte',
      acceptableAnswers: ['mucho gusto en conocerte', 'mucho gusto', 'conocerte'],
      hint: 'Expression de politesse lors d\'une première rencontre.',
    },
    {
      id: 'd-es-4',
      type: 'words',
      audioText: 'La cuenta por favor',
      question: 'Reconstituez la phrase entendue :',
      translation: 'L\'addition s\'il vous plaît',
      wordPool: ['La', 'cuenta', 'por', 'favor', 'mesa', 'gracias', 'ahora'],
      correctWords: ['La', 'cuenta', 'por', 'favor'],
      expectedText: 'La cuenta por favor',
      acceptableAnswers: ['la cuenta por favor'],
      hint: 'Pour régler au restaurant.',
    },
    {
      id: 'd-es-5',
      type: 'typed',
      audioText: 'Soy de Madrid',
      question: 'Écoutez et tapez la phrase :',
      translation: 'Je viens de Madrid',
      expectedText: 'Soy de Madrid',
      acceptableAnswers: ['soy de madrid', 'Soy de Madrid'],
      hint: 'Origine de la capitale.',
    },
  ],
  en: [
    {
      id: 'd-en-1',
      type: 'words',
      audioText: 'Could I have a cup of coffee please',
      question: 'Select the words in the correct order:',
      translation: 'Pourrais-je avoir une tasse de café s\'il vous plaît ?',
      wordPool: ['Could', 'I', 'have', 'a', 'cup', 'of', 'coffee', 'please', 'tea', 'now'],
      correctWords: ['Could', 'I', 'have', 'a', 'cup', 'of', 'coffee', 'please'],
      expectedText: 'Could I have a cup of coffee please',
      acceptableAnswers: ['could i have a cup of coffee please'],
      hint: 'A polite morning order.',
    },
    {
      id: 'd-en-2',
      type: 'typed',
      audioText: 'Nice to meet you',
      question: 'Type the phrase you hear:',
      translation: 'Enchanté de faire votre connaissance',
      expectedText: 'Nice to meet you',
      acceptableAnswers: ['nice to meet you', 'Nice to meet you!'],
      hint: 'Common greeting when introduced.',
    },
    {
      id: 'd-en-3',
      type: 'vocal',
      audioText: 'Where is the train station',
      question: 'Speak clearly into the microphone:',
      translation: 'Où se trouve la gare ferroviaire ?',
      expectedText: 'Where is the train station',
      acceptableAnswers: ['where is the train station', 'train station', 'where is the station'],
      hint: 'Asking for directions in town.',
    },
  ],
  ja: [
    {
      id: 'd-ja-1',
      type: 'words',
      audioText: 'こんにちは、元気ですか',
      question: 'Sélectionnez les blocs entendus :',
      translation: 'Bonjour, comment allez-vous ?',
      wordPool: ['こんにちは', '元気ですか', 'ありがとう', 'さようなら'],
      correctWords: ['こんにちは', '元気ですか'],
      expectedText: 'こんにちは、元気ですか',
      acceptableAnswers: ['こんにちは元気ですか'],
      hint: 'Bonjour, comment ça va ?',
    },
    {
      id: 'd-ja-2',
      type: 'typed',
      audioText: 'ありがとうございます',
      question: 'Tapez ou écrivez la formule de remerciement :',
      translation: 'Merci beaucoup',
      expectedText: 'ありがとうございます',
      acceptableAnswers: ['ありがとうございます', 'arigatou gozaimasu', 'arigato gozaimasu'],
      hint: 'Merci beaucoup en japonais.',
    },
    {
      id: 'd-ja-3',
      type: 'vocal',
      audioText: 'すみません',
      question: 'Prononcez clairement au micro :',
      translation: 'Excusez-moi / Pardon',
      expectedText: 'すみません',
      acceptableAnswers: ['すみません', 'sumimasen'],
      hint: 'Pardon / Excusez-moi.',
    },
  ],
  it: [
    {
      id: 'd-it-1',
      type: 'words',
      audioText: 'Un caffè per favore',
      question: 'Sélectionnez les mots entendus :',
      translation: 'Un café s\'il vous plaît',
      wordPool: ['Un', 'caffè', 'per', 'favore', 'grazie', 'ciao'],
      correctWords: ['Un', 'caffè', 'per', 'favore'],
      expectedText: 'Un caffè per favore',
      acceptableAnswers: ['un caffe per favore'],
      hint: 'Un café s\'il vous plaît.',
    },
    {
      id: 'd-it-2',
      type: 'typed',
      audioText: 'Buongiorno a tutti',
      question: 'Tapez la salutation entendue :',
      translation: 'Bonjour à tous',
      expectedText: 'Buongiorno a tutti',
      acceptableAnswers: ['buongiorno a tutti', 'Buongiorno a tutti'],
      hint: 'Bonjour à tous.',
    },
    {
      id: 'd-it-3',
      type: 'vocal',
      audioText: 'Piacere di conoscerti',
      question: 'Prononcez la phrase au micro :',
      translation: 'Enchanté de te rencontrer',
      expectedText: 'Piacere di conoscerti',
      acceptableAnswers: ['piacere di conoscerti', 'piacere'],
      hint: 'Ravi(e) de te rencontrer.',
    },
  ],
  de: [
    {
      id: 'd-de-1',
      type: 'words',
      audioText: 'Guten Morgen wie geht es dir',
      question: 'Ordnen Sie die Wörter :',
      translation: 'Bonjour, comment vas-tu ?',
      wordPool: ['Guten', 'Morgen', 'wie', 'geht', 'es', 'dir', 'danke'],
      correctWords: ['Guten', 'Morgen', 'wie', 'geht', 'es', 'dir'],
      expectedText: 'Guten Morgen wie geht es dir',
      acceptableAnswers: ['guten morgen wie geht es dir'],
      hint: 'Bonjour, comment vas-tu ?',
    },
    {
      id: 'd-de-2',
      type: 'typed',
      audioText: 'Ich heiße Lukas',
      question: 'Tippen Sie den Satz :',
      translation: 'Je m\'appelle Lukas',
      expectedText: 'Ich heiße Lukas',
      acceptableAnswers: ['ich heiße lukas', 'ich heisse lukas', 'Ich heiße Lukas'],
      hint: 'Je m\'appelle Lukas.',
    },
    {
      id: 'd-de-3',
      type: 'vocal',
      audioText: 'Vielen Dank',
      question: 'Sprechen Sie ins Mikrofon :',
      translation: 'Merci beaucoup',
      expectedText: 'Vielen Dank',
      acceptableAnswers: ['vielen dank', 'dank'],
      hint: 'Merci beaucoup.',
    },
  ],
  fr: [
    {
      id: 'd-fr-1',
      type: 'words',
      audioText: 'Bonjour enchanté de vous rencontrer',
      question: 'Sélectionnez les mots entendus :',
      translation: 'Bonjour enchanté de faire votre connaissance',
      wordPool: ['Bonjour', 'enchanté', 'de', 'vous', 'rencontrer', 'merci', 'au revoir'],
      correctWords: ['Bonjour', 'enchanté', 'de', 'vous', 'rencontrer'],
      expectedText: 'Bonjour enchanté de vous rencontrer',
      acceptableAnswers: ['bonjour enchante de vous rencontrer'],
      hint: 'Salutation courtoise.',
    },
    {
      id: 'd-fr-2',
      type: 'typed',
      audioText: 'Un croissant s\'il vous plaît',
      question: 'Tapez la phrase entendue :',
      translation: 'Un croissant s\'il vous plaît',
      expectedText: 'Un croissant s\'il vous plaît',
      acceptableAnswers: ['un croissant sil vous plait', 'un croissant s\'il vous plaît'],
      hint: 'À la boulangerie.',
    },
    {
      id: 'd-fr-3',
      type: 'vocal',
      audioText: 'Très bonne journée',
      question: 'Prononcez la phrase au micro :',
      translation: 'Très bonne journée à vous',
      expectedText: 'Très bonne journée',
      acceptableAnswers: ['très bonne journée', 'tres bonne journee', 'bonne journée'],
      hint: 'Formule de politesse.',
    },
  ],
};

interface DictationPracticeModalProps {
  languageId: SupportedLanguageId;
  onClose: () => void;
  onAwardXp: (amount: number) => void;
  onAwardGems: (amount: number) => void;
}

export const DictationPracticeModal: React.FC<DictationPracticeModalProps> = ({
  languageId,
  onClose,
  onAwardXp,
  onAwardGems,
}) => {
  const items = DICTATION_COLLECTION[languageId] || DICTATION_COLLECTION.es;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [typedInput, setTypedInput] = useState('');
  const [speechTranscript, setSpeechTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [status, setStatus] = useState<'answering' | 'correct' | 'incorrect' | 'complete'>('answering');
  const [score, setScore] = useState(0);
  const [accentNotice, setAccentNotice] = useState<string | null>(null);

  const currentItem = items[currentIndex];

  // Auto play audio upon opening or advancing
  useEffect(() => {
    if (currentItem && status === 'answering') {
      const timer = setTimeout(() => {
        speakText(currentItem.audioText, languageId, 'normal');
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, languageId]);

  // Handle Speech Recognition for Vocal Mode
  const startSpeechRecognition = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("La reconnaissance vocale n'est pas supportée dans votre navigateur.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      const langCodes: Record<SupportedLanguageId, string> = {
        es: 'es-ES',
        en: 'en-US',
        fr: 'fr-FR',
        ja: 'ja-JP',
        it: 'it-IT',
        de: 'de-DE',
        pt: 'pt-BR',
        zh: 'zh-CN',
        ar: 'ar-SA',
        ru: 'ru-RU',
        ko: 'ko-KR',
        nl: 'nl-NL',
      };
      recognition.lang = langCodes[languageId] || 'es-ES';
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;

      setIsListening(true);
      recognition.start();

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setSpeechTranscript(transcript);
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };
    } catch {
      setIsListening(false);
    }
  };

  const clean = (str: string) =>
    str
      .toLowerCase()
      .replace(/[.,/#!$%^&*;:{}=\-_`~()¿?¡!]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const handleCheck = () => {
    let isCorrect = false;
    let hadExactAccents = true;

    if (currentItem.type === 'words') {
      const currentSentence = selectedWords.join(' ');
      const targetSentence = currentItem.correctWords?.join(' ') || currentItem.expectedText;
      const check = matchesBaseText(currentSentence, targetSentence, currentItem.acceptableAnswers);
      isCorrect = check.isMatch;
      hadExactAccents = check.hadExactAccents;
    } else if (currentItem.type === 'typed') {
      const check = matchesBaseText(typedInput, currentItem.expectedText, currentItem.acceptableAnswers);
      isCorrect = check.isMatch;
      hadExactAccents = check.hadExactAccents;
    } else if (currentItem.type === 'vocal') {
      const check = matchesBaseText(speechTranscript, currentItem.expectedText, currentItem.acceptableAnswers);
      isCorrect = check.isMatch;
      hadExactAccents = check.hadExactAccents;
    }

    if (isCorrect) {
      sounds.playCorrect();
      setScore((s) => s + 1);
      if (!hadExactAccents) {
        setAccentNotice(`Bonne réponse ! N'oubliez pas les accents écrits : "${currentItem.expectedText}"`);
      } else {
        setAccentNotice(null);
      }
      setStatus('correct');
    } else {
      sounds.playIncorrect();
      setStatus('incorrect');
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < items.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedWords([]);
      setTypedInput('');
      setSpeechTranscript('');
      setStatus('answering');
      setAccentNotice(null);
    } else {
      setStatus('complete');
      sounds.playVictory();
      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.6 },
      });
      onAwardXp(score * 10 + 20);
      onAwardGems(15);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col max-w-md mx-auto overflow-hidden animate-in fade-in duration-200">
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            id="close-dictation-btn"
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Headphones className="w-4 h-4" />
            </div>
            <span className="text-xs font-black text-white uppercase tracking-wider">
              Atelier Dictée Kigo
            </span>
          </div>
        </div>

        {/* Progress step */}
        {status !== 'complete' && (
          <span className="text-xs font-black text-cyan-400">
            {currentIndex + 1} / {items.length}
          </span>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-5 flex flex-col justify-center">
        {status === 'complete' ? (
          <div className="text-center py-6 space-y-6">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-4xl shadow-xl shadow-cyan-500/10">
              🎧
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">Oreille d'Or validée !</h2>
              <p className="text-slate-400 text-xs mt-1">
                Score : {score} sur {items.length} dictées réussies.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="text-[10px] text-slate-400 font-bold block">XP GAGNÉS</span>
                <span className="text-xl font-black text-amber-400">+{score * 10 + 20} XP</span>
              </div>
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="text-[10px] text-slate-400 font-bold block">GEMMES</span>
                <span className="text-xl font-black text-cyan-400">+15 💎</span>
              </div>
            </div>

            <button
              id="finish-dictation-btn"
              onClick={onClose}
              className="w-full max-w-xs mx-auto py-3.5 px-6 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-sm tracking-wide shadow-lg shadow-cyan-500/20 active:scale-95 transition"
            >
              Terminer l'entraînement
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Exercise Header */}
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-[11px] font-bold">
                {currentItem.type === 'words' && <ListFilter className="w-3.5 h-3.5" />}
                {currentItem.type === 'typed' && <Keyboard className="w-3.5 h-3.5" />}
                {currentItem.type === 'vocal' && <Mic className="w-3.5 h-3.5" />}
                <span>
                  {currentItem.type === 'words'
                    ? 'Sélection de mots'
                    : currentItem.type === 'typed'
                    ? 'Dictée au clavier'
                    : 'Dictée vocale'}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-100">{currentItem.question}</h3>

              {/* Translation Display */}
              {currentItem.translation && (
                <div className="p-2.5 rounded-2xl bg-indigo-950/40 border border-indigo-800/40 flex items-center justify-center gap-2">
                  <span className="text-sm shrink-0">🇫🇷</span>
                  <div className="text-xs">
                    <span className="text-indigo-300 font-medium">Traduction : </span>
                    <span className="text-white font-bold">"{currentItem.translation}"</span>
                  </div>
                </div>
              )}
            </div>

            {/* Central Audio Station (Normal & Turtle) */}
            <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col items-center gap-3 text-center shadow-lg">
              <span className="text-[11px] text-slate-400 font-medium">
                Appuyez pour écouter en vitesse normale ou ralentie (tortue) :
              </span>
              <DualSpeedSpeaker
                text={currentItem.audioText}
                languageCode={languageId}
                size="lg"
                defaultSpeed="normal"
              />
            </div>

            {/* Sub-interface: Word selection */}
            {currentItem.type === 'words' && (
              <div className="space-y-4">
                {/* Assembled sentence box */}
                <div className="min-h-[70px] p-3 rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900/50 flex flex-wrap gap-2 items-center">
                  {selectedWords.length === 0 ? (
                    <span className="text-xs text-slate-500 italic">
                      Touchez les mots pour composer la phrase...
                    </span>
                  ) : (
                    selectedWords.map((word, idx) => (
                      <button
                        key={idx}
                        id={`dict-word-unpick-${idx}`}
                        disabled={status !== 'answering'}
                        onClick={() => {
                          sounds.playTap();
                          setSelectedWords((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="px-3 py-1.5 rounded-xl bg-cyan-600/30 border border-cyan-500 text-cyan-200 font-bold text-xs hover:bg-cyan-600/40 transition active:scale-95"
                      >
                        {word}
                      </button>
                    ))
                  )}
                </div>

                {/* Pool of words */}
                <div className="flex flex-wrap gap-2 justify-center">
                  {currentItem.wordPool?.map((word, idx) => (
                    <button
                      key={idx}
                      id={`dict-word-pick-${idx}`}
                      disabled={status !== 'answering'}
                      onClick={() => {
                        sounds.playTap();
                        setSelectedWords((prev) => [...prev, word]);
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs transition active:scale-95"
                    >
                      {word}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sub-interface: Typed Dictation */}
            {currentItem.type === 'typed' && (
              <div className="space-y-3">
                <input
                  type="text"
                  id="dictation-input-field"
                  disabled={status !== 'answering'}
                  value={typedInput}
                  onChange={(e) => setTypedInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && typedInput.trim()) {
                      handleCheck();
                    }
                  }}
                  placeholder="Tapez ce que vous entendez..."
                  className="w-full p-4 rounded-2xl bg-slate-900 border border-slate-700 text-white font-bold text-sm placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
                />
                <div className="space-y-1 text-center">
                  <p className="text-[11px] text-cyan-300/90 font-medium">
                    💡 Les lettres de base sans accents sont acceptées lors de la frappe !
                  </p>
                  <p className="text-[11px] text-slate-400 italic">
                    Indice : {currentItem.hint}
                  </p>
                </div>
              </div>
            )}

            {/* Sub-interface: Vocal Dictation */}
            {currentItem.type === 'vocal' && (
              <div className="space-y-4 text-center">
                <button
                  id="dictation-vocal-record-btn"
                  disabled={status !== 'answering'}
                  onClick={startSpeechRecognition}
                  className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center transition-all active:scale-90 shadow-xl ${
                    isListening
                      ? 'bg-rose-500 text-white ring-8 ring-rose-500/30 animate-pulse'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/25'
                  }`}
                >
                  {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                </button>

                <div className="min-h-[40px] px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                  {speechTranscript ? (
                    <span className="text-cyan-300 font-bold">"{speechTranscript}"</span>
                  ) : (
                    <span className="text-slate-500">
                      {isListening ? 'Écoute en cours...' : 'Touchez le micro pour parler'}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action Footer */}
      {status !== 'complete' && (
        <div
          className={`p-4 border-t transition-colors ${
            status === 'correct'
              ? 'bg-emerald-950/90 border-emerald-800'
              : status === 'incorrect'
              ? 'bg-rose-950/90 border-rose-800'
              : 'bg-slate-900 border-slate-800'
          }`}
        >
          {status === 'correct' && (
            <div className="mb-3 flex items-start gap-2.5 text-emerald-400 animate-in fade-in">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1.5 w-full">
                <div className="font-black text-sm">Parfaitement capté !</div>

                {/* Exact spelling card */}
                <div className="p-2.5 rounded-xl bg-emerald-900/40 border border-emerald-700/50 text-xs">
                  <span className="text-[10px] uppercase font-bold text-emerald-300 block tracking-wider">
                    Orthographe exacte :
                  </span>
                  <span className="font-black text-sm text-white block mt-0.5">
                    {currentItem.expectedText}
                  </span>
                  {accentNotice && (
                    <span className="text-[11px] text-amber-300 font-medium block mt-1">
                      💡 {accentNotice}
                    </span>
                  )}
                </div>

                {currentItem.translation && (
                  <div className="text-xs text-emerald-200 flex items-center gap-1.5">
                    <span className="text-emerald-400 font-bold">🇫🇷 Sens :</span>
                    <span className="font-semibold text-white">"{currentItem.translation}"</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {status === 'incorrect' && (
            <div className="mb-3 flex items-start gap-2.5 text-rose-400 animate-in fade-in">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1.5 w-full">
                <div className="font-black text-sm">Pas tout à fait !</div>

                {/* Required exact spelling */}
                <div className="p-2.5 rounded-xl bg-rose-900/40 border border-rose-700/50 text-xs">
                  <span className="text-[10px] uppercase font-bold text-rose-300 block tracking-wider">
                    Orthographe exacte requise :
                  </span>
                  <span className="font-black text-sm text-white block mt-0.5">
                    {currentItem.expectedText}
                  </span>
                </div>

                {currentItem.translation && (
                  <div className="text-xs text-rose-200 flex items-center gap-1.5">
                    <span className="text-rose-400 font-bold">🇫🇷 Traduction :</span>
                    <span className="font-semibold text-white">"{currentItem.translation}"</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {status === 'answering' ? (
            <button
              id="check-dictation-btn"
              disabled={
                currentItem.type === 'words'
                  ? selectedWords.length === 0
                  : currentItem.type === 'typed'
                  ? !typedInput.trim()
                  : !speechTranscript.trim()
              }
              onClick={handleCheck}
              className="w-full py-3.5 px-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:hover:bg-cyan-500 text-slate-950 font-black text-sm tracking-wide shadow-lg shadow-cyan-500/20 active:scale-95 transition"
            >
              Vérifier ma dictée
            </button>
          ) : (
            <button
              id="continue-dictation-btn"
              onClick={handleNext}
              className="w-full py-3.5 px-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-sm tracking-wide shadow-lg shadow-cyan-500/20 active:scale-95 transition flex items-center justify-center gap-2"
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
