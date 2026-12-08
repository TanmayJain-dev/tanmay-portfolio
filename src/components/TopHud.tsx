import React from 'react';
import { STATIONS } from '../data/portfolioData';

interface TopHudProps {
  activeStation: number;
  cameraPos: [number, number, number];
  synthActive: boolean;
  onToggleSynth: () => void;
  onOpenCommandPalette: () => void;
  onJumpOrigin: () => void;
  isMobileMode?: boolean;
}

export const TopHud: React.FC<TopHudProps> = ({
  activeStation,
  cameraPos,
  synthActive,
  onToggleSynth,
  onOpenCommandPalette,
  onJumpOrigin,
  isMobileMode = false,
}) => {
  const station = STATIONS[activeStation] ?? STATIONS[0];

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-3.5 sm:px-7 sm:py-5">
      {/* Left: Identity + Live Telemetry */}
      <div className="pointer-events-auto flex items-center gap-4">
        <button
          type="button"
          onClick={onJumpOrigin}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
          aria-label="Return to Origin Hub"
        >
          <span className="inline-block h-2 w-2 bg-signal" />
          <span className="font-display text-sm sm:text-base font-medium tracking-[-0.02em] text-ink-primary group-hover:text-signal transition-colors">
            TANMAY JAIN
          </span>
        </button>

        <span className="hidden h-3.5 w-px bg-white/15 sm:inline-block" />

        <div className="hidden sm:flex items-center gap-3 font-mono text-xs tabular-nums">
          <span className="text-signal">{station.code}</span>
          <span className="text-ink-secondary">{station.title}</span>
          {!isMobileMode && (
            <span className="hidden lg:inline-block text-ink-secondary/60">
              XYZ [{cameraPos[0].toFixed(1)}, {cameraPos[1].toFixed(1)}, {cameraPos[2].toFixed(1)}]
            </span>
          )}
        </div>
      </div>

      {/* Right: CMD+K + Custom 5-Bar Animated Waveform Equalizer SVG ("SYNTH") */}
      <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="obsidian-panel flex items-center gap-2 px-3 py-1.5 font-mono text-xs text-ink-secondary transition-colors hover:border-signal/70 hover:text-ink-primary"
          aria-label="Open Command Palette"
        >
          <span>JUMP</span>
          <kbd className="border border-white/15 px-1.5 py-0.5 text-[10px] text-ink-primary">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onToggleSynth}
          className={`obsidian-panel flex items-center gap-2.5 px-3 py-1.5 font-mono text-xs transition-colors ${
            synthActive
              ? 'border-signal/60 text-ink-primary'
              : 'text-ink-secondary hover:text-ink-primary'
          }`}
          aria-label={synthActive ? 'Mute Web Audio Synth' : 'Enable Web Audio Synth'}
          aria-pressed={synthActive}
        >
          {/* Custom 5-bar waveform equalizer SVG (NO generic speaker icon) */}
          <svg
            width="20"
            height="14"
            viewBox="0 0 20 14"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="overflow-visible"
          >
            <rect
              x="1"
              y={synthActive ? '2' : '11'}
              width="2"
              height={synthActive ? '11' : '2'}
              fill={synthActive ? '#FF4D00' : '#A6A29A'}
              className={synthActive ? 'eq-active-1' : ''}
            />
            <rect
              x="5"
              y={synthActive ? '2' : '11'}
              width="2"
              height={synthActive ? '11' : '2'}
              fill={synthActive ? '#FF4D00' : '#A6A29A'}
              className={synthActive ? 'eq-active-2' : ''}
            />
            <rect
              x="9"
              y={synthActive ? '2' : '11'}
              width="2"
              height={synthActive ? '11' : '2'}
              fill={synthActive ? '#FF4D00' : '#A6A29A'}
              className={synthActive ? 'eq-active-3' : ''}
            />
            <rect
              x="13"
              y={synthActive ? '2' : '11'}
              width="2"
              height={synthActive ? '11' : '2'}
              fill={synthActive ? '#FF4D00' : '#A6A29A'}
              className={synthActive ? 'eq-active-4' : ''}
            />
            <rect
              x="17"
              y={synthActive ? '2' : '11'}
              width="2"
              height={synthActive ? '11' : '2'}
              fill={synthActive ? '#FF4D00' : '#A6A29A'}
              className={synthActive ? 'eq-active-5' : ''}
            />
          </svg>
          <span className="tracking-[0.12em]">SYNTH</span>
        </button>
      </div>
    </header>
  );
};
