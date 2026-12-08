import * as THREE from 'three';
import gsap from 'gsap';
import {
  CERTIFICATES,
  FLAGSHIP_PROJECTS,
  HUB_IDENTITY,
  STATIONS,
  type FlagshipProject,
} from '../data/portfolioData';
import { GlyphPortraitController } from './glyphPortraitCanvas';

export interface SceneCallbacks {
  onProjectFocalClick: (projectId: string) => void;
  onShatterScreenClick: (projectId: string, screenIndex: number) => void;
  onCertificateClick: (certId: string) => void;
  onStagePhotoClick: (photoSrc: string, title: string, caption: string) => void;
  onCameraTelemetry?: (pos: [number, number, number]) => void;
}

interface FlagshipMonumentRig {
  project: FlagshipProject;
  group: THREE.Group;
  focalGroup: THREE.Group;
  focalMesh: THREE.Mesh;
  focalShader: THREE.ShaderMaterial;
  focalFrameMat: THREE.LineBasicMaterial;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  plates: Array<{
    mesh: THREE.Mesh;
    frameMat: THREE.LineBasicMaterial;
    screenIndex: number;
  }>;
  textures: THREE.Texture[];
  reelIndex: number;
  reelTimer: number;
  shatterState: { value: number };
  orbitAngle: number;
}

const CROSSFADE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vFogFactor;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(0.0, -mvPos.z);
    float f = 0.023 * dist;
    vFogFactor = 1.0 - exp(-(f * f));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CROSSFADE_FRAG = /* glsl */ `
  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uMix;
  varying vec2 vUv;
  varying float vFogFactor;
  void main() {
    vec4 a = texture2D(uTexA, vUv);
    vec4 b = texture2D(uTexB, vUv);
    vec4 col = mix(a, b, uMix);
    vec3 fogColor = vec3(0.0235, 0.0275, 0.0353);
    gl_FragColor = vec4(mix(col.rgb, fogColor, clamp(vFogFactor, 0.0, 0.96)), col.a);
  }
`;

export class OrbitalSceneEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textureLoader: THREE.TextureLoader;

  private readonly camCurve: THREE.CatmullRomCurve3;
  private readonly lookCurve: THREE.CatmullRomCurve3;
  private readonly monumentCurve: THREE.CatmullRomCurve3;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2(-99, -99);
  private readonly smoothPointer = new THREE.Vector2(0, 0);

  private readonly interactables: THREE.Object3D[] = [];
  private readonly flagshipRigs = new Map<string, FlagshipMonumentRig>();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private glyphController: GlyphPortraitController | null = null;
  private originMonolithMesh: THREE.Mesh | null = null;
  private starfield: THREE.Points | null = null;

  private progress = 0;
  private shatteredProjectId: string | null = null;
  private reducedMotion = false;
  private rafId = 0;
  private lastTime = 0;
  private telemetryTimer = 0;
  private disposed = false;

  private readonly tmpCamPos = new THREE.Vector3();
  private readonly tmpLookPos = new THREE.Vector3();

  constructor(container: HTMLElement, callbacks: SceneCallbacks, reducedMotion: boolean) {
    this.container = container;
    this.callbacks = callbacks;
    this.reducedMotion = reducedMotion;

    // Strict WebGL2 renderer (NEVER WebGPU) with dpr <= 1.5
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
    this.scene.background = new THREE.Color('#060709');
    this.scene.fog = new THREE.FogExp2('#060709', 0.021);

    this.camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      220
    );

    this.textureLoader = new THREE.TextureLoader();

    // Build 3D XYZ CatmullRomCurve3 splines (uniform t = k / 6 hits every station dead-center)
    this.camCurve = new THREE.CatmullRomCurve3(
      STATIONS.map((s) => new THREE.Vector3(...s.cameraPos)),
      false,
      'centripetal',
      0.5
    );
    this.lookCurve = new THREE.CatmullRomCurve3(
      STATIONS.map((s) => new THREE.Vector3(...s.lookAtPos)),
      false,
      'centripetal',
      0.5
    );
    this.monumentCurve = new THREE.CatmullRomCurve3(
      STATIONS.map((s) => new THREE.Vector3(...s.monumentPos)),
      false,
      'centripetal',
      0.5
    );

    this.buildConstellationRibbonAndStars();
    this.buildOriginHub();
    this.buildFlagshipMonuments();
    this.buildCredentialsRotunda();
    this.updateCameraFromProgress(0);

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('click', this.handleClick);

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private track<T extends { dispose: () => void }>(resource: T): T {
    this.disposables.push(resource);
    return resource;
  }

  private loadTexture(url: string): THREE.Texture {
    const tex = this.textureLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    return this.track(tex);
  }

  private createHairlineFrame(
    w: number,
    h: number,
    color = 0xedeae4,
    opacity = 0.24
  ): { lines: THREE.LineSegments; material: THREE.LineBasicMaterial } {
    const planeGeo = new THREE.PlaneGeometry(w + 0.04, h + 0.04);
    const edgesGeo = this.track(new THREE.EdgesGeometry(planeGeo));
    planeGeo.dispose();
    const material = this.track(
      new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
      })
    );
    const lines = new THREE.LineSegments(edgesGeo, material);
    lines.position.z = 0.015;
    return { lines, material };
  }

  private createCornerReticles(w: number, h: number): THREE.LineSegments {
    const hw = w / 2 + 0.09;
    const hh = h / 2 + 0.09;
    const len = 0.26;
    const verts = new Float32Array([
      // Top-left
      -hw, hh, 0.02, -hw + len, hh, 0.02,
      -hw, hh, 0.02, -hw, hh - len, 0.02,
      // Top-right
      hw, hh, 0.02, hw - len, hh, 0.02,
      hw, hh, 0.02, hw, hh - len, 0.02,
      // Bottom-left
      -hw, -hh, 0.02, -hw + len, -hh, 0.02,
      -hw, -hh, 0.02, -hw, -hh + len, 0.02,
      // Bottom-right
      hw, -hh, 0.02, hw - len, -hh, 0.02,
      hw, -hh, 0.02, hw, -hh + len, 0.02,
    ]);
    const geo = this.track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    const mat = this.track(
      new THREE.LineBasicMaterial({
        color: 0xff4d00,
        transparent: true,
        opacity: 0.72,
      })
    );
    return new THREE.LineSegments(geo, mat);
  }

  private buildConstellationRibbonAndStars(): void {
    // Glowing #FF4D00 orbital spline ribbon (opacity 0.22)
    const tubeGeo = this.track(new THREE.TubeGeometry(this.monumentCurve, 220, 0.024, 6, false));
    const tubeMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xff4d00,
        transparent: true,
        opacity: 0.11,
      })
    );
    const ribbon = new THREE.Mesh(tubeGeo, tubeMat);
    this.scene.add(ribbon);

    // Subtle tungsten orbital node markers at each monument
    const nodeGeo = this.track(new THREE.TorusGeometry(0.18, 0.012, 8, 32));
    const nodeMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xff4d00,
        transparent: true,
        opacity: 0.45,
      })
    );
    STATIONS.forEach((station) => {
      const marker = new THREE.Mesh(nodeGeo, nodeMat);
      marker.position.set(
        station.monumentPos[0],
        station.monumentPos[1] - 2.2,
        station.monumentPos[2]
      );
      marker.rotation.x = Math.PI / 2;
      this.scene.add(marker);
    });

    // 1,000-point drifting starfield dust
    const count = 1000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const bone = new THREE.Color('#EDEAE4');
    const orange = new THREE.Color('#FF4D00');

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 46;
      positions[i * 3 + 2] = 16 - Math.random() * 124;

      const c = i % 19 === 0 ? orange : bone;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const starGeo = this.track(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const starMat = this.track(
      new THREE.PointsMaterial({
        size: 0.11,
        vertexColors: true,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );

    this.starfield = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starfield);
  }

  private buildOriginHub(): void {
    const hubPos = STATIONS[0].monumentPos;
    const group = new THREE.Group();
    group.position.set(...hubPos);

    // Center Interactive ASCII-Glyph-to-Portrait Monolith (1:1 aspect -> 3.1 x 3.1)
    this.glyphController = new GlyphPortraitController(
      HUB_IDENTITY.portraitCutout,
      HUB_IDENTITY.portraitStudio
    );

    const monoGeo = this.track(new THREE.PlaneGeometry(3.1, 3.1));
    const monoMat = this.track(
      new THREE.MeshBasicMaterial({
        map: this.glyphController.texture,
      })
    );
    const monoMesh = new THREE.Mesh(monoGeo, monoMat);
    monoMesh.position.set(0.35, 0, 0);
    monoMesh.userData = { type: 'origin-monolith' };
    this.originMonolithMesh = monoMesh;

    const { lines: monoFrame } = this.createHairlineFrame(3.1, 3.1, 0xedeae4, 0.28);
    monoMesh.add(monoFrame);
    monoMesh.add(this.createCornerReticles(3.1, 3.1));
    group.add(monoMesh);

    // Left angled stage proof plate (maitron_podium.jpg, 0.75 aspect -> 1.75 x 2.33)
    const leftTex = this.loadTexture(HUB_IDENTITY.flankLeft.src);
    const leftGeo = this.track(new THREE.PlaneGeometry(1.75, 2.33));
    const leftMat = this.track(new THREE.MeshBasicMaterial({ map: leftTex }));
    const leftMesh = new THREE.Mesh(leftGeo, leftMat);
    leftMesh.position.set(-2.35, -0.1, 0.55);
    leftMesh.rotation.y = 0.32;
    leftMesh.userData = {
      type: 'stage-photo',
      src: HUB_IDENTITY.flankLeft.src,
      title: HUB_IDENTITY.flankLeft.title,
      caption: HUB_IDENTITY.flankLeft.caption,
    };
    const { lines: leftFrame } = this.createHairlineFrame(1.75, 2.33, 0xedeae4, 0.22);
    leftMesh.add(leftFrame);
    group.add(leftMesh);
    this.interactables.push(leftMesh);

    // Right angled stage proof plate (dev2hack_mic.jpg, 0.80 aspect -> 1.82 x 2.28)
    const rightTex = this.loadTexture(HUB_IDENTITY.flankRight.src);
    const rightGeo = this.track(new THREE.PlaneGeometry(1.82, 2.28));
    const rightMat = this.track(new THREE.MeshBasicMaterial({ map: rightTex }));
    const rightMesh = new THREE.Mesh(rightGeo, rightMat);
    rightMesh.position.set(3.05, -0.1, 0.55);
    rightMesh.rotation.y = -0.32;
    rightMesh.userData = {
      type: 'stage-photo',
      src: HUB_IDENTITY.flankRight.src,
      title: HUB_IDENTITY.flankRight.title,
      caption: HUB_IDENTITY.flankRight.caption,
    };
    const { lines: rightFrame } = this.createHairlineFrame(1.82, 2.28, 0xedeae4, 0.22);
    rightMesh.add(rightFrame);
    group.add(rightMesh);
    this.interactables.push(rightMesh);

    this.scene.add(group);
  }

  private buildFlagshipMonuments(): void {
    const focalGeo = this.track(new THREE.PlaneGeometry(4.8, 2.7));
    const backingGeo = this.track(new THREE.PlaneGeometry(4.98, 2.88));
    const backingMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x0d0f14,
        transparent: true,
        opacity: 0.92,
      })
    );
    const subPlateGeo = this.track(new THREE.PlaneGeometry(2.4, 1.35));
    const ringGeo = this.track(new THREE.TorusGeometry(3.55, 0.016, 10, 96));

    FLAGSHIP_PROJECTS.forEach((project) => {
      const station = STATIONS[project.stationIndex];
      const group = new THREE.Group();
      group.position.set(...station.monumentPos);

      // Load all real multi-state PNG textures for this project
      const textures = project.screens.map((scr) => this.loadTexture(scr.src));

      // Focal Panel Group (cycles smoothly through real screens via crossfade shader)
      const focalGroup = new THREE.Group();
      const backingMesh = new THREE.Mesh(backingGeo, backingMat);
      backingMesh.position.z = -0.04;
      focalGroup.add(backingMesh);

      const focalShader = this.track(
        new THREE.ShaderMaterial({
          uniforms: {
            uTexA: { value: textures[0] },
            uTexB: { value: textures[1] ?? textures[0] },
            uMix: { value: 0 },
          },
          vertexShader: CROSSFADE_VERT,
          fragmentShader: CROSSFADE_FRAG,
        })
      );

      const focalMesh = new THREE.Mesh(focalGeo, focalShader);
      focalMesh.userData = {
        type: 'project-focal',
        projectId: project.id,
      };
      const { lines: focalFrame, material: focalFrameMat } = this.createHairlineFrame(
        4.8,
        2.7,
        0xedeae4,
        0.26
      );
      focalMesh.add(focalFrame);
      focalMesh.add(this.createCornerReticles(4.8, 2.7));
      focalGroup.add(focalMesh);
      group.add(focalGroup);
      this.interactables.push(focalMesh);

      // Subtle #FF4D00 Orbital Ring Guide (visible in Shatter Mode)
      const ringMat = this.track(
        new THREE.MeshBasicMaterial({
          color: 0xff4d00,
          transparent: true,
          opacity: 0,
        })
      );
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.z = -0.15;
      ringMesh.scale.setScalar(0.35);
      group.add(ringMesh);

      // 5 (or 6 for Topos AI) Shatter Ring Sub-Screen Plates
      const plates: FlagshipMonumentRig['plates'] = [];
      project.screens.forEach((_, idx) => {
        const plateMat = this.track(
          new THREE.MeshBasicMaterial({
            map: textures[idx],
            transparent: true,
            opacity: 0,
          })
        );
        const plateMesh = new THREE.Mesh(subPlateGeo, plateMat);
        plateMesh.visible = false;
        plateMesh.scale.setScalar(0.2);
        plateMesh.userData = {
          type: 'shatter-screen',
          projectId: project.id,
          screenIndex: idx,
        };

        const { lines: plateFrame, material: plateFrameMat } = this.createHairlineFrame(
          2.4,
          1.35,
          0xff4d00,
          0.55
        );
        plateMesh.add(plateFrame);
        group.add(plateMesh);
        this.interactables.push(plateMesh);

        plates.push({
          mesh: plateMesh,
          frameMat: plateFrameMat,
          screenIndex: idx,
        });
      });

      this.scene.add(group);
      this.flagshipRigs.set(project.id, {
        project,
        group,
        focalGroup,
        focalMesh,
        focalShader,
        focalFrameMat,
        ringMesh,
        ringMat,
        plates,
        textures,
        reelIndex: 0,
        reelTimer: 0,
        shatterState: { value: 0 },
        orbitAngle: 0,
      });
    });
  }

  private buildCredentialsRotunda(): void {
    const rotundaPos = STATIONS[6].monumentPos;
    const group = new THREE.Group();
    group.position.set(...rotundaPos);

    // Floating 3D semi-circular certificate gallery arc
    const certGeo = this.track(new THREE.PlaneGeometry(2.35, 1.68));
    const count = CERTIFICATES.length;
    const arcRadius = 4.6;

    CERTIFICATES.forEach((cert, idx) => {
      const tex = this.loadTexture(cert.image);
      const mat = this.track(new THREE.MeshBasicMaterial({ map: tex }));
      const mesh = new THREE.Mesh(certGeo, mat);

      const spread = (idx - (count - 1) / 2) * 0.44;
      const x = Math.sin(spread) * arcRadius;
      const z = (Math.cos(spread) - 1) * arcRadius * 0.65;
      const y = idx % 2 === 0 ? 0.32 : -0.32;

      mesh.position.set(x, y, z);
      mesh.rotation.y = -spread * 0.85;
      mesh.userData = {
        type: 'certificate',
        certId: cert.id,
      };

      const { lines } = this.createHairlineFrame(2.35, 1.68, 0xedeae4, 0.28);
      mesh.add(lines);
      mesh.add(this.createCornerReticles(2.35, 1.68));
      group.add(mesh);
      this.interactables.push(mesh);
    });

    // Subtle ground ring under rotunda
    const ringGeo = this.track(new THREE.TorusGeometry(4.8, 0.014, 8, 96));
    const ringMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xff4d00,
        transparent: true,
        opacity: 0.25,
      })
    );
    const rotundaRing = new THREE.Mesh(ringGeo, ringMat);
    rotundaRing.rotation.x = Math.PI / 2;
    rotundaRing.position.y = -1.65;
    group.add(rotundaRing);

    this.scene.add(group);
  }

  public setProgress(p: number): void {
    this.progress = Math.min(1, Math.max(0, p));
  }

  public setShatteredProject(projectId: string | null): void {
    if (this.shatteredProjectId === projectId) return;
    const prevId = this.shatteredProjectId;
    this.shatteredProjectId = projectId;

    if (prevId) {
      const prevRig = this.flagshipRigs.get(prevId);
      if (prevRig) {
        gsap.to(prevRig.shatterState, {
          value: 0,
          duration: this.reducedMotion ? 0.05 : 0.65,
          ease: 'power3.inOut',
        });
      }
    }

    if (projectId) {
      const nextRig = this.flagshipRigs.get(projectId);
      if (nextRig) {
        gsap.to(nextRig.shatterState, {
          value: 1,
          duration: this.reducedMotion ? 0.05 : 0.85,
          ease: 'expo.out',
        });
      }
    }
  }

  private updateCameraFromProgress(dt: number): void {
    this.camCurve.getPoint(this.progress, this.tmpCamPos);
    this.lookCurve.getPoint(this.progress, this.tmpLookPos);

    // Subtle damped mouse parallax (disabled on reduced motion)
    if (!this.reducedMotion) {
      const targetX = this.pointer.x > -2 ? this.pointer.x : 0;
      const targetY = this.pointer.y > -2 ? this.pointer.y : 0;
      this.smoothPointer.x += (targetX - this.smoothPointer.x) * Math.min(1, dt * 4.5);
      this.smoothPointer.y += (targetY - this.smoothPointer.y) * Math.min(1, dt * 4.5);

      this.tmpCamPos.x += this.smoothPointer.x * 0.38;
      this.tmpCamPos.y += this.smoothPointer.y * 0.22;
    }

    // Pull back slightly when a project is shattered so full orbital ring frames cleanly on left
    if (this.shatteredProjectId) {
      this.tmpCamPos.z += 1.65;
      this.tmpCamPos.x += 1.35;
      this.tmpLookPos.x += 1.35;
    }

    this.camera.position.lerp(this.tmpCamPos, dt === 0 ? 1 : Math.min(1, dt * 7.5));
    this.camera.lookAt(this.tmpLookPos);

    this.telemetryTimer += dt;
    if (this.telemetryTimer > 0.12 && this.callbacks.onCameraTelemetry) {
      this.telemetryTimer = 0;
      this.callbacks.onCameraTelemetry([
        this.camera.position.x,
        this.camera.position.y,
        this.camera.position.z,
      ]);
    }
  }

  private updateFlagships(dt: number): void {
    this.flagshipRigs.forEach((rig) => {
      // Smooth multi-texture cycling reel across real screens/*.png
      if (rig.textures.length > 1) {
        rig.reelTimer += dt;
        const holdDuration = 1.9;
        const fadeDuration = 0.45;
        const cycle = holdDuration + fadeDuration;

        if (rig.reelTimer >= cycle) {
          rig.reelTimer -= cycle;
          rig.reelIndex = (rig.reelIndex + 1) % rig.textures.length;
          const nextIdx = (rig.reelIndex + 1) % rig.textures.length;
          rig.focalShader.uniforms.uTexA.value = rig.textures[rig.reelIndex];
          rig.focalShader.uniforms.uTexB.value = rig.textures[nextIdx];
          rig.focalShader.uniforms.uMix.value = 0;
        } else if (rig.reelTimer > holdDuration) {
          const t = (rig.reelTimer - holdDuration) / fadeDuration;
          rig.focalShader.uniforms.uMix.value = t * t * (3 - 2 * t);
        } else {
          rig.focalShader.uniforms.uMix.value = 0;
        }
      }

      // Shatter Orbital Ring animation
      const s = rig.shatterState.value;
      const focalScale = 1 - 0.22 * s; // Scales down to 0.78x when shattered
      rig.focalGroup.scale.setScalar(focalScale);

      rig.ringMat.opacity = s * 0.52;
      rig.ringMesh.scale.setScalar(0.35 + 0.65 * s);
      if (!this.reducedMotion && s > 0.01) {
        rig.orbitAngle += dt * 0.22;
      }

      const count = rig.plates.length;
      const radius = 3.55;

      rig.plates.forEach((plate, idx) => {
        if (s <= 0.015) {
          plate.mesh.visible = false;
          return;
        }
        plate.mesh.visible = true;
        const angle = (idx / count) * Math.PI * 2 + rig.orbitAngle;
        const targetX = Math.cos(angle) * radius * s;
        const targetY = Math.sin(angle) * (radius * 0.72) * s;
        const targetZ = Math.sin(angle * 2) * 0.35 * s + 0.25 * s;

        plate.mesh.position.set(targetX, targetY, targetZ);
        plate.mesh.scale.setScalar(0.2 + 0.8 * s);
        plate.mesh.rotation.y = -targetX * 0.055;
        plate.mesh.rotation.x = targetY * 0.035;

        const mat = plate.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = s;
        plate.frameMat.opacity = s * 0.6;
      });
    });
  }

  private updateOriginGlyph(dt: number): void {
    if (!this.glyphController || !this.originMonolithMesh) return;
    let uv: THREE.Vector2 | null = null;

    if (this.pointer.x > -2 && this.progress < 0.14) {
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

    this.updateCameraFromProgress(dt);
    this.updateOriginGlyph(dt);
    this.updateFlagships(dt);

    if (this.starfield && !this.reducedMotion) {
      this.starfield.rotation.z += dt * 0.008;
    }

    this.renderer.render(this.scene, this.camera);
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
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
    const hitVisible = hits.find((h) => h.object.visible);
    this.renderer.domElement.style.cursor = hitVisible ? 'pointer' : 'default';
  };

  private handlePointerLeave = (): void => {
    this.pointer.set(-99, -99);
    this.renderer.domElement.style.cursor = 'default';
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

    if (!hit) {
      if (this.shatteredProjectId) {
        this.callbacks.onProjectFocalClick('');
      }
      return;
    }

    const data = hit.object.userData as {
      type?: string;
      projectId?: string;
      screenIndex?: number;
      certId?: string;
      src?: string;
      title?: string;
      caption?: string;
    };

    if (data.type === 'shatter-screen' && data.projectId !== undefined && data.screenIndex !== undefined) {
      this.callbacks.onShatterScreenClick(data.projectId, data.screenIndex);
    } else if (data.type === 'project-focal' && data.projectId) {
      this.callbacks.onProjectFocalClick(data.projectId);
    } else if (data.type === 'certificate' && data.certId) {
      this.callbacks.onCertificateClick(data.certId);
    } else if (data.type === 'stage-photo' && data.src && data.title && data.caption) {
      this.callbacks.onStagePhotoClick(data.src, data.title, data.caption);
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
