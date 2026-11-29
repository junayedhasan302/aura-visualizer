import { motion } from 'framer-motion';
import {
  Activity,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorPlay,
  Pause,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import type { AudioSourceType, AudioStatus } from '../types/audio';
import type { VisualizerSettings } from '../types/settings';
import type { VisualizerMode } from '../types/visualizer';
import { ModeSelector } from './ModeSelector';

interface ControlPanelProps {
  status: AudioStatus;
  sourceType: AudioSourceType;
  mode: VisualizerMode;
  settings: VisualizerSettings;
  isFullscreen: boolean;
  isFullscreenSupported: boolean;
  isSettingsOpen: boolean;
  isIdleHidden: boolean;
  onModeChange: (mode: VisualizerMode) => void;
  onStart: () => void;
  onStop: () => void;
  onPause: () => void;
  onResume: () => void;
  onUpdateSetting: <K extends keyof VisualizerSettings>(
    key: K,
    value: VisualizerSettings[K]
  ) => void;
  onToggleFullscreen: () => void;
  onToggleSettings: () => void;
}

export function ControlPanel({
  status,
  sourceType,
  mode,
  settings,
  isFullscreen,
  isFullscreenSupported,
  isSettingsOpen,
  isIdleHidden,
  onModeChange,
  onStart,
  onStop,
  onPause,
  onResume,
  onUpdateSetting,
  onToggleFullscreen,
  onToggleSettings,
}: ControlPanelProps) {
  const isListening = status === 'active' || status === 'paused';
  const isPaused = status === 'paused';
  const hideCompletely = isFullscreen && isIdleHidden && !isSettingsOpen;

  return (
    <>
      {hideCompletely && isFullscreenSupported && (
        <button
          type="button"
          onClick={onToggleFullscreen}
          title="Exit Fullscreen (F)"
          aria-label="Exit Fullscreen"
          className="fixed bottom-4 right-4 z-40 p-2.5 rounded-full bg-black/30 hover:bg-black/65 backdrop-blur-md border border-white/15 text-white/45 hover:text-white transition-all duration-200 cursor-pointer"
        >
          <Minimize2 className="w-4 h-4" />
        </button>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{
          opacity: hideCompletely ? 0 : isIdleHidden && !isSettingsOpen ? 0.18 : 1,
          y: hideCompletely ? 16 : 0,
        }}
        whileHover={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100vw-1.5rem)] max-w-4xl rounded-3xl bg-black/50 backdrop-blur-2xl border border-white/12 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_12px_48px_rgba(0,0,0,0.55)] ${
          hideCompletely ? 'pointer-events-none' : ''
        }`}
      >
      <div className="flex flex-col gap-2.5">
        {/* Top row: Mode selector + Action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ModeSelector mode={mode} onChange={onModeChange} />

          <div className="flex items-center gap-1.5 ml-auto">
            {isListening ? (
              <>
                <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[11px] text-emerald-200">
                  {sourceType === 'tab' ? (
                    <MonitorPlay className="w-3 h-3" />
                  ) : (
                    <Mic className="w-3 h-3" />
                  )}
                  <span>{sourceType === 'tab' ? 'Tab Audio' : 'Mic'}</span>
                </span>

                <button
                  type="button"
                  onClick={isPaused ? onResume : onPause}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer"
                  title={isPaused ? 'Resume visualizer' : 'Pause visualizer'}
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
                </button>

                <button
                  type="button"
                  onClick={onStop}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-500/20 hover:bg-red-500/35 border border-red-400/25 text-xs font-medium text-red-100 transition-colors cursor-pointer"
                  title="Stop microphone"
                >
                  <MicOff className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Stop</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onStart}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-black text-xs font-medium hover:bg-white/90 transition-colors cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Start</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onUpdateSetting('showStats', !settings.showStats)}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                settings.showStats
                  ? 'bg-white text-black'
                  : 'bg-white/8 text-white/70 hover:text-white hover:bg-white/15'
              }`}
              title="Toggle audio telemetry"
              aria-label="Toggle audio telemetry"
            >
              <Activity className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleSettings}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                isSettingsOpen
                  ? 'bg-white text-black'
                  : 'bg-white/8 text-white/70 hover:text-white hover:bg-white/15'
              }`}
              title="Advanced settings"
              aria-label="Advanced settings"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            {isFullscreenSupported && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors cursor-pointer text-xs font-medium ${
                  isFullscreen
                    ? 'bg-white text-black'
                    : 'bg-white/10 text-white/85 hover:text-white hover:bg-white/18'
                }`}
                title={isFullscreen ? 'Exit fullscreen (F)' : 'True Fullscreen (F)'}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom row: Quick tactile sliders */}
        <div className="grid grid-cols-3 gap-3 sm:gap-5 pt-1 border-t border-white/8">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-wider text-white/50 shrink-0">
              Sens
            </span>
            <input
              type="range"
              min={0.2}
              max={3.0}
              step={0.05}
              value={settings.sensitivity}
              onChange={(e) => onUpdateSetting('sensitivity', parseFloat(e.target.value))}
              className="w-full aura-slider"
              aria-label="Sensitivity"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-wider text-white/50 shrink-0">
              Bright
            </span>
            <input
              type="range"
              min={0.25}
              max={1.8}
              step={0.05}
              value={settings.brightness}
              onChange={(e) => onUpdateSetting('brightness', parseFloat(e.target.value))}
              className="w-full aura-slider"
              aria-label="Brightness"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-wider text-white/50 shrink-0">
              Color
            </span>
            <input
              type="range"
              min={0.2}
              max={2.0}
              step={0.05}
              value={settings.visualIntensity}
              onChange={(e) => onUpdateSetting('visualIntensity', parseFloat(e.target.value))}
              className="w-full aura-slider"
              aria-label="Color intensity"
            />
          </div>
        </div>
      </div>
      </motion.div>
    </>
  );
}
