import React from 'react';
import { HUB_IDENTITY } from '../data/portfolioData';

interface EntryGateProps {
  onEnter: () => void;
}

export const EntryGate: React.FC<EntryGateProps> = ({ onEnter }) => {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onEnter}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEnter();
        }
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-void px-6 text-center cursor-pointer select-none"
      aria-label="Initialize 3D Orbital Exhibition"
    >
      {/* Architectural corner reticles */}
      <div className="pointer-events-none fixed inset-6 sm:inset-10">
        <span className="absolute left-0 top-0 h-5 w-5 border-l border-t border-signal/75" />
        <span className="absolute right-0 top-0 h-5 w-5 border-r border-t border-signal/75" />
        <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-signal/75" />
        <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-signal/75" />
      </div>

      <div className="max-w-xl space-y-6">
        <p className="font-mono text-xs tracking-[0.22em] text-ink-secondary uppercase tabular-nums">
          ORBITAL CONSTELLATION // 00—06 // WEBGL2
        </p>

        <h1 className="font-display text-4xl sm:text-6xl font-medium tracking-[-0.03em] text-ink-primary">
          {HUB_IDENTITY.name}
        </h1>

        <p className="mx-auto max-w-[48ch] text-sm sm:text-base leading-relaxed text-ink-secondary">
          {HUB_IDENTITY.subtitle}
        </p>

        <div className="pt-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEnter();
            }}
            className="group inline-flex items-center gap-3 border border-signal bg-surface/90 px-6 py-3 font-mono text-xs tracking-[0.18em] text-ink-primary transition-colors hover:bg-signal hover:text-void focus:outline-none focus-visible:ring-1 focus-visible:ring-signal"
          >
            <span>[ INITIALIZE EXHIBITION ]</span>
          </button>
        </div>

        <p className="font-mono text-[11px] tracking-[0.14em] text-ink-secondary/75 uppercase">
          CLICK ANYWHERE TO UNLOCK SPATIAL SYNTH &amp; ENTER ORIGIN HUB
        </p>
      </div>
    </div>
  );
};
