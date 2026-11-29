import { motion } from 'framer-motion';
import { AlertCircle, FileAudio, Mic, MonitorPlay, ShieldCheck, Sparkles } from 'lucide-react';
import { useRef } from 'react';
import type { AudioError, AudioSourceType, AudioStatus } from '../types/audio';

interface StartScreenProps {
  status: AudioStatus;
  sourceType: AudioSourceType;
  error: AudioError | null;
  isSupported: boolean;
  isTabSupported: boolean;
  onStart: (source: AudioSourceType) => void;
  onSelectFile: (file: File) => void;
}

export function StartScreen({
  status,
  sourceType,
  error,
  isSupported,
  isTabSupported,
  onStart,
  onSelectFile,
}: StartScreenProps) {
  const isRequesting = status === 'requesting';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.55, ease: 'easeOut' } }}
      className="fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center bg-black/35 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-md w-full flex flex-col items-center"
      >
        <div className="mb-5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs tracking-widest uppercase text-white/70">
          <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
          <span>Generative Audiovisual Universe</span>
        </div>

        <h1 className="text-6xl sm:text-7xl font-extralight tracking-[0.26em] text-white mb-3 pl-[0.26em]">
          AURA
        </h1>

        <p className="text-base sm:text-lg font-light text-white/75 tracking-wide mb-9">
          Feel the Sound. See the Universe.
        </p>

        {!isSupported && !isTabSupported ? (
          <div className="w-full rounded-2xl bg-red-500/10 border border-red-400/25 p-5 text-sm text-red-200 mb-6">
            <div className="flex items-center justify-center gap-2 font-medium mb-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Browser Not Supported</span>
            </div>
            <p className="text-red-200/80 text-xs leading-relaxed">
              Your browser does not support Web Audio or live audio capture. Please open AURA
              in a modern Chrome, Edge, Safari, or Firefox browser over HTTPS or localhost.
            </p>
          </div>
        ) : (
          <>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full rounded-2xl bg-red-500/12 border border-red-400/30 p-4 text-sm text-red-100 mb-6 text-left"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-red-100">{error.message}</p>
                    {error.detail && (
                      <p className="text-xs text-red-200/75 mt-1 leading-relaxed">{error.detail}</p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            <div className="w-full flex flex-col gap-3 items-center">
              {isTabSupported && (
                <button
                  type="button"
                  onClick={() => onStart('tab')}
                  disabled={isRequesting}
                  className="group w-full sm:w-80 inline-flex items-center justify-center gap-3 px-7 py-4 rounded-full bg-white text-black font-medium text-sm sm:text-base tracking-wide shadow-[0_0_40px_rgba(255,255,255,0.22)] hover:shadow-[0_0_55px_rgba(255,255,255,0.38)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:cursor-wait cursor-pointer"
                >
                  <MonitorPlay className="w-4 h-4 transition-transform group-hover:scale-110" />
                  <span>
                    {isRequesting && sourceType === 'tab'
                      ? 'Select YouTube / Music Tab…'
                      : 'Listen to Browser Tab'}
                  </span>
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onSelectFile(file);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isRequesting}
                className="group w-full sm:w-80 inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-white font-medium text-sm tracking-wide transition-all duration-200 disabled:opacity-60 cursor-pointer"
              >
                <FileAudio className="w-4 h-4 transition-transform group-hover:scale-110" />
                <span>Play Local Audio File</span>
              </button>

              {isSupported && (
                <button
                  type="button"
                  onClick={() => onStart('mic')}
                  disabled={isRequesting}
                  className="group w-full sm:w-80 inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/12 text-white/90 font-medium text-sm tracking-wide transition-all duration-200 disabled:opacity-60 disabled:cursor-wait cursor-pointer"
                >
                  <Mic className="w-4 h-4 transition-transform group-hover:scale-110" />
                  <span>
                    {isRequesting && sourceType === 'mic'
                      ? 'Requesting Microphone…'
                      : 'Listen via Microphone'}
                  </span>
                </button>
              )}
            </div>

            {isTabSupported && (
              <p className="mt-4 text-[11px] text-white/50 max-w-xs leading-relaxed">
                For YouTube or Spotify Web: click <span className="text-white/80">Listen to Browser Tab</span>, pick the music tab, and keep <span className="text-white/80">Share tab audio</span> enabled.
              </p>
            )}

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-white/40 max-w-xs leading-relaxed">
              <ShieldCheck className="w-4 h-4 shrink-0 text-white/45" />
              <span>
                Processed 100% locally in your browser. Audio is never recorded or uploaded.
              </span>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
