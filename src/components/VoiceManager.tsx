import React, { useState, useRef, useEffect } from 'react';
import { Volume2, User, Sparkles, ChevronDown, Check } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import {
  VoiceGender,
  KIGO_BUILTIN_VOICES,
  getInAppVoiceSettings,
  setInAppVoiceSettings,
  getRankedVoicesForLanguage,
  getBestNaturalVoice,
  getVoicePreferences,
  setVoicePreference,
  isVoiceQualityNatural,
  detectVoiceGender,
  checkServerTtsAvailable,
  sounds,
  speakText,
} from '../utils/audio';

const SAMPLE_TEXT: Record<string, string> = {
  es: '¡Hola! Qué alegría verte por aquí. Hoy vamos a practicar juntos de forma natural.',
  en: 'Hey there! It is great to have you here. Let us practice speaking naturally together today.',
  fr: 'Bonjour ! Ravi de vous retrouver. On s’entraîne ensemble tranquillement aujourd’hui ?',
  ja: 'こんにちは！今日も一緒に、自然な表現を楽しく練習しましょうね。',
  it: 'Ciao! Che piacere rivederti. Oggi ci esercitiamo insieme in modo naturale.',
  de: 'Hallo! Schön, dass du da bist. Lass uns heute ganz entspannt zusammen üben.',
  pt: 'Olá! Que bom ver você por aqui. Vamos praticar juntos de um jeito natural hoje.',
  zh: '你好！很高兴见到你，我们今天就一起轻松地练习口语吧。',
  ar: 'مرحباً! يسعدني وجودك هنا اليوم. هيا نتدرب على التحدث معاً بشكل طبيعي.',
  ru: 'Привет! Как здорово снова тебя видеть. Давай сегодня попрактикуемся легко и естественно.',
  ko: '안녕하세요! 오늘도 함께 만나서 반가워요. 자연스럽게 대화 연습해 봐요.',
  nl: 'Hoi! Leuk dat je er weer bent. Laten we vandaag samen ontspannen oefenen.',
};

export const VoiceManager: React.FC<{
  defaultLanguage?: string;
  onVoiceSettingsChange?: () => void;
}> = ({ defaultLanguage = 'es', onVoiceSettingsChange }) => {
  const [settings, setSettings] = useState(() => getInAppVoiceSettings());
  const [activeLanguage, setActiveLanguage] = useState<string>(defaultLanguage);
  const [isTesting, setIsTesting] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [voiceList, setVoiceList] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedLocalUri, setSelectedLocalUri] = useState<string>('');
  const [hasStudioVoices, setHasStudioVoices] = useState<boolean>(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  const selectedLang =
    SUPPORTED_LANGUAGES.find((l) => l.id === activeLanguage) || SUPPORTED_LANGUAGES[0];
  const genderVoices = KIGO_BUILTIN_VOICES.filter((v) => v.gender === settings.gender);

  useEffect(() => {
    let active = true;
    void checkServerTtsAvailable().then((ok) => {
      if (active) setHasStudioVoices(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const refreshVoices = () => {
      const ranked = getRankedVoicesForLanguage(activeLanguage, settings.gender);
      setVoiceList(ranked);
      const prefs = getVoicePreferences();
      const savedUri = prefs[`${activeLanguage}:${settings.gender}`];
      if (savedUri && ranked.some((v) => v.voiceURI === savedUri)) {
        setSelectedLocalUri(savedUri);
      } else {
        const best = getBestNaturalVoice(activeLanguage, settings.gender);
        setSelectedLocalUri(best?.voiceURI || '');
      }
    };

    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
      };
    }
  }, [activeLanguage, settings.gender]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [langMenuOpen]);

  const handleListen = (override = settings) => {
    setIsTesting(true);
    speakText(
      SAMPLE_TEXT[activeLanguage] || SAMPLE_TEXT.es,
      activeLanguage,
      'normal',
      override
    );
    window.setTimeout(() => setIsTesting(false), 1400);
  };

  const handleSelectGender = (gender: VoiceGender) => {
    sounds.playTap();
    const defaultForGender = KIGO_BUILTIN_VOICES.find((v) => v.gender === gender)?.id || (gender === 'male' ? 'Charon' : 'Kore');
    const next = { gender, voiceId: defaultForGender };
    setSettings(next);
    setInAppVoiceSettings(next);
    onVoiceSettingsChange?.();
    handleListen(next);
  };

  const handleSelectPersona = (voiceId: string) => {
    sounds.playTap();
    const next = { ...settings, voiceId };
    setSettings(next);
    setInAppVoiceSettings(next);
    onVoiceSettingsChange?.();
    handleListen(next);
  };

  const handleSelectLocalVoice = (uri: string) => {
    sounds.playTap();
    setSelectedLocalUri(uri);
    setVoicePreference(activeLanguage, uri, settings.gender);
    onVoiceSettingsChange?.();
    handleListen({ ...settings, overrideVoiceURI: uri });
  };

  const activeLocalVoice = voiceList.find((v) => v.voiceURI === selectedLocalUri) || voiceList[0];

  return (
    <section className="rounded-3xl border border-cyan-500/25 bg-slate-900/90 p-4 space-y-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 flex items-center justify-center shrink-0">
            <Volume2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white">
              Voix naturelles Kigo
            </h3>
            <p className="text-[11px] text-slate-400">
              {hasStudioVoices
                ? 'Voix studio actives · Intonation expressive'
                : 'Voix de votre appareil · Pauses naturelles'}
            </p>
          </div>
        </div>
      </div>

      {/* Choix Homme / Femme */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
          Type de voix
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            id="voice-gender-female-btn"
            onClick={() => handleSelectGender('female')}
            className={`py-2.5 px-3 rounded-2xl border text-xs font-black flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer ${
              settings.gender === 'female'
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/20'
                : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Voix Femme</span>
          </button>

          <button
            type="button"
            id="voice-gender-male-btn"
            onClick={() => handleSelectGender('male')}
            className={`py-2.5 px-3 rounded-2xl border text-xs font-black flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer ${
              settings.gender === 'male'
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/20'
                : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Voix Homme</span>
          </button>
        </div>
      </div>

      {/* Personnalités vocales studio (affichées uniquement lorsque actives) */}
      {hasStudioVoices && (
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
            Timbre préféré
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {genderVoices.map((voice) => {
              const active = settings.voiceId === voice.id;
              return (
                <button
                  key={voice.id}
                  type="button"
                  onClick={() => handleSelectPersona(voice.id)}
                  className={`px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'border-cyan-400/70 bg-cyan-500/15 text-white'
                      : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold truncate">{voice.label.replace(/\s*\([^)]*\)/, '')}</div>
                  <div className="text-[10px] text-slate-400 truncate">{voice.tone}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Choix des vraies voix installées sur cet appareil */}
      {!hasStudioVoices && voiceList.length > 0 && (
        <div className="space-y-1.5">
          <label htmlFor="local-voice-select" className="block text-[11px] font-bold text-slate-300">
            Voix disponibles sur votre appareil ({voiceList.length})
          </label>
          <select
            id="local-voice-select"
            value={selectedLocalUri}
            onChange={(e) => handleSelectLocalVoice(e.target.value)}
            className="w-full min-h-[38px] rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-white focus:border-cyan-400"
          >
            {voiceList.slice(0, 15).map((v) => {
              const g = detectVoiceGender(v);
              const gTag = g === 'male' ? ' · Homme' : g === 'female' ? ' · Femme' : '';
              const qTag = isVoiceQualityNatural(v) ? ' · Naturelle' : '';
              return (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}{gTag}{qTag} ({v.lang})
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Test rapide sur la langue souhaitée */}
      <div className="pt-1 space-y-2" ref={pickerRef}>
        <label className="block text-[11px] font-bold text-slate-300">
          Tester la voix dans une langue
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="voice-language-select-btn"
            onClick={() => {
              sounds.playTap();
              setLangMenuOpen((prev) => !prev);
            }}
            aria-expanded={langMenuOpen}
            className="flex-1 min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 hover:border-slate-600 px-3 py-2 text-xs font-semibold text-white flex items-center justify-between gap-2 transition cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <span className="text-sm leading-none">{selectedLang.flag}</span>
              <span className="truncate">{selectedLang.name}</span>
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                langMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <button
            type="button"
            id="test-builtin-voice-btn"
            onClick={() => handleListen()}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition active:scale-95 shrink-0 cursor-pointer shadow-md shadow-cyan-500/20"
          >
            <Volume2 className={`w-4 h-4 ${isTesting ? 'animate-pulse' : ''}`} />
            <span>Écouter</span>
          </button>
        </div>

        {langMenuOpen && (
          <div className="rounded-xl border border-slate-700 bg-slate-950 p-1 max-h-52 overflow-y-auto shadow-xl space-y-0.5">
            {SUPPORTED_LANGUAGES.map((language) => {
              const isSelected = language.id === activeLanguage;
              return (
                <button
                  key={language.id}
                  type="button"
                  onClick={() => {
                    sounds.playTap();
                    setActiveLanguage(language.id);
                    setLangMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs transition cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/20 text-cyan-300 font-bold'
                      : 'text-slate-200 hover:bg-slate-800/80 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-sm leading-none shrink-0">{language.flag}</span>
                    <span className="truncate">{language.name}</span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-[10px] text-slate-400 flex items-start gap-1.5 leading-relaxed">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
        <span>
          {hasStudioVoices
            ? 'Chaque timbre (Clara, Camille, Marc, Lucas, Léo) utilise une vraie voix distincte avec respiration et intonation naturelles.'
            : voiceList.length === 1
            ? `Votre navigateur n’a qu’une seule voix installée pour cette langue (${activeLocalVoice?.name}). Ouvrez Kigo dans Microsoft Edge pour obtenir gratuitement plusieurs vraies voix homme/femme « Online Natural ».`
            : activeLocalVoice && !isVoiceQualityNatural(activeLocalVoice)
            ? 'Astuce gratuite : ouvrez Kigo dans Microsoft Edge (voix « Online Natural » incluses), Safari (voix Améliorée/Siri) ou installez les voix HD Google sur Android pour un rendu nettement plus humain.'
            : 'Respiration et micro-pauses naturelles activées automatiquement aux ponctuations.'}
        </span>
      </p>
    </section>
  );
};
