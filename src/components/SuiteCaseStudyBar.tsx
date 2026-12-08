import React from 'react';
import { type ProjectSuite } from '../data/portfolioData';

interface SuiteCaseStudyBarProps {
  suite: ProjectSuite | null;
  activeScreenIndex: number;
  prefersReducedMotion: boolean;
  onExitSuite: () => void;
  onSelectScreenIndex: (index: number) => void;
  onOpenScreenLightbox: (index: number) => void;
}

export const SuiteCaseStudyBar: React.FC<SuiteCaseStudyBarProps> = ({
  suite,
  activeScreenIndex,
  prefersReducedMotion,
  onExitSuite,
  onSelectScreenIndex,
  onOpenScreenLightbox,
}) => {
  if (!suite) return null;

  const hasScreens = suite.screens.length > 0;
  const safeIdx = hasScreens ? Math.min(activeScreenIndex, suite.screens.length - 1) : 0;

  const handlePrev = () => {
    if (!hasScreens) return;
    onSelectScreenIndex((safeIdx - 1 + suite.screens.length) % suite.screens.length);
  };

  const handleNext = () => {
    if (!hasScreens) return;
    onSelectScreenIndex((safeIdx + 1) % suite.screens.length);
  };

  return (
    <>
      {/* Desktop Left Slightly-Angled Editorial Information Panel */}
      <aside
        aria-label={`${suite.title} Overview`}
        className="pointer-events-none fixed left-5 top-20 z-30 hidden lg:block w-[272px] xl:w-[300px]"
      >
        <div
          className={`pointer-events-auto glass-panel p-5 shadow-2xl ${
            prefersReducedMotion
              ? ''
              : '[transform:perspective(1100px)_rotateY(7deg)] origin-left'
          }`}
        >
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase">
            <span className="text-signal">{suite.wingLabel}</span>
            <span className="text-ink-secondary">·</span>
            <span className="text-telemetry">
              {suite.tier === 'flagship' ? 'Presentation Suite' : 'Engineering Lab'}
            </span>
          </div>

          <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-[-0.025em] text-ink-primary">
            {suite.title}
          </h2>
          <p className="mt-0.5 font-mono text-xs text-ink-secondary">{suite.category}</p>

          <div className="mt-4 border-t border-hairline pt-3.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-telemetry">
              Problem
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-primary">{suite.problem}</p>
          </div>

          <div className="mt-4 border-t border-hairline pt-3.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-telemetry">
              Technologies
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px]">
              {suite.stack.map((tech) => (
                <span
                  key={tech}
                  className="border border-hairline bg-void/50 px-2 py-0.5 text-ink-secondary"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Desktop Right Slightly-Angled Architecture & Verified Outcomes Panel */}
      <aside
        aria-label={`${suite.title} Architecture and Metrics`}
        className="pointer-events-none fixed right-5 top-20 z-30 hidden lg:block w-[272px] xl:w-[300px]"
      >
        <div
          className={`pointer-events-auto glass-panel p-5 shadow-2xl ${
            prefersReducedMotion
              ? ''
              : '[transform:perspective(1100px)_rotateY(-7deg)] origin-right'
          }`}
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-telemetry">
            System Architecture
          </p>
          <ol className="mt-2.5 space-y-1.5 font-mono text-xs">
            {suite.pipeline.map((step, idx) => (
              <li
                key={step}
                className="flex items-start gap-2 border border-hairline bg-void/45 px-2.5 py-1.5 text-ink-primary"
              >
                <span className="shrink-0 text-signal tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div className="mt-4 border-t border-hairline pt-3.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-telemetry">
              Verified Outcomes
            </p>
            <ul className="mt-2 space-y-1.5 font-mono text-xs leading-snug text-ink-primary tabular-nums">
              {suite.metrics.map((m) => (
                <li key={m} className="flex items-start gap-2">
                  <span className="text-signal">—</span>
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      {/* Bottom Studio Control Console (Compact single-bar carousel + actions) */}
      <aside
        aria-label={`${suite.title} Studio Controls`}
        className="fixed inset-x-3 bottom-14 z-30 mx-auto max-w-4xl sm:inset-x-6"
      >
        <div className="glass-panel px-3.5 py-2.5 shadow-2xl">
          {/* Compact summary row shown on tablets/smaller laptops where side panels hide */}
          <div className="mb-2.5 flex flex-wrap items-start justify-between gap-2 border-b border-hairline pb-2 lg:hidden">
            <div>
              <p className="font-mono text-[11px] uppercase text-signal">
                {suite.wingLabel} · {suite.tier === 'flagship' ? 'Presentation Suite' : 'Lab'}
              </p>
              <h2 className="font-display text-lg font-semibold text-ink-primary">{suite.title}</h2>
              <p className="mt-0.5 text-xs text-ink-secondary">{suite.problem}</p>
            </div>
            <div className="font-mono text-[11px] text-ink-primary tabular-nums">
              {suite.metrics.slice(0, 2).map((m) => (
                <div key={m}>— {m}</div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Screen carousel controls synced directly to the 3D 16:9 projector screen */}
            <div className="flex flex-wrap items-center gap-1.5">
              {hasScreens ? (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="border border-hairline px-2 py-1 font-mono text-[11px] text-ink-secondary hover:border-signal hover:text-ink-primary"
                    aria-label="Previous screenshot"
                  >
                    ←
                  </button>
                  {suite.screens.map((scr, idx) => {
                    const active = idx === safeIdx;
                    return (
                      <button
                        key={scr.src}
                        type="button"
                        onClick={() => onSelectScreenIndex(idx)}
                        aria-current={active ? 'true' : undefined}
                        title={scr.label}
                        className={`border px-2 py-1 font-mono text-[11px] ${
                          active
                            ? 'border-signal bg-signal text-signalInk font-medium'
                            : 'border-hairline text-ink-secondary hover:border-signal hover:text-ink-primary'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={handleNext}
                    className="border border-hairline px-2 py-1 font-mono text-[11px] text-ink-secondary hover:border-signal hover:text-ink-primary"
                    aria-label="Next screenshot"
                  >
                    →
                  </button>
                  <span className="hidden sm:inline max-w-[190px] truncate px-1 font-mono text-[11px] text-ink-secondary">
                    {suite.screens[safeIdx]?.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenScreenLightbox(safeIdx)}
                    className="border border-hairline px-2 py-1 font-mono text-[11px] text-telemetry hover:border-signal"
                    aria-label="Inspect current screen fullscreen"
                  >
                    ⤢
                  </button>
                </>
              ) : (
                <span className="font-mono text-[11px] text-ink-secondary">
                  Architecture Overview Projected on Studio Screen
                </span>
              )}
            </div>

            {/* Direct Verified Links & Exit Studio */}
            <div className="flex flex-wrap items-center gap-1.5">
              {suite.liveUrl && (
                <a
                  href={suite.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-signal px-2.5 py-1 font-mono text-[11px] font-medium text-signalInk hover:opacity-90"
                >
                  Live App ↗
                </a>
              )}
              <a
                href={suite.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-primary hover:border-signal hover:text-signal"
              >
                Source ↗
              </a>
              <button
                type="button"
                onClick={onExitSuite}
                className="border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-secondary hover:border-signal hover:text-ink-primary"
              >
                Back to Building [ESC]
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
