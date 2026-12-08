import * as THREE from 'three';
import { type ThemeMode } from '../data/portfolioData';

const GLYPHS = ['.', ':', '/', '#', '<', '>', '{', '}'];
const GRID_SIZE = 44;
const CANVAS_SIZE = 512;

interface RevealTrailPoint {
  x: number;
  y: number;
  life: number;
}

/**
 * Code-to-Portrait Monolith texture for the Arrival Plaza.
 * Samples /assets/photos/portrait_studio.webp cleanly on a theme-synced dark/light canvas
 * (never a white cutout rectangle) and reveals the studio photograph on cursor sweep.
 */
export class GlyphPortraitController {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly revealCanvas: HTMLCanvasElement;
  private readonly revealCtx: CanvasRenderingContext2D;
  private readonly sampleCanvas: HTMLCanvasElement;
  private readonly sampleCtx: CanvasRenderingContext2D;

  private studioImg: HTMLImageElement | null = null;
  private brightnessGrid: Float32Array | null = null;
  private theme: ThemeMode;

  private trail: RevealTrailPoint[] = [];
  private tickAccumulator = 0;
  private frameIndex = 0;
  private disposed = false;

  constructor(studioSrc: string, initialTheme: ThemeMode) {
    this.theme = initialTheme;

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

    this.renderFrame(false);
    this.loadImage(studioSrc);
  }

  public setTheme(theme: ThemeMode): void {
    if (this.theme === theme) return;
    this.theme = theme;
    this.renderFrame(false);
  }

  private loadImage(studioSrc: string): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.disposed) return;
      this.studioImg = img;
      this.samplePortrait();
      this.renderFrame(false);
    };
    img.src = studioSrc;
  }

  private samplePortrait(): void {
    if (!this.studioImg) return;
    this.sampleCtx.clearRect(0, 0, GRID_SIZE, GRID_SIZE);
    this.sampleCtx.drawImage(this.studioImg, 0, 0, GRID_SIZE, GRID_SIZE);
    const { data } = this.sampleCtx.getImageData(0, 0, GRID_SIZE, GRID_SIZE);

    const total = GRID_SIZE * GRID_SIZE;
    const brightness = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      brightness[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    }
    this.brightnessGrid = brightness;
  }

  public update(dt: number, pointerUV: THREE.Vector2 | null, reducedMotion: boolean): void {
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

    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt * 0.55;
      if (this.trail[i].life <= 0) {
        this.trail.splice(i, 1);
      }
    }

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
    const isDark = this.theme === 'dark';

    // Theme-matched architectural surface (never a stark white cutout)
    ctx.fillStyle = isDark ? '#071138' : '#EEF3F8';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Subtle background portrait under-layer for cohesive tonal depth
    if (this.studioImg) {
      ctx.save();
      ctx.globalAlpha = isDark ? 0.22 : 0.18;
      ctx.drawImage(this.studioImg, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
      ctx.restore();
    }

    // Fine structural grid
    ctx.strokeStyle = isDark ? 'rgba(147, 197, 253, 0.08)' : 'rgba(15, 23, 42, 0.06)';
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

    if (this.brightnessGrid) {
      const cell = CANVAS_SIZE / GRID_SIZE;
      ctx.font = `500 ${Math.floor(cell * 0.94)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
          const idx = row * GRID_SIZE + col;
          const lum = this.brightnessGrid[idx];
          const wave = reducedMotion
            ? 0
            : Math.sin(row * 0.34 + col * 0.21 + this.frameIndex * 0.42) * 0.06;
          const tone = Math.min(0.99, Math.max(0.02, lum + wave));
          const glyph = GLYPHS[Math.floor(tone * GLYPHS.length)];

          const isAccent = lum > 0.7 || ((row + col + this.frameIndex) % 31 === 0 && lum > 0.4);
          if (isDark) {
            ctx.fillStyle = isAccent
              ? `rgba(255, 183, 3, ${0.55 + lum * 0.45})`
              : `rgba(203, 213, 225, ${0.22 + lum * 0.72})`;
          } else {
            ctx.fillStyle = isAccent
              ? `rgba(225, 29, 72, ${0.55 + (1 - lum) * 0.4})`
              : `rgba(15, 23, 42, ${0.24 + (1 - lum) * 0.65})`;
          }

          ctx.fillText(glyph, col * cell + cell * 0.5, row * cell + cell * 0.52);
        }
      }
    }

    // Cursor-sweep reveal of full-fidelity portrait_studio.webp
    if (this.studioImg && this.trail.length > 0) {
      const rCtx = this.revealCtx;
      rCtx.globalCompositeOperation = 'source-over';
      rCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      rCtx.drawImage(this.studioImg, 0, 0, CANVAS_SIZE, CANVAS_SIZE);

      rCtx.globalCompositeOperation = 'destination-in';
      rCtx.fillStyle = 'rgba(0, 0, 0, 0)';
      rCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      for (const pt of this.trail) {
        const radius = 120 * (0.45 + 0.55 * pt.life);
        const grad = rCtx.createRadialGradient(pt.x, pt.y, radius * 0.16, pt.x, pt.y, radius);
        grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, pt.life * 1.15)})`);
        grad.addColorStop(0.68, `rgba(255, 255, 255, ${pt.life * 0.72})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        rCtx.fillStyle = grad;
        rCtx.beginPath();
        rCtx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        rCtx.fill();
      }

      ctx.drawImage(this.revealCanvas, 0, 0);

      const head = this.trail[this.trail.length - 1];
      if (head && head.life > 0.25) {
        ctx.strokeStyle = isDark
          ? `rgba(255, 183, 3, ${head.life * 0.6})`
          : `rgba(225, 29, 72, ${head.life * 0.6})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 44, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Subtle footer caption inside frame
    ctx.fillStyle = isDark ? 'rgba(147, 197, 253, 0.7)' : 'rgba(15, 23, 42, 0.65)';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('HOVER TO REVEAL PORTRAIT', 18, CANVAS_SIZE - 18);

    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.disposed = true;
    this.texture.dispose();
  }
}
