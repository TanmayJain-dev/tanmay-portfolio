import React from 'react';
import {
  getSuiteById,
  WING_STOPS,
  type ProjectSuite,
  type WingId,
} from '../data/portfolioData';
import { type ArchiveTab } from './ArchiveDrawer';

interface FlightSuitePillProps {
  activeWing: WingId;
  hoveredSuite: ProjectSuite | null;
  activeSuiteId: string | null;
  onEnterSuite: (suiteId: string) => void;
  onOpenArchive: (tab: ArchiveTab) => void;
  onReturnArrival?: () => void;
}

export const FlightSuitePill: React.FC<FlightSuitePillProps> = ({
  activeWing,
  hoveredSuite,
  activeSuiteId,
  onEnterSuite,
  onOpenArchive,
  onReturnArrival,
}) => {
  if (activeSuiteId || activeWing === 'arrival') return null;

  if (activeWing === 'rooftop') {
    return (
      <section
        aria-label="Rooftop Crown Pavilion Controls"
        className="pointer-events-none fixed bottom-20 left-5 right-5 z-20 sm:left-8 sm:right-auto sm:max-w-lg"
      >
        <div className="pointer-events-auto glass-panel p-4 sm:p-5">
          <p className="font-mono text-xs tracking-[0.1em] text-signal uppercase">
            Rooftop Crown · Credentials &amp; Engineering Archive
          </p>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Browse internships, all 6 verified certificates, all 9 lab systems, and contact links
            below.
          </p>
          <div className="mt-3.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenArchive('experience')}
              className="bg-signal px-3 py-1.5 font-mono text-xs font-medium text-signalInk"
            >
              Internships (2)
            </button>
            <button
              type="button"
              onClick={() => onOpenArchive('certs')}
              className="border border-hairline px-3 py-1.5 font-mono text-xs text-ink-primary hover:border-signal"
            >
              Credentials (6)
            </button>
            <button
              type="button"
              onClick={() => onOpenArchive('lab')}
              className="border border-hairline px-3 py-1.5 font-mono text-xs text-ink-primary hover:border-signal"
            >
              Engineering Lab (9)
            </button>
            <button
              type="button"
              onClick={() => onOpenArchive('contact')}
              className="border border-hairline px-3 py-1.5 font-mono text-xs text-ink-secondary hover:border-signal hover:text-ink-primary"
            >
              Contact
            </button>
            {onReturnArrival && (
              <button
                type="button"
                onClick={onReturnArrival}
                className="border border-hairline px-3 py-1.5 font-mono text-xs text-ink-secondary hover:border-signal hover:text-ink-primary"
              >
                Return to Arrival
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  const wingStop = WING_STOPS.find((w) => w.id === activeWing);
  const suite = hoveredSuite ?? getSuiteById(wingStop?.featuredSuiteId ?? null);
  if (!suite) return null;

  return (
    <div className="pointer-events-none fixed bottom-20 left-5 z-20 sm:left-8">
      <div className="pointer-events-auto glass-panel flex flex-wrap items-center gap-3 px-4 py-2.5">
        <span className="h-2 w-2 bg-signal" />
        <div className="font-mono text-xs">
          <span className="text-telemetry uppercase">{suite.wingLabel}</span>
          <span className="mx-2 text-ink-secondary">·</span>
          <span className="font-medium text-ink-primary">{suite.title}</span>
        </div>
        <span className="hidden sm:inline font-mono text-[11px] text-ink-secondary">
          Click window to enter
        </span>
        <button
          type="button"
          onClick={() => onEnterSuite(suite.id)}
          className="border border-signal px-2.5 py-1 font-mono text-[11px] text-ink-primary hover:bg-signal hover:text-signalInk"
        >
          Enter Suite ↵
        </button>
        {onReturnArrival && (
          <button
            type="button"
            onClick={onReturnArrival}
            className="border border-hairline px-2 py-1 font-mono text-[11px] text-ink-secondary hover:border-signal hover:text-ink-primary"
          >
            Arrival
          </button>
        )}
      </div>
    </div>
  );
};
