import React, { useState } from 'react';
import { Volume2, Gauge } from 'lucide-react';
import { speakText } from '../utils/audio';
import { AudioWaveformVisualizer } from './AudioWaveformVisualizer';

interface DualSpeedSpeakerProps {
  text: string;
  languageCode: string;
  size?: 'sm' | 'md' | 'lg';
  autoPlay?: boolean;
  showWaveform?: boolean;
}

export const DualSpeedSpeaker: React.FC<DualSpeedSpeakerProps> = ({
  text,
  languageCode,
  size = 'md',
  autoPlay = false,
  showWaveform = true,
}) => {
  const [activeSpeed, setActiveSpeed] = useState<'normal' | 'turtle' | null>(null);

  const handlePlay = (speed: 'normal' | 'turtle') => {
    setActiveSpeed(speed);
    speakText(text, languageCode, speed);

    // Approximate playback duration based on text length
    const words = text.split(/\s+/).length;
    const duration = Math.max(1200, (words * 350) * (speed === 'turtle' ? 1.8 : 1.1));

    setTimeout(() => {
      setActiveSpeed(null);
    }, duration);
  };

  const isLg = size === 'lg';
  const isSm = size === 'sm';

  return (
    <div className="flex items-center gap-2.5" id="dual-speed-speaker-controls">
      {/* 1.0x Studio Voice Button */}
      <button
        type="button"
        id="speaker-normal-btn"
        onClick={() => handlePlay('normal')}
        title="Écoute studio • Vitesse naturelle (1.0x)"
        className={`group relative rounded-xl flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer ${
          isLg
            ? 'h-14 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold gap-2 shadow-sm'
            : isSm
            ? 'h-8 px-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 gap-1.5'
            : 'h-11 px-3.5 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700/80 hover:border-emerald-500/50 gap-2 shadow-sm'
        } ${activeSpeed === 'normal' ? 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-950/40 text-emerald-300' : ''}`}
      >
        <Volume2 className={isLg ? 'w-6 h-6' : isSm ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span className={`${isSm ? 'text-[10px]' : 'text-xs'} font-semibold tracking-tight`}>
          1.0x
        </span>
      </button>

      {/* 0.7x Articulated Phonetic Voice Button */}
      <button
        type="button"
        id="speaker-turtle-btn"
        onClick={() => handlePlay('turtle')}
        title="Décomposition phonétique ralentie • Articulation précise (0.7x)"
        className={`group relative rounded-xl flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer ${
          isLg
            ? 'h-14 px-4 bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 hover:border-amber-500/50 font-bold gap-2 shadow-sm'
            : isSm
            ? 'h-8 px-2 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 gap-1.5'
            : 'h-11 px-3.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 hover:border-amber-500/50 gap-2 shadow-sm'
        } ${activeSpeed === 'turtle' ? 'ring-2 ring-amber-500 border-amber-500 bg-amber-950/40 text-amber-300' : ''}`}
      >
        <Gauge className={isLg ? 'w-5 h-5' : isSm ? 'w-3.5 h-3.5' : 'w-4 h-4 text-amber-400'} />
        <span className={`${isSm ? 'text-[10px]' : 'text-xs'} font-semibold tracking-tight`}>
          0.7x
        </span>
      </button>

      {/* Dynamic Waveform Visualizer */}
      {showWaveform && !isSm && (
        <div className="hidden sm:flex items-center pl-1 border-l border-slate-800">
          <AudioWaveformVisualizer
            isActive={activeSpeed !== null}
            accentColor={activeSpeed === 'turtle' ? 'bg-amber-400' : 'bg-emerald-400'}
            barCount={14}
          />
        </div>
      )}
    </div>
  );
};
