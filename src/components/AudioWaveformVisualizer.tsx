import React, { useEffect, useState } from 'react';

interface AudioWaveformVisualizerProps {
  isActive: boolean;
  mode?: 'playback' | 'recording';
  barCount?: number;
  className?: string;
  accentColor?: string;
}

export const AudioWaveformVisualizer: React.FC<AudioWaveformVisualizerProps> = ({
  isActive,
  mode = 'playback',
  barCount = 18,
  className = '',
  accentColor,
}) => {
  const [heights, setHeights] = useState<number[]>(() =>
    Array.from({ length: barCount }, () => 15)
  );

  useEffect(() => {
    if (!isActive) {
      setHeights(Array.from({ length: barCount }, () => 15));
      return;
    }

    const interval = setInterval(() => {
      setHeights(
        Array.from({ length: barCount }, (_, i) => {
          // Dynamic rhythm curve with pseudo-frequency distribution
          const base = Math.sin((i / barCount) * Math.PI) * 55;
          const jitter = Math.random() * 45;
          return Math.max(12, Math.min(95, base + jitter));
        })
      );
    }, 90);

    return () => clearInterval(interval);
  }, [isActive, barCount]);

  const defaultColor =
    mode === 'recording'
      ? 'bg-rose-500'
      : 'bg-emerald-400';

  return (
    <div
      className={`flex items-center justify-center gap-1 h-8 px-2 py-1 ${className}`}
      aria-hidden="true"
    >
      {heights.map((h, idx) => (
        <span
          key={idx}
          className={`w-1 rounded-full transition-all duration-100 ease-out ${
            accentColor || defaultColor
          } ${isActive ? 'opacity-90' : 'opacity-30'}`}
          style={{ height: `${h}%` }}
        />
      ))}
    </div>
  );
};
