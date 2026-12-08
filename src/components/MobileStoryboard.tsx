import React, { useState } from 'react';
import {
  ARCHIVE_PROJECTS,
  CERTIFICATES,
  EXPERIENCES,
  FLAGSHIP_PROJECTS,
  HACKATHON_HONORS,
  HUB_IDENTITY,
  SOCIAL_LINKS,
} from '../data/portfolioData';
import { type LightboxMedia } from './Lightbox';

interface MobileStoryboardProps {
  onOpenLightbox: (items: LightboxMedia[], startIndex: number) => void;
  onPlayShatter: (expanding: boolean) => void;
}

export const MobileStoryboard: React.FC<MobileStoryboardProps> = ({
  onOpenLightbox,
  onPlayShatter,
}) => {
  const [revealPortrait, setRevealPortrait] = useState(false);
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);

  const toggleProjectRing = (projectId: string) => {
    const expanding = expandedProjectId !== projectId;
    setExpandedProjectId(expanding ? projectId : null);
    onPlayShatter(expanding);
  };

  return (
    <main className="min-h-screen bg-void px-4 pb-24 pt-20 text-ink-primary">
      {/* 00 ORIGIN HUB */}
      <section id="station-0" className="mx-auto max-w-xl space-y-5 border-b border-hairline pb-10">
        <p className="font-mono text-xs tracking-[0.14em] text-signal tabular-nums">
          00 // ORIGIN HUB
        </p>
        <h1 className="font-display text-4xl font-medium tracking-[-0.03em]">
          {HUB_IDENTITY.name}
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary">{HUB_IDENTITY.subtitle}</p>
        <p className="font-mono text-xs text-ink-primary/90 tabular-nums">
          {HUB_IDENTITY.telemetry}
        </p>

        {/* Interactive Tap-to-Reveal Portrait Monolith */}
        <button
          type="button"
          onClick={() => setRevealPortrait((prev) => !prev)}
          className="relative block w-full overflow-hidden border border-hairline bg-surface text-left"
        >
          <img
            src={revealPortrait ? HUB_IDENTITY.portraitStudio : HUB_IDENTITY.portraitCutout}
            alt="Tanmay Jain portrait monolith"
            className="aspect-square w-full object-cover"
          />
          <span className="absolute bottom-3 left-3 border border-signal bg-void/85 px-2.5 py-1 font-mono text-[11px] text-ink-primary">
            {revealPortrait ? 'STUDIO PORTRAIT // TAP TO SWITCH' : 'TAP TO REVEAL STUDIO PORTRAIT'}
          </span>
        </button>

        {/* Flanking Stage Proof Plates */}
        <div className="grid grid-cols-2 gap-3">
          {[HUB_IDENTITY.flankLeft, HUB_IDENTITY.flankRight].map((photo) => (
            <button
              key={photo.src}
              type="button"
              onClick={() =>
                onOpenLightbox(
                  [{ src: photo.src, title: photo.title, caption: photo.caption }],
                  0
                )
              }
              className="border border-hairline bg-surface text-left"
            >
              <img
                src={photo.src}
                alt={photo.title}
                className="aspect-[4/5] w-full object-cover object-top"
              />
              <p className="p-2 font-mono text-[10px] text-ink-secondary line-clamp-2">
                {photo.title}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* 01 - 05 FLAGSHIP STORYBOARD CARDS */}
      <div className="mx-auto max-w-xl divide-y divide-white/10">
        {FLAGSHIP_PROJECTS.map((project) => {
          const isExpanded = expandedProjectId === project.id;
          return (
            <section
              key={project.id}
              id={`station-${project.stationIndex}`}
              className="py-10 space-y-4"
            >
              <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                <span className="text-signal tracking-[0.12em]">
                  {project.code} // FLAGSHIP SYSTEM
                </span>
                <span className="text-ink-secondary">{project.screens.length} SCREENS</span>
              </div>

              <div>
                <h2 className="font-display text-2xl font-medium tracking-[-0.03em]">
                  {project.title}
                </h2>
                <p className="mt-1 font-mono text-xs text-ink-secondary">{project.category}</p>
              </div>

              {/* Real Animated GIF Reel */}
              <div className="border border-hairline bg-surface">
                <img
                  src={project.reelGif}
                  alt={`${project.title} animated walkthrough reel`}
                  className="aspect-video w-full object-cover"
                />
              </div>

              <p className="text-sm leading-relaxed text-ink-secondary">{project.description}</p>

              <ul className="space-y-1.5 border-l border-signal/60 pl-3 font-mono text-xs text-ink-primary/90 tabular-nums">
                {project.metrics.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="border border-hairline px-2 py-0.5 font-mono text-[11px] text-ink-secondary"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => toggleProjectRing(project.id)}
                  className="border border-signal bg-signal/15 px-3.5 py-2 font-mono text-xs text-ink-primary"
                >
                  {isExpanded
                    ? '[ COLLAPSE SCREENS ]'
                    : `[ SHATTER ${project.screens.length} SCREENS ]`}
                </button>
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="border border-hairline px-3 py-2 font-mono text-xs text-ink-primary"
                  >
                    LIVE ↗
                  </a>
                )}
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-hairline px-3 py-2 font-mono text-xs text-ink-secondary"
                >
                  GITHUB ↗
                </a>
              </div>

              {/* Expandable Multi-Screen Gallery */}
              {isExpanded && (
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  {project.screens.map((scr, idx) => (
                    <button
                      key={scr.src}
                      type="button"
                      onClick={() =>
                        onOpenLightbox(
                          project.screens.map((s) => ({
                            src: s.src,
                            title: `${project.title} — ${s.label}`,
                            caption: project.category,
                          })),
                          idx
                        )
                      }
                      className="border border-signal/50 bg-surface text-left"
                    >
                      <img
                        src={scr.src}
                        alt={scr.label}
                        className="aspect-video w-full object-cover"
                      />
                      <p className="truncate px-2 py-1.5 font-mono text-[10px] text-ink-primary">
                        {String(idx + 1).padStart(2, '0')} · {scr.label}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* 06 CREDENTIALS, HONORS & ARCHIVE */}
      <section
        id="station-6"
        className="mx-auto max-w-xl space-y-8 border-t border-hairline pt-10"
      >
        <div>
          <p className="font-mono text-xs tracking-[0.14em] text-signal tabular-nums">
            06 // CREDENTIALS, HONORS &amp; ARCHIVE
          </p>
          <h2 className="mt-2 font-display text-2xl font-medium">EXPERIENCE &amp; PROOF</h2>
        </div>

        <div className="space-y-3">
          {EXPERIENCES.map((exp) => (
            <article key={exp.organization} className="border border-hairline bg-surface p-4">
              <p className="font-mono text-xs text-signal">{exp.period}</p>
              <h3 className="mt-1 font-display text-base font-medium">{exp.organization}</h3>
              <p className="font-mono text-xs text-ink-secondary">{exp.role}</p>
              <ul className="mt-2.5 space-y-1 text-xs leading-relaxed text-ink-secondary">
                {exp.highlights.map((h) => (
                  <li key={h}>— {h}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div>
          <h3 className="font-mono text-xs tracking-[0.12em] text-signal uppercase">
            Verified Certificates
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {CERTIFICATES.map((cert, idx) => (
              <button
                key={cert.id}
                type="button"
                onClick={() =>
                  onOpenLightbox(
                    CERTIFICATES.map((c) => ({
                      src: c.image,
                      title: `${c.title} — ${c.issuer}`,
                      caption: `${c.date} · ${c.detail}`,
                      verifyUrl: c.verifyUrl,
                    })),
                    idx
                  )
                }
                className="border border-hairline bg-surface text-left"
              >
                <img
                  src={cert.image}
                  alt={cert.title}
                  className="aspect-[1.41/1] w-full object-cover"
                />
                <p className="p-2 font-mono text-[10px] text-ink-primary truncate">{cert.title}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-mono text-xs tracking-[0.12em] text-signal uppercase">
            Competitive Honors
          </h3>
          <ul className="mt-2.5 space-y-1.5 border-l border-signal/60 pl-3 font-mono text-xs text-ink-primary/90">
            {HACKATHON_HONORS.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-mono text-xs tracking-[0.12em] text-signal uppercase">
            Tier-2 Engineering Archive ({ARCHIVE_PROJECTS.length})
          </h3>
          <div className="mt-3 space-y-2.5">
            {ARCHIVE_PROJECTS.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="block border border-hairline bg-surface p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-medium text-ink-primary">
                    {item.title}
                  </span>
                  <span className="font-mono text-[11px] text-signal">{item.urlLabel} ↗</span>
                </div>
                <p className="mt-1 text-xs text-ink-secondary">{item.summary}</p>
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-mono text-xs tracking-[0.12em] text-signal uppercase">
            Direct Channels
          </h3>
          <div className="mt-3 divide-y divide-white/10 border border-hairline bg-surface">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target={link.url.startsWith('mailto:') ? undefined : '_blank'}
                rel={link.url.startsWith('mailto:') ? undefined : 'noreferrer'}
                className="flex items-center justify-between px-3.5 py-3 font-mono text-xs"
              >
                <span className="text-signal">{link.label}</span>
                <span className="text-ink-primary">{link.handle} ↗</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};
