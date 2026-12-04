import React from 'react';
import { X, BookOpen, Volume2, Sparkles, CheckCircle, Lightbulb } from 'lucide-react';
import { Unit, SupportedLanguageId } from '../types';
import { DualSpeedSpeaker } from './DualSpeedSpeaker';
import { sounds } from '../utils/audio';

interface UnitGuidebookModalProps {
  unit: Unit;
  languageId: SupportedLanguageId;
  onClose: () => void;
}

export const UnitGuidebookModal: React.FC<UnitGuidebookModalProps> = ({
  unit,
  languageId,
  onClose,
}) => {
  const guidebook = unit.guidebook;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 kigo-modal-safe-top animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-emerald-400 uppercase tracking-wider">
                Cahier de l'Unité {unit.unitCode || unit.unitNumber}
              </div>
              <h2 className="text-base font-black text-white leading-tight">
                {guidebook?.title || unit.title}
              </h2>
            </div>
          </div>

          <button
            id="close-guidebook-btn"
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Summary Card */}
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Objectifs & Notions Clés</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {guidebook?.summary || unit.description}
            </p>
          </div>

          {/* Key Phrases Section */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-2">
              <span>Phrases Essentielles</span>
              <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                Audio normal & tortue
              </span>
            </h3>

            <div className="space-y-2.5">
              {guidebook?.keyPhrases?.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-3 hover:border-slate-700 transition"
                >
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <div className="text-sm font-bold text-white tracking-wide">
                      {item.phrase}
                    </div>
                    <div className="text-xs text-slate-400">
                      {item.translation}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <DualSpeedSpeaker
                      text={item.audioText || item.phrase}
                      languageCode={languageId}
                      size="sm"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grammar & Pro-Tips Section */}
          {guidebook?.grammarNotes && guidebook.grammarNotes.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                <span>Astuces & Règles de Grammaire</span>
              </h3>

              <div className="space-y-2">
                {guidebook.grammarNotes.map((note, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 flex items-start gap-2.5 leading-relaxed"
                  >
                    <CheckCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>{note}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Button */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90">
          <button
            id="got-it-guidebook-btn"
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="w-full py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm tracking-wide shadow-lg shadow-emerald-500/20 active:scale-95 transition"
          >
            J'ai compris !
          </button>
        </div>
      </div>
    </div>
  );
};
