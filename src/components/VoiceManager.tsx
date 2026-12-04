import React, { useState } from 'react';
import { Volume2, CheckCircle2, User, Sparkles } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import {
  KIGO_BUILTIN_VOICES,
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

  const handleSelectGender = (gender: VoiceGender) => {
    sounds.playTap();
    const firstVoice = KIGO_BUILTIN_VOICES.find((v) => v.gender === gender) || KIGO_BUILTIN_VOICES[0];
    const next = { gender, voiceId: firstVoice.id };
    setSettings(next);
    setInAppVoiceSettings(next);
  };

  const handleSelectVoice = (voiceId: string, gender: VoiceGender) => {
    sounds.playTap();
    const next = { gender, voiceId };
    setSettings(next);
    setInAppVoiceSettings(next);
    handleListen(next);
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

  const voicesForGender = KIGO_BUILTIN_VOICES.filter((v) => v.gender === settings.gender);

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
              Prêtes sur mobile · Aucun réglage téléphone requis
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

      {/* Voix intégrées disponibles pour le genre sélectionné */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
          Voix {settings.gender === 'female' ? 'féminines' : 'masculines'} intégrées
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {voicesForGender.map((voice) => {
            const isSelected = settings.voiceId === voice.id;
            return (
              <button
                key={voice.id}
                type="button"
                id={`voice-preset-${voice.id}`}
                onClick={() => handleSelectVoice(voice.id, voice.gender)}
                className={`p-2.5 rounded-2xl border text-left transition flex items-center justify-between gap-2 cursor-pointer active:scale-98 ${
                  isSelected
                    ? 'bg-cyan-500/15 border-cyan-400 text-white'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{voice.label}</div>
                  <div className="text-[10px] text-slate-400 truncate">{voice.tone}</div>
                </div>
                {isSelected && <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Test rapide sur la langue souhaitée */}
      <div className="pt-1 space-y-2">
        <label className="block text-[11px] font-bold text-slate-300">
          Tester la voix dans une langue
        </label>
        <div className="flex items-center gap-2">
          <select
            value={activeLanguage}
            onChange={(event) => setActiveLanguage(event.target.value)}
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-cyan-400"
          >
            {SUPPORTED_LANGUAGES.map((language) => (
              <option key={language.id} value={language.id}>
                {language.flag} {language.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            id="test-builtin-voice-btn"
            onClick={() => handleListen()}
            className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition active:scale-95 shrink-0 cursor-pointer shadow-md shadow-cyan-500/20"
          >
            <Volume2 className={`w-4 h-4 ${isTesting ? 'animate-pulse' : ''}`} />
            <span>Écouter</span>
          </button>
        </div>
      </div>

      <p className="text-[10px] text-slate-400 flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span>Les voix sont mémorisées automatiquement pour toutes les leçons, dictées et conversations.</span>
      </p>
    </section>
  );
};
