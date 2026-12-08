import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FLAGSHIP_PROJECTS, SOCIAL_LINKS, STATIONS } from '../data/portfolioData';
import { type ArchiveTab } from './ArchiveDrawer';

interface CommandItem {
  id: string;
  group: 'ORBITAL STATIONS' | 'INSPECT & SHATTER' | 'ARCHIVE & CREDENTIALS' | 'DIRECT CHANNELS';
  label: string;
  meta: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpToStation: (index: number) => void;
  onInspectProject: (projectId: string) => void;
  onOpenArchive: (tab: ArchiveTab) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onJumpToStation,
  onInspectProject,
  onOpenArchive,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const stationItems: CommandItem[] = STATIONS.map((s) => ({
      id: `station-${s.code}`,
      group: 'ORBITAL STATIONS',
      label: `${s.code} // ${s.title}`,
      meta: `Jump to t=${s.t.toFixed(2)}`,
      action: () => {
        onJumpToStation(s.index);
        onClose();
      },
    }));

    const inspectItems: CommandItem[] = FLAGSHIP_PROJECTS.map((p) => ({
      id: `inspect-${p.id}`,
      group: 'INSPECT & SHATTER',
      label: `Shatter Ring: ${p.title}`,
      meta: `${p.screens.length} screens`,
      action: () => {
        onJumpToStation(p.stationIndex);
        onInspectProject(p.id);
        onClose();
      },
    }));

    const archiveItems: CommandItem[] = [
      {
        id: 'archive-exp',
        group: 'ARCHIVE & CREDENTIALS',
        label: 'Verified Internships & Stage Proof',
        meta: 'Coding Blocks · 1M1B IBM',
        action: () => {
          onOpenArchive('experience');
          onClose();
        },
      },
      {
        id: 'archive-certs',
        group: 'ARCHIVE & CREDENTIALS',
        label: 'Certificates Gallery (CS50x, IITB C++, Infinity Hacks)',
        meta: '4 Verified',
        action: () => {
          onOpenArchive('certs');
          onClose();
        },
      },
      {
        id: 'archive-lab',
        group: 'ARCHIVE & CREDENTIALS',
        label: 'Tier-2 Engineering Lab & Hackathon Archive',
        meta: '9 Projects',
        action: () => {
          onOpenArchive('archive');
          onClose();
        },
      },
    ];

    const socialItems: CommandItem[] = SOCIAL_LINKS.map((link) => ({
      id: `social-${link.label}`,
      group: 'DIRECT CHANNELS',
      label: link.label,
      meta: link.handle,
      action: () => {
        window.open(link.url, link.url.startsWith('mailto:') ? '_self' : '_blank', 'noreferrer');
        onClose();
      },
    }));

    return [...stationItems, ...inspectItems, ...archiveItems, ...socialItems];
  }, [onClose, onInspectProject, onJumpToStation, onOpenArchive]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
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
      setSelectedIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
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
      aria-label="Command Palette"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-void/80 px-4 pt-[12vh] backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="obsidian-panel w-full max-w-xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3.5">
          <span className="font-mono text-xs text-signal">&gt;_</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to station, shatter project, certs, GitHub, email..."
            className="w-full bg-transparent font-mono text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none"
          />
          <kbd className="border border-hairline px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 font-mono text-xs text-ink-secondary">
              No matching station or channel.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const showHeader = idx === 0 || filtered[idx - 1].group !== item.group;
              const isSelected = idx === selectedIndex;
              return (
                <React.Fragment key={item.id}>
                  {showHeader && (
                    <p className="px-4 pb-1 pt-3 font-mono text-[10px] tracking-[0.14em] text-ink-secondary/70 uppercase">
                      {item.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.action}
                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left font-mono text-xs transition-colors ${
                      isSelected
                        ? 'bg-signal/15 text-ink-primary border-l-2 border-signal'
                        : 'text-ink-secondary hover:text-ink-primary border-l-2 border-transparent'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-[11px] text-ink-secondary/80 tabular-nums">
                      {item.meta}
                    </span>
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
