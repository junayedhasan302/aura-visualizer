import { AnimatePresence } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { AudioStats } from './components/AudioStats';
import { ControlPanel } from './components/ControlPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { StartScreen } from './components/StartScreen';
import { VisualizerCanvas, type AudioStatsSnapshot } from './components/VisualizerCanvas';
import { useAudioAnalyzer } from './hooks/useAudioAnalyzer';
import { useFullscreen } from './hooks/useFullscreen';
import { DEFAULT_SETTINGS, type VisualizerSettings } from './types/settings';
import type { VisualizerMode } from './types/visualizer';
import { VISUALIZER_MODES } from './visualizers';

const INITIAL_STATS: AudioStatsSnapshot = {
  pitchHz: 0,
  pitchNote: null,
  pitchConfidence: 0,
  bass: 0,
  mid: 0,
  treble: 0,
  intensity: 0,
  fps: 60,
};

export function App() {
  const [mode, setMode] = useState<VisualizerMode>('aurora');
  const [settings, setSettings] = useState<VisualizerSettings>(DEFAULT_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [stats, setStats] = useState<AudioStatsSnapshot>(INITIAL_STATS);
  const [isIdleHidden, setIsIdleHidden] = useState(false);

  const {
    status,
    sourceType,
    error,
    isSupported,
    isTabSupported,
    start,
    stop,
    pause,
    resume,
    analyze,
  } = useAudioAnalyzer(settings);
  const { isFullscreen, isSupported: isFullscreenSupported, toggleFullscreen } = useFullscreen();

  const showStartScreen = status === 'idle' || status === 'requesting' || status === 'error';

  const handleUpdateSetting = useCallback(
    <K extends keyof VisualizerSettings>(key: K, value: VisualizerSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleResetSettings = useCallback(() => {
    setSettings((prev) => ({ ...DEFAULT_SETTINGS, showStats: prev.showStats }));
  }, []);

  // Auto-dim/hide floating dock after 3.5s of pointer inactivity & handle keyboard shortcuts
  useEffect(() => {
    if (showStartScreen) {
      setIsIdleHidden(false);
      return;
    }

    let timeoutId = window.setTimeout(() => setIsIdleHidden(true), 3500);
    const wake = () => {
      setIsIdleHidden(false);
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => setIsIdleHidden(true), 3500);
    };

    const handleKey = (e: KeyboardEvent) => {
      wake();
      if (e.key === 'f' || e.key === 'F') {
        void toggleFullscreen();
      } else if (e.key === 'ArrowRight') {
        setMode((prev) => {
          const idx = VISUALIZER_MODES.findIndex((m) => m.id === prev);
          return VISUALIZER_MODES[(idx + 1) % VISUALIZER_MODES.length].id;
        });
      } else if (e.key === 'ArrowLeft') {
        setMode((prev) => {
          const idx = VISUALIZER_MODES.findIndex((m) => m.id === prev);
          return VISUALIZER_MODES[(idx - 1 + VISUALIZER_MODES.length) % VISUALIZER_MODES.length].id;
        });
      }
    };

    window.addEventListener('pointermove', wake, { passive: true });
    window.addEventListener('touchstart', wake, { passive: true });
    window.addEventListener('keydown', handleKey);

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener('pointermove', wake);
      window.removeEventListener('touchstart', wake);
      window.removeEventListener('keydown', handleKey);
    };
  }, [showStartScreen, toggleFullscreen]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#030306]">
      {/* Full-screen live Canvas visualization (also powers ambient idle backdrop) */}
      <VisualizerCanvas
        mode={mode}
        settings={settings}
        analyzeAudio={analyze}
        onStatsUpdate={setStats}
      />

      <AnimatePresence>
        {showStartScreen && (
          <StartScreen
            status={status}
            sourceType={sourceType}
            error={error}
            isSupported={isSupported}
            isTabSupported={isTabSupported}
            onStart={(source) => void start(source)}
          />
        )}
      </AnimatePresence>

      {!showStartScreen && (
        <>
          <AnimatePresence>
            {settings.showStats && <AudioStats stats={stats} />}
          </AnimatePresence>

          <AnimatePresence>
            {isSettingsOpen && (
              <SettingsPanel
                settings={settings}
                onUpdate={handleUpdateSetting}
                onReset={handleResetSettings}
                onClose={() => setIsSettingsOpen(false)}
              />
            )}
          </AnimatePresence>

          <ControlPanel
            status={status}
            sourceType={sourceType}
            mode={mode}
            settings={settings}
            isFullscreen={isFullscreen}
            isFullscreenSupported={isFullscreenSupported}
            isSettingsOpen={isSettingsOpen}
            isIdleHidden={isIdleHidden}
            onModeChange={setMode}
            onStart={() => void start(sourceType)}
            onStop={() => {
              setIsSettingsOpen(false);
              void stop();
            }}
            onPause={() => void pause()}
            onResume={() => void resume()}
            onUpdateSetting={handleUpdateSetting}
            onToggleFullscreen={() => void toggleFullscreen()}
            onToggleSettings={() => setIsSettingsOpen((v) => !v)}
          />
        </>
      )}
    </main>
  );
}

export default App;
