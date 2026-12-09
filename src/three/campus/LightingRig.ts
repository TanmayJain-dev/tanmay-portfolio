import * as THREE from 'three';
import { type ThemeMode } from '../../data/portfolioData';
import type { AssetRegistry } from '../assets/AssetRegistry';

const SKY_DOME_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_DOME_FRAG = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunGlow;
  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;

    vec3 col;
    if (y >= 0.0) {
      float lowMix = smoothstep(0.0, 0.22, y);
      float highMix = smoothstep(0.16, 0.78, y);
      col = mix(uHorizon, uMid, lowMix);
      col = mix(col, uZenith, highMix);
    } else {
      col = mix(uHorizon, uGround, smoothstep(0.0, -0.18, y));
    }

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float halo = pow(sunDot, 9.0) * 0.22 * uSunGlow + pow(sunDot, 64.0) * 0.34 * uSunGlow;
    float disk = smoothstep(0.9985, 0.9996, sunDot) * 0.55 * uSunGlow;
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
  sunDir: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  sunGlow: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fillColor: string;
  fillIntensity: number;
  interiorIntensity: number;
  exposure: number;
  envIntensity: number;
}

/**
 * True Dual Architectural Lighting:
 * - Light Mode: Crisp architectural afternoon daylight (Kloofendal 48d + Canary Wharf reflections).
 * - Dark Mode: Warm architectural dusk / blue hour (Kloppenheim 06 + warm glowing interiors).
 */
const ATMOSPHERE: Record<ThemeMode, AtmospherePreset> = {
  light: {
    zenith: '#3F74B8',
    mid: '#8CB6E0',
    horizon: '#E4EEF6',
    ground: '#B6AEA4',
    fog: '#D8E3EE',
    fogDensity: 0.0026,
    sunDir: [30, 36, 22],
    sunColor: '#FFF9F0',
    sunIntensity: 2.85,
    sunGlow: 0.75,
    hemiSky: '#CFE4FA',
    hemiGround: '#B6A998',
    hemiIntensity: 1.25,
    fillColor: '#C5DCFA',
    fillIntensity: 0.62,
    interiorIntensity: 0.45,
    exposure: 1.06,
    envIntensity: 1.05,
  },
  dark: {
    zenith: '#14223B',
    mid: '#31476A',
    horizon: '#C68358',
    ground: '#2B2B34',
    fog: '#1F2C42',
    fogDensity: 0.0038,
    sunDir: [-26, 9.5, 24],
    sunColor: '#FFAC6B',
    sunIntensity: 1.38,
    sunGlow: 1.15,
    hemiSky: '#35507D',
    hemiGround: '#4A3D34',
    hemiIntensity: 0.78,
    fillColor: '#5B7DB3',
    fillIntensity: 0.48,
    interiorIntensity: 2.35,
    exposure: 0.96,
    envIntensity: 0.78,
  },
};

export class LightingRig {
  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly group = new THREE.Group();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private readonly skyMat: THREE.ShaderMaterial;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly interiorLights: THREE.PointLight[] = [];

  private currentTheme: ThemeMode;
  private proceduralEnvTarget: THREE.WebGLRenderTarget | null = null;
  private hdriDaylight: THREE.Texture | null = null;
  private hdriDusk: THREE.Texture | null = null;
  private hdriReflections: THREE.Texture | null = null;

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer, initialTheme: ThemeMode) {
    this.scene = scene;
    this.renderer = renderer;
    this.currentTheme = initialTheme;

    const preset = ATMOSPHERE[initialTheme];
    const initialSunDir = new THREE.Vector3(...preset.sunDir).normalize();

    const skyGeo = this.track(new THREE.SphereGeometry(260, 32, 20));
    this.skyMat = this.track(
      new THREE.ShaderMaterial({
        uniforms: {
          uZenith: { value: new THREE.Color(preset.zenith) },
          uMid: { value: new THREE.Color(preset.mid) },
          uHorizon: { value: new THREE.Color(preset.horizon) },
          uGround: { value: new THREE.Color(preset.ground) },
          uSunDir: { value: initialSunDir.clone() },
          uSunColor: { value: new THREE.Color(preset.sunColor) },
          uSunGlow: { value: preset.sunGlow },
        },
        vertexShader: SKY_DOME_VERT,
        fragmentShader: SKY_DOME_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    skyMesh.name = 'DualAtmosphereSkyDome';
    this.group.add(skyMesh);

    this.hemiLight = new THREE.HemisphereLight(
      preset.hemiSky,
      preset.hemiGround,
      preset.hemiIntensity
    );
    this.group.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
    this.sunLight.position.copy(initialSunDir).multiplyScalar(58);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1536, 1536);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 140;
    this.sunLight.shadow.camera.left = -46;
    this.sunLight.shadow.camera.right = 46;
    this.sunLight.shadow.camera.top = 36;
    this.sunLight.shadow.camera.bottom = -28;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.radius = 2.4;
    this.group.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(preset.fillColor, preset.fillIntensity);
    this.fillLight.position.set(-28, 19, -26);
    this.group.add(this.fillLight);

    // Selective warm interior practical lights (capped to 2 in Balanced mode for older iGPUs)
    const interiorSpots: Array<{ pos: [number, number, number]; distance: number; weight: number }> = [
      { pos: [0.5, 6.2, 1.5], distance: 22, weight: 1.45 },    // Triple-height Central Atrium & Sky-Bridge
      { pos: [-12.2, 11.4, 9.8], distance: 18, weight: 1.15 }, // West Wing Cantilevered Upper Volume
      { pos: [12.0, 7.4, 4.5], distance: 16, weight: 1.0 },    // East Wing Bronze Fin Elevation
      { pos: [12.0, 7.4, -5.5], distance: 16, weight: 0.95 },  // South-East Wing
      { pos: [-14.5, 7.4, -2.5], distance: 16, weight: 0.95 }, // West Wing Base
      { pos: [-12.2, 19.0, 1.5], distance: 16, weight: 1.0 },  // West Rooftop Observatory Crown
    ];

    for (const spot of interiorSpots) {
      const pt = new THREE.PointLight(
        '#FFCA88',
        preset.interiorIntensity * spot.weight,
        spot.distance,
        1.5
      );
      pt.position.set(spot.pos[0], spot.pos[1], spot.pos[2]);
      pt.userData = { weight: spot.weight };
      this.interiorLights.push(pt);
      this.group.add(pt);
    }

    this.scene.add(this.group);
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.applyAtmosphere(initialTheme);
    this.rebuildProceduralEnvironment(initialTheme);
  }

  private track<T extends { dispose: () => void }>(res: T): T {
    this.disposables.push(res);
    return res;
  }

  /**
   * Binds loaded Poly Haven 1K HDRI PMREM textures smoothly without flashing.
   * Uses Kloofendal 48d / Canary Wharf for Daylight and Kloppenheim 06 for Dusk.
   */
  public applyHdriAssets(registry: AssetRegistry): void {
    const day = registry.getHdri('hdri_daylight');
    const dusk = registry.getHdri('hdri_dusk');
    const refl = registry.getHdri('hdri_reflections');

    if (day) this.hdriDaylight = day.envMap;
    if (dusk) this.hdriDusk = dusk.envMap;
    if (refl) this.hdriReflections = refl.envMap;

    this.syncEnvironmentTexture();
  }

  private syncEnvironmentTexture(): void {
    const preset = ATMOSPHERE[this.currentTheme];
    if (this.currentTheme === 'light') {
      // Prefer Canary Wharf urban glass reflection map when loaded, else Kloofendal daylight HDRI
      const preferred = this.hdriReflections ?? this.hdriDaylight;
      if (preferred) {
        this.scene.environment = preferred;
        this.scene.environmentIntensity = preset.envIntensity;
        return;
      }
    } else {
      if (this.hdriDusk) {
        this.scene.environment = this.hdriDusk;
        this.scene.environmentIntensity = preset.envIntensity;
        return;
      }
    }

    // Instant fallback before HDRIs finish decoding
    if (this.proceduralEnvTarget) {
      this.scene.environment = this.proceduralEnvTarget.texture;
      this.scene.environmentIntensity = preset.envIntensity;
    }
  }

  private rebuildProceduralEnvironment(theme: ThemeMode): void {
    const preset = ATMOSPHERE[theme];
    const sunDir = new THREE.Vector3(...preset.sunDir).normalize();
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
        uSunDir: { value: sunDir },
        uSunColor: { value: new THREE.Color(preset.sunColor) },
        uSunGlow: { value: preset.sunGlow },
      },
      vertexShader: SKY_DOME_VERT,
      fragmentShader: SKY_DOME_FRAG,
      side: THREE.BackSide,
    });
    envScene.add(new THREE.Mesh(envGeo, envMat));

    const nextTarget = pmrem.fromScene(envScene, 0.028);
    this.proceduralEnvTarget?.dispose();
    this.proceduralEnvTarget = nextTarget;

    envGeo.dispose();
    envMat.dispose();
    pmrem.dispose();

    this.syncEnvironmentTexture();
  }

  public applyAtmosphere(theme: ThemeMode): void {
    const preset = ATMOSPHERE[theme];
    const sunDir = new THREE.Vector3(...preset.sunDir).normalize();

    this.scene.background = new THREE.Color(preset.fog);
    this.scene.fog = new THREE.FogExp2(preset.fog, preset.fogDensity);

    this.skyMat.uniforms.uZenith.value.set(preset.zenith);
    this.skyMat.uniforms.uMid.value.set(preset.mid);
    this.skyMat.uniforms.uHorizon.value.set(preset.horizon);
    this.skyMat.uniforms.uGround.value.set(preset.ground);
    this.skyMat.uniforms.uSunDir.value.copy(sunDir);
    this.skyMat.uniforms.uSunColor.value.set(preset.sunColor);
    this.skyMat.uniforms.uSunGlow.value = preset.sunGlow;

    this.sunLight.position.copy(sunDir).multiplyScalar(58);
    this.sunLight.color.set(preset.sunColor);
    this.sunLight.intensity = preset.sunIntensity;

    this.hemiLight.color.set(preset.hemiSky);
    this.hemiLight.groundColor.set(preset.hemiGround);
    this.hemiLight.intensity = preset.hemiIntensity;

    this.fillLight.color.set(preset.fillColor);
    this.fillLight.intensity = preset.fillIntensity;

    this.renderer.toneMappingExposure = preset.exposure;
    this.scene.environmentIntensity = preset.envIntensity;

    for (const pt of this.interiorLights) {
      const weight = (pt.userData.weight as number) ?? 1;
      pt.intensity = preset.interiorIntensity * weight;
    }

    // Re-bake static shadow map once for the new sun angle
    this.renderer.shadowMap.needsUpdate = true;
  }

  public setTheme(theme: ThemeMode): void {
    this.currentTheme = theme;
    this.applyAtmosphere(theme);
    // Only rebuild procedural fallback if real HDRI for this theme isn't loaded yet
    const hasRealHdri =
      theme === 'light'
        ? Boolean(this.hdriReflections ?? this.hdriDaylight)
        : Boolean(this.hdriDusk);
    if (hasRealHdri) {
      this.syncEnvironmentTexture();
    } else {
      this.rebuildProceduralEnvironment(theme);
    }
  }

  public setJourneyProgress(progress: number): void {
    const p = Math.min(1, Math.max(0, progress));
    const preset = ATMOSPHERE[this.currentTheme];
    // Gentle elevation shift as visitor ascends toward the rooftop crown
    this.sunLight.intensity = preset.sunIntensity * (1 - p * 0.08);
    this.hemiLight.intensity = preset.hemiIntensity * (1 - p * 0.05);
    for (const pt of this.interiorLights) {
      const weight = (pt.userData.weight as number) ?? 1;
      pt.intensity = preset.interiorIntensity * weight * (1 + p * 0.14);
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
    this.sunLight.shadow.radius = isHigh ? 2.4 : 1.4;
    this.interiorLights.forEach((pt, idx) => {
      // Keep only Lobby + North Flagship practicals in Balanced mode to save fragment shader passes
      pt.visible = isHigh || idx < 2;
    });
    this.renderer.shadowMap.needsUpdate = true;
  }

  public handleContextRestored(): void {
    this.rebuildProceduralEnvironment(this.currentTheme);
    this.renderer.shadowMap.needsUpdate = true;
  }

  public dispose(): void {
    this.scene.remove(this.group);
    this.scene.environment = null;
    if (this.proceduralEnvTarget) {
      this.proceduralEnvTarget.dispose();
      this.proceduralEnvTarget = null;
    }
    this.hdriDaylight = null;
    this.hdriDusk = null;
    this.hdriReflections = null;
    this.sunLight.shadow.map?.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables.length = 0;
  }
}
