import type { VisualizerMode, VisualizerRenderer } from '../types/visualizer';
import { AuroraVisualizer } from './AuroraVisualizer';
import { DreamVisualizer } from './DreamVisualizer';
import { FluidVisualizer } from './FluidVisualizer';
import { NeonVisualizer } from './NeonVisualizer';
import { ParticleVisualizer } from './ParticleVisualizer';
import { SpectrumVisualizer } from './SpectrumVisualizer';

export interface ModeMetadata {
  id: VisualizerMode;
  name: string;
  tagline: string;
}

export const VISUALIZER_MODES: ModeMetadata[] = [
  { id: 'aurora', name: 'Aurora', tagline: 'Northern-light ribbons' },
  { id: 'fluid', name: 'Fluid', tagline: 'Organic liquid waves' },
  { id: 'neon', name: 'Neon', tagline: 'Electric glowing energy' },
  { id: 'particle', name: 'Particle', tagline: 'Audio-reactive cosmos' },
  { id: 'spectrum', name: 'Spectrum', tagline: 'Radial frequency mandala' },
  { id: 'dream', name: 'Dream', tagline: 'Soft pastel bokeh' },
];

export function createVisualizerRegistry(): Record<VisualizerMode, VisualizerRenderer> {
  return {
    aurora: new AuroraVisualizer(),
    fluid: new FluidVisualizer(),
    neon: new NeonVisualizer(),
    particle: new ParticleVisualizer(),
    spectrum: new SpectrumVisualizer(),
    dream: new DreamVisualizer(),
  };
}
