import { motion } from 'framer-motion';
import { BookmarkPlus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  deleteCustomPreset,
  loadAllPresets,
  saveCustomPreset,
  type AuraPreset,
} from '../presets/PresetManager';
import type { FftSizeOption, VisualizerSettings } from '../types/settings';
import type { VisualizerMode } from '../types/visualizer';
import { vocabularyDB, type VocabularyCategory } from '../typography/VocabularyDatabase';

interface SettingsPanelProps {
  mode: VisualizerMode;
  settings: VisualizerSettings;
  onUpdate: <K extends keyof VisualizerSettings>(key: K, value: VisualizerSettings[K]) => void;
  onApplyPreset: (preset: AuraPreset) => void;
  onReset: () => void;
  onClose: () => void;
}

const FFT_OPTIONS: FftSizeOption[] = [512, 1024, 2048, 4096, 8192];

const VOCAB_CATEGORIES: Array<{ id: VocabularyCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'emotions', label: 'Emotions' },
  { id: 'dreams', label: 'Dreams' },
  { id: 'universe', label: 'Universe' },
  { id: 'music', label: 'Music' },
  { id: 'nature', label: 'Nature' },
  { id: 'art', label: 'Art' },
  { id: 'philosophy', label: 'Philosophy' },
  { id: 'love', label: 'Love' },
  { id: 'energy', label: 'Energy' },
  { id: 'science', label: 'Science' },
  { id: 'custom', label: 'Custom' },
];

export function SettingsPanel({
  mode,
  settings,
  onUpdate,
  onApplyPreset,
  onReset,
  onClose,
}: SettingsPanelProps) {
  const [presets, setPresets] = useState<AuraPreset[]>(() => loadAllPresets());
  const [presetName, setPresetName] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const vocabInputRef = useRef<HTMLInputElement | null>(null);

  const sliders: Array<{
    key: keyof VisualizerSettings;
    label: string;
    min: number;
    max: number;
    step: number;
  }> = [
    { key: 'sensitivity', label: 'Audio Sensitivity', min: 0.2, max: 3.0, step: 0.05 },
    { key: 'smoothing', label: 'Frequency Smoothing', min: 0.1, max: 0.95, step: 0.02 },
    { key: 'colorTransitionSpeed', label: 'Color Transition Speed', min: 0.2, max: 3.0, step: 0.05 },
    { key: 'animationSpeed', label: 'Animation Speed', min: 0.2, max: 2.5, step: 0.05 },
    { key: 'particleDensity', label: 'Particle & Word Density', min: 0.1, max: 2.0, step: 0.05 },
    { key: 'brightness', label: 'Background Brightness', min: 0.25, max: 1.8, step: 0.05 },
    { key: 'visualIntensity', label: 'Visual Intensity', min: 0.2, max: 2.0, step: 0.05 },
    { key: 'bassSensitivity', label: 'Bass Sensitivity', min: 0.2, max: 2.5, step: 0.05 },
    { key: 'trebleSensitivity', label: 'Treble Sensitivity', min: 0.2, max: 2.5, step: 0.05 },
    { key: 'fluidScale', label: 'Shader Fluid Scale', min: 0.5, max: 3.0, step: 0.05 },
    { key: 'cloudDensity', label: 'Shader Cloud Density', min: 0.3, max: 2.2, step: 0.05 },
    { key: 'vignette', label: 'Post-FX Vignette', min: 0, max: 1.0, step: 0.05 },
  ];

  const handleSavePreset = () => {
    const next = saveCustomPreset(presetName, mode, settings);
    setPresets(next);
    setPresetName('');
  };

  const handleVocabUpload = async (file: File) => {
    try {
      const text = await file.text();
      const count = await vocabularyDB.importFromText(text);
      onUpdate('vocabCategory', 'custom');
      setImportStatus(`Imported ${count.toLocaleString()} words`);
    } catch {
      setImportStatus('Invalid vocabulary file');
    }
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="fixed top-4 right-4 bottom-24 z-30 w-[calc(100vw-2rem)] sm:w-84 rounded-2xl bg-black/70 backdrop-blur-2xl border border-white/12 shadow-2xl flex flex-col overflow-hidden"
      aria-label="Visualizer Settings"
    >
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-white/85">
          Studio Settings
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

      <div className="flex-1 overflow-y-auto aura-scroll p-4 space-y-5">
        {/* Presets */}
        <div className="space-y-2 pb-3 border-b border-white/10">
          <div className="text-[11px] uppercase tracking-wider text-white/55">Presets</div>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <div key={p.id} className="inline-flex items-center rounded-lg bg-white/8 overflow-hidden">
                <button
                  type="button"
                  onClick={() => onApplyPreset(p)}
                  className="px-2.5 py-1 text-[11px] text-white/85 hover:bg-white/15 transition-colors cursor-pointer"
                >
                  {p.name}
                </button>
                {!p.builtIn && (
                  <button
                    type="button"
                    onClick={() => setPresets(deleteCustomPreset(p.id))}
                    className="px-1.5 py-1 text-white/45 hover:text-red-300 hover:bg-white/10 transition-colors cursor-pointer"
                    title="Delete preset"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="flex gap-1.5 pt-1">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Save current as…"
              className="flex-1 bg-white/8 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-white/35 outline-none focus:border-white/30"
            />
            <button
              type="button"
              onClick={handleSavePreset}
              className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </div>

        {/* Kinetic Typography Vocabulary */}
        <div className="space-y-2 pb-3 border-b border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-white/55">
              Kinetic Words ({vocabularyDB.getTotalCount().toLocaleString()})
            </span>
            <button
              type="button"
              onClick={() => vocabInputRef.current?.click()}
              className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:text-cyan-200 cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              <span>Import TXT/CSV</span>
            </button>
            <input
              ref={vocabInputRef}
              type="file"
              accept=".txt,.csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleVocabUpload(file);
                e.target.value = '';
              }}
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {VOCAB_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  vocabularyDB.setCategory(cat.id);
                  onUpdate('vocabCategory', cat.id);
                }}
                className={`px-2 py-1 rounded-md text-[10px] transition-colors cursor-pointer ${
                  settings.vocabCategory === cat.id
                    ? 'bg-white text-black font-medium'
                    : 'bg-white/8 text-white/65 hover:bg-white/15'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          {importStatus && <p className="text-[10px] text-emerald-300">{importStatus}</p>}
        </div>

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

        {/* Mirror Post-FX Toggle */}
        <label className="flex items-center justify-between text-xs text-white/80 cursor-pointer">
          <span>Post-FX Mirror Symmetry</span>
          <input
            type="checkbox"
            checked={settings.mirrorMode}
            onChange={(e) => onUpdate('mirrorMode', e.target.checked)}
            className="accent-white w-4 h-4 cursor-pointer"
          />
        </label>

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
