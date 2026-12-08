import * as THREE from 'three';
import { type ProjectSuite } from '../../data/portfolioData';
import { CampusMaterialLibrary } from './materials';

const BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    // vUv.y = 1 near projector lens (top of cone), 0 near wide projection end
    float distFade = pow(clamp(vUv.y, 0.0, 1.0), 1.35);
    vec3 V = normalize(vViewPos);
    float edgeSoft = pow(abs(dot(normalize(vNormalView), V)), 1.45);
    float alpha = distFade * edgeSoft * uIntensity;
    gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.16));
  }
`;

export const STUDIO_ORIGIN = new THREE.Vector3(0, -48, 0);

function createFallbackSlideTexture(suite: ProjectSuite): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#17263D';
  ctx.fillRect(0, 0, 1280, 720);

  // Subtle architectural frame
  ctx.strokeStyle = 'rgba(217, 200, 174, 0.32)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, 1184, 624);

  ctx.fillStyle = '#E9785B';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(`${suite.wingLabel.toUpperCase()}  ·  ENGINEERING SYSTEM`, 84, 112);

  ctx.fillStyle = '#F4F0E7';
  ctx.font = '600 54px "Space Grotesk", sans-serif';
  ctx.fillText(suite.title, 84, 186);

  ctx.fillStyle = '#D9C8AE';
  ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(suite.category, 84, 232);

  ctx.strokeStyle = 'rgba(121, 212, 208, 0.35)';
  ctx.beginPath();
  ctx.moveTo(84, 272);
  ctx.lineTo(1196, 272);
  ctx.stroke();

  ctx.fillStyle = '#79D4D0';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('VERIFIED ARCHITECTURE PIPELINE', 84, 326);

  ctx.fillStyle = '#F4F0E7';
  ctx.font = '400 22px "JetBrains Mono", monospace';
  suite.pipeline.slice(0, 4).forEach((step, i) => {
    ctx.fillText(`${String(i + 1).padStart(2, '0')}  →  ${step}`, 84, 376 + i * 44);
  });

  ctx.fillStyle = '#D9C8AE';
  ctx.font = '400 18px "JetBrains Mono", monospace';
  suite.metrics.slice(0, 2).forEach((m, i) => {
    ctx.fillText(`• ${m}`, 84, 576 + i * 32);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Reusable physical architectural Project Presentation Studio (Phase 5).
 * Houses a believable stone/timber theatre room, ceiling projector + subtle volumetric beam,
 * physically framed 16:9 projection screen, and studio seating/greenery.
 */
export class PresentationStudio {
  public readonly root = new THREE.Group();
  public readonly screenInteractable: THREE.Mesh;

  private readonly mats: CampusMaterialLibrary;
  private readonly textureLoader: THREE.TextureLoader;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly textureCache = new Map<string, THREE.Texture>();
  private readonly unitBoxGeo: THREE.BoxGeometry;

  private readonly screenMat: THREE.MeshBasicMaterial;
  private readonly beamMat: THREE.ShaderMaterial;
  private readonly studioLight: THREE.PointLight;
  private readonly stageSpot: THREE.PointLight;
  private fallbackTexture: THREE.Texture | null = null;
  private currentLoadToken = 0;

  constructor(
    mats: CampusMaterialLibrary,
    textureLoader: THREE.TextureLoader,
    onAssetError?: (path: string) => void,
    onScreenReady?: () => void
  ) {
    this.mats = mats;
    this.textureLoader = textureLoader;
    this.onAssetError = onAssetError;
    this.onScreenReady = onScreenReady;

    this.root.name = 'ProjectPresentationStudio';
    this.root.position.copy(STUDIO_ORIGIN);
    this.root.visible = false;

    this.unitBoxGeo = this.trackGeo(new THREE.BoxGeometry(1, 1, 1));

    const W = 15.2;
    const H = 5.0;
    const D = 14.4;

    const stoneWall = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#B5A690'),
        roughness: 0.86,
        metalness: 0.04,
      })
    );
    const screenRecessWall = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#232933'),
        roughness: 0.78,
        metalness: 0.12,
      })
    );

    // 1. Structural enclosure: Honed stone floor, matte architectural stone walls, coffered acoustic timber ceiling
    this.addBox(W, 0.24, D, 0, -0.12, 0, this.mats.interiorFloor, false, true);
    this.addBox(W, 0.2, D, 0, H + 0.1, 0, this.mats.timber, false, true);
    this.addBox(W, H, 0.3, 0, H / 2, -D / 2, stoneWall, false, true);
    this.addBox(9.2, 4.75, 0.14, 0, 2.55, -D / 2 + 0.22, screenRecessWall, false, true);
    this.addBox(W, H, 0.3, 0, H / 2, D / 2, stoneWall, false, true);
    this.addBox(0.3, H, D, -W / 2, H / 2, 0, stoneWall, false, true);
    this.addBox(0.3, H, D, W / 2, H / 2, 0, stoneWall, false, true);

    // Timber acoustic wall panelling & bronze pilasters on side walls
    for (const side of [-1, 1]) {
      this.addBox(0.14, H - 0.5, D * 0.76, side * (W / 2 - 0.2), H / 2, -0.4, this.mats.timber, false, true);
      for (let p = -2; p <= 2; p++) {
        this.addBox(0.24, H, 0.22, side * (W / 2 - 0.22), H / 2, p * 2.6, this.mats.bronze, false, true);
      }
      // Subtle warm vertical cove strips illuminating side acoustic timber
      this.addBox(0.08, 0.04, D * 0.78, side * (W / 2 - 0.34), 0.06, -0.4, this.mats.warmLightFixture, false, false);
      this.addBox(0.08, 0.04, D * 0.78, side * (W / 2 - 0.36), H - 0.12, -0.4, this.mats.warmLightFixture, false, false);
    }

    // Timber coffered ceiling strips + recessed linear architectural tracks
    for (let z = -5.8; z <= 5.6; z += 1.25) {
      this.addBox(W - 1.2, 0.11, 0.2, 0, H - 0.07, z, this.mats.timber, false, true);
    }
    for (const tx of [-3.9, 3.9]) {
      this.addBox(0.14, 0.08, D - 2.0, tx, H - 0.05, 0, this.mats.bronze, false, false);
      this.addBox(0.06, 0.03, D - 2.4, tx, H - 0.09, 0, this.mats.warmLightFixture, false, false);
    }

    // 2. Stepped Limestone Projection Dais (z = -6.0) with warm step light
    this.addBox(11.4, 0.26, 2.2, 0, 0.13, -5.8, this.mats.limestone, false, true);
    this.addBox(10.8, 0.04, 0.08, 0, 0.05, -4.69, this.mats.warmLightFixture, false, false);

    // 3. Large Physically Framed 16:9 Projection Screen (7.0m x 3.94m)
    const screenW = 7.0;
    const screenH = 3.94;
    const screenY = 2.62;
    const screenZ = -6.64;

    // Charcoal-bronze outer bezel frame + screen backing
    this.addBox(screenW + 0.32, screenH + 0.32, 0.14, 0, screenY, screenZ - 0.06, this.mats.bronze, false, true);
    this.addBox(screenW + 0.12, screenH + 0.12, 0.08, 0, screenY, screenZ - 0.01, stoneWall, false, false);

    this.screenMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
      })
    );
    const screenMesh = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(screenW, screenH)),
      this.screenMat
    );
    screenMesh.position.set(0, screenY, screenZ + 0.045);
    screenMesh.userData = { type: 'studio-screen' };
    this.root.add(screenMesh);
    this.screenInteractable = screenMesh;

    // 4. Ceiling-Mounted Architectural Projector + Subtle Volumetric Beam (framed cleanly in top view)
    const projY = 4.32;
    const projZ = 0.55;
    // Ceiling mount pole & plate
    this.addBox(0.32, 0.05, 0.32, 0, H - 0.04, projZ, this.mats.bronze, false, false);
    this.addBox(0.08, H - projY, 0.08, 0, (H + projY) / 2, projZ, this.mats.bronze, false, false);
    // Projector housing + lens collar + illuminated lens
    this.addBox(0.82, 0.26, 0.62, 0, projY, projZ, this.mats.bronze, false, false);
    this.addBox(0.22, 0.16, 0.18, 0, projY - 0.02, projZ - 0.36, this.mats.interiorFurnitureDark, false, false);
    const lensMat = this.trackMat(
      new THREE.MeshBasicMaterial({ color: '#E8F1FF' })
    );
    const lensMesh = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 16)), lensMat);
    lensMesh.rotation.x = Math.PI / 2;
    lensMesh.position.set(0, projY - 0.02, projZ - 0.45);
    this.root.add(lensMesh);

    // Subtle volumetric projection light beam tapering from projector lens (z = 0.1) to screen plane (z = -6.5)
    const beamStart = new THREE.Vector3(0, projY - 0.02, projZ - 0.46);
    const beamEnd = new THREE.Vector3(0, screenY, screenZ + 0.1);
    const beamDir = beamEnd.clone().sub(beamStart);
    const beamLen = beamDir.length();
    const beamMid = beamStart.clone().addScaledVector(beamDir, 0.5);

    const beamGeo = this.trackGeo(new THREE.CylinderGeometry(0.11, 2.35, beamLen, 28, 1, true));
    this.beamMat = this.trackMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#DCE9FF') },
          uIntensity: { value: 0.15 },
        },
        vertexShader: BEAM_VERT,
        fragmentShader: BEAM_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );
    const beamMesh = new THREE.Mesh(beamGeo, this.beamMat);
    beamMesh.position.copy(beamMid);
    beamMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), beamDir.clone().normalize());
    this.root.add(beamMesh);

    // 5. Restrained Foreground Lounge Grouping & Flanking Plants for Real Scale
    this.addBox(6.8, 0.03, 3.2, 0, 0.02, -0.4, this.mats.interiorRug, false, true);
    for (const px of [-2.45, -1.35, 1.35, 2.45]) {
      this.addBox(0.88, 0.42, 0.88, px, 0.22, -0.1, this.mats.interiorFurnitureDark, false, true);
    }
    this.addBox(1.5, 0.3, 0.9, 0, 0.16, -0.3, this.mats.limestone, false, true);

    // Flanking terracotta/stone planters at screen edges
    for (const px of [-4.65, 4.65]) {
      this.addBox(0.75, 0.56, 0.75, px, 0.54, -5.8, this.mats.limestoneDark, false, true);
      const shrubGeo = this.trackGeo(new THREE.PlaneGeometry(0.88, 0.85));
      for (let r = 0; r < 3; r++) {
        const card = new THREE.Mesh(shrubGeo, this.mats.foliageCard);
        card.position.set(px, 1.1, -5.8);
        card.rotation.y = (r * Math.PI) / 3;
        this.root.add(card);
      }
    }

    // 6. Dedicated neutral-warm studio illumination
    this.studioLight = new THREE.PointLight('#FFF3E0', 1.65, 24, 1.2);
    this.studioLight.position.set(0, 4.2, 1.2);
    this.root.add(this.studioLight);

    this.stageSpot = new THREE.PointLight('#FFECD2', 1.15, 16, 1.3);
    this.stageSpot.position.set(0, 4.1, -4.4);
    this.root.add(this.stageSpot);
  }

  private readonly onAssetError?: (path: string) => void;
  private readonly onScreenReady?: () => void;

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private addBox(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = false,
    receiveShadow = true
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.unitBoxGeo, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    this.root.add(mesh);
    return mesh;
  }

  public getCameraPose(): { position: THREE.Vector3; lookAt: THREE.Vector3; fov: number } {
    return {
      position: new THREE.Vector3(STUDIO_ORIGIN.x, STUDIO_ORIGIN.y + 2.2, STUDIO_ORIGIN.z + 5.75),
      lookAt: new THREE.Vector3(STUDIO_ORIGIN.x, STUDIO_ORIGIN.y + 2.62, STUDIO_ORIGIN.z - 6.5),
      fov: 52,
    };
  }

  public setSuiteScreen(suite: ProjectSuite, screenIndex: number): void {
    const screen = suite.screens[screenIndex] ?? suite.screens[0];
    this.currentLoadToken += 1;
    const token = this.currentLoadToken;

    if (!screen) {
      this.fallbackTexture?.dispose();
      this.fallbackTexture = createFallbackSlideTexture(suite);
      this.screenMat.map = this.fallbackTexture;
      this.screenMat.needsUpdate = true;
      return;
    }

    const cached = this.textureCache.get(screen.src);
    if (cached) {
      this.screenMat.map = cached;
      this.screenMat.needsUpdate = true;
      return;
    }

    // Display crisp architectural slide while real .webp screen decodes
    this.fallbackTexture?.dispose();
    this.fallbackTexture = createFallbackSlideTexture(suite);
    this.screenMat.map = this.fallbackTexture;
    this.screenMat.needsUpdate = true;

    this.textureLoader.load(
      screen.src,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        this.textureCache.set(screen.src, tex);
        if (this.currentLoadToken === token) {
          this.screenMat.map = tex;
          this.screenMat.needsUpdate = true;
          this.onScreenReady?.();
        }
      },
      undefined,
      () => {
        this.onAssetError?.(screen.src);
      }
    );
  }

  public setQualityTier(tier: 'high' | 'balanced'): void {
    this.beamMat.uniforms.uIntensity.value = tier === 'high' ? 0.12 : 0.08;
    this.stageSpot.visible = tier === 'high';
  }

  public dispose(): void {
    this.fallbackTexture?.dispose();
    this.textureCache.forEach((tex) => tex.dispose());
    this.textureCache.clear();
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
