import React from 'react';
import {
  CERTIFICATES,
  EXPERIENCES,
  LAB_SUITES,
  PROFILE,
  SOCIAL_LINKS,
} from '../data/portfolioData';
import { type LightboxMedia } from './Lightbox';

export type ArchiveTab = 'experience' | 'certs' | 'lab' | 'contact';

interface ArchiveDrawerProps {
  isOpen: boolean;
  activeTab: ArchiveTab;
  onChangeTab: (tab: ArchiveTab) => void;
  onClose: () => void;
  onOpenLightbox: (items: LightboxMedia[], startIndex: number) => void;
  onEnterSuite: (suiteId: string) => void;
}

export const ArchiveDrawer: React.FC<ArchiveDrawerProps> = ({
  isOpen,
  activeTab,
  onChangeTab,
  onClose,
  onOpenLightbox,
  onEnterSuite,
}) => {
  if (!isOpen) return null;

  const certGallery: LightboxMedia[] = CERTIFICATES.map((c) => ({
    src: c.image,
    title: `${c.title} — ${c.issuer}`,
    caption: `${c.date} · ${c.detail}`,
    verifyUrl: c.verifyUrl,
  }));

  const stageGallery: LightboxMedia[] = [
    PROFILE.flankLeft,
    PROFILE.flankRight,
    ...PROFILE.additionalStagePhotos,
  ].map((p) => ({
    src: p.src,
    title: p.title,
    caption: p.caption,
  }));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Credentials and Engineering Archive"
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-void/75 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col border-l border-hairline bg-panel text-ink-primary shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-signal">
              Rooftop Crown · Archive
            </p>
            <h2 className="mt-0.5 font-display text-xl font-semibold">{PROFILE.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-hairline px-2.5 py-1 font-mono text-xs text-ink-secondary hover:border-signal hover:text-ink-primary"
          >
            Close [ESC]
          </button>
        </div>

        <div className="flex overflow-x-auto border-b border-hairline px-5">
          {(
            [
              { id: 'experience', label: 'Internships (2)' },
              { id: 'certs', label: 'Credentials (6)' },
              { id: 'lab', label: 'Engineering Lab (9)' },
              { id: 'contact', label: 'Contact' },
            ] as Array<{ id: ArchiveTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`shrink-0 border-b-2 px-3.5 py-3 font-mono text-xs transition-colors ${
                activeTab === tab.id
                  ? 'border-signal text-ink-primary font-medium'
                  : 'border-transparent text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {activeTab === 'experience' && (
            <div className="space-y-6">
              {EXPERIENCES.map((exp) => (
                <article key={exp.organization} className="border border-hairline bg-void/40 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-semibold">{exp.organization}</h3>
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
                  {exp.certId && (
                    <button
                      type="button"
                      onClick={() => {
                        const idx = CERTIFICATES.findIndex((c) => c.id === exp.certId);
                        if (idx >= 0) onOpenLightbox(certGallery, idx);
                      }}
                      className="mt-3 border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-primary hover:border-signal"
                    >
                      Inspect Verified Certificate ↗
                    </button>
                  )}
                </article>
              ))}

              <div>
                <h3 className="font-mono text-xs uppercase tracking-[0.1em] text-telemetry">
                  Stage &amp; Award Proof (4)
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {stageGallery.map((item, idx) => (
                    <button
                      key={item.src}
                      type="button"
                      onClick={() => onOpenLightbox(stageGallery, idx)}
                      className="border border-hairline bg-void/40 text-left hover:border-signal"
                    >
                      <img
                        src={item.src}
                        alt={item.title}
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover object-top"
                      />
                      <p className="truncate px-2.5 py-2 font-mono text-[10px] text-ink-secondary">
                        {item.title}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'certs' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {CERTIFICATES.map((cert, idx) => (
                <article
                  key={cert.id}
                  className="flex flex-col border border-hairline bg-void/40"
                >
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(certGallery, idx)}
                    className="overflow-hidden border-b border-hairline"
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
                    <h3 className="mt-0.5 font-display text-sm font-semibold">{cert.title}</h3>
                    <p className="font-mono text-[11px] text-ink-secondary">{cert.issuer}</p>
                    <p className="mt-1.5 text-xs text-ink-secondary">{cert.detail}</p>
                    {cert.verifyUrl && (
                      <a
                        href={cert.verifyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block font-mono text-[11px] text-telemetry hover:underline"
                      >
                        Harvard Verify ↗
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          {activeTab === 'lab' && (
            <div className="space-y-3">
              {LAB_SUITES.map((lab) => (
                <article
                  key={lab.id}
                  className="border border-hairline bg-void/40 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] uppercase text-signal">{lab.wingLabel}</p>
                      <h3 className="font-display text-base font-semibold">{lab.title}</h3>
                      <p className="text-xs text-ink-secondary">{lab.category}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onEnterSuite(lab.id);
                        }}
                        className="border border-signal px-2.5 py-1 font-mono text-[11px] text-ink-primary hover:bg-signal hover:text-signalInk"
                      >
                        Enter Suite
                      </button>
                      <a
                        href={lab.liveUrl ?? lab.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-secondary hover:border-signal hover:text-ink-primary"
                      >
                        {lab.liveUrl ? 'Live App ↗' : 'Source ↗'}
                      </a>
                    </div>
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-ink-primary tabular-nums">
                    {lab.metrics.join(' · ')}
                  </p>
                </article>
              ))}
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="space-y-5">
              <div className="border border-hairline bg-void/40 p-4">
                <p className="font-mono text-xs uppercase text-telemetry">Academic Standing</p>
                <p className="mt-1 font-mono text-sm text-ink-primary">{PROFILE.education}</p>
                <p className="mt-1 text-xs text-ink-secondary">{PROFILE.internshipsSummary}</p>
                <a
                  href={PROFILE.resumePdf}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-block bg-signal px-3.5 py-2 font-mono text-xs font-medium text-signalInk"
                >
                  Download Resume PDF ↗
                </a>
              </div>

              <div className="divide-y divide-hairline border border-hairline bg-void/40">
                {SOCIAL_LINKS.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target={link.url.startsWith('mailto:') ? undefined : '_blank'}
                    rel={link.url.startsWith('mailto:') ? undefined : 'noreferrer'}
                    className="flex items-center justify-between px-4 py-3 hover:bg-concrete/40"
                  >
                    <div>
                      <p className="font-mono text-xs uppercase text-signal">{link.label}</p>
                      <p className="font-mono text-sm text-ink-primary">{link.handle}</p>
                    </div>
                    <span className="font-mono text-xs text-ink-secondary">Open ↗</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
