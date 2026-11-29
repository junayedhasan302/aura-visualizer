import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine } from '../services/audioEngine';
import type {
  AudioAnalysisFrame,
  AudioError,
  AudioSourceType,
  AudioStatus,
  FilePlaybackState,
} from '../types/audio';
import type { VisualizerSettings } from '../types/settings';

export interface UseAudioAnalyzerResult {
  status: AudioStatus;
  sourceType: AudioSourceType;
  error: AudioError | null;
  isSupported: boolean;
  isTabSupported: boolean;
  fileState: FilePlaybackState | null;
  start: (source?: AudioSourceType) => Promise<void>;
  startFile: (file: File) => Promise<void>;
  seekFile: (timeSec: number) => void;
  setFileVolume: (vol: number) => void;
  stop: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  analyze: (settings: VisualizerSettings, deltaTime: number) => AudioAnalysisFrame;
}

export function useAudioAnalyzer(settings: VisualizerSettings): UseAudioAnalyzerResult {
  const [status, setStatus] = useState<AudioStatus>('idle');
  const [sourceType, setSourceType] = useState<AudioSourceType>('tab');
  const [error, setError] = useState<AudioError | null>(null);
  const [fileState, setFileState] = useState<FilePlaybackState | null>(null);
  const [isSupported] = useState<boolean>(() => AudioEngine.isSupported());
  const [isTabSupported] = useState<boolean>(() => AudioEngine.isTabCaptureSupported());

  const engineRef = useRef<AudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new AudioEngine(settings.fftSize);
  }

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  // Poll file playback progress lightly (4 Hz) only when playing a local file
  useEffect(() => {
    if (sourceType !== 'file' || (status !== 'active' && status !== 'paused')) {
      setFileState(null);
      return;
    }
    const id = window.setInterval(() => {
      setFileState(engineRef.current?.getFilePlaybackState() ?? null);
    }, 250);
    return () => window.clearInterval(id);
  }, [sourceType, status]);

  useEffect(() => {
    const cleanup = () => {
      void engineRef.current?.stop();
    };
    window.addEventListener('pagehide', cleanup);
    window.addEventListener('beforeunload', cleanup);
    return () => {
      window.removeEventListener('pagehide', cleanup);
      window.removeEventListener('beforeunload', cleanup);
      cleanup();
    };
  }, []);

  const start = useCallback(async (requestedSource: AudioSourceType = 'mic') => {
    const engine = engineRef.current;
    if (!engine || requestedSource === 'file') return;

    setError(null);
    setSourceType(requestedSource);
    setStatus('requesting');

    try {
      await engine.start(settingsRef.current, requestedSource, () => {
        setStatus('idle');
      });
      setStatus('active');
    } catch (err) {
      const audioErr = err as AudioError;
      setError({
        type: audioErr?.type ?? 'unknown',
        message: audioErr?.message ?? 'Unable to start audio capture.',
        detail: audioErr?.detail,
      });
      setStatus('error');
    }
  }, []);

  const startFile = useCallback(async (file: File) => {
    const engine = engineRef.current;
    if (!engine) return;

    setError(null);
    setSourceType('file');
    setStatus('requesting');

    try {
      await engine.startFile(file, settingsRef.current, () => {
        setStatus('paused');
      });
      setFileState(engine.getFilePlaybackState());
      setStatus('active');
    } catch (err) {
      const audioErr = err as AudioError;
      setError({
        type: audioErr?.type ?? 'unknown',
        message: audioErr?.message ?? 'Unable to play audio file.',
        detail: audioErr?.detail,
      });
      setStatus('error');
    }
  }, []);

  const seekFile = useCallback((timeSec: number) => {
    engineRef.current?.seekFile(timeSec);
    setFileState(engineRef.current?.getFilePlaybackState() ?? null);
  }, []);

  const setFileVolume = useCallback((vol: number) => {
    engineRef.current?.setFileVolume(vol);
    setFileState(engineRef.current?.getFilePlaybackState() ?? null);
  }, []);

  const stop = useCallback(async () => {
    await engineRef.current?.stop();
    setFileState(null);
    setError(null);
    setStatus('idle');
  }, []);

  const pause = useCallback(async () => {
    await engineRef.current?.pause();
    setStatus('paused');
  }, []);

  const resume = useCallback(async () => {
    await engineRef.current?.resume();
    setStatus('active');
  }, []);

  const analyze = useCallback((currentSettings: VisualizerSettings, deltaTime: number) => {
    return engineRef.current!.analyze(currentSettings, deltaTime);
  }, []);

  return {
    status,
    sourceType,
    error,
    isSupported,
    isTabSupported,
    fileState,
    start,
    startFile,
    seekFile,
    setFileVolume,
    stop,
    pause,
    resume,
    analyze,
  };
}
