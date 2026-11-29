import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react';
import { useRef, useState } from 'react';
import type { VisualizerMode } from '../types/visualizer';
import { VISUALIZER_MODES } from '../visualizers';

interface ModeSelectorProps {
  mode: VisualizerMode;
  onChange: (mode: VisualizerMode) => void;
}

export function ModeSelector({ mode, onChange }: ModeSelectorProps) {
  const [isGridOpen, setIsGridOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const currentIdx = VISUALIZER_MODES.findIndex((m) => m.id === mode);

  const cycleMode = (dir: -1 | 1) => {
    const nextIdx = (currentIdx + dir + VISUALIZER_MODES.length) % VISUALIZER_MODES.length;
    onChange(VISUALIZER_MODES[nextIdx].id);
  };

  return (
    <div className="relative flex items-center gap-1 min-w-0 flex-1">
      <button
        type="button"
        onClick={() => cycleMode(-1)}
        className="p-1.5 rounded-full bg-white/8 text-white/70 hover:text-white hover:bg-white/15 transition-colors shrink-0 cursor-pointer"
        title="Previous visualization (←)"
        aria-label="Previous visualization"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
      </button>

      <div
        ref={scrollRef}
        className="flex items-center gap-1 overflow-x-auto max-w-full py-0.5 px-0.5 aura-scroll"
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium tracking-wide whitespace-nowrap transition-all duration-200 cursor-pointer ${
                active
                  ? 'bg-white text-black shadow-[0_0_16px_rgba(255,255,255,0.28)]'
                  : 'text-white/65 hover:text-white hover:bg-white/10'
              }`}
            >
              <span>{item.name}</span>
              {item.isNew && (
                <span
                  className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded-full leading-tight ${
                    active ? 'bg-black/15 text-black' : 'bg-cyan-400/20 text-cyan-300'
                  }`}
                >
                  NEW
                </span>
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => cycleMode(1)}
        className="p-1.5 rounded-full bg-white/8 text-white/70 hover:text-white hover:bg-white/15 transition-colors shrink-0 cursor-pointer"
        title="Next visualization (→)"
        aria-label="Next visualization"
      >
        <ChevronRight className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={() => setIsGridOpen((v) => !v)}
        className={`p-1.5 rounded-full transition-colors shrink-0 cursor-pointer ${
          isGridOpen
            ? 'bg-white text-black'
            : 'bg-white/8 text-white/70 hover:text-white hover:bg-white/15'
        }`}
        title="Browse all 24 visualizations"
        aria-label="Browse all visualizations"
      >
        <LayoutGrid className="w-3.5 h-3.5" />
      </button>

      <AnimatePresence>
        {isGridOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="absolute bottom-14 left-0 w-[min(92vw,34rem)] max-h-72 overflow-y-auto aura-scroll rounded-2xl bg-black/85 backdrop-blur-2xl border border-white/15 p-3 shadow-2xl z-40"
          >
            <div className="flex items-center justify-between px-1 pb-2 mb-2 border-b border-white/10">
              <span className="text-[11px] uppercase tracking-widest text-white/60">
                All Themes ({VISUALIZER_MODES.length})
              </span>
              <span className="text-[10px] text-white/40">Use ← / → keys to switch</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {VISUALIZER_MODES.map((item) => {
                const active = item.id === mode;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange(item.id);
                      setIsGridOpen(false);
                    }}
                    className={`text-left px-2.5 py-2 rounded-xl transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-black'
                        : 'bg-white/6 hover:bg-white/14 text-white/85'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium truncate">{item.name}</span>
                      {item.isNew && (
                        <span
                          className={`text-[8px] font-bold uppercase px-1.5 py-0.2 rounded-full shrink-0 ${
                            active ? 'bg-black/15 text-black' : 'bg-cyan-400/20 text-cyan-300'
                          }`}
                        >
                          NEW
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-[10px] truncate ${
                        active ? 'text-black/65' : 'text-white/45'
                      }`}
                    >
                      {item.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
