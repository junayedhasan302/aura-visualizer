import type { VisualizerContext, VisualizerMode, VisualizerRenderer } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';
import { clamp } from '../utils/smoothing';
import { drawAmbientOrbs, drawDynamicBackground } from './baseLayers';

type ExtendedMode = Exclude<
  VisualizerMode,
  'solid' | 'solid-vocal' | 'aurora' | 'fluid' | 'neon' | 'particle' | 'spectrum' | 'dream'
>;

interface Star3D {
  x: number;
  y: number;
  z: number;
}

interface DropRipple {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

/**
 * Modular suite of 16 additional audio-reactive visualizers
 * sharing zero-allocation rendering patterns.
 */
export class ExtendedVisualizer implements VisualizerRenderer {
  public readonly id: ExtendedMode;
  public readonly name: string;

  private stars: Star3D[] = [];
  private rainDrops: number[] = [];
  private ripples: DropRipple[] = [];
  private emberSeeds: Array<{ x: number; y: number; s: number; p: number }> = [];
  private lastBeatTime = 0;

  constructor(id: ExtendedMode, name: string) {
    this.id = id;
    this.name = name;
  }

  public init(width: number, height: number, qualityScale: number): void {
    const starCount = Math.round(180 * qualityScale);
    this.stars = Array.from({ length: starCount }, () => ({
      x: (Math.random() - 0.5) * width * 2,
      y: (Math.random() - 0.5) * height * 2,
      z: Math.random() * width + 1,
    }));

    const cols = Math.max(24, Math.round(56 * qualityScale));
    this.rainDrops = Array.from({ length: cols }, () => Math.random() * height);

    this.emberSeeds = Array.from({ length: Math.round(90 * qualityScale) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      s: 1 + Math.random() * 3.5,
      p: Math.random() * Math.PI * 2,
    }));
  }

  public resize(width: number, height: number, qualityScale: number): void {
    if (this.stars.length === 0) this.init(width, height, qualityScale);
  }

  public render(context: VisualizerContext, opacity: number): void {
    switch (this.id) {
      case 'prism':
        this.renderPrism(context, opacity);
        break;
      case 'pulse':
        this.renderPulse(context, opacity);
        break;
      case 'cyber-grid':
        this.renderCyberGrid(context, opacity);
        break;
      case 'starfield':
        this.renderStarfield(context, opacity);
        break;
      case 'kaleidoscope':
        this.renderKaleidoscope(context, opacity);
        break;
      case 'ribbon':
        this.renderRibbon(context, opacity);
        break;
      case 'orb':
        this.renderOrb(context, opacity);
        break;
      case 'equalizer':
        this.renderEqualizer(context, opacity);
        break;
      case 'eclipse':
        this.renderEclipse(context, opacity);
        break;
      case 'matrix-rain':
        this.renderMatrixRain(context, opacity);
        break;
      case 'spiral':
        this.renderSpiral(context, opacity);
        break;
      case 'ripple':
        this.renderRipple(context, opacity);
        break;
      case 'laser':
        this.renderLaser(context, opacity);
        break;
      case 'helix':
        this.renderHelix(context, opacity);
        break;
      case 'ember':
        this.renderEmber(context, opacity);
        break;
      case 'minimal-wave':
        this.renderMinimalWave(context, opacity);
        break;
    }
  }

  private renderPrism(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const minDim = Math.min(width, height);

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < 7; i++) {
      const r = minDim * (0.1 + i * 0.055) * (1 + bass * 0.35 * vi);
      const rot = time * (0.35 + i * 0.12) * settings.animationSpeed * (i % 2 === 0 ? 1 : -1);
      const color = i % 3 === 0 ? palette.primary : i % 3 === 1 ? palette.secondary : palette.accent;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let v = 0; v < 3; v++) {
        const a = (v / 3) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (v === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = hsla(color, 0.45 + (mid + treble) * 0.35 * vi, 10);
      ctx.lineWidth = 2 + bass * 3 * vi;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private renderPulse(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.hypot(cx, cy);

    drawDynamicBackground(context, opacity, 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < 6; i++) {
      const phase = ((time * 0.45 * settings.animationSpeed + i / 6) % 1);
      const r = phase * maxR;
      const fade = (1 - phase) * (0.25 + bass * 0.65 * vi);
      const grad = ctx.createRadialGradient(cx, cy, Math.max(0, r - 45), cx, cy, r + 15);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, rgba(i % 2 === 0 ? palette.primary : palette.accent, fade));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 15, 0, Math.PI * 2);
      ctx.fill();
    }

    const coreR = Math.min(width, height) * (0.08 + bass * 0.14 * vi);
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 2);
    core.addColorStop(0, rgba(palette.highlight, 0.5 + treble * 0.4 * vi));
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderCyberGrid(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const horizon = height * 0.48;
    const cx = width * 0.5;

    drawDynamicBackground(context, opacity, 3);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    // Retro sun
    const sunR = Math.min(width, height) * (0.14 + bass * 0.05 * vi);
    const sunGrad = ctx.createLinearGradient(0, horizon - sunR * 2, 0, horizon);
    sunGrad.addColorStop(0, rgba(palette.highlight, 0.85));
    sunGrad.addColorStop(1, rgba(palette.primary, 0.35));
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, horizon - sunR * 0.35, sunR, Math.PI, 0);
    ctx.fill();

    // Perspective vertical lines
    ctx.strokeStyle = hsla(palette.secondary, 0.35 + treble * 0.4 * vi, 8);
    ctx.lineWidth = 1.2 + bass * 1.2 * vi;
    const cols = 16;
    for (let i = -cols; i <= cols; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 18, horizon);
      ctx.lineTo(cx + i * (width / 7), height);
      ctx.stroke();
    }

    // Moving horizontal lines
    const scroll = (time * 1.4 * settings.animationSpeed) % 1;
    for (let i = 0; i < 14; i++) {
      const p = (i + scroll) / 14;
      const y = horizon + Math.pow(p, 2.2) * (height - horizon);
      ctx.strokeStyle = hsla(palette.accent, (0.2 + mid * 0.5 * vi) * p, 6);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderStarfield(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, deltaTime, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const speed = (140 + treble * 650 * vi + bass * 380 * vi) * settings.animationSpeed;
    const active = Math.min(this.stars.length, Math.round(this.stars.length * clamp(settings.particleDensity, 0.2, 1)));

    for (let i = 0; i < active; i++) {
      const s = this.stars[i];
      s.z -= speed * deltaTime;
      if (s.z <= 2) {
        s.x = (Math.random() - 0.5) * width * 2;
        s.y = (Math.random() - 0.5) * height * 2;
        s.z = width;
      }

      const sx = cx + (s.x / s.z) * (width * 0.5);
      const sy = cy + (s.y / s.z) * (width * 0.5);
      const r = clamp((1 - s.z / width) * (3.5 + bass * 3 * vi), 0.5, 8);

      ctx.fillStyle = rgba(i % 2 === 0 ? palette.highlight : palette.accent, 0.4 + (1 - s.z / width) * 0.6);
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderKaleidoscope(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const minDim = Math.min(width, height);

    drawDynamicBackground(context, opacity, 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(cx, cy);

    const folds = 8;
    for (let f = 0; f < folds; f++) {
      ctx.save();
      ctx.rotate((f / folds) * Math.PI * 2 + time * 0.22 * settings.animationSpeed);
      for (let k = 0; k < 5; k++) {
        const d = minDim * (0.08 + k * 0.065) * (1 + bass * 0.35 * vi);
        const size = minDim * (0.025 + (audio.smoothedSpectrum[k * 8] ?? 0) * 0.08 * vi);
        const color = k % 2 === 0 ? palette.primary : palette.accent;
        ctx.fillStyle = hsla(color, 0.25 + mid * 0.35 * vi, 8);
        ctx.beginPath();
        ctx.arc(d, Math.sin(time * 1.4 + k) * 18 * treble * vi, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private renderRibbon(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 1);
    drawAmbientOrbs(context, palette, opacity * 0.65, 2, 1.0);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let r = 0; r < 3; r++) {
      const color = r === 0 ? palette.primary : r === 1 ? palette.secondary : palette.accent;
      ctx.beginPath();
      const pts = 90;
      for (let i = 0; i <= pts; i++) {
        const p = (i / pts) * Math.PI * 2;
        const x =
          width * 0.5 +
          Math.sin(p * (2 + r) + time * 0.8 * settings.animationSpeed) * width * (0.28 + bass * 0.14 * vi);
        const y =
          height * 0.5 +
          Math.sin(p * (3 + r) + time * 1.1 * settings.animationSpeed + r) * height * (0.22 + mid * 0.14 * vi);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = hsla(color, 0.35 + treble * 0.4 * vi, 10);
      ctx.lineWidth = 3 + bass * 4 * vi;
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderOrb(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const baseR = Math.min(width, height) * (0.18 + bass * 0.09 * vi);

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    ctx.beginPath();
    const steps = 100;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const spec = audio.smoothedSpectrum[(i * 2) % audio.smoothedSpectrum.length] ?? 0;
      const r =
        baseR +
        Math.sin(a * 5 + time * 2.2 * settings.animationSpeed) * (10 + mid * 30 * vi) +
        spec * 42 * vi;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR * 1.5);
    grad.addColorStop(0, rgba(palette.highlight, 0.85));
    grad.addColorStop(0.55, rgba(palette.primary, 0.55));
    grad.addColorStop(1, rgba(palette.accent, 0.12 + treble * 0.3 * vi));
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  private renderEqualizer(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, audio, palette, settings } = context;
    const vi = settings.visualIntensity;
    const cy = height * 0.5;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const bars = Math.max(32, Math.round(72 * context.qualityScale));
    const barW = width / bars;
    const usable = Math.floor(audio.smoothedSpectrum.length * 0.55);

    for (let i = 0; i < bars; i++) {
      const idx = Math.min(usable - 1, Math.floor((i / bars) * usable));
      const mag = audio.smoothedSpectrum[idx] ?? 0;
      const h = Math.max(4, mag * height * 0.42 * vi);
      const color = i < bars * 0.33 ? palette.primary : i < bars * 0.66 ? palette.secondary : palette.accent;
      ctx.fillStyle = hsla(color, 0.65 + mag * 0.35, 10);
      ctx.fillRect(i * barW + 2, cy - h, Math.max(2, barW - 4), h * 2);
    }
    ctx.restore();
  }

  private renderEclipse(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const r = Math.min(width, height) * (0.17 + bass * 0.05 * vi);

    drawDynamicBackground(context, opacity, 3);
    ctx.save();
    ctx.globalAlpha = opacity;

    // Corona
    const corona = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * (2.2 + treble * 1.1 * vi));
    corona.addColorStop(0, rgba(palette.highlight, 0.9));
    corona.addColorStop(0.35, rgba(palette.accent, 0.45));
    corona.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Solar flares
    ctx.strokeStyle = rgba(palette.secondary, 0.45 + treble * 0.4 * vi);
    ctx.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + time * 0.25 * settings.animationSpeed;
      const mag = audio.smoothedSpectrum[(i * 4) % audio.smoothedSpectrum.length] ?? 0;
      const len = r + 12 + mag * r * 1.2 * vi;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }

    // Dark core
    ctx.fillStyle = '#030306';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderMatrixRain(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, deltaTime, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const cols = this.rainDrops.length;
    const colW = width / cols;
    const speed = (120 + treble * 480 * vi + bass * 220 * vi) * settings.animationSpeed;

    for (let i = 0; i < cols; i++) {
      this.rainDrops[i] += speed * deltaTime * (0.6 + (i % 5) * 0.18);
      if (this.rainDrops[i] > height + 140) {
        this.rainDrops[i] = -Math.random() * 160;
      }
      const x = i * colW + colW * 0.5;
      const y = this.rainDrops[i];
      const len = 60 + (audio.smoothedSpectrum[i * 3] ?? 0) * 160 * vi;

      const grad = ctx.createLinearGradient(x, y - len, x, y);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, rgba(i % 2 === 0 ? palette.accent : palette.highlight, 0.75));
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(2, colW * 0.25);
      ctx.beginPath();
      ctx.moveTo(x, y - len);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderSpiral(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.min(width, height) * 0.46;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const arms = 3;
    const pts = Math.round(90 * context.qualityScale);
    for (let a = 0; a < arms; a++) {
      const armOffset = (a / arms) * Math.PI * 2 + time * 0.5 * settings.animationSpeed;
      for (let i = 0; i < pts; i++) {
        const p = i / pts;
        const angle = p * Math.PI * 5 + armOffset;
        const r = p * maxR * (0.85 + bass * 0.25 * vi);
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        const dotR = 2 + (1 - p) * 4 + (audio.smoothedSpectrum[i] ?? 0) * 8 * vi;
        const color = a === 0 ? palette.primary : a === 1 ? palette.secondary : palette.accent;
        ctx.fillStyle = rgba(color, (0.35 + (mid + treble) * 0.35) * (1 - p * 0.5));
        ctx.beginPath();
        ctx.arc(x, y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private renderRipple(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 1);

    if (deltaTime > 0 && audio.spectralFlux > 0.22 && time - this.lastBeatTime > 0.22) {
      this.lastBeatTime = time;
      this.ripples.push({
        x: width * (0.2 + Math.random() * 0.6),
        y: height * (0.2 + Math.random() * 0.6),
        r: 8,
        alpha: 0.75 + bass * 0.25,
      });
      if (this.ripples.length > 18) this.ripples.shift();
    }

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += (140 + treble * 240 * vi) * deltaTime;
      rp.alpha -= 0.42 * deltaTime;
      if (rp.alpha <= 0.01) {
        this.ripples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = rgba(i % 2 === 0 ? palette.secondary : palette.highlight, rp.alpha);
      ctx.lineWidth = 2 + bass * 3 * vi;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderLaser(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 3);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'lighter';

    const beamCount = 8;
    for (let i = 0; i < beamCount; i++) {
      const originX = width * ((i + 0.5) / beamCount);
      const sweep = Math.sin(time * (0.9 + i * 0.15) * settings.animationSpeed + i) * (0.45 + treble * 0.5 * vi);
      const endX = originX + Math.tan(sweep) * height;
      const color = i % 2 === 0 ? palette.primary : palette.accent;

      ctx.strokeStyle = hsla(color, 0.22 + (bass + treble) * 0.35 * vi, 14);
      ctx.lineWidth = 2 + treble * 5 * vi;
      ctx.beginPath();
      ctx.moveTo(originX, 0);
      ctx.lineTo(endX, height);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderHelix(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cy = height * 0.5;

    drawDynamicBackground(context, opacity, 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const nodes = Math.round(42 * context.qualityScale);
    for (let i = 0; i < nodes; i++) {
      const nx = i / (nodes - 1);
      const x = width * (0.08 + nx * 0.84);
      const phase = nx * Math.PI * 4 + time * 1.8 * settings.animationSpeed;
      const amp = height * (0.14 + bass * 0.16 * vi);
      const y1 = cy + Math.sin(phase) * amp;
      const y2 = cy - Math.sin(phase) * amp;

      ctx.strokeStyle = rgba(palette.secondary, 0.25 + mid * 0.4 * vi);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();

      const r = 4 + (audio.smoothedSpectrum[i * 3] ?? 0) * 10 * vi + treble * 4;
      ctx.fillStyle = rgba(palette.primary, 0.85);
      ctx.beginPath();
      ctx.arc(x, y1, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rgba(palette.accent, 0.85);
      ctx.beginPath();
      ctx.arc(x, y2, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderEmber(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 1);
    drawAmbientOrbs(context, palette, opacity * 0.6, 2, 1.2);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const active = Math.min(this.emberSeeds.length, Math.round(this.emberSeeds.length * clamp(settings.particleDensity, 0.2, 1)));
    for (let i = 0; i < active; i++) {
      const e = this.emberSeeds[i];
      e.y -= (35 + bass * 160 * vi + treble * 90 * vi) * settings.animationSpeed * deltaTime;
      e.x += Math.sin(time * 1.5 + e.p) * 28 * deltaTime;
      if (e.y < -20) {
        e.y = height + 20;
        e.x = Math.random() * width;
      }
      const r = e.s * (1 + bass * 1.2 * vi);
      ctx.fillStyle = rgba(i % 2 === 0 ? palette.highlight : palette.primary, 0.45 + audio.intensity * 0.5);
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderMinimalWave(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cy = height * 0.5;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const wf = audio.waveform;
    const step = Math.max(4, Math.floor(wf.length / 200));
    ctx.beginPath();
    for (let i = 0; i < wf.length; i += step) {
      const x = (i / (wf.length - 1)) * width;
      const y = cy + (wf[i] ?? 0) * height * (0.28 + bass * 0.14 * vi);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = hsla(palette.highlight, 0.8 + treble * 0.2, 12);
    ctx.lineWidth = 2.5 + bass * 2.5 * vi;
    ctx.stroke();
    ctx.restore();
  }
}
