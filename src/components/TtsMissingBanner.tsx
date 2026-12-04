import React, { useEffect, useState } from 'react';
import { Volume2, X } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import { TTS_MISSING_EVENT, openGoogleTtsStore, openVoiceInstall } from '../utils/audio';

/** Bannière affichée quand la voix d'une langue n'est pas disponible sur le téléphone. */
export const TtsMissingBanner: React.FC = () => {
  const [languageCode, setLanguageCode] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const code = (e as CustomEvent<{ languageCode: string }>).detail?.languageCode || '';
      setLanguageCode(code || 'xx');
    };
    window.addEventListener(TTS_MISSING_EVENT, handler);
    return () => window.removeEventListener(TTS_MISSING_EVENT, handler);
  }, []);

  if (!languageCode) return null;
  const lang = SUPPORTED_LANGUAGES.find((l) => l.id === languageCode);
  const name = lang ? lang.name : 'cette langue';

  return (
    <div className="fixed left-3 right-3 bottom-24 z-[100] rounded-2xl border border-amber-500/40 bg-slate-900 p-3 shadow-xl space-y-2.5">
      <div className="flex items-start gap-3">
        <Volume2 className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <p className="flex-1 text-xs text-slate-200">
          La voix « {name} » n'est pas disponible sur votre téléphone. Installez « Synthèse vocale Google »,
          puis téléchargez la langue dans Réglages → Synthèse vocale.
        </p>
        <button type="button" onClick={() => setLanguageCode(null)} aria-label="Fermer" className="text-slate-400 shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => openGoogleTtsStore()}
          className="flex-1 px-3 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black"
        >
          Ouvrir le Play Store
        </button>
        <button
          type="button"
          onClick={() => void openVoiceInstall()}
          className="flex-1 px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold"
        >
          Installer la langue
        </button>
      </div>
    </div>
  );
};
