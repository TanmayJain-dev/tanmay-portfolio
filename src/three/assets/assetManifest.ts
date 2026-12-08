export type AssetKind = 'glb' | 'hdri' | 'pbr';
export type AssetStage = 'critical' | 'deferred';
export type AssetAvailability = 'ready' | 'pending_manual_download';
export type AssetLicence = 'CC0-1.0' | 'CC-BY-4.0';

export interface AssetBaseEntry {
  id: string;
  name: string;
  kind: AssetKind;
  stage: AssetStage;
  availability: AssetAvailability;
  source: 'Poly Haven' | 'ambientCG' | 'Sketchfab';
  author: string;
  licence: AssetLicence;
  licenceUrl: string;
  sourceUrl: string;
  attributionRequired: boolean;
  attributionText: string;
  notes?: string;
}

export interface GlbAssetEntry extends AssetBaseEntry {
  kind: 'glb';
  url: string;
  dracoCompressed: boolean;
  rawSizeKb?: number;
  optimizedSizeKb?: number;
  trianglesBefore?: number;
  trianglesAfter?: number;
  maxTexturePx?: number;
}

export interface HdriAssetEntry extends AssetBaseEntry {
  kind: 'hdri';
  url: string;
  resolution: '1k' | '2k';
  sizeKb: number;
  role: 'daylight' | 'dusk' | 'reflections';
}

export interface PbrAssetEntry extends AssetBaseEntry {
  kind: 'pbr';
  baseUrl: string;
  maps: {
    color: string;
    normal?: string;
    roughness?: string;
    metalness?: string;
  };
  resolutionPx: number;
  rawZipSizeKb: number;
  optimizedSizeKb: number;
}

export type ManifestAsset = GlbAssetEntry | HdriAssetEntry | PbrAssetEntry;

const CC0_URL = 'https://creativecommons.org/publicdomain/zero/1.0/';
const CC_BY_URL = 'https://creativecommons.org/licenses/by/4.0/';

/**
 * Verified Phase 1 Asset Manifest.
 * - `availability: 'ready'` entries are downloaded, inspected, optimized, and bundled under `public/`.
 * - `availability: 'pending_manual_download'` entries are verified CC-BY 4.0 Sketchfab assets that
 *   require an authenticated Sketchfab download before optimization into `public/models/`.
 */
export const ASSET_MANIFEST: ManifestAsset[] = [
  // ===================== HDRIS (POLY HAVEN — CC0) =====================
  {
    id: 'hdri_daylight',
    name: 'Kloofendal 48d Partly Cloudy (Pure Sky)',
    kind: 'hdri',
    stage: 'critical',
    availability: 'ready',
    source: 'Poly Haven',
    author: 'Greg Zaal & Jarod Guest',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky',
    attributionRequired: false,
    attributionText: 'Kloofendal 48d Partly Cloudy (Pure Sky) via Poly Haven (CC0)',
    url: '/hdris/kloofendal_48d_partly_cloudy_puresky_1k.hdr',
    resolution: '1k',
    sizeKb: 1401.5,
    role: 'daylight',
  },
  {
    id: 'hdri_reflections',
    name: 'Canary Wharf',
    kind: 'hdri',
    stage: 'deferred',
    availability: 'ready',
    source: 'Poly Haven',
    author: 'Andreas Mischok',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://polyhaven.com/a/canary_wharf',
    attributionRequired: false,
    attributionText: 'Canary Wharf HDRI via Poly Haven (CC0)',
    url: '/hdris/canary_wharf_1k.hdr',
    resolution: '1k',
    sizeKb: 1619.5,
    role: 'reflections',
  },
  {
    id: 'hdri_dusk',
    name: 'Kloppenheim 06 (Pure Sky)',
    kind: 'hdri',
    stage: 'deferred',
    availability: 'ready',
    source: 'Poly Haven',
    author: 'Greg Zaal',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://polyhaven.com/a/kloppenheim_06_puresky',
    attributionRequired: false,
    attributionText: 'Kloppenheim 06 (Pure Sky) via Poly Haven (CC0)',
    url: '/hdris/kloppenheim_06_puresky_1k.hdr',
    resolution: '1k',
    sizeKb: 1145.7,
    role: 'dusk',
  },

  // ===================== PBR TEXTURES (ambientCG — CC0) =====================
  {
    id: 'pbr_travertine',
    name: 'Travertine 009',
    kind: 'pbr',
    stage: 'critical',
    availability: 'ready',
    source: 'ambientCG',
    author: 'Lennart Demes (ambientCG)',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://ambientcg.com/view?id=Travertine009',
    attributionRequired: false,
    attributionText: 'Travertine009 via ambientCG (CC0)',
    baseUrl: '/textures/Travertine009',
    maps: { color: 'color.webp', normal: 'normal.webp', roughness: 'roughness.webp' },
    resolutionPx: 1024,
    rawZipSizeKb: 8902.6,
    optimizedSizeKb: 93.9,
  },
  {
    id: 'pbr_concrete',
    name: 'Concrete 034',
    kind: 'pbr',
    stage: 'critical',
    availability: 'ready',
    source: 'ambientCG',
    author: 'Lennart Demes (ambientCG)',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://ambientcg.com/view?id=Concrete034',
    attributionRequired: false,
    attributionText: 'Concrete034 via ambientCG (CC0)',
    baseUrl: '/textures/Concrete034',
    maps: { color: 'color.webp', normal: 'normal.webp', roughness: 'roughness.webp' },
    resolutionPx: 1024,
    rawZipSizeKb: 10350.3,
    optimizedSizeKb: 289.8,
  },
  {
    id: 'pbr_metal_bronze',
    name: 'Metal 049 A',
    kind: 'pbr',
    stage: 'critical',
    availability: 'ready',
    source: 'ambientCG',
    author: 'Lennart Demes (ambientCG)',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://ambientcg.com/view?id=Metal049A',
    attributionRequired: false,
    attributionText: 'Metal049A via ambientCG (CC0)',
    baseUrl: '/textures/Metal049A',
    maps: {
      color: 'color.webp',
      normal: 'normal.webp',
      roughness: 'roughness.webp',
      metalness: 'metalness.webp',
    },
    resolutionPx: 1024,
    rawZipSizeKb: 7020.4,
    optimizedSizeKb: 11.9,
  },
  {
    id: 'pbr_wood_oak',
    name: 'Wood Floor 051',
    kind: 'pbr',
    stage: 'critical',
    availability: 'ready',
    source: 'ambientCG',
    author: 'Lennart Demes (ambientCG)',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://ambientcg.com/view?id=WoodFloor051',
    attributionRequired: false,
    attributionText: 'WoodFloor051 via ambientCG (CC0)',
    baseUrl: '/textures/WoodFloor051',
    maps: { color: 'color.webp', normal: 'normal.webp', roughness: 'roughness.webp' },
    resolutionPx: 1024,
    rawZipSizeKb: 16042.2,
    optimizedSizeKb: 158.6,
  },
  {
    id: 'pbr_paving',
    name: 'Paving Stones 153',
    kind: 'pbr',
    stage: 'deferred',
    availability: 'ready',
    source: 'ambientCG',
    author: 'Lennart Demes (ambientCG)',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://ambientcg.com/view?id=PavingStones153',
    attributionRequired: false,
    attributionText: 'PavingStones153 via ambientCG (CC0)',
    baseUrl: '/textures/PavingStones153',
    maps: { color: 'color.webp', normal: 'normal.webp', roughness: 'roughness.webp' },
    resolutionPx: 1024,
    rawZipSizeKb: 13908.9,
    optimizedSizeKb: 534.1,
  },
  {
    id: 'pbr_facade_context',
    name: 'Facade 021 A',
    kind: 'pbr',
    stage: 'deferred',
    availability: 'ready',
    source: 'ambientCG',
    author: 'Lennart Demes (ambientCG)',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://ambientcg.com/view?id=Facade021A',
    attributionRequired: false,
    attributionText: 'Facade021A via ambientCG (CC0)',
    baseUrl: '/textures/Facade021A',
    maps: {
      color: 'color.webp',
      normal: 'normal.webp',
      roughness: 'roughness.webp',
      metalness: 'metalness.webp',
    },
    resolutionPx: 1024,
    rawZipSizeKb: 13782.4,
    optimizedSizeKb: 267.3,
  },

  // ===================== OPTIMIZED 3D MODELS (POLY HAVEN — CC0) =====================
  {
    id: 'model_lounge_chair',
    name: 'Modern Arm Chair 01',
    kind: 'glb',
    stage: 'critical',
    availability: 'ready',
    source: 'Poly Haven',
    author: 'Poly Haven Contributors',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://polyhaven.com/a/modern_arm_chair_01',
    attributionRequired: false,
    attributionText: 'Modern Arm Chair 01 via Poly Haven (CC0)',
    url: '/models/modern_arm_chair_01.glb',
    dracoCompressed: true,
    rawSizeKb: 2634.8,
    optimizedSizeKb: 579.9,
    trianglesBefore: 8916,
    trianglesAfter: 8916,
    maxTexturePx: 1024,
  },
  {
    id: 'model_coffee_table_01',
    name: 'Modern Coffee Table 01',
    kind: 'glb',
    stage: 'critical',
    availability: 'ready',
    source: 'Poly Haven',
    author: 'Amin (Poly Haven)',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://polyhaven.com/a/modern_coffee_table_01',
    attributionRequired: false,
    attributionText: 'Modern Coffee Table 01 via Poly Haven (CC0)',
    url: '/models/modern_coffee_table_01.glb',
    dracoCompressed: true,
    rawSizeKb: 1300.1,
    optimizedSizeKb: 263.7,
    trianglesBefore: 4504,
    trianglesAfter: 4504,
    maxTexturePx: 1024,
  },
  {
    id: 'model_potted_plant_04',
    name: 'Potted Plant 04',
    kind: 'glb',
    stage: 'critical',
    availability: 'ready',
    source: 'Poly Haven',
    author: 'Poly Haven Contributors',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://polyhaven.com/a/potted_plant_04',
    attributionRequired: false,
    attributionText: 'Potted Plant 04 via Poly Haven (CC0)',
    url: '/models/potted_plant_04.glb',
    dracoCompressed: true,
    rawSizeKb: 2072.9,
    optimizedSizeKb: 519.0,
    trianglesBefore: 8929,
    trianglesAfter: 8929,
    maxTexturePx: 1024,
  },
  {
    id: 'model_coffee_table_02',
    name: 'Modern Coffee Table 02',
    kind: 'glb',
    stage: 'deferred',
    availability: 'ready',
    source: 'Poly Haven',
    author: 'Amin (Poly Haven)',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://polyhaven.com/a/modern_coffee_table_02',
    attributionRequired: false,
    attributionText: 'Modern Coffee Table 02 via Poly Haven (CC0)',
    url: '/models/modern_coffee_table_02.glb',
    dracoCompressed: true,
    rawSizeKb: 2886.5,
    optimizedSizeKb: 488.3,
    trianglesBefore: 13645,
    trianglesAfter: 13645,
    maxTexturePx: 1024,
  },
  {
    id: 'model_potted_plant_02',
    name: 'Potted Plant 02',
    kind: 'glb',
    stage: 'deferred',
    availability: 'ready',
    source: 'Poly Haven',
    author: 'Poly Haven Contributors',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://polyhaven.com/a/potted_plant_02',
    attributionRequired: false,
    attributionText: 'Potted Plant 02 via Poly Haven (CC0)',
    url: '/models/potted_plant_02.glb',
    dracoCompressed: true,
    rawSizeKb: 2572.9,
    optimizedSizeKb: 823.5,
    trianglesBefore: 69806,
    trianglesAfter: 18911,
    maxTexturePx: 1024,
    notes: 'Decimated with Meshopt simplifier (ratio 0.25) and Draco compressed.',
  },
  {
    id: 'model_terrace_set',
    name: 'Outdoor Table Chair Set 01',
    kind: 'glb',
    stage: 'deferred',
    availability: 'ready',
    source: 'Poly Haven',
    author: 'Poly Haven Contributors',
    licence: 'CC0-1.0',
    licenceUrl: CC0_URL,
    sourceUrl: 'https://polyhaven.com/a/outdoor_table_chair_set_01',
    attributionRequired: false,
    attributionText: 'Outdoor Table Chair Set 01 via Poly Haven (CC0)',
    url: '/models/outdoor_table_chair_set_01.glb',
    dracoCompressed: true,
    rawSizeKb: 1213.3,
    optimizedSizeKb: 733.0,
    trianglesBefore: 9828,
    trianglesAfter: 9828,
    maxTexturePx: 1024,
  },

  // ===================== SKETCHFAB CC-BY 4.0 (REQUIRES LOGGED-IN DOWNLOAD) =====================
  {
    id: 'sf_atrium_stair',
    name: 'Modern stair mono stringer and maple treads',
    kind: 'glb',
    stage: 'critical',
    availability: 'pending_manual_download',
    source: 'Sketchfab',
    author: 'www.3dstairdesign.com',
    licence: 'CC-BY-4.0',
    licenceUrl: CC_BY_URL,
    sourceUrl: 'https://sketchfab.com/3d-models/modern-stair-mono-stringer-and-maple-treads-2041f43087c547ed9a3013b0152bd332',
    attributionRequired: true,
    attributionText: '"Modern stair mono stringer and maple treads" by www.3dstairdesign.com (CC-BY 4.0)',
    url: '/models/sf_atrium_stair.glb',
    dracoCompressed: true,
    trianglesBefore: 22229,
    notes: 'Sketchfab download requires free logged-in session; loader degrades gracefully until placed.',
  },
  {
    id: 'sf_reception_desk',
    name: 'Modern Reception Desk | Marble, Wood & Metal Tri',
    kind: 'glb',
    stage: 'critical',
    availability: 'pending_manual_download',
    source: 'Sketchfab',
    author: 'CG Lads',
    licence: 'CC-BY-4.0',
    licenceUrl: CC_BY_URL,
    sourceUrl: 'https://sketchfab.com/3d-models/modern-reception-desk-marble-wood-metal-tri-e249711a3f8747baaaa37d606bc36d82',
    attributionRequired: true,
    attributionText: '"Modern Reception Desk | Marble, Wood & Metal Tri" by CG Lads (CC-BY 4.0)',
    url: '/models/sf_reception_desk.glb',
    dracoCompressed: true,
    trianglesBefore: 3015,
    notes: 'Sketchfab download requires free logged-in session.',
  },
  {
    id: 'sf_exec_desk',
    name: 'Modern Wood Executive Desk',
    kind: 'glb',
    stage: 'deferred',
    availability: 'pending_manual_download',
    source: 'Sketchfab',
    author: 'JohnnyP',
    licence: 'CC-BY-4.0',
    licenceUrl: CC_BY_URL,
    sourceUrl: 'https://sketchfab.com/3d-models/modern-wood-executive-desk-395c6e2b13bc4e8fab28ba430dd2a3ed',
    attributionRequired: true,
    attributionText: '"Modern Wood Executive Desk" by JohnnyP (CC-BY 4.0)',
    url: '/models/sf_exec_desk.glb',
    dracoCompressed: true,
    trianglesBefore: 720,
    notes: 'Sketchfab download requires free logged-in session.',
  },
  {
    id: 'sf_office_chair',
    name: 'Office Chair',
    kind: 'glb',
    stage: 'deferred',
    availability: 'pending_manual_download',
    source: 'Sketchfab',
    author: 'AK STUDIO',
    licence: 'CC-BY-4.0',
    licenceUrl: CC_BY_URL,
    sourceUrl: 'https://sketchfab.com/3d-models/office-chair-2206e982ea5f40b5be49390308de2db3',
    attributionRequired: true,
    attributionText: '"Office Chair" by AK STUDIO (CC-BY 4.0)',
    url: '/models/sf_office_chair.glb',
    dracoCompressed: true,
    trianglesBefore: 30816,
    notes: 'Decimate to <4k tris after Sketchfab download.',
  },
  {
    id: 'sf_context_atlanta',
    name: '[FREE] Atlanta, Corperate Office Building',
    kind: 'glb',
    stage: 'deferred',
    availability: 'pending_manual_download',
    source: 'Sketchfab',
    author: '99.Miles',
    licence: 'CC-BY-4.0',
    licenceUrl: CC_BY_URL,
    sourceUrl: 'https://sketchfab.com/3d-models/free-atlanta-corperate-office-building-d96380fb001345cca9a9be121f3e43d5',
    attributionRequired: true,
    attributionText: '"[FREE] Atlanta, Corperate Office Building" by 99.Miles (CC-BY 4.0)',
    url: '/models/sf_context_atlanta.glb',
    dracoCompressed: true,
    trianglesBefore: 37290,
    notes: 'Surrounding corporate district context building.',
  },
  {
    id: 'sf_context_london',
    name: '[FREE] London Skyscraper',
    kind: 'glb',
    stage: 'deferred',
    availability: 'pending_manual_download',
    source: 'Sketchfab',
    author: '99.Miles',
    licence: 'CC-BY-4.0',
    licenceUrl: CC_BY_URL,
    sourceUrl: 'https://sketchfab.com/3d-models/free-london-skyscraper-52b73f6ea18a440cb42734840d5edc72',
    attributionRequired: true,
    attributionText: '"[FREE] London Skyscraper" by 99.Miles (CC-BY 4.0)',
    url: '/models/sf_context_london.glb',
    dracoCompressed: true,
    trianglesBefore: 142785,
    notes: 'Decimate to <25k tris for neighboring skyline LOD.',
  },
];

export function getManifestEntry(id: string): ManifestAsset | undefined {
  return ASSET_MANIFEST.find((a) => a.id === id);
}

export function getManifestByStage(stage: AssetStage, onlyReady = true): ManifestAsset[] {
  return ASSET_MANIFEST.filter(
    (a) => a.stage === stage && (!onlyReady || a.availability === 'ready')
  );
}
