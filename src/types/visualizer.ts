import type { AudioAnalysisFrame } from './audio';
import type { VisualizerSettings } from './settings';

export type VisualizerMode =
  | 'cosmic-universe'
  | 'solar-system'
  | 'cyberpunk-city'
  | 'aurora-fluid'
  | 'cloud-timelapse'
  | 'kinetic-typography'
  | 'liquid-galaxy'
  | 'rickshaw-art'
  | 'solid'
  | 'solid-vocal'
  | 'aurora'
  | 'fluid'
  | 'neon'
  | 'particle'
  | 'spectrum'
  | 'dream'
  | 'prism'
  | 'pulse'
  | 'cyber-grid'
  | 'starfield'
  | 'kaleidoscope'
  | 'ribbon'
  | 'orb'
  | 'equalizer'
  | 'eclipse'
  | 'matrix-rain'
  | 'spiral'
  | 'ripple'
  | 'laser'
  | 'helix'
  | 'ember'
  | 'minimal-wave'
  | 'milky-way'
  | 'nebula'
  | 'borealis'
  | 'birds'
  | 'ocean-fish'
  | 'guitar-strings'
  | 'smoke'
  | 'fireflies'
  | 'lightning'
  | 'rainforest'
  | 'sakura'
  | 'lava-lamp'
  | 'sunburst'
  | 'heartbeat'
  | 'vinyl'
  | 'snowfall'
  | 'black-hole'
  | 'jellyfish'
  | 'constellation'
  | 'sand-dunes'
  | 'tunnel'
  | 'watercolor'
  | 'fireworks'
  | 'comet'
  | 'crystal'
  | 'rickshaw-art'
  | 'lsd-kaleido'
  | 'liquid-melt'
  | 'fractal-bloom'
  | 'chromatic-echo'
  | 'breathing-wall'
  | 'dmt-tunnel'
  | 'aurora-hallucination'
  | 'spiral-hypnosis'
  | 'moire-waves'
  | 'cosmic-eye'
  | 'mushroom-glow'
  | 'prism-split'
  | 'zen-trance'
  | 'electric-lotus'
  | 'time-warp'
  | 'neural-web'
  | 'infinity-mirror'
  | 'op-art'
  | 'astral-drift'
  | 'psy-smoke';

export interface DynamicColor {
  /** Hue 0..360 */
  h: number;
  /** Saturation 0..100 */
  s: number;
  /** Lightness 0..100 */
  l: number;
  /** Red 0..255 */
  r: number;
  /** Green 0..255 */
  g: number;
  /** Blue 0..255 */
  b: number;
}

export interface ColorPalette {
  /** Deep / warm bass-driven foundation color */
  primary: DynamicColor;
  /** Balanced / vibrant mid-driven color */
  secondary: DynamicColor;
  /** Bright / energetic treble & pitch-driven accent */
  accent: DynamicColor;
  /** Deep atmospheric background tint */
  background: DynamicColor;
  /** Luminous highlight / glow core */
  highlight: DynamicColor;
  /** Per-instrument synchronized colors */
  kickColor: DynamicColor;
  guitarColor: DynamicColor;
  vocalColor: DynamicColor;
  hihatColor: DynamicColor;
  /** Continuous global hue angle 0..360 */
  hueAngle: number;
  /** -1 (cool) to +1 (warm) */
  temperature: number;
}

export interface VisualizerContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  time: number;
  deltaTime: number;
  audio: AudioAnalysisFrame;
  palette: ColorPalette;
  settings: VisualizerSettings;
  qualityScale: number;
}

export interface VisualizerRenderer {
  readonly id: VisualizerMode;
  readonly name: string;
  init?(width: number, height: number, qualityScale: number): void;
  resize?(width: number, height: number, qualityScale: number): void;
  render(context: VisualizerContext, opacity: number): void;
  dispose?(): void;
}
