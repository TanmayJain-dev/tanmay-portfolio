import React from 'react';
import { PROFILE } from '../data/portfolioData';

interface ArrivalOverlayProps {
  visible: boolean;
  onLaunchFlight: () => void;
  onSwitchTo2D: () => void;
}

export const ArrivalOverlay: React.FC<ArrivalOverlayProps> = ({
  visible,
  onLaunchFlight,
  onSwitchTo2D,
}) => {
  if (!visible) return null;

  return (
    <section
      aria-label="Arrival Plaza Introduction"
      className="pointer-events-none fixed left-6 bottom-20 z-20 w-[calc(100%-3rem)] max-w-[390px] sm:left-8 lg:top-24 lg:bottom-auto lg:max-w-[420px]"
    >
      <div className="pointer-events-auto glass-panel p-6 shadow-xl">
        <p className="font-mono text-xs tracking-[0.12em] text-telemetry uppercase">
          Arrival Plaza · Architectural Exhibition
        </p>

        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-ink-primary">
          {PROFILE.name}
        </h1>
        <p className="mt-1 font-mono text-xs text-signal uppercase tracking-[0.08em]">
          {PROFILE.role}
        </p>

        <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
          {PROFILE.headline}
        </p>

        <div className="mt-4 space-y-1 border-t border-hairline pt-3 font-mono text-xs text-ink-primary tabular-nums">
          <p>{PROFILE.education}</p>
          <p className="text-ink-secondary">{PROFILE.internshipsSummary}</p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLaunchFlight}
            className="bg-signal px-3.5 py-2 font-mono text-xs font-medium text-signalInk transition-opacity hover:opacity-90"
          >
            Launch Building Flight ↓
          </button>

          <button
            type="button"
            onClick={onSwitchTo2D}
            className="border border-hairline px-3 py-2 font-mono text-xs text-ink-primary hover:border-signal hover:text-signal"
          >
            Fast Read 2D
          </button>

          <a
            href={PROFILE.resumePdf}
            target="_blank"
            rel="noreferrer"
            className="border border-hairline px-3 py-2 font-mono text-xs text-ink-secondary hover:border-signal hover:text-ink-primary"
          >
            Resume PDF
          </a>
        </div>
      </div>
    </section>
  );
};
