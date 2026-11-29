import type { VisualizerContext, VisualizerRenderer } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';
import { drawAmbientOrbs, drawDynamicBackground } from './baseLayers';

interface FluidDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hueShift: number;
}

export class FluidVisualizer implements VisualizerRenderer {
  public readonly id = 'fluid' as const;
  public readonly name = 'Fluid';

  private drops: FluidDrop[] = [];

  public init(width: number, height: number, qualityScale: number): void {
    const count = Math.round(45 * qualityScale);
    this.drops = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 24,
      vy: (Math.random() - 0.5) * 24,
      radius: 2 + Math.random() * 5,
      hueShift: Math.random() * 60 - 30,
    }));
  }

  public resize(width: number, height: number, qualityScale: number): void {
    if (this.drops.length === 0) this.init(width, height, qualityScale);
  }

  public render(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const speed = settings.animationSpeed;

    drawDynamicBackground(context, opacity);
    drawAmbientOrbs(context, palette, opacity, 3, 1.0);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    // Layered organic liquid waves
    const waveCount = 5;
    const stepX = Math.max(10, Math.floor(width / 72));

    for (let w = 0; w < waveCount; w++) {
      const ratio = w / (waveCount - 1);
      const centerY = height * (0.34 + ratio * 0.36);
      const t = time * (0.7 + w * 0.18) * speed;
      const amp = (height * 0.045 + bass * height * 0.14 * vi) * (1 - ratio * 0.2);
      const complexity = 1 + mid * 2.2 * vi;

      const color =
        w % 3 === 0 ? palette.primary : w % 3 === 1 ? palette.secondary : palette.accent;

      ctx.beginPath();
      for (let x = 0; x <= width + stepX; x += stepX) {
        const nx = x / width;
        const specIdx = Math.min(
          audio.smoothedSpectrum.length - 1,
          Math.floor(nx * audio.smoothedSpectrum.length * 0.5)
        );
        const spec = audio.smoothedSpectrum[specIdx] ?? 0;

        const y =
          centerY +
          Math.sin(nx * Math.PI * 2.5 * complexity + t + w) * amp +
          Math.cos(nx * Math.PI * 5.2 - t * 1.3 + w * 0.8) * amp * 0.45 +
          Math.sin(nx * Math.PI * 12 + t * 2.2) * (treble * 18 * vi) +
          (spec - 0.2) * height * 0.08 * vi;

        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.lineTo(width + stepX, height);
      ctx.lineTo(0, height);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, centerY - amp * 1.4, 0, height);
      grad.addColorStop(0, hsla(color, 0.28 + mid * 0.24 * vi, 8));
      grad.addColorStop(0.35, hsla(color, 0.14 + bass * 0.14 * vi, 0));
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = grad;
      ctx.fill();

      // Luminous crest line
      ctx.strokeStyle = hsla(palette.highlight, 0.24 + treble * 0.45 * vi, 12);
      ctx.lineWidth = 1.5 + bass * 2.5 * vi;
      ctx.stroke();
    }

    // Floating liquid droplets
    const dropCount = Math.floor(this.drops.length * Math.min(1, settings.particleDensity));
    for (let i = 0; i < dropCount; i++) {
      const d = this.drops[i];
      const accel = 1 + treble * 3.5 * vi;
      d.x += d.vx * accel * speed * deltaTime;
      d.y += (d.vy * accel - bass * 20 * vi) * speed * deltaTime;

      if (d.x < -20) d.x = width + 20;
      if (d.x > width + 20) d.x = -20;
      if (d.y < -20) d.y = height + 20;
      if (d.y > height + 20) d.y = -20;

      const r = d.radius * (1 + bass * 1.4 * vi);
      const grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, r * 2.4);
      grad.addColorStop(0, rgba(palette.highlight, 0.55 + audio.intensity * 0.35));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(d.x, d.y, r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
