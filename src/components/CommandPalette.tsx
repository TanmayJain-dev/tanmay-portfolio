import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PROFILE,
  PROJECT_SUITES,
  SOCIAL_LINKS,
  WING_STOPS,
  type ThemeMode,
  type ViewMode,
  type WingId,
} from '../data/portfolioData';
import { type ArchiveTab } from './ArchiveDrawer';

interface CommandItem {
  id: string;
  group: 'Wings' | 'Project Suites (14)' | 'Credentials & Controls' | 'Direct Channels';
  label: string;
  meta: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  viewMode: ViewMode;
  theme: ThemeMode;
  onClose: () => void;
  onJumpWing: (wing: WingId) => void;
  onEnterSuite: (suiteId: string) => void;
  onOpenArchive: (tab: ArchiveTab) => void;
  onToggleViewMode: () => void;
  onToggleTheme: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  viewMode,
  theme,
  onClose,
  onJumpWing,
  onEnterSuite,
  onOpenArchive,
  onToggleViewMode,
  onToggleTheme,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const wings: CommandItem[] = WING_STOPS.map((w) => ({
      id: `wing-${w.id}`,
      group: 'Wings',
      label: w.label,
      meta: `Chapter ${w.chapter}`,
      action: () => {
        onJumpWing(w.id);
        onClose();
      },
    }));

    const suites: CommandItem[] = PROJECT_SUITES.map((s) => ({
      id: `suite-${s.id}`,
      group: 'Project Suites (14)',
      label: s.title,
      meta: `${s.wingLabel} · ${s.tier === 'flagship' ? 'Flagship' : 'Lab'}`,
      action: () => {
        onEnterSuite(s.id);
        onClose();
      },
    }));

    const controls: CommandItem[] = [
      {
        id: 'ctrl-view',
        group: 'Credentials & Controls',
        label: viewMode === '3d' ? 'Switch to Fast Read 2D Bento' : 'Switch to 3D World',
        meta: 'View Mode',
        action: () => {
          onToggleViewMode();
          onClose();
        },
      },
      {
        id: 'ctrl-theme',
        group: 'Credentials & Controls',
        label: theme === 'dark' ? 'Switch to Light Daylight Theme' : 'Switch to Dark Klein Theme',
        meta: 'Theme',
        action: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'ctrl-certs',
        group: 'Credentials & Controls',
        label: 'Verified Credentials (6 Certificates)',
        meta: 'Rooftop Crown',
        action: () => {
          onOpenArchive('certs');
          onClose();
        },
      },
      {
        id: 'ctrl-resume',
        group: 'Credentials & Controls',
        label: 'Download Resume PDF',
        meta: 'PDF',
        action: () => {
          window.open(PROFILE.resumePdf, '_blank', 'noreferrer');
          onClose();
        },
      },
    ];

    const socials: CommandItem[] = SOCIAL_LINKS.map((l) => ({
      id: `social-${l.label}`,
      group: 'Direct Channels',
      label: l.label,
      meta: l.handle,
      action: () => {
        window.open(l.url, l.url.startsWith('mailto:') ? '_self' : '_blank', 'noreferrer');
        onClose();
      },
    }));

    return [...wings, ...suites, ...controls, ...socials];
  }, [
    onClose,
    onEnterSuite,
    onJumpWing,
    onOpenArchive,
    onToggleTheme,
    onToggleViewMode,
    theme,
    viewMode,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.meta.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((p) => (filtered.length > 0 ? (p + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((p) =>
        filtered.length > 0 ? (p - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].action();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio Index and Command Palette"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-void/75 px-4 pt-[12vh] backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="glass-panel w-full max-w-xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <span className="font-mono text-xs text-signal">/</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to wing, project suite, credentials, Resume PDF..."
            className="w-full bg-transparent font-mono text-sm text-ink-primary placeholder:text-ink-secondary/65 focus:outline-none"
          />
          <kbd className="border border-hairline px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 font-mono text-xs text-ink-secondary">No matches found.</p>
          ) : (
            filtered.map((item, idx) => {
              const showHeader = idx === 0 || filtered[idx - 1].group !== item.group;
              const isSelected = idx === selectedIndex;
              return (
                <React.Fragment key={item.id}>
                  {showHeader && (
                    <p className="px-4 pb-1 pt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-telemetry">
                      {item.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.action}
                    className={`flex w-full items-center justify-between border-l-2 px-4 py-2 text-left font-mono text-xs transition-colors ${
                      isSelected
                        ? 'border-signal bg-signal/15 text-ink-primary'
                        : 'border-transparent text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-[11px] text-ink-secondary/80">{item.meta}</span>
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
