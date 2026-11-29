import type { VocabularyCategory } from '../typography/VocabularyDatabase';

export type FftSizeOption = 512 | 1024 | 2048 | 4096 | 8192;

export interface VisualizerSettings {
  sensitivity: number;
  fftSize: FftSizeOption;
  smoothing: number;
  colorTransitionSpeed: number;
  animationSpeed: number;
  particleDensity: number;
  brightness: number;
  visualIntensity: number;
  bassSensitivity: number;
  trebleSensitivity: number;
  fluidScale: number;
  cloudDensity: number;
  vignette: number;
  mirrorMode: boolean;
  vocabCategory: VocabularyCategory;
  showStats: boolean;
}

export const DEFAULT_SETTINGS: VisualizerSettings = {
  sensitivity: 1.25,
  fftSize: 2048,
  smoothing: 0.8,
  colorTransitionSpeed: 1.0,
  animationSpeed: 1.0,
  particleDensity: 1.0,
  brightness: 1.0,
  visualIntensity: 1.0,
  bassSensitivity: 1.15,
  trebleSensitivity: 1.15,
  fluidScale: 1.5,
  cloudDensity: 1.0,
  vignette: 0.3,
  mirrorMode: false,
  vocabCategory: 'all',
  showStats: false,
};
