import type { AudioAnalysisFrame, AudioError, AudioSourceType, FilePlaybackState } from '../types/audio';
import type { FftSizeOption, VisualizerSettings } from '../types/settings';
import { clamp } from '../utils/smoothing';
import { FrequencyAnalyzer } from './frequencyAnalyzer';

/**
 * Local-only Web Audio API capture (Microphone, Browser Tab Audio, or Local Audio File)
 * and FFT analysis engine. Never uploads audio outside browser memory.
 */
export class AudioEngine {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | MediaElementAudioSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private stream: MediaStream | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private fileName = '';
  private fileVolume = 0.85;
  private analyzerModule: FrequencyAnalyzer;
  private isPausedState = false;
  private isActiveState = false;
  private activeSourceType: AudioSourceType = 'mic';

  constructor(initialFftSize: FftSizeOption = 2048) {
    this.analyzerModule = new FrequencyAnalyzer(initialFftSize);
  }

  public static isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      Boolean(
        window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      )
    );
  }

  public static isTabCaptureSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getDisplayMedia) &&
      Boolean(
        window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      )
    );
  }

  public async start(
    settings: VisualizerSettings,
    sourceType: AudioSourceType = 'mic',
    onExternalStop?: () => void
  ): Promise<void> {
    if (sourceType === 'tab' && !AudioEngine.isTabCaptureSupported()) {
      throw this.createError(
        'not-supported',
        'Browser tab audio capture is not supported in this browser.',
        'Use Chrome or Edge on desktop to capture audio from another browser tab (e.g. YouTube).'
      );
    }

    if (sourceType === 'mic' && !AudioEngine.isSupported()) {
      throw this.createError(
        'not-supported',
        'Your browser does not support Web Audio or live microphone capture.',
        'Try using a modern version of Chrome, Edge, Safari, or Firefox over HTTPS or localhost.'
      );
    }

    // Ensure clean state before starting
    await this.stop();

    const stream =
      sourceType === 'tab'
        ? await this.captureTabStream()
        : await this.captureMicStream();

    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) {
      stream.getTracks().forEach((track) => track.stop());
      throw this.createError(
        'no-audio-track',
        'No audio track was shared.',
        'In the browser picker, select your YouTube or music tab and make sure "Also share tab audio" is checked.'
      );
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

      // Feed only the audio track(s) into Web Audio so video doesn't interfere
      const audioOnlyStream = new MediaStream(audioTracks);
      const source = ctx.createMediaStreamSource(audioOnlyStream);
      // Connect source -> analyser ONLY (never to destination to prevent echo/feedback)
      source.connect(analyser);

      // Handle user clicking browser's "Stop sharing" button or closing the captured tab
      audioTracks[0].addEventListener('ended', () => {
        if (this.stream === stream) {
          void this.stop().then(() => {
            onExternalStop?.();
          });
        }
      });

      this.stream = stream;
      this.audioContext = ctx;
      this.analyser = analyser;
      this.source = source;
      this.activeSourceType = sourceType;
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

  private async captureMicStream(): Promise<MediaStream> {
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });
    } catch (err) {
      try {
        return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      } catch (fallbackErr) {
        throw this.mapMediaError(fallbackErr ?? err, 'mic');
      }
    }
  }

  private async captureTabStream(): Promise<MediaStream> {
    try {
      // Request minimal video (required by getDisplayMedia spec) + high-fidelity tab audio
      return await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1 },
          height: { ideal: 1 },
          frameRate: { ideal: 1 },
        },
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
    } catch (err) {
      throw this.mapMediaError(err, 'tab');
    }
  }

  public async startFile(
    file: File,
    settings: VisualizerSettings,
    onEnded?: () => void
  ): Promise<void> {
    await this.stop();

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const url = URL.createObjectURL(file);
      const audioEl = new Audio();
      audioEl.src = url;
      audioEl.crossOrigin = 'anonymous';
      audioEl.preload = 'auto';

      const analyser = ctx.createAnalyser();
      analyser.fftSize = settings.fftSize;
      analyser.smoothingTimeConstant = clamp(settings.smoothing, 0.05, 0.96);
      analyser.minDecibels = -95;
      analyser.maxDecibels = -15;

      const gain = ctx.createGain();
      gain.gain.value = this.fileVolume;

      const source = ctx.createMediaElementSource(audioEl);
      source.connect(gain);
      gain.connect(analyser);
      analyser.connect(ctx.destination);

      audioEl.addEventListener('ended', () => {
        onEnded?.();
      });

      await audioEl.play();

      this.audioContext = ctx;
      this.analyser = analyser;
      this.source = source;
      this.gainNode = gain;
      this.audioElement = audioEl;
      this.objectUrl = url;
      this.fileName = file.name;
      this.activeSourceType = 'file';
      this.analyzerModule.resize(settings.fftSize);
      this.analyzerModule.reset();
      this.isActiveState = true;
      this.isPausedState = false;
    } catch (err) {
      await this.stop();
      throw this.createError(
        'context-failed',
        'Unable to play this audio file.',
        err instanceof Error ? err.message : 'Ensure the file is a valid MP3, WAV, OGG, or FLAC track.'
      );
    }
  }

  public seekFile(timeSec: number): void {
    if (this.audioElement && Number.isFinite(timeSec)) {
      this.audioElement.currentTime = clamp(timeSec, 0, this.audioElement.duration || 0);
    }
  }

  public setFileVolume(vol: number): void {
    this.fileVolume = clamp(vol, 0, 1);
    if (this.gainNode) {
      this.gainNode.gain.value = this.fileVolume;
    }
  }

  public getFilePlaybackState(): FilePlaybackState | null {
    if (this.activeSourceType !== 'file' || !this.audioElement) return null;
    return {
      fileName: this.fileName,
      currentTime: this.audioElement.currentTime || 0,
      duration: Number.isFinite(this.audioElement.duration) ? this.audioElement.duration : 0,
      isPlaying: !this.audioElement.paused && !this.audioElement.ended,
      volume: this.fileVolume,
    };
  }

  public async pause(): Promise<void> {
    this.isPausedState = true;
    if (this.audioElement && !this.audioElement.paused) {
      this.audioElement.pause();
    }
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
    if (this.audioElement && this.audioElement.paused) {
      try {
        await this.audioElement.play();
      } catch {
        // Ignore play errors
      }
    }
  }

  public async stop(): Promise<void> {
    this.isActiveState = false;
    this.isPausedState = false;

    if (this.audioElement) {
      try {
        this.audioElement.pause();
        this.audioElement.src = '';
      } catch {
        // Ignore
      }
      this.audioElement = null;
    }

    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.fileName = '';

    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {
        // Ignore
      }
      this.gainNode = null;
    }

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

  public get sourceType(): AudioSourceType {
    return this.activeSourceType;
  }

  private mapMediaError(err: unknown, sourceType: AudioSourceType): AudioError {
    if (err instanceof DOMException) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || err.name === 'AbortError') {
        if (sourceType === 'tab') {
          return this.createError(
            'permission-denied',
            'Tab audio sharing was cancelled or denied.',
            'Click "Listen to Browser Tab", choose your YouTube/music tab, and click Share.'
          );
        }
        return this.createError(
          'permission-denied',
          'Microphone access was denied.',
          'Please allow microphone access in your browser site settings and try again.'
        );
      }
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        return this.createError(
          'no-device',
          sourceType === 'tab' ? 'No shareable audio source was found.' : 'No microphone was detected.',
          sourceType === 'tab'
            ? 'Open a tab playing audio (like YouTube) and try again.'
            : 'Connect a microphone or select an active input device in your system settings.'
        );
      }
      if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        return this.createError(
          'context-failed',
          'Audio source is currently unavailable or in use.',
          'Close other apps blocking the audio device and try again.'
        );
      }
    }

    return this.createError(
      'unknown',
      sourceType === 'tab' ? 'Could not capture browser tab audio.' : 'Could not access the microphone.',
      err instanceof Error ? err.message : 'An unexpected audio error occurred.'
    );
  }

  private createError(type: AudioError['type'], message: string, detail?: string): AudioError {
    return { type, message, detail };
  }
}
