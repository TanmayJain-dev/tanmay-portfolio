import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import {
  ASSET_MANIFEST,
  getManifestByStage,
  getManifestEntry,
  type AssetStage,
  type GlbAssetEntry,
  type HdriAssetEntry,
  type ManifestAsset,
  type PbrAssetEntry,
} from './assetManifest';

export type RegistryQualityTier = 'high' | 'balanced';

export interface LoadedPbrSet {
  id: string;
  color: THREE.Texture;
  normal?: THREE.Texture;
  roughness?: THREE.Texture;
  metalness?: THREE.Texture;
}

export interface LoadedHdriAsset {
  id: string;
  envMap: THREE.Texture;
  renderTarget: THREE.WebGLRenderTarget;
}

export interface StageProgressEvent {
  stage: AssetStage;
  loaded: number;
  total: number;
  failed: number;
  ratio: number;
  lastAssetId: string;
}

export interface AssetErrorRecord {
  id: string;
  reason: string;
  timestamp: number;
}

export interface AssetRegistryOptions {
  renderer: THREE.WebGLRenderer;
  qualityTier?: RegistryQualityTier;
  dracoDecoderPath?: string;
  onError?: (err: AssetErrorRecord) => void;
}

/**
 * Two-stage Three.js Asset Registry & Loader Pipeline:
 * - Integrates GLTFLoader + self-hosted DRACOLoader + RGBELoader + TextureLoader.
 * - Supports critical-path Stage 1 loading followed by idle/deferred Stage 2 streaming.
 * - Deduplicates concurrent loads via in-flight promise caching.
 * - Isolates all network/decode errors so missing or corrupt assets never crash the scene.
 * - Respects older integrated GPU budgets (capped anisotropy, safe PMREM cleanup, full disposal).
 */
export class AssetRegistry {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly gltfLoader: GLTFLoader;
  private readonly dracoLoader: DRACOLoader;
  private readonly rgbeLoader: RGBELoader;
  private readonly textureLoader: THREE.TextureLoader;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly onError?: (err: AssetErrorRecord) => void;

  private qualityTier: RegistryQualityTier;
  private disposed = false;

  // Resolved caches
  private readonly glbCache = new Map<string, GLTF>();
  private readonly hdriCache = new Map<string, LoadedHdriAsset>();
  private readonly pbrCache = new Map<string, LoadedPbrSet>();

  // In-flight deduplication caches
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private readonly errors = new Map<string, AssetErrorRecord>();

  constructor(options: AssetRegistryOptions) {
    this.renderer = options.renderer;
    this.qualityTier = options.qualityTier ?? 'balanced';
    this.onError = options.onError;

    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(options.dracoDecoderPath ?? '/draco/');
    this.dracoLoader.setDecoderConfig({ type: 'wasm' });

    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    this.rgbeLoader = new RGBELoader();
    this.rgbeLoader.setDataType(THREE.HalfFloatType);

    this.textureLoader = new THREE.TextureLoader();

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
  }

  public setQualityTier(tier: RegistryQualityTier): void {
    this.qualityTier = tier;
    const targetAniso = this.getAnisotropyCap();
    for (const set of this.pbrCache.values()) {
      set.color.anisotropy = targetAniso;
      if (set.normal) set.normal.anisotropy = targetAniso;
      if (set.roughness) set.roughness.anisotropy = targetAniso;
      if (set.metalness) set.metalness.anisotropy = targetAniso;
    }
  }

  private getAnisotropyCap(): number {
    const maxSupported = this.renderer.capabilities.getMaxAnisotropy();
    const desired = this.qualityTier === 'high' ? 4 : 2;
    return Math.max(1, Math.min(desired, maxSupported));
  }

  private recordError(id: string, err: unknown): null {
    const reason = err instanceof Error ? err.message : String(err);
    const record: AssetErrorRecord = { id, reason, timestamp: Date.now() };
    this.errors.set(id, record);
    this.onError?.(record);
    return null;
  }

  public getErrors(): AssetErrorRecord[] {
    return Array.from(this.errors.values());
  }

  public isLoaded(id: string): boolean {
    return this.glbCache.has(id) || this.hdriCache.has(id) || this.pbrCache.has(id);
  }

  /**
   * Loads a single manifest asset by ID with in-flight deduplication and crash-safe error handling.
   * Returns `null` if the asset is missing, pending manual download, or fails to load/decode.
   */
  public async loadAsset(id: string): Promise<GLTF | LoadedHdriAsset | LoadedPbrSet | null> {
    if (this.disposed) return null;

    if (this.glbCache.has(id)) return this.glbCache.get(id)!;
    if (this.hdriCache.has(id)) return this.hdriCache.get(id)!;
    if (this.pbrCache.has(id)) return this.pbrCache.get(id)!;

    const existing = this.inFlight.get(id);
    if (existing) {
      return (await existing) as GLTF | LoadedHdriAsset | LoadedPbrSet | null;
    }

    const entry = getManifestEntry(id);
    if (!entry) {
      return this.recordError(id, `Asset ID "${id}" not found in ASSET_MANIFEST.`);
    }
    if (entry.availability !== 'ready') {
      return this.recordError(id, `Asset "${id}" is marked "${entry.availability}" and skipped.`);
    }

    const promise = this.dispatchLoad(entry).finally(() => {
      this.inFlight.delete(id);
    });
    this.inFlight.set(id, promise);
    return await promise;
  }

  private async dispatchLoad(
    entry: ManifestAsset
  ): Promise<GLTF | LoadedHdriAsset | LoadedPbrSet | null> {
    try {
      if (entry.kind === 'glb') return await this.loadGlbInternal(entry);
      if (entry.kind === 'hdri') return await this.loadHdriInternal(entry);
      return await this.loadPbrInternal(entry);
    } catch (err) {
      return this.recordError(entry.id, err);
    }
  }

  private async loadGlbInternal(entry: GlbAssetEntry): Promise<GLTF | null> {
    const gltf = await this.gltfLoader.loadAsync(entry.url);
    if (this.disposed) {
      this.disposeObjectTree(gltf.scene);
      return null;
    }
    const aniso = this.getAnisotropyCap();
    gltf.scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && 'map' in m && m.map instanceof THREE.Texture) {
          m.map.anisotropy = aniso;
        }
      }
    });
    this.glbCache.set(entry.id, gltf);
    return gltf;
  }

  private async loadHdriInternal(entry: HdriAssetEntry): Promise<LoadedHdriAsset | null> {
    const rawTex = await this.rgbeLoader.loadAsync(entry.url);
    if (this.disposed) {
      rawTex.dispose();
      return null;
    }
    rawTex.mapping = THREE.EquirectangularReflectionMapping;
    const renderTarget = this.pmremGenerator.fromEquirectangular(rawTex);
    rawTex.dispose();

    const loaded: LoadedHdriAsset = {
      id: entry.id,
      envMap: renderTarget.texture,
      renderTarget,
    };
    this.hdriCache.set(entry.id, loaded);
    return loaded;
  }

  private async loadPbrInternal(entry: PbrAssetEntry): Promise<LoadedPbrSet | null> {
    const aniso = this.getAnisotropyCap();
    const loadTex = async (filename: string, isSRGB: boolean): Promise<THREE.Texture> => {
      const tex = await this.textureLoader.loadAsync(`${entry.baseUrl}/${filename}`);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = aniso;
      tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return tex;
    };

    const [color, normal, roughness, metalness] = await Promise.all([
      loadTex(entry.maps.color, true),
      entry.maps.normal ? loadTex(entry.maps.normal, false) : Promise.resolve(undefined),
      entry.maps.roughness ? loadTex(entry.maps.roughness, false) : Promise.resolve(undefined),
      entry.maps.metalness ? loadTex(entry.maps.metalness, false) : Promise.resolve(undefined),
    ]);

    if (this.disposed) {
      color.dispose();
      normal?.dispose();
      roughness?.dispose();
      metalness?.dispose();
      return null;
    }

    const set: LoadedPbrSet = { id: entry.id, color, normal, roughness, metalness };
    this.pbrCache.set(entry.id, set);
    return set;
  }

  /**
   * Stage 1 (Critical Path) or Stage 2 (Deferred) batch loader with progress telemetry.
   * Never throws: individual asset failures are recorded and reported without aborting the batch.
   */
  public async loadStage(
    stage: AssetStage,
    onProgress?: (event: StageProgressEvent) => void
  ): Promise<{ loadedIds: string[]; failedIds: string[] }> {
    const entries = getManifestByStage(stage, true);
    const total = entries.length;
    const loadedIds: string[] = [];
    const failedIds: string[] = [];

    if (total === 0) {
      return { loadedIds, failedIds };
    }

    // Load with bounded concurrency (3) to avoid saturating low-memory GPU upload queues
    const concurrency = this.qualityTier === 'high' ? 3 : 2;
    let cursor = 0;

    const worker = async () => {
      while (cursor < entries.length && !this.disposed) {
        const entry = entries[cursor++];
        const res = await this.loadAsset(entry.id);
        if (res) loadedIds.push(entry.id);
        else failedIds.push(entry.id);

        onProgress?.({
          stage,
          loaded: loadedIds.length,
          total,
          failed: failedIds.length,
          ratio: (loadedIds.length + failedIds.length) / total,
          lastAssetId: entry.id,
        });
      }
    };

    await Promise.all(Array.from({ length: Math.min(concurrency, total) }, () => worker()));
    return { loadedIds, failedIds };
  }

  public loadCriticalStage(onProgress?: (event: StageProgressEvent) => void) {
    return this.loadStage('critical', onProgress);
  }

  /**
   * Schedules Stage 2 deferred assets during browser idle time so initial rendering stays smooth.
   */
  public loadDeferredStage(
    onProgress?: (event: StageProgressEvent) => void
  ): Promise<{ loadedIds: string[]; failedIds: string[] }> {
    return new Promise((resolve) => {
      const start = () => {
        if (this.disposed) {
          resolve({ loadedIds: [], failedIds: [] });
          return;
        }
        void this.loadStage('deferred', onProgress).then(resolve);
      };

      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
          start,
          { timeout: 1500 }
        );
      } else {
        setTimeout(start, 120);
      }
    });
  }

  public getModel(id: string): GLTF | undefined {
    return this.glbCache.get(id);
  }

  /**
   * Clones a cached GLB scene safely for multi-placement while sharing underlying GPU geometries & materials.
   */
  public cloneModelScene(id: string): THREE.Group | null {
    const gltf = this.glbCache.get(id);
    if (!gltf) return null;
    return gltf.scene.clone(true);
  }

  public getHdri(id: string): LoadedHdriAsset | undefined {
    return this.hdriCache.get(id);
  }

  public getPbrSet(id: string): LoadedPbrSet | undefined {
    return this.pbrCache.get(id);
  }

  public getSummary() {
    return {
      manifestTotal: ASSET_MANIFEST.length,
      readyInManifest: ASSET_MANIFEST.filter((a) => a.availability === 'ready').length,
      loadedGlbs: this.glbCache.size,
      loadedHdris: this.hdriCache.size,
      loadedPbrSets: this.pbrCache.size,
      errorCount: this.errors.size,
    };
  }

  private disposeObjectTree(root: THREE.Object3D): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();

    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj.geometry) geometries.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        materials.add(mat);
        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture) {
            textures.add(value);
          }
        }
      }
    });

    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
    geometries.forEach((g) => g.dispose());
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    for (const gltf of this.glbCache.values()) {
      this.disposeObjectTree(gltf.scene);
    }
    this.glbCache.clear();

    for (const hdri of this.hdriCache.values()) {
      hdri.renderTarget.dispose();
    }
    this.hdriCache.clear();

    for (const set of this.pbrCache.values()) {
      set.color.dispose();
      set.normal?.dispose();
      set.roughness?.dispose();
      set.metalness?.dispose();
    }
    this.pbrCache.clear();

    this.inFlight.clear();
    this.pmremGenerator.dispose();
    this.dracoLoader.dispose();
  }
}
