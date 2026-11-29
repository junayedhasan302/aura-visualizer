import type { AudioAnalysisFrame, AudioError } from '../types/audio';
import type { FftSizeOption, VisualizerSettings } from '../types/settings';
import { clamp } from '../utils/smoothing';
import { FrequencyAnalyzer } from './frequencyAnalyzer';

/**
 * Local-only Web Audio API microphone capture and FFT analysis engine.
 * Never uploads, records, or persists audio outside browser memory.
 */
export class AudioEngine {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private analyzerModule: FrequencyAnalyzer;
  private isPausedState = false;
  private isActiveState = false;

  constructor(initialFftSize: FftSizeOption = 2048) {
    this.analyzerModule = new FrequencyAnalyzer(initialFftSize);
  }

  public static isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      Boolean(window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
    );
  }

  public async start(settings: VisualizerSettings): Promise<void> {
    if (!AudioEngine.isSupported()) {
      throw this.createError(
        'not-supported',
        'Your browser does not support Web Audio or live microphone capture.',
        'Try using a modern version of Chrome, Edge, Safari, or Firefox over HTTPS or localhost.'
      );
    }

    // Ensure clean state before starting
    await this.stop();

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });
    } catch (err) {
      // Fallback to basic audio constraints if advanced constraints are rejected
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      } catch (fallbackErr) {
        throw this.mapMediaError(fallbackErr ?? err);
      }
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const analyser = ctx.createAnalyser();
      analyser.fftSize = settings.fftSize;
      analyser.smoothingTimeConstant = clamp(settings.smoothing, 0.05, 0.96);
      analyser.minDecibels = -95;
      analyser.maxDecibels = -15;

      const source = ctx.createMediaStreamSource(stream);
      // Connect source -> analyser ONLY (never to destination to prevent feedback)
      source.connect(analyser);

      this.stream = stream;
      this.audioContext = ctx;
      this.analyser = analyser;
      this.source = source;
      this.analyzerModule.resize(settings.fftSize);
      this.analyzerModule.reset();
      this.isActiveState = true;
      this.isPausedState = false;
    } catch (err) {
      stream.getTracks().forEach((track) => track.stop());
      throw this.createError(
        'context-failed',
        'Unable to initialize the browser audio processor.',
        err instanceof Error ? err.message : undefined
      );
    }
  }

  public async pause(): Promise<void> {
    this.isPausedState = true;
    if (this.audioContext && this.audioContext.state === 'running') {
      try {
        await this.audioContext.suspend();
      } catch {
        // Ignore suspend errors
      }
    }
  }

  public async resume(): Promise<void> {
    this.isPausedState = false;
    if (this.audioContext && this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch {
        // Ignore resume errors
      }
    }
  }

  public async stop(): Promise<void> {
    this.isActiveState = false;
    this.isPausedState = false;

    if (this.source) {
      try {
        this.source.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.source = null;
    }

    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        // Ignore
      }
      this.analyser = null;
    }

    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore
        }
      });
      this.stream = null;
    }

    if (this.audioContext) {
      try {
        if (this.audioContext.state !== 'closed') {
          await this.audioContext.close();
        }
      } catch {
        // Ignore
      }
      this.audioContext = null;
    }

    this.analyzerModule.reset();
  }

  public updateSettings(settings: VisualizerSettings): void {
    if (!this.analyser) return;

    if (this.analyser.fftSize !== settings.fftSize) {
      this.analyser.fftSize = settings.fftSize;
      this.analyzerModule.resize(settings.fftSize);
    }

    this.analyser.smoothingTimeConstant = clamp(settings.smoothing, 0.05, 0.96);
  }

  public analyze(settings: VisualizerSettings, deltaTime: number): AudioAnalysisFrame {
    const sampleRate = this.audioContext?.sampleRate ?? 48000;
    return this.analyzerModule.analyze(
      this.analyser,
      sampleRate,
      settings,
      this.isActiveState,
      this.isPausedState,
      deltaTime
    );
  }

  public get isActive(): boolean {
    return this.isActiveState;
  }

  public get isPaused(): boolean {
    return this.isPausedState;
  }

  private mapMediaError(err: unknown): AudioError {
    if (err instanceof DOMException) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        return this.createError(
          'permission-denied',
          'Microphone access was denied.',
          'Please allow microphone access in your browser site settings and try again.'
        );
      }
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        return this.createError(
          'no-device',
          'No microphone was detected.',
          'Connect a microphone or select an active input device in your system settings.'
        );
      }
      if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        return this.createError(
          'context-failed',
          'Microphone is currently in use by another application.',
          'Close other apps using the microphone and try again.'
        );
      }
    }

    return this.createError(
      'unknown',
      'Could not access the microphone.',
      err instanceof Error ? err.message : 'An unexpected audio error occurred.'
    );
  }

  private createError(type: AudioError['type'], message: string, detail?: string): AudioError {
    return { type, message, detail };
  }
}
