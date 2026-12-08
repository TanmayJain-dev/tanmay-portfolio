import React from 'react';
import {
  getProjectByStation,
  HUB_IDENTITY,
  STATIONS,
} from '../data/portfolioData';

interface StationOverlayProps {
  activeStation: number;
  shatteredProjectId: string | null;
  onInspectProject: (projectId: string) => void;
  onOpenArchive: (initialTab: 'experience' | 'certs' | 'archive' | 'channels') => void;
  onJumpNext: () => void;
}

export const StationOverlay: React.FC<StationOverlayProps> = ({
  activeStation,
  shatteredProjectId,
  onInspectProject,
  onOpenArchive,
  onJumpNext,
}) => {
  // Hide station card while shatter dossier is open so the 3D orbital ring stays unobstructed
  if (shatteredProjectId) return null;

  const station = STATIONS[activeStation] ?? STATIONS[0];

  if (station.kind === 'hub') {
    return (
      <section
        aria-label="Origin Hub Identity"
        className="pointer-events-none fixed bottom-20 left-5 right-5 z-20 flex flex-col justify-between gap-4 sm:left-8 sm:right-auto sm:max-w-md"
      >
        <div className="pointer-events-auto obsidian-panel relative p-5 sm:p-6">
          <span className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l border-t border-signal" />
          <span className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-signal" />

          <p className="font-mono text-xs tracking-[0.14em] text-signal uppercase tabular-nums">
            00 // ORIGIN HUB
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-ink-primary">
            {HUB_IDENTITY.name}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary max-w-[46ch]">
            {HUB_IDENTITY.subtitle}
          </p>
          <p className="mt-3 border-t border-hairline pt-3 font-mono text-xs text-ink-primary/90 tabular-nums">
            {HUB_IDENTITY.telemetry}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onJumpNext}
              className="border border-signal bg-signal/15 px-3.5 py-2 font-mono text-xs tracking-[0.1em] text-ink-primary transition-colors hover:bg-signal hover:text-void"
            >
              [ ENTER ORBIT → ]
            </button>
            <button
              type="button"
              onClick={() => onOpenArchive('experience')}
              className="border border-hairline px-3.5 py-2 font-mono text-xs tracking-[0.08em] text-ink-secondary transition-colors hover:border-ink-primary/40 hover:text-ink-primary"
            >
              STAGE PROOF &amp; BIO
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (station.kind === 'project') {
    const project = getProjectByStation(activeStation);
    if (!project) return null;

    return (
      <section
        aria-label={`Station ${project.code} ${project.title}`}
        className="pointer-events-none fixed bottom-20 left-5 right-5 z-20 sm:left-8 sm:right-auto sm:max-w-md"
      >
        <div className="pointer-events-auto obsidian-panel relative p-5 sm:p-6">
          <span className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l border-t border-signal" />
          <span className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-signal" />

          <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
            <span className="text-signal tracking-[0.14em]">
              {project.code} // FLAGSHIP SYSTEM
            </span>
            <span className="text-ink-secondary">{project.screens.length} SCREENS</span>
          </div>

          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-ink-primary">
            {project.title}
          </h2>
          <p className="mt-1 font-mono text-xs text-ink-secondary">{project.category}</p>

          <p className="mt-3 text-sm leading-relaxed text-ink-secondary/95 line-clamp-3">
            {project.description}
          </p>

          <div className="mt-3.5 border-t border-hairline pt-3">
            <p className="font-mono text-xs text-ink-primary/90 tabular-nums">
              {project.metrics[0]}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onInspectProject(project.id)}
              className="border border-signal bg-signal/15 px-3.5 py-2 font-mono text-xs tracking-[0.1em] text-ink-primary transition-colors hover:bg-signal hover:text-void"
            >
              [ INSPECT &amp; SHATTER ↵ ]
            </button>

            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="border border-hairline px-3 py-2 font-mono text-xs text-ink-secondary transition-colors hover:border-ink-primary/40 hover:text-ink-primary"
              >
                LIVE ↗
              </a>
            )}
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="border border-hairline px-3 py-2 font-mono text-xs text-ink-secondary transition-colors hover:border-ink-primary/40 hover:text-ink-primary"
            >
              GITHUB ↗
            </a>
          </div>
        </div>
      </section>
    );
  }

  // Station 06: Credentials, Honors & Engineering Archive Rotunda
  return (
    <section
      aria-label="Credentials and Engineering Archive"
      className="pointer-events-none fixed bottom-20 left-5 right-5 z-20 sm:left-8 sm:right-auto sm:max-w-lg"
    >
      <div className="pointer-events-auto obsidian-panel relative p-5 sm:p-6">
        <span className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l border-t border-signal" />
        <span className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-signal" />

        <p className="font-mono text-xs tracking-[0.14em] text-signal uppercase tabular-nums">
          06 // CREDENTIALS, HONORS &amp; ARCHIVE
        </p>
        <h2 className="mt-2 font-display text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-ink-primary">
          VERIFIED PROOF &amp; LAB INDEX
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          Click any floating certificate in the 3D rotunda to inspect full resolution, or open the
          indexed dossier for internships, 9 Tier-2 engineering projects, and direct channels.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenArchive('experience')}
            className="border border-signal bg-signal/15 px-3.5 py-2 font-mono text-xs tracking-[0.08em] text-ink-primary transition-colors hover:bg-signal hover:text-void"
          >
            [ EXPERIENCE &amp; HONORS ]
          </button>
          <button
            type="button"
            onClick={() => onOpenArchive('certs')}
            className="border border-hairline px-3 py-2 font-mono text-xs text-ink-secondary transition-colors hover:border-ink-primary/40 hover:text-ink-primary"
          >
            CERTIFICATES (4)
          </button>
          <button
            type="button"
            onClick={() => onOpenArchive('archive')}
            className="border border-hairline px-3 py-2 font-mono text-xs text-ink-secondary transition-colors hover:border-ink-primary/40 hover:text-ink-primary"
          >
            LAB ARCHIVE (9)
          </button>
          <button
            type="button"
            onClick={() => onOpenArchive('channels')}
            className="border border-hairline px-3 py-2 font-mono text-xs text-ink-secondary transition-colors hover:border-ink-primary/40 hover:text-ink-primary"
          >
            CHANNELS
          </button>
        </div>
      </div>
    </section>
  );
};
