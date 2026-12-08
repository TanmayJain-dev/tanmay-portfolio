import * as THREE from 'three';
import gsap from 'gsap';
import {
  CERTIFICATES,
  PROFILE,
  PROJECT_SUITES,
  type CubeFace,
  type ProjectSuite,
  type ThemeMode,
} from '../data/portfolioData';
import { GlyphPortraitController } from './glyphPortraitCanvas';

export interface SceneCallbacks {
  onSuiteHover: (suite: ProjectSuite | null) => void;
  onSuiteEnter: (suiteId: string) => void;
  onSuiteScreenClick: (suiteId: string, screenIndex: number) => void;
  onCertificateClick: (certIndex: number) => void;
  onStagePhotoClick: (photoSrc: string) => void;
}

interface ThemePalette {
  skyZenith: string;
  skyHorizon: string;
  fog: string;
  plaza: string;
  concrete: string;
  mullion: string;
  skyline: string;
  signal: string;
  signalBounce: string;
  secondary: string;
  dimVeil: string;
}

const PALETTES: Record<ThemeMode, ThemePalette> = {
  dark: {
    skyZenith: '#050E3C',
    skyHorizon: '#1232A8',
    fog: '#060C24',
    plaza: '#060C24',
    concrete: '#121E46',
    mullion: '#283F85',
    skyline: '#081233',
    signal: '#FFB703',
    signalBounce: '#FF8C3B',
    secondary: '#93C5FD',
    dimVeil: '#04081A',
  },
  light: {
    skyZenith: '#B8D0E4',
    skyHorizon: '#EDF4FA',
    fog: '#DCE5EE',
    plaza: '#D4DFEA',
    concrete: '#F4F6F9',
    mullion: '#CBD5E1',
    skyline: '#C5D3E2',
    signal: '#E11D48',
    signalBounce: '#FB7185',
    secondary: '#0284C7',
    dimVeil: '#E6EEF6',
  },
};

const CUBE_CENTER = new THREE.Vector3(0, 0, -26);
const CUBE_HALF = 8.0;
const BAY_COLS = 4;
const BAY_ROWS = 4;
const BAY_PITCH_X = 3.55;
const BAY_PITCH_Y = 3.2;
const BAY_BASE_Y = 2.0;

interface FaceBasis {
  normal: THREE.Vector3;
  right: THREE.Vector3;
  rotY: number;
}

const FACE_BASIS: Record<CubeFace, FaceBasis> = {
  north: {
    normal: new THREE.Vector3(0, 0, 1),
    right: new THREE.Vector3(1, 0, 0),
    rotY: 0,
  },
  east: {
    normal: new THREE.Vector3(1, 0, 0),
    right: new THREE.Vector3(0, 0, -1),
    rotY: Math.PI / 2,
  },
  south: {
    normal: new THREE.Vector3(0, 0, -1),
    right: new THREE.Vector3(-1, 0, 0),
    rotY: Math.PI,
  },
  west: {
    normal: new THREE.Vector3(-1, 0, 0),
    right: new THREE.Vector3(0, 0, 1),
    rotY: -Math.PI / 2,
  },
};

interface SuiteBayRig {
  suite: ProjectSuite;
  group: THREE.Group;
  windowMesh: THREE.Mesh;
  windowMat: THREE.MeshBasicMaterial;
  primaryTex: THREE.Texture;
  frameMat: THREE.LineBasicMaterial;
  spillMat: THREE.MeshBasicMaterial;
  dimVeilMesh: THREE.Mesh;
  dimVeilMat: THREE.MeshBasicMaterial;
  fanCards: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    targetX: number;
    targetY: number;
    screenIndex: number;
  }>;
  fanProgress: { value: number };
  worldPos: THREE.Vector3;
  worldNormal: THREE.Vector3;
}

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  varying vec3 vWorldPos;
  void main() {
    float h = clamp(normalize(vWorldPos).y * 1.45 + 0.12, 0.0, 1.0);
    vec3 col = mix(uHorizon, uZenith, pow(h, 0.72));
    gl_FragColor = vec4(col, 1.0);
  }
`;

function createAmbientInteriorTexture(variant: number, theme: ThemeMode): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  const isDark = theme === 'dark';

  // Moody lived-in architectural room interior (NOT noisy screenshots)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, c.height);
  if (isDark) {
    bgGrad.addColorStop(0, variant % 2 === 0 ? '#0A1538' : '#0E1C47');
    bgGrad.addColorStop(1, '#060D24');
  } else {
    bgGrad.addColorStop(0, variant % 2 === 0 ? '#D8E3EE' : '#E4ECF4');
    bgGrad.addColorStop(1, '#BCCAD9');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, c.width, c.height);

  // Warm desk lamp glow or terminal monitor glow
  if (variant === 0 || variant === 2) {
    const lx = variant === 0 ? 74 : 182;
    const lamp = ctx.createRadialGradient(lx, 108, 4, lx, 108, 86);
    lamp.addColorStop(0, isDark ? 'rgba(255, 183, 3, 0.42)' : 'rgba(225, 29, 72, 0.16)');
    lamp.addColorStop(0.55, isDark ? 'rgba(255, 140, 59, 0.14)' : 'rgba(2, 132, 199, 0.08)');
    lamp.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle desk + lamp silhouette
    ctx.fillStyle = isDark ? 'rgba(4, 8, 24, 0.72)' : 'rgba(15, 23, 42, 0.2)';
    ctx.fillRect(0, 126, c.width, 34);
    ctx.fillRect(lx - 14, 96, 28, 12);
    ctx.fillRect(lx - 2, 108, 4, 18);
  } else {
    // Vertical code terminal glow + studio shelving
    const mx = variant === 1 ? 128 : 96;
    const glow = ctx.createRadialGradient(mx, 90, 6, mx, 90, 74);
    glow.addColorStop(0, isDark ? 'rgba(147, 197, 253, 0.34)' : 'rgba(2, 132, 199, 0.2)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = isDark ? 'rgba(147, 197, 253, 0.28)' : 'rgba(15, 23, 42, 0.22)';
    for (let line = 0; line < 5; line++) {
      ctx.fillRect(mx - 24, 68 + line * 9, 26 + ((line * 13) % 24), 3);
    }
    ctx.fillStyle = isDark ? 'rgba(4, 8, 24, 0.65)' : 'rgba(15, 23, 42, 0.16)';
    ctx.fillRect(0, 128, c.width, 32);
  }

  // Soft architectural Venetian blind slats at top of bay
  ctx.fillStyle = isDark ? 'rgba(5, 10, 30, 0.45)' : 'rgba(15, 23, 42, 0.1)';
  for (let y = 0; y < 38; y += 7) {
    ctx.fillRect(0, y, c.width, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTextCardTexture(suite: ProjectSuite, theme: ThemeMode): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 400;
  const ctx = c.getContext('2d')!;
  const isDark = theme === 'dark';

  ctx.fillStyle = isDark ? '#081030' : '#F4F6F9';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = isDark ? 'rgba(147, 197, 253, 0.25)' : 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, c.width - 32, c.height - 32);

  ctx.fillStyle = isDark ? '#FFB703' : '#E11D48';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(suite.wingLabel.toUpperCase() + ' // ENGINEERING LAB', 36, 64);

  ctx.fillStyle = isDark ? '#FFFFFF' : '#0F172A';
  ctx.font = '600 34px "Space Grotesk", sans-serif';
  ctx.fillText(suite.title, 36, 120);

  ctx.fillStyle = isDark ? '#CBD5E1' : '#475569';
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(suite.category, 36, 158);

  ctx.fillStyle = isDark ? '#93C5FD' : '#0284C7';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  suite.metrics.slice(0, 2).forEach((m, idx) => {
    ctx.fillText('— ' + m, 36, 224 + idx * 32);
  });

  ctx.fillStyle = isDark ? 'rgba(147, 197, 253, 0.7)' : 'rgba(15, 23, 42, 0.6)';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(suite.stack.join(' · '), 36, 344);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class SocietyCubeSceneEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textureLoader: THREE.TextureLoader;

  private readonly camRail: THREE.CatmullRomCurve3;
  private readonly lookRail: THREE.CatmullRomCurve3;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2(-99, -99);
  private readonly smoothPointer = new THREE.Vector2(0, 0);

  private readonly interactables: THREE.Object3D[] = [];
  private readonly suiteRigs = new Map<string, SuiteBayRig>();
  private readonly disposables: Array<{ dispose: () => void }> = [];
  private readonly flipbookPool: THREE.Texture[] = [];

  // Theme-synced materials
  private skyMat!: THREE.ShaderMaterial;
  private plazaMat!: THREE.MeshStandardMaterial;
  private concreteMat!: THREE.MeshStandardMaterial;
  private mullionMat!: THREE.MeshStandardMaterial;
  private skylineMat!: THREE.MeshBasicMaterial;
  private crownMat!: THREE.MeshBasicMaterial;
  private ambientMats: THREE.MeshBasicMaterial[] = [];
  private certFrameMats: THREE.LineBasicMaterial[] = [];
  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;

  private glyphController: GlyphPortraitController | null = null;
  private originMonolithMesh: THREE.Mesh | null = null;

  private theme: ThemeMode;
  private reducedMotion: boolean;
  private progress = 0;
  private activeSuiteId: string | null = null;
  private hoveredSuiteId: string | null = null;

  private introElapsed = 0;
  private introFinished = false;
  private flipTick = 0;

  private rafId = 0;
  private lastTime = 0;
  private disposed = false;

  // Damped camera state
  private readonly desiredCamPos = new THREE.Vector3(0, 3.3, 22.5);
  private readonly desiredLookAt = new THREE.Vector3(0.6, 2.8, 0);
  private readonly currentLookAt = new THREE.Vector3(0.6, 2.8, 0);
  private currentRoll = 0;

  constructor(
    container: HTMLElement,
    callbacks: SceneCallbacks,
    initialTheme: ThemeMode,
    reducedMotion: boolean
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.theme = initialTheme;
    this.reducedMotion = reducedMotion;
    this.introFinished = reducedMotion;

    const palette = PALETTES[initialTheme];

    // Strict WebGL2 renderer (NEVER WebGPU), dpr <= 1.5
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(palette.fog);
    this.scene.fog = new THREE.FogExp2(palette.fog, 0.0088);

    const initAspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(
      initAspect < 1.0 ? 58 : initAspect < 1.25 ? 51 : 46,
      initAspect,
      0.1,
      280
    );

    this.textureLoader = new THREE.TextureLoader();

    // 3-Chapter Fixed-Rail Game Camera Path:
    // Ch1 (0.00-0.22): Arrival Plaza -> Approach North Wing
    // Ch2 (0.22-0.78): 64-Room Society Cube Perimeter Flight (North -> East -> South -> West)
    // Ch3 (0.78-1.00): Rise onto Rooftop Crown Pavilion
    this.camRail = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.0, 3.2, 22.6), // 0.00 Arrival Plaza
        new THREE.Vector3(0.5, 5.4, 8.0), // 0.17 Approach
        new THREE.Vector3(0.0, 8.2, -5.2), // 0.30 North Wing
        new THREE.Vector3(20.5, 8.6, -10.5), // corner NE
        new THREE.Vector3(21.2, 8.2, -26.0), // 0.45 East Wing
        new THREE.Vector3(19.5, 8.0, -45.5), // corner SE
        new THREE.Vector3(0.0, 8.2, -47.2), // 0.60 South Wing
        new THREE.Vector3(-20.5, 8.6, -44.5), // corner SW
        new THREE.Vector3(-21.2, 8.2, -26.0), // 0.74 West Wing
        new THREE.Vector3(-14.0, 16.5, -13.0), // Ascent
        new THREE.Vector3(0.0, 19.6, -9.2), // 1.00 Rooftop Crown Pavilion
      ],
      false,
      'centripetal',
      0.5
    );

    this.lookRail = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(1.1, 2.9, 6.0), // Arrival Plaza stage + Cube silhouette
        new THREE.Vector3(0.0, 7.2, -22.0),
        new THREE.Vector3(0.0, 8.2, -26.0), // North face
        new THREE.Vector3(0.0, 8.2, -26.0),
        new THREE.Vector3(0.0, 8.2, -26.0), // East face
        new THREE.Vector3(0.0, 8.2, -26.0),
        new THREE.Vector3(0.0, 8.2, -26.0), // South face
        new THREE.Vector3(0.0, 8.2, -26.0),
        new THREE.Vector3(0.0, 8.2, -26.0), // West face
        new THREE.Vector3(0.0, 15.8, -26.0),
        new THREE.Vector3(0.0, 17.4, -26.0), // Rooftop certificate arc
      ],
      false,
      'centripetal',
      0.5
    );

    this.buildLightingAndSky(palette);
    this.buildPlazaAndSkyline(palette);
    this.buildArrivalStage();
    this.buildSocietyCube(palette);
    this.buildRooftopCrownCertificates(palette);

    this.camRail.getPoint(0, this.camera.position);
    this.lookRail.getPoint(0, this.currentLookAt);
    this.camera.lookAt(this.currentLookAt);

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('click', this.handleClick);

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private track<T extends { dispose: () => void }>(res: T): T {
    this.disposables.push(res);
    return res;
  }

  private loadTexture(url: string): THREE.Texture {
    const tex = this.textureLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    return this.track(tex);
  }

  private createFrame(
    w: number,
    h: number,
    colorHex: string,
    opacity: number
  ): { lines: THREE.LineSegments; material: THREE.LineBasicMaterial } {
    const pGeo = new THREE.PlaneGeometry(w + 0.06, h + 0.06);
    const eGeo = this.track(new THREE.EdgesGeometry(pGeo));
    pGeo.dispose();
    const material = this.track(
      new THREE.LineBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity,
      })
    );
    const lines = new THREE.LineSegments(eGeo, material);
    lines.position.z = 0.02;
    return { lines, material };
  }

  private buildLightingAndSky(palette: ThemePalette): void {
    this.hemiLight = new THREE.HemisphereLight(
      new THREE.Color(palette.skyHorizon),
      new THREE.Color(palette.plaza),
      this.theme === 'dark' ? 1.1 : 1.6
    );
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(
      this.theme === 'dark' ? 0xffe4b5 : 0xffffff,
      this.theme === 'dark' ? 1.55 : 1.55
    );
    this.dirLight.position.set(24, 38, 26);
    this.scene.add(this.dirLight);

    // Opposite architectural rim light so recessed bays & piers read cleanly across all 4 Cube faces
    this.rimLight = new THREE.DirectionalLight(
      this.theme === 'dark' ? 0x6b9aff : 0xe2e8f0,
      this.theme === 'dark' ? 1.1 : 0.7
    );
    this.rimLight.position.set(-28, 24, -48);
    this.scene.add(this.rimLight);

    // Gradient Sky Dome
    const skyGeo = this.track(new THREE.SphereGeometry(195, 24, 16));
    this.skyMat = this.track(
      new THREE.ShaderMaterial({
        uniforms: {
          uZenith: { value: new THREE.Color(palette.skyZenith) },
          uHorizon: { value: new THREE.Color(palette.skyHorizon) },
        },
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    this.scene.add(new THREE.Mesh(skyGeo, this.skyMat));
  }

  private buildPlazaAndSkyline(palette: ThemePalette): void {
    // Reflective Arrival Plaza ground plane
    const plazaGeo = this.track(new THREE.PlaneGeometry(240, 240));
    this.plazaMat = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(palette.plaza),
        roughness: 0.24,
        metalness: 0.45,
      })
    );
    const plaza = new THREE.Mesh(plazaGeo, this.plazaMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0;
    this.scene.add(plaza);

    // Subtle architectural plaza grid lines leading from Arrival Plaza to Society Cube
    const grid = new THREE.GridHelper(120, 40, new THREE.Color(palette.secondary), new THREE.Color(palette.mullion));
    grid.position.set(0, 0.02, -16);
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.22;
    this.scene.add(grid);

    // Distant low-poly horizon skyline silhouettes (1 InstancedMesh draw call)
    const towerGeo = this.track(new THREE.BoxGeometry(1, 1, 1));
    this.skylineMat = this.track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(palette.skyline),
      })
    );
    const towerCount = 48;
    const skylineInst = new THREE.InstancedMesh(towerGeo, this.skylineMat, towerCount);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < towerCount; i++) {
      const angle = (i / towerCount) * Math.PI * 2;
      const dist = 76 + (i % 5) * 11;
      const w = 5 + ((i * 7) % 8);
      const d = 5 + ((i * 11) % 7);
      const h = 10 + ((i * 17) % 34);
      dummy.position.set(
        CUBE_CENTER.x + Math.cos(angle) * dist,
        h / 2,
        CUBE_CENTER.z + Math.sin(angle) * dist
      );
      dummy.scale.set(w, h, d);
      dummy.rotation.y = (i % 4) * 0.2;
      dummy.updateMatrix();
      skylineInst.setMatrixAt(i, dummy.matrix);
    }
    skylineInst.instanceMatrix.needsUpdate = true;
    this.scene.add(skylineInst);
  }

  private buildArrivalStage(): void {
    // Positioned slightly right of center so left max-w-[420px] editorial column NEVER overlaps pedestals
    const stageGroup = new THREE.Group();
    stageGroup.position.set(1.85, 0, 11.4);

    // Concrete stage plinth
    const plinthGeo = this.track(new THREE.BoxGeometry(7.6, 0.28, 3.2));
    const plinthMat = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(PALETTES[this.theme].concrete),
        roughness: 0.5,
        metalness: 0.2,
      })
    );
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.14;
    stageGroup.add(plinth);

    // Center Code-to-Portrait Monolith sampling portrait_studio.webp
    this.glyphController = new GlyphPortraitController(PROFILE.portraitStudio, this.theme);
    const monoGeo = this.track(new THREE.PlaneGeometry(2.65, 2.65));
    const monoMat = this.track(new THREE.MeshBasicMaterial({ map: this.glyphController.texture }));
    const monoMesh = new THREE.Mesh(monoGeo, monoMat);
    monoMesh.position.set(0, 2.38, 0);
    this.originMonolithMesh = monoMesh;
    const { lines: monoFrame } = this.createFrame(2.65, 2.65, PALETTES[this.theme].signal, 0.72);
    monoMesh.add(monoFrame);
    stageGroup.add(monoMesh);

    // Left angled museum proof pedestal (maitron_podium.webp)
    const leftTex = this.loadTexture(PROFILE.flankLeft.src);
    const leftGeo = this.track(new THREE.PlaneGeometry(1.52, 2.02));
    const leftMat = this.track(new THREE.MeshBasicMaterial({ map: leftTex }));
    const leftMesh = new THREE.Mesh(leftGeo, leftMat);
    leftMesh.position.set(-2.32, 2.15, 0.45);
    leftMesh.rotation.y = 0.28;
    leftMesh.userData = { type: 'stage-photo', src: PROFILE.flankLeft.src };
    const { lines: leftFrame } = this.createFrame(1.52, 2.02, PALETTES[this.theme].secondary, 0.45);
    leftMesh.add(leftFrame);
    stageGroup.add(leftMesh);
    this.interactables.push(leftMesh);

    // Right angled museum proof pedestal (dev2hack_mic.webp)
    const rightTex = this.loadTexture(PROFILE.flankRight.src);
    const rightGeo = this.track(new THREE.PlaneGeometry(1.58, 1.98));
    const rightMat = this.track(new THREE.MeshBasicMaterial({ map: rightTex }));
    const rightMesh = new THREE.Mesh(rightGeo, rightMat);
    rightMesh.position.set(2.34, 2.15, 0.45);
    rightMesh.rotation.y = -0.28;
    rightMesh.userData = { type: 'stage-photo', src: PROFILE.flankRight.src };
    const { lines: rightFrame } = this.createFrame(1.58, 1.98, PALETTES[this.theme].secondary, 0.45);
    rightMesh.add(rightFrame);
    stageGroup.add(rightMesh);
    this.interactables.push(rightMesh);

    this.scene.add(stageGroup);
  }

  private buildSocietyCube(palette: ThemePalette): void {
    const cubeGroup = new THREE.Group();
    cubeGroup.position.copy(CUBE_CENTER);

    this.concreteMat = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(palette.concrete),
        roughness: 0.62,
        metalness: 0.18,
      })
    );
    this.mullionMat = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(palette.mullion),
        roughness: 0.35,
        metalness: 0.62,
      })
    );

    const boxGeo = this.track(new THREE.BoxGeometry(1, 1, 1));
    const dummy = new THREE.Object3D();

    // 1) InstancedMesh #1: Stepped Plinth Podium + 5 Projecting Horizontal Floor Slabs + Core
    const slabsInst = new THREE.InstancedMesh(boxGeo, this.concreteMat, 8);
    // Stepped podium
    dummy.position.set(0, 0.35, 0);
    dummy.scale.set(21.0, 0.7, 21.0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    slabsInst.setMatrixAt(0, dummy.matrix);

    dummy.position.set(0, 1.05, 0);
    dummy.scale.set(18.6, 0.7, 18.6);
    dummy.updateMatrix();
    slabsInst.setMatrixAt(1, dummy.matrix);

    // 5 horizontal projecting floor/balcony slabs
    for (let s = 0; s < 5; s++) {
      dummy.position.set(0, BAY_BASE_Y + s * BAY_PITCH_Y - 0.18, 0);
      dummy.scale.set(17.2, 0.36, 17.2);
      dummy.updateMatrix();
      slabsInst.setMatrixAt(2 + s, dummy.matrix);
    }

    // Inner dark structural core
    dummy.position.set(0, 8.2, 0);
    dummy.scale.set(14.8, 13.0, 14.8);
    dummy.updateMatrix();
    slabsInst.setMatrixAt(7, dummy.matrix);
    slabsInst.instanceMatrix.needsUpdate = true;
    cubeGroup.add(slabsInst);

    // 2) InstancedMesh #2: 4 Heavy Corner Structural Piers + Vertical Steel Mullions (24 instances)
    const mullionsInst = new THREE.InstancedMesh(boxGeo, this.mullionMat, 24);
    let mIdx = 0;
    const cornerOffsets: Array<[number, number]> = [
      [-CUBE_HALF, CUBE_HALF],
      [CUBE_HALF, CUBE_HALF],
      [CUBE_HALF, -CUBE_HALF],
      [-CUBE_HALF, -CUBE_HALF],
    ];
    cornerOffsets.forEach(([cx, cz]) => {
      dummy.position.set(cx, 8.4, cz);
      dummy.scale.set(1.15, 13.8, 1.15);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mullionsInst.setMatrixAt(mIdx++, dummy.matrix);
    });

    (['north', 'east', 'south', 'west'] as CubeFace[]).forEach((face) => {
      const basis = FACE_BASIS[face];
      for (let m = 0; m < 5; m++) {
        const u = (m - 2) * BAY_PITCH_X;
        const p = basis.normal
          .clone()
          .multiplyScalar(CUBE_HALF + 0.08)
          .addScaledVector(basis.right, u);
        dummy.position.set(p.x, 8.3, p.z);
        dummy.scale.set(0.22, 13.2, 0.45);
        dummy.rotation.set(0, basis.rotY, 0);
        dummy.updateMatrix();
        mullionsInst.setMatrixAt(mIdx++, dummy.matrix);
      }
    });
    mullionsInst.instanceMatrix.needsUpdate = true;
    cubeGroup.add(mullionsInst);

    // 3) InstancedMesh #3: Rooftop Illuminated Crown Truss Frame (12 instances)
    this.crownMat = this.track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(palette.signal),
        transparent: true,
        opacity: 0.72,
      })
    );
    const crownInst = new THREE.InstancedMesh(boxGeo, this.crownMat, 12);
    let cIdx = 0;
    // 4 perimeter beams at y = 17.6
    const beamSpecs: Array<[number, number, number, number, number, number]> = [
      [0, 17.6, CUBE_HALF, 16.4, 0.18, 0.18],
      [0, 17.6, -CUBE_HALF, 16.4, 0.18, 0.18],
      [CUBE_HALF, 17.6, 0, 0.18, 0.18, 16.4],
      [-CUBE_HALF, 17.6, 0, 0.18, 0.18, 16.4],
    ];
    beamSpecs.forEach(([x, y, z, sx, sy, sz]) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(sx, sy, sz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      crownInst.setMatrixAt(cIdx++, dummy.matrix);
    });
    // 8 vertical truss struts connecting roof slab (15.0) to crown ring (17.6)
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const sx = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? Math.sign(Math.cos(a)) * CUBE_HALF : Math.cos(a) * CUBE_HALF;
      const sz = Math.abs(Math.sin(a)) >= Math.abs(Math.cos(a)) ? Math.sign(Math.sin(a)) * CUBE_HALF : Math.sin(a) * CUBE_HALF;
      dummy.position.set(sx, 16.3, sz);
      dummy.scale.set(0.16, 2.6, 0.16);
      dummy.updateMatrix();
      crownInst.setMatrixAt(cIdx++, dummy.matrix);
    }
    crownInst.instanceMatrix.needsUpdate = true;
    cubeGroup.add(crownInst);

    // Map the 14 real project suites by "face-col-row"
    const suiteLookup = new Map<string, ProjectSuite>();
    PROJECT_SUITES.forEach((s) => {
      suiteLookup.set(`${s.wing}-${s.bayCol}-${s.bayRow}`, s);
    });

    // 4) Ambient lived-in architectural rooms (50 bays grouped into 4 InstancedMeshes = 4 draw calls)
    const ambientBuckets: Array<Array<{ pos: THREE.Vector3; rotY: number }>> = [[], [], [], []];
    const planeGeo = this.track(new THREE.PlaneGeometry(3.15, 2.05));

    (['north', 'east', 'south', 'west'] as CubeFace[]).forEach((face, fIdx) => {
      const basis = FACE_BASIS[face];
      for (let row = 0; row < BAY_ROWS; row++) {
        for (let col = 0; col < BAY_COLS; col++) {
          const key = `${face}-${col}-${row}`;
          const u = (col - 1.5) * BAY_PITCH_X;
          const y = BAY_BASE_Y + (row + 0.5) * BAY_PITCH_Y;
          const localPos = basis.normal
            .clone()
            .multiplyScalar(CUBE_HALF - 0.14)
            .addScaledVector(basis.right, u);
          localPos.y = y;

          const suite = suiteLookup.get(key);
          if (!suite) {
            const bucket = (fIdx + row * 3 + col) % 4;
            ambientBuckets[bucket].push({ pos: localPos, rotY: basis.rotY });
          } else {
            this.buildProjectSuiteBay(cubeGroup, suite, localPos, basis, palette);
          }
        }
      }
    });

    ambientBuckets.forEach((entries, variant) => {
      if (entries.length === 0) return;
      const tex = this.track(createAmbientInteriorTexture(variant, this.theme));
      const mat = this.track(new THREE.MeshBasicMaterial({ map: tex }));
      this.ambientMats.push(mat);

      const inst = new THREE.InstancedMesh(planeGeo, mat, entries.length);
      entries.forEach((entry, idx) => {
        dummy.position.copy(entry.pos);
        dummy.rotation.set(0, entry.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      cubeGroup.add(inst);
    });

    this.scene.add(cubeGroup);
  }

  private buildProjectSuiteBay(
    cubeGroup: THREE.Group,
    suite: ProjectSuite,
    localPos: THREE.Vector3,
    basis: FaceBasis,
    palette: ThemePalette
  ): void {
    const bayGroup = new THREE.Group();
    bayGroup.position.copy(localPos);
    bayGroup.rotation.y = basis.rotY;

    // Primary window texture (first .webp screenshot, or crisp architectural terminal card)
    const primaryTex =
      suite.screens.length > 0
        ? this.loadTexture(suite.screens[0].src)
        : this.track(createTextCardTexture(suite, this.theme));

    if (suite.screens.length > 0) {
      this.flipbookPool.push(primaryTex);
    }

    const winGeo = this.track(new THREE.PlaneGeometry(3.15, 2.02));
    const winMat = this.track(new THREE.MeshBasicMaterial({ map: primaryTex }));
    const winMesh = new THREE.Mesh(winGeo, winMat);
    winMesh.position.z = 0.06;
    winMesh.userData = { type: 'suite-window', suiteId: suite.id };
    bayGroup.add(winMesh);
    this.interactables.push(winMesh);

    // Accent Saffron Gold / Signal Crimson architectural frame
    const { lines: frameLines, material: frameMat } = this.createFrame(
      3.15,
      2.02,
      palette.signal,
      suite.tier === 'flagship' ? 0.95 : 0.65
    );
    frameLines.position.z = 0.1;
    bayGroup.add(frameLines);

    // Subtle interior spill glow plane
    const spillGeo = this.track(new THREE.PlaneGeometry(3.45, 2.32));
    const spillMat = this.track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(palette.signalBounce),
        transparent: true,
        opacity: suite.tier === 'flagship' ? 0.16 : 0.09,
        depthWrite: false,
      })
    );
    const spillMesh = new THREE.Mesh(spillGeo, spillMat);
    spillMesh.position.z = 0.02;
    bayGroup.add(spillMesh);

    // Focus dim veil (softly dims adjacent bays when entering this suite)
    const veilGeo = this.track(new THREE.PlaneGeometry(28, 22));
    const dimVeilMat = this.track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(palette.dimVeil),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    const dimVeilMesh = new THREE.Mesh(veilGeo, dimVeilMat);
    dimVeilMesh.position.z = 0.32;
    dimVeilMesh.visible = false;
    bayGroup.add(dimVeilMesh);

    // Pre-build non-overlapping horizontal multi-screen fan cards (up to 5 crisp .webp screens)
    const fanScreens = suite.screens.slice(0, 5);
    const count = Math.max(1, fanScreens.length);
    const cardW = count <= 2 ? 3.05 : count === 3 ? 2.55 : count === 4 ? 2.05 : 1.72;
    const cardH = cardW / 1.6;
    const gap = 0.22;
    const totalW = count * cardW + (count - 1) * gap;

    const fanCards: SuiteBayRig['fanCards'] = [];
    const cardGeo = this.track(new THREE.PlaneGeometry(cardW, cardH));

    for (let i = 0; i < count; i++) {
      const tex =
        fanScreens.length > 0
          ? i === 0
            ? primaryTex
            : this.loadTexture(fanScreens[i].src)
          : primaryTex;
      const mat = this.track(
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0,
        })
      );
      const cardMesh = new THREE.Mesh(cardGeo, mat);
      cardMesh.visible = false;
      cardMesh.position.set(0, 0, 0.52);
      cardMesh.userData = {
        type: 'suite-fan-screen',
        suiteId: suite.id,
        screenIndex: i,
      };
      const { lines: cFrame } = this.createFrame(cardW, cardH, palette.signal, 0.8);
      cardMesh.add(cFrame);
      bayGroup.add(cardMesh);
      this.interactables.push(cardMesh);

      const targetX = -totalW / 2 + cardW / 2 + i * (cardW + gap);
      fanCards.push({
        mesh: cardMesh,
        mat,
        targetX,
        targetY: 0.42,
        screenIndex: i,
      });
    }

    cubeGroup.add(bayGroup);

    const worldPos = localPos.clone().add(CUBE_CENTER);
    this.suiteRigs.set(suite.id, {
      suite,
      group: bayGroup,
      windowMesh: winMesh,
      windowMat: winMat,
      primaryTex,
      frameMat,
      spillMat,
      dimVeilMesh,
      dimVeilMat,
      fanCards,
      fanProgress: { value: 0 },
      worldPos,
      worldNormal: basis.normal.clone(),
    });
  }

  private buildRooftopCrownCertificates(palette: ThemePalette): void {
    const group = new THREE.Group();
    group.position.set(CUBE_CENTER.x, 17.5, CUBE_CENTER.z);

    // Wide, strictly non-overlapping arc of all 6 Verified Certificates
    const certGeo = this.track(new THREE.PlaneGeometry(2.35, 1.66));
    const radius = 8.9;
    const count = CERTIFICATES.length;
    const stepRad = 0.305; // chord ~2.70 > 2.35 => guaranteed zero overlap

    CERTIFICATES.forEach((cert, idx) => {
      const angle = (idx - (count - 1) / 2) * stepRad;
      const tex = this.loadTexture(cert.image);
      const mat = this.track(new THREE.MeshBasicMaterial({ map: tex }));
      const mesh = new THREE.Mesh(certGeo, mat);

      mesh.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius - 3.6);
      mesh.rotation.y = -angle;
      mesh.userData = { type: 'certificate', certIndex: idx };

      const { lines, material } = this.createFrame(2.35, 1.66, palette.signal, 0.72);
      this.certFrameMats.push(material);
      mesh.add(lines);
      group.add(mesh);
      this.interactables.push(mesh);
    });

    this.scene.add(group);
  }

  public setTheme(theme: ThemeMode): void {
    if (this.theme === theme) return;
    this.theme = theme;
    const p = PALETTES[theme];

    this.scene.background = new THREE.Color(p.fog);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(p.fog);
    }

    this.skyMat.uniforms.uZenith.value.set(p.skyZenith);
    this.skyMat.uniforms.uHorizon.value.set(p.skyHorizon);
    this.plazaMat.color.set(p.plaza);
    this.concreteMat.color.set(p.concrete);
    this.mullionMat.color.set(p.mullion);
    this.skylineMat.color.set(p.skyline);
    this.crownMat.color.set(p.signal);

    this.hemiLight.color.set(p.skyHorizon);
    this.hemiLight.groundColor.set(p.plaza);
    this.hemiLight.intensity = theme === 'dark' ? 1.1 : 1.6;
    this.dirLight.intensity = theme === 'dark' ? 1.55 : 1.55;
    this.rimLight.color.set(theme === 'dark' ? 0x6b9aff : 0xe2e8f0);
    this.rimLight.intensity = theme === 'dark' ? 1.1 : 0.7;

    this.ambientMats.forEach((mat, idx) => {
      const oldMap = mat.map;
      const nextMap = this.track(createAmbientInteriorTexture(idx, theme));
      mat.map = nextMap;
      mat.needsUpdate = true;
      oldMap?.dispose();
    });

    this.suiteRigs.forEach((rig) => {
      rig.frameMat.color.set(p.signal);
      rig.spillMat.color.set(p.signalBounce);
      rig.dimVeilMat.color.set(p.dimVeil);
    });

    this.certFrameMats.forEach((m) => m.color.set(p.signal));
    this.glyphController?.setTheme(theme);
  }

  public setProgress(p: number): void {
    this.progress = Math.min(1, Math.max(0, p));
  }

  public setActiveSuite(suiteId: string | null): void {
    if (this.activeSuiteId === suiteId) return;
    const prevId = this.activeSuiteId;
    this.activeSuiteId = suiteId;

    if (prevId) {
      const prevRig = this.suiteRigs.get(prevId);
      if (prevRig) {
        gsap.to(prevRig.fanProgress, {
          value: 0,
          duration: this.reducedMotion ? 0.05 : 0.55,
          ease: 'power3.inOut',
        });
      }
    }

    if (suiteId) {
      const nextRig = this.suiteRigs.get(suiteId);
      if (nextRig) {
        gsap.to(nextRig.fanProgress, {
          value: 1,
          duration: this.reducedMotion ? 0.05 : 0.72,
          ease: 'expo.out',
        });
      }
    }
  }

  private updateCamera(dt: number): void {
    const damp = this.reducedMotion ? 1 : 1 - Math.exp(-8 * dt);

    if (this.activeSuiteId) {
      const rig = this.suiteRigs.get(this.activeSuiteId);
      if (rig) {
        // Fly straight up to the illuminated suite window
        this.desiredCamPos
          .copy(rig.worldPos)
          .addScaledVector(rig.worldNormal, 7.6);
        this.desiredCamPos.y += 0.15;

        this.desiredLookAt.copy(rig.worldPos);
        this.desiredLookAt.y -= 0.18; // Leave bottom breathing room for Case Study bar

        this.camera.position.lerp(this.desiredCamPos, damp);
        this.currentLookAt.lerp(this.desiredLookAt, damp);
        this.camera.lookAt(this.currentLookAt);
        this.currentRoll += (0 - this.currentRoll) * damp;
        this.camera.rotation.z += this.currentRoll;
        return;
      }
    }

    // Fixed-rail perimeter flight
    this.camRail.getPoint(this.progress, this.desiredCamPos);
    this.lookRail.getPoint(this.progress, this.desiredLookAt);

    // Bounded mouse look-ahead (<= ±10 degrees)
    if (!this.reducedMotion) {
      const tx = this.pointer.x > -2 ? this.pointer.x : 0;
      const ty = this.pointer.y > -2 ? this.pointer.y : 0;
      this.smoothPointer.x += (tx - this.smoothPointer.x) * Math.min(1, dt * 5);
      this.smoothPointer.y += (ty - this.smoothPointer.y) * Math.min(1, dt * 5);

      const lookDist = this.desiredCamPos.distanceTo(this.desiredLookAt);
      const maxOffset = Math.tan(THREE.MathUtils.degToRad(7.5)) * Math.min(lookDist, 14);
      this.desiredLookAt.x += this.smoothPointer.x * maxOffset;
      this.desiredLookAt.y += this.smoothPointer.y * (maxOffset * 0.55);
    }

    this.camera.position.lerp(this.desiredCamPos, damp);
    this.currentLookAt.lerp(this.desiredLookAt, damp);
    this.camera.lookAt(this.currentLookAt);

    // Subtle aerial corner banking roll during Chapter 2 flight
    let targetRoll = 0;
    if (!this.reducedMotion && this.progress > 0.22 && this.progress < 0.78) {
      targetRoll = Math.sin(this.progress * Math.PI * 8) * 0.026;
    }
    this.currentRoll += (targetRoll - this.currentRoll) * damp;
    this.camera.rotation.z += this.currentRoll;
  }

  private updateSuitesAndFlipbook(dt: number): void {
    // 0.85s Marvel-style flipbook intro on distant Cube bays
    if (!this.introFinished) {
      this.introElapsed += dt;
      this.flipTick += dt;
      if (this.introElapsed >= 0.85) {
        this.introFinished = true;
        this.suiteRigs.forEach((rig) => {
          rig.windowMat.map = rig.primaryTex;
          rig.windowMat.needsUpdate = true;
        });
      } else if (this.flipTick >= 0.075 && this.flipbookPool.length > 1) {
        this.flipTick = 0;
        let idx = Math.floor(this.introElapsed * 25);
        this.suiteRigs.forEach((rig) => {
          rig.windowMat.map = this.flipbookPool[idx % this.flipbookPool.length];
          rig.windowMat.needsUpdate = true;
          idx += 1;
        });
      }
    }

    // Update fanned screens & dim veils
    this.suiteRigs.forEach((rig) => {
      const f = rig.fanProgress.value;
      const visible = f > 0.02;

      rig.dimVeilMesh.visible = visible;
      rig.dimVeilMat.opacity = f * (this.theme === 'dark' ? 0.72 : 0.65);

      rig.fanCards.forEach((card) => {
        card.mesh.visible = visible;
        if (!visible) return;
        card.mesh.position.set(card.targetX * f, card.targetY * f, 0.56 + 0.14 * f);
        card.mesh.scale.setScalar(0.35 + 0.65 * f);
        card.mat.opacity = f;
      });
    });
  }

  private updateArrivalGlyph(dt: number): void {
    if (!this.glyphController || !this.originMonolithMesh) return;
    let uv: THREE.Vector2 | null = null;

    if (this.pointer.x > -2 && this.progress < 0.2 && !this.activeSuiteId) {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObject(this.originMonolithMesh, false);
      if (hits.length > 0 && hits[0].uv) {
        uv = hits[0].uv;
      }
    }
    this.glyphController.update(dt, uv, this.reducedMotion);
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.updateCamera(dt);
    this.updateArrivalGlyph(dt);
    this.updateSuitesAndFlipbook(dt);

    this.renderer.render(this.scene, this.camera);
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1.0 ? 58 : aspect < 1.25 ? 51 : 46;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(width, height);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, false);
    const hit = hits.find((h) => h.object.visible);
    this.renderer.domElement.style.cursor = hit ? 'pointer' : 'default';

    const data = hit?.object.userData as { type?: string; suiteId?: string } | undefined;
    const nextHoverId =
      data && (data.type === 'suite-window' || data.type === 'suite-fan-screen') && data.suiteId
        ? data.suiteId
        : null;

    if (nextHoverId !== this.hoveredSuiteId) {
      this.hoveredSuiteId = nextHoverId;
      const suite = nextHoverId ? this.suiteRigs.get(nextHoverId)?.suite ?? null : null;
      this.callbacks.onSuiteHover(suite);
    }
  };

  private handlePointerLeave = (): void => {
    this.pointer.set(-99, -99);
    this.renderer.domElement.style.cursor = 'default';
    if (this.hoveredSuiteId) {
      this.hoveredSuiteId = null;
      this.callbacks.onSuiteHover(null);
    }
  };

  private handleClick = (e: MouseEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const clickNdc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    this.raycaster.setFromCamera(clickNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, false);
    const hit = hits.find((h) => h.object.visible);
    if (!hit) return;

    const data = hit.object.userData as {
      type?: string;
      suiteId?: string;
      screenIndex?: number;
      certIndex?: number;
      src?: string;
    };

    if (data.type === 'suite-fan-screen' && data.suiteId && data.screenIndex !== undefined) {
      this.callbacks.onSuiteScreenClick(data.suiteId, data.screenIndex);
    } else if (data.type === 'suite-window' && data.suiteId) {
      this.callbacks.onSuiteEnter(data.suiteId);
    } else if (data.type === 'certificate' && data.certIndex !== undefined) {
      this.callbacks.onCertificateClick(data.certIndex);
    } else if (data.type === 'stage-photo' && data.src) {
      this.callbacks.onStagePhotoClick(data.src);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('click', this.handleClick);

    this.glyphController?.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
