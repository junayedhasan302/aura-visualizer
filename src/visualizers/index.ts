import type { VisualizerMode, VisualizerRenderer } from '../types/visualizer';
import { AuroraVisualizer } from './AuroraVisualizer';
import { DreamVisualizer } from './DreamVisualizer';
import { ExtendedVisualizer } from './ExtendedVisualizers';
import { FluidVisualizer } from './FluidVisualizer';
import { NeonVisualizer } from './NeonVisualizer';
import { ParticleVisualizer } from './ParticleVisualizer';
import { SolidColorVisualizer } from './SolidColorVisualizer';
import { SpectrumVisualizer } from './SpectrumVisualizer';
import { ThematicVisualizer } from './ThematicVisualizers';

export interface ModeMetadata {
  id: VisualizerMode;
  name: string;
  tagline: string;
}

export const VISUALIZER_MODES: ModeMetadata[] = [
  { id: 'solid', name: 'Solid Aura', tagline: 'Full-screen tune-reactive solid colors' },
  { id: 'solid-vocal', name: 'Vocal Pop', tagline: 'Solid colors popping with lyrics' },
  { id: 'aurora', name: 'Aurora', tagline: 'Northern-light ribbons' },
  { id: 'borealis', name: 'Borealis', tagline: 'Shifting polar aurora curtains' },
  { id: 'milky-way', name: 'Milky Way', tagline: 'Galactic dust band & starlight' },
  { id: 'nebula', name: 'Nebula', tagline: 'Deep cosmic gas clouds' },
  { id: 'birds', name: 'Sky Flock', tagline: 'Birds gliding across reactive skies' },
  { id: 'ocean-fish', name: 'Deep Ocean', tagline: 'Swimming fish & rising bubbles' },
  { id: 'guitar-strings', name: 'Guitar Strings', tagline: 'Vibrating harmonic strings' },
  { id: 'smoke', name: 'Color Smoke', tagline: 'Billowing frequency-tinted smoke' },
  { id: 'fluid', name: 'Fluid', tagline: 'Organic liquid waves' },
  { id: 'neon', name: 'Neon', tagline: 'Electric glowing energy' },
  { id: 'particle', name: 'Particle', tagline: 'Audio-reactive cosmos' },
  { id: 'spectrum', name: 'Spectrum', tagline: 'Radial frequency mandala' },
  { id: 'dream', name: 'Dream', tagline: 'Soft pastel bokeh' },
  { id: 'fireflies', name: 'Fireflies', tagline: 'Glowing vocal-synced fireflies' },
  { id: 'lightning', name: 'Thunderstorm', tagline: 'Beat-synced electric bolts' },
  { id: 'rainforest', name: 'Neon Rain', tagline: 'Diagonal glowing rain streaks' },
  { id: 'sakura', name: 'Sakura Drift', tagline: 'Drifting cherry blossom petals' },
  { id: 'lava-lamp', name: 'Lava Lamp', tagline: 'Morphing glowing blobs' },
  { id: 'sunburst', name: 'Sunburst', tagline: 'Rotating volumetric god-rays' },
  { id: 'heartbeat', name: 'Heartbeat', tagline: 'Luminous ECG pulse line' },
  { id: 'vinyl', name: 'Vinyl Spin', tagline: 'Rotating glowing vinyl grooves' },
  { id: 'snowfall', name: 'Arctic Snow', tagline: 'Soft drifting snowflakes' },
  { id: 'black-hole', name: 'Black Hole', tagline: 'Gravitational accretion disk' },
  { id: 'jellyfish', name: 'Bioluminescent', tagline: 'Deep-sea glowing jellyfish' },
  { id: 'constellation', name: 'Constellations', tagline: 'Shifting star connections' },
  { id: 'sand-dunes', name: 'Desert Dunes', tagline: 'Undulating glowing silk dunes' },
  { id: 'tunnel', name: 'Warp Tunnel', tagline: 'Infinite 3D polygon tunnel' },
  { id: 'watercolor', name: 'Watercolor', tagline: 'Blooming ink & paint clouds' },
  { id: 'fireworks', name: 'Fireworks', tagline: 'Beat-triggered sky bursts' },
  { id: 'comet', name: 'Comet Trail', tagline: 'Sweeping luminous comets' },
  { id: 'crystal', name: 'Crystal Cave', tagline: 'Shimmering gem shards' },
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
    'milky-way': new ThematicVisualizer('milky-way', 'Milky Way'),
    nebula: new ThematicVisualizer('nebula', 'Nebula'),
    borealis: new ThematicVisualizer('borealis', 'Borealis'),
    birds: new ThematicVisualizer('birds', 'Sky Flock'),
    'ocean-fish': new ThematicVisualizer('ocean-fish', 'Deep Ocean'),
    'guitar-strings': new ThematicVisualizer('guitar-strings', 'Guitar Strings'),
    smoke: new ThematicVisualizer('smoke', 'Color Smoke'),
    fireflies: new ThematicVisualizer('fireflies', 'Fireflies'),
    lightning: new ThematicVisualizer('lightning', 'Thunderstorm'),
    rainforest: new ThematicVisualizer('rainforest', 'Neon Rain'),
    sakura: new ThematicVisualizer('sakura', 'Sakura Drift'),
    'lava-lamp': new ThematicVisualizer('lava-lamp', 'Lava Lamp'),
    sunburst: new ThematicVisualizer('sunburst', 'Sunburst'),
    heartbeat: new ThematicVisualizer('heartbeat', 'Heartbeat'),
    vinyl: new ThematicVisualizer('vinyl', 'Vinyl Spin'),
    snowfall: new ThematicVisualizer('snowfall', 'Arctic Snow'),
    'black-hole': new ThematicVisualizer('black-hole', 'Black Hole'),
    jellyfish: new ThematicVisualizer('jellyfish', 'Bioluminescent'),
    constellation: new ThematicVisualizer('constellation', 'Constellations'),
    'sand-dunes': new ThematicVisualizer('sand-dunes', 'Desert Dunes'),
    tunnel: new ThematicVisualizer('tunnel', 'Warp Tunnel'),
    watercolor: new ThematicVisualizer('watercolor', 'Watercolor'),
    fireworks: new ThematicVisualizer('fireworks', 'Fireworks'),
    comet: new ThematicVisualizer('comet', 'Comet Trail'),
    crystal: new ThematicVisualizer('crystal', 'Crystal Cave'),
  };
}
