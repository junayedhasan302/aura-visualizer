import { motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import type { FftSizeOption, VisualizerSettings } from '../types/settings';

interface SettingsPanelProps {
  settings: VisualizerSettings;
  onUpdate: <K extends keyof VisualizerSettings>(key: K, value: VisualizerSettings[K]) => void;
  onReset: () => void;
  onClose: () => void;
}

const FFT_OPTIONS: FftSizeOption[] = [512, 1024, 2048, 4096, 8192];

export function SettingsPanel({ settings, onUpdate, onReset, onClose }: SettingsPanelProps) {
  const sliders: Array<{
    key: keyof VisualizerSettings;
    label: string;
    min: number;
    max: number;
    step: number;
    format?: (v: number) => string;
  }> = [
    { key: 'sensitivity', label: 'Audio Sensitivity', min: 0.2, max: 3.0, step: 0.05 },
    { key: 'smoothing', label: 'Frequency Smoothing', min: 0.1, max: 0.95, step: 0.02 },
    { key: 'colorTransitionSpeed', label: 'Color Transition Speed', min: 0.2, max: 3.0, step: 0.05 },
    { key: 'animationSpeed', label: 'Animation Speed', min: 0.2, max: 2.5, step: 0.05 },
    { key: 'particleDensity', label: 'Particle Density', min: 0.1, max: 2.0, step: 0.05 },
    { key: 'brightness', label: 'Background Brightness', min: 0.25, max: 1.8, step: 0.05 },
    { key: 'visualIntensity', label: 'Visual Intensity', min: 0.2, max: 2.0, step: 0.05 },
    { key: 'bassSensitivity', label: 'Bass Sensitivity', min: 0.2, max: 2.5, step: 0.05 },
    { key: 'trebleSensitivity', label: 'Treble Sensitivity', min: 0.2, max: 2.5, step: 0.05 },
  ];

  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="fixed top-4 right-4 bottom-24 z-30 w-[calc(100vw-2rem)] sm:w-80 rounded-2xl bg-black/65 backdrop-blur-2xl border border-white/12 shadow-2xl flex flex-col overflow-hidden"
      aria-label="Visualizer Settings"
    >
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-white/85">
          Advanced Settings
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Close settings"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto aura-scroll p-4 space-y-4">
        {/* FFT Size */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-white/75">FFT Size</span>
            <span className="font-mono text-white/55">{settings.fftSize}</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {FFT_OPTIONS.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => onUpdate('fftSize', size)}
                className={`py-1.5 rounded-lg text-[11px] font-mono transition-colors cursor-pointer ${
                  settings.fftSize === size
                    ? 'bg-white text-black font-medium'
                    : 'bg-white/8 text-white/65 hover:bg-white/15 hover:text-white'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        {/* Sliders */}
        {sliders.map((item) => {
          const val = settings[item.key] as number;
          return (
            <div key={item.key} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor={`setting-${item.key}`} className="text-white/75">
                  {item.label}
                </label>
                <span className="font-mono text-white/55">{val.toFixed(2)}</span>
              </div>
              <input
                id={`setting-${item.key}`}
                type="range"
                min={item.min}
                max={item.max}
                step={item.step}
                value={val}
                onChange={(e) => onUpdate(item.key, parseFloat(e.target.value) as never)}
                className="w-full aura-slider"
              />
            </div>
          );
        })}
      </div>

      <div className="p-3.5 border-t border-white/10">
        <button
          type="button"
          onClick={onReset}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-medium text-white/85 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Settings</span>
        </button>
      </div>
    </motion.aside>
  );
}
