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
import { WingNavRail } from './components/WingNavRail';
import {
  CERTIFICATES,
  getSuiteById,
  PROFILE,
  PROJECT_SUITES,
  WING_STOPS,
  type ProjectSuite,
  type ThemeMode,
  type ViewMode,
  type WingId,
} from './data/portfolioData';
import { useViewportMode } from './hooks/useViewportMode';
import { SocietyCubeSceneEngine } from './three/SocietyCubeScene';

gsap.registerPlugin(ScrollTrigger);

function wingFromProgress(p: number): WingId {
  if (p < 0.22) return 'arrival';
  if (p < 0.36) return 'north';
  if (p < 0.51) return 'east';
  if (p < 0.66) return 'south';
  if (p < 0.78) return 'west';
  return 'rooftop';
}

export const App: React.FC = () => {
  const { isMobile, prefersReducedMotion } = useViewportMode();

  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [synthActive, setSynthActive] = useState(false);

  const [progress, setProgress] = useState(0);
  const [activeWing, setActiveWing] = useState<WingId>('arrival');
  const [hoveredSuite, setHoveredSuite] = useState<ProjectSuite | null>(null);
  const [activeSuiteId, setActiveSuiteId] = useState<string | null>(null);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveTab, setArchiveTab] = useState<ArchiveTab>('experience');
  const [lightboxState, setLightboxState] = useState<{
    items: LightboxMedia[];
    index: number;
  } | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SocietyCubeSceneEngine | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const lastWingRef = useRef<WingId>('arrival');

  const is2DActive = isMobile || viewMode === '2d';

  const activeSuite = useMemo(() => getSuiteById(activeSuiteId) ?? null, [activeSuiteId]);

  // Sync Dual Theme to DOM + Three.js engine
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#060C24' : '#DCE5EE');
    }
    sceneRef.current?.setTheme(theme);
  }, [theme]);

  // Sync active suite into Three.js engine
  useEffect(() => {
    sceneRef.current?.setActiveSuite(activeSuiteId);
  }, [activeSuiteId]);

  const openLightbox = useCallback((items: LightboxMedia[], index: number) => {
    archSynth.playSubtleClick();
    setLightboxState({ items, index });
  }, []);

  const exitSuite = useCallback(() => {
    setActiveSuiteId((prev) => {
      if (prev) archSynth.playSuiteTransition(false);
      return null;
    });
  }, []);

  const enterSuite = useCallback(
    (suiteId: string) => {
      const suite = getSuiteById(suiteId);
      if (!suite) return;

      if (is2DActive) {
        const el = document.getElementById(`bento-${suite.wing}`);
        el?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        return;
      }

      setActiveSuiteId(suiteId);
      archSynth.playSuiteTransition(true);
    },
    [is2DActive, prefersReducedMotion]
  );

  const handleJumpWing = useCallback(
    (wingId: WingId) => {
      const stop = WING_STOPS.find((w) => w.id === wingId);
      if (!stop) return;

      exitSuite();
      const wingIdx = WING_STOPS.findIndex((w) => w.id === wingId);
      archSynth.playWingTick(Math.max(0, wingIdx));

      if (is2DActive) {
        setActiveWing(wingId);
        setProgress(stop.scrollTarget);
        const el = document.getElementById(`bento-${wingId}`);
        el?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        return;
      }

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const targetY = stop.scrollTarget * maxScroll;

      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, {
          duration: prefersReducedMotion ? 0.01 : 1.15,
          easing: (x: number) => 1 - Math.pow(1 - x, 3),
        });
      } else {
        window.scrollTo({
          top: targetY,
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
      }
    },
    [exitSuite, is2DActive, prefersReducedMotion]
  );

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
      setViewMode(mode);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [viewMode]
  );

  // Mount WebGL2 3-Chapter Society Cube Engine + Lenis + GSAP ScrollTrigger in 3D World mode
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

    const engine = new SocietyCubeSceneEngine(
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
      },
      theme,
      prefersReducedMotion
    );
    sceneRef.current = engine;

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
    // Note: theme changes are pushed live via engine.setTheme(theme) without recreating WebGL context
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enterSuite, is2DActive, openLightbox, prefersReducedMotion]);

  // Global keyboard shortcuts: ⌘K, ESC, ENTER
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
    activeSuiteId,
    activeWing,
    archiveOpen,
    enterSuite,
    exitSuite,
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

  return (
    <div className="relative min-h-screen bg-void text-ink-primary">
      {/* Sticky Frosted Top HUD — Opens immediately onto Chapter 1 (Zero Entry Gate) */}
      <TopHud
        viewMode={is2DActive ? '2d' : '3d'}
        theme={theme}
        synthActive={synthActive}
        isMobile={isMobile}
        onChangeViewMode={handleChangeViewMode}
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
            setActiveWing(wing);
            setProgress(p);
          }}
          onOpenLightbox={openLightbox}
        />
      ) : (
        <>
          {/* Fullscreen WebGL2 3-Chapter Architectural Exhibition */}
          <div
            ref={canvasMountRef}
            className="fixed inset-0 z-0 h-screen w-screen"
            aria-label="Tanmay Jain 3D Architectural Exhibition"
          />

          {/* 720vh Scroll Runway */}
          <div ref={runwayRef} className="pointer-events-none relative z-10 h-[720vh] w-full" />

          {/* Chapter 1: Left Editorial Column (Zero overlap with right-shifted pedestals) */}
          <ArrivalOverlay
            visible={activeWing === 'arrival' && !activeSuiteId}
            onLaunchFlight={() => handleJumpWing('north')}
            onSwitchTo2D={() => handleChangeViewMode('2d')}
          />

          {/* Chapter 2 Minimal Floating Suite Pill / Chapter 3 Rooftop Controls */}
          <FlightSuitePill
            activeWing={activeWing}
            hoveredSuite={hoveredSuite}
            activeSuiteId={activeSuiteId}
            onEnterSuite={enterSuite}
            onOpenArchive={handleOpenArchive}
          />

          {/* Docked Case Study Bar underneath Fanned Suite Screens */}
          <SuiteCaseStudyBar
            suite={activeSuite}
            onExitSuite={exitSuite}
            onSelectScreen={(suiteId, screenIndex) => {
              const suite = PROJECT_SUITES.find((s) => s.id === suiteId);
              if (!suite || suite.screens.length === 0) return;
              openLightbox(
                suite.screens.map((s) => ({
                  src: s.src,
                  title: `${suite.title} — ${s.label}`,
                  caption: suite.category,
                })),
                screenIndex
              );
            }}
          />
        </>
      )}

      {/* Persistent Bottom Wing Navigation Rail */}
      <WingNavRail activeWing={activeWing} progress={progress} onJumpWing={handleJumpWing} />

      {/* Chapter 3 Rooftop Archive Drawer */}
      <ArchiveDrawer
        isOpen={archiveOpen}
        activeTab={archiveTab}
        onChangeTab={setArchiveTab}
        onClose={() => setArchiveOpen(false)}
        onOpenLightbox={openLightbox}
        onEnterSuite={enterSuite}
      />

      {/* ⌘K / Index Command Palette */}
      <CommandPalette
        isOpen={paletteOpen}
        viewMode={is2DActive ? '2d' : '3d'}
        theme={theme}
        onClose={() => setPaletteOpen(false)}
        onJumpWing={handleJumpWing}
        onEnterSuite={enterSuite}
        onOpenArchive={handleOpenArchive}
        onToggleViewMode={() => handleChangeViewMode(viewMode === '3d' ? '2d' : '3d')}
        onToggleTheme={handleToggleTheme}
      />

      {/* Full-Resolution Media Lightbox */}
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
