import * as THREE from 'three';
import { type ThemeMode } from '../../data/portfolioData';

const GOLDEN_SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const GOLDEN_SKY_FRAG = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;

    vec3 col;
    if (y >= 0.0) {
      float lowMix = smoothstep(0.0, 0.24, y);
      float highMix = smoothstep(0.18, 0.80, y);
      col = mix(uHorizon, uMid, lowMix);
      col = mix(col, uZenith, highMix);
    } else {
      col = mix(uHorizon, uGround, smoothstep(0.0, -0.16, y));
    }

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float halo = pow(sunDot, 10.0) * 0.24 + pow(sunDot, 64.0) * 0.34;
    float disk = smoothstep(0.9985, 0.9996, sunDot) * 0.55;
    col += uSunColor * (halo + disk) * smoothstep(-0.04, 0.08, y);

    gl_FragColor = vec4(col, 1.0);
  }
`;

interface AtmospherePreset {
  zenith: string;
  mid: string;
  horizon: string;
  ground: string;
  fog: string;
  fogDensity: number;
  sunIntensity: number;
  hemiIntensity: number;
  fillIntensity: number;
  interiorIntensity: number;
  exposure: number;
}

/**
 * Warm golden-hour sky (avoiding flat purple-grey casts) with balanced cool-sky fill
 * so architectural relief and shadow midtones remain crisp across all elevations.
 */
const ATMOSPHERE: Record<ThemeMode, AtmospherePreset> = {
  dark: {
    zenith: '#3D5D8C',
    mid: '#9C9490',
    horizon: '#DFB68A',
    ground: '#8E847A',
    fog: '#B5A394',
    fogDensity: 0.004,
    sunIntensity: 2.55,
    hemiIntensity: 1.12,
    fillIntensity: 0.68,
    interiorIntensity: 1.4,
    exposure: 1.04,
  },
  light: {
    zenith: '#527CB0',
    mid: '#AEBAC9',
    horizon: '#ECD0AC',
    ground: '#A89E92',
    fog: '#D0C5B8',
    fogDensity: 0.0034,
    sunIntensity: 2.7,
    hemiIntensity: 1.28,
    fillIntensity: 0.74,
    interiorIntensity: 1.1,
    exposure: 1.07,
  },
};

export class LightingRig {
  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly group = new THREE.Group();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private readonly sunDir = new THREE.Vector3(28, 17, 22).normalize();
  private readonly skyMat: THREE.ShaderMaterial;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly interiorLights: THREE.PointLight[] = [];

  private currentTheme: ThemeMode;
  private envTarget: THREE.WebGLRenderTarget | null = null;

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer, initialTheme: ThemeMode) {
    this.scene = scene;
    this.renderer = renderer;
    this.currentTheme = initialTheme;

    const preset = ATMOSPHERE[initialTheme];

    const skyGeo = this.track(new THREE.SphereGeometry(260, 32, 20));
    this.skyMat = this.track(
      new THREE.ShaderMaterial({
        uniforms: {
          uZenith: { value: new THREE.Color(preset.zenith) },
          uMid: { value: new THREE.Color(preset.mid) },
          uHorizon: { value: new THREE.Color(preset.horizon) },
          uGround: { value: new THREE.Color(preset.ground) },
          uSunDir: { value: this.sunDir.clone() },
          uSunColor: { value: new THREE.Color('#FFE4BE') },
        },
        vertexShader: GOLDEN_SKY_VERT,
        fragmentShader: GOLDEN_SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    skyMesh.name = 'GoldenHourSkyDome';
    this.group.add(skyMesh);

    this.hemiLight = new THREE.HemisphereLight('#A8C5E8', '#A6907A', preset.hemiIntensity);
    this.group.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#FFE0BA', preset.sunIntensity);
    this.sunLight.position.copy(this.sunDir).multiplyScalar(58);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1536, 1536);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 135;
    this.sunLight.shadow.camera.left = -34;
    this.sunLight.shadow.camera.right = 34;
    this.sunLight.shadow.camera.top = 28;
    this.sunLight.shadow.camera.bottom = -22;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.radius = 2.6;
    this.group.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight('#BDD1E8', preset.fillIntensity);
    this.fillLight.position.set(-28, 19, -26);
    this.group.add(this.fillLight);

    // Selective warm interior practical lighting inside the atrium, wings, and rooftop pavilion
    const interiorSpots: Array<{ pos: [number, number, number]; distance: number; weight: number }> = [
      { pos: [6.4, 4.6, 5.2], distance: 17, weight: 1.25 },
      { pos: [-5.5, 7.2, 6.2], distance: 14, weight: 1.0 },
      { pos: [8.8, 7.2, -1.2], distance: 14, weight: 1.0 },
      { pos: [0.5, 7.2, -6.5], distance: 14, weight: 0.95 },
      { pos: [-8.2, 7.2, -1.0], distance: 13, weight: 0.9 },
      { pos: [-2.4, 15.1, 1.6], distance: 14, weight: 0.9 },
    ];

    for (const spot of interiorSpots) {
      const pt = new THREE.PointLight('#F5C888', preset.interiorIntensity * spot.weight, spot.distance, 1.5);
      pt.position.set(spot.pos[0], spot.pos[1], spot.pos[2]);
      pt.userData = { weight: spot.weight };
      this.interiorLights.push(pt);
      this.group.add(pt);
    }

    this.scene.add(this.group);
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.applyAtmosphere(initialTheme);
    this.rebuildEnvironment(initialTheme);
  }

  private track<T extends { dispose: () => void }>(res: T): T {
    this.disposables.push(res);
    return res;
  }

  private rebuildEnvironment(theme: ThemeMode): void {
    const preset = ATMOSPHERE[theme];
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    const envGeo = new THREE.SphereGeometry(24, 24, 14);
    const envMat = new THREE.ShaderMaterial({
      uniforms: {
        uZenith: { value: new THREE.Color(preset.zenith) },
        uMid: { value: new THREE.Color(preset.mid) },
        uHorizon: { value: new THREE.Color(preset.horizon) },
        uGround: { value: new THREE.Color(preset.ground) },
        uSunDir: { value: this.sunDir.clone() },
        uSunColor: { value: new THREE.Color('#FFF0D4') },
      },
      vertexShader: GOLDEN_SKY_VERT,
      fragmentShader: GOLDEN_SKY_FRAG,
      side: THREE.BackSide,
    });
    envScene.add(new THREE.Mesh(envGeo, envMat));

    const nextTarget = pmrem.fromScene(envScene, 0.028);
    this.envTarget?.dispose();
    this.envTarget = nextTarget;
    this.scene.environment = nextTarget.texture;

    envGeo.dispose();
    envMat.dispose();
    pmrem.dispose();
  }

  public applyAtmosphere(theme: ThemeMode): void {
    const preset = ATMOSPHERE[theme];
    this.scene.background = new THREE.Color(preset.fog);
    this.scene.fog = new THREE.FogExp2(preset.fog, preset.fogDensity);

    this.skyMat.uniforms.uZenith.value.set(preset.zenith);
    this.skyMat.uniforms.uMid.value.set(preset.mid);
    this.skyMat.uniforms.uHorizon.value.set(preset.horizon);
    this.skyMat.uniforms.uGround.value.set(preset.ground);

    this.sunLight.intensity = preset.sunIntensity;
    this.hemiLight.intensity = preset.hemiIntensity;
    this.fillLight.intensity = preset.fillIntensity;
    this.renderer.toneMappingExposure = preset.exposure;

    for (const pt of this.interiorLights) {
      const weight = (pt.userData.weight as number) ?? 1;
      pt.intensity = preset.interiorIntensity * weight;
    }
  }

  public setTheme(theme: ThemeMode): void {
    this.currentTheme = theme;
    this.applyAtmosphere(theme);
    this.rebuildEnvironment(theme);
  }

  public setJourneyProgress(progress: number): void {
    const p = Math.min(1, Math.max(0, progress));
    const preset = ATMOSPHERE[this.currentTheme];
    // Subtle late-afternoon -> golden dusk progression as visitor ascends to the rooftop
    this.sunLight.intensity = preset.sunIntensity * (1 - p * 0.14);
    this.hemiLight.intensity = preset.hemiIntensity * (1 - p * 0.08);
    for (const pt of this.interiorLights) {
      const weight = (pt.userData.weight as number) ?? 1;
      pt.intensity = preset.interiorIntensity * weight * (1 + p * 0.22);
    }
  }

  public setQualityTier(tier: 'high' | 'balanced'): void {
    const isHigh = tier === 'high';
    const nextSize = isHigh ? 1536 : 1024;
    if (this.sunLight.shadow.mapSize.width !== nextSize) {
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
      this.sunLight.shadow.mapSize.set(nextSize, nextSize);
    }
    this.sunLight.shadow.radius = isHigh ? 2.6 : 1.5;
    this.interiorLights.forEach((pt, idx) => {
      // In Balanced mode keep only the primary atrium & flagship core glow to save per-pixel light passes
      pt.visible = isHigh || idx < 2;
    });
    this.renderer.shadowMap.needsUpdate = true;
  }

  public handleContextRestored(): void {
    this.rebuildEnvironment(this.currentTheme);
    this.renderer.shadowMap.needsUpdate = true;
  }

  public dispose(): void {
    this.scene.remove(this.group);
    if (this.envTarget) {
      this.scene.environment = null;
      this.envTarget.dispose();
      this.envTarget = null;
    }
    this.sunLight.shadow.map?.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables.length = 0;
  }
}
