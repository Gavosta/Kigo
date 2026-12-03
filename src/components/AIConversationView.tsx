import React, { useState, useEffect, useRef } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  Sparkles,
  Bot,
  Globe,
  RotateCcw,
  CheckCircle2,
  HelpCircle,
  Zap,
} from 'lucide-react';
import { ConversationMessage, ConversationScenario, SupportedLanguageId } from '../types';
import { CONVERSATION_SCENARIOS, SUPPORTED_LANGUAGES } from '../data/learningData';
import { sounds, speakText } from '../utils/audio';
import { DualSpeedSpeaker } from './DualSpeedSpeaker';

interface AIConversationViewProps {
  languageId: SupportedLanguageId;
  onAwardXp: (amount: number) => void;
  onIncrementAIQuest: () => void;
}

export const AIConversationView: React.FC<AIConversationViewProps> = ({
  languageId,
  onAwardXp,
  onIncrementAIQuest,
}) => {
  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.id === languageId) || SUPPORTED_LANGUAGES[0];

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('cafe');
  const [userLevel, setUserLevel] = useState<'débutant' | 'intermédiaire' | 'avancé'>('débutant');
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showTranslations, setShowTranslations] = useState<Record<string, boolean>>({});
  const [speechError, setSpeechError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);

  const activeScenario = CONVERSATION_SCENARIOS.find((s) => s.id === selectedScenarioId) || CONVERSATION_SCENARIOS[0];

  // Initialize scenario messages when scenario or language changes
  useEffect(() => {
    const initial = activeScenario.initialKigoMessage[languageId] || activeScenario.initialKigoMessage.es;
    const initialMsg: ConversationMessage = {
      id: 'init-msg',
      sender: 'kigo',
      text: initial.text,
      translation: initial.translation,
      suggestions: initial.suggestions,
      timestamp: 'À l\'instant',
    };
    setMessages([initialMsg]);
    setShowTranslations({});

    // Pronounce the initial greeting
    setTimeout(() => {
      speakText(initial.text, languageId);
    }, 400);
  }, [selectedScenarioId, languageId]);

  // Scroll to bottom whenever messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Handle Speech Recognition
  const toggleSpeechRecognition = () => {
    sounds.playTap();
    setSpeechError(null);

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError("Reconnaissance vocale non supportée par votre navigateur. Vous pouvez saisir votre message au clavier.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      const langCodes: Record<string, string> = {
        es: 'es-ES',
        en: 'en-US',
        ja: 'ja-JP',
        it: 'it-IT',
        de: 'de-DE',
        fr: 'fr-FR',
      };

      recognition.lang = langCodes[languageId] || 'es-ES';
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join('');
        setInputText(transcript);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setSpeechError("Veuillez autoriser l'accès au microphone.");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
    }
  };

  // Send message to Kigo AI
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;

    sounds.playTap();

    const userMsg: ConversationMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: 'À l\'instant',
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInputText('');
    setIsTyping(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language: currentLang.name,
          scenario: activeScenario.title,
          userLevel,
          history: newHistory.slice(-5).map((m) => ({ sender: m.sender, text: m.text })),
        }),
      });

      if (!response.ok) {
        throw new Error('Erreur de réponse du serveur');
      }

      const data = await response.json();

      const kigoMsg: ConversationMessage = {
        id: `kigo-${Date.now()}`,
        sender: 'kigo',
        text: data.reply,
        translation: data.translation,
        correction: data.correction,
        suggestions: data.suggestions,
        timestamp: 'À l\'instant',
      };

      setMessages((prev) => [...prev, kigoMsg]);
      sounds.playGems();

      // Trigger text to speech for AI answer
      speakText(data.reply, languageId);

      // Award gamification rewards
      onAwardXp(data.xpAwarded || 15);
      onIncrementAIQuest();
    } catch (err) {
      console.error(err);
      // Fallback friendly message
      const fallbackMsg: ConversationMessage = {
        id: `kigo-${Date.now()}`,
        sender: 'kigo',
        text: "¡Muy bien! Sigamos practicando juntos.",
        translation: "Très bien ! Continuons à nous entraîner ensemble.",
        suggestions: ["De acuerdo", "¿Qué más?", "¡Gracias!"],
        timestamp: 'À l\'instant',
      };
      setMessages((prev) => [...prev, fallbackMsg]);
      onAwardXp(10);
    } finally {
      setIsTyping(false);
    }
  };

  const toggleTranslation = (id: string) => {
    sounds.playTap();
    setShowTranslations((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-125px)] max-w-md mx-auto bg-slate-950">
      {/* Top Scenario & Level Switcher */}
      <div className="bg-slate-900 border-b border-slate-800 p-3 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
                Kigo Tutor IA
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-black">
                  EN DIRECT
                </span>
              </h2>
              <p className="text-[10px] text-slate-400">Pratique orale & écrite en {currentLang.name}</p>
            </div>
          </div>

          {/* Level selector */}
          <div className="flex items-center bg-slate-800 p-0.5 rounded-xl border border-slate-700 text-[10px]">
            {(['débutant', 'intermédiaire'] as const).map((lvl) => (
              <button
                key={lvl}
                id={`level-btn-${lvl}`}
                onClick={() => {
                  sounds.playTap();
                  setUserLevel(lvl);
                }}
                className={`px-2 py-1 rounded-lg capitalize font-bold transition ${
                  userLevel === lvl
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Scenarios pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {CONVERSATION_SCENARIOS.map((sc) => {
            const isSelected = sc.id === selectedScenarioId;
            return (
              <button
                key={sc.id}
                id={`scenario-chip-${sc.id}`}
                onClick={() => {
                  sounds.playTap();
                  setSelectedScenarioId(sc.id);
                }}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap transition border ${
                  isSelected
                    ? 'bg-violet-500/20 border-violet-500 text-violet-300'
                    : 'bg-slate-800/80 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {sc.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          const isTranslated = showTranslations[msg.id];

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
            >
              {/* Message bubble */}
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 shadow-sm text-sm ${
                  isUser
                    ? 'bg-emerald-600 text-white rounded-br-xs'
                    : 'bg-slate-900 border border-slate-800 text-slate-100 rounded-bl-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium leading-relaxed">{msg.text}</p>
                  {!isUser && (
                    <div className="shrink-0">
                      <DualSpeedSpeaker
                        text={msg.text}
                        languageCode={languageId}
                        size="sm"
                      />
                    </div>
                  )}
                </div>

                {/* Translation display */}
                {!isUser && msg.translation && isTranslated && (
                  <div className="mt-2 pt-2 border-t border-slate-800 text-xs text-slate-400 italic">
                    🇫🇷 {msg.translation}
                  </div>
                )}
              </div>

              {/* Translation toggle button */}
              {!isUser && msg.translation && (
                <button
                  id={`translate-toggle-${msg.id}`}
                  onClick={() => toggleTranslation(msg.id)}
                  className="text-[10px] text-slate-400 hover:text-slate-200 px-2 py-0.5 flex items-center gap-1 font-semibold"
                >
                  <Globe className="w-3 h-3" />
                  <span>{isTranslated ? 'Masquer la traduction' : 'Voir la traduction'}</span>
                </button>
              )}

              {/* Real-time Grammar Correction Card */}
              {msg.correction && (
                <div className="max-w-[85%] bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 text-xs text-amber-300 flex items-start gap-2 animate-in fade-in">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-amber-200">Conseil de Kigo</div>
                    <div>{msg.correction}</div>
                  </div>
                </div>
              )}

              {/* Quick suggestion reply chips from Kigo */}
              {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1.5 max-w-[90%]">
                  {msg.suggestions.map((sugg, i) => (
                    <button
                      key={i}
                      id={`suggestion-${msg.id}-${i}`}
                      onClick={() => handleSendMessage(sugg)}
                      className="text-[11px] px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium transition active:scale-95 text-left"
                    >
                      💬 {sugg}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* AI Typing indicator */}
        {isTyping && (
          <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900 border border-slate-800 rounded-2xl px-3 py-2 w-fit">
            <Bot className="w-4 h-4 text-violet-400 animate-spin" />
            <span>Kigo rédige sa réponse en {currentLang.name}...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Speech error alert if any */}
      {speechError && (
        <div className="px-4 py-1.5 bg-rose-500/10 border-t border-rose-500/20 text-[11px] text-rose-300 flex items-center justify-between">
          <span>{speechError}</span>
          <button onClick={() => setSpeechError(null)} className="font-bold underline">OK</button>
        </div>
      )}

      {/* Input Bar with Voice Recognition & Text */}
      <div className="p-3 bg-slate-900 border-t border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          {/* Mic voice record button */}
          <button
            type="button"
            id="voice-recognition-mic-btn"
            onClick={toggleSpeechRecognition}
            className={`p-3 rounded-2xl transition-all duration-200 active:scale-95 ${
              isListening
                ? 'bg-rose-500 text-white animate-pulse ring-4 ring-rose-500/30'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
            title={isListening ? 'Arrêter l\'écoute' : 'Parler au micro'}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Text Input */}
          <input
            type="text"
            id="ai-conversation-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              isListening
                ? 'Parlez maintenant dans le micro...'
                : `Écrivez en ${currentLang.name}...`
            }
            className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition"
          />

          {/* Send button */}
          <button
            type="submit"
            id="send-ai-message-btn"
            disabled={!inputText.trim() || isTyping}
            className="p-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:hover:bg-emerald-500 text-slate-950 font-bold transition active:scale-95 shadow-md shadow-emerald-500/20"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
        <div className="flex items-center justify-between text-[10px] text-slate-400 px-1 pt-1.5">
          <span>+20 XP par échange avec Kigo</span>
          <span className="flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-400" /> Mode conversation active
          </span>
        </div>
      </div>
    </div>
  );
};
