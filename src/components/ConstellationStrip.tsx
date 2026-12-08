import React from 'react';
import { STATIONS } from '../data/portfolioData';

interface ConstellationStripProps {
  activeStation: number;
  progress: number;
  onJumpToStation: (index: number) => void;
}

export const ConstellationStrip: React.FC<ConstellationStripProps> = ({
  activeStation,
  progress,
  onJumpToStation,
}) => {
  return (
    <nav
      aria-label="Orbital Constellation Jump Strip"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-void/90 backdrop-blur-md"
    >
      {/* Continuous orbital progress hairline */}
      <div className="relative h-[2px] w-full bg-white/10">
        <div
          className="h-full bg-signal transition-[width] duration-150 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
        />
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-1 overflow-x-auto px-3 py-2.5 sm:px-6">
        {STATIONS.map((station) => {
          const isActive = station.index === activeStation;
          return (
            <button
              key={station.code}
              type="button"
              onClick={() => onJumpToStation(station.index)}
              className={`group flex shrink-0 items-center gap-2 px-2.5 py-1.5 font-mono text-[11px] sm:text-xs tracking-[0.06em] transition-colors tabular-nums ${
                isActive
                  ? 'text-ink-primary bg-surface border border-signal/70'
                  : 'text-ink-secondary border border-transparent hover:text-ink-primary hover:border-white/15'
              }`}
              aria-current={isActive ? 'step' : undefined}
            >
              <span
                className={`h-1.5 w-1.5 transition-colors ${
                  isActive ? 'bg-signal' : 'bg-white/25 group-hover:bg-ink-primary'
                }`}
              />
              <span>{station.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
