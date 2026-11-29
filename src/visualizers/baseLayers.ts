import type { ColorPalette, VisualizerContext } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';

/**
 * Draws a rich multi-stop atmospheric background gradient that reacts to bass and intensity.
 */
export function drawDynamicBackground(
  context: VisualizerContext,
  opacity: number,
  darknessBias = 0
): void {
  const { ctx, width, height, palette, audio, settings, time } = context;
  const { bass, mid, treble } = audio.bands;
  const intensity = audio.intensity * settings.visualIntensity;

  ctx.save();
  ctx.globalAlpha = opacity;

  // Base deep canvas fill
  const bg = palette.background;
  const baseL = Math.max(2, bg.l - darknessBias);
  ctx.fillStyle = `hsl(${bg.h.toFixed(1)}, ${bg.s.toFixed(1)}%, ${baseL.toFixed(1)}%)`;
  ctx.fillRect(0, 0, width, height);

  // Moving radial atmospheric zones
  const cx1 = width * (0.3 + Math.sin(time * 0.23) * 0.16);
  const cy1 = height * (0.35 + Math.cos(time * 0.19) * 0.16);
  const r1 = Math.max(width, height) * (0.55 + bass * 0.28 * settings.visualIntensity);

  const g1 = ctx.createRadialGradient(cx1, cy1, 0, cx1, cy1, r1);
  g1.addColorStop(0, rgba(palette.primary, 0.28 + bass * 0.28 * settings.visualIntensity));
  g1.addColorStop(0.55, rgba(palette.secondary, 0.1 + mid * 0.14));
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  const cx2 = width * (0.72 + Math.cos(time * 0.17) * 0.16);
  const cy2 = height * (0.65 + Math.sin(time * 0.21) * 0.15);
  const r2 = Math.max(width, height) * (0.5 + treble * 0.25 * settings.visualIntensity);

  const g2 = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, r2);
  g2.addColorStop(0, rgba(palette.accent, 0.18 + intensity * 0.24));
  g2.addColorStop(0.6, rgba(palette.primary, 0.06));
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

/**
 * Draws large blurred ambient light orbs that breathe with audio.
 */
export function drawAmbientOrbs(
  context: VisualizerContext,
  palette: ColorPalette,
  opacity: number,
  orbCount = 3,
  softness = 1.0
): void {
  const { ctx, width, height, time, audio, settings } = context;
  const { bass, mid, treble } = audio.bands;
  const vi = settings.visualIntensity;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = opacity;

  for (let i = 0; i < orbCount; i++) {
    const phase = i * 2.094 + time * (0.14 + i * 0.04) * settings.animationSpeed;
    const x = width * (0.5 + Math.sin(phase) * 0.34);
    const y = height * (0.5 + Math.cos(phase * 0.85 + 1.1) * 0.3);
    const bandEnergy = i === 0 ? bass : i === 1 ? mid : treble;
    const radius =
      Math.min(width, height) *
      (0.28 + bandEnergy * 0.26 * vi) *
      softness;

    const color = i === 0 ? palette.primary : i === 1 ? palette.secondary : palette.accent;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, hsla(color, (0.24 + bandEnergy * 0.34) * softness, 8));
    grad.addColorStop(0.45, hsla(color, 0.09 * softness, 0));
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
