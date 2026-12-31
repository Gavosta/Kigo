import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Sparkles,
  Bot,
  Globe,
  Zap,
  RotateCcw,
} from 'lucide-react';
import { AITutorLevel, ConversationMessage, SupportedLanguageId } from '../types';
import { CONVERSATION_SCENARIOS, SUPPORTED_LANGUAGES } from '../data/learningData';
import { sounds, speakText, stopSpeaking } from '../utils/audio';
import { DualSpeedSpeaker } from './DualSpeedSpeaker';
import { API_BASE_URL } from '../utils/api';

const CHAT_STORAGE_KEY = 'kigo_ai_chat_threads_v1';
const MAX_MESSAGES_PER_THREAD = 40;
const CHAT_TIMEOUT_MS = 25000;

function loadSavedThread(threadKey: string): ConversationMessage[] | null {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, ConversationMessage[]>;
    const list = all?.[threadKey];
    return Array.isArray(list) && list.length > 0 ? list : null;
  } catch {
    return null;
  }
}

function saveThread(
  threadKey: string,
  list: ConversationMessage[]
): Record<string, ConversationMessage[]> | null {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, ConversationMessage[]>) : {};
    all[threadKey] = list.slice(-MAX_MESSAGES_PER_THREAD);
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(all));
    return all;
  } catch {
    // ignore storage errors
    return null;
  }
}

function clearSavedThread(threadKey: string): Record<string, ConversationMessage[]> | null {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, ConversationMessage[]>;
    delete all[threadKey];
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(all));
    return all;
  } catch {
    // ignore storage errors
    return null;
  }
}

interface AIConversationViewProps {
  languageId: SupportedLanguageId;
  onAwardXp: (amount: number) => void;
  onIncrementAIQuest: () => void;
  initialScenarioId?: string;
  initialLevel?: AITutorLevel;
  autoSpeakEnabled?: boolean;
  onScenarioChange?: (scenarioId: string) => void;
  onLevelChange?: (level: AITutorLevel) => void;
  onChatThreadsChange?: (threads: Record<string, ConversationMessage[]>) => void;
}

export const AIConversationView: React.FC<AIConversationViewProps> = ({
  languageId,
  onAwardXp,
  onIncrementAIQuest,
  initialScenarioId = 'cafe',
  initialLevel = 'débutant',
  autoSpeakEnabled = true,
  onScenarioChange,
  onLevelChange,
  onChatThreadsChange,
}) => {
  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.id === languageId) || SUPPORTED_LANGUAGES[0];

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(initialScenarioId);
  const [userLevel, setUserLevel] = useState<AITutorLevel>(initialLevel);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showTranslations, setShowTranslations] = useState<Record<string, boolean>>({});
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const chatAbortRef = useRef<AbortController | null>(null);

  const activeScenario =
    CONVERSATION_SCENARIOS.find((s) => s.id === selectedScenarioId) || CONVERSATION_SCENARIOS[0];
  const threadKey = `${languageId}:${selectedScenarioId}`;

  const createInitialMessage = (): ConversationMessage => {
    const initial =
      activeScenario.initialKigoMessage[languageId] || activeScenario.initialKigoMessage.es;
    return {
      id: 'init-msg',
      sender: 'kigo',
      text: initial.text,
      translation: initial.translation,
      suggestions: initial.suggestions,
      timestamp: "À l'instant",
    };
  };

  useEffect(() => {
    chatAbortRef.current?.abort();
    setIsTyping(false);
    setChatError(null);
    const saved = loadSavedThread(threadKey);
    const initialList = saved || [createInitialMessage()];
    setMessages(initialList);
    setShowTranslations({});

    if (!saved && autoSpeakEnabled) {
      const timer = setTimeout(() => {
        speakText(initialList[0].text, languageId);
      }, 350);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [threadKey, languageId, activeScenario, autoSpeakEnabled]);

  useEffect(() => {
    setSelectedScenarioId(initialScenarioId);
  }, [initialScenarioId]);

  useEffect(() => {
    setUserLevel(initialLevel);
  }, [initialLevel]);

  const handleResetConversation = () => {
    sounds.playTap();
    chatAbortRef.current?.abort();
    setIsTyping(false);
    setChatError(null);
    const all = clearSavedThread(threadKey);
    if (all && onChatThreadsChange) onChatThreadsChange(all);
    const init = createInitialMessage();
    setMessages([init]);
    setShowTranslations({});
    if (autoSpeakEnabled) speakText(init.text, languageId);
  };

  // Quand l'utilisateur quitte l'onglet Tuteur : couper voix + micro + requête en cours
  useEffect(() => {
    return () => {
      chatAbortRef.current?.abort();
      stopSpeaking();
      try {
        recognitionRef.current?.abort?.();
      } catch {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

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
      setSpeechError(
        'Reconnaissance vocale indisponible sur cet appareil. Saisissez votre phrase au clavier.'
      );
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
        pt: 'pt-BR',
        zh: 'zh-CN',
        ar: 'ar-SA',
        ru: 'ru-RU',
        ko: 'ko-KR',
        nl: 'nl-NL',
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
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setSpeechError("Veuillez autoriser l'accès au microphone.");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;

    sounds.playTap();

    const userMsg: ConversationMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: "À l'instant",
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    const savedAfterUser = saveThread(threadKey, newHistory);
    if (savedAfterUser && onChatThreadsChange) onChatThreadsChange(savedAfterUser);
    setInputText('');
    setChatError(null);
    setIsTyping(true);

    chatAbortRef.current?.abort();
    const controller = new AbortController();
    chatAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text.slice(0, 1500),
          language: currentLang.name,
          scenario: activeScenario.title,
          userLevel,
          history: newHistory.slice(-16).map((m) => ({ sender: m.sender, text: m.text.slice(0, 1500) })),
        }),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || 'Erreur de réponse du serveur IA');
      }

      const kigoMsg: ConversationMessage = {
        id: `kigo-${Date.now()}`,
        sender: 'kigo',
        text: data.reply,
        translation: data.translation,
        correction: data.correction,
        suggestions: data.suggestions,
        timestamp: "À l'instant",
      };

      setMessages((prev) => {
        const updated = [...prev, kigoMsg];
        const savedAfterBot = saveThread(threadKey, updated);
        if (savedAfterBot && onChatThreadsChange) onChatThreadsChange(savedAfterBot);
        return updated;
      });
      sounds.playGems();
      if (autoSpeakEnabled) speakText(data.reply, languageId);
      onAwardXp(data.xpAwarded || 5);
      onIncrementAIQuest();
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setChatError('La réponse du tuteur a pris trop de temps. Réessayez.');
      } else {
        setChatError(
          err?.message || "Impossible d'obtenir une réponse du tuteur IA pour le moment."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (chatAbortRef.current === controller) chatAbortRef.current = null;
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
    <div className="flex flex-col lg:flex-row w-full h-full bg-slate-900/80 rounded-2xl lg:rounded-3xl border border-slate-800 overflow-hidden shadow-xl">
      {/* En-tête Tuteur & Scénarios (barre horizontale mobile, colonne gauche plein écran desktop) */}
      <div className="bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-800 p-3.5 sm:p-4 lg:w-72 xl:w-80 flex flex-col gap-3 shrink-0 lg:overflow-y-auto">
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300 shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold text-white truncate">
                Tuteur Kigo
              </h1>
              <p className="text-xs text-slate-400 truncate">
                Français → {currentLang.name}
              </p>
            </div>
          </div>

          {messages.length > 1 && (
            <button
              type="button"
              onClick={handleResetConversation}
              title="Réinitialiser la conversation"
              aria-label="Réinitialiser la conversation"
              className="min-w-[36px] min-h-[36px] rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sélecteur de niveau */}
        <div className="space-y-1.5">
          <span className="hidden lg:block text-[11px] font-semibold text-slate-400">
            Niveau de dialogue
          </span>
          <div className="grid grid-cols-3 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            {(['débutant', 'intermédiaire', 'avancé'] as const).map((lvl) => (
              <button
                key={lvl}
                id={`level-btn-${lvl}`}
                onClick={() => {
                  sounds.playTap();
                  setUserLevel(lvl);
                  onLevelChange?.(lvl);
                }}
                className={`min-h-[34px] px-2 py-1 rounded-lg capitalize font-bold transition cursor-pointer whitespace-nowrap ${
                  userLevel === lvl
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lvl === 'intermédiaire' ? 'Inter.' : lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Scénarios */}
        <div className="space-y-1.5 flex-1 min-h-0">
          <span className="hidden lg:block text-[11px] font-semibold text-slate-400">
            Scénarios de mise en situation
          </span>
          <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-0.5 scrollbar-none">
            {CONVERSATION_SCENARIOS.map((sc) => {
              const isSelected = sc.id === selectedScenarioId;
              return (
                <button
                  key={sc.id}
                  id={`scenario-chip-${sc.id}`}
                  onClick={() => {
                    sounds.playTap();
                    setSelectedScenarioId(sc.id);
                    onScenarioChange?.(sc.id);
                  }}
                  className={`min-h-[38px] lg:min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-left whitespace-nowrap lg:whitespace-normal transition border cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-violet-500/20 border-violet-400 text-violet-100'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold">{sc.title}</div>
                  {sc.description && (
                    <div className="hidden lg:block text-[11px] text-slate-400 font-normal mt-0.5 line-clamp-2">
                      {sc.description}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Zone de discussion plein espace */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
      {/* Fil de discussion */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-950/60">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          const isTranslated = showTranslations[msg.id];

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[75%] rounded-2xl p-3.5 text-sm ${
                  isUser
                    ? 'bg-emerald-600 text-white rounded-br-sm'
                    : 'bg-slate-900 border border-slate-800 text-slate-100 rounded-bl-sm'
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

                {!isUser && msg.translation && isTranslated && (
                  <div className="mt-2 pt-2 border-t border-slate-800 text-xs text-slate-400">
                    {msg.translation}
                  </div>
                )}
              </div>

              {!isUser && msg.translation && (
                <button
                  id={`translate-toggle-${msg.id}`}
                  onClick={() => toggleTranslation(msg.id)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 px-1.5 py-0.5 flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{isTranslated ? 'Masquer la traduction' : 'Voir la traduction'}</span>
                </button>
              )}

              {msg.correction && (
                <div className="max-w-[88%] sm:max-w-[75%] bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-amber-300">Conseil de Kigo</div>
                    <div className="mt-0.5 leading-relaxed">{msg.correction}</div>
                  </div>
                </div>
              )}

              {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1 max-w-[92%]">
                  {msg.suggestions.map((sugg, i) => (
                    <button
                      key={i}
                      id={`suggestion-${msg.id}-${i}`}
                      onClick={() => handleSendMessage(sugg)}
                      className="min-h-[36px] text-xs px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium transition active:scale-95 text-left cursor-pointer"
                    >
                      {sugg}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900 border border-slate-800 rounded-2xl px-3.5 py-2.5 w-fit">
            <Bot className="w-4 h-4 text-violet-400 animate-spin" />
            <span>Kigo prépare sa réponse en {currentLang.name}...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {(speechError || chatError) && (
        <div className="px-4 py-2 bg-rose-500/10 border-t border-rose-500/20 text-xs text-rose-300 flex items-center justify-between gap-2">
          <span>{chatError || speechError}</span>
          <button
            type="button"
            onClick={() => {
              setChatError(null);
              setSpeechError(null);
            }}
            className="font-bold underline shrink-0 cursor-pointer"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Zone de saisie */}
      <div className="p-3 sm:p-4 bg-slate-900 border-t border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            id="voice-recognition-mic-btn"
            onClick={toggleSpeechRecognition}
            className={`min-w-[46px] min-h-[46px] rounded-2xl flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0 ${
              isListening
                ? 'bg-rose-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
            title={isListening ? "Arrêter l'écoute" : 'Parler au micro'}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            id="ai-conversation-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            maxLength={1500}
            placeholder={
              isListening
                ? 'Parlez maintenant dans le micro...'
                : `Écrivez en ${currentLang.name}...`
            }
            className="flex-1 min-h-[46px] bg-slate-950 border border-slate-800 rounded-2xl px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-violet-500"
          />

          <button
            type="submit"
            id="send-ai-message-btn"
            disabled={!inputText.trim() || isTyping}
            className="min-w-[46px] min-h-[46px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:hover:bg-emerald-500 text-slate-950 flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
        <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 pt-2">
          <span>+5 XP par échange avec le tuteur</span>
          <span className="flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-amber-400" /> Réponses adaptées à votre niveau
          </span>
        </div>
      </div>
      </div>
    </div>
  );
};
