import type { PitchEstimate } from '../types/audio';

const NOTE_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F',
  'F#', 'G', 'G#', 'A', 'A#', 'B',
] as const;

export function frequencyToNoteName(freq: number): string | null {
  if (freq <= 0 || !Number.isFinite(freq)) return null;
  const midi = Math.round(12 * Math.log2(freq / 440) + 69);
  if (midi < 0 || midi > 127) return null;
  const note = NOTE_NAMES[midi % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${note}${octave}`;
}

/**
 * Real-time YIN fundamental pitch estimator.
 * Pre-allocates internal buffers to avoid GC pressure inside animation loops.
 */
export class PitchDetector {
  private yinBuffer: Float32Array;
  private readonly minFreq = 50;
  private readonly maxFreq = 1600;
  private readonly threshold = 0.16;
  private smoothedFreq = 0;

  constructor(bufferSize = 2048) {
    this.yinBuffer = new Float32Array(Math.floor(bufferSize / 2));
  }

  public resize(bufferSize: number): void {
    const half = Math.floor(bufferSize / 2);
    if (this.yinBuffer.length !== half) {
      this.yinBuffer = new Float32Array(half);
    }
  }

  public detect(
    waveform: Float32Array,
    sampleRate: number,
    rms: number,
    out: PitchEstimate
  ): PitchEstimate {
    // Noise gate: skip pitch estimation on near-silence
    if (rms < 0.012 || waveform.length < 256) {
      this.smoothedFreq *= 0.9;
      out.frequency = 0;
      out.confidence = 0;
      out.note = null;
      return out;
    }

    const halfLen = Math.min(Math.floor(waveform.length / 2), this.yinBuffer.length);
    const yin = this.yinBuffer;

    const minTau = Math.max(2, Math.floor(sampleRate / this.maxFreq));
    const maxTau = Math.min(halfLen - 2, Math.floor(sampleRate / this.minFreq));

    if (maxTau <= minTau) {
      out.frequency = 0;
      out.confidence = 0;
      out.note = null;
      return out;
    }

    // Step 1 & 2: Difference function + cumulative mean normalized difference
    yin[0] = 1;
    let runningSum = 0;

    for (let tau = 1; tau <= maxTau; tau++) {
      let sum = 0;
      for (let i = 0; i < halfLen; i++) {
        const delta = waveform[i] - waveform[i + tau];
        sum += delta * delta;
      }
      yin[tau] = sum;
      runningSum += sum;
      yin[tau] = runningSum > 0 ? (yin[tau] * tau) / runningSum : 1;
    }

    // Step 3: Absolute threshold
    let tauEstimate = -1;
    for (let tau = minTau; tau < maxTau; tau++) {
      if (yin[tau] < this.threshold) {
        while (tau + 1 < maxTau && yin[tau + 1] < yin[tau]) {
          tau++;
        }
        tauEstimate = tau;
        break;
      }
    }

    // Fallback: global minimum if nothing crossed strict threshold
    if (tauEstimate === -1) {
      let minVal = 1;
      let minIdx = -1;
      for (let tau = minTau; tau < maxTau; tau++) {
        if (yin[tau] < minVal) {
          minVal = yin[tau];
          minIdx = tau;
        }
      }
      if (minIdx !== -1 && minVal < 0.35) {
        tauEstimate = minIdx;
      }
    }

    if (tauEstimate === -1) {
      out.frequency = 0;
      out.confidence = 0;
      out.note = null;
      return out;
    }

    // Step 4: Parabolic interpolation for sub-sample accuracy
    const betterTau = this.parabolicInterpolation(yin, tauEstimate, maxTau);
    const freq = sampleRate / betterTau;
    const confidence = Math.max(0, Math.min(1, 1 - yin[tauEstimate]));

    if (freq < this.minFreq || freq > this.maxFreq || confidence < 0.45) {
      out.frequency = 0;
      out.confidence = 0;
      out.note = null;
      return out;
    }

    // Smooth pitch slightly to prevent jitter while tracking glides
    if (this.smoothedFreq <= 0 || Math.abs(freq - this.smoothedFreq) / this.smoothedFreq > 0.25) {
      this.smoothedFreq = freq;
    } else {
      this.smoothedFreq += (freq - this.smoothedFreq) * 0.35;
    }

    out.frequency = this.smoothedFreq;
    out.confidence = confidence;
    out.note = frequencyToNoteName(this.smoothedFreq);
    return out;
  }

  private parabolicInterpolation(buf: Float32Array, tau: number, maxTau: number): number {
    if (tau <= 1 || tau >= maxTau - 1) return tau;
    const s0 = buf[tau - 1];
    const s1 = buf[tau];
    const s2 = buf[tau + 1];
    const denom = 2 * s1 - s2 - s0;
    if (Math.abs(denom) < 1e-6) return tau;
    const shift = (s2 - s0) / (2 * denom);
    return tau + Math.max(-1, Math.min(1, shift));
  }

  public reset(): void {
    this.smoothedFreq = 0;
    this.yinBuffer.fill(0);
  }
}
