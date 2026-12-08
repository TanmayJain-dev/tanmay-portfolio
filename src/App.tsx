import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { archSynth } from './audio/synthEngine';
import { ArchiveDrawer, type ArchiveTab } from './components/ArchiveDrawer';
import { ArrivalOverlay } from './components/ArrivalOverlay';
import { CommandPalette } from './components/CommandPalette';
import { FastReadBento } from './components/FastReadBento';
import { FlightSuitePill } from './components/FlightSuitePill';
import { Lightbox, type LightboxMedia } from './components/Lightbox';
import { SuiteCaseStudyBar } from './components/SuiteCaseStudyBar';
import { TopHud } from './components/TopHud';
import { WebGLStatusBanner } from './components/WebGLStatusBanner';
import { WingNavRail } from './components/WingNavRail';
import {
  CERTIFICATES,
  getSuiteById,
  PROFILE,
  WING_STOPS,
  type ProjectSuite,
  type ThemeMode,
  type ViewMode,
  type WingId,
} from './data/portfolioData';
import { useViewportMode } from './hooks/useViewportMode';
import {
  CampusSceneEngine,
  detectInitialQualityHint,
  type QualityTier,
} from './three/CampusSceneEngine';
import { wingFromProgress } from './three/camera/waypoints';

gsap.registerPlugin(ScrollTrigger);

interface NavHistoryState {
  wing: WingId;
  suiteId: string | null;
}

function isAuditQueryActive(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('auditAngle');
}

function resolveInitialQuality(): QualityTier {
  if (typeof window !== 'undefined') {
    const q = new URLSearchParams(window.location.search).get('quality');
    if (q === 'balanced' || q === 'high') return q;
  }
  return detectInitialQualityHint();
}

export const App: React.FC = () => {
  const { isMobile, prefersReducedMotion } = useViewportMode();

  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [qualityTier, setQualityTier] = useState<QualityTier>(() => resolveInitialQuality());
  const [synthActive, setSynthActive] = useState(false);

  const [progress, setProgress] = useState(0);
  const [activeWing, setActiveWing] = useState<WingId>('arrival');
  const [hoveredSuite, setHoveredSuite] = useState<ProjectSuite | null>(null);
  const [activeSuiteId, setActiveSuiteId] = useState<string | null>(null);
  const [activeScreenIndex, setActiveScreenIndex] = useState(0);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [perfNotice, setPerfNotice] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState(0);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveTab, setArchiveTab] = useState<ArchiveTab>('experience');
  const [lightboxState, setLightboxState] = useState<{
    items: LightboxMedia[];
    index: number;
  } | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<CampusSceneEngine | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const lastWingRef = useRef<WingId>('arrival');
  const activeSuiteRef = useRef<string | null>(null);
  const isPoppingRef = useRef(false);

  const is2DActive = isMobile || viewMode === '2d';
  const activeSuite = useMemo(() => getSuiteById(activeSuiteId) ?? null, [activeSuiteId]);

  useEffect(() => {
    activeSuiteRef.current = activeSuiteId;
  }, [activeSuiteId]);

  const scrollToWingTarget = useCallback(
    (wingId: WingId, immediate = false) => {
      const stop = WING_STOPS.find((w) => w.id === wingId);
      if (!stop) return;

      lastWingRef.current = wingId;
      setActiveWing(wingId);
      setProgress(stop.scrollTarget);
      sceneRef.current?.setProgress(stop.scrollTarget);

      if (is2DActive) {
        const el = document.getElementById(`bento-${wingId}`);
        el?.scrollIntoView({ behavior: prefersReducedMotion || immediate ? 'auto' : 'smooth' });
        return;
      }

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const targetY = stop.scrollTarget * maxScroll;

      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, {
          immediate: immediate || prefersReducedMotion,
          duration: immediate || prefersReducedMotion ? 0.01 : 1.05,
          easing: (x: number) => 1 - Math.pow(1 - x, 3),
        });
      } else {
        window.scrollTo({
          top: targetY,
          behavior: immediate || prefersReducedMotion ? 'auto' : 'smooth',
        });
      }
    },
    [is2DActive, prefersReducedMotion]
  );

  const pushNavHistory = useCallback((state: NavHistoryState) => {
    if (isPoppingRef.current || isAuditQueryActive() || typeof window === 'undefined') return;
    const current = window.history.state as NavHistoryState | null;
    if (current && current.wing === state.wing && current.suiteId === state.suiteId) {
      return;
    }
    const hash = state.suiteId ? `#suite=${state.suiteId}` : `#wing=${state.wing}`;
    window.history.pushState(state, '', hash);
  }, []);

  // Sync Dual Theme to DOM + Three.js engine
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#141F32' : '#F4F0E7');
    }
    sceneRef.current?.setTheme(theme);
  }, [theme]);

  // Sync Quality Tier into Three.js engine
  useEffect(() => {
    sceneRef.current?.setQualityTier(qualityTier);
  }, [qualityTier]);

  // Sync active suite into Three.js engine + pause scroll rail while inside Presentation Studio
  useEffect(() => {
    sceneRef.current?.setActiveSuite(activeSuiteId, 0);
    setActiveScreenIndex(0);
    if (lenisRef.current) {
      if (activeSuiteId) {
        lenisRef.current.stop();
      } else {
        lenisRef.current.start();
      }
    }
  }, [activeSuiteId]);

  const handleSelectScreenIndex = useCallback((index: number) => {
    archSynth.playSubtleClick();
    setActiveScreenIndex(index);
    sceneRef.current?.setSuiteScreenIndex(index);
  }, []);

  const openLightbox = useCallback((items: LightboxMedia[], index: number) => {
    archSynth.playSubtleClick();
    setLightboxState({ items, index });
  }, []);

  const exitSuite = useCallback(
    (pushHistory = true) => {
      setActiveSuiteId((prev) => {
        if (!prev) return null;
        archSynth.playSuiteTransition(false);
        if (pushHistory) {
          pushNavHistory({ wing: lastWingRef.current, suiteId: null });
        }
        return null;
      });
    },
    [pushNavHistory]
  );

  const enterSuite = useCallback(
    (suiteId: string, pushHistory = true) => {
      const suite = getSuiteById(suiteId);
      if (!suite) return;

      if (is2DActive) {
        scrollToWingTarget(suite.wing, false);
        return;
      }

      if (lastWingRef.current !== suite.wing) {
        if (lenisRef.current) lenisRef.current.start();
        scrollToWingTarget(suite.wing, true);
      }

      if (activeSuiteRef.current !== suiteId) {
        setActiveSuiteId(suiteId);
        setActiveScreenIndex(0);
        archSynth.playSuiteTransition(true);
        if (pushHistory) {
          pushNavHistory({ wing: suite.wing, suiteId });
        }
      }
    },
    [is2DActive, pushNavHistory, scrollToWingTarget]
  );

  const handleJumpWing = useCallback(
    (wingId: WingId, pushHistory = true) => {
      const stop = WING_STOPS.find((w) => w.id === wingId);
      if (!stop) return;

      const wasInSuite = Boolean(activeSuiteRef.current);
      if (wasInSuite) {
        setActiveSuiteId(null);
        archSynth.playSuiteTransition(false);
        if (lenisRef.current) lenisRef.current.start();
      }

      const wingIdx = WING_STOPS.findIndex((w) => w.id === wingId);
      archSynth.playWingTick(Math.max(0, wingIdx));
      scrollToWingTarget(wingId, false);

      if (pushHistory) {
        pushNavHistory({ wing: wingId, suiteId: null });
      }
    },
    [pushNavHistory, scrollToWingTarget]
  );

  // Browser Back / Forward navigation support
  useEffect(() => {
    if (isAuditQueryActive()) return;

    if (!window.history.state) {
      window.history.replaceState(
        { wing: 'arrival', suiteId: null } as NavHistoryState,
        '',
        window.location.hash || '#wing=arrival'
      );
    }

    const onPopState = (e: PopStateEvent) => {
      const st = (e.state as NavHistoryState | null) ?? { wing: 'arrival', suiteId: null };
      isPoppingRef.current = true;
      try {
        if (st.suiteId) {
          enterSuite(st.suiteId, false);
        } else {
          exitSuite(false);
          if (lenisRef.current) lenisRef.current.start();
          scrollToWingTarget(st.wing ?? 'arrival', false);
        }
      } finally {
        isPoppingRef.current = false;
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [enterSuite, exitSuite, scrollToWingTarget]);

  const handleToggleTheme = useCallback(() => {
    archSynth.playSubtleClick();
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleSynth = useCallback(() => {
    const active = archSynth.toggle();
    setSynthActive(active);
  }, []);

  const handleOpenArchive = useCallback((tab: ArchiveTab) => {
    archSynth.playSubtleClick();
    setArchiveTab(tab);
    setArchiveOpen(true);
  }, []);

  const handleChangeViewMode = useCallback(
    (mode: ViewMode) => {
      if (mode === viewMode) return;
      archSynth.playSubtleClick();
      setActiveSuiteId(null);
      setHoveredSuite(null);
      setPerfNotice(null);
      setViewMode(mode);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [viewMode]
  );

  const handleRetry3D = useCallback(() => {
    setWebglError(null);
    setContextLost(false);
    setPerfNotice(null);
    setViewMode('3d');
    setRetrySeed((s) => s + 1);
  }, []);

  // Mount WebGL2 Campus Engine + Lenis + GSAP ScrollTrigger in 3D mode with staged capability guards
  useEffect(() => {
    if (is2DActive || !canvasMountRef.current || !runwayRef.current) {
      return;
    }

    const stageProofGallery: LightboxMedia[] = [
      PROFILE.flankLeft,
      PROFILE.flankRight,
      ...PROFILE.additionalStagePhotos,
    ].map((p) => ({
      src: p.src,
      title: p.title,
      caption: p.caption,
    }));

    const certGallery: LightboxMedia[] = CERTIFICATES.map((c) => ({
      src: c.image,
      title: `${c.title} — ${c.issuer}`,
      caption: `${c.date} · ${c.detail}`,
      verifyUrl: c.verifyUrl,
    }));

    let engine: CampusSceneEngine;
    try {
      setWebglError(null);
      engine = new CampusSceneEngine(
        canvasMountRef.current,
        {
          onSuiteHover: (suite) => setHoveredSuite(suite),
          onSuiteEnter: (suiteId) => enterSuite(suiteId),
          onSuiteScreenClick: (suiteId, screenIndex) => {
            const suite = getSuiteById(suiteId);
            if (!suite || suite.screens.length === 0) return;
            openLightbox(
              suite.screens.map((s) => ({
                src: s.src,
                title: `${suite.title} — ${s.label}`,
                caption: suite.category,
              })),
              screenIndex
            );
          },
          onCertificateClick: (certIndex) => {
            openLightbox(certGallery, certIndex);
          },
          onStagePhotoClick: (src) => {
            const idx = Math.max(
              0,
              stageProofGallery.findIndex((item) => item.src === src)
            );
            openLightbox(stageProofGallery, idx);
          },
          onQualityAutoChanged: (tier) => {
            setQualityTier(tier);
            setPerfNotice(
              'Switched 3D rendering to Balanced mode automatically to preserve responsiveness.'
            );
          },
          onPerformanceDegraded: () => {
            setPerfNotice(
              'Hardware rendering appears strained. Fast Read 2D displays every project and screenshot cleanly.'
            );
          },
          onContextLost: () => {
            setContextLost(true);
          },
          onContextRestored: () => {
            setContextLost(false);
          },
          onAssetWarning: () => {
            setPerfNotice((prev) =>
              prev ??
              'An optional project slide image could not load in 3D; project notes and links remain available.'
            );
          },
        },
        theme,
        prefersReducedMotion,
        qualityTier
      );
      sceneRef.current = engine;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'WebGL graphics initialization failed on this device or browser.';
      setWebglError(msg);
      return;
    }

    const lenis = new Lenis({
      lerp: prefersReducedMotion ? 1 : 0.085,
      smoothWheel: !prefersReducedMotion,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const trigger = ScrollTrigger.create({
      trigger: runwayRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        if (activeSuiteRef.current) return;
        const p = self.progress;
        engine.setProgress(p);
        setProgress(p);

        const nextWing = wingFromProgress(p);
        if (nextWing !== lastWingRef.current) {
          lastWingRef.current = nextWing;
          setActiveWing(nextWing);
          const idx = WING_STOPS.findIndex((w) => w.id === nextWing);
          archSynth.playWingTick(Math.max(0, idx));
        }
      },
    });

    return () => {
      trigger.kill();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      engine.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enterSuite, is2DActive, openLightbox, prefersReducedMotion, retrySeed]);

  // Global keyboard shortcuts: ⌘K, ESC, ENTER, ArrowLeft/ArrowRight inside Studio
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        archSynth.playSubtleClick();
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        if (lightboxState) {
          setLightboxState(null);
        } else if (paletteOpen) {
          setPaletteOpen(false);
        } else if (archiveOpen) {
          setArchiveOpen(false);
        } else if (activeSuiteId) {
          exitSuite();
        }
        return;
      }

      if (paletteOpen || archiveOpen || lightboxState || is2DActive) return;

      if (activeSuiteId && activeSuite && activeSuite.screens.length > 1) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleSelectScreenIndex((activeScreenIndex + 1) % activeSuite.screens.length);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handleSelectScreenIndex(
            (activeScreenIndex - 1 + activeSuite.screens.length) % activeSuite.screens.length
          );
          return;
        }
      }

      if (e.key === 'Enter' && !activeSuiteId) {
        const target =
          hoveredSuite ??
          getSuiteById(WING_STOPS.find((w) => w.id === activeWing)?.featuredSuiteId ?? null);
        if (target) {
          e.preventDefault();
          enterSuite(target.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeScreenIndex,
    activeSuite,
    activeSuiteId,
    activeWing,
    archiveOpen,
    enterSuite,
    exitSuite,
    handleSelectScreenIndex,
    hoveredSuite,
    is2DActive,
    lightboxState,
    paletteOpen,
  ]);

  useEffect(() => {
    return () => {
      archSynth.dispose();
    };
  }, []);

  const hideArrivalForAudit =
    typeof window !== 'undefined' &&
    ['2', '3', '4'].includes(new URLSearchParams(window.location.search).get('auditAngle') ?? '');

  return (
    <div className="relative min-h-screen bg-void text-ink-primary">
      <TopHud
        viewMode={is2DActive ? '2d' : '3d'}
        theme={theme}
        qualityTier={qualityTier}
        synthActive={synthActive}
        isMobile={isMobile}
        onChangeViewMode={handleChangeViewMode}
        onChangeQualityTier={(tier) => {
          archSynth.playSubtleClick();
          setQualityTier(tier);
          setPerfNotice(null);
        }}
        onToggleTheme={handleToggleTheme}
        onToggleSynth={handleToggleSynth}
        onOpenPalette={() => {
          archSynth.playSubtleClick();
          setPaletteOpen(true);
        }}
        onBrandClick={() => handleJumpWing('arrival')}
      />

      {is2DActive ? (
        <FastReadBento
          theme={theme}
          onActiveWingChange={(wing, p) => {
            lastWingRef.current = wing;
            setActiveWing(wing);
            setProgress(p);
          }}
          onOpenLightbox={openLightbox}
        />
      ) : (
        <>
          <div
            ref={canvasMountRef}
            className="fixed inset-0 z-0 h-screen w-screen"
            aria-label="Tanmay Jain 3D Architectural Campus"
          />

          <div ref={runwayRef} className="pointer-events-none relative z-10 h-[720vh] w-full" />

          <ArrivalOverlay
            visible={activeWing === 'arrival' && !activeSuiteId && !hideArrivalForAudit}
            onLaunchFlight={() => handleJumpWing('north')}
            onSwitchTo2D={() => handleChangeViewMode('2d')}
          />

          <FlightSuitePill
            activeWing={activeWing}
            hoveredSuite={hoveredSuite}
            activeSuiteId={activeSuiteId}
            onEnterSuite={(id) => enterSuite(id)}
            onOpenArchive={handleOpenArchive}
            onReturnArrival={() => handleJumpWing('arrival')}
          />

          <SuiteCaseStudyBar
            suite={activeSuite}
            activeScreenIndex={activeScreenIndex}
            prefersReducedMotion={prefersReducedMotion}
            onExitSuite={() => exitSuite()}
            onSelectScreenIndex={handleSelectScreenIndex}
            onOpenScreenLightbox={(idx) => {
              if (!activeSuite || activeSuite.screens.length === 0) return;
              openLightbox(
                activeSuite.screens.map((s) => ({
                  src: s.src,
                  title: `${activeSuite.title} — ${s.label}`,
                  caption: activeSuite.category,
                })),
                idx
              );
            }}
          />

          <WebGLStatusBanner
            webglError={webglError}
            contextLost={contextLost}
            perfNotice={perfNotice}
            onRetry3D={handleRetry3D}
            onSwitchTo2D={() => handleChangeViewMode('2d')}
            onDismissNotice={() => setPerfNotice(null)}
          />
        </>
      )}

      <WingNavRail
        activeWing={activeWing}
        activeSuiteTitle={activeSuite?.title ?? null}
        progress={progress}
        onJumpWing={(w) => handleJumpWing(w)}
        onExitSuite={() => exitSuite()}
      />

      <ArchiveDrawer
        isOpen={archiveOpen}
        activeTab={archiveTab}
        onChangeTab={setArchiveTab}
        onClose={() => setArchiveOpen(false)}
        onOpenLightbox={openLightbox}
        onEnterSuite={(id) => enterSuite(id)}
      />

      <CommandPalette
        isOpen={paletteOpen}
        viewMode={is2DActive ? '2d' : '3d'}
        theme={theme}
        onClose={() => setPaletteOpen(false)}
        onJumpWing={(w) => handleJumpWing(w)}
        onEnterSuite={(id) => enterSuite(id)}
        onOpenArchive={handleOpenArchive}
        onToggleViewMode={() => handleChangeViewMode(viewMode === '3d' ? '2d' : '3d')}
        onToggleTheme={handleToggleTheme}
      />

      {lightboxState && (
        <Lightbox
          items={lightboxState.items}
          activeIndex={lightboxState.index}
          onChangeIndex={(idx) =>
            setLightboxState((prev) => (prev ? { ...prev, index: idx } : null))
          }
          onClose={() => setLightboxState(null)}
        />
      )}
    </div>
  );
};

export default App;
