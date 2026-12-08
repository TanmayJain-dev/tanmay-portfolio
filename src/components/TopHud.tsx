import React from 'react';
import { PROFILE, type ThemeMode, type ViewMode } from '../data/portfolioData';

interface TopHudProps {
  viewMode: ViewMode;
  theme: ThemeMode;
  synthActive: boolean;
  isMobile: boolean;
  onChangeViewMode: (mode: ViewMode) => void;
  onToggleTheme: () => void;
  onToggleSynth: () => void;
  onOpenPalette: () => void;
  onBrandClick: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  viewMode,
  theme,
  synthActive,
  isMobile,
  onChangeViewMode,
  onToggleTheme,
  onToggleSynth,
  onOpenPalette,
  onBrandClick,
}) => {
  const signalColor = theme === 'dark' ? '#FFB703' : '#E11D48';
  const mutedColor = theme === 'dark' ? '#93C5FD' : '#475569';

  return (
    <header className="glass-panel fixed inset-x-0 top-0 z-40 border-b border-hairline">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        {/* Brand mark */}
        <button
          type="button"
          onClick={onBrandClick}
          className="flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
          aria-label="Return to Arrival Plaza"
        >
          <span className="h-2.5 w-2.5 bg-signal" />
          <span className="font-display text-sm sm:text-base font-semibold tracking-[-0.02em] text-ink-primary">
            {PROFILE.name}
          </span>
        </button>

        {/* Center: 3D World | Fast Read 2D segmented switch (desktop/tablet) */}
        {!isMobile && (
          <div
            role="group"
            aria-label="Portfolio view mode"
            className="flex items-center border border-hairline bg-void/50 p-0.5 font-mono text-[11px]"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('3d')}
              className={`px-2.5 py-1 ${
                viewMode === '3d'
                  ? 'bg-signal text-signalInk font-medium'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              3D World
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('2d')}
              className={`px-2.5 py-1 ${
                viewMode === '2d'
                  ? 'bg-signal text-signalInk font-medium'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              Fast Read 2D
            </button>
          </div>
        )}

        {/* Right Controls: Theme | Index/⌘K | Resume PDF | SYNTH 5-bar waveform */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-secondary hover:border-signal hover:text-ink-primary"
            aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} theme`}
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>

          <button
            type="button"
            onClick={onOpenPalette}
            className="border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-secondary hover:border-signal hover:text-ink-primary"
            aria-label="Open Index and Command Palette"
          >
            {isMobile ? 'Index' : '⌘K'}
          </button>

          <a
            href={PROFILE.resumePdf}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-primary hover:border-signal hover:text-signal"
          >
            Resume PDF
          </a>

          <button
            type="button"
            onClick={onToggleSynth}
            className={`flex items-center gap-2 border px-2.5 py-1 font-mono text-[11px] ${
              synthActive
                ? 'border-signal text-ink-primary'
                : 'border-hairline text-ink-secondary hover:text-ink-primary'
            }`}
            aria-label={synthActive ? 'Mute Synth Audio' : 'Enable Synth Audio'}
            aria-pressed={synthActive}
          >
            {/* Custom 5-bar animated SVG waveform equalizer (NEVER a speaker icon) */}
            <svg
              width="18"
              height="12"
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
                fill={synthActive ? signalColor : mutedColor}
                className={synthActive ? 'eq-active-1' : ''}
              />
              <rect
                x="5"
                y={synthActive ? '2' : '11'}
                width="2"
                height={synthActive ? '11' : '2'}
                fill={synthActive ? signalColor : mutedColor}
                className={synthActive ? 'eq-active-2' : ''}
              />
              <rect
                x="9"
                y={synthActive ? '2' : '11'}
                width="2"
                height={synthActive ? '11' : '2'}
                fill={synthActive ? signalColor : mutedColor}
                className={synthActive ? 'eq-active-3' : ''}
              />
              <rect
                x="13"
                y={synthActive ? '2' : '11'}
                width="2"
                height={synthActive ? '11' : '2'}
                fill={synthActive ? signalColor : mutedColor}
                className={synthActive ? 'eq-active-4' : ''}
              />
              <rect
                x="17"
                y={synthActive ? '2' : '11'}
                width="2"
                height={synthActive ? '11' : '2'}
                fill={synthActive ? signalColor : mutedColor}
                className={synthActive ? 'eq-active-5' : ''}
              />
            </svg>
            <span className="hidden md:inline">{synthActive ? 'SYNTH' : 'Audio: Off'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
