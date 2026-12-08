import React, { useState } from 'react';
import {
  ARCHIVE_PROJECTS,
  CERTIFICATES,
  EXPERIENCES,
  HACKATHON_HONORS,
  HUB_IDENTITY,
  SOCIAL_LINKS,
  type ArchiveCategory,
} from '../data/portfolioData';
import { type LightboxMedia } from './Lightbox';

export type ArchiveTab = 'experience' | 'certs' | 'archive' | 'channels';

interface ArchiveDrawerProps {
  isOpen: boolean;
  activeTab: ArchiveTab;
  onChangeTab: (tab: ArchiveTab) => void;
  onClose: () => void;
  onOpenLightbox: (items: LightboxMedia[], startIndex: number) => void;
}

const ARCHIVE_FILTERS: Array<'ALL' | ArchiveCategory> = ['ALL', 'AI / ML', 'Systems', 'Web & Viz'];

export const ArchiveDrawer: React.FC<ArchiveDrawerProps> = ({
  isOpen,
  activeTab,
  onChangeTab,
  onClose,
  onOpenLightbox,
}) => {
  const [filter, setFilter] = useState<'ALL' | ArchiveCategory>('ALL');

  if (!isOpen) return null;

  const filteredArchive =
    filter === 'ALL'
      ? ARCHIVE_PROJECTS
      : ARCHIVE_PROJECTS.filter((proj) => proj.tag === filter);

  const stageProofGallery: LightboxMedia[] = [
    {
      src: HUB_IDENTITY.flankLeft.src,
      title: HUB_IDENTITY.flankLeft.title,
      caption: HUB_IDENTITY.flankLeft.caption,
    },
    {
      src: HUB_IDENTITY.flankRight.src,
      title: HUB_IDENTITY.flankRight.title,
      caption: HUB_IDENTITY.flankRight.caption,
    },
    ...HUB_IDENTITY.additionalProof.map((p) => ({
      src: p.src,
      title: p.title,
      caption: p.caption,
    })),
  ];

  const certGallery: LightboxMedia[] = CERTIFICATES.map((c) => ({
    src: c.image,
    title: `${c.title} — ${c.issuer}`,
    caption: `${c.date} · ${c.detail}`,
    verifyUrl: c.verifyUrl,
  }));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Credentials, Experience and Engineering Archive"
      onClick={onClose}
      className="fixed inset-0 z-40 flex justify-end bg-void/75 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col border-l border-hairline bg-surface"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <div>
            <p className="font-mono text-xs tracking-[0.14em] text-signal tabular-nums">
              06 // VERIFIED CREDENTIALS &amp; LAB ARCHIVE
            </p>
            <h2 className="mt-0.5 font-display text-xl font-medium text-ink-primary">
              TANMAY JAIN — ENGINEERING RECORD
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-hairline px-2.5 py-1 font-mono text-xs text-ink-secondary hover:border-signal hover:text-ink-primary"
          >
            CLOSE [ESC]
          </button>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto border-b border-hairline px-5">
          {(
            [
              { id: 'experience', label: 'EXPERIENCE & PROOF' },
              { id: 'certs', label: 'CERTIFICATES (4)' },
              { id: 'archive', label: 'LAB ARCHIVE (9)' },
              { id: 'channels', label: 'CHANNELS' },
            ] as Array<{ id: ArchiveTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`shrink-0 border-b-2 px-3.5 py-3 font-mono text-xs tracking-[0.08em] transition-colors ${
                activeTab === tab.id
                  ? 'border-signal text-ink-primary'
                  : 'border-transparent text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {activeTab === 'experience' && (
            <div className="space-y-7">
              <div>
                <h3 className="font-mono text-xs tracking-[0.12em] text-signal uppercase">
                  Verified Internships
                </h3>
                <div className="mt-3 space-y-4">
                  {EXPERIENCES.map((exp) => (
                    <article key={exp.organization} className="border border-hairline bg-void/60 p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="font-display text-base font-medium text-ink-primary">
                          {exp.organization}
                        </h4>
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
                          <li key={h} className="leading-relaxed">
                            — {h}
                          </li>
                        ))}
                      </ul>
                      {exp.proofImage && (
                        <button
                          type="button"
                          onClick={() => onOpenLightbox(certGallery, 3)}
                          className="mt-3 border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-primary hover:border-signal"
                        >
                          INSPECT INTERNSHIP CERTIFICATE ↗
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-mono text-xs tracking-[0.12em] text-signal uppercase">
                  Competitive Honors
                </h3>
                <ul className="mt-3 space-y-2 border-l border-signal/60 pl-4 font-mono text-xs text-ink-primary/90 tabular-nums">
                  {HACKATHON_HONORS.map((honor) => (
                    <li key={honor}>{honor}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-mono text-xs tracking-[0.12em] text-signal uppercase">
                  Stage &amp; Award Proof
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {stageProofGallery.map((item, idx) => (
                    <button
                      key={item.src}
                      type="button"
                      onClick={() => onOpenLightbox(stageProofGallery, idx)}
                      className="group border border-hairline bg-void text-left hover:border-signal transition-colors"
                    >
                      <img
                        src={item.src}
                        alt={item.title}
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover object-top opacity-90 group-hover:opacity-100"
                      />
                      <div className="p-2.5">
                        <p className="font-mono text-[11px] text-ink-primary truncate">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-secondary line-clamp-2">
                          {item.caption}
                        </p>
                      </div>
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
                  className="flex flex-col border border-hairline bg-void/70 transition-colors hover:border-signal/70"
                >
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(certGallery, idx)}
                    className="w-full overflow-hidden border-b border-hairline bg-black"
                  >
                    <img
                      src={cert.image}
                      alt={cert.title}
                      loading="lazy"
                      className="aspect-[1.41/1] w-full object-cover"
                    />
                  </button>
                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <p className="font-mono text-[11px] text-signal tabular-nums">{cert.date}</p>
                      <h3 className="mt-1 font-display text-base font-medium text-ink-primary">
                        {cert.title}
                      </h3>
                      <p className="mt-0.5 font-mono text-xs text-ink-secondary">{cert.issuer}</p>
                      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                        {cert.detail}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center gap-2 pt-2 border-t border-hairline">
                      <button
                        type="button"
                        onClick={() => onOpenLightbox(certGallery, idx)}
                        className="font-mono text-[11px] text-ink-primary hover:text-signal"
                      >
                        ZOOM ↗
                      </button>
                      {cert.verifyUrl && (
                        <a
                          href={cert.verifyUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-auto font-mono text-[11px] text-signal hover:underline"
                        >
                          HARVARD VERIFY ↗
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {activeTab === 'archive' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {ARCHIVE_FILTERS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilter(cat)}
                    className={`border px-3 py-1 font-mono text-xs transition-colors ${
                      filter === cat
                        ? 'border-signal bg-signal/15 text-ink-primary'
                        : 'border-hairline text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {filteredArchive.map((item) => (
                  <article
                    key={item.id}
                    className="border border-hairline bg-void/70 p-4 transition-colors hover:border-white/25"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[11px] text-signal">{item.tag}</span>
                        <h3 className="mt-0.5 font-display text-base font-medium text-ink-primary">
                          {item.title}
                        </h3>
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-primary hover:border-signal hover:text-signal"
                      >
                        {item.urlLabel} ↗
                      </a>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.summary}</p>

                    {item.screens && item.screens.length > 0 && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {item.screens.map((scr, idx) => (
                          <button
                            key={scr}
                            type="button"
                            onClick={() =>
                              onOpenLightbox(
                                item.screens!.map((s, sIdx) => ({
                                  src: s,
                                  title: `${item.title} — Screen ${sIdx + 1}`,
                                  caption: item.summary,
                                })),
                                idx
                              )
                            }
                            className="border border-hairline overflow-hidden hover:border-signal transition-colors"
                          >
                            <img
                              src={scr}
                              alt={`${item.title} preview ${idx + 1}`}
                              loading="lazy"
                              className="aspect-video w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'channels' && (
            <div className="space-y-5">
              <div className="border border-hairline bg-void/70 p-4">
                <p className="font-mono text-xs text-signal">ACADEMIC STANDING</p>
                <p className="mt-1.5 font-mono text-sm text-ink-primary tabular-nums">
                  {HUB_IDENTITY.telemetry}
                </p>
                <p className="mt-2 text-sm text-ink-secondary">{HUB_IDENTITY.subtitle}</p>
              </div>

              <div className="divide-y divide-white/10 border border-hairline bg-void/60">
                {SOCIAL_LINKS.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target={link.url.startsWith('mailto:') ? undefined : '_blank'}
                    rel={link.url.startsWith('mailto:') ? undefined : 'noreferrer'}
                    className="flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-surface"
                  >
                    <div>
                      <p className="font-mono text-xs text-signal uppercase">{link.label}</p>
                      <p className="mt-0.5 font-mono text-sm text-ink-primary">{link.handle}</p>
                    </div>
                    <span className="font-mono text-xs text-ink-secondary">OPEN ↗</span>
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
