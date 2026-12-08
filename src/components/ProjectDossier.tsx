import React from 'react';
import { type FlagshipProject } from '../data/portfolioData';

interface ProjectDossierProps {
  project: FlagshipProject | null;
  onClose: () => void;
  onSelectScreen: (projectId: string, screenIndex: number) => void;
}

export const ProjectDossier: React.FC<ProjectDossierProps> = ({
  project,
  onClose,
  onSelectScreen,
}) => {
  if (!project) return null;

  return (
    <aside
      aria-label={`${project.title} Architectural Dossier`}
      className="fixed bottom-16 right-0 top-16 z-30 flex w-full max-w-[440px] flex-col border-l border-hairline bg-surface/94 backdrop-blur-xl"
    >
      {/* Top dossier header */}
      <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
        <div className="flex items-center gap-2.5 font-mono text-xs tabular-nums">
          <span className="h-2 w-2 bg-signal" />
          <span className="text-signal tracking-[0.14em]">{project.code} // SHATTER RING ACTIVE</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-secondary transition-colors hover:border-signal hover:text-ink-primary"
        >
          COLLAPSE [ESC]
        </button>
      </div>

      {/* Scrollable architectural specification body */}
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <div>
          <h2 className="font-display text-2xl font-medium tracking-[-0.03em] text-ink-primary">
            {project.title}
          </h2>
          <p className="mt-1 font-mono text-xs text-ink-secondary">{project.category}</p>
        </div>

        {/* Live Animated Walkthrough Reel (.gif) */}
        <div className="border border-hairline bg-void">
          <div className="flex items-center justify-between border-b border-hairline px-3 py-1.5 font-mono text-[11px] text-ink-secondary">
            <span>WALKTHROUGH REEL</span>
            <span className="text-signal">LOOP // 16:9</span>
          </div>
          <img
            src={project.reelGif}
            alt={`${project.title} animated walkthrough reel`}
            className="aspect-video w-full object-cover"
          />
        </div>

        {/* Description */}
        <p className="text-sm leading-relaxed text-ink-secondary max-w-[60ch]">
          {project.description}
        </p>

        {/* Verified Honors & Metrics */}
        <div>
          <h3 className="font-mono text-xs tracking-[0.12em] text-ink-primary uppercase">
            Verified Metrics &amp; Proof
          </h3>
          <ul className="mt-2.5 space-y-2 border-l border-signal/60 pl-3.5">
            {project.metrics.map((metric) => (
              <li
                key={metric}
                className="font-mono text-xs leading-relaxed text-ink-primary/90 tabular-nums"
              >
                {metric}
              </li>
            ))}
          </ul>
        </div>

        {/* Architecture Pipeline */}
        <div>
          <h3 className="font-mono text-xs tracking-[0.12em] text-ink-primary uppercase">
            Architecture Pipeline
          </h3>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            {project.pipeline.map((step, idx) => (
              <React.Fragment key={step}>
                <span className="border border-hairline bg-void/80 px-2 py-1 text-ink-primary">
                  {step}
                </span>
                {idx < project.pipeline.length - 1 && (
                  <span className="text-signal" aria-hidden="true">
                    →
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Stack */}
        <div>
          <h3 className="font-mono text-xs tracking-[0.12em] text-ink-primary uppercase">
            Stack
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {project.stack.map((tech) => (
              <span
                key={tech}
                className="border border-hairline px-2 py-0.5 font-mono text-[11px] text-ink-secondary"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        {/* Orbital Ring Sub-Screens (synced with 3D plates) */}
        <div>
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-xs tracking-[0.12em] text-ink-primary uppercase">
              Orbital Ring Screens ({project.screens.length})
            </h3>
            <span className="font-mono text-[11px] text-ink-secondary">CLICK TO ENLARGE</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {project.screens.map((screen, idx) => (
              <button
                key={screen.src}
                type="button"
                onClick={() => onSelectScreen(project.id, idx)}
                className="group border border-hairline bg-void text-left transition-colors hover:border-signal"
              >
                <img
                  src={screen.src}
                  alt={screen.label}
                  className="aspect-video w-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
                />
                <p className="truncate px-2 py-1.5 font-mono text-[10px] text-ink-secondary group-hover:text-ink-primary">
                  {String(idx + 1).padStart(2, '0')} · {screen.label}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Action Links */}
      <div className="flex items-center gap-2.5 border-t border-hairline bg-void/80 px-5 py-3.5">
        {project.liveUrl && (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 border border-signal bg-signal px-3 py-2 text-center font-mono text-xs tracking-[0.1em] text-void transition-opacity hover:opacity-90"
          >
            LIVE DEMO ↗
          </a>
        )}
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noreferrer"
          className={`flex-1 border px-3 py-2 text-center font-mono text-xs tracking-[0.1em] transition-colors ${
            project.liveUrl
              ? 'border-hairline text-ink-primary hover:border-signal'
              : 'border-signal bg-signal text-void hover:opacity-90'
          }`}
        >
          GITHUB REPO ↗
        </a>
      </div>
    </aside>
  );
};
