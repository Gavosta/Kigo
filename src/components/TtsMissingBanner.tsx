import React, { useEffect, useState } from 'react';
import { Volume2, X } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import { TTS_MISSING_EVENT, GOOGLE_TTS_STORE_URL, openVoiceInstall } from '../utils/audio';

/** Bannière affichée quand la voix d'une langue n'est pas disponible sur le téléphone. */
export const TtsMissingBanner: React.FC = () => {
  const [languageCode, setLanguageCode] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState('');
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent<{ languageCode: string; errorDetail?: string }>).detail;
      setLanguageCode(d?.languageCode || 'xx');
      setErrorDetail(d?.errorDetail || '');
      setHint(false);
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
        <div className="flex-1 space-y-1">
          <p className="text-xs text-slate-200">
            Impossible de lire la voix « {name} » sur ce téléphone.
          </p>
          {errorDetail && <p className="text-[10px] text-slate-500 break-words">Détail : {errorDetail}</p>}
          {hint && (
            <p className="text-[11px] text-amber-300">
              Ouvrez à la main : Réglages → Gestion globale → Langue → Synthèse vocale → choisissez la langue et
              téléchargez ses données.
            </p>
          )}
        </div>
        <button type="button" onClick={() => setLanguageCode(null)} aria-label="Fermer" className="text-slate-400 shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex gap-2">
        <a
          href={GOOGLE_TTS_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 px-3 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black text-center"
        >
          Ouvrir le Play Store
        </a>
        <button
          type="button"
          onClick={async () => {
            const ok = await openVoiceInstall();
            if (!ok) setHint(true);
          }}
          className="flex-1 px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold"
        >
          Ouvrir les réglages de voix
        </button>
      </div>
    </div>
  );
};
