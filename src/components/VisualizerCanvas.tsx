import { useEffect, useRef } from 'react';
import { ColorEngine } from '../services/colorEngine';
import type { AudioAnalysisFrame } from '../types/audio';
import type { VisualizerSettings } from '../types/settings';
import type { VisualizerContext, VisualizerMode } from '../types/visualizer';
import { detectDeviceProfile, PerformanceMonitor } from '../utils/performance';
import { createVisualizerRegistry } from '../visualizers';

export interface AudioStatsSnapshot {
  pitchHz: number;
  pitchNote: string | null;
  pitchConfidence: number;
  bass: number;
  mid: number;
  treble: number;
  intensity: number;
  fps: number;
}

interface VisualizerCanvasProps {
  mode: VisualizerMode;
  settings: VisualizerSettings;
  analyzeAudio: (settings: VisualizerSettings, deltaTime: number) => AudioAnalysisFrame;
  onStatsUpdate?: (stats: AudioStatsSnapshot) => void;
}

export function VisualizerCanvas({
  mode,
  settings,
  analyzeAudio,
  onStatsUpdate,
}: VisualizerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<VisualizerMode>(mode);
  const prevModeRef = useRef<VisualizerMode | null>(null);
  const transitionRef = useRef<number>(1);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const analyzeRef = useRef(analyzeAudio);
  analyzeRef.current = analyzeAudio;

  const statsCbRef = useRef(onStatsUpdate);
  statsCbRef.current = onStatsUpdate;

  // Trigger smooth cross-fade when mode changes
  useEffect(() => {
    if (modeRef.current !== mode) {
      prevModeRef.current = modeRef.current;
      modeRef.current = mode;
      transitionRef.current = 0;
    }
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const deviceProfile = detectDeviceProfile();
    const perfMonitor = new PerformanceMonitor(deviceProfile.baseQuality);
    const colorEngine = new ColorEngine();
    const registry = createVisualizerRegistry();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, deviceProfile.maxDpr);

    const applySize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, deviceProfile.maxDpr);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      for (const renderer of Object.values(registry)) {
        renderer.resize?.(width, height, perfMonitor.qualityScale);
      }
    };

    for (const renderer of Object.values(registry)) {
      renderer.init?.(width, height, perfMonitor.qualityScale);
    }
    applySize();

    window.addEventListener('resize', applySize);

    let rafId = 0;
    let lastTime = performance.now();
    let motionTime = 0;
    let lastStatsEmit = 0;
    let disposed = false;

    const renderLoop = (now: number) => {
      if (disposed) return;

      const deltaMs = Math.min(50, Math.max(1, now - lastTime));
      const rawDeltaTime = deltaMs / 1000;
      lastTime = now;

      const qualityScale = perfMonitor.recordFrame(deltaMs);
      const currentSettings = settingsRef.current;
      const audio = analyzeRef.current(currentSettings, rawDeltaTime);
      const activeMode = modeRef.current;

      // Freeze motion when active audio source (e.g. YouTube tab) is silent/paused;
      // keep gentle ambient motion on Start Screen before listening begins.
      const motionScale = audio.isActive ? audio.playbackActivity : 0.65;
      const effectiveDelta = rawDeltaTime * motionScale;
      motionTime += effectiveDelta;

      const palette = colorEngine.update(
        audio,
        currentSettings,
        activeMode,
        motionTime,
        rawDeltaTime
      );

      const renderContext: VisualizerContext = {
        ctx,
        width,
        height,
        dpr,
        time: motionTime,
        deltaTime: effectiveDelta,
        audio,
        palette,
        settings: currentSettings,
        qualityScale,
      };

      // Smooth cross-fade between previous and active visualizer modes
      if (transitionRef.current < 1 && prevModeRef.current) {
        transitionRef.current = Math.min(1, transitionRef.current + rawDeltaTime * 1.65);
        const prevRenderer = registry[prevModeRef.current];
        const nextRenderer = registry[activeMode];
        prevRenderer.render(renderContext, 1 - transitionRef.current);
        nextRenderer.render(renderContext, transitionRef.current);
        if (transitionRef.current >= 1) {
          prevModeRef.current = null;
        }
      } else {
        registry[activeMode].render(renderContext, 1);
      }

      // Optional Post-Processing: Mirror Effect & Cinematic Vignette
      if (currentSettings.mirrorMode) {
        ctx.save();
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(
          canvas,
          0,
          0,
          Math.floor(canvas.width * 0.5),
          canvas.height,
          0,
          0,
          width * 0.5,
          height
        );
        ctx.restore();
      }

      if (currentSettings.vignette > 0.02) {
        const vig = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.25,
          width * 0.5,
          height * 0.5,
          Math.hypot(width, height) * 0.55
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, `rgba(0,0,0,${(currentSettings.vignette * 0.85).toFixed(3)})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
      }

      // Throttled stats update (~12 Hz) only when stats HUD is visible
      if (currentSettings.showStats && statsCbRef.current && now - lastStatsEmit > 85) {
        lastStatsEmit = now;
        statsCbRef.current({
          pitchHz: audio.pitch.frequency,
          pitchNote: audio.pitch.note,
          pitchConfidence: audio.pitch.confidence,
          bass: audio.bands.bass,
          mid: audio.bands.mid,
          treble: audio.bands.treble,
          intensity: audio.intensity,
          fps: perfMonitor.fps,
        });
      }

      rafId = window.requestAnimationFrame(renderLoop);
    };

    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', applySize);
      for (const renderer of Object.values(registry)) {
        renderer.dispose?.();
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 block w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}
