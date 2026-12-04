import React, { useEffect, useMemo, useState } from 'react';
import { Volume2, Download, CheckCircle2, AlertCircle, Smartphone, RefreshCw } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import { getAvailableSpeechVoices, getVoicePreferences, setVoicePreference, speakText } from '../utils/audio';

const SAMPLE_TEXT: Record<string, string> = {
  es: 'Hola, bienvenido a Kigo. Vamos a aprender juntos.', en: 'Hello, welcome to Kigo. Let us learn together.',
  fr: 'Bonjour et bienvenue sur Kigo. Apprenons ensemble.', ja: 'こんにちは。Kigoへようこそ。一緒に学びましょう。',
  it: 'Ciao, benvenuto su Kigo. Impariamo insieme.', de: 'Hallo und willkommen bei Kigo. Lass uns gemeinsam lernen.',
  pt: 'Olá, bem-vindo ao Kigo. Vamos aprender juntos.', zh: '你好，欢迎来到 Kigo。让我们一起学习。',
  ar: 'مرحباً بك في كيجو. لنتعلم معاً.', ru: 'Здравствуйте! Добро пожаловать в Kigo. Давайте учиться вместе.',
  ko: '안녕하세요. Kigo에 오신 것을 환영합니다. 함께 배워요.', nl: 'Hallo en welkom bij Kigo. Laten we samen leren.',
};

export const VoiceManager: React.FC = () => {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [preferences, setPreferences] = useState<Record<string, string>>(() => getVoicePreferences());
  const [activeLanguage, setActiveLanguage] = useState<string>('en');

  const refreshVoices = () => setVoices(getAvailableSpeechVoices());
  useEffect(() => {
    refreshVoices();
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    const retry = window.setTimeout(refreshVoices, 700);
    return () => {
      window.clearTimeout(retry);
      window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
    };
  }, []);

  const languageVoices = useMemo(() => {
    const language = SUPPORTED_LANGUAGES.find(item => item.id === activeLanguage);
    const prefix = (language?.code || activeLanguage).toLowerCase();
    return voices.filter(voice => voice.lang.toLowerCase().replace('_', '-').startsWith(prefix));
  }, [voices, activeLanguage]);

  const selectedVoice = preferences[activeLanguage] || '';
  const handleSelect = (voiceURI: string) => {
    setVoicePreference(activeLanguage, voiceURI);
    setPreferences(getVoicePreferences());
  };

  return (
    <section className="rounded-2xl border border-cyan-500/20 bg-slate-950/70 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center"><Volume2 className="w-5 h-5" /></div>
          <div><h3 className="text-sm font-black text-white">Gestionnaire de voix</h3><p className="text-[10px] text-slate-400">Voix disponibles pour les 12 langues de Kigo</p></div>
        </div>
        <button onClick={refreshVoices} className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white" title="Actualiser les voix"><RefreshCw className="w-4 h-4" /></button>
      </div>

      <label className="block text-xs font-bold text-slate-300">Langue à configurer</label>
      <select value={activeLanguage} onChange={event => setActiveLanguage(event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400">
        {SUPPORTED_LANGUAGES.map(language => <option key={language.id} value={language.id}>{language.flag} {language.name} ({language.nativeName})</option>)}
      </select>

      {languageVoices.length > 0 ? <>
        <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold"><CheckCircle2 className="w-4 h-4" /> {languageVoices.length} voix détectée(s) sur cet appareil</div>
        <label className="block text-xs font-bold text-slate-300">Voix préférée</label>
        <select value={selectedVoice} onChange={event => handleSelect(event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400">
          <option value="">Automatique (meilleure voix disponible)</option>
          {languageVoices.map(voice => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name}{voice.default ? ' • Par défaut' : ''}{voice.localService ? ' • Locale' : ' • Réseau'}</option>)}
        </select>
        <button onClick={() => speakText(SAMPLE_TEXT[activeLanguage] || 'Hello, welcome to Kigo.', activeLanguage)} className="w-full flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-sm py-3 transition"><Volume2 className="w-4 h-4" /> Écouter un exemple</button>
      </> : <>
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 flex gap-2 text-amber-200 text-xs"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>Aucune voix compatible détectée pour cette langue. Kigo ne peut pas installer directement une voix système depuis le navigateur.</span></div>
        <div className="rounded-xl bg-slate-900 p-3 space-y-2">
          <div className="flex items-center gap-2 text-white text-xs font-bold"><Smartphone className="w-4 h-4 text-cyan-300" /> Ajouter une voix sur Android</div>
          <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-300"><li>Ouvrez les paramètres Android.</li><li>Allez dans Système → Langues et saisie → Synthèse vocale.</li><li>Choisissez le moteur vocal, puis ses paramètres.</li><li>Téléchargez les données vocales de cette langue, si proposées.</li><li>Revenez dans Kigo et appuyez sur Actualiser.</li></ol>
          <p className="text-[10px] text-slate-500 flex items-center gap-1"><Download className="w-3 h-3" /> Le nom des menus varie selon le fabricant et le moteur vocal.</p>
        </div>
      </>}
      <p className="text-[10px] leading-relaxed text-slate-500">Les voix sont fournies par Android ou le navigateur. Le choix est mémorisé sur cet appareil pour chaque langue. Les voix réseau peuvent nécessiter Internet; seules les voix locales fonctionnent hors ligne.</p>
    </section>
  );
};
