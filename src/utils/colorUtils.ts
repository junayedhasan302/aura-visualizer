import type { DynamicColor } from '../types/visualizer';
import { clamp, lerp, lerpAngle } from './smoothing';

export function wrapHue(h: number): number {
  return ((h % 360) + 360) % 360;
}

/**
 * Convert HSL (h: 0..360, s: 0..100, l: 0..100) into RGB (0..255) in-place.
 */
export function hslToRgbInto(
  h: number,
  s: number,
  l: number,
  out: DynamicColor
): DynamicColor {
  const hue = wrapHue(h) / 360;
  const sat = clamp(s, 0, 100) / 100;
  const lig = clamp(l, 0, 100) / 100;

  out.h = wrapHue(h);
  out.s = clamp(s, 0, 100);
  out.l = clamp(l, 0, 100);

  if (sat === 0) {
    const v = Math.round(lig * 255);
    out.r = v;
    out.g = v;
    out.b = v;
    return out;
  }

  const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
  const p = 2 * lig - q;

  out.r = Math.round(hue2rgb(p, q, hue + 1 / 3) * 255);
  out.g = Math.round(hue2rgb(p, q, hue) * 255);
  out.b = Math.round(hue2rgb(p, q, hue - 1 / 3) * 255);
  return out;
}

function hue2rgb(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

/**
 * Convert HSV (h: 0..360, s: 0..100, v: 0..100) to HSL and RGB in-place.
 */
export function hsvToDynamicColorInto(
  h: number,
  s: number,
  v: number,
  out: DynamicColor
): DynamicColor {
  const sat = clamp(s, 0, 100) / 100;
  const val = clamp(v, 0, 100) / 100;

  const l = val * (1 - sat / 2);
  const sl = l === 0 || l === 1 ? 0 : (val - l) / Math.min(l, 1 - l);
  return hslToRgbInto(h, sl * 100, l * 100, out);
}

/**
 * Smoothly interpolate one DynamicColor toward a target HSL color in-place.
 */
export function lerpColorInto(
  current: DynamicColor,
  targetH: number,
  targetS: number,
  targetL: number,
  factor: number
): DynamicColor {
  const t = clamp(factor, 0, 1);
  const h = lerpAngle(current.h, targetH, t);
  const s = lerp(current.s, clamp(targetS, 0, 100), t);
  const l = lerp(current.l, clamp(targetL, 0, 100), t);
  return hslToRgbInto(h, s, l, current);
}

export function createDynamicColor(h = 220, s = 70, l = 50): DynamicColor {
  const color: DynamicColor = { h, s, l, r: 0, g: 0, b: 0 };
  return hslToRgbInto(h, s, l, color);
}

export function rgba(c: DynamicColor, alpha = 1): string {
  return `rgba(${c.r},${c.g},${c.b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function hsla(c: DynamicColor, alpha = 1, lightOffset = 0): string {
  const l = clamp(c.l + lightOffset, 0, 100);
  return `hsla(${c.h.toFixed(1)},${c.s.toFixed(1)}%,${l.toFixed(1)}%,${clamp(alpha, 0, 1).toFixed(3)})`;
}
