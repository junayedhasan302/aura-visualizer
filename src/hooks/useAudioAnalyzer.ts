import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine } from '../services/audioEngine';
import type { AudioAnalysisFrame, AudioError, AudioStatus } from '../types/audio';
import type { VisualizerSettings } from '../types/settings';

export interface UseAudioAnalyzerResult {
  status: AudioStatus;
  error: AudioError | null;
  isSupported: boolean;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  analyze: (settings: VisualizerSettings, deltaTime: number) => AudioAnalysisFrame;
}

export function useAudioAnalyzer(settings: VisualizerSettings): UseAudioAnalyzerResult {
  const [status, setStatus] = useState<AudioStatus>('idle');
  const [error, setError] = useState<AudioError | null>(null);
  const [isSupported] = useState<boolean>(() => AudioEngine.isSupported());

  const engineRef = useRef<AudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new AudioEngine(settings.fftSize);
  }

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Apply real-time FFT / smoothing changes without restarting the mic stream
  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  // Ensure microphone tracks and AudioContext are released when leaving the page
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

  const start = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;

    setError(null);
    setStatus('requesting');

    try {
      await engine.start(settingsRef.current);
      setStatus('active');
    } catch (err) {
      const audioErr = err as AudioError;
      setError({
        type: audioErr?.type ?? 'unknown',
        message: audioErr?.message ?? 'Unable to start microphone capture.',
        detail: audioErr?.detail,
      });
      setStatus('error');
    }
  }, []);

  const stop = useCallback(async () => {
    await engineRef.current?.stop();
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
    error,
    isSupported,
    start,
    stop,
    pause,
    resume,
    analyze,
  };
}
