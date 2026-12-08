import React from 'react';

interface WebGLStatusBannerProps {
  webglError: string | null;
  contextLost: boolean;
  perfNotice: string | null;
  onRetry3D: () => void;
  onSwitchTo2D: () => void;
  onDismissNotice: () => void;
}

/**
 * Phase 7 Graceful Graphics Fallback & Advisory Banner:
 * Never shows a blank error screen; offers clear Fast Read 2D & Retry paths.
 */
export const WebGLStatusBanner: React.FC<WebGLStatusBannerProps> = ({
  webglError,
  contextLost,
  perfNotice,
  onRetry3D,
  onSwitchTo2D,
  onDismissNotice,
}) => {
  if (webglError || contextLost) {
    return (
      <div
        role="alert"
        className="fixed inset-0 z-30 flex items-center justify-center bg-void/95 p-6 backdrop-blur-md"
      >
        <div className="glass-panel max-w-lg p-6 shadow-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-signal">
            Graphics Context Notice
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold text-ink-primary">
            {contextLost ? '3D graphics context paused' : 'Unable to initialize 3D view'}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
            {webglError ??
              'The browser temporarily paused WebGL rendering. All projects, screenshots, architecture notes, resume, and certificates remain immediately available in Fast Read 2D.'}
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onSwitchTo2D}
              className="bg-signal px-4 py-2 font-mono text-xs font-medium text-signalInk hover:opacity-90"
            >
              Open Fast Read 2D →
            </button>
            <button
              type="button"
              onClick={onRetry3D}
              className="border border-hairline px-4 py-2 font-mono text-xs text-ink-primary hover:border-signal"
            >
              Retry 3D View
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!perfNotice) return null;

  return (
    <aside
      aria-label="Performance notice"
      className="fixed right-5 top-16 z-30 max-w-sm"
    >
      <div className="glass-panel flex items-start justify-between gap-3 p-3.5 text-xs shadow-lg">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-telemetry">
            Adaptive Graphics
          </p>
          <p className="mt-1 leading-relaxed text-ink-secondary">{perfNotice}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onSwitchTo2D}
              className="bg-signal px-2.5 py-1 font-mono text-[11px] font-medium text-signalInk"
            >
              Fast Read 2D
            </button>
            <button
              type="button"
              onClick={onDismissNotice}
              className="border border-hairline px-2.5 py-1 font-mono text-[11px] text-ink-secondary hover:text-ink-primary"
            >
              Continue 3D
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
