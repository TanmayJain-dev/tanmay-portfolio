import React from 'react';
import { type ProjectSuite } from '../data/portfolioData';

interface SuiteCaseStudyBarProps {
  suite: ProjectSuite | null;
  onExitSuite: () => void;
  onSelectScreen: (suiteId: string, screenIndex: number) => void;
}

export const SuiteCaseStudyBar: React.FC<SuiteCaseStudyBarProps> = ({
  suite,
  onExitSuite,
  onSelectScreen,
}) => {
  if (!suite) return null;

  return (
    <aside
      aria-label={`${suite.title} Case Study`}
      className="fixed inset-x-3 bottom-16 z-30 mx-auto max-w-6xl sm:inset-x-6"
    >
      <div className="glass-panel p-4 sm:p-5 shadow-2xl">
        {/* Top Row: Suite Title + Actions */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase">
              <span className="text-signal">{suite.wingLabel}</span>
              <span className="text-ink-secondary">·</span>
              <span className="text-telemetry">
                {suite.tier === 'flagship' ? 'Flagship Suite' : 'Engineering Lab'}
              </span>
            </div>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-semibold text-ink-primary">
              {suite.title}
            </h2>
            <p className="font-mono text-xs text-ink-secondary">{suite.category}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {suite.liveUrl && (
              <a
                href={suite.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="bg-signal px-3 py-1.5 font-mono text-xs font-medium text-signalInk transition-opacity hover:opacity-90"
              >
                Live App ↗
              </a>
            )}
            <a
              href={suite.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="border border-hairline px-3 py-1.5 font-mono text-xs text-ink-primary transition-colors hover:border-signal hover:text-signal"
            >
              Source ↗
            </a>
            <button
              type="button"
              onClick={onExitSuite}
              className="border border-hairline px-3 py-1.5 font-mono text-xs text-ink-secondary transition-colors hover:border-signal hover:text-ink-primary"
            >
              Back to Flight [ESC]
            </button>
          </div>
        </div>

        {/* Middle Grid: Problem -> Architecture Pipeline -> Verified Metrics */}
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <p className="font-mono text-[11px] uppercase text-telemetry">Problem</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{suite.problem}</p>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase text-telemetry">Architecture</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1 font-mono text-[11px]">
              {suite.pipeline.map((step, idx) => (
                <React.Fragment key={step}>
                  <span className="border border-hairline bg-void/50 px-1.5 py-0.5 text-ink-primary">
                    {step}
                  </span>
                  {idx < suite.pipeline.length - 1 && (
                    <span className="text-signal" aria-hidden="true">
                      →
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase text-telemetry">Verified Metrics</p>
            <ul className="mt-1 space-y-1 font-mono text-[11px] text-ink-primary tabular-nums">
              {suite.metrics.map((m) => (
                <li key={m}>— {m}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Screen Selector Strip */}
        {suite.screens.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-hairline pt-2.5">
            <span className="mr-1 font-mono text-[10px] uppercase text-ink-secondary">
              Inspect Screens:
            </span>
            {suite.screens.map((scr, idx) => (
              <button
                key={scr.src}
                type="button"
                onClick={() => onSelectScreen(suite.id, idx)}
                className="border border-hairline px-2 py-0.5 font-mono text-[11px] text-ink-secondary transition-colors hover:border-signal hover:text-ink-primary"
              >
                {String(idx + 1).padStart(2, '0')} · {scr.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
