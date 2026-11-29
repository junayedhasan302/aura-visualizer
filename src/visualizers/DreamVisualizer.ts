import type { VisualizerContext, VisualizerRenderer } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';
import { drawAmbientOrbs, drawDynamicBackground } from './baseLayers';

interface DreamMote {
  x: number;
  y: number;
  r: number;
  speedX: number;
  speedY: number;
  phase: number;
}

export class DreamVisualizer implements VisualizerRenderer {
  public readonly id = 'dream' as const;
  public readonly name = 'Dream';

  private motes: DreamMote[] = [];

  public init(width: number, height: number, qualityScale: number): void {
    const count = Math.round(36 * qualityScale);
    this.motes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 12 + Math.random() * 44,
      speedX: (Math.random() - 0.5) * 14,
      speedY: -4 - Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  public resize(width: number, height: number, qualityScale: number): void {
    if (this.motes.length === 0) this.init(width, height, qualityScale);
  }

  public render(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const speed = settings.animationSpeed * 0.65;

    drawDynamicBackground(context, opacity, 0);
    drawAmbientOrbs(context, palette, opacity * 1.1, 4, 1.35);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    // Gentle pastel silk ribbons
    const stepX = Math.max(14, Math.floor(width / 54));
    for (let layer = 0; layer < 3; layer++) {
      const baseY = height * (0.36 + layer * 0.14);
      const color =
        layer === 0 ? palette.primary : layer === 1 ? palette.secondary : palette.accent;

      ctx.beginPath();
      for (let x = 0; x <= width + stepX; x += stepX) {
        const nx = x / width;
        const y =
          baseY +
          Math.sin(nx * 4.2 + time * 0.55 * speed + layer * 1.4) *
            (height * 0.055 + bass * height * 0.08 * vi) +
          Math.cos(nx * 7.5 - time * 0.4 * speed + layer) *
            (height * 0.025 + mid * height * 0.04 * vi);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.strokeStyle = hsla(color, 0.24 + audio.intensity * 0.26 * vi, 16);
      ctx.lineWidth = 28 + bass * 36 * vi;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Soft pastel bokeh motes
    const moteCount = Math.floor(this.motes.length * Math.min(1, settings.particleDensity));
    for (let i = 0; i < moteCount; i++) {
      const m = this.motes[i];
      m.x += (m.speedX + Math.sin(time * 0.4 + m.phase) * 8) * speed * deltaTime;
      m.y += m.speedY * (1 + treble * 1.4 * vi) * speed * deltaTime;

      if (m.y < -m.r * 2) {
        m.y = height + m.r * 2;
        m.x = Math.random() * width;
      }
      if (m.x < -m.r * 2) m.x = width + m.r * 2;
      if (m.x > width + m.r * 2) m.x = -m.r * 2;

      const radius = m.r * (1 + bass * 0.45 * vi);
      const color = i % 2 === 0 ? palette.accent : palette.highlight;
      const breathe = 0.55 + 0.45 * Math.sin(time * 0.9 + m.phase);
      const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, radius);
      grad.addColorStop(0, rgba(color, (0.16 + mid * 0.18 * vi) * breathe));
      grad.addColorStop(0.6, rgba(palette.secondary, 0.05 * breathe));
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(m.x, m.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
