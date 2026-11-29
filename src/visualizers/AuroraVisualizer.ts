import type { VisualizerContext, VisualizerRenderer } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';
import { drawAmbientOrbs, drawDynamicBackground } from './baseLayers';

interface AuroraStar {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
}

export class AuroraVisualizer implements VisualizerRenderer {
  public readonly id = 'aurora' as const;
  public readonly name = 'Aurora';

  private stars: AuroraStar[] = [];

  public init(width: number, height: number, qualityScale: number): void {
    const count = Math.round(90 * qualityScale);
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 0.6 + Math.random() * 1.8,
      speed: 6 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  public resize(width: number, height: number, qualityScale: number): void {
    if (this.stars.length === 0) {
      this.init(width, height, qualityScale);
      return;
    }
    for (const star of this.stars) {
      star.x = Math.random() * width;
      star.y = Math.random() * height;
    }
  }

  public render(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const speed = settings.animationSpeed;

    drawDynamicBackground(context, opacity, 1);
    drawAmbientOrbs(context, palette, opacity * 0.85, 3, 1.15);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    // Flowing aurora curtain ribbons
    const ribbonCount = 4;
    const stepX = Math.max(12, Math.floor(width / 64));

    for (let r = 0; r < ribbonCount; r++) {
      const progress = r / (ribbonCount - 1);
      const baseY = height * (0.28 + progress * 0.34);
      const ribbonHeight = height * (0.24 + bass * 0.22 * vi + progress * 0.08);
      const waveFreq = 0.0022 + r * 0.0007;
      const t = time * (0.35 + r * 0.12) * speed;

      const color = r % 2 === 0 ? palette.primary : r === 1 ? palette.secondary : palette.accent;

      ctx.beginPath();
      for (let x = 0; x <= width + stepX; x += stepX) {
        const specIdx = Math.min(
          audio.smoothedSpectrum.length - 1,
          Math.floor((x / width) * audio.smoothedSpectrum.length * 0.45)
        );
        const specVal = audio.smoothedSpectrum[specIdx] ?? 0;

        const n1 = Math.sin(x * waveFreq + t + r * 1.7);
        const n2 = Math.cos(x * waveFreq * 1.9 - t * 0.7 + r);
        const displacement =
          (n1 * 0.65 + n2 * 0.35) * (height * 0.08 + bass * height * 0.11 * vi) +
          specVal * height * 0.09 * vi;

        const y = baseY + displacement;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      // Close ribbon upward to create soft vertical aurora glow
      ctx.lineTo(width + stepX, baseY - ribbonHeight);
      ctx.lineTo(0, baseY - ribbonHeight);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - ribbonHeight, 0, baseY + height * 0.12);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.45, hsla(color, 0.14 + mid * 0.22 * vi, 6));
      grad.addColorStop(0.85, hsla(palette.highlight, 0.22 + treble * 0.26 * vi, 10));
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Subtle vertical shimmering light pillars reactive to treble
    const pillarCount = Math.max(8, Math.round(18 * context.qualityScale));
    for (let i = 0; i < pillarCount; i++) {
      const px = ((i + 0.5) / pillarCount) * width + Math.sin(time * 0.4 * speed + i) * 28;
      const specVal = audio.smoothedSpectrum[Math.min(audio.smoothedSpectrum.length - 1, i * 4)] ?? 0;
      const pHeight = height * (0.25 + specVal * 0.45 * vi + treble * 0.2 * vi);
      const py = height * 0.48 - pHeight * 0.5 + Math.cos(time * 0.3 + i) * 30;
      const pWidth = 14 + mid * 28 * vi;

      const pGrad = ctx.createLinearGradient(px, py, px, py + pHeight);
      pGrad.addColorStop(0, 'rgba(0,0,0,0)');
      pGrad.addColorStop(0.5, rgba(palette.accent, 0.04 + specVal * 0.16 * vi));
      pGrad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = pGrad;
      ctx.fillRect(px - pWidth * 0.5, py, pWidth, pHeight);
    }

    // Atmospheric stardust particles
    const starTarget = Math.floor(this.stars.length * Math.min(1, settings.particleDensity));
    for (let i = 0; i < starTarget; i++) {
      const s = this.stars[i];
      s.y -= (s.speed * (0.3 + treble * 2.5 * vi) * speed) * deltaTime;
      s.x += Math.sin(time * 0.7 + s.phase) * 12 * deltaTime;
      if (s.y < -10) {
        s.y = height + 10;
        s.x = Math.random() * width;
      }

      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.8 + s.phase));
      const radius = s.size * (1 + bass * 0.9 * vi);
      ctx.fillStyle = rgba(palette.highlight, twinkle * (0.35 + audio.intensity * 0.55));
      ctx.beginPath();
      ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
