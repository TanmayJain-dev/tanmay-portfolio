import React, { useEffect, useState } from 'react';
import {
  CERTIFICATES,
  EXPERIENCES,
  FLAGSHIP_SUITES,
  LAB_SUITES,
  PROFILE,
  SOCIAL_LINKS,
  type ProjectSuite,
  type ThemeMode,
  type WingId,
} from '../data/portfolioData';
import { type LightboxMedia } from './Lightbox';

interface FastReadBentoProps {
  theme: ThemeMode;
  onActiveWingChange: (wingId: WingId, progress: number) => void;
  onOpenLightbox: (items: LightboxMedia[], startIndex: number) => void;
}

const SECTION_WING_MAP: Array<{ id: string; wing: WingId; progress: number }> = [
  { id: 'bento-arrival', wing: 'arrival', progress: 0.0 },
  { id: 'bento-north', wing: 'north', progress: 0.25 },
  { id: 'bento-east', wing: 'east', progress: 0.45 },
  { id: 'bento-south', wing: 'south', progress: 0.62 },
  { id: 'bento-west', wing: 'west', progress: 0.78 },
  { id: 'bento-rooftop', wing: 'rooftop', progress: 1.0 },
];

export const FastReadBento: React.FC<FastReadBentoProps> = ({
  theme,
  onActiveWingChange,
  onOpenLightbox,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [expandedScreens, setExpandedScreens] = useState<Record<string, boolean>>({});

  // Sync bottom wing rail via IntersectionObserver in 2D / Mobile mode
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const hit = SECTION_WING_MAP.find((s) => s.id === visible[0].target.id);
          if (hit) {
            onActiveWingChange(hit.wing, hit.progress);
          }
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    SECTION_WING_MAP.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [onActiveWingChange]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      window.location.href = `mailto:${PROFILE.email}`;
    }
  };

  const toggleGallery = (id: string) => {
    setExpandedScreens((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const stagePhotos = [
    PROFILE.flankLeft,
    PROFILE.flankRight,
    ...PROFILE.additionalStagePhotos,
  ];

  const certMedia: LightboxMedia[] = CERTIFICATES.map((c) => ({
    src: c.image,
    title: `${c.title} — ${c.issuer}`,
    caption: `${c.date} · ${c.detail}`,
    verifyUrl: c.verifyUrl,
  }));

  const pickThemeScreen = (suite: ProjectSuite): string | null => {
    if (suite.screens.length === 0) return null;
    const preferred = suite.screens.find((s) =>
      theme === 'light' ? s.src.includes('light') || s.src.includes('vellum') : s.src.includes('dark')
    );
    return (preferred ?? suite.screens[0]).src;
  };

  const renderFlagshipCard = (suite: ProjectSuite) => {
    const isExpanded = Boolean(expandedScreens[suite.id]);
    const previewSrc = pickThemeScreen(suite);

    return (
      <article
        key={suite.id}
        className="glass-panel flex flex-col justify-between p-5 sm:p-6"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-signal">
                {suite.wingLabel} · Flagship Suite
              </p>
              <h3 className="mt-1 font-display text-2xl font-semibold text-ink-primary">
                {suite.title}
              </h3>
              <p className="font-mono text-xs text-ink-secondary">{suite.category}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {suite.liveUrl && (
                <a
                  href={suite.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-signal px-3 py-1.5 font-mono text-xs font-medium text-signalInk hover:opacity-90"
                >
                  Live App ↗
                </a>
              )}
              <a
                href={suite.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="border border-hairline px-3 py-1.5 font-mono text-xs text-ink-primary hover:border-signal hover:text-signal"
              >
                Source ↗
              </a>
            </div>
          </div>

          {previewSrc && (
            <button
              type="button"
              onClick={() =>
                onOpenLightbox(
                  suite.screens.map((s) => ({
                    src: s.src,
                    title: `${suite.title} — ${s.label}`,
                    caption: suite.category,
                  })),
                  0
                )
              }
              className="block w-full overflow-hidden border border-hairline bg-void"
            >
              <img
                src={previewSrc}
                alt={`${suite.title} preview`}
                loading="lazy"
                className="aspect-[16/10] w-full object-cover"
              />
            </button>
          )}

          <p className="text-sm leading-relaxed text-ink-secondary">{suite.problem}</p>

          <div className="grid grid-cols-1 gap-3 border-t border-hairline pt-3 sm:grid-cols-2">
            <div>
              <p className="font-mono text-[11px] uppercase text-telemetry">Verified Metrics</p>
              <ul className="mt-1.5 space-y-1 font-mono text-xs text-ink-primary tabular-nums">
                {suite.metrics.map((m) => (
                  <li key={m}>— {m}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase text-telemetry">Architecture</p>
              <p className="mt-1.5 font-mono text-xs leading-relaxed text-ink-secondary">
                {suite.pipeline.join(' → ')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {suite.stack.map((tech) => (
                <span
                  key={tech}
                  className="border border-hairline px-2 py-0.5 font-mono text-[11px] text-ink-secondary"
                >
                  {tech}
                </span>
              ))}
            </div>

            {suite.screens.length > 1 && (
              <button
                type="button"
                onClick={() => toggleGallery(suite.id)}
                className="border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-primary hover:border-signal"
              >
                {isExpanded
                  ? 'Hide Screens'
                  : `View All ${suite.screens.length} Screens`}
              </button>
            )}
          </div>

          {isExpanded && (
            <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-3">
              {suite.screens.map((scr, idx) => (
                <button
                  key={scr.src}
                  type="button"
                  onClick={() =>
                    onOpenLightbox(
                      suite.screens.map((s) => ({
                        src: s.src,
                        title: `${suite.title} — ${s.label}`,
                        caption: suite.category,
                      })),
                      idx
                    )
                  }
                  className="border border-hairline bg-void text-left hover:border-signal"
                >
                  <img
                    src={scr.src}
                    alt={scr.label}
                    loading="lazy"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <p className="truncate px-2 py-1 font-mono text-[10px] text-ink-secondary">
                    {scr.label}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <main className="min-h-screen bg-void pb-24 pt-20 text-ink-primary">
      <div className="mx-auto max-w-6xl space-y-14 px-4 sm:px-6">
        {/* CHAPTER 1: ASYMMETRIC RECRUITER HERO */}
        <section id="bento-arrival" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-panel flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-telemetry">
                Arrival Plaza · Engineering Dossier
              </p>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-[-0.03em]">
                {PROFILE.name}
              </h1>
              <p className="mt-1 font-mono text-xs uppercase tracking-[0.1em] text-signal">
                {PROFILE.role}
              </p>
              <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-ink-secondary">
                {PROFILE.headline}
              </p>
            </div>

            <div className="mt-6 space-y-4 border-t border-hairline pt-4">
              <div className="grid grid-cols-1 gap-2 font-mono text-xs sm:grid-cols-2 tabular-nums">
                <div>
                  <span className="text-telemetry">ACADEMICS</span>
                  <p className="mt-0.5 text-ink-primary">{PROFILE.education}</p>
                </div>
                <div>
                  <span className="text-telemetry">EXPERIENCE</span>
                  <p className="mt-0.5 text-ink-primary">{PROFILE.internshipsSummary}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={PROFILE.resumePdf}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-signal px-4 py-2 font-mono text-xs font-medium text-signalInk hover:opacity-90"
                >
                  Download Resume PDF ↗
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="border border-hairline px-3.5 py-2 font-mono text-xs text-ink-primary hover:border-signal"
                >
                  {copiedEmail ? 'Copied: jainptanmay@gmail.com' : `Copy Email (${PROFILE.email})`}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <div className="col-span-2 overflow-hidden border border-hairline bg-concrete">
              <img
                src={PROFILE.portraitStudio}
                alt="Tanmay Jain portrait"
                className="aspect-[16/11] w-full object-cover object-top"
              />
            </div>
            {stagePhotos.slice(0, 2).map((photo, idx) => (
              <button
                key={photo.src}
                type="button"
                onClick={() =>
                  onOpenLightbox(
                    stagePhotos.map((p) => ({
                      src: p.src,
                      title: p.title,
                      caption: p.caption,
                    })),
                    idx
                  )
                }
                className="overflow-hidden border border-hairline bg-concrete text-left hover:border-signal"
              >
                <img
                  src={photo.src}
                  alt={photo.title}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover object-top"
                />
                <p className="truncate px-2.5 py-1.5 font-mono text-[10px] text-ink-secondary">
                  {photo.title}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* NORTH WING: AEGIS COMMAND & BRINELOCK */}
        <section id="bento-north" className="space-y-5">
          <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
            <h2 className="font-display text-2xl font-semibold">North Wing — Flagships</h2>
            <span className="font-mono text-xs text-telemetry">Aegis Command · BrineLock</span>
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {FLAGSHIP_SUITES.filter((s) => s.wing === 'north').map(renderFlagshipCard)}
          </div>
        </section>

        {/* EAST WING: TOPOS AI */}
        <section id="bento-east" className="space-y-5">
          <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
            <h2 className="font-display text-2xl font-semibold">East Wing — Industrial AI</h2>
            <span className="font-mono text-xs text-telemetry">Topos AI</span>
          </div>
          <div className="grid grid-cols-1 gap-5">
            {FLAGSHIP_SUITES.filter((s) => s.wing === 'east').map(renderFlagshipCard)}
          </div>
        </section>

        {/* SOUTH WING: CAMPUSIQ */}
        <section id="bento-south" className="space-y-5">
          <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
            <h2 className="font-display text-2xl font-semibold">South Wing — Academic OS</h2>
            <span className="font-mono text-xs text-telemetry">CampusIQ</span>
          </div>
          <div className="grid grid-cols-1 gap-5">
            {FLAGSHIP_SUITES.filter((s) => s.wing === 'south').map(renderFlagshipCard)}
          </div>
        </section>

        {/* WEST WING: KOSHPRAAMAN + 9 ENGINEERING LAB SYSTEMS */}
        <section id="bento-west" className="space-y-8">
          <div className="space-y-5">
            <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
              <h2 className="font-display text-2xl font-semibold">West Wing — Cryptographic Audit</h2>
              <span className="font-mono text-xs text-telemetry">KoshPramaan</span>
            </div>
            <div className="grid grid-cols-1 gap-5">
              {FLAGSHIP_SUITES.filter((s) => s.wing === 'west').map(renderFlagshipCard)}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
              <h2 className="font-display text-2xl font-semibold">Engineering Lab Systems (9)</h2>
              <span className="font-mono text-xs text-telemetry">
                North · East · South · West Wings
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {LAB_SUITES.map((lab) => {
                const thumb = pickThemeScreen(lab);
                return (
                  <article
                    key={lab.id}
                    className="glass-panel flex flex-col justify-between p-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-[10px] uppercase text-signal">
                            {lab.wingLabel}
                          </p>
                          <h3 className="font-display text-lg font-semibold text-ink-primary">
                            {lab.title}
                          </h3>
                        </div>
                        <a
                          href={lab.liveUrl ?? lab.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 border border-hairline px-2 py-1 font-mono text-[11px] text-ink-primary hover:border-signal hover:text-signal"
                        >
                          {lab.liveUrl ? 'Live App ↗' : 'Source ↗'}
                        </a>
                      </div>

                      {thumb && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenLightbox(
                              lab.screens.map((s) => ({
                                src: s.src,
                                title: `${lab.title} — ${s.label}`,
                                caption: lab.category,
                              })),
                              0
                            )
                          }
                          className="block w-full overflow-hidden border border-hairline bg-void"
                        >
                          <img
                            src={thumb}
                            alt={`${lab.title} preview`}
                            loading="lazy"
                            className="aspect-[16/10] w-full object-cover"
                          />
                        </button>
                      )}

                      <p className="text-xs leading-relaxed text-ink-secondary">{lab.category}</p>
                      <p className="font-mono text-[11px] text-ink-primary tabular-nums">
                        {lab.metrics.join(' · ')}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1 border-t border-hairline pt-2.5">
                      {lab.stack.map((t) => (
                        <span
                          key={t}
                          className="border border-hairline px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* CHAPTER 3: ROOFTOP CROWN — INTERNSHIPS, 6 CERTIFICATES, STAGE PROOF & CONTACT */}
        <section id="bento-rooftop" className="space-y-10">
          <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
            <h2 className="font-display text-2xl font-semibold">
              Rooftop Crown — Experience, Credentials &amp; Proof
            </h2>
            <span className="font-mono text-xs text-telemetry">2 Internships · 6 Certificates</span>
          </div>

          {/* 2 Internships */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {EXPERIENCES.map((exp) => (
              <article key={exp.organization} className="glass-panel p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold">{exp.organization}</h3>
                  <span className="font-mono text-xs text-ink-secondary tabular-nums">
                    {exp.period}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-signal">
                  {exp.role}
                  {exp.badge ? ` · ${exp.badge}` : ''}
                </p>
                <ul className="mt-3 space-y-1.5 text-sm text-ink-secondary">
                  {exp.highlights.map((h) => (
                    <li key={h}>— {h}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          {/* 6 Verified Certificates */}
          <div>
            <h3 className="font-mono text-xs uppercase tracking-[0.12em] text-telemetry">
              Verified Credentials (6)
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CERTIFICATES.map((cert, idx) => (
                <article key={cert.id} className="glass-panel flex flex-col justify-between">
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(certMedia, idx)}
                    className="overflow-hidden border-b border-hairline bg-void"
                  >
                    <img
                      src={cert.image}
                      alt={cert.title}
                      loading="lazy"
                      className="aspect-[1.41/1] w-full object-cover"
                    />
                  </button>
                  <div className="p-3.5">
                    <p className="font-mono text-[11px] text-signal tabular-nums">{cert.date}</p>
                    <h4 className="mt-0.5 font-display text-sm font-semibold">{cert.title}</h4>
                    <p className="font-mono text-[11px] text-ink-secondary">{cert.issuer}</p>
                    {cert.verifyUrl && (
                      <a
                        href={cert.verifyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block font-mono text-[11px] text-telemetry hover:underline"
                      >
                        Verify Credential ↗
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Stage Proof Strip (All 4 Stage Photos) */}
          <div>
            <h3 className="font-mono text-xs uppercase tracking-[0.12em] text-telemetry">
              Stage &amp; Competition Proof (4)
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stagePhotos.map((photo, idx) => (
                <button
                  key={photo.src}
                  type="button"
                  onClick={() =>
                    onOpenLightbox(
                      stagePhotos.map((p) => ({
                        src: p.src,
                        title: p.title,
                        caption: p.caption,
                      })),
                      idx
                    )
                  }
                  className="glass-panel overflow-hidden text-left hover:border-signal"
                >
                  <img
                    src={photo.src}
                    alt={photo.title}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover object-top"
                  />
                  <p className="truncate px-2.5 py-2 font-mono text-[10px] text-ink-secondary">
                    {photo.title}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Contact Footer */}
          <footer className="glass-panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase text-signal">Direct Channels</p>
                <p className="mt-1 font-display text-xl font-semibold">{PROFILE.name}</p>
                <p className="font-mono text-xs text-ink-secondary">{PROFILE.education}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {SOCIAL_LINKS.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target={link.url.startsWith('mailto:') ? undefined : '_blank'}
                    rel={link.url.startsWith('mailto:') ? undefined : 'noreferrer'}
                    className="border border-hairline px-3 py-1.5 font-mono text-xs text-ink-primary hover:border-signal hover:text-signal"
                  >
                    {link.label} ↗
                  </a>
                ))}
                <a
                  href={PROFILE.resumePdf}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-signal px-3 py-1.5 font-mono text-xs font-medium text-signalInk"
                >
                  Resume PDF ↗
                </a>
              </div>
            </div>
          </footer>
        </section>
      </div>
    </main>
  );
};
