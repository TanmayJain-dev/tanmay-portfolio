import * as THREE from 'three';
import { getSuiteById, type ProjectSuite, type ThemeMode } from '../data/portfolioData';
import { AssetRegistry } from './assets/AssetRegistry';
import { CameraDirector, type CameraTargetPose } from './camera/CameraDirector';
import { CampusExterior } from './campus/CampusExterior';
import { LightingRig } from './campus/LightingRig';
import { CampusMaterialLibrary } from './campus/materials';
import { PresentationStudio } from './campus/PresentationStudio';

export type QualityTier = 'high' | 'balanced';

export interface CampusSceneCallbacks {
  onSuiteHover: (suite: ProjectSuite | null) => void;
  onSuiteEnter: (suiteId: string) => void;
  onSuiteScreenClick: (suiteId: string, screenIndex: number) => void;
  onCertificateClick: (certIndex: number) => void;
  onStagePhotoClick: (photoSrc: string) => void;
  onQualityAutoChanged?: (tier: QualityTier, avgRenderMs: number) => void;
  onPerformanceDegraded?: (avgRenderMs: number) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onAssetWarning?: (path: string) => void;
}

/**
 * Optional advisory hint only — never blocks 3D rendering before real startup measurement.
 */
export function detectInitialQualityHint(): QualityTier {
  if (typeof navigator === 'undefined') return 'high';
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (cores <= 2 || mem <= 4) {
    return 'balanced';
  }
  return 'high';
}

/**
 * Developer-only audit camera presets activated strictly via ?auditAngle=1..4.
 * Never rendered as visible UI controls in production.
 */
const AUDIT_CAMERA_PRESETS: Record<string, CameraTargetPose> = {
  '1': {
    position: new THREE.Vector3(27.5, 6.2, 31.0),
    lookAt: new THREE.Vector3(-1.2, 6.8, 0.5),
  },
  '2': {
    position: new THREE.Vector3(13.2, 5.2, 29.5),
    lookAt: new THREE.Vector3(1.6, 6.4, 5.0),
  },
  '3': {
    position: new THREE.Vector3(-24.0, 7.6, -20.5),
    lookAt: new THREE.Vector3(-1.5, 6.8, -1.5),
  },
  '4': {
    position: new THREE.Vector3(25.5, 22.8, 22.5),
    lookAt: new THREE.Vector3(1.2, 10.6, 0.8),
  },
};

export class CampusSceneEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: CampusSceneCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textureLoader: THREE.TextureLoader;

  private readonly assetRegistry: AssetRegistry;
  private readonly materials: CampusMaterialLibrary;
  private readonly lighting: LightingRig;
  private readonly campus: CampusExterior;
  private readonly studio: PresentationStudio;
  private readonly director: CameraDirector;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2(-99, -99);
  private readonly resizeObserver: ResizeObserver | null;

  private theme: ThemeMode;
  private qualityTier: QualityTier;
  private reducedMotion: boolean;
  private readonly isAuditMode: boolean;

  private activeSuiteId: string | null = null;
  private activeScreenIndex = 0;
  private hoveredSuiteId: string | null = null;
  private thresholdTimer: number | null = null;
  private inStudioRoom = false;

  // Real render frame-time sampling for Phase 7 adaptive quality
  private warmupFrames = 0;
  private readonly recentRenderMs: number[] = [];
  private highTierSlowStreak = 0;
  private balancedDegradedReported = false;

  // Pointer drag-peek tracking (prevents accidental clicks after drag)
  private pointerDown = false;
  private dragMovedPx = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private rafId = 0;
  private lastTime = 0;
  private dirtyFrames = 3;
  private readonly prevCamPos = new THREE.Vector3();
  private readonly prevCamQuat = new THREE.Quaternion();
  private contextLost = false;
  private disposed = false;

  constructor(
    container: HTMLElement,
    callbacks: CampusSceneCallbacks,
    initialTheme: ThemeMode,
    reducedMotion: boolean,
    initialQuality: QualityTier = detectInitialQualityHint()
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.theme = initialTheme;
    this.qualityTier = initialQuality;
    this.reducedMotion = reducedMotion;

    const params = new URLSearchParams(window.location.search);
    const angleParam = params.get('auditAngle');
    this.isAuditMode = Boolean(angleParam);
    const auditPreset =
      angleParam && AUDIT_CAMERA_PRESETS[angleParam] ? AUDIT_CAMERA_PRESETS[angleParam] : null;

    // Staged preflight: initialize the exact renderer required by the app cleanly
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: true,
    });

    const gl = this.renderer.getContext();
    if (!gl || gl.isContextLost()) {
      this.renderer.dispose();
      throw new Error('WebGL context could not be initialized cleanly.');
    }

    this.applyRendererQuality(initialQuality);
    this.renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    const baseFov = aspect < 1.0 ? 52 : aspect < 1.25 ? 46 : 42;
    this.camera = new THREE.PerspectiveCamera(baseFov, aspect, 0.2, 360);
    this.textureLoader = new THREE.TextureLoader();

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.assetRegistry = new AssetRegistry({
      renderer: this.renderer,
      qualityTier: initialQuality,
      onError: (err) => {
        // Pending manual Sketchfab downloads are expected and silently ignored
        if (!err.reason.includes('pending_manual_download')) {
          this.callbacks.onAssetWarning?.(err.id);
        }
      },
    });
    this.materials = new CampusMaterialLibrary(maxAnisotropy);
    this.materials.setTheme(initialTheme);
    this.lighting = new LightingRig(this.scene, this.renderer, initialTheme);
    this.campus = new CampusExterior(this.materials);
    this.studio = new PresentationStudio(
      this.materials,
      this.textureLoader,
      (path) => {
        this.callbacks.onAssetWarning?.(path);
      },
      () => this.requestFrames(8)
    );

    this.scene.add(this.campus.root);
    this.scene.add(this.studio.root);

    this.applySceneQuality(initialQuality);

    this.director = new CameraDirector(this.camera, auditPreset);
    this.director.setBaseFov(baseFov);

    window.addEventListener('resize', this.handleResize);
    this.resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => this.handleResize())
        : null;
    this.resizeObserver?.observe(this.container);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
    dom.addEventListener('click', this.handleClick);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);

    void this.bootstrapProgressiveAssets();

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public requestFrames(count = 3): void {
    this.dirtyFrames = Math.max(this.dirtyFrames, count);
  }

  private applyRendererQuality(tier: QualityTier): void {
    const rawDpr = window.devicePixelRatio || 1;
    const cap = tier === 'high' ? 1.5 : 1.0;
    this.renderer.setPixelRatio(Math.min(rawDpr, cap));
  }

  private async bootstrapProgressiveAssets(): Promise<void> {
    if (this.disposed) return;
    await this.assetRegistry.loadCriticalStage();
    if (this.disposed) return;

    this.materials.applyLoadedPbrSets(this.assetRegistry);
    this.lighting.applyHdriAssets(this.assetRegistry);
    this.campus.attachLoadedModels(this.assetRegistry);
    this.renderer.shadowMap.needsUpdate = true;
    this.requestFrames(6);

    await this.assetRegistry.loadDeferredStage();
    if (this.disposed) return;

    this.materials.applyLoadedPbrSets(this.assetRegistry);
    this.lighting.applyHdriAssets(this.assetRegistry);
    this.campus.attachLoadedModels(this.assetRegistry);
    this.renderer.shadowMap.needsUpdate = true;
    this.requestFrames(4);
  }

  private applySceneQuality(tier: QualityTier): void {
    this.assetRegistry.setQualityTier(tier);
    this.materials.setQualityTier(tier);
    this.lighting.setQualityTier(tier);
    this.studio.setQualityTier(tier);
  }

  public setQualityTier(tier: QualityTier): void {
    if (this.qualityTier === tier) return;
    this.qualityTier = tier;
    this.recentRenderMs.length = 0;
    this.highTierSlowStreak = 0;
    this.applyRendererQuality(tier);
    this.applySceneQuality(tier);
    this.handleResize();
    this.requestFrames(3);
  }

  public setTheme(theme: ThemeMode): void {
    if (this.theme === theme) return;
    this.theme = theme;
    this.materials.setTheme(theme);
    this.lighting.setTheme(theme);
    this.lighting.setJourneyProgress(this.director.getSmoothedProgress());
    this.requestFrames(4);
  }

  public setProgress(p: number): void {
    this.director.setProgress(p);
    this.requestFrames(3);
  }

  public setSuiteScreenIndex(index: number): void {
    this.activeScreenIndex = index;
    if (!this.activeSuiteId) return;
    const suite = getSuiteById(this.activeSuiteId);
    if (suite) {
      this.studio.setSuiteScreen(suite, index);
      this.requestFrames(3);
    }
  }

  public setActiveSuite(suiteId: string | null, screenIndex = 0): void {
    if (this.thresholdTimer !== null) {
      window.clearTimeout(this.thresholdTimer);
      this.thresholdTimer = null;
    }

    if (!suiteId) {
      this.activeSuiteId = null;
      this.inStudioRoom = false;
      this.studio.root.visible = false;
      this.campus.root.visible = true;
      this.director.setDestination(null);
      this.requestFrames(3);
      return;
    }

    const suite = getSuiteById(suiteId);
    if (!suite) {
      this.director.setDestination(null);
      this.requestFrames(3);
      return;
    }

    const switchingInsideStudio = this.inStudioRoom && this.activeSuiteId !== null;
    this.activeSuiteId = suiteId;
    this.activeScreenIndex = screenIndex;
    this.studio.setSuiteScreen(suite, screenIndex);

    const enterStudioRoom = () => {
      if (this.disposed || this.activeSuiteId !== suiteId) return;
      this.inStudioRoom = true;
      this.campus.root.visible = false;
      this.studio.root.visible = true;
      const studioPose = this.studio.getCameraPose();
      // Place camera slightly forward at doorway threshold then glide back into the theatre seating vantage
      if (!this.reducedMotion && !switchingInsideStudio) {
        this.camera.position.set(studioPose.position.x, studioPose.position.y, studioPose.position.z + 2.4);
      }
      this.director.setDestination(studioPose);
      this.requestFrames(3);
    };

    const anchor = this.campus.suiteAnchors.get(suiteId);
    if (switchingInsideStudio || this.reducedMotion || !anchor) {
      enterStudioRoom();
      return;
    }

    // Two-stage architectural threshold crossing: approach glazed bay -> enter physical presentation room
    const thresholdPos = anchor.worldPos.clone().addScaledVector(anchor.worldNormal, 3.2);
    thresholdPos.y += 0.12;
    this.director.setDestination({
      position: thresholdPos,
      lookAt: anchor.worldPos.clone(),
      fov: 40,
    });
    this.requestFrames(3);
    this.thresholdTimer = window.setTimeout(enterStudioRoom, 320);
  }

  private sampleFrameCost(renderMs: number): void {
    if (this.isAuditMode || this.reducedMotion) return;
    if (this.warmupFrames < 4) {
      this.warmupFrames += 1;
      return;
    }

    this.recentRenderMs.push(renderMs);
    if (this.recentRenderMs.length > 10) {
      this.recentRenderMs.shift();
    }
    if (this.recentRenderMs.length < 6) return;

    const avg =
      this.recentRenderMs.reduce((acc, v) => acc + v, 0) / this.recentRenderMs.length;

    if (this.qualityTier === 'high' && avg > 85) {
      this.highTierSlowStreak += 1;
      if (this.highTierSlowStreak >= 3) {
        this.setQualityTier('balanced');
        this.callbacks.onQualityAutoChanged?.('balanced', Math.round(avg));
      }
    } else if (this.qualityTier === 'balanced' && avg > 480 && !this.balancedDegradedReported) {
      this.balancedDegradedReported = true;
      this.callbacks.onPerformanceDegraded?.(Math.round(avg));
    } else {
      this.highTierSlowStreak = 0;
    }
  }

  private loop = (now: number): void => {
    if (this.disposed || this.contextLost) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.prevCamPos.copy(this.camera.position);
    this.prevCamQuat.copy(this.camera.quaternion);

    this.director.update(this.camera, dt, this.reducedMotion);

    const moved =
      this.prevCamPos.distanceToSquared(this.camera.position) > 1e-7 ||
      1 - Math.abs(this.prevCamQuat.dot(this.camera.quaternion)) > 1e-7;

    if (moved) {
      this.dirtyFrames = Math.max(this.dirtyFrames, 2);
    }

    if (this.dirtyFrames > 0) {
      this.dirtyFrames -= 1;
      if (!this.inStudioRoom) {
        this.lighting.setJourneyProgress(this.director.getSmoothedProgress());
      }
      const t0 = performance.now();
      this.renderer.render(this.scene, this.camera);
      const renderMs = performance.now() - t0;
      this.sampleFrameCost(renderMs);
    }

    if (!this.disposed && !this.contextLost) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;
    const baseFov = aspect < 1.0 ? 52 : aspect < 1.25 ? 46 : 42;
    this.director.setBaseFov(baseFov);
    this.camera.aspect = aspect;
    if (!this.inStudioRoom) {
      this.camera.fov = baseFov;
    }
    this.camera.updateProjectionMatrix();
    this.applyRendererQuality(this.qualityTier);
    this.renderer.setSize(width, height);
    this.requestFrames(3);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || this.activeSuiteId) return;
    this.pointerDown = true;
    this.dragMovedPx = 0;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.director.setDragging(true);
  };

  private handlePointerUp = (): void => {
    if (!this.pointerDown) return;
    this.pointerDown = false;
    this.director.setDragging(false);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointer.set(ndcX, ndcY);
    this.director.setPointerNdc(ndcX, ndcY);
    this.requestFrames(3);

    if (this.pointerDown && !this.activeSuiteId) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.dragMovedPx += Math.hypot(dx, dy);
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.director.applyDragDelta(dx / Math.max(1, rect.width), dy / Math.max(1, rect.height));
      this.renderer.domElement.style.cursor = 'grabbing';
      return;
    }

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets = this.inStudioRoom ? [this.studio.screenInteractable] : this.campus.interactables;
    const hits = this.raycaster.intersectObjects(targets, false);
    const hit = hits[0];
    this.renderer.domElement.style.cursor = hit ? 'pointer' : 'default';

    if (this.inStudioRoom) return;

    const data = hit?.object.userData as { type?: string; suiteId?: string } | undefined;
    const nextHoverId = data?.type === 'suite-window' && data.suiteId ? data.suiteId : null;

    if (nextHoverId !== this.hoveredSuiteId) {
      this.hoveredSuiteId = nextHoverId;
      const suite = nextHoverId ? this.campus.suiteAnchors.get(nextHoverId)?.suite ?? null : null;
      this.callbacks.onSuiteHover(suite);
    }
  };

  private handlePointerLeave = (): void => {
    this.pointer.set(-99, -99);
    this.director.clearPointer();
    if (this.pointerDown) {
      this.pointerDown = false;
      this.director.setDragging(false);
    }
    this.renderer.domElement.style.cursor = 'default';
    if (this.hoveredSuiteId) {
      this.hoveredSuiteId = null;
      this.callbacks.onSuiteHover(null);
    }
  };

  private handleClick = (e: MouseEvent): void => {
    if (this.dragMovedPx > 6) {
      this.dragMovedPx = 0;
      return;
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    const clickNdc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    this.raycaster.setFromCamera(clickNdc, this.camera);
    const targets = this.inStudioRoom ? [this.studio.screenInteractable] : this.campus.interactables;
    const hits = this.raycaster.intersectObjects(targets, false);
    const hit = hits[0];
    if (!hit) return;

    const data = hit.object.userData as { type?: string; suiteId?: string };
    if (data.type === 'studio-screen' && this.activeSuiteId) {
      this.callbacks.onSuiteScreenClick(this.activeSuiteId, this.activeScreenIndex);
    } else if (data.type === 'suite-window' && data.suiteId) {
      this.callbacks.onSuiteEnter(data.suiteId);
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    cancelAnimationFrame(this.rafId);
    this.callbacks.onContextLost?.();
  };

  private handleContextRestored = (): void => {
    if (this.disposed) return;
    this.contextLost = false;
    this.lighting.handleContextRestored();
    this.handleResize();
    this.callbacks.onContextRestored?.();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  };

  public dispose(): void {
    this.disposed = true;
    if (this.thresholdTimer !== null) {
      window.clearTimeout(this.thresholdTimer);
      this.thresholdTimer = null;
    }
    cancelAnimationFrame(this.rafId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.resizeObserver?.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);
    dom.removeEventListener('click', this.handleClick);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene.remove(this.campus.root);
    this.scene.remove(this.studio.root);
    this.campus.dispose();
    this.studio.dispose();
    this.lighting.dispose();
    this.materials.dispose();
    this.assetRegistry.dispose();
    this.renderer.dispose();

    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
