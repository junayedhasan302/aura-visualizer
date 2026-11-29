import type { VisualizerContext, VisualizerRenderer } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';
import { drawDynamicBackground } from './baseLayers';

export class NeonVisualizer implements VisualizerRenderer {
  public readonly id = 'neon' as const;
  public readonly name = 'Neon';

  public render(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const speed = settings.animationSpeed;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const minDim = Math.min(width, height);

    drawDynamicBackground(context, opacity, 3);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'lighter';

    // Concentric neon energy rings reacting to bass & flux
    const ringCount = 5;
    for (let i = 0; i < ringCount; i++) {
      const baseR = minDim * (0.12 + i * 0.085);
      const pulse = bass * minDim * (0.06 + i * 0.015) * vi;
      const radius = baseR + pulse;
      const color = i % 2 === 0 ? palette.primary : palette.accent;

      ctx.save();
      ctx.beginPath();
      const segments = 96;
      for (let s = 0; s <= segments; s++) {
        const angle = (s / segments) * Math.PI * 2;
        const specIdx = Math.min(
          audio.smoothedSpectrum.length - 1,
          Math.floor((s / segments) * audio.smoothedSpectrum.length * 0.4)
        );
        const spec = audio.smoothedSpectrum[specIdx] ?? 0;
        const wobble =
          Math.sin(angle * (3 + i) + time * (1.2 + i * 0.3) * speed) *
            (6 + mid * 24 * vi) +
          spec * 28 * vi;

        const r = radius + wobble;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      ctx.shadowColor = hsla(color, 0.9, 10);
      ctx.shadowBlur = 16 + bass * 26 * vi;
      ctx.strokeStyle = hsla(color, 0.45 + audio.intensity * 0.5, 14);
      ctx.lineWidth = 1.6 + bass * 2.4 * vi;
      ctx.stroke();
      ctx.restore();
    }

    // Electric neon waveform across the center
    const wf = audio.waveform;
    const step = Math.max(4, Math.floor(wf.length / 180));
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < wf.length; i += step) {
      const x = (i / (wf.length - 1)) * width;
      const sample = wf[i] ?? 0;
      const idleWave = Math.sin(x * 0.012 + time * 2.5 * speed) * 8;
      const y = cy + sample * height * 0.24 * vi + idleWave;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.shadowColor = rgba(palette.highlight, 0.95);
    ctx.shadowBlur = 18 + treble * 24 * vi;
    ctx.strokeStyle = hsla(palette.highlight, 0.75 + treble * 0.25, 15);
    ctx.lineWidth = 2 + treble * 2.5 * vi;
    ctx.stroke();
    ctx.restore();

    // Corner / edge neon light flares on strong treble or transients
    const flareAlpha = (0.12 + treble * 0.35 + audio.spectralFlux * 0.25) * vi;
    const flareR = minDim * (0.35 + bass * 0.25 * vi);
    const flare = ctx.createRadialGradient(cx, cy, 0, cx, cy, flareR);
    flare.addColorStop(0, rgba(palette.secondary, flareAlpha));
    flare.addColorStop(0.5, rgba(palette.accent, flareAlpha * 0.35));
    flare.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = flare;
    ctx.fillRect(0, 0, width, height);

    ctx.restore();
  }
}
