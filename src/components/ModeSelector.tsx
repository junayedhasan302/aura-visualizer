import type { VisualizerMode } from '../types/visualizer';
import { VISUALIZER_MODES } from '../visualizers';

interface ModeSelectorProps {
  mode: VisualizerMode;
  onChange: (mode: VisualizerMode) => void;
}

export function ModeSelector({ mode, onChange }: ModeSelectorProps) {
  return (
    <div
      className="flex items-center gap-1 overflow-x-auto max-w-full py-0.5 px-0.5 no-scrollbar"
      role="tablist"
      aria-label="Visualization modes"
    >
      {VISUALIZER_MODES.map((item) => {
        const active = item.id === mode;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            title={item.tagline}
            onClick={() => onChange(item.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium tracking-wide whitespace-nowrap transition-all duration-200 cursor-pointer ${
              active
                ? 'bg-white text-black shadow-[0_0_16px_rgba(255,255,255,0.28)]'
                : 'text-white/65 hover:text-white hover:bg-white/10'
            }`}
          >
            {item.name}
          </button>
        );
      })}
    </div>
  );
}
