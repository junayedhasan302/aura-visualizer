import type { VisualizerContext, VisualizerRenderer } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';
import { drawAmbientOrbs, drawDynamicBackground } from './baseLayers';

export class SpectrumVisualizer implements VisualizerRenderer {
  public readonly id = 'spectrum' as const;
  public readonly name = 'Spectrum';

  public render(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const speed = settings.animationSpeed;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const minDim = Math.min(width, height);

    drawDynamicBackground(context, opacity, 1);
    drawAmbientOrbs(context, palette, opacity * 0.7, 2, 1.05);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const barCount = Math.max(64, Math.round(120 * context.qualityScale));
    const innerR = minDim * (0.16 + bass * 0.055 * vi);
    const maxBarLen = minDim * (0.24 + audio.intensity * 0.14 * vi);
    const rotOffset = time * 0.18 * speed;

    // Central luminous core
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, innerR * 1.45);
    coreGrad.addColorStop(0, rgba(palette.highlight, 0.35 + bass * 0.45 * vi));
    coreGrad.addColorStop(0.55, rgba(palette.primary, 0.16 + mid * 0.2 * vi));
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Circular radial frequency bars (mirrored symmetrically)
    const spec = audio.smoothedSpectrum;
    const usableBins = Math.floor(spec.length * 0.6);

    for (let i = 0; i < barCount; i++) {
      const halfIdx = i < barCount / 2 ? i : barCount - 1 - i;
      const ratio = halfIdx / (barCount / 2);
      // Logarithmic bin mapping for musical spacing
      const binIdx = Math.min(
        usableBins - 1,
        Math.floor(Math.pow(ratio, 1.55) * usableBins)
      );
      const mag = spec[binIdx] ?? 0;
      const idle = 0.04 + 0.03 * Math.sin(time * 2.4 + i * 0.25);
      const len = Math.max(4, (mag * vi + idle) * maxBarLen);

      const angle = (i / barCount) * Math.PI * 2 + rotOffset;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      const x1 = cx + cos * innerR;
      const y1 = cy + sin * innerR;
      const x2 = cx + cos * (innerR + len);
      const y2 = cy + sin * (innerR + len);

      const barColor =
        ratio < 0.33 ? palette.primary : ratio < 0.66 ? palette.secondary : palette.accent;

      ctx.strokeStyle = hsla(barColor, 0.55 + mag * 0.45, 10 + mag * 14);
      ctx.lineWidth = Math.max(2, (minDim * 0.0065));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Subtle bottom mirrored frequency horizon
    const horizonY = height * 0.88;
    const hBars = Math.round(64 * context.qualityScale);
    const barW = width / hBars;
    for (let i = 0; i < hBars; i++) {
      const ratio = i / hBars;
      const binIdx = Math.min(usableBins - 1, Math.floor(Math.pow(ratio, 1.4) * usableBins));
      const mag = spec[binIdx] ?? 0;
      const h = (mag * vi + 0.02) * height * 0.14;
      const x = i * barW;

      ctx.fillStyle = rgba(palette.secondary, 0.14 + treble * 0.25 * vi);
      ctx.fillRect(x + 1, horizonY - h, Math.max(1, barW - 2), h);
    }

    ctx.restore();
  }
}
