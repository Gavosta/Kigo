import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Mic,
  MicOff,
  Keyboard,
  ListFilter,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Headphones,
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

const DICTATION_COLLECTION: Record<SupportedLanguageId, DictationItem[]> = {
  es: [
    {
      id: 'd-es-1',
      type: 'words',
      audioText: 'Por favor, un café con leche',
      question: 'Sélectionnez les mots dans le bon ordre :',
      translation: "S'il vous plaît, un café au lait",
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
      acceptableAnswers: ['buenos dias como estas', 'buenos días cómo estás'],
      hint: 'Salutation matinale.',
    },
    {
      id: 'd-es-3',
      type: 'vocal',
      audioText: 'Mucho gusto en conocerte',
      question: "Prononcez la phrase après l'écoute :",
      translation: 'Enchanté de faire votre connaissance',
      expectedText: 'Mucho gusto en conocerte',
      acceptableAnswers: ['mucho gusto en conocerte', 'mucho gusto', 'conocerte'],
      hint: "Expression de politesse lors d'une première rencontre.",
    },
    {
      id: 'd-es-4',
      type: 'words',
      audioText: 'La cuenta por favor',
      question: 'Reconstituez la phrase entendue :',
      translation: "L'addition s'il vous plaît",
      wordPool: ['La', 'cuenta', 'por', 'favor', 'mesa', 'gracias', 'ahora'],
      correctWords: ['La', 'cuenta', 'por', 'favor'],
      expectedText: 'La cuenta por favor',
      acceptableAnswers: ['la cuenta por favor'],
      hint: 'Pour régler au restaurant.',
    },
    {
      id: 'd-es-5',
      type: 'typed',
      audioText: '¿Dónde está la estación de tren?',
      question: 'Écoutez et tapez la question :',
      translation: 'Où se trouve la gare ?',
      expectedText: '¿Dónde está la estación de tren?',
      acceptableAnswers: ['donde esta la estacion de tren'],
      hint: "Demander son chemin en voyage.",
    },
    {
      id: 'd-es-6',
      type: 'vocal',
      audioText: 'Me gustaría reservar una mesa para dos',
      question: 'Test vocal : répétez cette réservation :',
      translation: 'Je voudrais réserver une table pour deux',
      expectedText: 'Me gustaría reservar una mesa para dos',
      acceptableAnswers: ['me gustaria reservar una mesa para dos', 'reservar una mesa para dos'],
      hint: 'Au restaurant.',
    },
  ],
  en: [
    {
      id: 'd-en-1',
      type: 'words',
      audioText: 'Could I have a cup of coffee please',
      question: 'Sélectionnez les mots dans le bon ordre :',
      translation: "Pourrais-je avoir une tasse de café s'il vous plaît ?",
      wordPool: ['Could', 'I', 'have', 'a', 'cup', 'of', 'coffee', 'please', 'tea', 'now'],
      correctWords: ['Could', 'I', 'have', 'a', 'cup', 'of', 'coffee', 'please'],
      expectedText: 'Could I have a cup of coffee please',
      acceptableAnswers: ['could i have a cup of coffee please'],
      hint: 'A polite morning order.',
    },
    {
      id: 'd-en-2',
      type: 'typed',
      audioText: 'Nice to meet you today',
      question: 'Tapez la phrase entendue :',
      translation: "Enchanté de vous rencontrer aujourd'hui",
      expectedText: 'Nice to meet you today',
      acceptableAnswers: ['nice to meet you today', 'nice to meet you'],
      hint: 'Common greeting.',
    },
    {
      id: 'd-en-3',
      type: 'vocal',
      audioText: 'Where is the train station',
      question: 'Prononcez clairement à voix haute :',
      translation: 'Où se trouve la gare ferroviaire ?',
      expectedText: 'Where is the train station',
      acceptableAnswers: ['where is the train station', 'train station', 'where is the station'],
      hint: 'Asking for directions in town.',
    },
    {
      id: 'd-en-4',
      type: 'words',
      audioText: 'How much does this ticket cost',
      question: 'Remettez les mots entendus dans l’ordre :',
      translation: 'Combien coûte ce billet ?',
      wordPool: ['How', 'much', 'does', 'this', 'ticket', 'cost', 'is', 'price'],
      correctWords: ['How', 'much', 'does', 'this', 'ticket', 'cost'],
      expectedText: 'How much does this ticket cost',
      acceptableAnswers: ['how much does this ticket cost'],
      hint: 'À la billetterie.',
    },
    {
      id: 'd-en-5',
      type: 'typed',
      audioText: 'I would like to practice speaking',
      question: 'Écoutez et écrivez la phrase :',
      translation: "J'aimerais m'entraîner à parler",
      expectedText: 'I would like to practice speaking',
      acceptableAnswers: ['i would like to practice speaking'],
      hint: 'Conversation pratique.',
    },
    {
      id: 'd-en-6',
      type: 'vocal',
      audioText: 'Thank you very much for your help',
      question: 'Test vocal : remerciez votre interlocuteur :',
      translation: 'Merci beaucoup pour votre aide',
      expectedText: 'Thank you very much for your help',
      acceptableAnswers: ['thank you very much for your help', 'thank you very much'],
      hint: 'Politesse essentielle.',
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
      audioText: "Un croissant s'il vous plaît",
      question: 'Tapez la phrase entendue :',
      translation: "Un croissant s'il vous plaît",
      expectedText: "Un croissant s'il vous plaît",
      acceptableAnswers: ['un croissant sil vous plait', "un croissant s'il vous plaît"],
      hint: 'À la boulangerie.',
    },
    {
      id: 'd-fr-3',
      type: 'vocal',
      audioText: 'Très bonne journée à vous',
      question: 'Prononcez la phrase à voix haute :',
      translation: 'Très bonne journée à vous',
      expectedText: 'Très bonne journée à vous',
      acceptableAnswers: ['tres bonne journee a vous', 'très bonne journée'],
      hint: 'Formule de politesse.',
    },
    {
      id: 'd-fr-4',
      type: 'vocal',
      audioText: 'Où se trouve la gare centrale',
      question: 'Test vocal : demandez votre chemin :',
      translation: 'Où se trouve la gare centrale ?',
      expectedText: 'Où se trouve la gare centrale',
      acceptableAnswers: ['ou se trouve la gare centrale'],
      hint: 'En voyage.',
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
      question: 'Tapez la formule de remerciement :',
      translation: 'Merci beaucoup',
      expectedText: 'ありがとうございます',
      acceptableAnswers: ['ありがとうございます', 'arigatou gozaimasu', 'arigato gozaimasu'],
      hint: 'Merci beaucoup en japonais.',
    },
    {
      id: 'd-ja-3',
      type: 'vocal',
      audioText: 'すみません',
      question: 'Prononcez clairement à voix haute :',
      translation: 'Excusez-moi / Pardon',
      expectedText: 'すみません',
      acceptableAnswers: ['すみません', 'sumimasen'],
      hint: 'Pardon / Excusez-moi.',
    },
    {
      id: 'd-ja-4',
      type: 'vocal',
      audioText: 'お水をお願いします',
      question: "Test vocal : commandez de l'eau poliment :",
      translation: "De l'eau s'il vous plaît",
      expectedText: 'お水をお願いします',
      acceptableAnswers: ['お水をお願いします', 'omizu wo onegaishimasu'],
      hint: 'Au restaurant japonais.',
    },
  ],
  it: [
    {
      id: 'd-it-1',
      type: 'words',
      audioText: 'Un caffè per favore',
      question: 'Sélectionnez les mots entendus :',
      translation: "Un café s'il vous plaît",
      wordPool: ['Un', 'caffè', 'per', 'favore', 'grazie', 'ciao'],
      correctWords: ['Un', 'caffè', 'per', 'favore'],
      expectedText: 'Un caffè per favore',
      acceptableAnswers: ['un caffe per favore'],
      hint: "Un café s'il vous plaît.",
    },
    {
      id: 'd-it-2',
      type: 'typed',
      audioText: 'Buongiorno a tutti',
      question: 'Tapez la salutation entendue :',
      translation: 'Bonjour à tous',
      expectedText: 'Buongiorno a tutti',
      acceptableAnswers: ['buongiorno a tutti'],
      hint: 'Bonjour à tous.',
    },
    {
      id: 'd-it-3',
      type: 'vocal',
      audioText: 'Piacere di conoscerti',
      question: 'Prononcez la phrase à voix haute :',
      translation: 'Enchanté de te rencontrer',
      expectedText: 'Piacere di conoscerti',
      acceptableAnswers: ['piacere di conoscerti', 'piacere'],
      hint: 'Ravi(e) de te rencontrer.',
    },
    {
      id: 'd-it-4',
      type: 'vocal',
      audioText: 'Il conto per favore',
      question: "Test vocal : demandez l'addition :",
      translation: "L'addition s'il vous plaît",
      expectedText: 'Il conto per favore',
      acceptableAnswers: ['il conto per favore'],
      hint: 'Au restaurant italien.',
    },
  ],
  de: [
    {
      id: 'd-de-1',
      type: 'words',
      audioText: 'Guten Morgen wie geht es dir',
      question: 'Remettez les mots dans l’ordre :',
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
      question: 'Tapez la phrase entendue :',
      translation: "Je m'appelle Lukas",
      expectedText: 'Ich heiße Lukas',
      acceptableAnswers: ['ich heiße lukas', 'ich heisse lukas'],
      hint: "Je m'appelle Lukas.",
    },
    {
      id: 'd-de-3',
      type: 'vocal',
      audioText: 'Vielen Dank für Ihre Hilfe',
      question: 'Prononcez à voix haute :',
      translation: 'Merci beaucoup pour votre aide',
      expectedText: 'Vielen Dank für Ihre Hilfe',
      acceptableAnswers: ['vielen dank fur ihre hilfe', 'vielen dank'],
      hint: 'Merci beaucoup.',
    },
    {
      id: 'd-de-4',
      type: 'vocal',
      audioText: 'Einen Kaffee mit Milch bitte',
      question: 'Test vocal : commandez un café au lait :',
      translation: "Un café au lait s'il vous plaît",
      expectedText: 'Einen Kaffee mit Milch bitte',
      acceptableAnswers: ['einen kaffee mit milch bitte'],
      hint: 'Au café.',
    },
  ],
  pt: [
    {
      id: 'd-pt-1',
      type: 'words',
      audioText: 'Bom dia tudo bem com você',
      question: 'Sélectionnez les mots entendus :',
      translation: 'Bonjour, comment allez-vous ?',
      wordPool: ['Bom', 'dia', 'tudo', 'bem', 'com', 'você', 'obrigado'],
      correctWords: ['Bom', 'dia', 'tudo', 'bem', 'com', 'você'],
      expectedText: 'Bom dia tudo bem com você',
      acceptableAnswers: ['bom dia tudo bem com voce'],
      hint: 'Salutation brésilienne / portugaise.',
    },
    {
      id: 'd-pt-2',
      type: 'typed',
      audioText: 'Muito obrigado pela ajuda',
      question: 'Tapez la phrase entendue :',
      translation: "Merci beaucoup pour l'aide",
      expectedText: 'Muito obrigado pela ajuda',
      acceptableAnswers: ['muito obrigado pela ajuda'],
      hint: 'Remerciement poli.',
    },
    {
      id: 'd-pt-3',
      type: 'vocal',
      audioText: 'Um café com leite por favor',
      question: 'Test vocal : commandez au café :',
      translation: "Un café au lait s'il vous plaît",
      expectedText: 'Um café com leite por favor',
      acceptableAnswers: ['um cafe com leite por favor'],
      hint: 'Commande matinale.',
    },
  ],
  zh: [
    {
      id: 'd-zh-1',
      type: 'words',
      audioText: '你好 你好吗',
      question: 'Sélectionnez les expressions entendues :',
      translation: 'Bonjour, comment vas-tu ?',
      wordPool: ['你好', '你好吗', '谢谢', '再见'],
      correctWords: ['你好', '你好吗'],
      expectedText: '你好 你好吗',
      acceptableAnswers: ['你好你好吗', 'ni hao ni hao ma'],
      hint: 'Salutation standard.',
    },
    {
      id: 'd-zh-2',
      type: 'typed',
      audioText: '谢谢你的帮助',
      question: 'Écrivez en caractères ou en pinyin :',
      translation: 'Merci pour ton aide',
      expectedText: '谢谢你的帮助',
      acceptableAnswers: ['谢谢你的帮助', 'xie xie ni de bang zhu', 'xiexie'],
      hint: 'Remerciement.',
    },
    {
      id: 'd-zh-3',
      type: 'vocal',
      audioText: '请给我一杯茶',
      question: 'Test vocal : demandez une tasse de thé :',
      translation: "Donnez-moi un thé s'il vous plaît",
      expectedText: '请给我一杯茶',
      acceptableAnswers: ['请给我一杯茶', 'qing gei wo yi bei cha'],
      hint: 'Au salon de thé.',
    },
  ],
  ar: [
    {
      id: 'd-ar-1',
      type: 'words',
      audioText: 'مرحبا كيف حالك',
      question: 'Sélectionnez les mots entendus :',
      translation: 'Bonjour, comment vas-tu ?',
      wordPool: ['مرحبا', 'كيف', 'حالك', 'شكرا'],
      correctWords: ['مرحبا', 'كيف', 'حالك'],
      expectedText: 'مرحبا كيف حالك',
      acceptableAnswers: ['مرحبا كيف حالك', 'marhaban kayfa haluk'],
      hint: 'Salutation usuelle.',
    },
    {
      id: 'd-ar-2',
      type: 'typed',
      audioText: 'شكرا جزيلا',
      question: 'Écrivez en arabe ou phonétique :',
      translation: 'Merci beaucoup',
      expectedText: 'شكرا جزيلا',
      acceptableAnswers: ['شكرا جزيلا', 'shukran jazilan', 'shukran'],
      hint: 'Remerciement.',
    },
    {
      id: 'd-ar-3',
      type: 'vocal',
      audioText: 'قهوة من فضلك',
      question: 'Test vocal : commandez un café :',
      translation: "Un café s'il vous plaît",
      expectedText: 'قهوة من فضلك',
      acceptableAnswers: ['قهوة من فضلك', 'qahwa min fadlik'],
      hint: 'Au café.',
    },
  ],
  ru: [
    {
      id: 'd-ru-1',
      type: 'words',
      audioText: 'Доброе утро как дела',
      question: 'Remettez les mots dans l’ordre :',
      translation: 'Bonjour, comment ça va ?',
      wordPool: ['Доброе', 'утро', 'как', 'дела', 'спасибо'],
      correctWords: ['Доброе', 'утро', 'как', 'дела'],
      expectedText: 'Доброе утро как дела',
      acceptableAnswers: ['доброе утро как дела', 'dobroe utro kak dela'],
      hint: 'Le matin.',
    },
    {
      id: 'd-ru-2',
      type: 'typed',
      audioText: 'Большое спасибо',
      question: 'Tapez la phrase entendue :',
      translation: 'Merci beaucoup',
      expectedText: 'Большое спасибо',
      acceptableAnswers: ['большое спасибо', 'bolshoe spasibo'],
      hint: 'Remerciement.',
    },
    {
      id: 'd-ru-3',
      type: 'vocal',
      audioText: 'Один кофе пожалуйста',
      question: 'Test vocal : commandez un café :',
      translation: "Un café s'il vous plaît",
      expectedText: 'Один кофе пожалуйста',
      acceptableAnswers: ['один кофе пожалуйста', 'odin kofe pozhaluysta'],
      hint: 'Au café.',
    },
  ],
  ko: [
    {
      id: 'd-ko-1',
      type: 'words',
      audioText: '안녕하세요 잘 지냈어요',
      question: 'Sélectionnez les mots entendus :',
      translation: 'Bonjour, allez-vous bien ?',
      wordPool: ['안녕하세요', '잘', '지냈어요', '감사합니다'],
      correctWords: ['안녕하세요', '잘', '지냈어요'],
      expectedText: '안녕하세요 잘 지냈어요',
      acceptableAnswers: ['안녕하세요 잘 지냈어요', 'annyeonghaseyo'],
      hint: 'Salutation polie.',
    },
    {
      id: 'd-ko-2',
      type: 'typed',
      audioText: '정말 감사합니다',
      question: 'Écrivez en coréen ou romanisation :',
      translation: 'Merci vraiment beaucoup',
      expectedText: '정말 감사합니다',
      acceptableAnswers: ['정말 감사합니다', 'jeongmal kamsahamnida', 'kamsahamnida'],
      hint: 'Remerciement.',
    },
    {
      id: 'd-ko-3',
      type: 'vocal',
      audioText: '커피 한 잔 주세요',
      question: 'Test vocal : commandez un café :',
      translation: "Un café s'il vous plaît",
      expectedText: '커피 한 잔 주세요',
      acceptableAnswers: ['커피 한 잔 주세요', 'keopi han jan juseyo'],
      hint: 'Au café à Séoul.',
    },
  ],
  nl: [
    {
      id: 'd-nl-1',
      type: 'words',
      audioText: 'Goedemorgen hoe gaat het met jou',
      question: 'Remettez les mots dans l’ordre :',
      translation: 'Bonjour, comment vas-tu ?',
      wordPool: ['Goedemorgen', 'hoe', 'gaat', 'het', 'met', 'jou', 'dank'],
      correctWords: ['Goedemorgen', 'hoe', 'gaat', 'het', 'met', 'jou'],
      expectedText: 'Goedemorgen hoe gaat het met jou',
      acceptableAnswers: ['goedemorgen hoe gaat het met jou'],
      hint: 'Salutation matinale.',
    },
    {
      id: 'd-nl-2',
      type: 'typed',
      audioText: 'Dank u wel voor uw hulp',
      question: 'Tapez la phrase entendue :',
      translation: 'Merci beaucoup pour votre aide',
      expectedText: 'Dank u wel voor uw hulp',
      acceptableAnswers: ['dank u wel voor uw hulp'],
      hint: 'Formule de politesse.',
    },
    {
      id: 'd-nl-3',
      type: 'vocal',
      audioText: 'Een kopje koffie alstublieft',
      question: 'Test vocal : commandez une boisson :',
      translation: "Une tasse de café s'il vous plaît",
      expectedText: 'Een kopje koffie alstublieft',
      acceptableAnswers: ['een kopje koffie alstublieft'],
      hint: 'Au café à Amsterdam.',
    },
  ],
};

interface DictationPracticeModalProps {
  languageId: SupportedLanguageId;
  modeFilter?: 'all' | 'vocal';
  onClose: () => void;
  onAwardXp: (amount: number) => void;
  onAwardGems: (amount: number) => void;
}

export const DictationPracticeModal: React.FC<DictationPracticeModalProps> = ({
  languageId,
  modeFilter = 'all',
  onClose,
  onAwardXp,
  onAwardGems,
}) => {
  const items = useMemo(() => {
    const allItems = DICTATION_COLLECTION[languageId] || DICTATION_COLLECTION.es;
    if (modeFilter === 'vocal') {
      const vocalItems = allItems.filter((i) => i.type === 'vocal');
      return vocalItems.length > 0 ? vocalItems : allItems;
    }
    return allItems;
  }, [languageId, modeFilter]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [typedInput, setTypedInput] = useState('');
  const [speechTranscript, setSpeechTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [status, setStatus] = useState<'answering' | 'correct' | 'incorrect' | 'complete'>('answering');
  const [score, setScore] = useState(0);
  const [accentNotice, setAccentNotice] = useState<string | null>(null);

  const currentItem = items[currentIndex] || items[0];

  useEffect(() => {
    if (currentItem && status === 'answering') {
      const timer = setTimeout(() => {
        speakText(currentItem.audioText, languageId, 'normal');
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, languageId, currentItem]);

  const startSpeechRecognition = () => {
    setSpeechNotice(null);
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechNotice(
        "Le micro direct n'est pas disponible sur cet écran : prononcez la phrase à voix haute puis utilisez le bouton d'auto-évaluation ci-dessous."
      );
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
        setSpeechNotice("Micro indisponible ici : vous pouvez tout de même pratiquer à l'oral et valider ci-dessous.");
      };

      recognition.onend = () => {
        setIsListening(false);
      };
    } catch {
      setIsListening(false);
      setSpeechNotice("Impossible d'activer le micro : utilisez l'auto-évaluation orale ci-dessous.");
    }
  };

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
        setAccentNotice(`Variante acceptée ! Orthographe exacte : "${currentItem.expectedText}"`);
      } else {
        setAccentNotice(null);
      }
      setStatus('correct');
    } else {
      sounds.playIncorrect();
      setStatus('incorrect');
    }
  };

  const handleSelfVerifyVocal = () => {
    sounds.playCorrect();
    setSpeechTranscript(currentItem.expectedText);
    setScore((s) => s + 1);
    setAccentNotice(null);
    setStatus('correct');
  };

  const handleNext = () => {
    if (currentIndex + 1 < items.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedWords([]);
      setTypedInput('');
      setSpeechTranscript('');
      setSpeechNotice(null);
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
      onAwardXp(Math.max(5, score * 3 + 4));
      onAwardGems(15);
    }
  };

  return (
    <div className="fixed inset-0 z-50 kigo-modal-safe-top bg-slate-950 flex flex-col max-w-md mx-auto overflow-hidden animate-in fade-in duration-200">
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
              {modeFilter === 'vocal' ? <Mic className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
            </div>
            <span className="text-xs font-black text-white uppercase tracking-wider">
              {modeFilter === 'vocal' ? 'Test Vocal Kigo' : 'Atelier Dictée Kigo'}
            </span>
          </div>
        </div>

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
              {modeFilter === 'vocal' ? '🎙️' : '🎧'}
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">
                {modeFilter === 'vocal' ? 'Test Vocal Validé !' : "Oreille d'Or validée !"}
              </h2>
              <p className="text-slate-400 text-xs mt-1">
                Score : {score} sur {items.length} défis réussis.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="text-[10px] text-slate-400 font-bold block">XP GAGNÉS</span>
                <span className="text-xl font-black text-amber-400 tabular-nums">+{Math.max(5, score * 3 + 4)} XP</span>
              </div>
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="text-[10px] text-slate-400 font-bold block">PRÉCISION</span>
                <span className="text-xl font-black text-emerald-400 tabular-nums">
                  {Math.round((score / Math.max(1, items.length)) * 100)}%
                </span>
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
                    : 'Test vocal oral'}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-100">{currentItem.question}</h3>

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

            {/* Central Audio Station */}
            <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col items-center gap-3 text-center shadow-lg">
              <span className="text-[11px] text-slate-400 font-medium">
                Appuyez pour écouter en vitesse normale ou ralentie :
              </span>
              <DualSpeedSpeaker
                text={currentItem.audioText}
                languageCode={languageId}
                size="lg"
                defaultSpeed="normal"
              />
            </div>

            {currentItem.type === 'words' && (
              <div className="space-y-4">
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
                    💡 Les lettres sans accents sont acceptées lors de la frappe !
                  </p>
                  <p className="text-[11px] text-slate-400 italic">Indice : {currentItem.hint}</p>
                </div>
              </div>
            )}

            {currentItem.type === 'vocal' && (
              <div className="space-y-4 text-center">
                <div className="p-2.5 rounded-2xl bg-slate-900/70 border border-slate-800 text-sm font-black text-cyan-200">
                  "{currentItem.expectedText}"
                </div>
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
                      {isListening ? 'Écoute en cours...' : 'Touchez le micro pour prononcer'}
                    </span>
                  )}
                </div>

                {speechNotice && (
                  <p className="text-[11px] text-amber-300 bg-amber-950/30 border border-amber-500/30 rounded-xl p-2.5">
                    {speechNotice}
                  </p>
                )}

                {status === 'answering' && (
                  <button
                    type="button"
                    onClick={handleSelfVerifyVocal}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer"
                  >
                    J'ai répété la phrase à voix haute (Valider)
                  </button>
                )}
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
              </div>
            </div>
          )}

          {status === 'incorrect' && (
            <div className="mb-3 flex items-start gap-2.5 text-rose-400 animate-in fade-in">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1.5 w-full">
                <div className="font-black text-sm">Pas tout à fait !</div>
                <div className="p-2.5 rounded-xl bg-rose-900/40 border border-rose-700/50 text-xs">
                  <span className="text-[10px] uppercase font-bold text-rose-300 block tracking-wider">
                    Orthographe exacte requise :
                  </span>
                  <span className="font-black text-sm text-white block mt-0.5">
                    {currentItem.expectedText}
                  </span>
                </div>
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
              {modeFilter === 'vocal' ? 'Vérifier ma prononciation' : 'Vérifier ma dictée'}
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
