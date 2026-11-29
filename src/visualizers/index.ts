import type { VisualizerMode, VisualizerRenderer } from '../types/visualizer';
import { AuroraVisualizer } from './AuroraVisualizer';
import { DreamVisualizer } from './DreamVisualizer';
import { ExtendedVisualizer } from './ExtendedVisualizers';
import { FluidVisualizer } from './FluidVisualizer';
import { NeonVisualizer } from './NeonVisualizer';
import { ParticleVisualizer } from './ParticleVisualizer';
import { SolidColorVisualizer } from './SolidColorVisualizer';
import { SpectrumVisualizer } from './SpectrumVisualizer';

export interface ModeMetadata {
  id: VisualizerMode;
  name: string;
  tagline: string;
}

export const VISUALIZER_MODES: ModeMetadata[] = [
  { id: 'solid', name: 'Solid Aura', tagline: 'Full-screen tune-reactive solid colors' },
  { id: 'solid-vocal', name: 'Vocal Pop', tagline: 'Solid colors popping with lyrics' },
  { id: 'aurora', name: 'Aurora', tagline: 'Northern-light ribbons' },
  { id: 'fluid', name: 'Fluid', tagline: 'Organic liquid waves' },
  { id: 'neon', name: 'Neon', tagline: 'Electric glowing energy' },
  { id: 'particle', name: 'Particle', tagline: 'Audio-reactive cosmos' },
  { id: 'spectrum', name: 'Spectrum', tagline: 'Radial frequency mandala' },
  { id: 'dream', name: 'Dream', tagline: 'Soft pastel bokeh' },
  { id: 'prism', name: 'Prism', tagline: 'Refracting chromatic triangles' },
  { id: 'pulse', name: 'Pulse', tagline: 'Expanding bass shockwaves' },
  { id: 'cyber-grid', name: 'Cyber Grid', tagline: 'Perspective synthwave horizon' },
  { id: 'starfield', name: 'Warp Stars', tagline: '3D treble-accelerated starfield' },
  { id: 'kaleidoscope', name: 'Kaleidoscope', tagline: '8-fold symmetrical mandala' },
  { id: 'ribbon', name: 'Silk Ribbon', tagline: 'Harmonic Lissajous ribbons' },
  { id: 'orb', name: 'Plasma Orb', tagline: 'Breathing morphing energy sphere' },
  { id: 'equalizer', name: 'Horizon Bars', tagline: 'Mirrored frequency equalizer' },
  { id: 'eclipse', name: 'Eclipse', tagline: 'Solar corona & flaring ring' },
  { id: 'matrix-rain', name: 'Light Rain', tagline: 'Luminous vertical streams' },
  { id: 'spiral', name: 'Galaxy Spiral', tagline: 'Rotating spiral arms' },
  { id: 'ripple', name: 'Water Ripples', tagline: 'Beat-synced raindrop ripples' },
  { id: 'laser', name: 'Laser Beams', tagline: 'Sweeping stage light beams' },
  { id: 'helix', name: 'DNA Helix', tagline: 'Twin-strand frequency helix' },
  { id: 'ember', name: 'Embers', tagline: 'Rising warm sparks' },
  { id: 'minimal-wave', name: 'Zen Wave', tagline: 'Clean luminous oscilloscope' },
];

export function createVisualizerRegistry(): Record<VisualizerMode, VisualizerRenderer> {
  return {
    solid: new SolidColorVisualizer('solid'),
    'solid-vocal': new SolidColorVisualizer('solid-vocal'),
    aurora: new AuroraVisualizer(),
    fluid: new FluidVisualizer(),
    neon: new NeonVisualizer(),
    particle: new ParticleVisualizer(),
    spectrum: new SpectrumVisualizer(),
    dream: new DreamVisualizer(),
    prism: new ExtendedVisualizer('prism', 'Prism'),
    pulse: new ExtendedVisualizer('pulse', 'Pulse'),
    'cyber-grid': new ExtendedVisualizer('cyber-grid', 'Cyber Grid'),
    starfield: new ExtendedVisualizer('starfield', 'Warp Stars'),
    kaleidoscope: new ExtendedVisualizer('kaleidoscope', 'Kaleidoscope'),
    ribbon: new ExtendedVisualizer('ribbon', 'Silk Ribbon'),
    orb: new ExtendedVisualizer('orb', 'Plasma Orb'),
    equalizer: new ExtendedVisualizer('equalizer', 'Horizon Bars'),
    eclipse: new ExtendedVisualizer('eclipse', 'Eclipse'),
    'matrix-rain': new ExtendedVisualizer('matrix-rain', 'Light Rain'),
    spiral: new ExtendedVisualizer('spiral', 'Galaxy Spiral'),
    ripple: new ExtendedVisualizer('ripple', 'Water Ripples'),
    laser: new ExtendedVisualizer('laser', 'Laser Beams'),
    helix: new ExtendedVisualizer('helix', 'DNA Helix'),
    ember: new ExtendedVisualizer('ember', 'Embers'),
    'minimal-wave': new ExtendedVisualizer('minimal-wave', 'Zen Wave'),
  };
}
