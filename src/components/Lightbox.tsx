import React, { useEffect } from 'react';

export interface LightboxMedia {
  src: string;
  title: string;
  caption?: string;
  verifyUrl?: string;
}

interface LightboxProps {
  items: LightboxMedia[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}

export const Lightbox: React.FC<LightboxProps> = ({
  items,
  activeIndex,
  onChangeIndex,
  onClose,
}) => {
  const current = items[activeIndex];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        onChangeIndex((activeIndex + 1) % items.length);
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length, onChangeIndex, onClose]);

  if (!current) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-void/92 p-4 sm:p-8 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="obsidian-panel relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-hairline px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span className="text-signal">
              {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
            </span>
            <span className="text-ink-primary">{current.title}</span>
          </div>
          <div className="flex items-center gap-2">
            {current.verifyUrl && (
              <a
                href={current.verifyUrl}
                target="_blank"
                rel="noreferrer"
                className="border border-signal/70 px-2.5 py-1 font-mono text-[11px] text-ink-primary hover:bg-signal hover:text-void transition-colors"
              >
                VERIFY CREDENTIAL ↗
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="border border-hairline px-2.5 py-1 font-mono text-xs text-ink-secondary hover:border-signal hover:text-ink-primary"
            >
              ESC
            </button>
          </div>
        </div>

        <div className="relative flex flex-1 items-center justify-center bg-black/50 p-3 sm:p-5 overflow-auto">
          <img
            src={current.src}
            alt={current.title}
            className="max-h-[72vh] max-w-full object-contain"
          />

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
                className="obsidian-panel absolute left-3 top-1/2 -translate-y-1/2 px-3 py-2 font-mono text-xs text-ink-primary hover:border-signal"
                aria-label="Previous image"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
                className="obsidian-panel absolute right-3 top-1/2 -translate-y-1/2 px-3 py-2 font-mono text-xs text-ink-primary hover:border-signal"
                aria-label="Next image"
              >
                →
              </button>
            </>
          )}
        </div>

        {current.caption && (
          <div className="border-t border-hairline px-4 py-3 sm:px-5">
            <p className="font-mono text-xs text-ink-secondary">{current.caption}</p>
          </div>
        )}
      </div>
    </div>
  );
};
