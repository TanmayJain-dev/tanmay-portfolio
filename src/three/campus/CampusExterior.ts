import * as THREE from 'three';
import { PROJECT_SUITES, type CubeFace, type ProjectSuite } from '../../data/portfolioData';
import { CampusMaterialLibrary } from './materials';
import type { AssetRegistry } from '../assets/AssetRegistry';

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
    this.root.name = 'InnovationCampusExterior';
    this.unitBoxGeo = this.trackGeo(new THREE.BoxGeometry(1, 1, 1));

    this.buildSiteAndPlaza();
    this.buildPodiumAndSteps();
    this.buildPrimaryStructureAndSlabs();
    this.buildCentralAtriumAndEntrance();
    this.buildWingFacadesAndInteriors();
    this.buildMidLevelTerrace();
    this.buildRooftopPavilionAndPergola();
    this.buildLandscapingAndSiteFurniture();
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
   * Builds a world-space UV-scaled architectural mesh (1 texture tile = tileSize meters)
   * so travertine, concrete, and oak PBR maps never stretch on tall piers or wide cantilevered slabs.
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
    // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z (4 verts per face)
    const faceScales: Array<[number, number]> = [
      [d / tileSize, h / tileSize], // +X
      [d / tileSize, h / tileSize], // -X
      [w / tileSize, d / tileSize], // +Y
      [w / tileSize, d / tileSize], // -Y
      [w / tileSize, h / tileSize], // +Z
      [w / tileSize, h / tileSize], // -Z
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
   * Mounts verified Phase 1 Draco-compressed CC0 models into the visible double-height lobby
   * and stepped rooftop terrace via shared geometry/material clones. Gracefully skips missing assets.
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

    // Stage 1: Double-height Grand Lobby lounge grouping (replaces placeholder boxes when loaded)
    mount('model_lounge_chair', [
      { pos: [8.45, 1.03, 5.85], rotY: Math.PI * 0.48, scale: 1.05 },
      { pos: [10.45, 1.03, 5.85], rotY: -Math.PI * 0.48, scale: 1.05 },
    ]);
    mount('model_coffee_table_01', [{ pos: [9.45, 1.03, 5.85], rotY: 0, scale: 1.05 }]);
    mount('model_potted_plant_04', [
      { pos: [4.2, 1.03, 6.9], rotY: 0.3, scale: 1.35 },
      { pos: [10.8, 1.03, 7.2], rotY: 1.2, scale: 1.35 },
    ]);

    if (this.mountedModelIds.has('model_lounge_chair')) {
      this.proceduralLobbyLounge.visible = false;
    }

    // Stage 2: Deferred interior plants, upper lounge table, and rooftop terrace seating
    mount('model_potted_plant_02', [
      { pos: [2.7, 1.03, 7.3], rotY: 0.4, scale: 1.25 },
      { pos: [11.2, 1.03, 3.2], rotY: 1.8, scale: 1.25 },
      { pos: [-5.6, 13.38, 4.4], rotY: 0.9, scale: 1.25 },
    ]);
    mount('model_coffee_table_02', [{ pos: [4.6, 13.38, 2.2], rotY: 0.15, scale: 1.05 }]);
    mount('model_terrace_set', [
      { pos: [7.6, 13.38, 5.4], rotY: -0.35, scale: 1.08 },
      { pos: [0.4, 9.54, -7.2], rotY: 0.2, scale: 1.05 },
    ]);
  }

  private flushInstancedBoxes(): void {
    this.root.updateMatrixWorld(true);
    const matIds = new Map<THREE.Material, number>();
    let nextId = 1;
    const buckets = new Map<string, { mat: THREE.Material; cast: boolean; receive: boolean; matrices: THREE.Matrix4[] }>();

    const localM = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();

    for (const item of this.pendingBoxes) {
      let mid = matIds.get(item.mat);
      if (!mid) {
        mid = nextId++;
        matIds.set(item.mat, mid);
      }
      const key = `${mid}-${item.castShadow ? 1 : 0}-${item.receiveShadow ? 1 : 0}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { mat: item.mat, cast: item.castShadow, receive: item.receiveShadow, matrices: [] };
        buckets.set(key, bucket);
      }
      pos.set(item.x, item.y, item.z);
      scl.set(item.w, item.h, item.d);
      localM.compose(pos, quat, scl);
      const worldM = new THREE.Matrix4().multiplyMatrices(item.parent.matrixWorld, localM);
      bucket.matrices.push(worldM);
    }

    buckets.forEach((b) => {
      const inst = new THREE.InstancedMesh(this.unitBoxGeo, b.mat, b.matrices.length);
      inst.castShadow = b.cast;
      inst.receiveShadow = b.receive;
      b.matrices.forEach((m, i) => inst.setMatrixAt(i, m));
      inst.instanceMatrix.needsUpdate = true;
      this.root.add(inst);
    });
    this.pendingBoxes.length = 0;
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
    plane.position.set(x, y + 0.012, z);
    parent.add(plane);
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

  private buildSiteAndPlaza(): void {
    const site = new THREE.Group();
    site.name = 'SiteAndArrivalPlaza';

    const apron = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(460, 460)), this.mats.groundApron);
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.04;
    apron.receiveShadow = true;
    site.add(apron);

    const courtyard = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(64, 0.08, 60)), this.mats.paving);
    courtyard.position.set(2, -0.02, 4);
    courtyard.receiveShadow = true;
    site.add(courtyard);

    // Subtle courtyard linear drainage channels
    this.addBox(site, 36, 0.02, 0.1, 0, 0.02, 13.8, this.mats.bronze, false, true);
    this.addBox(site, 0.1, 0.02, 22, 16.5, 0.02, 2.8, this.mats.bronze, false, true);

    // Grounded ambient-occlusion shadow under building podium
    this.addContactShadow(site, 0, 0.02, 0, 33.5, 27.5);

    this.root.add(site);
  }

  private buildPodiumAndSteps(): void {
    const podium = new THREE.Group();
    podium.name = 'ArrivalPodium';

    this.addBox(podium, 28.4, 0.42, 22.8, 0, 0.21, 0, this.mats.limestoneDark);
    this.addBox(podium, 26.8, 0.43, 21.2, 0, 0.635, 0, this.mats.limestone);
    this.addPerimeterTrim(podium, 27.0, 21.4, 0, 0.44, 0, 0.06, 0.12);

    // Illuminated arrival steps
    for (let i = 0; i < 3; i++) {
      const stepW = 10.6 - i * 0.4;
      const stepD = 0.55;
      const y = 0.14 + i * 0.27;
      const z = 12.15 - i * 0.5;
      this.addBox(podium, stepW, 0.27, stepD, 6.0, y, z, this.mats.limestone);
      this.addBox(
        podium,
        stepW - 0.5,
        0.032,
        0.045,
        6.0,
        y - 0.11,
        z + stepD / 2 + 0.01,
        this.mats.warmLightFixture,
        false,
        false
      );
    }

    this.addBox(podium, 0.48, 0.85, 2.2, 0.5, 0.425, 11.55, this.mats.limestoneDark);
    this.addBox(podium, 0.48, 0.85, 2.2, 11.5, 0.425, 11.55, this.mats.limestoneDark);

    this.root.add(podium);
  }

  private buildPrimaryStructureAndSlabs(): void {
    const structure = new THREE.Group();
    structure.name = 'PrimaryStructure';

    this.addBox(structure, 25.4, 0.16, 19.4, 0, 0.93, 0, this.mats.interiorFloor, false, true);

    // Level 2 slab (open around the double-height atrium)
    this.addBox(structure, 14.4, 0.44, 20.6, -5.6, 5.05, 0.65, this.mats.limestone);
    this.addBox(structure, 12.2, 0.44, 11.6, 7.6, 5.05, -3.85, this.mats.limestone);
    this.addBox(structure, 12.2, 0.44, 2.1, 7.6, 5.05, 9.9, this.mats.limestone);
    this.addBox(structure, 11.6, 0.08, 1.85, 7.6, 4.79, 9.8, this.mats.timber, false, true);
    this.addPerimeterTrim(structure, 26.8, 20.8, 0.5, 5.29, 0.65, 0.07, 0.14);

    // Level 3 slab
    this.addBox(structure, 26.6, 0.46, 20.6, 0.4, 9.25, 0.55, this.mats.limestone);
    this.addPerimeterTrim(structure, 26.8, 20.8, 0.4, 9.51, 0.55, 0.08, 0.14);
    this.addBox(structure, 25.8, 0.07, 1.4, 0.4, 8.99, 10.1, this.mats.timber, false, true);

    // Cantilevered Level 2 & Level 3 architectural concrete bevel slabs + bronze shadow-gap drip trims
    this.addArchitecturalBlock(structure, 25.8, 0.34, 19.8, 0.2, 5.05, 0.4, this.mats.porcelain, 3.2);
    this.addPerimeterTrim(structure, 25.96, 19.96, 0.2, 4.86, 0.4, 0.06, 0.12);
    this.addArchitecturalBlock(structure, 26.2, 0.38, 20.2, 0.2, 9.24, 0.4, this.mats.porcelain, 3.2);
    this.addPerimeterTrim(structure, 26.36, 20.36, 0.2, 9.03, 0.4, 0.06, 0.12);

    // Sculptural cantilevered bronze-and-timber arrival portal canopy over double-height entrance
    this.addArchitecturalBlock(structure, 10.6, 0.24, 3.2, 6.8, 4.92, 10.6, this.mats.porcelain, 2.8);
    this.addBox(structure, 10.72, 0.07, 3.32, 6.8, 5.06, 10.6, this.mats.bronze, true, true);
    this.addArchitecturalBlock(structure, 10.1, 0.06, 2.8, 6.8, 4.77, 10.55, this.mats.timber, 2.0, false, true);

    // Roof slab (Level 4 base) with architectural concrete edge + recessed bronze shadow reveal
    this.addArchitecturalBlock(structure, 22.0, 0.44, 16.4, 2.2, 13.06, 2.15, this.mats.porcelain, 3.2);
    this.addPerimeterTrim(structure, 22.16, 16.56, 2.2, 13.31, 2.15, 0.08, 0.14);
    this.addPerimeterTrim(structure, 21.88, 16.28, 2.2, 12.82, 2.15, 0.05, 0.1);
    this.addArchitecturalBlock(structure, 21.2, 0.07, 15.6, 2.2, 12.79, 2.15, this.mats.timber, 2.4, false, true);

    // Glazed 4-storey atrium skylight lantern crowning the double-height atrium void
    this.addArchitecturalBlock(structure, 7.6, 0.28, 5.4, 6.8, 13.48, 5.2, this.mats.bronze, 2.0, false, true);
    const skylightGlass = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(7.1, 0.12, 4.9)),
      this.mats.glass
    );
    skylightGlass.position.set(6.8, 13.56, 5.2);
    structure.add(skylightGlass);

    // World-UV-scaled structural travertine piers with bronze plinth shoes & bevelled capitals
    const columnPositions: Array<[number, number, number, number, number]> = [
      [-12.2, 9.6, 1.35, 1.35, 9.25],
      [-5.4, 9.6, 1.5, 0.95, 13.05],
      [1.2, 9.6, 1.4, 0.95, 13.05],
      [12.4, 9.6, 1.35, 1.35, 13.05],
      [12.4, 1.2, 1.1, 1.55, 13.05],
      [12.4, -8.8, 1.35, 1.35, 9.25],
      [4.2, -8.8, 1.5, 1.0, 9.25],
      [-4.2, -8.8, 1.5, 1.0, 9.25],
      [-12.2, -8.8, 1.35, 1.35, 9.25],
      [-12.2, 0.4, 1.1, 1.65, 9.25],
      [-8.2, 9.6, 0.95, 0.95, 13.05],
      [-8.2, -5.4, 1.05, 1.05, 13.05],
      [12.4, -5.4, 1.05, 1.05, 13.05],
    ];

    for (const [cx, cz, cw, cd, topY] of columnPositions) {
      const startY = cx === -8.2 || (cx === 12.4 && cz === -5.4) ? 9.25 : 0.85;
      const h = topY - startY;
      this.addArchitecturalBlock(structure, cw, h, cd, cx, startY + h / 2, cz, this.mats.limestone, 2.6);
      this.addBox(structure, cw + 0.08, 0.14, cd + 0.08, cx, startY + 0.07, cz, this.mats.bronze, false, true);
      this.addBox(structure, cw + 0.06, 0.06, cd + 0.06, cx, topY - 0.03, cz, this.mats.bronze, false, true);
    }

    // Bloomberg-inspired projecting anodized bronze architectural fins along Level 3 upper crown
    for (let fx = -1.6; fx <= 11.4; fx += 1.62) {
      this.addBox(structure, 0.07, 3.32, 0.42, fx, 11.15, 9.86, this.mats.bronze, true, true);
    }
    for (let fz = -4.6; fz <= 8.6; fz += 1.65) {
      this.addBox(structure, 0.42, 3.32, 0.07, 12.66, 11.15, fz, this.mats.bronze, true, true);
    }

    // Architectural concrete core volume
    this.addArchitecturalBlock(structure, 9.0, 11.8, 7.2, -2.4, 6.8, -0.6, this.mats.porcelain, 3.0, true, true);

    this.root.add(structure);
  }

  private buildCentralAtriumAndEntrance(): void {
    const atrium = new THREE.Group();
    atrium.name = 'CentralAtriumAndEntrance';

    // Double-height vertical timber feature wall + grazing cove light
    this.addBox(atrium, 9.4, 8.1, 0.35, 6.8, 4.95, 1.65, this.mats.timber);
    this.addBox(atrium, 8.8, 0.06, 0.14, 6.8, 8.88, 1.9, this.mats.warmLightFixture, false, false);

    // Sculptural reception desk with warm under-counter wash
    this.addBox(atrium, 3.8, 1.05, 0.95, 6.4, 1.5, 4.4, this.mats.limestone);
    this.addBox(atrium, 3.92, 0.08, 1.02, 6.4, 2.06, 4.4, this.mats.timber);
    this.addBox(atrium, 3.5, 0.05, 0.08, 6.4, 1.05, 4.9, this.mats.warmLightFixture, false, false);

    // Atrium visitor lounge grouping (procedural fallback hidden once Phase 1 CC0 GLBs load)
    this.addBox(atrium, 3.6, 0.03, 2.6, 9.4, 1.02, 5.9, this.mats.interiorRug, false, true);
    this.addBox(this.proceduralLobbyLounge, 0.95, 0.42, 0.85, 8.4, 1.24, 5.9, this.mats.interiorFabricWarm);
    this.addBox(this.proceduralLobbyLounge, 0.22, 0.44, 0.85, 8.0, 1.58, 5.9, this.mats.interiorFabricWarm);
    this.addBox(this.proceduralLobbyLounge, 0.95, 0.42, 0.85, 10.4, 1.24, 5.9, this.mats.interiorFabricWarm);
    this.addBox(this.proceduralLobbyLounge, 0.22, 0.44, 0.85, 10.8, 1.58, 5.9, this.mats.interiorFabricWarm);
    this.addBox(this.proceduralLobbyLounge, 0.95, 0.34, 0.65, 9.4, 1.2, 5.9, this.mats.limestone);
    atrium.add(this.proceduralLobbyLounge);

    // Floating-tread timber open staircase + slender bronze stringer + glass rail
    for (let s = 0; s < 14; s++) {
      this.addBox(atrium, 1.75, 0.09, 0.34, 3.1 + s * 0.24, 1.25 + s * 0.27, 2.55, this.mats.timber, true, true);
    }
    const stairRail = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.8, 0.95, 0.04)), this.mats.balustradeGlass);
    stairRail.position.set(4.75, 3.42, 2.78);
    stairRail.rotation.z = 0.68;
    atrium.add(stairRail);

    // Suspended warm linear pendant lights in the double-height volume
    for (const lx of [4.2, 6.8, 9.4]) {
      this.addBox(atrium, 0.03, 1.35, 0.03, lx, 8.32, 4.0, this.mats.bronze, false, false);
      this.addBox(atrium, 0.03, 1.35, 0.03, lx, 8.32, 6.8, this.mats.bronze, false, false);
      this.addBox(atrium, 0.14, 0.07, 4.2, lx, 7.62, 5.4, this.mats.bronze, false, false);
      this.addBox(atrium, 0.1, 0.03, 4.1, lx, 7.57, 5.4, this.mats.warmLightFixture, false, false);
    }

    // Recessed entrance vestibule portal
    const portalZ = 8.5;
    this.addBox(atrium, 9.6, 0.26, 0.6, 6.8, 4.72, portalZ, this.mats.bronze);
    this.addBox(atrium, 0.24, 3.85, 0.6, 2.1, 2.8, portalZ, this.mats.bronze);
    this.addBox(atrium, 0.24, 3.85, 0.6, 11.5, 2.8, portalZ, this.mats.bronze);
    this.addBox(atrium, 0.09, 3.7, 0.14, 5.2, 2.75, portalZ, this.mats.bronze);
    this.addBox(atrium, 0.09, 3.7, 0.14, 8.4, 2.75, portalZ, this.mats.bronze);
    this.addBox(atrium, 0.055, 3.7, 0.1, 6.8, 2.75, portalZ, this.mats.bronze);
    this.addBox(atrium, 0.04, 1.15, 0.14, 6.55, 2.15, portalZ + 0.1, this.mats.bronze, false, false);
    this.addBox(atrium, 0.04, 1.15, 0.14, 7.05, 2.15, portalZ + 0.1, this.mats.bronze, false, false);

    // Clear double-height curtain wall glass
    const northAtriumGlass = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(9.3, 8.0)), this.mats.glass);
    northAtriumGlass.position.set(6.8, 4.95, portalZ);
    atrium.add(northAtriumGlass);

    this.addBox(atrium, 9.5, 0.14, 0.22, 6.8, 7.1, portalZ + 0.04, this.mats.bronze);
    for (const mx of [3.8, 6.8, 9.8]) {
      this.addBox(atrium, 0.085, 3.9, 0.22, mx, 7.0, portalZ + 0.04, this.mats.bronze);
    }

    const eastAtriumGlass = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(7.2, 8.0)), this.mats.glass);
    eastAtriumGlass.rotation.y = Math.PI / 2;
    eastAtriumGlass.position.set(12.15, 4.95, 5.4);
    atrium.add(eastAtriumGlass);
    for (const mz of [2.6, 5.4, 8.2]) {
      this.addBox(atrium, 0.22, 8.0, 0.085, 12.22, 4.95, mz, this.mats.bronze);
    }
    this.addBox(atrium, 0.22, 0.14, 7.4, 12.22, 5.05, 5.4, this.mats.bronze);

    // Entrance soffit downlights
    for (const dx of [3.2, 5.6, 8.0, 10.4]) {
      this.addBox(atrium, 0.24, 0.04, 0.24, dx, 4.74, 9.65, this.mats.warmLightFixture, false, false);
    }

    this.root.add(atrium);
  }

  private buildRecessedStudioBay(spec: BaySpec): void {
    const bay = new THREE.Group();
    bay.position.copy(spec.center);
    bay.rotation.y = spec.rotY;

    const { width, height, depth } = spec;
    const variant = spec.roomVariant ?? 0;

    // 1. Deep architectural bronze reveal frame (inset 0.035m from stone piers/slabs to eliminate z-fighting)
    const inset = 0.035;
    const fw = width - inset * 2;
    const fh = height - inset * 2;
    const frameThick = 0.12;
    const revealD = 0.58;
    this.addBox(bay, fw, frameThick, revealD, 0, fh / 2 - frameThick / 2, -revealD / 2 - 0.02, this.mats.bronze);
    this.addBox(bay, fw, frameThick, revealD, 0, -fh / 2 + frameThick / 2, -revealD / 2 - 0.02, this.mats.bronze);
    this.addBox(bay, frameThick, fh - frameThick * 2, revealD, -fw / 2 + frameThick / 2, 0, -revealD / 2 - 0.02, this.mats.bronze);
    this.addBox(bay, frameThick, fh - frameThick * 2, revealD, fw / 2 - frameThick / 2, 0, -revealD / 2 - 0.02, this.mats.bronze);

    // 2. Slim mullions & transom
    for (let i = 1; i < spec.mullionCount; i++) {
      const mx = -width / 2 + (i / spec.mullionCount) * width;
      this.addBox(bay, 0.07, height - frameThick * 2, 0.18, mx, 0, -0.22, this.mats.bronze);
    }
    this.addBox(bay, width - frameThick * 2, 0.065, 0.16, 0, height * 0.24, -0.22, this.mats.bronze);

    // 3. Detailed, occupied 3D studio interior room
    const innerW = width - 0.24;
    const innerH = height - 0.24;
    const floorY = -innerH / 2 + 0.12;
    const ceilY = innerH / 2 - 0.1;

    this.addBox(bay, innerW, innerH, 0.14, 0, 0, -depth, this.mats.interiorWall, false, true);
    this.addBox(bay, 0.14, innerH, depth, -innerW / 2, 0, -depth / 2, this.mats.interiorWall, false, true);
    this.addBox(bay, 0.14, innerH, depth, innerW / 2, 0, -depth / 2, this.mats.interiorWall, false, true);
    this.addBox(bay, innerW, 0.12, depth, 0, floorY - 0.06, -depth / 2, this.mats.interiorFloor, false, true);
    this.addBox(bay, innerW, 0.1, depth, 0, ceilY + 0.05, -depth / 2, this.mats.porcelain, false, true);

    // Acoustic timber ceiling baffle strips + warm linear pendant/cove lighting
    const baffles = 4;
    for (let b = 0; b < baffles; b++) {
      const bz = -0.55 - (b / (baffles - 1)) * (depth - 1.1);
      this.addBox(bay, innerW * 0.9, 0.1, 0.06, 0, ceilY - 0.04, bz, this.mats.timber, false, false);
    }
    this.addBox(bay, innerW * 0.72, 0.045, 0.18, 0, ceilY - 0.09, -depth * 0.42, this.mats.warmLightFixture, false, false);
    this.addBox(bay, innerW * 0.56, 0.04, 0.12, 0, ceilY - 0.08, -depth * 0.78, this.mats.warmLightFixture, false, false);

    // Warm timber accent partition or rear credenza shelving
    this.addBox(bay, innerW * 0.34, innerH * 0.82, 0.12, innerW * 0.28, 0, -depth + 0.18, this.mats.timber, false, true);
    // Floating wall shelves on back wall
    this.addBox(bay, innerW * 0.36, 0.05, 0.28, -innerW * 0.22, 0.35, -depth + 0.22, this.mats.interiorFurnitureWood, false, true);
    this.addBox(bay, innerW * 0.36, 0.05, 0.28, -innerW * 0.22, -0.15, -depth + 0.22, this.mats.interiorFurnitureWood, false, true);

    // Main workstation desk + slender bronze legs + ultrawide monitor + task chair
    const deskW = Math.min(2.6, innerW * 0.5);
    const deskX = variant % 2 === 0 ? -innerW * 0.14 : innerW * 0.08;
    const deskZ = -depth * 0.52;
    this.addBox(bay, deskW, 0.065, 0.84, deskX, floorY + 0.74, deskZ, this.mats.interiorFurnitureWood, true, true);
    this.addBox(bay, 0.06, 0.74, 0.74, deskX - deskW / 2 + 0.1, floorY + 0.37, deskZ, this.mats.bronze, false, true);
    this.addBox(bay, 0.06, 0.74, 0.74, deskX + deskW / 2 - 0.1, floorY + 0.37, deskZ, this.mats.bronze, false, true);

    // Monitor display & stand
    this.addBox(bay, 0.05, 0.2, 0.05, deskX, floorY + 0.86, deskZ - 0.14, this.mats.bronze, false, false);
    this.addBox(bay, 0.82, 0.44, 0.04, deskX, floorY + 1.12, deskZ - 0.14, this.mats.bronze, false, false);
    this.addBox(bay, 0.78, 0.4, 0.02, deskX, floorY + 1.12, deskZ - 0.11, this.mats.monitorScreen, false, false);

    // Ergonomic chair behind desk
    this.addBox(bay, 0.52, 0.08, 0.48, deskX, floorY + 0.46, deskZ + 0.42, this.mats.interiorFurnitureDark, false, true);
    this.addBox(bay, 0.5, 0.54, 0.08, deskX, floorY + 0.74, deskZ + 0.64, this.mats.interiorFurnitureDark, false, true);
    this.addBox(bay, 0.07, 0.44, 0.07, deskX, floorY + 0.22, deskZ + 0.42, this.mats.bronze, false, false);

    // Warm architectural floor/side lamp + lounge seat on opposite side of larger rooms
    if (innerW >= 4.4) {
      const loungeX = variant % 2 === 0 ? innerW * 0.28 : -innerW * 0.28;
      this.addBox(bay, 1.25, 0.38, 0.72, loungeX, floorY + 0.2, -depth * 0.68, this.mats.interiorFabricWarm, true, true);
      this.addBox(bay, 1.25, 0.36, 0.18, loungeX, floorY + 0.52, -depth * 0.68 - 0.28, this.mats.interiorFabricWarm, false, true);
      // Warm standing floor lamp
      const lampX = loungeX + (variant % 2 === 0 ? 0.78 : -0.78);
      this.addBox(bay, 0.04, 1.55, 0.04, lampX, floorY + 0.78, -depth * 0.74, this.mats.bronze, false, false);
      this.addBox(bay, 0.24, 0.28, 0.24, lampX, floorY + 1.58, -depth * 0.74, this.mats.warmLightFixture, false, false);
    }

    // 4. Clear/lightly tinted architectural glazing
    const glassMesh = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(innerW, innerH)),
      this.mats.glass
    );
    glassMesh.position.set(0, 0, -0.24);
    bay.add(glassMesh);

    if (spec.hasSunShelf) {
      this.addBox(bay, width + 0.4, 0.16, 0.82, 0, height * 0.24, 0.34, this.mats.limestone);
      this.addBox(bay, width + 0.42, 0.04, 0.12, 0, height * 0.24 + 0.09, 0.72, this.mats.bronze, false, true);
    }

    if (spec.hasBriseSoleil) {
      const finCount = Math.max(4, Math.round(width / 1.35));
      for (let f = 0; f < finCount; f++) {
        const fx = -width / 2 + 0.55 + (f / Math.max(1, finCount - 1)) * (width - 1.1);
        this.addBox(bay, 0.065, height - 0.18, 0.34, fx, 0, 0.14, this.mats.timber);
        this.addBox(bay, 0.025, height - 0.18, 0.36, fx + 0.038, 0, 0.14, this.mats.bronze, false, true);
      }
    }

    if (spec.suite) {
      const indicatorMat = spec.suite.tier === 'flagship' ? this.mats.accentPersimmon : this.mats.accentCobalt;
      this.addBox(bay, 0.55, 0.05, 0.08, -width / 2 + 0.48, -height / 2 + 0.18, -0.02, indicatorMat, false, false);

      const hitMat = this.trackMat(
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      const hitMesh = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(width, height)), hitMat);
      hitMesh.position.set(0, 0, -0.04);
      hitMesh.userData = { type: 'suite-window', suiteId: spec.suite.id };
      bay.add(hitMesh);
      this.interactables.push(hitMesh);

      const worldPos = spec.center.clone();
      const worldNormal = FACE_NORMALS[spec.suite.wing].clone();
      this.suiteAnchors.set(spec.suite.id, {
        suite: spec.suite,
        worldPos,
        worldNormal,
        hitMesh,
      });
    }

    this.root.add(bay);
  }

  private buildWingFacadesAndInteriors(): void {
    const byId = new Map(PROJECT_SUITES.map((s) => [s.id, s]));

    const bays: BaySpec[] = [
      // NORTH FAÇADE (+Z)
      { center: new THREE.Vector3(-8.8, 2.95, 9.6), width: 5.3, height: 3.65, depth: 3.2, rotY: 0, mullionCount: 3, suite: byId.get('vendorshield'), roomVariant: 0 },
      { center: new THREE.Vector3(-2.1, 2.95, 9.6), width: 5.0, height: 3.65, depth: 3.2, rotY: 0, mullionCount: 3, suite: byId.get('drainnet'), roomVariant: 1 },
      { center: new THREE.Vector3(-8.8, 7.15, 9.75), width: 5.4, height: 3.65, depth: 3.4, rotY: 0, mullionCount: 3, suite: byId.get('aegis'), roomVariant: 1 },
      { center: new THREE.Vector3(-2.1, 7.15, 9.75), width: 5.0, height: 3.65, depth: 3.4, rotY: 0, mullionCount: 3, suite: byId.get('brinelock'), roomVariant: 0 },
      { center: new THREE.Vector3(-2.1, 11.15, 9.55), width: 5.0, height: 3.25, depth: 3.0, rotY: 0, mullionCount: 3, roomVariant: 0 },
      { center: new THREE.Vector3(6.8, 11.15, 9.55), width: 9.2, height: 3.25, depth: 3.2, rotY: 0, mullionCount: 4, roomVariant: 1 },

      // EAST FAÇADE (+X)
      { center: new THREE.Vector3(12.35, 2.95, -2.0), width: 4.5, height: 3.65, depth: 3.2, rotY: Math.PI / 2, mullionCount: 3, suite: byId.get('satquery'), roomVariant: 0 },
      { center: new THREE.Vector3(12.35, 2.95, -6.5), width: 3.4, height: 3.65, depth: 3.0, rotY: Math.PI / 2, mullionCount: 2, suite: byId.get('arxiv-intel'), roomVariant: 1 },
      { center: new THREE.Vector3(12.45, 7.15, -2.6), width: 5.6, height: 3.65, depth: 3.4, rotY: Math.PI / 2, mullionCount: 3, hasSunShelf: true, suite: byId.get('topos'), roomVariant: 1 },
      { center: new THREE.Vector3(12.45, 7.15, -7.0), width: 2.8, height: 3.65, depth: 3.0, rotY: Math.PI / 2, mullionCount: 2, suite: byId.get('agora'), roomVariant: 0 },
      { center: new THREE.Vector3(12.35, 11.15, 3.6), width: 9.2, height: 3.25, depth: 3.0, rotY: Math.PI / 2, mullionCount: 4, roomVariant: 0 },
      { center: new THREE.Vector3(12.35, 11.15, -2.8), width: 4.6, height: 3.25, depth: 3.0, rotY: Math.PI / 2, mullionCount: 2, roomVariant: 1 },

      // SOUTH FAÇADE (-Z)
      { center: new THREE.Vector3(8.2, 2.95, -8.8), width: 6.2, height: 3.65, depth: 3.2, rotY: Math.PI, mullionCount: 3, suite: byId.get('calcmethods'), roomVariant: 0 },
      { center: new THREE.Vector3(-8.2, 2.95, -8.8), width: 6.2, height: 3.65, depth: 3.2, rotY: Math.PI, mullionCount: 3, suite: byId.get('ecosort'), roomVariant: 1 },
      { center: new THREE.Vector3(0.0, 7.15, -8.8), width: 6.8, height: 3.65, depth: 3.4, rotY: Math.PI, mullionCount: 4, suite: byId.get('campusiq'), roomVariant: 0 },
      { center: new THREE.Vector3(8.2, 7.15, -8.8), width: 6.2, height: 3.65, depth: 3.2, rotY: Math.PI, mullionCount: 3, roomVariant: 1 },
      { center: new THREE.Vector3(-8.2, 7.15, -8.8), width: 6.2, height: 3.65, depth: 3.2, rotY: Math.PI, mullionCount: 3, roomVariant: 0 },
      { center: new THREE.Vector3(2.0, 11.15, -5.4), width: 17.6, height: 3.25, depth: 3.0, rotY: Math.PI, mullionCount: 6, roomVariant: 1 },

      // WEST FAÇADE (-X)
      { center: new THREE.Vector3(-12.2, 2.95, 5.0), width: 7.4, height: 3.65, depth: 3.2, rotY: -Math.PI / 2, mullionCount: 4, hasBriseSoleil: true, suite: byId.get('equiwatch'), roomVariant: 0 },
      { center: new THREE.Vector3(-12.2, 2.95, -4.2), width: 7.4, height: 3.65, depth: 3.2, rotY: -Math.PI / 2, mullionCount: 4, hasBriseSoleil: true, suite: byId.get('case-closed'), roomVariant: 1 },
      { center: new THREE.Vector3(-12.2, 7.15, 5.0), width: 7.4, height: 3.65, depth: 3.4, rotY: -Math.PI / 2, mullionCount: 4, hasBriseSoleil: true, suite: byId.get('koshpramaan'), roomVariant: 1 },
      { center: new THREE.Vector3(-12.2, 7.15, -4.2), width: 7.4, height: 3.65, depth: 3.4, rotY: -Math.PI / 2, mullionCount: 4, hasBriseSoleil: true, roomVariant: 0 },
      { center: new THREE.Vector3(-8.2, 11.15, 2.0), width: 13.6, height: 3.25, depth: 3.0, rotY: -Math.PI / 2, mullionCount: 5, roomVariant: 0 },
    ];

    for (const spec of bays) {
      this.buildRecessedStudioBay(spec);
    }

    this.addBox(this.root, 6.8, 3.8, 0.75, 0.0, 2.95, -8.8, this.mats.limestone);
  }

  private addGlassBalustrade(
    parent: THREE.Object3D,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    baseY: number,
    height = 1.1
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

    const posts = Math.max(2, Math.round(len / 2.8) + 1);
    for (let i = 0; i < posts; i++) {
      const pz = -len / 2 + (i / (posts - 1)) * len;
      this.addBox(railGroup, 0.05, height, 0.05, 0, height / 2, pz, this.mats.bronze, false, false);
    }

    parent.add(railGroup);
  }

  private buildMidLevelTerrace(): void {
    const terrace = new THREE.Group();
    terrace.name = 'MidLevelPlantedTerrace';

    const baseY = 9.5;
    this.addBox(terrace, 25.2, 0.06, 3.3, 0.2, baseY, -7.45, this.mats.timber, false, true);
    this.addBox(terrace, 3.6, 0.06, 15.8, -10.55, baseY, 1.5, this.mats.timber, false, true);

    this.addGlassBalustrade(terrace, -12.4, -9.2, 12.8, -9.2, baseY);
    this.addGlassBalustrade(terrace, -12.4, -9.2, -12.4, 9.8, baseY);
    this.addGlassBalustrade(terrace, -12.4, 9.8, -8.5, 9.8, baseY);
    this.addGlassBalustrade(terrace, 12.8, -9.2, 12.8, -5.6, baseY);

    this.addPlanterBed(terrace, -6.2, baseY, -8.4, 6.2, 0.65, 1.0, 12);
    this.addPlanterBed(terrace, 5.2, baseY, -8.4, 6.8, 0.65, 1.0, 14);
    this.addPlanterBed(terrace, -11.55, baseY, 2.2, 1.0, 0.65, 6.8, 14);

    this.addBench(terrace, -0.4, baseY, -7.2, 0);
    this.addBench(terrace, -10.2, baseY, -2.6, Math.PI / 2);

    this.root.add(terrace);
  }

  private buildRooftopPavilionAndPergola(): void {
    const roof = new THREE.Group();
    roof.name = 'RooftopPavilionAndPergola';

    const baseY = 13.32;
    this.addBox(roof, 21.2, 0.08, 15.6, 2.2, baseY, 2.15, this.mats.paving, false, true);

    this.addGlassBalustrade(roof, -8.3, 9.85, 12.7, 9.85, baseY + 0.04, 1.15);
    this.addGlassBalustrade(roof, 12.7, 9.85, 12.7, -5.55, baseY + 0.04, 1.15);
    this.addGlassBalustrade(roof, 12.7, -5.55, -8.3, -5.55, baseY + 0.04, 1.15);
    this.addGlassBalustrade(roof, -8.3, -5.55, -8.3, 9.85, baseY + 0.04, 1.15);

    const pavX = -2.4;
    const pavZ = 1.6;
    const pavW = 9.2;
    const pavD = 6.8;
    const pavH = 3.1;

    this.addBox(roof, pavW + 1.4, 0.34, pavD + 1.4, pavX, baseY + pavH + 0.17, pavZ, this.mats.limestone);
    this.addPerimeterTrim(roof, pavW + 1.48, pavD + 1.48, pavX, baseY + pavH + 0.36, pavZ, 0.06, 0.14);
    this.addBox(roof, pavW + 1.0, 0.06, pavD + 1.0, pavX, baseY + pavH - 0.02, pavZ, this.mats.timber, false, true);
    this.addBox(roof, 0.45, pavH, pavD, pavX - pavW / 2 + 0.22, baseY + pavH / 2, pavZ, this.mats.limestone);
    this.addBox(roof, pavW * 0.55, pavH, 0.45, pavX - pavW * 0.22, baseY + pavH / 2, pavZ - pavD / 2 + 0.22, this.mats.limestone);
    this.addBox(roof, pavW - 0.5, 0.08, pavD - 0.5, pavX, baseY + 0.08, pavZ, this.mats.interiorFloor, false, true);
    this.addBox(roof, 5.4, 0.06, 0.2, pavX + 0.4, baseY + pavH - 0.08, pavZ, this.mats.warmLightFixture, false, false);

    // Interior reading table inside the rooftop pavilion
    this.addBox(roof, 2.8, 0.07, 1.1, pavX + 0.4, baseY + 0.84, pavZ + 0.2, this.mats.interiorFurnitureWood);
    this.addBox(roof, 0.08, 0.78, 0.9, pavX - 0.8, baseY + 0.45, pavZ + 0.2, this.mats.bronze);
    this.addBox(roof, 0.08, 0.78, 0.9, pavX + 1.6, baseY + 0.45, pavZ + 0.2, this.mats.bronze);

    const glassN = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(pavW - 0.4, pavH - 0.1)), this.mats.glass);
    glassN.position.set(pavX, baseY + pavH / 2, pavZ + pavD / 2);
    roof.add(glassN);
    const glassE = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(pavD - 0.4, pavH - 0.1)), this.mats.glass);
    glassE.rotation.y = Math.PI / 2;
    glassE.position.set(pavX + pavW / 2, baseY + pavH / 2, pavZ);
    roof.add(glassE);
    for (const mx of [pavX - 1.5, pavX + 1.5, pavX + pavW / 2]) {
      this.addBox(roof, 0.1, pavH, 0.14, mx, baseY + pavH / 2, pavZ + pavD / 2, this.mats.bronze);
    }
    for (const mz of [pavZ - pavD / 2, pavZ, pavZ + pavD / 2]) {
      this.addBox(roof, 0.14, pavH, 0.1, pavX + pavW / 2, baseY + pavH / 2, mz, this.mats.bronze);
    }

    // Slatted Timber & Dark-Bronze Pergola
    const pergX = 7.4;
    const pergZ = 2.0;
    const pergW = 8.4;
    const pergD = 10.6;
    const pergY = baseY + 3.05;

    for (const px of [pergX - pergW / 2 + 0.2, pergX + pergW / 2 - 0.2]) {
      for (const pz of [pergZ - pergD / 2 + 0.2, pergZ, pergZ + pergD / 2 - 0.2]) {
        this.addBox(roof, 0.2, 3.05, 0.2, px, baseY + 1.525, pz, this.mats.bronze);
      }
    }
    this.addBox(roof, pergW + 0.4, 0.28, 0.32, pergX, pergY, pergZ + pergD / 2, this.mats.limestone);
    this.addBox(roof, pergW + 0.4, 0.28, 0.32, pergX, pergY, pergZ - pergD / 2, this.mats.limestone);
    this.addBox(roof, 0.32, 0.28, pergD + 0.4, pergX - pergW / 2, pergY, pergZ, this.mats.limestone);
    this.addBox(roof, 0.32, 0.28, pergD + 0.4, pergX + pergW / 2, pergY, pergZ, this.mats.limestone);

    const slatCount = 20;
    const slatGeo = this.trackGeo(new THREE.BoxGeometry(pergW - 0.3, 0.14, 0.16));
    const slatsInst = new THREE.InstancedMesh(slatGeo, this.mats.timber, slatCount);
    slatsInst.castShadow = true;
    slatsInst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < slatCount; i++) {
      const z = pergZ - pergD / 2 + 0.45 + (i / (slatCount - 1)) * (pergD - 0.9);
      dummy.position.set(pergX, pergY - 0.02, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      slatsInst.setMatrixAt(i, dummy.matrix);
    }
    slatsInst.instanceMatrix.needsUpdate = true;
    roof.add(slatsInst);

    // Rooftop lounge seating + coffee table + warm lantern + contact shadow
    this.addContactShadow(roof, 7.8, baseY + 0.04, 3.2, 5.4, 5.2);
    this.addBox(roof, 3.4, 0.44, 1.05, 7.2, baseY + 0.26, 4.4, this.mats.interiorFurnitureDark);
    this.addBox(roof, 3.4, 0.4, 0.24, 7.2, baseY + 0.6, 4.82, this.mats.interiorFurnitureDark);
    this.addBox(roof, 1.05, 0.44, 3.0, 9.4, baseY + 0.26, 2.5, this.mats.interiorFurnitureDark);
    this.addBox(roof, 1.8, 0.34, 1.2, 7.2, baseY + 0.21, 2.4, this.mats.limestone);
    this.addBox(roof, 0.22, 0.32, 0.22, 7.5, baseY + 0.54, 2.3, this.mats.warmLightFixture, false, false);

    this.addPlanterBed(roof, 6.8, baseY + 0.04, 8.95, 9.4, 0.62, 1.0, 18);
    this.addPlanterBed(roof, 11.75, baseY + 0.04, -0.8, 1.0, 0.62, 7.6, 14);
    this.addPlanterBed(roof, -3.0, baseY + 0.04, -4.65, 8.4, 0.62, 1.0, 14);

    this.addCourtyardTree(roof, 11.6, baseY + 0.6, 8.6, 0.62, 701);
    this.addCourtyardTree(roof, -6.8, baseY + 0.6, -4.4, 0.58, 702);

    this.root.add(roof);
  }

  /**
   * Architectural stone planter filled with lush, multi-angled alpha-cutout botanical shrubs.
   */
  private addPlanterBed(
    parent: THREE.Object3D,
    x: number,
    baseY: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shrubCount: number
  ): void {
    const planter = new THREE.Group();
    planter.position.set(x, baseY, z);

    this.addContactShadow(planter, 0, 0, 0, w + 0.9, d + 0.9);
    this.addBox(planter, w, h, d, 0, h / 2, 0, this.mats.limestone);
    this.addBox(planter, w - 0.22, 0.08, d - 0.22, 0, h - 0.02, 0, this.mats.soil, false, true);

    const cardGeo = this.trackGeo(new THREE.PlaneGeometry(0.85, 0.72));
    const totalCards = shrubCount * 3;
    const inst = new THREE.InstancedMesh(cardGeo, this.mats.foliageCard, totalCards);
    inst.castShadow = true;
    inst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const tones = [0x889b6e, 0x73875b, 0x99ab7c, 0x677c52];
    const alongX = w >= d;

    let idx = 0;
    for (let i = 0; i < shrubCount; i++) {
      const t = shrubCount === 1 ? 0.5 : i / (shrubCount - 1);
      const sx = alongX ? -w / 2 + 0.35 + t * (w - 0.7) : ((i % 3) - 1) * (w * 0.22);
      const sz = alongX ? ((i % 3) - 1) * (d * 0.22) : -d / 2 + 0.35 + t * (d - 0.7);
      const scale = 0.72 + ((i * 29) % 10) * 0.055;

      // Three crossed botanical cards per shrub for lush 360-degree silhouette
      for (let k = 0; k < 3; k++) {
        dummy.position.set(sx + (k - 1) * 0.08, h + 0.26 * scale, sz + ((k % 2) - 0.5) * 0.08);
        dummy.rotation.set(
          (k === 2 ? 0.35 : -0.15) + ((i % 3) - 1) * 0.12,
          (k * Math.PI) / 3 + i * 0.7,
          ((k % 2) - 0.5) * 0.18
        );
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        color.setHex(tones[(i + k) % tones.length]);
        inst.setColorAt(idx, color);
        idx++;
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    planter.add(inst);

    parent.add(planter);
  }

  /**
   * Sculptural multi-stem architectural courtyard tree with branching trunks and
   * instanced botanical leaf-cluster cards (organic, airy silhouette — never low-poly spheres).
   */
  private addCourtyardTree(
    parent: THREE.Object3D,
    x: number,
    baseY: number,
    z: number,
    scale: number,
    seed: number
  ): void {
    const tree = new THREE.Group();
    tree.position.set(x, baseY, z);
    tree.scale.setScalar(scale);

    const stems: Array<{ tiltX: number; tiltZ: number; h: number; rBot: number; rTop: number }> = [
      { tiltX: 0.08, tiltZ: 0.07, h: 3.4, rBot: 0.12, rTop: 0.045 },
      { tiltX: -0.15, tiltZ: 0.12, h: 3.0, rBot: 0.095, rTop: 0.04 },
      { tiltX: 0.07, tiltZ: -0.16, h: 2.8, rBot: 0.09, rTop: 0.038 },
    ];

    const canopyCenters: Array<[number, number, number]> = [];

    stems.forEach((st, idx) => {
      const trunk = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(st.rTop, st.rBot, st.h, 10)),
        this.mats.bark
      );
      const midX = Math.sin(st.tiltZ) * st.h * 0.35;
      const midZ = Math.sin(st.tiltX) * st.h * 0.35;
      trunk.position.set(midX, st.h / 2, midZ);
      trunk.rotation.set(st.tiltX, idx * 0.7, -st.tiltZ);
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tree.add(trunk);

      const tipX = Math.sin(st.tiltZ) * st.h * 0.72;
      const tipY = st.h - 0.05;
      const tipZ = Math.sin(st.tiltX) * st.h * 0.72;
      canopyCenters.push([tipX, tipY + 0.25, tipZ]);

      // Secondary architectural twigs reaching out into the crown
      for (let b = 0; b < 2; b++) {
        const bAng = idx * 2.1 + b * 2.8 + seed * 0.1;
        const bLen = 1.05;
        const branch = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.022, 0.042, bLen, 7)),
          this.mats.bark
        );
        branch.position.set(
          tipX + Math.cos(bAng) * 0.28,
          tipY + 0.15,
          tipZ + Math.sin(bAng) * 0.28
        );
        branch.rotation.set(Math.sin(bAng) * 0.62, 0, -Math.cos(bAng) * 0.62);
        branch.castShadow = true;
        tree.add(branch);
        canopyCenters.push([
          tipX + Math.cos(bAng) * 0.65,
          tipY + 0.45 + b * 0.18,
          tipZ + Math.sin(bAng) * 0.65,
        ]);
      }
    });

    // Instanced crossed botanical foliage cards across all crown clusters
    const cardsPerCluster = 9;
    const totalCards = canopyCenters.length * cardsPerCluster;
    const cardGeo = this.trackGeo(new THREE.PlaneGeometry(1.18, 1.08));
    const inst = new THREE.InstancedMesh(cardGeo, this.mats.foliageCard, totalCards);
    inst.castShadow = true;
    inst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const tones = [0x8ea372, 0x7c9262, 0xa2b484, 0x6c8256, 0x97a97b];

    let idx = 0;
    canopyCenters.forEach(([cx, cy, cz], cIdx) => {
      for (let k = 0; k < cardsPerCluster; k++) {
        const ang = ((k + cIdx * 3 + seed) * 2.39996) % (Math.PI * 2);
        const rad = 0.14 + (k % 3) * 0.24;
        const s = 0.78 + ((k * 17 + cIdx * 11 + seed) % 7) * 0.075;

        dummy.position.set(
          cx + Math.cos(ang) * rad,
          cy + ((k % 4) - 1.5) * 0.2,
          cz + Math.sin(ang) * rad
        );
        dummy.rotation.set(
          ((k % 3) - 1) * 0.55,
          ang + k * 0.65,
          ((k % 2) - 0.5) * 0.45
        );
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        color.setHex(tones[(k + cIdx) % tones.length]);
        inst.setColorAt(idx, color);
        idx++;
      }
    });

    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    tree.add(inst);

    parent.add(tree);
  }

  private addBench(parent: THREE.Object3D, x: number, baseY: number, z: number, rotY: number): void {
    const bench = new THREE.Group();
    bench.position.set(x, baseY, z);
    bench.rotation.y = rotY;

    this.addContactShadow(bench, 0, 0, 0, 2.5, 1.0);
    this.addBox(bench, 0.24, 0.42, 0.54, -0.82, 0.21, 0, this.mats.limestoneDark);
    this.addBox(bench, 0.24, 0.42, 0.54, 0.82, 0.21, 0, this.mats.limestoneDark);
    this.addBox(bench, 2.15, 0.09, 0.62, 0, 0.46, 0, this.mats.timber);

    parent.add(bench);
  }

  private addBollard(parent: THREE.Object3D, x: number, baseY: number, z: number): void {
    const b = new THREE.Group();
    b.position.set(x, baseY, z);
    this.addContactShadow(b, 0, 0, 0, 0.55, 0.55);
    this.addBox(b, 0.16, 0.72, 0.16, 0, 0.36, 0, this.mats.bronze);
    this.addBox(b, 0.14, 0.09, 0.14, 0, 0.62, 0, this.mats.warmLightFixture, false, false);
    this.addBox(b, 0.18, 0.05, 0.18, 0, 0.74, 0, this.mats.bronze);
    parent.add(b);
  }

  private buildLandscapingAndSiteFurniture(): void {
    const site = new THREE.Group();
    site.name = 'CourtyardLandscaping';

    this.addPlanterBed(site, -8.4, 0.02, 16.0, 8.8, 0.58, 2.2, 14);
    this.addPlanterBed(site, 19.2, 0.02, 11.4, 2.4, 0.58, 7.6, 12);
    this.addPlanterBed(site, -16.8, 0.02, 2.5, 2.4, 0.58, 10.5, 16);
    this.addPlanterBed(site, 4.5, 0.02, -14.2, 11.2, 0.58, 2.2, 16);

    this.addCourtyardTree(site, -11.6, 0.55, 16.0, 1.05, 101);
    this.addCourtyardTree(site, 19.2, 0.55, 14.4, 1.08, 202);
    this.addCourtyardTree(site, 19.4, 0.55, 8.2, 0.94, 303);
    this.addCourtyardTree(site, -16.8, 0.55, 6.2, 1.05, 404);
    this.addCourtyardTree(site, -16.6, 0.55, -2.5, 0.94, 505);
    this.addCourtyardTree(site, 9.2, 0.55, -14.2, 1.02, 606);

    this.addBench(site, -4.4, 0.02, 17.8, 0);
    this.addBench(site, 17.4, 0.02, 12.6, -Math.PI / 2);

    const bollardCoords: Array<[number, number]> = [
      [-1.4, 15.8],
      [1.2, 15.8],
      [11.4, 15.8],
      [14.2, 15.8],
      [15.6, 9.2],
      [15.6, 3.2],
      [-14.6, 9.6],
      [-14.6, -4.2],
    ];
    for (const [bx, bz] of bollardCoords) {
      this.addBollard(site, bx, 0.02, bz);
    }

    this.root.add(site);
  }

  private buildDistantSkyline(): void {
    const count = 56;
    const towerGeo = this.trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const inst = new THREE.InstancedMesh(towerGeo, this.mats.skylineTower, count);
    inst.receiveShadow = false;
    inst.castShadow = false;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.03;
      const dist = 90 + (i % 6) * 12;
      const w = 7 + ((i * 7) % 10);
      const d = 7 + ((i * 11) % 9);
      const h = 14 + ((i * 19) % 38);

      dummy.position.set(Math.cos(angle) * dist, h / 2 - 0.1, Math.sin(angle) * dist);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(0, (i % 5) * 0.18, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.root.add(inst);
  }

  public dispose(): void {
    for (const g of this.geometries) {
      g.dispose();
    }
    for (const m of this.extraMaterials) {
      m.dispose();
    }
    this.geometries.length = 0;
    this.extraMaterials.length = 0;
    this.interactables.length = 0;
    this.suiteAnchors.clear();
  }
}
