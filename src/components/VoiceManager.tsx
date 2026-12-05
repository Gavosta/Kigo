import React, { useState, useRef, useEffect } from 'react';
import { Volume2, User, Sparkles, ChevronDown, Check } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import {
  VoiceGender,
  getInAppVoiceSettings,
  setInAppVoiceSettings,
  sounds,
  speakText,
} from '../utils/audio';

const SAMPLE_TEXT: Record<string, string> = {
  es: 'Hola, bienvenido a Kigo. Vamos a aprender juntos hoy.',
  en: 'Hello, welcome to Kigo. Let us practice speaking together today.',
  fr: 'Bonjour et bienvenue sur Kigo. Apprenons ensemble avec plaisir.',
  ja: 'こんにちは。Kigoへようこそ。一緒に楽しく学びましょう。',
  it: 'Ciao, benvenuto su Kigo. Impariamo insieme oggi.',
  de: 'Hallo und willkommen bei Kigo. Lass uns heute gemeinsam lernen.',
  pt: 'Olá, bem-vindo ao Kigo. Vamos aprender juntos hoje.',
  zh: '你好，欢迎来到 Kigo。让我们今天一起练习口语。',
  ar: 'مرحباً بك في كيجو. لنتعلم التحدث معاً اليوم.',
  ru: 'Здравствуйте! Добро пожаловать в Kigo. Давайте учиться вместе.',
  ko: '안녕하세요. Kigo에 오신 것을 환영합니다. 오늘 함께 배워요.',
  nl: 'Hallo en welkom bij Kigo. Laten we vandaag samen oefenen.',
};

export const VoiceManager: React.FC<{ defaultLanguage?: string }> = ({ defaultLanguage = 'es' }) => {
  const [settings, setSettings] = useState(() => getInAppVoiceSettings());
  const [activeLanguage, setActiveLanguage] = useState<string>(defaultLanguage);
  const [isTesting, setIsTesting] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  const selectedLang =
    SUPPORTED_LANGUAGES.find((l) => l.id === activeLanguage) || SUPPORTED_LANGUAGES[0];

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

  const handleSelectGender = (gender: VoiceGender) => {
    sounds.playTap();
    const next = { gender, voiceId: gender === 'male' ? 'Charon' : 'Kore' };
    setSettings(next);
    setInAppVoiceSettings(next);
  };

  const handleListen = (override = settings) => {
    setIsTesting(true);
    speakText(
      SAMPLE_TEXT[activeLanguage] || SAMPLE_TEXT.es,
      activeLanguage,
      'normal',
      override
    );
    window.setTimeout(() => setIsTesting(false), 1200);
  };

  return (
    <section className="rounded-3xl border border-cyan-500/25 bg-slate-900/90 p-4 space-y-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 flex items-center justify-center shrink-0">
            <Volume2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white">
              Voix intégrées Kigo
            </h3>
            <p className="text-[11px] text-slate-400">
              Voix du téléphone · Fonctionne sans internet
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

      <p className="text-[10px] text-slate-400 flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span>Si une langue n'a pas de voix, Kigo propose de l'installer en un clic.</span>
      </p>
    </section>
  );
};
