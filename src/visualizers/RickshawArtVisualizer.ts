import type { VisualizerContext, VisualizerRenderer } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';
import { clamp } from '../utils/smoothing';

const RICKSHAW_COLORS = {
  green: '#10b981',
  red: '#ef4444',
  blue: '#2563eb',
  yellow: '#facc15',
  pink: '#ec4899',
  cyan: '#06b6d4',
  orange: '#f97316',
  white: '#fffbeb',
};

/**
 * Bangladeshi Rickshaw Art Visualizer.
 * Progressively hand-draws intricate folk-art illusions (Shapla Lotus,
 * Folk Peacock, Geometric Rosette, Pal-Tola Riverboat) synced to each
 * instrument and cross-fades smoothly without abrupt pops.
 */
export class RickshawArtVisualizer implements VisualizerRenderer {
  public readonly id = 'rickshaw-art' as const;
  public readonly name = 'Rickshaw Art';

  private currentScene = 0;
  private prevScene = 0;
  private drawProgress = 0.25;
  private crossFade = 1; // 1 = prev scene faded out

  public render(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const inst = audio.instruments;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const minDim = Math.min(width, height);

    // Advance progressive drawing smoothly with music
    if (deltaTime > 0) {
      const drawSpeed = (0.075 + audio.intensity * 0.14 + inst.beatPulse * 0.08) * settings.animationSpeed;
      this.drawProgress += drawSpeed * deltaTime;
      if (this.crossFade < 1) {
        this.crossFade = Math.min(1, this.crossFade + deltaTime * 0.42);
      }
      if (this.drawProgress >= 1.18) {
        this.prevScene = this.currentScene;
        this.currentScene = (this.currentScene + 1) % 4;
        this.drawProgress = 0;
        this.crossFade = 0;
      }
    }

    ctx.save();
    ctx.globalAlpha = opacity;

    // Deep jewel-toned folk canvas backdrop synced to bass & kick
    const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, minDim * 0.85);
    bgGrad.addColorStop(0, hsla(palette.kickColor, 0.35 + inst.kick * 0.25 * vi, -12));
    bgGrad.addColorStop(0.55, '#071c18');
    bgGrad.addColorStop(1, '#040914');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Outgoing scene gently fades out (never pops)
    if (this.crossFade < 1) {
      this.renderScene(
        ctx,
        this.prevScene,
        1.0,
        1 - this.crossFade,
        cx,
        cy,
        minDim,
        time,
        context
      );
    }

    // Incoming scene progressively draws stroke-by-stroke
    const inAlpha = this.crossFade < 1 ? Math.min(1, this.crossFade * 1.35) : 1;
    this.renderScene(
      ctx,
      this.currentScene,
      clamp(this.drawProgress, 0, 1),
      inAlpha,
      cx,
      cy,
      minDim,
      time,
      context
    );

    ctx.restore();
  }

  private renderScene(
    ctx: CanvasRenderingContext2D,
    scene: number,
    progress: number,
    alpha: number,
    cx: number,
    cy: number,
    minDim: number,
    time: number,
    context: VisualizerContext
  ): void {
    const { audio, palette, settings } = context;
    const inst = audio.instruments;
    const vi = settings.visualIntensity;

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(cx, cy);

    // Layer 1: Outer Scalloped Rickshaw Border (driven by Kick & Drum)
    const borderProgress = clamp(progress * 2.2, 0, 1);
    const outerR = minDim * (0.42 + inst.kick * 0.03 * vi + inst.beatPulse * 0.018 * vi);
    const scallops = 24;
    const visibleScallops = Math.floor(scallops * borderProgress);

    for (let i = 0; i < visibleScallops; i++) {
      const a = (i / scallops) * Math.PI * 2 + time * 0.08 * settings.animationSpeed;
      const sx = Math.cos(a) * outerR;
      const sy = Math.sin(a) * outerR;
      const dotR = minDim * 0.032 * (1 + inst.hihat * 0.35 * vi);

      ctx.fillStyle =
        i % 4 === 0
          ? RICKSHAW_COLORS.red
          : i % 4 === 1
          ? RICKSHAW_COLORS.yellow
          : i % 4 === 2
          ? RICKSHAW_COLORS.green
          : RICKSHAW_COLORS.blue;
      ctx.beginPath();
      ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = RICKSHAW_COLORS.white;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Layer 2: Rotating Folk Rosette / Geometric Illusion (driven by Guitar & Mid)
    const rosetteProgress = clamp((progress - 0.15) * 1.8, 0, 1);
    if (rosetteProgress > 0) {
      const petals = 12;
      const petalR = minDim * (0.31 + inst.guitar * 0.04 * vi);
      ctx.save();
      ctx.rotate(time * (0.12 + inst.guitar * 0.15) * settings.animationSpeed);
      const count = Math.ceil(petals * rosetteProgress);

      for (let i = 0; i < count; i++) {
        const a = (i / petals) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle =
          i % 3 === 0
            ? rgba(palette.guitarColor, 0.72)
            : i % 3 === 1
            ? RICKSHAW_COLORS.pink
            : RICKSHAW_COLORS.cyan;
        ctx.strokeStyle = RICKSHAW_COLORS.yellow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(petalR * 0.45, -petalR * 0.22, petalR, 0);
        ctx.quadraticCurveTo(petalR * 0.45, petalR * 0.22, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // Layer 3: Scene-Specific Central Folk Motif (driven by Vocals & Snare)
    const motifProgress = clamp((progress - 0.35) * 1.6, 0, 1);
    if (motifProgress > 0) {
      ctx.save();
      const scale = 1 + inst.vocals * 0.12 * vi + inst.beatPulse * 0.06 * vi;
      ctx.scale(scale, scale);

      if (scene === 0) {
        // Shapla (National Water Lily) Mandala
        this.drawShaplaMotif(ctx, minDim * 0.22, motifProgress);
      } else if (scene === 1) {
        // Stylized Rickshaw Peacock / Radiating Fan
        this.drawPeacockMotif(ctx, minDim * 0.24, motifProgress, time);
      } else if (scene === 2) {
        // Hypnotic Optical Diamond & Marigold Mandala
        this.drawOpticalMandala(ctx, minDim * 0.23, motifProgress, time);
      } else {
        // Pal-Tola Nouka (Sailboat) & Radiant Folk Sun
        this.drawRiverboatMotif(ctx, minDim * 0.23, motifProgress, time);
      }
      ctx.restore();
    }

    // Layer 4: Hi-Hat Mirror-Work Sparkles
    if (progress > 0.5) {
      const sparkR = minDim * 0.36;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 - time * 0.15;
        const sr = (2 + inst.hihat * 6 * vi) * (i % 2 === 0 ? 1 : 0.65);
        ctx.fillStyle = rgba(palette.hihatColor, 0.55 + inst.hihat * 0.45);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * sparkR, Math.sin(a) * sparkR, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawShaplaMotif(ctx: CanvasRenderingContext2D, r: number, p: number): void {
    const layers = 8;
    const count = Math.ceil(layers * p);
    for (let i = 0; i < count; i++) {
      const a = (i / layers) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? RICKSHAW_COLORS.pink : RICKSHAW_COLORS.white;
      ctx.strokeStyle = RICKSHAW_COLORS.red;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.5, -r * 0.35, r, 0);
      ctx.quadraticCurveTo(r * 0.5, r * 0.35, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = RICKSHAW_COLORS.yellow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22 * p, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPeacockMotif(ctx: CanvasRenderingContext2D, r: number, p: number, time: number): void {
    const feathers = 9;
    const count = Math.ceil(feathers * p);
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.85 + (i / (feathers - 1)) * Math.PI * 0.7;
      const fx = Math.cos(a) * r;
      const fy = Math.sin(a) * r;
      ctx.strokeStyle = RICKSHAW_COLORS.green;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.2);
      ctx.lineTo(fx, fy);
      ctx.stroke();

      ctx.fillStyle = RICKSHAW_COLORS.blue;
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = RICKSHAW_COLORS.yellow;
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.07 * (0.85 + 0.15 * Math.sin(time * 3 + i)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = RICKSHAW_COLORS.cyan;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.18, r * 0.18, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawOpticalMandala(ctx: CanvasRenderingContext2D, r: number, p: number, time: number): void {
    const rings = 4;
    for (let k = 0; k < rings; k++) {
      const rp = clamp(p * rings - k, 0, 1);
      if (rp <= 0) continue;
      const rad = r * (0.3 + k * 0.24) * rp;
      ctx.save();
      ctx.rotate(time * (k % 2 === 0 ? 0.35 : -0.35));
      ctx.strokeStyle =
        k === 0
          ? RICKSHAW_COLORS.yellow
          : k === 1
          ? RICKSHAW_COLORS.red
          : k === 2
          ? RICKSHAW_COLORS.green
          : RICKSHAW_COLORS.blue;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let s = 0; s <= 6; s++) {
        const a = (s / 6) * Math.PI * 2;
        const x = Math.cos(a) * rad;
        const y = Math.sin(a) * rad;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawRiverboatMotif(ctx: CanvasRenderingContext2D, r: number, p: number, time: number): void {
    // Rising folk sun
    ctx.fillStyle = RICKSHAW_COLORS.orange;
    ctx.beginPath();
    ctx.arc(0, -r * 0.15, r * 0.42 * p, Math.PI, 0);
    ctx.fill();

    // River waves
    ctx.strokeStyle = RICKSHAW_COLORS.cyan;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let x = -r; x <= r; x += 12) {
      const y = r * 0.35 + Math.sin(x * 0.05 + time * 2.5) * 6;
      if (x === -r) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Stylized Nouka & colorful Pal (sail)
    if (p > 0.35) {
      ctx.fillStyle = RICKSHAW_COLORS.red;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, r * 0.28);
      ctx.quadraticCurveTo(0, r * 0.52, r * 0.65, r * 0.28);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = RICKSHAW_COLORS.yellow;
      ctx.strokeStyle = RICKSHAW_COLORS.white;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, r * 0.25);
      ctx.lineTo(-r * 0.1, -r * 0.45);
      ctx.quadraticCurveTo(r * 0.45, -r * 0.1, -r * 0.1, r * 0.25);
      ctx.fill();
      ctx.stroke();
    }
  }
}
