import * as THREE from 'three';
import type { ThemeMode } from '../../data/portfolioData';
import type { AssetRegistry, LoadedPbrSet } from '../assets/AssetRegistry';

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ProceduralTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Large-format honed architectural limestone/travertine:
 * organic mineral clouding, subtle sedimentary strata, and delicate large-slab
 * hairline reveals (eliminating small repetitive brick/tile grids).
 */
function createLimestoneTextures(maxAnisotropy: number): ProceduralTextureSet {
  const size = 1024;
  const rng = createRng(104729);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  aCtx.fillStyle = '#DCD0BC';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#C4C4C4';
  rCtx.fillRect(0, 0, size, size);

  // Broad organic mineral clouds (subtle warm/cool stone variation)
  for (let i = 0; i < 160; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 55 + rng() * 140;
    const g = aCtx.createRadialGradient(x, y, 4, x, y, rad);
    const warm = rng() > 0.48;
    g.addColorStop(0, warm ? 'rgba(182, 162, 134, 0.065)' : 'rgba(248, 242, 232, 0.065)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = g;
    aCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const rg = rCtx.createRadialGradient(x, y, 4, x, y, rad * 0.9);
    const rv = (176 + rng() * 44) | 0;
    rg.addColorStop(0, `rgba(${rv},${rv},${rv},0.22)`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Subtle natural travertine horizontal sedimentary veins
  for (let v = 0; v < 90; v++) {
    const vy = rng() * size;
    const vh = 2 + rng() * 8;
    const alpha = 0.025 + rng() * 0.04;
    aCtx.fillStyle = rng() > 0.45 ? `rgba(156, 138, 114, ${alpha})` : `rgba(246, 240, 230, ${alpha})`;
    aCtx.fillRect(0, vy, size, vh);
    bCtx.fillStyle = rng() > 0.5 ? 'rgba(112,112,112,0.08)' : 'rgba(152,152,152,0.08)';
    bCtx.fillRect(0, vy, size, vh * 0.7);
  }

  // Fine honed stone micro-pores (restrained, non-noisy)
  for (let i = 0; i < 6500; i++) {
    const gx = rng() * size;
    const gy = rng() * size;
    const dark = rng() > 0.5;
    aCtx.fillStyle = dark ? 'rgba(105, 92, 74, 0.032)' : 'rgba(255, 252, 246, 0.032)';
    aCtx.fillRect(gx, gy, 2.5, 1.5);
    bCtx.fillStyle = dark ? 'rgba(98, 98, 98, 0.07)' : 'rgba(162, 162, 162, 0.06)';
    bCtx.fillRect(gx, gy, 2, 1.5);
  }

  // Large architectural cladding panel seams (only 2 wide courses, asymmetric hairline joints)
  const ySplits = [0, 512];
  const xSplitsPerRow = [
    [160, 740],
    [430, 910],
  ];
  aCtx.fillStyle = 'rgba(120, 108, 92, 0.16)';
  bCtx.fillStyle = 'rgba(72, 72, 72, 0.35)';
  rCtx.fillStyle = 'rgba(220, 220, 220, 0.4)';

  ySplits.forEach((y, rowIdx) => {
    aCtx.fillRect(0, y, size, 1.5);
    bCtx.fillRect(0, y, size, 2);
    rCtx.fillRect(0, y, size, 2);

    const rowH = 512;
    for (const x of xSplitsPerRow[rowIdx]) {
      aCtx.fillRect(x, y, 1.5, rowH);
      bCtx.fillRect(x, y, 2, rowH);
      rCtx.fillRect(x, y, 2, rowH);
    }
  });

  return {
    map: configureTexture(albedoCanvas, true, 0.65, 0.65, maxAnisotropy),
    bumpMap: configureTexture(bumpCanvas, false, 0.65, 0.65, maxAnisotropy),
    roughnessMap: configureTexture(roughCanvas, false, 0.65, 0.65, maxAnisotropy),
  };
}

function createConcreteTextures(maxAnisotropy: number): ProceduralTextureSet {
  const size = 512;
  const rng = createRng(209715);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  aCtx.fillStyle = '#F0EAE0';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#C2C2C2';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 22 + rng() * 64;
    const g = aCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(185, 175, 160, 0.04)' : 'rgba(255, 253, 248, 0.045)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = g;
    aCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const rv = (178 + rng() * 34) | 0;
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.16)`;
    rCtx.beginPath();
    rCtx.arc(x, y, rad * 0.7, 0, Math.PI * 2);
    rCtx.fill();
  }

  for (let i = 0; i < 2000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    bCtx.fillStyle = rng() > 0.5 ? 'rgba(118,118,118,0.09)' : 'rgba(148,148,148,0.09)';
    bCtx.fillRect(x, y, 2, 2);
  }

  return {
    map: configureTexture(albedoCanvas, true, 1.2, 1.2, maxAnisotropy),
    bumpMap: configureTexture(bumpCanvas, false, 1.2, 1.2, maxAnisotropy),
    roughnessMap: configureTexture(roughCanvas, false, 1.2, 1.2, maxAnisotropy),
  };
}

function createTimberTextures(maxAnisotropy: number): ProceduralTextureSet {
  const size = 512;
  const rng = createRng(314159);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const slats = 10;
  const slatW = size / slats;

  for (let s = 0; s < slats; s++) {
    const x = s * slatW;
    const shift = (rng() - 0.5) * 18;
    const r = Math.min(255, Math.max(0, 152 + shift));
    const g = Math.min(255, Math.max(0, 112 + shift * 0.8));
    const b = Math.min(255, Math.max(0, 78 + shift * 0.65));

    aCtx.fillStyle = `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
    aCtx.fillRect(x, 0, slatW, size);

    const bVal = (144 + (rng() - 0.5) * 10) | 0;
    bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
    bCtx.fillRect(x, 0, slatW, size);

    const rVal = (146 + (rng() - 0.5) * 24) | 0;
    rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
    rCtx.fillRect(x, 0, slatW, size);

    for (let gLine = 0; gLine < 24; gLine++) {
      const gx = x + 3 + rng() * (slatW - 6);
      const alpha = 0.05 + rng() * 0.08;
      aCtx.fillStyle = rng() > 0.45 ? `rgba(78, 52, 32, ${alpha})` : `rgba(204, 162, 120, ${alpha * 0.7})`;
      aCtx.fillRect(gx, 0, 1 + rng() * 1.4, size);
    }

    // Soft architectural shadow groove between timber slats
    aCtx.fillStyle = 'rgba(48, 32, 20, 0.48)';
    aCtx.fillRect(x, 0, 2.5, size);
    bCtx.fillStyle = '#3C3C3C';
    bCtx.fillRect(x, 0, 3, size);
    rCtx.fillStyle = '#D4D4D4';
    rCtx.fillRect(x, 0, 3, size);
  }

  return {
    map: configureTexture(albedoCanvas, true, 1.4, 1.4, maxAnisotropy),
    bumpMap: configureTexture(bumpCanvas, false, 1.4, 1.4, maxAnisotropy),
    roughnessMap: configureTexture(roughCanvas, false, 1.4, 1.4, maxAnisotropy),
  };
}

/**
 * Refined large-format honed travertine courtyard paving with subtle hairline joints
 * and organic surface sheen variation.
 */
function createPavingTextures(maxAnisotropy: number): ProceduralTextureSet {
  const size = 1024;
  const rng = createRng(48271);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  aCtx.fillStyle = '#CFC0AA';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#8C8C8C';
  rCtx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const stepX = size / cols;
  const stepY = size / rows;

  for (let row = 0; row < rows; row++) {
    const offset = (row % 2) * (stepX * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * stepX + offset;
      const y = row * stepY;
      const shift = (rng() - 0.5) * 11;
      aCtx.fillStyle = `rgb(${(210 + shift) | 0}, ${(195 + shift * 0.92) | 0}, ${(174 + shift * 0.85) | 0})`;
      aCtx.fillRect(x + 2, y + 2, stepX - 4, stepY - 4);

      const roughVal = (108 + rng() * 36) | 0;
      rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      rCtx.fillRect(x + 2, y + 2, stepX - 4, stepY - 4);
    }
  }

  // Soft natural stone surface variation across slabs
  for (let i = 0; i < 140; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 45 + rng() * 110;
    const g = aCtx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(155, 140, 122, 0.045)' : 'rgba(250, 244, 234, 0.045)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = g;
    aCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Restrained hairline joints (not heavy dark grid lines)
  aCtx.fillStyle = 'rgba(116, 104, 90, 0.22)';
  bCtx.fillStyle = 'rgba(72, 72, 72, 0.4)';
  rCtx.fillStyle = 'rgba(218, 218, 218, 0.5)';
  for (let row = 0; row < rows; row++) {
    const y = row * stepY;
    aCtx.fillRect(0, y, size, 2);
    bCtx.fillRect(0, y, size, 2.5);
    rCtx.fillRect(0, y, size, 2.5);

    const offset = (row % 2) * (stepX * 0.5);
    for (let col = 0; col <= cols; col++) {
      const x = (col * stepX + offset) % size;
      aCtx.fillRect(x, y, 2, stepY);
      bCtx.fillRect(x, y, 2.5, stepY);
      rCtx.fillRect(x, y, 2.5, stepY);
    }
  }

  return {
    map: configureTexture(albedoCanvas, true, 10, 10, maxAnisotropy),
    bumpMap: configureTexture(bumpCanvas, false, 10, 10, maxAnisotropy),
    roughnessMap: configureTexture(roughCanvas, false, 10, 10, maxAnisotropy),
  };
}

/**
 * Alpha-cutout botanical leaf cluster sprite for organic, airy architectural tree canopies
 * and planting beds (eliminates low-poly faceted spheres).
 */
function createBotanicalFoliageTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const rng = createRng(77317);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Subtle inner twigs
  ctx.strokeStyle = 'rgba(76, 62, 46, 0.78)';
  ctx.lineWidth = 2.2;
  for (let t = 0; t < 7; t++) {
    const ang = (t / 7) * Math.PI * 2 + rng() * 0.4;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(ang) * (54 + rng() * 26), 128 + Math.sin(ang) * (54 + rng() * 26));
    ctx.stroke();
  }

  // 64 overlapping elongated olive/ficus leaves
  const leafPalette = ['#4E643E', '#5B7247', '#688051', '#778E5D', '#435836'];
  for (let i = 0; i < 64; i++) {
    const r = Math.sqrt(rng()) * 88;
    const theta = rng() * Math.PI * 2;
    const lx = 128 + Math.cos(theta) * r;
    const ly = 128 + Math.sin(theta) * r;
    const rot = theta + (rng() - 0.5) * 1.2;
    const rx = 13 + rng() * 11;
    const ry = 6 + rng() * 5.5;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = leafPalette[Math.floor(rng() * leafPalette.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Delicate leaf highlight vein
    ctx.strokeStyle = 'rgba(182, 198, 146, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.65, 0);
    ctx.lineTo(rx * 0.65, 0);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft contact-shadow AO decal texture placed under podium, planters, and furniture.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 124);
  g.addColorStop(0, 'rgba(26, 22, 18, 0.44)');
  g.addColorStop(0.55, 'rgba(26, 22, 18, 0.22)');
  g.addColorStop(1, 'rgba(26, 22, 18, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSkylineWindowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const rng = createRng(99173);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#586274';
  ctx.fillRect(0, 0, w, h);

  for (let y = 10; y < h - 10; y += 12) {
    ctx.fillStyle = 'rgba(34, 40, 52, 0.28)';
    ctx.fillRect(0, y, w, 4);

    for (let x = 6; x < w - 6; x += 12) {
      if (rng() > 0.75) {
        const warm = 0.22 + rng() * 0.42;
        ctx.fillStyle = `rgba(246, 204, 144, ${warm})`;
        ctx.fillRect(x, y + 4, 7, 5);
      }
    }
  }

  return configureTexture(canvas, true, 1, 2, maxAnisotropy);
}

export class CampusMaterialLibrary {
  private readonly disposables: Array<{ dispose: () => void }> = [];

  public readonly limestone: THREE.MeshStandardMaterial;
  public readonly limestoneDark: THREE.MeshStandardMaterial;
  public readonly porcelain: THREE.MeshStandardMaterial;
  public readonly timber: THREE.MeshStandardMaterial;
  public readonly bronze: THREE.MeshStandardMaterial;
  public readonly glass: THREE.MeshPhysicalMaterial;
  public readonly balustradeGlass: THREE.MeshPhysicalMaterial;
  public readonly paving: THREE.MeshStandardMaterial;
  public readonly groundApron: THREE.MeshStandardMaterial;

  public readonly interiorFloor: THREE.MeshStandardMaterial;
  public readonly interiorWall: THREE.MeshStandardMaterial;
  public readonly interiorRug: THREE.MeshStandardMaterial;
  public readonly interiorFurnitureDark: THREE.MeshStandardMaterial;
  public readonly interiorFurnitureWood: THREE.MeshStandardMaterial;
  public readonly interiorFabricWarm: THREE.MeshStandardMaterial;
  public readonly monitorScreen: THREE.MeshStandardMaterial;
  public readonly warmLightFixture: THREE.MeshStandardMaterial;
  public readonly accentCobalt: THREE.MeshStandardMaterial;
  public readonly accentPersimmon: THREE.MeshStandardMaterial;

  public readonly soil: THREE.MeshStandardMaterial;
  public readonly bark: THREE.MeshStandardMaterial;
  public readonly foliageCard: THREE.MeshStandardMaterial;
  public readonly contactShadow: THREE.MeshBasicMaterial;
  public readonly skylineTower: THREE.MeshStandardMaterial;

  constructor(maxAnisotropy: number) {
    const stoneTex = createLimestoneTextures(maxAnisotropy);
    const concreteTex = createConcreteTextures(maxAnisotropy);
    const timberTex = createTimberTextures(maxAnisotropy);
    const pavingTex = createPavingTextures(maxAnisotropy);
    const foliageTex = createBotanicalFoliageTexture(maxAnisotropy);
    const shadowTex = createContactShadowTexture();
    const skylineTex = createSkylineWindowTexture(maxAnisotropy);

    this.trackSet(stoneTex);
    this.trackSet(concreteTex);
    this.trackSet(timberTex);
    this.trackSet(pavingTex);
    this.track(foliageTex);
    this.track(shadowTex);
    this.track(skylineTex);

    this.limestone = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#E4D7C3'),
        map: stoneTex.map,
        bumpMap: stoneTex.bumpMap,
        bumpScale: 0.009,
        roughnessMap: stoneTex.roughnessMap,
        roughness: 0.8,
        metalness: 0.02,
      })
    );

    this.limestoneDark = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#C5B29A'),
        map: stoneTex.map,
        bumpMap: stoneTex.bumpMap,
        bumpScale: 0.011,
        roughnessMap: stoneTex.roughnessMap,
        roughness: 0.84,
        metalness: 0.02,
      })
    );

    this.porcelain = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#F4F0E7'),
        map: concreteTex.map,
        bumpMap: concreteTex.bumpMap,
        bumpScale: 0.006,
        roughnessMap: concreteTex.roughnessMap,
        roughness: 0.74,
        metalness: 0.02,
      })
    );

    this.timber = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#A67C5B'),
        map: timberTex.map,
        bumpMap: timberTex.bumpMap,
        bumpScale: 0.014,
        roughnessMap: timberTex.roughnessMap,
        roughness: 0.6,
        metalness: 0.03,
      })
    );

    this.bronze = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#2A2622'),
        roughness: 0.34,
        metalness: 0.82,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );

    // Architectural low-iron glazing: clearly readable glass sheen + reflections while keeping interiors legible
    this.glass = this.track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#CFE2E2'),
        transparent: true,
        opacity: 0.33,
        roughness: 0.05,
        metalness: 0.1,
        ior: 1.52,
        reflectivity: 0.92,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.85,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );

    this.balustradeGlass = this.track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#CBE0DF'),
        transparent: true,
        opacity: 0.26,
        roughness: 0.06,
        metalness: 0.08,
        reflectivity: 0.86,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.6,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );

    this.paving = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#D9CBB6'),
        map: pavingTex.map,
        bumpMap: pavingTex.bumpMap,
        bumpScale: 0.008,
        roughnessMap: pavingTex.roughnessMap,
        roughness: 0.5,
        metalness: 0.04,
        envMapIntensity: 0.95,
      })
    );

    this.groundApron = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#9D9285'),
        roughness: 0.92,
        metalness: 0.02,
      })
    );

    this.interiorFloor = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#CFC0AA'),
        roughness: 0.44,
        metalness: 0.04,
      })
    );

    this.interiorWall = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#F3EDE3'),
        roughness: 0.85,
        metalness: 0.01,
      })
    );

    this.interiorRug = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#7C766E'),
        roughness: 0.95,
        metalness: 0.0,
      })
    );

    this.interiorFurnitureDark = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#343B48'),
        roughness: 0.74,
        metalness: 0.08,
      })
    );

    this.interiorFurnitureWood = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#866044'),
        roughness: 0.54,
        metalness: 0.04,
      })
    );

    this.interiorFabricWarm = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#B5A48F'),
        roughness: 0.9,
        metalness: 0.0,
      })
    );

    this.monitorScreen = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#DCE7F2'),
        emissive: new THREE.Color('#9EBAD6'),
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.15,
      })
    );

    this.warmLightFixture = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FFF4E0'),
        emissive: new THREE.Color('#F4BE72'),
        emissiveIntensity: 1.2,
        roughness: 0.32,
        metalness: 0.0,
      })
    );

    this.accentCobalt = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#315BE8'),
        emissive: new THREE.Color('#315BE8'),
        emissiveIntensity: 0.32,
        roughness: 0.35,
        metalness: 0.25,
      })
    );

    this.accentPersimmon = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#E9785B'),
        emissive: new THREE.Color('#E9785B'),
        emissiveIntensity: 0.32,
        roughness: 0.4,
        metalness: 0.2,
      })
    );

    this.soil = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#3E342B'),
        roughness: 0.96,
        metalness: 0.0,
      })
    );

    this.bark = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#5C4B3D'),
        roughness: 0.9,
        metalness: 0.0,
      })
    );

    this.foliageCard = this.track(
      new THREE.MeshStandardMaterial({
        map: foliageTex,
        alphaTest: 0.42,
        roughness: 0.78,
        metalness: 0.02,
        side: THREE.DoubleSide,
      })
    );

    this.contactShadow = this.track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );

    this.skylineTower = this.track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#7B8494'),
        map: skylineTex,
        roughness: 0.86,
        metalness: 0.08,
      })
    );
  }

  private track<T extends { dispose: () => void }>(res: T): T {
    this.disposables.push(res);
    return res;
  }

  private trackSet(set: ProceduralTextureSet): void {
    this.track(set.map);
    this.track(set.bumpMap);
    this.track(set.roughnessMap);
  }

  private currentQuality: 'high' | 'balanced' = 'high';
  private currentTheme: ThemeMode = 'dark';

  private bindPbrSet(
    mat: THREE.MeshStandardMaterial,
    set: LoadedPbrSet | undefined,
    opts: {
      repeat?: [number, number];
      normalScale?: number;
      roughness?: number;
      metalness?: number;
      tint?: string;
    }
  ): void {
    if (!set) return;
    const rx = opts.repeat?.[0] ?? 1;
    const ry = opts.repeat?.[1] ?? 1;
    const applyRepeat = (t?: THREE.Texture) => {
      if (!t) return;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.needsUpdate = true;
    };

    applyRepeat(set.color);
    applyRepeat(set.normal);
    applyRepeat(set.roughness);
    applyRepeat(set.metalness);

    mat.map = set.color;
    mat.bumpMap = null;
    mat.normalMap = set.normal ?? null;
    if (set.normal) {
      const ns = opts.normalScale ?? 0.42;
      mat.normalScale.set(ns, ns);
    }
    mat.roughnessMap = set.roughness ?? null;
    if (opts.roughness !== undefined) mat.roughness = opts.roughness;
    if (set.metalness) {
      mat.metalnessMap = set.metalness;
      mat.metalness = opts.metalness ?? 0.85;
    } else if (opts.metalness !== undefined) {
      mat.metalness = opts.metalness;
    }
    if (opts.tint) {
      mat.color.set(opts.tint);
    }
    mat.needsUpdate = true;
  }

  /**
   * Upgrades procedural fallback surfaces in-place with verified 1K WebP ambientCG CC0 PBR maps.
   * Safe to invoke after Stage 1 (critical) and again after Stage 2 (deferred).
   */
  public applyLoadedPbrSets(registry: AssetRegistry): void {
    this.bindPbrSet(this.limestone, registry.getPbrSet('pbr_travertine'), {
      repeat: [1, 1],
      normalScale: 0.44,
      roughness: 0.78,
      metalness: 0.02,
      tint: '#F2EAE0',
    });
    this.bindPbrSet(this.limestoneDark, registry.getPbrSet('pbr_travertine'), {
      repeat: [1, 1],
      normalScale: 0.5,
      roughness: 0.84,
      metalness: 0.02,
      tint: '#C9BEB0',
    });

    this.bindPbrSet(this.porcelain, registry.getPbrSet('pbr_concrete'), {
      repeat: [1, 1],
      normalScale: 0.34,
      roughness: 0.86,
      metalness: 0.03,
      tint: '#EAE6DF',
    });

    this.bindPbrSet(this.timber, registry.getPbrSet('pbr_wood_oak'), {
      repeat: [1, 1],
      normalScale: 0.4,
      roughness: 0.62,
      metalness: 0.04,
      tint: '#D4A882',
    });
    this.bindPbrSet(this.interiorFloor, registry.getPbrSet('pbr_wood_oak'), {
      repeat: [1, 1],
      normalScale: 0.32,
      roughness: 0.52,
      metalness: 0.04,
      tint: '#DFC4A6',
    });

    this.bindPbrSet(this.bronze, registry.getPbrSet('pbr_metal_bronze'), {
      repeat: [2, 2],
      normalScale: 0.28,
      roughness: 0.34,
      metalness: 0.84,
      tint: '#36302B',
    });

    this.bindPbrSet(this.paving, registry.getPbrSet('pbr_paving'), {
      repeat: [10, 10],
      normalScale: 0.48,
      roughness: 0.88,
      metalness: 0.02,
      tint: '#DDD6CB',
    });
    this.bindPbrSet(this.groundApron, registry.getPbrSet('pbr_paving'), {
      repeat: [24, 24],
      normalScale: 0.35,
      roughness: 0.92,
      metalness: 0.02,
      tint: '#B5AEA5',
    });
    this.bindPbrSet(this.skylineTower, registry.getPbrSet('pbr_facade_context'), {
      repeat: [2, 6],
      normalScale: 0.36,
      roughness: 0.48,
      metalness: 0.55,
      tint: '#8D98A8',
    });
  }

  public setTheme(theme: ThemeMode): void {
    this.currentTheme = theme;
    const isDay = theme === 'light';
    const isHigh = this.currentQuality === 'high';

    if (this.glass instanceof THREE.MeshPhysicalMaterial) {
      this.glass.transmission = 0;
      this.glass.opacity = isDay ? 0.42 : 0.26;
      this.glass.roughness = isDay ? 0.05 : 0.07;
      this.glass.metalness = isDay ? 0.16 : 0.1;
      this.glass.color.set(isDay ? '#D4E4F2' : '#9EB4CE');
      this.glass.envMapIntensity = isHigh ? (isDay ? 2.1 : 1.45) : (isDay ? 1.35 : 0.95);
      this.glass.needsUpdate = true;
    }

    if (this.balustradeGlass instanceof THREE.MeshPhysicalMaterial) {
      this.balustradeGlass.transmission = 0;
      this.balustradeGlass.opacity = isDay ? 0.32 : 0.24;
      this.balustradeGlass.envMapIntensity = isHigh ? 1.65 : 1.05;
      this.balustradeGlass.needsUpdate = true;
    }

    this.warmLightFixture.emissiveIntensity = isDay ? 0.45 : 1.95;
    this.monitorScreen.emissiveIntensity = isDay ? 0.4 : 1.15;
    this.skylineTower.color.set(isDay ? '#9DA7B6' : '#586478');
  }

  public setQualityTier(tier: 'high' | 'balanced'): void {
    this.currentQuality = tier;
    const useClearcoat = tier === 'high';
    if (this.glass instanceof THREE.MeshPhysicalMaterial) {
      this.glass.transmission = 0;
      this.glass.clearcoat = useClearcoat ? 0.9 : 0.0;
    }
    if (this.balustradeGlass instanceof THREE.MeshPhysicalMaterial) {
      this.balustradeGlass.transmission = 0;
      this.balustradeGlass.clearcoat = useClearcoat ? 0.85 : 0.0;
    }
    this.setTheme(this.currentTheme);
  }

  public dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables.length = 0;
  }
}
