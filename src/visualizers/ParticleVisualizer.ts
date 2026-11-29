import type { VisualizerContext, VisualizerRenderer } from '../types/visualizer';
import { rgba } from '../utils/colorUtils';
import { clamp } from '../utils/smoothing';
import { drawAmbientOrbs, drawDynamicBackground } from './baseLayers';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  depth: number;
  band: 0 | 1 | 2;
  phase: number;
}

export class ParticleVisualizer implements VisualizerRenderer {
  public readonly id = 'particle' as const;
  public readonly name = 'Particle';

  private particles: Particle[] = [];
  private readonly maxPool = 220;

  public init(width: number, height: number, qualityScale: number): void {
    const count = Math.round(this.maxPool * qualityScale);
    this.particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 32,
      vy: (Math.random() - 0.5) * 32,
      baseRadius: 1.5 + Math.random() * 3.5,
      depth: 0.4 + Math.random() * 0.9,
      band: (i % 3) as 0 | 1 | 2,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  public resize(width: number, height: number, qualityScale: number): void {
    if (this.particles.length === 0) {
      this.init(width, height, qualityScale);
      return;
    }
    for (const p of this.particles) {
      p.x = clamp(p.x, 0, width);
      p.y = clamp(p.y, 0, height);
    }
  }

  public render(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const speed = settings.animationSpeed;
    const cx = width * 0.5;
    const cy = height * 0.5;

    drawDynamicBackground(context, opacity, 1);
    drawAmbientOrbs(context, palette, opacity * 0.75, 3, 1.0);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const activeCount = clamp(
      Math.round(this.particles.length * settings.particleDensity),
      18,
      this.particles.length
    );

    const accelFactor = 1 + treble * 4.2 * vi;
    const radialPush = (bass * 95 + audio.spectralFlux * 60) * vi;

    // Update & draw particles
    for (let i = 0; i < activeCount; i++) {
      const p = this.particles[i];
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;

      // Subtle orbital swirl + bass radial expansion
      const nx = dx / dist;
      const ny = dy / dist;
      const tx = -ny;
      const ty = nx;

      const swirl = (18 + mid * 48 * vi) * p.depth;
      p.x += (p.vx * accelFactor + tx * swirl + nx * radialPush * p.depth) * speed * deltaTime;
      p.y += (p.vy * accelFactor + ty * swirl + ny * radialPush * p.depth) * speed * deltaTime;

      // Wrap around screen edges smoothly
      const margin = 30;
      if (p.x < -margin) p.x = width + margin;
      else if (p.x > width + margin) p.x = -margin;
      if (p.y < -margin) p.y = height + margin;
      else if (p.y > height + margin) p.y = -margin;

      const bandVal = p.band === 0 ? bass : p.band === 1 ? mid : treble;
      const radius = p.baseRadius * (1 + bass * 1.4 * vi + bandVal * 1.2 * vi) * p.depth;
      const color =
        p.band === 0 ? palette.primary : p.band === 1 ? palette.secondary : palette.accent;
      const alpha = clamp(0.32 + bandVal * 0.55 + Math.sin(time * 2 + p.phase) * 0.12, 0.15, 0.95);

      // Soft glow halo
      const glowR = radius * 3.2;
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
      grad.addColorStop(0, rgba(palette.highlight, alpha * 0.9));
      grad.addColorStop(0.4, rgba(color, alpha * 0.55));
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle energy filaments between nearby particles (capped for 60 FPS)
    const linkLimit = Math.min(activeCount, Math.round(75 * context.qualityScale));
    const maxDist = Math.min(width, height) * 0.14;
    const maxDistSq = maxDist * maxDist;

    ctx.lineWidth = 0.8 + treble * 0.9 * vi;
    for (let i = 0; i < linkLimit; i++) {
      const a = this.particles[i];
      for (let j = i + 1; j < linkLimit; j++) {
        const b = this.particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < maxDistSq) {
          const strength = (1 - dSq / maxDistSq) * (0.12 + audio.intensity * 0.28 * vi);
          ctx.strokeStyle = rgba(palette.secondary, strength);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }
}
