import { motion } from 'framer-motion';
import type { AudioStatsSnapshot } from './VisualizerCanvas';

interface AudioStatsProps {
  stats: AudioStatsSnapshot;
}

export function AudioStats({ stats }: AudioStatsProps) {
  const rows = [
    { label: 'Bass', value: stats.bass, color: 'bg-rose-400' },
    { label: 'Mid', value: stats.mid, color: 'bg-cyan-400' },
    { label: 'Treble', value: stats.treble, color: 'bg-violet-400' },
    { label: 'Intensity', value: stats.intensity, color: 'bg-white' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="fixed top-4 left-4 z-20 w-52 rounded-2xl bg-black/45 backdrop-blur-xl border border-white/12 p-3.5 text-xs text-white/85 pointer-events-none shadow-2xl"
    >
      <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-white/10">
        <span className="text-[10px] uppercase tracking-widest text-white/50">Pitch</span>
        <span className="font-mono text-xs text-white">
          {stats.pitchHz > 0
            ? `${Math.round(stats.pitchHz)} Hz${stats.pitchNote ? ` · ${stats.pitchNote}` : ''}`
            : '—'}
        </span>
      </div>

      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex justify-between text-[10px] text-white/60">
              <span>{row.label}</span>
              <span className="font-mono">{Math.round(row.value * 100)}%</span>
            </div>
            <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full ${row.color} transition-[width] duration-75`}
                style={{ width: `${Math.min(100, Math.round(row.value * 100))}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2.5 pt-2 border-t border-white/10 flex justify-between text-[10px] text-white/45 font-mono">
        <span>FRAME RATE</span>
        <span>{stats.fps} FPS</span>
      </div>
    </motion.div>
  );
}
