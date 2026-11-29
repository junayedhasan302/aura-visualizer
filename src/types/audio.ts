export type AudioStatus = 'idle' | 'requesting' | 'active' | 'paused' | 'error';

export type AudioSourceType = 'mic' | 'tab' | 'file';

export interface FilePlaybackState {
  fileName: string;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  volume: number;
}

export type AudioErrorType =
  | 'permission-denied'
  | 'no-device'
  | 'no-audio-track'
  | 'not-supported'
  | 'context-failed'
  | 'unknown';

export interface AudioError {
  type: AudioErrorType;
  message: string;
  detail?: string;
}

export interface FrequencyBands {
  /** Smoothed & normalized bass energy (20-250 Hz), 0..1 */
  bass: number;
  /** Smoothed & normalized mid energy (250-4000 Hz), 0..1 */
  mid: number;
  /** Smoothed & normalized treble energy (4000-20000 Hz), 0..1 */
  treble: number;
  /** Unsmoothed instantaneous bass energy, 0..1 */
  rawBass: number;
  /** Unsmoothed instantaneous mid energy, 0..1 */
  rawMid: number;
  /** Unsmoothed instantaneous treble energy, 0..1 */
  rawTreble: number;
}

export interface PitchEstimate {
  /** Estimated fundamental frequency in Hz (0 if low confidence / silent) */
  frequency: number;
  /** Confidence score 0..1 */
  confidence: number;
  /** Nearest musical note name (e.g. "A4") if pitched */
  note: string | null;
}

export interface InstrumentBreakdown {
  /** Sub-bass / Kick drum (20-90 Hz), 0..1 */
  kick: number;
  /** Bass guitar / synth bass (90-250 Hz), 0..1 */
  bassGuitar: number;
  /** Snare / percussion & rhythm (250-700 Hz + transient), 0..1 */
  snare: number;
  /** Guitar / piano / harmonic mids (700-2200 Hz), 0..1 */
  guitar: number;
  /** Lead vocals / melody (2200-5000 Hz + vocal presence), 0..1 */
  vocals: number;
  /** Hi-hats / cymbals / air (5000-16000 Hz), 0..1 */
  hihat: number;
  /** Smooth beat-synced pulse (1.0 on beat hit, smooth decay), 0..1 */
  beatPulse: number;
  /** Continuous beat-synced phase accumulator */
  beatPhase: number;
}

export interface AudioAnalysisFrame {
  timestamp: number;
  isActive: boolean;
  isPaused: boolean;
  bands: FrequencyBands;
  /** Root-mean-square amplitude, 0..1 */
  rms: number;
  /** Instantaneous peak amplitude, 0..1 */
  peak: number;
  /** Overall weighted audio intensity, 0..1 */
  intensity: number;
  /** Dominant FFT bin frequency in Hz */
  dominantFrequency: number;
  /** Fundamental pitch estimation (YIN / autocorrelation) */
  pitch: PitchEstimate;
  /** Raw 0..255 frequency magnitude bins */
  spectrum: Uint8Array;
  /** Smoothed normalized 0..1 frequency magnitude bins */
  smoothedSpectrum: Float32Array;
  /** Time-domain waveform samples (-1..1) */
  waveform: Float32Array;
  /** Normalized spectral centroid (0..1, brightness) */
  spectralCentroid: number;
  /** Normalized spectral flux (0..1, transient/onset) */
  spectralFlux: number;
  /** Vocal / lyrics presence energy (300-3400 Hz), 0..1 */
  vocalEnergy: number;
  /** Harshness / sharpness of the tune (0 = soft, 1 = harsh/aggressive) */
  harshness: number;
  /** Softness of the tune (1 - harshness), 0..1 */
  softness: number;
  /** 1 when audio signal is actively playing, smoothly 0 when silent/paused */
  playbackActivity: number;
  /** Separated per-instrument energy & beat-sync pulse */
  instruments: InstrumentBreakdown;
}
