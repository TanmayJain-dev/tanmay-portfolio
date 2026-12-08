import * as THREE from 'three';

const GLYPHS = ['.', ':', '/', '#', '<', '>', '{', '}'];
const GRID_SIZE = 44;
const CANVAS_SIZE = 512;

interface RevealTrailPoint {
  x: number;
  y: number;
  life: number;
}

/**
 * Interactive ASCII-glyph-to-portrait monolith texture (Origin Hub ONLY).
 * Samples portrait_cutout.png at 10fps into { } < > / # : . glyphs in #EDEAE4 & #FF4D00.
 * Sweeping the pointer across the panel dissolves the glyph matrix into portrait_studio.png.
 */
export class GlyphPortraitController {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly revealCanvas: HTMLCanvasElement;
  private readonly revealCtx: CanvasRenderingContext2D;
  private readonly sampleCanvas: HTMLCanvasElement;
  private readonly sampleCtx: CanvasRenderingContext2D;

  private cutoutImg: HTMLImageElement | null = null;
  private studioImg: HTMLImageElement | null = null;
  private brightnessGrid: Float32Array | null = null;
  private alphaGrid: Float32Array | null = null;

  private trail: RevealTrailPoint[] = [];
  private tickAccumulator = 0;
  private frameIndex = 0;
  private disposed = false;

  constructor(cutoutSrc: string, studioSrc: string) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = CANVAS_SIZE;
    this.canvas.height = CANVAS_SIZE;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to initialize 2D context for GlyphPortraitController');
    }
    this.ctx = ctx;

    this.revealCanvas = document.createElement('canvas');
    this.revealCanvas.width = CANVAS_SIZE;
    this.revealCanvas.height = CANVAS_SIZE;
    const rCtx = this.revealCanvas.getContext('2d');
    if (!rCtx) {
      throw new Error('Failed to initialize reveal canvas context');
    }
    this.revealCtx = rCtx;

    this.sampleCanvas = document.createElement('canvas');
    this.sampleCanvas.width = GRID_SIZE;
    this.sampleCanvas.height = GRID_SIZE;
    const sCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (!sCtx) {
      throw new Error('Failed to initialize sample canvas context');
    }
    this.sampleCtx = sCtx;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    this.drawInitialFrame();
    this.loadImages(cutoutSrc, studioSrc);
  }

  private drawInitialFrame(): void {
    this.ctx.fillStyle = '#0D0F14';
    this.ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    this.ctx.fillStyle = 'rgba(237, 234, 228, 0.25)';
    this.ctx.font = '12px "JetBrains Mono", monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('CALIBRATING MONOLITH...', CANVAS_SIZE / 2, CANVAS_SIZE / 2);
    this.texture.needsUpdate = true;
  }

  private loadImages(cutoutSrc: string, studioSrc: string): void {
    const cutout = new Image();
    cutout.crossOrigin = 'anonymous';
    cutout.onload = () => {
      if (this.disposed) return;
      this.cutoutImg = cutout;
      this.sampleCutout();
      this.renderFrame(false);
    };
    cutout.src = cutoutSrc;

    const studio = new Image();
    studio.crossOrigin = 'anonymous';
    studio.onload = () => {
      if (this.disposed) return;
      this.studioImg = studio;
      this.renderFrame(false);
    };
    studio.src = studioSrc;
  }

  private sampleCutout(): void {
    if (!this.cutoutImg) return;
    this.sampleCtx.clearRect(0, 0, GRID_SIZE, GRID_SIZE);
    this.sampleCtx.drawImage(this.cutoutImg, 0, 0, GRID_SIZE, GRID_SIZE);
    const { data } = this.sampleCtx.getImageData(0, 0, GRID_SIZE, GRID_SIZE);

    const total = GRID_SIZE * GRID_SIZE;
    const brightness = new Float32Array(total);
    const alpha = new Float32Array(total);

    for (let i = 0; i < total; i++) {
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      const a = data[i * 4 + 3] / 255;
      brightness[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      alpha[i] = a;
    }

    this.brightnessGrid = brightness;
    this.alphaGrid = alpha;
  }

  public update(
    dt: number,
    pointerUV: THREE.Vector2 | null,
    reducedMotion: boolean
  ): void {
    if (this.disposed) return;

    this.tickAccumulator += dt;

    if (pointerUV) {
      const px = pointerUV.x * CANVAS_SIZE;
      const py = (1 - pointerUV.y) * CANVAS_SIZE;
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(last.x - px, last.y - py) > 10) {
        this.trail.push({ x: px, y: py, life: 1.0 });
        if (this.trail.length > 26) {
          this.trail.shift();
        }
      } else {
        last.life = 1.0;
      }
    }

    // Decay trail smoothly
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt * 0.58;
      if (this.trail[i].life <= 0) {
        this.trail.splice(i, 1);
      }
    }

    // 10fps cadence for ASCII glyph matrix, or faster when actively sweeping cursor
    const interval = this.trail.length > 0 ? 1 / 30 : 0.1;
    if (this.tickAccumulator >= interval) {
      this.tickAccumulator = 0;
      if (!reducedMotion) {
        this.frameIndex += 1;
      }
      this.renderFrame(reducedMotion);
    }
  }

  private renderFrame(reducedMotion: boolean): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#090B0F';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Subtle structural grid lines in background
    ctx.strokeStyle = 'rgba(237, 234, 228, 0.04)';
    ctx.lineWidth = 1;
    for (let p = 64; p < CANVAS_SIZE; p += 64) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(CANVAS_SIZE, p);
      ctx.stroke();
    }

    // Draw 10fps ASCII glyph matrix sampled from portrait_cutout.png
    if (this.brightnessGrid && this.alphaGrid) {
      const cell = CANVAS_SIZE / GRID_SIZE;
      ctx.font = `500 ${Math.floor(cell * 0.96)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
          const idx = row * GRID_SIZE + col;
          const a = this.alphaGrid[idx];
          const lum = this.brightnessGrid[idx];
          if (a < 0.15 || lum > 0.91) continue;
          const wave = reducedMotion
            ? 0
            : Math.sin(row * 0.35 + col * 0.22 + this.frameIndex * 0.45) * 0.08;
          // Invert dark blazer/hair density slightly so silhouette reads crisply against #090B0F
          const tone = Math.min(0.99, Math.max(0.08, (1 - lum) * 0.65 + lum * 0.35 + wave));
          const glyphIdx = Math.floor(tone * GLYPHS.length);
          const glyph = GLYPHS[glyphIdx];

          // Safety orange contour accents on expressive silhouette regions
          const isAccent = lum < 0.24 || ((row + col + this.frameIndex) % 29 === 0 && lum < 0.7);
          if (isAccent) {
            ctx.fillStyle = `rgba(255, 77, 0, ${(0.55 + tone * 0.45) * a})`;
          } else {
            ctx.fillStyle = `rgba(237, 234, 228, ${(0.28 + tone * 0.7) * a})`;
          }

          ctx.fillText(glyph, col * cell + cell * 0.5, row * cell + cell * 0.52);
        }
      }
    }

    // Cursor-sweep reveal of portrait_studio.png underneath
    if (this.studioImg && this.trail.length > 0) {
      const rCtx = this.revealCtx;
      rCtx.globalCompositeOperation = 'source-over';
      rCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      rCtx.drawImage(this.studioImg, 0, 0, CANVAS_SIZE, CANVAS_SIZE);

      rCtx.globalCompositeOperation = 'destination-in';
      rCtx.fillStyle = 'rgba(0, 0, 0, 0)';
      rCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      for (const pt of this.trail) {
        const radius = 115 * (0.45 + 0.55 * pt.life);
        const grad = rCtx.createRadialGradient(pt.x, pt.y, radius * 0.15, pt.x, pt.y, radius);
        grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, pt.life * 1.15)})`);
        grad.addColorStop(0.65, `rgba(255, 255, 255, ${pt.life * 0.7})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        rCtx.fillStyle = grad;
        rCtx.beginPath();
        rCtx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        rCtx.fill();
      }

      ctx.drawImage(this.revealCanvas, 0, 0);

      // Subtle orange reticle ring at latest cursor point
      const head = this.trail[this.trail.length - 1];
      if (head && head.life > 0.25) {
        ctx.strokeStyle = `rgba(255, 77, 0, ${head.life * 0.55})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 44, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Minimal telemetry corner stamp inside monolith
    ctx.fillStyle = 'rgba(237, 234, 228, 0.55)';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SWEEP CURSOR // REVEAL', 18, CANVAS_SIZE - 18);

    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.disposed = true;
    this.texture.dispose();
  }
}
