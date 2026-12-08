import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { orbitalSynth } from './audio/synthEngine';
import { ArchiveDrawer, type ArchiveTab } from './components/ArchiveDrawer';
import { CommandPalette } from './components/CommandPalette';
import { ConstellationStrip } from './components/ConstellationStrip';
import { EntryGate } from './components/EntryGate';
import { Lightbox, type LightboxMedia } from './components/Lightbox';
import { MobileStoryboard } from './components/MobileStoryboard';
import { ProjectDossier } from './components/ProjectDossier';
import { StationOverlay } from './components/StationOverlay';
import { TopHud } from './components/TopHud';
import {
  CERTIFICATES,
  FLAGSHIP_PROJECTS,
  getProjectByStation,
  STATIONS,
} from './data/portfolioData';
import { useViewportMode } from './hooks/useViewportMode';
import { OrbitalSceneEngine } from './three/OrbitalScene';

gsap.registerPlugin(ScrollTrigger);

export const App: React.FC = () => {
  const { isMobile, prefersReducedMotion } = useViewportMode();

  const [entered, setEntered] = useState(false);
  const [synthActive, setSynthActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeStation, setActiveStation] = useState(0);
  const [cameraPos, setCameraPos] = useState<[number, number, number]>(STATIONS[0].cameraPos);

  const [shatteredProjectId, setShatteredProjectId] = useState<string | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveTab, setArchiveTab] = useState<ArchiveTab>('experience');
  const [lightboxState, setLightboxState] = useState<{
    items: LightboxMedia[];
    index: number;
  } | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<OrbitalSceneEngine | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const lastStationRef = useRef<number>(0);

  const activeShatteredProject = useMemo(
    () => FLAGSHIP_PROJECTS.find((p) => p.id === shatteredProjectId) ?? null,
    [shatteredProjectId]
  );

  const openLightbox = useCallback((items: LightboxMedia[], index: number) => {
    orbitalSynth.playSubtleClick();
    setLightboxState({ items, index });
  }, []);

  const collapseShatter = useCallback(() => {
    setShatteredProjectId((prev) => {
      if (prev) {
        orbitalSynth.playShatterSweep(false);
      }
      return null;
    });
  }, []);

  const handleInspectProject = useCallback((projectId: string) => {
    if (!projectId) {
      collapseShatter();
      return;
    }
    setShatteredProjectId((prev) => {
      const next = prev === projectId ? null : projectId;
      orbitalSynth.playShatterSweep(next !== null);
      return next;
    });
  }, [collapseShatter]);

  const handleJumpToStation = useCallback(
    (stationIndex: number) => {
      const clamped = Math.min(STATIONS.length - 1, Math.max(0, stationIndex));
      collapseShatter();
      orbitalSynth.playStationTick(clamped);

      if (isMobile) {
        setActiveStation(clamped);
        setProgress(clamped / (STATIONS.length - 1));
        const el = document.getElementById(`station-${clamped}`);
        el?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        return;
      }

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const targetY = (clamped / (STATIONS.length - 1)) * maxScroll;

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
    [collapseShatter, isMobile, prefersReducedMotion]
  );

  const handleEnterExhibition = useCallback(() => {
    const active = orbitalSynth.init();
    setSynthActive(active);
    setEntered(true);
  }, []);

  const handleToggleSynth = useCallback(() => {
    const active = orbitalSynth.toggleMute();
    setSynthActive(active);
  }, []);

  const handleOpenArchive = useCallback((tab: ArchiveTab) => {
    orbitalSynth.playSubtleClick();
    setArchiveTab(tab);
    setArchiveOpen(true);
  }, []);

  // Sync shattered project state into Three.js engine
  useEffect(() => {
    sceneRef.current?.setShatteredProject(shatteredProjectId);
  }, [shatteredProjectId]);

  // Mount WebGL2 Three.js Scene + Lenis + GSAP ScrollTrigger on Desktop (>= 768px)
  useEffect(() => {
    if (isMobile || !canvasMountRef.current || !runwayRef.current) {
      return;
    }

    const engine = new OrbitalSceneEngine(
      canvasMountRef.current,
      {
        onProjectFocalClick: (projectId) => {
          if (!projectId) {
            collapseShatter();
            return;
          }
          const proj = FLAGSHIP_PROJECTS.find((p) => p.id === projectId);
          if (proj && lastStationRef.current !== proj.stationIndex) {
            handleJumpToStation(proj.stationIndex);
          }
          handleInspectProject(projectId);
        },
        onShatterScreenClick: (projectId, screenIndex) => {
          const proj = FLAGSHIP_PROJECTS.find((p) => p.id === projectId);
          if (!proj) return;
          openLightbox(
            proj.screens.map((s) => ({
              src: s.src,
              title: `${proj.title} — ${s.label}`,
              caption: proj.category,
            })),
            screenIndex
          );
        },
        onCertificateClick: (certId) => {
          const idx = CERTIFICATES.findIndex((c) => c.id === certId);
          if (idx < 0) return;
          openLightbox(
            CERTIFICATES.map((c) => ({
              src: c.image,
              title: `${c.title} — ${c.issuer}`,
              caption: `${c.date} · ${c.detail}`,
              verifyUrl: c.verifyUrl,
            })),
            idx
          );
        },
        onStagePhotoClick: (src, title, caption) => {
          openLightbox([{ src, title, caption }], 0);
        },
        onCameraTelemetry: (pos) => {
          setCameraPos(pos);
        },
      },
      prefersReducedMotion
    );
    sceneRef.current = engine;

    // Smooth scroll with Lenis synced to GSAP ScrollTrigger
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

        const nearest = Math.round(p * (STATIONS.length - 1));
        if (nearest !== lastStationRef.current) {
          lastStationRef.current = nearest;
          setActiveStation(nearest);
          orbitalSynth.playStationTick(nearest);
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
  }, [collapseShatter, handleInspectProject, handleJumpToStation, isMobile, openLightbox, prefersReducedMotion]);

  // Global keyboard shortcuts (CMD+K, ESC, ENTER, ArrowLeft/Right)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        orbitalSynth.playSubtleClick();
        setCmdOpen((prev) => !prev);
        return;
      }

      if (!entered) return;

      if (e.key === 'Escape') {
        if (lightboxState) {
          setLightboxState(null);
        } else if (cmdOpen) {
          setCmdOpen(false);
        } else if (archiveOpen) {
          setArchiveOpen(false);
        } else if (shatteredProjectId) {
          collapseShatter();
        }
        return;
      }

      // Skip navigation hotkeys if modal/input is open
      if (cmdOpen || archiveOpen || lightboxState) return;

      if (e.key === 'Enter') {
        const currentProj = getProjectByStation(activeStation);
        if (currentProj) {
          e.preventDefault();
          handleInspectProject(currentProj.id);
        }
      } else if (e.key === 'ArrowRight' && !shatteredProjectId) {
        if (activeStation < STATIONS.length - 1) {
          e.preventDefault();
          handleJumpToStation(activeStation + 1);
        }
      } else if (e.key === 'ArrowLeft' && !shatteredProjectId) {
        if (activeStation > 0) {
          e.preventDefault();
          handleJumpToStation(activeStation - 1);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeStation,
    archiveOpen,
    cmdOpen,
    collapseShatter,
    entered,
    handleInspectProject,
    handleJumpToStation,
    lightboxState,
    shatteredProjectId,
  ]);

  // Dispose AudioContext on page unload
  useEffect(() => {
    return () => {
      orbitalSynth.dispose();
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-void text-ink-primary">
      {!entered && <EntryGate onEnter={handleEnterExhibition} />}

      {/* Persistent Top HUD */}
      <TopHud
        activeStation={activeStation}
        cameraPos={cameraPos}
        synthActive={synthActive}
        onToggleSynth={handleToggleSynth}
        onOpenCommandPalette={() => {
          orbitalSynth.playSubtleClick();
          setCmdOpen(true);
        }}
        onJumpOrigin={() => handleJumpToStation(0)}
        isMobileMode={isMobile}
      />

      {isMobile ? (
        <MobileStoryboard
          onOpenLightbox={openLightbox}
          onPlayShatter={(expanding) => orbitalSynth.playShatterSweep(expanding)}
        />
      ) : (
        <>
          {/* Fixed Fullscreen WebGL2 Canvas */}
          <div
            ref={canvasMountRef}
            className="fixed inset-0 z-0 h-screen w-screen"
            aria-label="3D Orbital Constellation WebGL2 Exhibition"
          />

          {/* 700vh Scroll Runway driving CatmullRomCurve3 camera */}
          <div ref={runwayRef} className="pointer-events-none relative z-10 h-[700vh] w-full" />

          {/* Active Station Floating HUD Card */}
          <StationOverlay
            activeStation={activeStation}
            shatteredProjectId={shatteredProjectId}
            onInspectProject={handleInspectProject}
            onOpenArchive={handleOpenArchive}
            onJumpNext={() => handleJumpToStation(1)}
          />

          {/* Shatter Mode Architectural Dossier */}
          <ProjectDossier
            project={activeShatteredProject}
            onClose={collapseShatter}
            onSelectScreen={(projectId, screenIndex) => {
              const proj = FLAGSHIP_PROJECTS.find((p) => p.id === projectId);
              if (!proj) return;
              openLightbox(
                proj.screens.map((s) => ({
                  src: s.src,
                  title: `${proj.title} — ${s.label}`,
                  caption: proj.category,
                })),
                screenIndex
              );
            }}
          />
        </>
      )}

      {/* Persistent Bottom Constellation Jump Strip */}
      <ConstellationStrip
        activeStation={activeStation}
        progress={progress}
        onJumpToStation={handleJumpToStation}
      />

      {/* Station 06 Credentials, Experience & Archive Drawer */}
      <ArchiveDrawer
        isOpen={archiveOpen}
        activeTab={archiveTab}
        onChangeTab={setArchiveTab}
        onClose={() => setArchiveOpen(false)}
        onOpenLightbox={openLightbox}
      />

      {/* CMD+K Command Palette */}
      <CommandPalette
        isOpen={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onJumpToStation={handleJumpToStation}
        onInspectProject={handleInspectProject}
        onOpenArchive={handleOpenArchive}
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
