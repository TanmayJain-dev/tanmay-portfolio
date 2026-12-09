import * as THREE from 'three';
import { PROJECT_SUITES, type CubeFace, type ProjectSuite } from '../../data/portfolioData';
import type { AssetRegistry } from '../assets/AssetRegistry';
import { CampusMaterialLibrary } from './materials';

export interface SuiteAnchor {
  suite: ProjectSuite;
  worldPos: THREE.Vector3;
  worldNormal: THREE.Vector3;
  hitMesh: THREE.Mesh;
}

interface BaySpec {
  center: THREE.Vector3;
  width: number;
  height: number;
  depth: number;
  rotY: number;
  mullionCount: number;
  suite?: ProjectSuite;
  hasBriseSoleil?: boolean;
  hasSunShelf?: boolean;
  roomVariant?: number;
}

interface PendingBox {
  parent: THREE.Object3D;
  w: number;
  h: number;
  d: number;
  x: number;
  y: number;
  z: number;
  mat: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
}

const FACE_NORMALS: Record<CubeFace, THREE.Vector3> = {
  north: new THREE.Vector3(0, 0, 1),
  east: new THREE.Vector3(1, 0, 0),
  south: new THREE.Vector3(0, 0, -1),
  west: new THREE.Vector3(-1, 0, 0),
};

/**
 * Unified 4-Floor Architectural Elevation Datums (Exact, Zero Discrepancies):
 *   Ground Plaza Datum  =  0.00 m
 *   Level 1 FFL (Plinth)=  0.80 m  (Floor-to-floor: 4.80 m)
 *   Level 2 FFL         =  5.60 m  (Floor-to-floor: 4.00 m)
 *   Level 3 FFL         =  9.60 m  (Floor-to-floor: 4.00 m — Sky-Bridge & Cantilever Base)
 *   Level 4 FFL         = 13.60 m  (Floor-to-floor: 4.00 m — East Wing Stepped Terrace)
 *   Main Roof Slab Top  = 17.60 m  (West Crown Observatory + Floating Pergola up to 20.60 m)
 */
const L1_FFL = 0.8;
const L2_FFL = 5.6;
const L3_FFL = 9.6;
const L4_FFL = 13.6;
const ROOF_TOP = 17.6;

export class CampusExterior {
  public readonly root = new THREE.Group();
  public readonly interactables: THREE.Object3D[] = [];
  public readonly suiteAnchors = new Map<string, SuiteAnchor>();

  private readonly mats: CampusMaterialLibrary;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly extraMaterials: THREE.Material[] = [];
  private readonly pendingBoxes: PendingBox[] = [];
  private readonly unitBoxGeo: THREE.BoxGeometry;
  private readonly loadedModelsGroup = new THREE.Group();
  private readonly mountedModelIds = new Set<string>();
  private readonly proceduralLobbyLounge = new THREE.Group();

  constructor(mats: CampusMaterialLibrary) {
    this.mats = mats;
    this.root.name = 'HeadquartersTwinWingExterior';
    this.unitBoxGeo = this.trackGeo(new THREE.BoxGeometry(1, 1, 1));

    this.buildSitePlazaAndReflectingPool();
    this.buildAsymmetricTwinWingStructure();
    this.buildTripleHeightAtriumInterior();
    this.buildWingFacadesAndSuiteBays();
    this.buildEastSteppedTerrace();
    this.buildWestCrownPavilionAndPergola();
    this.buildLandscapingAndPerimeter();
    this.buildDistantSkyline();

    this.loadedModelsGroup.name = 'LoadedCC0Models';
    this.root.add(this.loadedModelsGroup);
    this.flushInstancedBoxes();
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.extraMaterials.push(m);
    return m;
  }

  private addBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ): void {
    this.pendingBoxes.push({ parent, w, h, d, x, y, z, mat, castShadow, receiveShadow });
  }

  /**
   * World-space UV-scaled architectural block (1 texture tile = tileSize meters) so
   * Travertine009, Concrete034, and WoodFloor051 never stretch on tall piers or wide cantilevers.
   */
  private addArchitecturalBlock(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    tileSize = 2.6,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh {
    const geo = this.trackGeo(new THREE.BoxGeometry(w, h, d));
    const uv = geo.attributes.uv;
    const faceScales: Array<[number, number]> = [
      [d / tileSize, h / tileSize],
      [d / tileSize, h / tileSize],
      [w / tileSize, d / tileSize],
      [w / tileSize, d / tileSize],
      [w / tileSize, h / tileSize],
      [w / tileSize, h / tileSize],
    ];
    for (let f = 0; f < 6; f++) {
      const [su, sv] = faceScales[f];
      for (let v = 0; v < 4; v++) {
        const idx = f * 4 + v;
        uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
      }
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  }

  /**
   * Mounts verified Phase 1 Draco-compressed CC0 models into the visible triple-height lobby
   * and stepped East/West terraces via shared geometry/material clones. Gracefully skips missing assets.
   */
  public attachLoadedModels(registry: AssetRegistry): void {
    const mount = (
      id: string,
      placements: Array<{ pos: [number, number, number]; rotY?: number; scale?: number }>
    ) => {
      if (this.mountedModelIds.has(id)) return;
      const sample = registry.cloneModelScene(id);
      if (!sample) return;
      this.mountedModelIds.add(id);

      placements.forEach((p, idx) => {
        const inst = idx === 0 ? sample : registry.cloneModelScene(id);
        if (!inst) return;
        inst.position.set(p.pos[0], p.pos[1], p.pos[2]);
        if (p.rotY) inst.rotation.y = p.rotY;
        if (p.scale) inst.scale.setScalar(p.scale);
        this.loadedModelsGroup.add(inst);
      });
    };

    // Stage 1: Grand Lobby Lounge inside the Triple-Height Atrium
    mount('model_lounge_chair', [
      { pos: [-2.4, L1_FFL + 0.04, 3.2], rotY: Math.PI * 0.42, scale: 1.05 },
      { pos: [-0.2, L1_FFL + 0.04, 3.2], rotY: -Math.PI * 0.42, scale: 1.05 },
    ]);
    mount('model_coffee_table_01', [{ pos: [-1.3, L1_FFL + 0.04, 3.2], rotY: 0, scale: 1.05 }]);
    mount('model_potted_plant_04', [
      { pos: [-3.7, L1_FFL + 0.04, 4.9], rotY: 0.3, scale: 1.35 },
      { pos: [4.5, L1_FFL + 0.04, 4.9], rotY: 1.2, scale: 1.35 },
    ]);

    if (this.mountedModelIds.has('model_lounge_chair')) {
      this.proceduralLobbyLounge.visible = false;
    }

    // Stage 2: Stepped East Landscaped Terrace (y=13.60) & West Crown Terrace (y=17.60)
    mount('model_potted_plant_02', [
      { pos: [3.8, L1_FFL + 0.04, 1.5], rotY: 0.6, scale: 1.25 },
      { pos: [7.4, L4_FFL + 0.08, 6.2], rotY: 1.1, scale: 1.3 },
      { pos: [-15.2, ROOF_TOP + 0.08, 7.6], rotY: 0.4, scale: 1.3 },
    ]);
    mount('model_coffee_table_02', [{ pos: [-10.8, ROOF_TOP + 0.08, 7.4], rotY: 0.15, scale: 1.05 }]);
    mount('model_terrace_set', [
      { pos: [11.8, L4_FFL + 0.08, 4.2], rotY: -0.35, scale: 1.08 },
      { pos: [11.8, L4_FFL + 0.08, -2.6], rotY: 0.25, scale: 1.08 },
    ]);
  }

  private flushInstancedBoxes(): void {
    this.root.updateMatrixWorld(true);
    const buckets = new Map<
      string,
      { mat: THREE.Material; castShadow: boolean; receiveShadow: boolean; matrices: THREE.Matrix4[] }
    >();

    const localM = new THREE.Matrix4();
    const worldM = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();

    for (const item of this.pendingBoxes) {
      const key = `${item.mat.uuid}|${item.castShadow ? 1 : 0}|${item.receiveShadow ? 1 : 0}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          mat: item.mat,
          castShadow: item.castShadow,
          receiveShadow: item.receiveShadow,
          matrices: [],
        };
        buckets.set(key, bucket);
      }
      pos.set(item.x, item.y, item.z);
      scl.set(item.w, item.h, item.d);
      localM.compose(pos, quat, scl);
      worldM.multiplyMatrices(item.parent.matrixWorld, localM);
      bucket.matrices.push(worldM.clone());
    }

    for (const b of buckets.values()) {
      const inst = new THREE.InstancedMesh(this.unitBoxGeo, b.mat, b.matrices.length);
      inst.castShadow = b.castShadow;
      inst.receiveShadow = b.receiveShadow;
      for (let i = 0; i < b.matrices.length; i++) {
        inst.setMatrixAt(i, b.matrices[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      this.root.add(inst);
    }
    this.pendingBoxes.length = 0;
  }

  private addPerimeterTrim(
    parent: THREE.Object3D,
    w: number,
    d: number,
    cx: number,
    y: number,
    cz: number,
    height = 0.08,
    thickness = 0.14
  ): void {
    this.addBox(parent, w, height, thickness, cx, y, cz + d / 2 - thickness / 2, this.mats.bronze, false, true);
    this.addBox(parent, w, height, thickness, cx, y, cz - d / 2 + thickness / 2, this.mats.bronze, false, true);
    this.addBox(parent, thickness, height, d, cx + w / 2 - thickness / 2, y, cz, this.mats.bronze, false, true);
    this.addBox(parent, thickness, height, d, cx - w / 2 + thickness / 2, y, cz, this.mats.bronze, false, true);
  }

  private addContactShadow(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number
  ): void {
    const plane = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(w, d)), this.mats.contactShadow);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, y, z);
    parent.add(plane);
  }

  // ===================== 1. SITE PLAZA, STEPPED PODIUM & REFLECTING BASIN =====================
  private buildSitePlazaAndReflectingPool(): void {
    const site = new THREE.Group();
    site.name = 'SitePlazaAndReflectingPool';

    // Expansive urban-green ground plane
    const ground = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(240, 240)), this.mats.groundApron);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    site.add(ground);

    // Honed stone civic arrival plaza
    this.addBox(site, 68, 0.08, 56, 0, -0.02, 4, this.mats.paving, false, true);

    // Stepped monumental travertine plinth supporting Twin Wings & Atrium (y = 0.00 -> 0.80)
    this.addArchitecturalBlock(site, 41.0, 0.42, 23.0, 0.0, 0.21, 0.0, this.mats.limestoneDark, 3.0, true, true);
    this.addArchitecturalBlock(site, 39.2, 0.38, 21.2, 0.0, 0.61, 0.0, this.mats.limestone, 3.0, true, true);

    // Ceremonial broad arrival steps leading directly into the recessed Central Atrium
    this.addArchitecturalBlock(site, 11.4, 0.2, 3.8, 0.5, 0.1, 12.2, this.mats.limestoneDark, 2.4, true, true);
    this.addArchitecturalBlock(site, 11.0, 0.2, 2.8, 0.5, 0.3, 11.7, this.mats.limestone, 2.4, true, true);
    this.addArchitecturalBlock(site, 10.6, 0.2, 1.8, 0.5, 0.5, 11.2, this.mats.limestone, 2.4, true, true);
    this.addArchitecturalBlock(site, 10.2, 0.2, 1.0, 0.5, 0.7, 10.7, this.mats.limestone, 2.4, true, true);

    // Architectural shallow reflecting water basin along East Wing arrival edge
    this.addArchitecturalBlock(site, 13.4, 0.28, 4.2, 12.4, 0.14, 12.4, this.mats.limestoneDark, 2.6, false, true);
    const waterMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#1B2F42'),
        roughness: 0.06,
        metalness: 0.25,
        clearcoat: 0.9,
        envMapIntensity: 1.9,
      })
    );
    const water = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(12.6, 3.4)), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(12.4, 0.29, 12.4);
    site.add(water);

    this.addContactShadow(site, 0, 0.03, 0, 44, 27);
    this.root.add(site);
  }

  // ===================== 2. ASYMMETRIC TWIN-WING & CANTILEVERED STRUCTURE =====================
  private buildAsymmetricTwinWingStructure(): void {
    const structure = new THREE.Group();
    structure.name = 'AsymmetricTwinWingStructure';

    // ----- WEST WING BASE (Levels 1-2: x = -18.5 -> -4.5, z = -9.6 -> +9.2, y = 0.80 -> 9.60) -----
    this.addArchitecturalBlock(structure, 14.4, 0.4, 19.2, -11.5, L2_FFL - 0.2, -0.2, this.mats.porcelain, 3.2);
    this.addPerimeterTrim(structure, 14.56, 19.36, -11.5, L2_FFL - 0.42, -0.2, 0.06, 0.12);

    // Sculptural West Wing structural travertine piers (Levels 1-2)
    const westBasePiers: Array<[number, number, number, number]> = [
      [-18.2, 8.8, 1.3, 1.3],
      [-11.5, 8.8, 1.2, 0.9],
      [-4.8, 8.8, 1.2, 1.2],
      [-18.2, -0.2, 1.1, 1.4],
      [-18.2, -9.2, 1.3, 1.3],
      [-11.5, -9.2, 1.2, 0.9],
      [-4.8, -9.2, 1.2, 1.2],
    ];
    for (const [px, pz, pw, pd] of westBasePiers) {
      const h = L3_FFL - L1_FFL;
      this.addArchitecturalBlock(structure, pw, h, pd, px, L1_FFL + h / 2, pz, this.mats.limestone, 2.6);
      this.addBox(structure, pw + 0.08, 0.14, pd + 0.08, px, L1_FFL + 0.07, pz, this.mats.bronze, false, true);
    }

    // ----- DRAMATIC 2-STOREY CANTILEVERED UPPER VOLUME (West Levels 3-4) -----
    // Projects 4.6m forward (+9.2 -> +13.8) over the arrival plaza and 1.8m outward (-18.5 -> -20.3)!
    const cantX = -12.25; // center of [-20.3, -4.2] => width 16.1
    const cantW = 16.1;
    const cantZ = 2.1; // center of [-9.6, +13.8] => depth 23.4
    const cantD = 23.4;

    // Level 3 Cantilever Base Slab + Warm Oak Soffit under the 4.6m overhang + Linear Soffit Lights
    this.addArchitecturalBlock(structure, cantW, 0.44, cantD, cantX, L3_FFL - 0.22, cantZ, this.mats.porcelain, 3.2);
    this.addPerimeterTrim(structure, cantW + 0.16, cantD + 0.16, cantX, L3_FFL - 0.46, cantZ, 0.07, 0.14);
    this.addArchitecturalBlock(structure, cantW - 0.6, 0.08, 5.0, cantX, L3_FFL - 0.48, 11.2, this.mats.timber, 2.2, false, true);
    for (const lx of [-17.4, -12.2, -7.0]) {
      this.addBox(structure, 3.4, 0.04, 0.14, lx, L3_FFL - 0.53, 11.4, this.mats.warmLightFixture, false, false);
    }

    // Level 4 Mid-Cantilever Slab Blade (thin architectural concrete reveal)
    this.addArchitecturalBlock(structure, cantW + 0.4, 0.36, cantD + 0.4, cantX, L4_FFL - 0.18, cantZ, this.mats.porcelain, 3.2);
    this.addPerimeterTrim(structure, cantW + 0.52, cantD + 0.52, cantX, L4_FFL - 0.38, cantZ, 0.06, 0.12);

    // Main Roof Slab Top (y = 17.60m exact) crowning the 4-floor West Cantilever
    this.addArchitecturalBlock(structure, cantW + 0.6, 0.42, cantD + 0.6, cantX, ROOF_TOP - 0.21, cantZ, this.mats.porcelain, 3.2);
    this.addPerimeterTrim(structure, cantW + 0.72, cantD + 0.72, cantX, ROOF_TOP + 0.02, cantZ, 0.08, 0.14);
    this.addPerimeterTrim(structure, cantW + 0.48, cantD + 0.48, cantX, ROOF_TOP - 0.44, cantZ, 0.06, 0.1);

    // Sculptural Corner & Frame Piers inside the 2-storey Cantilever (y = 9.60 -> 17.60)
    const cantH = ROOF_TOP - L3_FFL;
    const cantPiers: Array<[number, number, number, number]> = [
      [-19.8, 13.3, 1.0, 1.0],
      [-4.7, 13.3, 1.0, 1.0],
      [-19.8, -9.1, 1.1, 1.1],
      [-4.7, -9.1, 1.0, 1.0],
      [-12.2, 13.3, 0.9, 0.75],
    ];
    for (const [px, pz, pw, pd] of cantPiers) {
      this.addArchitecturalBlock(structure, pw, cantH, pd, px, L3_FFL + cantH / 2, pz, this.mats.limestone, 2.6);
    }

    // Dramatic vertical anodized bronze architectural fins along the projecting Cantilever North & West faces
    for (let fx = -19.0; fx <= -5.4; fx += 1.7) {
      this.addBox(structure, 0.07, cantH - 0.6, 0.42, fx, L3_FFL + cantH / 2, 13.95, this.mats.bronze, true, true);
    }

    // West Wing Architectural Concrete Core (opaque service spine tucked behind glass bays)
    this.addArchitecturalBlock(structure, 5.2, ROOF_TOP - L1_FFL - 0.4, 8.6, -11.6, (L1_FFL + ROOF_TOP) / 2, -2.4, this.mats.porcelain, 3.0);

    // ----- EAST WING (3 Full Floors: x = +5.5 -> +18.5, z = -9.6 -> +9.6, y = 0.80 -> 13.60) -----
    // Terminates cleanly at y = 13.60m to create the prominent Stepped East Landscaped Terrace!
    const eastX = 12.0;
    const eastW = 13.2;
    const eastD = 19.4;
    for (const slabY of [L2_FFL, L3_FFL, L4_FFL]) {
      this.addArchitecturalBlock(structure, eastW, 0.38, eastD, eastX, slabY - 0.19, 0.0, this.mats.porcelain, 3.2);
      this.addPerimeterTrim(structure, eastW + 0.16, eastD + 0.16, eastX, slabY - 0.4, 0.0, 0.06, 0.12);
    }
    this.addPerimeterTrim(structure, eastW + 0.18, eastD + 0.18, eastX, L4_FFL + 0.02, 0.0, 0.08, 0.14);

    // East Wing travertine piers (y = 0.80 -> 13.60)
    const eastH = L4_FFL - L1_FFL;
    const eastPiers: Array<[number, number, number, number]> = [
      [5.9, 9.2, 1.1, 1.1],
      [18.1, 9.2, 1.25, 1.25],
      [18.1, 0.0, 1.1, 1.3],
      [18.1, -9.2, 1.25, 1.25],
      [11.8, -9.2, 1.1, 0.9],
      [5.9, -9.2, 1.1, 1.1],
    ];
    for (const [px, pz, pw, pd] of eastPiers) {
      this.addArchitecturalBlock(structure, pw, eastH, pd, px, L1_FFL + eastH / 2, pz, this.mats.limestone, 2.6);
      this.addBox(structure, pw + 0.08, 0.14, pd + 0.08, px, L1_FFL + 0.07, pz, this.mats.bronze, false, true);
    }

    // Bloomberg-inspired projecting anodized bronze solar fins across the East Wing North & East elevations
    for (let fx = 6.9; fx <= 17.1; fx += 1.45) {
      this.addBox(structure, 0.07, eastH - 0.5, 0.48, fx, L1_FFL + eastH / 2, 9.82, this.mats.bronze, true, true);
    }
    for (let fz = -8.2; fz <= 8.2; fz += 1.64) {
      this.addBox(structure, 0.48, eastH - 0.5, 0.07, 18.78, L1_FFL + eastH / 2, fz, this.mats.bronze, true, true);
    }

    // East Wing compact core
    this.addArchitecturalBlock(structure, 4.4, eastH - 0.4, 7.6, 11.4, L1_FFL + eastH / 2, -1.8, this.mats.porcelain, 3.0);

    this.root.add(structure);
  }

  // ===================== 3. TRIPLE-HEIGHT GLAZED ATRIUM, STAIRCASE & SKY-BRIDGE =====================
  private buildTripleHeightAtriumInterior(): void {
    const atrium = new THREE.Group();
    atrium.name = 'TripleHeightGlazedAtrium';

    // Atrium spans x = -4.5 -> +5.5 (10m wide), z = -8.2 -> +6.0 (14.2m deep), y = 0.80 -> 13.60 (12.8m clear!)
    const atrX = 0.5;
    const atrW = 10.0;
    const northZ = 6.0;
    const southZ = -8.2;
    const atrH = L4_FFL - L1_FFL;

    // Warm oak Grand Lobby floor
    this.addArchitecturalBlock(atrium, atrW, 0.08, 14.4, atrX, L1_FFL + 0.04, -1.1, this.mats.interiorFloor, 2.4, false, true);

    // Monumental Double-Height Honed Travertine Monolith Feature Wall at rear of lobby (for Tanmay Jain installation)
    this.addArchitecturalBlock(atrium, 7.8, 8.8, 0.45, atrX, L1_FFL + 4.4, -4.6, this.mats.limestone, 2.4, true, true);
    // Warm timber slatted flanking returns + architectural grazing cove lighting
    this.addArchitecturalBlock(atrium, 1.0, 8.8, 0.35, -3.9, L1_FFL + 4.4, -4.5, this.mats.timber, 2.0, false, true);
    this.addArchitecturalBlock(atrium, 1.0, 8.8, 0.35, 4.9, L1_FFL + 4.4, -4.5, this.mats.timber, 2.0, false, true);
    this.addBox(atrium, 7.4, 0.06, 0.16, atrX, L1_FFL + 8.65, -4.3, this.mats.warmLightFixture, false, false);
    this.addBox(atrium, 5.2, 0.06, 0.08, atrX, L1_FFL + 4.9, -4.32, this.mats.bronze, false, false);
    this.addBox(atrium, 3.6, 0.04, 0.06, atrX, L1_FFL + 4.35, -4.32, this.mats.bronze, false, false);

    // Sculptural stone-and-walnut reception counter with under-counter warm light wash
    this.addArchitecturalBlock(atrium, 4.2, 1.06, 0.95, 2.1, L1_FFL + 0.53, 1.2, this.mats.limestone, 2.0);
    this.addArchitecturalBlock(atrium, 4.34, 0.09, 1.04, 2.1, L1_FFL + 1.1, 1.2, this.mats.timber, 2.0);
    this.addBox(atrium, 3.9, 0.05, 0.08, 2.1, L1_FFL + 0.09, 1.7, this.mats.warmLightFixture, false, false);

    // Lobby Lounge Rug + Procedural Fallback Lounge (hidden automatically once CC0 GLBs load)
    this.addBox(atrium, 3.8, 0.03, 2.8, -1.3, L1_FFL + 0.09, 3.2, this.mats.interiorRug, false, true);
    this.addBox(this.proceduralLobbyLounge, 0.95, 0.42, 0.85, -2.4, L1_FFL + 0.32, 3.2, this.mats.interiorFabricWarm);
    this.addBox(this.proceduralLobbyLounge, 0.95, 0.42, 0.85, -0.2, L1_FFL + 0.32, 3.2, this.mats.interiorFabricWarm);
    this.addBox(this.proceduralLobbyLounge, 0.95, 0.34, 0.65, -1.3, L1_FFL + 0.28, 3.2, this.mats.limestone);
    atrium.add(this.proceduralLobbyLounge);

    // ----- SCULPTURAL VISIBLE ATRIUM STAIRCASE (Level 1 -> Level 2 -> Level 3) -----
    // Flight 1: Level 1 (y=0.80) -> Mid-Landing (y=3.20)
    for (let s = 0; s < 10; s++) {
      const t = (s + 1) / 10;
      this.addBox(atrium, 0.36, 0.09, 1.8, -3.4 + t * 2.5, L1_FFL + t * 2.4, -1.8, this.mats.timber, true, true);
    }
    // Mono-stringer spine under Flight 1
    const str1 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.4, 0.24, 0.22)), this.mats.bronze);
    str1.position.set(-2.15, L1_FFL + 1.15, -1.8);
    str1.rotation.z = Math.atan2(2.4, 2.5);
    atrium.add(str1);

    // Mid-Landing Slab (y = 3.20)
    this.addArchitecturalBlock(atrium, 1.9, 0.16, 2.2, -0.1, L1_FFL + 2.4, -1.9, this.mats.timber, 2.0);
    // Flight 2: Mid-Landing (y=3.20) -> Level 2 East Atrium Gallery (y=5.60)
    for (let s = 0; s < 10; s++) {
      const t = (s + 1) / 10;
      this.addBox(atrium, 0.36, 0.09, 1.8, 0.8 + t * 2.8, L1_FFL + 2.4 + t * 2.4, -2.0, this.mats.timber, true, true);
    }
    const str2 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.6, 0.24, 0.22)), this.mats.bronze);
    str2.position.set(2.2, L1_FFL + 3.55, -2.0);
    str2.rotation.z = Math.atan2(2.4, 2.8);
    atrium.add(str2);

    // Level 2 Cantilevered Mezzanine Balcony along East & South Atrium Edge (y = 5.60)
    this.addArchitecturalBlock(atrium, 2.2, 0.24, 11.6, 4.4, L2_FFL - 0.12, -1.6, this.mats.porcelain, 2.4);
    this.addGlassBalustrade(atrium, 3.35, -7.2, 3.35, 4.1, L2_FFL, 1.1);

    // Flight 3: Level 2 (y=5.60) -> Level 3 Sky-Bridge (y=9.60) rising along East Atrium Gallery
    for (let s = 0; s < 14; s++) {
      const t = (s + 1) / 14;
      this.addBox(atrium, 1.65, 0.09, 0.34, 4.15, L2_FFL + t * 4.0, -3.2 + t * 5.0, this.mats.timber, true, true);
    }

    // ----- PROMINENT LEVEL 3 GLAZED SKY-BRIDGE (y = 9.60, spanning West Wing <-> East Wing) -----
    const bridgeZ = 2.6;
    const bridgeD = 2.6;
    this.addArchitecturalBlock(atrium, atrW + 0.4, 0.24, bridgeD, atrX, L3_FFL - 0.12, bridgeZ, this.mats.timber, 2.2, true, true);
    // Twin dark-bronze structural steel box girders underneath the bridge
    this.addBox(atrium, atrW + 0.4, 0.32, 0.18, atrX, L3_FFL - 0.38, bridgeZ + bridgeD / 2 - 0.25, this.mats.bronze, true, true);
    this.addBox(atrium, atrW + 0.4, 0.32, 0.18, atrX, L3_FFL - 0.38, bridgeZ - bridgeD / 2 + 0.25, this.mats.bronze, true, true);
    // Warm architectural underside cove light along sky-bridge
    this.addBox(atrium, atrW - 0.8, 0.05, 0.14, atrX, L3_FFL - 0.26, bridgeZ, this.mats.warmLightFixture, false, false);
    // Frameless glass balustrades on both edges of the sky-bridge
    this.addGlassBalustrade(atrium, -4.4, bridgeZ + bridgeD / 2 - 0.08, 5.4, bridgeZ + bridgeD / 2 - 0.08, L3_FFL, 1.15);
    this.addGlassBalustrade(atrium, -4.4, bridgeZ - bridgeD / 2 + 0.08, 5.4, bridgeZ - bridgeD / 2 + 0.08, L3_FFL, 1.15);

    // Suspended architectural linear bronze pendant lights hanging in the triple-height void
    for (const lx of [-2.2, 0.5, 3.2]) {
      this.addBox(atrium, 0.03, 2.2, 0.03, lx, L4_FFL - 1.3, 0.2, this.mats.bronze, false, false);
      this.addBox(atrium, 0.03, 2.2, 0.03, lx, L4_FFL - 1.3, 4.2, this.mats.bronze, false, false);
      this.addBox(atrium, 0.14, 0.07, 4.6, lx, L4_FFL - 2.4, 2.2, this.mats.bronze, false, false);
      this.addBox(atrium, 0.1, 0.04, 4.4, lx, L4_FFL - 2.45, 2.2, this.mats.warmLightFixture, false, false);
    }

    // ----- TRIPLE-HEIGHT CURTAIN WALL GLAZING & CANTILEVERED ENTRANCE CANOPY -----
    const northGlass = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(atrW - 0.2, atrH - 0.2)), this.mats.glass);
    northGlass.position.set(atrX, L1_FFL + atrH / 2, northZ);
    atrium.add(northGlass);

    // Slender vertical structural bronze mullions & horizontal steel wind-girts on North Atrium Glass
    for (const mx of [-4.4, -2.0, 0.5, 3.0, 5.4]) {
      this.addBox(atrium, 0.1, atrH, 0.28, mx, L1_FFL + atrH / 2, northZ + 0.04, this.mats.bronze);
    }
    for (const my of [L2_FFL - 0.1, L3_FFL - 0.1, L4_FFL - 0.15]) {
      this.addBox(atrium, atrW, 0.14, 0.24, atrX, my, northZ + 0.04, this.mats.bronze);
    }
    // Framed double glass entrance doors + bronze pull handles
    this.addBox(atrium, 0.06, 3.6, 0.16, -0.7, L1_FFL + 1.8, northZ + 0.08, this.mats.bronze);
    this.addBox(atrium, 0.06, 3.6, 0.16, 1.7, L1_FFL + 1.8, northZ + 0.08, this.mats.bronze);
    this.addBox(atrium, 0.04, 1.25, 0.14, 0.32, L1_FFL + 1.5, northZ + 0.16, this.mats.bronze, false, false);
    this.addBox(atrium, 0.04, 1.25, 0.14, 0.68, L1_FFL + 1.5, northZ + 0.16, this.mats.bronze, false, false);

    // Cantilevered Arrival Canopy projecting forward from Atrium Portal (z = 6.0 -> 9.4 at y = 5.30)
    this.addArchitecturalBlock(atrium, atrW + 0.4, 0.24, 3.4, atrX, L2_FFL - 0.28, northZ + 1.7, this.mats.porcelain, 2.8);
    this.addBox(atrium, atrW + 0.52, 0.07, 3.52, atrX, L2_FFL - 0.14, northZ + 1.7, this.mats.bronze);
    this.addArchitecturalBlock(atrium, atrW - 0.2, 0.06, 3.0, atrX, L2_FFL - 0.42, northZ + 1.65, this.mats.timber, 2.0, false, true);
    for (const dx of [-2.4, 0.5, 3.4]) {
      this.addBox(atrium, 0.28, 0.04, 0.28, dx, L2_FFL - 0.46, northZ + 2.1, this.mats.warmLightFixture, false, false);
    }

    // South Atrium Curtain Wall Glass
    const southGlass = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(atrW - 0.2, atrH - 0.2)), this.mats.glass);
    southGlass.rotation.y = Math.PI;
    southGlass.position.set(atrX, L1_FFL + atrH / 2, southZ);
    atrium.add(southGlass);
    for (const mx of [-4.4, -1.2, 2.2, 5.4]) {
      this.addBox(atrium, 0.1, atrH, 0.26, mx, L1_FFL + atrH / 2, southZ - 0.04, this.mats.bronze);
    }

    // Clerestory Skylight Lantern crowning the Triple-Height Atrium (y = 13.60 -> 14.55)
    this.addArchitecturalBlock(atrium, atrW + 0.2, 0.32, 14.4, atrX, L4_FFL - 0.16, -1.1, this.mats.porcelain, 3.0);
    this.addPerimeterTrim(atrium, atrW - 0.8, 12.2, atrX, L4_FFL + 0.42, -1.1, 0.72, 0.22);
    const skylight = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(atrW - 1.2, 0.12, 11.8)), this.mats.glass);
    skylight.position.set(atrX, L4_FFL + 0.82, -1.1);
    atrium.add(skylight);
    for (let sz = -6.0; sz <= 4.0; sz += 2.5) {
      this.addBox(atrium, atrW - 1.1, 0.14, 0.12, atrX, L4_FFL + 0.74, sz, this.mats.bronze, false, false);
    }

    this.root.add(atrium);
  }

  // ===================== 4. RECESSED STUDIO BAYS & ALL 14 SUITE ANCHORS =====================
  private buildRecessedStudioBay(spec: BaySpec): void {
    const bay = new THREE.Group();
    bay.position.copy(spec.center);
    bay.rotation.y = spec.rotY;

    const { width, height, depth } = spec;
    const variant = spec.roomVariant ?? 0;

    // Inset bronze outer frame by 0.035m to guarantee zero grazing-angle z-fighting
    const inset = 0.035;
    const fw = width - inset * 2;
    const fh = height - inset * 2;
    const frameThick = 0.11;
    const revealD = 0.56;
    this.addBox(bay, fw, frameThick, revealD, 0, fh / 2 - frameThick / 2, -revealD / 2 - 0.02, this.mats.bronze);
    this.addBox(bay, fw, frameThick, revealD, 0, -fh / 2 + frameThick / 2, -revealD / 2 - 0.02, this.mats.bronze);
    this.addBox(bay, frameThick, fh - frameThick * 2, revealD, -fw / 2 + frameThick / 2, 0, -revealD / 2 - 0.02, this.mats.bronze);
    this.addBox(bay, frameThick, fh - frameThick * 2, revealD, fw / 2 - frameThick / 2, 0, -revealD / 2 - 0.02, this.mats.bronze);

    // Slender interior mullions & architectural transom
    for (let i = 1; i < spec.mullionCount; i++) {
      const mx = -fw / 2 + (i / spec.mullionCount) * fw;
      this.addBox(bay, 0.06, fh - frameThick * 2, 0.18, mx, 0, -0.24, this.mats.bronze);
    }
    this.addBox(bay, fw - frameThick * 2, 0.06, 0.16, 0, fh * 0.26, -0.24, this.mats.bronze);

    // Occupied recessed interior room
    const innerW = fw - 0.2;
    const innerH = fh - 0.2;
    const floorY = -innerH / 2 + 0.1;
    const ceilY = innerH / 2 - 0.08;

    this.addBox(bay, innerW, innerH, 0.14, 0, 0, -depth, this.mats.interiorWall, false, true);
    this.addBox(bay, 0.12, innerH, depth, -innerW / 2, 0, -depth / 2, this.mats.interiorWall, false, true);
    this.addBox(bay, 0.12, innerH, depth, innerW / 2, 0, -depth / 2, this.mats.interiorWall, false, true);
    this.addBox(bay, innerW, 0.1, depth, 0, floorY - 0.05, -depth / 2, this.mats.interiorFloor, false, true);
    this.addBox(bay, innerW, 0.08, depth, 0, ceilY + 0.04, -depth / 2, this.mats.porcelain, false, true);

    // Timber acoustic ceiling baffles + warm linear cove lighting
    for (let b = 0; b < 4; b++) {
      const bz = -0.55 - (b / 3) * (depth - 1.1);
      this.addBox(bay, innerW * 0.88, 0.09, 0.06, 0, ceilY - 0.04, bz, this.mats.timber, false, false);
    }
    this.addBox(bay, innerW * 0.72, 0.045, 0.16, 0, ceilY - 0.09, -depth * 0.44, this.mats.warmLightFixture, false, false);

    // Warm timber accent panel & architectural presentation display wall
    this.addBox(bay, innerW * 0.36, innerH * 0.82, 0.1, innerW * 0.26, 0, -depth + 0.16, this.mats.timber, false, true);
    this.addBox(bay, innerW * 0.38, innerH * 0.42, 0.05, -innerW * 0.2, 0.18, -depth + 0.14, this.mats.bronze, false, false);
    this.addBox(bay, innerW * 0.35, innerH * 0.38, 0.03, -innerW * 0.2, 0.18, -depth + 0.17, this.mats.monitorScreen, false, false);

    // Workstation desk, monitor & chair
    const deskW = Math.min(2.6, innerW * 0.48);
    const deskX = variant % 2 === 0 ? -innerW * 0.12 : innerW * 0.1;
    const deskZ = -depth * 0.52;
    this.addBox(bay, deskW, 0.065, 0.84, deskX, floorY + 0.74, deskZ, this.mats.interiorFurnitureWood, true, true);
    this.addBox(bay, 0.06, 0.74, 0.74, deskX - deskW / 2 + 0.1, floorY + 0.37, deskZ, this.mats.bronze, false, true);
    this.addBox(bay, 0.06, 0.74, 0.74, deskX + deskW / 2 - 0.1, floorY + 0.37, deskZ, this.mats.bronze, false, true);
    this.addBox(bay, 0.82, 0.44, 0.04, deskX, floorY + 1.1, deskZ - 0.14, this.mats.bronze, false, false);
    this.addBox(bay, 0.78, 0.4, 0.02, deskX, floorY + 1.1, deskZ - 0.11, this.mats.monitorScreen, false, false);
    this.addBox(bay, 0.52, 0.08, 0.48, deskX, floorY + 0.46, deskZ + 0.42, this.mats.interiorFurnitureDark, false, true);
    this.addBox(bay, 0.5, 0.54, 0.08, deskX, floorY + 0.74, deskZ + 0.64, this.mats.interiorFurnitureDark, false, true);

    // Low-iron reflective architectural glass
    const glassMesh = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(innerW, innerH)), this.mats.glass);
    glassMesh.position.set(0, 0, -0.26);
    bay.add(glassMesh);

    if (spec.hasSunShelf) {
      this.addBox(bay, width + 0.35, 0.16, 0.85, 0, fh * 0.26, 0.36, this.mats.porcelain);
      this.addBox(bay, width + 0.38, 0.05, 0.12, 0, fh * 0.26 + 0.09, 0.74, this.mats.bronze, false, true);
    }

    if (spec.hasBriseSoleil) {
      const finCount = Math.max(4, Math.round(width / 1.45));
      for (let f = 0; f < finCount; f++) {
        const fx = -width / 2 + 0.5 + (f / Math.max(1, finCount - 1)) * (width - 1.0);
        this.addBox(bay, 0.065, fh - 0.16, 0.38, fx, 0, 0.14, this.mats.timber);
        this.addBox(bay, 0.025, fh - 0.16, 0.4, fx + 0.038, 0, 0.14, this.mats.bronze, false, true);
      }
    }

    if (spec.suite) {
      const indicatorMat = spec.suite.tier === 'flagship' ? this.mats.accentPersimmon : this.mats.accentCobalt;
      this.addBox(bay, 0.6, 0.055, 0.08, -fw / 2 + 0.48, -fh / 2 + 0.18, -0.02, indicatorMat, false, false);

      const hitMat = this.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      const hitMesh = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(width, height)), hitMat);
      hitMesh.position.set(0, 0, -0.04);
      hitMesh.userData = { type: 'suite-window', suiteId: spec.suite.id };
      bay.add(hitMesh);
      this.interactables.push(hitMesh);

      this.suiteAnchors.set(spec.suite.id, {
        suite: spec.suite,
        worldPos: spec.center.clone(),
        worldNormal: FACE_NORMALS[spec.suite.wing].clone(),
        hitMesh,
      });
    }

    this.root.add(bay);
  }

  private buildWingFacadesAndSuiteBays(): void {
    const byId = new Map(PROJECT_SUITES.map((s) => [s.id, s]));

    // Mid-height centers for each level based on exact unified datums
    const yL1 = L1_FFL + 2.2;  // 3.00 m (height 4.25 m)
    const yL2 = L2_FFL + 1.82; // 7.42 m (height 3.52 m)
    const yL3 = L3_FFL + 1.82; // 11.42 m (height 3.52 m)
    const yL4 = L4_FFL + 1.82; // 15.42 m (height 3.52 m)

    const bays: BaySpec[] = [
      // ----- NORTH FAÇADE (+Z) -----
      // West Base L1 & L2
      { center: new THREE.Vector3(-14.8, yL1, 8.85), width: 5.4, height: 4.25, depth: 3.4, rotY: 0, mullionCount: 3, suite: byId.get('vendorshield'), roomVariant: 0 },
      { center: new THREE.Vector3(-8.2, yL1, 8.85), width: 5.4, height: 4.25, depth: 3.4, rotY: 0, mullionCount: 3, roomVariant: 1 },
      { center: new THREE.Vector3(-14.8, yL2, 8.85), width: 5.4, height: 3.52, depth: 3.6, rotY: 0, mullionCount: 3, suite: byId.get('aegis'), roomVariant: 1 },
      { center: new THREE.Vector3(-8.2, yL2, 8.85), width: 5.4, height: 3.52, depth: 3.6, rotY: 0, mullionCount: 3, roomVariant: 0 },
      // West Cantilever L3 & L4 (projecting out to z = +13.45!)
      { center: new THREE.Vector3(-16.0, yL3, 13.45), width: 6.4, height: 3.52, depth: 3.8, rotY: 0, mullionCount: 4, suite: byId.get('brinelock'), roomVariant: 0 },
      { center: new THREE.Vector3(-8.4, yL3, 13.45), width: 6.4, height: 3.52, depth: 3.8, rotY: 0, mullionCount: 4, roomVariant: 1 },
      { center: new THREE.Vector3(-16.0, yL4, 13.45), width: 6.4, height: 3.52, depth: 3.6, rotY: 0, mullionCount: 4, roomVariant: 1 },
      { center: new THREE.Vector3(-8.4, yL4, 13.45), width: 6.4, height: 3.52, depth: 3.6, rotY: 0, mullionCount: 4, roomVariant: 0 },
      // East Wing North L1, L2, L3
      { center: new THREE.Vector3(12.0, yL1, 9.25), width: 10.8, height: 4.25, depth: 3.4, rotY: 0, mullionCount: 5, suite: byId.get('drainnet'), roomVariant: 1 },
      { center: new THREE.Vector3(12.0, yL2, 9.25), width: 10.8, height: 3.52, depth: 3.4, rotY: 0, mullionCount: 5, roomVariant: 0 },
      { center: new THREE.Vector3(12.0, yL3, 9.25), width: 10.8, height: 3.52, depth: 3.4, rotY: 0, mullionCount: 5, roomVariant: 1 },

      // ----- EAST FAÇADE (+X) -----
      { center: new THREE.Vector3(18.2, yL1, 4.6), width: 7.8, height: 4.25, depth: 3.4, rotY: Math.PI / 2, mullionCount: 4, suite: byId.get('satquery'), roomVariant: 0 },
      { center: new THREE.Vector3(18.2, yL1, -4.6), width: 7.8, height: 4.25, depth: 3.4, rotY: Math.PI / 2, mullionCount: 4, suite: byId.get('arxiv-intel'), roomVariant: 1 },
      { center: new THREE.Vector3(18.2, yL2, 4.6), width: 7.8, height: 3.52, depth: 3.6, rotY: Math.PI / 2, mullionCount: 4, hasSunShelf: true, suite: byId.get('topos'), roomVariant: 1 },
      { center: new THREE.Vector3(18.2, yL2, -4.6), width: 7.8, height: 3.52, depth: 3.4, rotY: Math.PI / 2, mullionCount: 4, roomVariant: 0 },
      { center: new THREE.Vector3(18.2, yL3, 4.6), width: 7.8, height: 3.52, depth: 3.4, rotY: Math.PI / 2, mullionCount: 4, suite: byId.get('agora'), roomVariant: 0 },
      { center: new THREE.Vector3(18.2, yL3, -4.6), width: 7.8, height: 3.52, depth: 3.4, rotY: Math.PI / 2, mullionCount: 4, roomVariant: 1 },
      // West Wing Level 3 Cantilever East-facing glazed return overlooking the arrival canyon
      { center: new THREE.Vector3(-4.4, yL3, 9.6), width: 6.8, height: 3.52, depth: 3.2, rotY: Math.PI / 2, mullionCount: 3, roomVariant: 0 },
      // West Wing Level 4 East-facing glazed wall overlooking the East Stepped Terrace!
      { center: new THREE.Vector3(-4.4, yL4, 2.0), width: 18.0, height: 3.52, depth: 3.4, rotY: Math.PI / 2, mullionCount: 6, roomVariant: 1 },

      // ----- SOUTH FAÇADE (-Z) -----
      { center: new THREE.Vector3(12.0, yL1, -9.25), width: 10.6, height: 4.25, depth: 3.4, rotY: Math.PI, mullionCount: 5, suite: byId.get('calcmethods'), roomVariant: 0 },
      { center: new THREE.Vector3(-11.5, yL1, -9.25), width: 11.4, height: 4.25, depth: 3.4, rotY: Math.PI, mullionCount: 5, suite: byId.get('ecosort'), roomVariant: 1 },
      { center: new THREE.Vector3(12.0, yL2, -9.25), width: 10.6, height: 3.52, depth: 3.6, rotY: Math.PI, mullionCount: 5, suite: byId.get('campusiq'), roomVariant: 0 },
      { center: new THREE.Vector3(-11.5, yL2, -9.25), width: 11.4, height: 3.52, depth: 3.4, rotY: Math.PI, mullionCount: 5, roomVariant: 1 },
      { center: new THREE.Vector3(12.0, yL3, -9.25), width: 10.6, height: 3.52, depth: 3.4, rotY: Math.PI, mullionCount: 5, roomVariant: 0 },
      { center: new THREE.Vector3(-12.2, yL3, -9.25), width: 13.8, height: 3.52, depth: 3.4, rotY: Math.PI, mullionCount: 6, roomVariant: 1 },
      { center: new THREE.Vector3(-12.2, yL4, -9.25), width: 13.8, height: 3.52, depth: 3.4, rotY: Math.PI, mullionCount: 6, roomVariant: 0 },

      // ----- WEST FAÇADE (-X) -----
      { center: new THREE.Vector3(-18.25, yL1, 4.3), width: 7.4, height: 4.25, depth: 3.4, rotY: -Math.PI / 2, mullionCount: 4, hasBriseSoleil: true, suite: byId.get('equiwatch'), roomVariant: 0 },
      { center: new THREE.Vector3(-18.25, yL1, -4.7), width: 7.4, height: 4.25, depth: 3.4, rotY: -Math.PI / 2, mullionCount: 4, hasBriseSoleil: true, roomVariant: 1 },
      { center: new THREE.Vector3(-18.25, yL2, 4.3), width: 7.4, height: 3.52, depth: 3.4, rotY: -Math.PI / 2, mullionCount: 4, hasBriseSoleil: true, suite: byId.get('case-closed'), roomVariant: 1 },
      { center: new THREE.Vector3(-18.25, yL2, -4.7), width: 7.4, height: 3.52, depth: 3.4, rotY: -Math.PI / 2, mullionCount: 4, hasBriseSoleil: true, roomVariant: 0 },
      // Cantilevered West L3 & L4 (projecting outward to x = -19.95!)
      { center: new THREE.Vector3(-19.95, yL3, 6.2), width: 11.4, height: 3.52, depth: 3.8, rotY: -Math.PI / 2, mullionCount: 5, hasBriseSoleil: true, suite: byId.get('koshpramaan'), roomVariant: 1 },
      { center: new THREE.Vector3(-19.95, yL3, -4.2), width: 8.2, height: 3.52, depth: 3.6, rotY: -Math.PI / 2, mullionCount: 4, hasBriseSoleil: true, roomVariant: 0 },
      { center: new THREE.Vector3(-19.95, yL4, 6.2), width: 11.4, height: 3.52, depth: 3.6, rotY: -Math.PI / 2, mullionCount: 5, hasBriseSoleil: true, roomVariant: 0 },
      { center: new THREE.Vector3(-19.95, yL4, -4.2), width: 8.2, height: 3.52, depth: 3.6, rotY: -Math.PI / 2, mullionCount: 4, hasBriseSoleil: true, roomVariant: 1 },
    ];

    for (const spec of bays) {
      this.buildRecessedStudioBay(spec);
    }
  }

  private addGlassBalustrade(
    parent: THREE.Object3D,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    baseY: number,
    height = 1.15
  ): void {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;

    const railGroup = new THREE.Group();
    railGroup.position.set(cx, baseY, cz);
    railGroup.rotation.y = angle;

    this.addBox(railGroup, 0.09, 0.1, len, 0, 0.05, 0, this.mats.bronze, false, true);
    const glass = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.035, height - 0.14, len - 0.04)),
      this.mats.balustradeGlass
    );
    glass.position.set(0, 0.1 + (height - 0.14) / 2, 0);
    railGroup.add(glass);
    this.addBox(railGroup, 0.075, 0.05, len + 0.04, 0, height, 0, this.mats.bronze, true, false);

    const posts = Math.max(2, Math.round(len / 3.0) + 1);
    for (let i = 0; i < posts; i++) {
      const pz = -len / 2 + (i / (posts - 1)) * len;
      this.addBox(railGroup, 0.05, height, 0.05, 0, height / 2, pz, this.mats.bronze, false, false);
    }

    parent.add(railGroup);
  }

  // ===================== 5. STEPPED EAST LANDSCAPED TERRACE (y = 13.60 m) =====================
  private buildEastSteppedTerrace(): void {
    const terrace = new THREE.Group();
    terrace.name = 'EastSteppedLandscapedTerrace';

    // Warm timber garden deck across the entire East Wing roof
    this.addArchitecturalBlock(terrace, 12.2, 0.08, 18.2, 12.0, L4_FFL + 0.04, 0.0, this.mats.timber, 2.4, false, true);

    // Perimeter frameless glass balustrades
    this.addGlassBalustrade(terrace, 5.7, 9.4, 18.4, 9.4, L4_FFL + 0.04);
    this.addGlassBalustrade(terrace, 18.4, 9.4, 18.4, -9.4, L4_FFL + 0.04);
    this.addGlassBalustrade(terrace, 18.4, -9.4, 5.7, -9.4, L4_FFL + 0.04);

    // Sculptural stone planter beds & terrace shrubs
    this.addPlanterBed(terrace, 17.2, L4_FFL + 0.04, 4.0, 1.4, 0.65, 7.6, 16);
    this.addPlanterBed(terrace, 17.2, L4_FFL + 0.04, -4.4, 1.4, 0.65, 7.2, 16);
    this.addPlanterBed(terrace, 11.4, L4_FFL + 0.04, 8.4, 8.2, 0.65, 1.2, 16);

    // Architectural terrace shade pergola strip on South-East corner
    for (const [px, pz] of [[9.2, -2.5], [15.2, -2.5], [9.2, -7.8], [15.2, -7.8]]) {
      this.addBox(terrace, 0.14, 3.0, 0.14, px, L4_FFL + 1.54, pz, this.mats.bronze);
    }
    this.addBox(terrace, 6.4, 0.12, 0.14, 12.2, L4_FFL + 3.04, -2.5, this.mats.bronze);
    this.addBox(terrace, 6.4, 0.12, 0.14, 12.2, L4_FFL + 3.04, -7.8, this.mats.bronze);
    for (let i = 0; i < 12; i++) {
      const lx = 9.4 + (i / 11) * 5.6;
      this.addBox(terrace, 0.09, 0.14, 5.5, lx, L4_FFL + 3.08, -5.15, this.mats.timber);
    }

    this.root.add(terrace);
  }

  // ===================== 6. WEST CROWN OBSERVATORY PAVILION & FLOATING PERGOLA (y = 17.60 m) =====================
  private buildWestCrownPavilionAndPergola(): void {
    const crown = new THREE.Group();
    crown.name = 'WestCrownObservatory';

    // Paved roof deck on West Wing
    this.addArchitecturalBlock(crown, 15.6, 0.08, 22.8, -12.25, ROOF_TOP + 0.04, 2.1, this.mats.paving, 3.0, false, true);

    // Perimeter glass balustrades around West Roof Terrace
    this.addGlassBalustrade(crown, -20.1, 13.5, -4.4, 13.5, ROOF_TOP + 0.04);
    this.addGlassBalustrade(crown, -4.4, 13.5, -4.4, -9.3, ROOF_TOP + 0.04);
    this.addGlassBalustrade(crown, -4.4, -9.3, -20.1, -9.3, ROOF_TOP + 0.04);
    this.addGlassBalustrade(crown, -20.1, -9.3, -20.1, 13.5, ROOF_TOP + 0.04);

    // Set-back Glazed Rooftop Observatory Pavilion (y = 17.60 -> 20.60)
    const pavX = -12.2;
    const pavZ = -2.2;
    const pavW = 11.4;
    const pavD = 8.4;
    const pavH = 2.95;

    this.addArchitecturalBlock(crown, pavW + 1.8, 0.34, pavD + 1.8, pavX, ROOF_TOP + pavH + 0.17, pavZ, this.mats.porcelain, 3.0);
    this.addPerimeterTrim(crown, pavW + 1.92, pavD + 1.92, pavX, ROOF_TOP + pavH + 0.36, pavZ, 0.07, 0.14);
    this.addArchitecturalBlock(crown, pavW + 1.2, 0.06, pavD + 1.2, pavX, ROOF_TOP + pavH - 0.02, pavZ, this.mats.timber, 2.2, false, true);
    this.addArchitecturalBlock(crown, 0.45, pavH, pavD, pavX - pavW / 2 + 0.22, ROOF_TOP + pavH / 2, pavZ, this.mats.limestone, 2.4);
    this.addArchitecturalBlock(crown, pavW * 0.65, pavH, 0.45, pavX - pavW * 0.15, ROOF_TOP + pavH / 2, pavZ - pavD / 2 + 0.22, this.mats.limestone, 2.4);

    // Pavilion glazing facing North & East (overlooking East Terrace & Skyline)
    const pavNorthGlass = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(pavW - 0.4, pavH - 0.15)), this.mats.glass);
    pavNorthGlass.position.set(pavX, ROOF_TOP + pavH / 2, pavZ + pavD / 2);
    crown.add(pavNorthGlass);
    const pavEastGlass = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(pavD - 0.4, pavH - 0.15)), this.mats.glass);
    pavEastGlass.rotation.y = Math.PI / 2;
    pavEastGlass.position.set(pavX + pavW / 2, ROOF_TOP + pavH / 2, pavZ);
    crown.add(pavEastGlass);

    // Floating Slatted Timber & Bronze Pergola extending forward over the cantilevered terrace
    const pergZ = 7.4;
    const pergW = 11.4;
    const pergD = 7.2;
    for (const [px, pz] of [
      [pavX - pergW / 2 + 0.2, pergZ - pergD / 2 + 0.2],
      [pavX + pergW / 2 - 0.2, pergZ - pergD / 2 + 0.2],
      [pavX - pergW / 2 + 0.2, pergZ + pergD / 2 - 0.2],
      [pavX + pergW / 2 - 0.2, pergZ + pergD / 2 - 0.2],
    ]) {
      this.addBox(crown, 0.16, pavH, 0.16, px, ROOF_TOP + pavH / 2, pz, this.mats.bronze);
    }
    this.addPerimeterTrim(crown, pergW, pergD, pavX, ROOF_TOP + pavH, pergZ, 0.16, 0.16);
    for (let i = 0; i < 16; i++) {
      const sz = pergZ - pergD / 2 + 0.35 + (i / 15) * (pergD - 0.7);
      this.addBox(crown, pergW - 0.35, 0.14, 0.09, pavX, ROOF_TOP + pavH + 0.02, sz, this.mats.timber);
    }

    // Perimeter rooftop planter beds
    this.addPlanterBed(crown, -18.8, ROOF_TOP + 0.04, 6.8, 1.3, 0.65, 9.4, 16);
    this.addPlanterBed(crown, -5.6, ROOF_TOP + 0.04, 6.8, 1.3, 0.65, 9.4, 16);

    this.root.add(crown);
  }

  // ===================== 7. PLANTERS, TREES & DISTANT URBAN CONTEXT =====================
  private addPlanterBed(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shrubCount: number
  ): void {
    this.addBox(parent, w, h, d, x, y + h / 2, z, this.mats.limestoneDark, true, true);
    this.addBox(parent, w - 0.2, 0.08, d - 0.2, x, y + h - 0.03, z, this.mats.soil, false, true);

    const cardGeo = this.trackGeo(new THREE.PlaneGeometry(0.62, 0.62));
    const totalCards = shrubCount * 3;
    const inst = new THREE.InstancedMesh(cardGeo, this.mats.foliageCard, totalCards);
    inst.castShadow = false;
    inst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < shrubCount; i++) {
      const t = shrubCount === 1 ? 0.5 : i / (shrubCount - 1);
      const sx = w >= d ? x - w / 2 + 0.45 + t * (w - 0.9) : x + (Math.sin(i * 2.1) * (w - 0.6)) * 0.25;
      const sz = d > w ? z - d / 2 + 0.45 + t * (d - 0.9) : z + (Math.cos(i * 2.3) * (d - 0.6)) * 0.25;
      const baseH = y + h + 0.24 + (i % 3) * 0.06;
      for (let c = 0; c < 3; c++) {
        dummy.position.set(sx, baseH, sz);
        dummy.rotation.set((c - 1) * 0.14, (c * Math.PI) / 3 + i * 0.5, 0);
        dummy.scale.setScalar(0.85 + (i % 4) * 0.1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    parent.add(inst);
  }

  private addArchitecturalTree(parent: THREE.Object3D, x: number, y: number, z: number, scale = 1.0): void {
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkGeo = this.trackGeo(new THREE.CylinderGeometry(0.11 * scale, 0.18 * scale, 2.6 * scale, 7));
    const trunk = new THREE.Mesh(trunkGeo, this.mats.bark);
    trunk.position.y = 1.3 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    const cardGeo = this.trackGeo(new THREE.PlaneGeometry(1.55 * scale, 1.55 * scale));
    const totalCards = 28;
    const inst = new THREE.InstancedMesh(cardGeo, this.mats.foliageCard, totalCards);
    inst.castShadow = true;
    inst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < totalCards; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / totalCards);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = (1.1 + (i % 3) * 0.35) * scale;
      dummy.position.set(
        Math.sin(phi) * Math.cos(theta) * r * 1.15,
        (3.2 + Math.cos(phi) * 0.95) * scale,
        Math.sin(phi) * Math.sin(theta) * r * 1.15
      );
      dummy.rotation.set((i % 5) * 0.22 - 0.4, theta, ((i + 2) % 4) * 0.18 - 0.3);
      dummy.scale.setScalar(0.85 + (i % 3) * 0.18);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    tree.add(inst);
    parent.add(tree);
  }

  private buildLandscapingAndPerimeter(): void {
    const land = new THREE.Group();
    land.name = 'LandscapingAndSiteFurniture';

    // Arrival plaza raised architectural planters & mature trees framing the Twin Wings
    this.addPlanterBed(land, -16.2, 0.02, 18.2, 7.6, 0.55, 2.4, 14);
    this.addArchitecturalTree(land, -18.2, 0.55, 18.2, 1.15);
    this.addArchitecturalTree(land, -13.6, 0.55, 18.2, 0.95);

    this.addPlanterBed(land, 16.4, 0.02, 18.2, 7.6, 0.55, 2.4, 14);
    this.addArchitecturalTree(land, 14.2, 0.55, 18.2, 1.05);
    this.addArchitecturalTree(land, 18.6, 0.55, 18.2, 1.15);

    this.addArchitecturalTree(land, -23.5, 0.02, 2.0, 1.2);
    this.addArchitecturalTree(land, 23.2, 0.02, -3.5, 1.15);

    // Subtle warm bronze plaza lighting bollards flanking the arrival walkway
    for (const bx of [-6.4, -3.2, 4.2, 7.4]) {
      this.addBox(land, 0.16, 0.88, 0.16, bx, 0.44, 16.5, this.mats.bronze);
      this.addBox(land, 0.12, 0.12, 0.12, bx, 0.8, 16.5, this.mats.warmLightFixture, false, false);
    }

    this.root.add(land);
  }

  private buildDistantSkyline(): void {
    const towerGeo = this.trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const specs: Array<[number, number, number, number, number]> = [
      [-68, -46, 16, 38, 14],
      [-44, -64, 18, 46, 16],
      [-12, -74, 22, 34, 16],
      [24, -70, 18, 52, 16],
      [58, -52, 20, 40, 16],
      [74, -14, 16, 36, 18],
      [72, 26, 18, 30, 16],
      [-74, -8, 18, 32, 18],
      [-68, 34, 16, 26, 16],
      [48, 62, 22, 24, 16],
      [-46, 66, 20, 22, 16],
    ];
    const inst = new THREE.InstancedMesh(towerGeo, this.mats.skylineTower, specs.length);
    const dummy = new THREE.Object3D();
    specs.forEach(([x, z, w, h, d], idx) => {
      dummy.position.set(x, h / 2 - 0.05, z);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    this.root.add(inst);
  }

  public dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.extraMaterials) m.dispose();
    this.geometries.length = 0;
    this.extraMaterials.length = 0;
    this.interactables.length = 0;
    this.suiteAnchors.clear();
    this.mountedModelIds.clear();
  }
}
