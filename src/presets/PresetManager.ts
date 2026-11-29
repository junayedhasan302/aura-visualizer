import { DEFAULT_SETTINGS, type VisualizerSettings } from '../types/settings';
import type { VisualizerMode } from '../types/visualizer';

export interface AuraPreset {
  id: string;
  name: string;
  mode: VisualizerMode;
  settings: Partial<VisualizerSettings>;
  builtIn?: boolean;
}

const STORAGE_KEY = 'aura-custom-presets-v1';

export const BUILT_IN_PRESETS: AuraPreset[] = [
  {
    id: 'balanced',
    name: 'Balanced',
    mode: 'aurora-fluid',
    settings: { ...DEFAULT_SETTINGS },
    builtIn: true,
  },
  {
    id: 'ambient',
    name: 'Ambient Dream',
    mode: 'cloud-timelapse',
    settings: {
      animationSpeed: 0.65,
      colorTransitionSpeed: 0.6,
      visualIntensity: 0.85,
      cloudDensity: 1.25,
      vignette: 0.4,
    },
    builtIn: true,
  },
  {
    id: 'dynamic',
    name: 'Dynamic Energy',
    mode: 'neon',
    settings: {
      sensitivity: 1.55,
      animationSpeed: 1.35,
      colorTransitionSpeed: 1.5,
      visualIntensity: 1.45,
      bassSensitivity: 1.4,
    },
    builtIn: true,
  },
  {
    id: 'infinite-words',
    name: 'Infinite Words',
    mode: 'kinetic-typography',
    settings: {
      particleDensity: 1.25,
      animationSpeed: 1.0,
      visualIntensity: 1.2,
      vocabCategory: 'universe',
    },
    builtIn: true,
  },
  {
    id: 'rickshaw-folk',
    name: 'Rickshaw Folk',
    mode: 'rickshaw-art',
    settings: {
      visualIntensity: 1.25,
      animationSpeed: 1.0,
      vignette: 0.25,
    },
    builtIn: true,
  },
];

export function loadAllPresets(): AuraPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return BUILT_IN_PRESETS;
    const custom = JSON.parse(raw) as AuraPreset[];
    return [...BUILT_IN_PRESETS, ...custom];
  } catch {
    return BUILT_IN_PRESETS;
  }
}

export function saveCustomPreset(
  name: string,
  mode: VisualizerMode,
  settings: VisualizerSettings
): AuraPreset[] {
  const customOnly = loadAllPresets().filter((p) => !p.builtIn);
  const next: AuraPreset = {
    id: `custom-${Date.now()}`,
    name: name.trim() || `Preset ${customOnly.length + 1}`,
    mode,
    settings: { ...settings },
  };
  const updated = [...customOnly, next];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return [...BUILT_IN_PRESETS, ...updated];
}

export function deleteCustomPreset(id: string): AuraPreset[] {
  const customOnly = loadAllPresets().filter((p) => !p.builtIn && p.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customOnly));
  } catch {
    // Ignore
  }
  return [...BUILT_IN_PRESETS, ...customOnly];
}
