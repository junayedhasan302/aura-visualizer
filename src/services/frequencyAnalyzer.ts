import type { AudioAnalysisFrame } from '../types/audio';
import type { VisualizerSettings } from '../types/settings';
import { AttackReleaseFilter, clamp } from '../utils/smoothing';
import { PitchDetector } from './pitchDetector';

/**
 * Extracts frequency bands, amplitude metrics, spectral features,
 * and fundamental pitch from AnalyserNode buffers with zero per-frame allocations.
 */
export class FrequencyAnalyzer {
  private spectrum: Uint8Array<ArrayBuffer>;
  private smoothedSpectrum: Float32Array<ArrayBuffer>;
  private prevSpectrum: Float32Array<ArrayBuffer>;
  private waveform: Float32Array<ArrayBuffer>;

  private bassFilter = new AttackReleaseFilter(0.45, 0.11);
  private midFilter = new AttackReleaseFilter(0.4, 0.12);
  private trebleFilter = new AttackReleaseFilter(0.5, 0.14);
  private rmsFilter = new AttackReleaseFilter(0.42, 0.1);
  private intensityFilter = new AttackReleaseFilter(0.38, 0.09);
  private centroidFilter = new AttackReleaseFilter(0.25, 0.12);
  private fluxFilter = new AttackReleaseFilter(0.55, 0.18);
  private vocalFilter = new AttackReleaseFilter(0.52, 0.16);
  private harshnessFilter = new AttackReleaseFilter(0.32, 0.1);
  private activityFilter = new AttackReleaseFilter(0.65, 0.14);

  private pitchDetector: PitchDetector;
  private frame: AudioAnalysisFrame;

  constructor(fftSize = 2048) {
    const binCount = fftSize / 2;
    this.spectrum = new Uint8Array(binCount);
    this.smoothedSpectrum = new Float32Array(binCount);
    this.prevSpectrum = new Float32Array(binCount);
    this.waveform = new Float32Array(fftSize);
    this.pitchDetector = new PitchDetector(fftSize);

    this.frame = {
      timestamp: 0,
      isActive: false,
      isPaused: false,
      bands: {
        bass: 0,
        mid: 0,
        treble: 0,
        rawBass: 0,
        rawMid: 0,
        rawTreble: 0,
      },
      rms: 0,
      peak: 0,
      intensity: 0,
      dominantFrequency: 0,
      pitch: {
        frequency: 0,
        confidence: 0,
        note: null,
      },
      spectrum: this.spectrum,
      smoothedSpectrum: this.smoothedSpectrum,
      waveform: this.waveform,
      spectralCentroid: 0.35,
      spectralFlux: 0,
      vocalEnergy: 0,
      harshness: 0.25,
      softness: 0.75,
      playbackActivity: 0,
    };
  }

  public resize(fftSize: number): void {
    const binCount = fftSize / 2;
    if (this.spectrum.length !== binCount) {
      this.spectrum = new Uint8Array(binCount);
      this.smoothedSpectrum = new Float32Array(binCount);
      this.prevSpectrum = new Float32Array(binCount);
      this.waveform = new Float32Array(fftSize);
      this.pitchDetector.resize(fftSize);

      this.frame.spectrum = this.spectrum;
      this.frame.smoothedSpectrum = this.smoothedSpectrum;
      this.frame.waveform = this.waveform;
    }
  }

  public analyze(
    analyser: AnalyserNode | null,
    sampleRate: number,
    settings: VisualizerSettings,
    isActive: boolean,
    isPaused: boolean,
    deltaTime: number
  ): AudioAnalysisFrame {
    const dtScale = clamp(deltaTime * 60, 0.25, 3);
    this.frame.timestamp = performance.now();
    this.frame.isActive = isActive;
    this.frame.isPaused = isPaused;

    if (!analyser || !isActive) {
      return this.decayToIdle(dtScale);
    }

    if (isPaused) {
      return this.frame;
    }

    analyser.getByteFrequencyData(this.spectrum);
    analyser.getFloatTimeDomainData(this.waveform);

    const binCount = this.spectrum.length;
    const nyquist = sampleRate / 2;
    const hzPerBin = nyquist / binCount;

    // Frequency range boundaries
    const bassStart = Math.max(1, Math.floor(20 / hzPerBin));
    const bassEnd = Math.min(binCount - 1, Math.ceil(250 / hzPerBin));
    const midStart = bassEnd + 1;
    const midEnd = Math.min(binCount - 1, Math.ceil(4000 / hzPerBin));
    const trebleStart = midEnd + 1;
    const trebleEnd = Math.min(binCount - 1, Math.ceil(20000 / hzPerBin));
    const vocalStart = Math.max(1, Math.floor(300 / hzPerBin));
    const vocalEnd = Math.min(binCount - 1, Math.ceil(3400 / hzPerBin));

    let bassSum = 0;
    let bassCount = 0;
    let midSum = 0;
    let midCount = 0;
    let trebleSum = 0;
    let trebleCount = 0;
    let vocalSum = 0;
    let vocalCount = 0;

    let maxBinVal = 0;
    let maxBinIndex = 0;
    let weightedFreqSum = 0;
    let totalMagSum = 0;
    let fluxSum = 0;

    const specSmooth = clamp(0.15 + (1 - settings.smoothing) * 0.65, 0.12, 0.85);

    for (let i = 0; i < binCount; i++) {
      const val = this.spectrum[i] / 255;
      this.smoothedSpectrum[i] += (val - this.smoothedSpectrum[i]) * specSmooth;

      const diff = val - this.prevSpectrum[i];
      if (diff > 0) fluxSum += diff;
      this.prevSpectrum[i] = val;

      if (i >= bassStart && i <= bassEnd) {
        bassSum += val;
        bassCount++;
      } else if (i >= midStart && i <= midEnd) {
        midSum += val;
        midCount++;
      } else if (i >= trebleStart && i <= trebleEnd) {
        trebleSum += val;
        trebleCount++;
      }

      if (i >= vocalStart && i <= vocalEnd) {
        vocalSum += val;
        vocalCount++;
      }

      if (i > 0 && val > maxBinVal) {
        maxBinVal = val;
        maxBinIndex = i;
      }

      const freq = i * hzPerBin;
      weightedFreqSum += freq * val;
      totalMagSum += val;
    }

    // Time-domain RMS & Peak
    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < this.waveform.length; i++) {
      const s = this.waveform[i];
      const abs = s < 0 ? -s : s;
      if (abs > peak) peak = abs;
      sumSq += s * s;
    }
    const rawRms = Math.sqrt(sumSq / this.waveform.length);

    // Apply user sensitivity with soft-knee compression so loud sounds don't clip flat
    const sens = settings.sensitivity;
    const rawBass = softCompress((bassCount > 0 ? bassSum / bassCount : 0) * sens * settings.bassSensitivity);
    const rawMid = softCompress((midCount > 0 ? midSum / midCount : 0) * sens * 1.15);
    const rawTreble = softCompress((trebleCount > 0 ? trebleSum / trebleCount : 0) * sens * settings.trebleSensitivity * 1.35);

    this.frame.bands.rawBass = rawBass;
    this.frame.bands.rawMid = rawMid;
    this.frame.bands.rawTreble = rawTreble;

    this.frame.bands.bass = this.bassFilter.update(rawBass, dtScale);
    this.frame.bands.mid = this.midFilter.update(rawMid, dtScale);
    this.frame.bands.treble = this.trebleFilter.update(rawTreble, dtScale);

    const normalizedRms = softCompress(rawRms * sens * 2.4);
    this.frame.rms = this.rmsFilter.update(normalizedRms, dtScale);
    this.frame.peak = clamp(peak * sens, 0, 1);

    const weightedIntensity = clamp(
      this.frame.bands.bass * 0.42 +
      this.frame.bands.mid * 0.36 +
      this.frame.bands.treble * 0.22,
      0,
      1
    );
    this.frame.intensity = this.intensityFilter.update(weightedIntensity, dtScale);

    // Dominant FFT frequency
    this.frame.dominantFrequency = maxBinVal > 0.04 ? maxBinIndex * hzPerBin : 0;

    // Spectral centroid (normalized 0..1 on log-like scale up to 8000 Hz)
    const rawCentroidHz = totalMagSum > 0.01 ? weightedFreqSum / totalMagSum : 600;
    const normCentroid = clamp((Math.log2(Math.max(80, rawCentroidHz)) - Math.log2(80)) / (Math.log2(10000) - Math.log2(80)), 0, 1);
    this.frame.spectralCentroid = this.centroidFilter.update(normCentroid, dtScale);

    // Spectral flux (transient energy)
    const normFlux = clamp((fluxSum / Math.max(1, binCount * 0.04)) * sens, 0, 1);
    this.frame.spectralFlux = this.fluxFilter.update(normFlux, dtScale);

    // Vocal / lyrics presence (300-3400 Hz)
    const rawVocal = softCompress((vocalCount > 0 ? vocalSum / vocalCount : 0) * sens * 1.35);
    this.frame.vocalEnergy = this.vocalFilter.update(rawVocal, dtScale);

    // Tune harshness vs softness (high treble + flux + centroid = harsh/energetic)
    const rawHarsh = clamp(
      this.frame.bands.treble * 0.48 +
      this.frame.spectralFlux * 0.34 +
      this.frame.spectralCentroid * 0.25 -
      this.frame.bands.bass * 0.12,
      0,
      1
    );
    this.frame.harshness = this.harshnessFilter.update(rawHarsh, dtScale);
    this.frame.softness = 1 - this.frame.harshness;

    // Playback activity: 1 when song is playing, smoothly 0 when silent/paused
    const hasAudioSignal = rawRms > 0.0035 || totalMagSum > 0.025;
    this.frame.playbackActivity = this.activityFilter.update(hasAudioSignal ? 1 : 0, dtScale);
    if (this.frame.playbackActivity < 0.015) {
      this.frame.playbackActivity = 0;
    }

    // Fundamental pitch via YIN
    this.pitchDetector.detect(this.waveform, sampleRate, rawRms, this.frame.pitch);

    return this.frame;
  }

  private decayToIdle(dtScale: number): AudioAnalysisFrame {
    this.frame.bands.rawBass = 0;
    this.frame.bands.rawMid = 0;
    this.frame.bands.rawTreble = 0;
    this.frame.bands.bass = this.bassFilter.update(0, dtScale);
    this.frame.bands.mid = this.midFilter.update(0, dtScale);
    this.frame.bands.treble = this.trebleFilter.update(0, dtScale);
    this.frame.rms = this.rmsFilter.update(0, dtScale);
    this.frame.peak *= 0.88;
    this.frame.intensity = this.intensityFilter.update(0, dtScale);
    this.frame.spectralFlux = this.fluxFilter.update(0, dtScale);
    this.frame.vocalEnergy = this.vocalFilter.update(0, dtScale);
    this.frame.playbackActivity = this.activityFilter.update(0, dtScale);
    this.frame.dominantFrequency = 0;
    this.frame.pitch.frequency = 0;
    this.frame.pitch.confidence = 0;
    this.frame.pitch.note = null;

    for (let i = 0; i < this.smoothedSpectrum.length; i++) {
      this.smoothedSpectrum[i] *= 0.9;
    }

    return this.frame;
  }

  public getIdleFrame(): AudioAnalysisFrame {
    return this.frame;
  }

  public reset(): void {
    this.bassFilter.reset();
    this.midFilter.reset();
    this.trebleFilter.reset();
    this.rmsFilter.reset();
    this.intensityFilter.reset();
    this.centroidFilter.reset();
    this.fluxFilter.reset();
    this.vocalFilter.reset();
    this.harshnessFilter.reset(0.25);
    this.activityFilter.reset(0);
    this.pitchDetector.reset();
    this.spectrum.fill(0);
    this.smoothedSpectrum.fill(0);
    this.prevSpectrum.fill(0);
    this.waveform.fill(0);
  }
}

function softCompress(x: number): number {
  if (x <= 0) return 0;
  // Smooth asymptotic curve approaching 1.0 without harsh clipping
  return clamp(1 - Math.exp(-x * 1.45), 0, 1);
}
