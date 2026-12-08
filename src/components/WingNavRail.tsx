import React from 'react';
import { WING_STOPS, type WingId } from '../data/portfolioData';

interface WingNavRailProps {
  activeWing: WingId;
  activeSuiteTitle?: string | null;
  progress: number;
  onJumpWing: (wingId: WingId) => void;
  onExitSuite?: () => void;
}

export const WingNavRail: React.FC<WingNavRailProps> = ({
  activeWing,
  activeSuiteTitle,
  progress,
  onJumpWing,
  onExitSuite,
}) => {
  return (
    <nav
      aria-label="Building Wing Navigation"
      className="glass-panel fixed inset-x-0 bottom-0 z-30 border-t border-hairline"
    >
      <div className="h-[2px] w-full bg-hairline">
        <div
          className="h-full bg-signal transition-[width] duration-150 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
        />
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-1 overflow-x-auto px-3 py-2 sm:px-6">
        {WING_STOPS.map((wing) => {
          const isActive = wing.id === activeWing;
          return (
            <button
              key={wing.id}
              type="button"
              onClick={() => onJumpWing(wing.id)}
              aria-current={isActive ? 'step' : undefined}
              className={`flex shrink-0 items-center gap-2 border px-2.5 py-1 font-mono text-[11px] ${
                isActive
                  ? 'border-signal bg-signal/15 text-ink-primary font-medium'
                  : 'border-transparent text-ink-secondary hover:border-hairline hover:text-ink-primary'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 ${
                  isActive ? 'bg-signal' : 'bg-ink-secondary/40'
                }`}
              />
              <span>{wing.label}</span>
            </button>
          );
        })}

        {activeSuiteTitle && onExitSuite && (
          <button
            type="button"
            onClick={onExitSuite}
            className="ml-2 shrink-0 border border-signal px-2.5 py-1 font-mono text-[11px] text-ink-primary hover:bg-signal hover:text-signalInk"
          >
            Back to Building [ESC]
          </button>
        )}
      </div>
    </nav>
  );
};
