import { Camera, CloudRain, Eye, EyeOff, MapPin, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import {
  CYBER_DISTRICTS,
  CYBER_THEMES,
  CYBER_WEATHERS,
  type CyberCameraMode,
  type CyberDistrict,
  type CyberThemeId,
  type CyberWeatherPreset,
} from './cyberpunkData';

interface CyberpunkHUDProps {
  cameraMode: CyberCameraMode;
  weather: CyberWeatherPreset;
  theme: CyberThemeId;
  activeDistrictId: string;
  onSetCameraMode: (mode: CyberCameraMode) => void;
  onSelectDistrict: (district: CyberDistrict) => void;
  onSetWeather: (weather: CyberWeatherPreset) => void;
  onSetTheme: (theme: CyberThemeId) => void;
  onResetCamera: () => void;
}

export function CyberpunkHUD({
  cameraMode,
  weather,
  theme,
  activeDistrictId,
  onSetCameraMode,
  onSelectDistrict,
  onSetWeather,
  onSetTheme,
  onResetCamera,
}: CyberpunkHUDProps) {
  const [hidden, setHidden] = useState(false);

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => setHidden(false)}
        className="fixed top-4 right-4 z-30 p-2.5 rounded-full bg-black/50 backdrop-blur-xl border border-white/15 text-white/75 hover:text-white cursor-pointer"
        title="Show City UI"
      >
        <Eye className="w-4 h-4" />
      </button>
    );
  }

  return (
    <div className="fixed top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
      {/* District Fast Travel */}
      <div className="pointer-events-auto flex items-center gap-1 overflow-x-auto max-w-full sm:max-w-2xl rounded-2xl bg-black/55 backdrop-blur-xl border border-white/12 px-2.5 py-1.5 aura-scroll">
        <MapPin className="w-3.5 h-3.5 text-pink-400 shrink-0 mx-1" />
        {CYBER_DISTRICTS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => onSelectDistrict(d)}
            title={d.description}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
              activeDistrictId === d.id
                ? 'bg-white text-black'
                : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
          >
            {d.name}
          </button>
        ))}
      </div>

      {/* Camera, Weather & Theme Controls */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl bg-black/55 backdrop-blur-xl border border-white/12 px-3 py-1.5 text-xs text-white/85">
        <Camera className="w-3.5 h-3.5 text-cyan-300" />
        {(
          [
            { id: 'cinematic', label: 'Tour' },
            { id: 'orbit', label: 'Drone' },
            { id: 'fly', label: 'Fly (WASD)' },
            { id: 'street', label: 'Street' },
          ] as const
        ).map((cam) => (
          <button
            key={cam.id}
            type="button"
            onClick={() => onSetCameraMode(cam.id)}
            className={`px-2 py-1 rounded-lg text-[10px] font-medium cursor-pointer ${
              cameraMode === cam.id ? 'bg-white text-black' : 'bg-white/10 text-white/75 hover:bg-white/20'
            }`}
          >
            {cam.label}
          </button>
        ))}

        <CloudRain className="w-3.5 h-3.5 text-cyan-300 ml-1" />
        <select
          value={weather}
          onChange={(e) => onSetWeather(e.target.value as CyberWeatherPreset)}
          className="bg-white/10 text-white text-[11px] rounded-lg px-2 py-1 outline-none cursor-pointer"
          aria-label="Weather preset"
        >
          {CYBER_WEATHERS.map((w) => (
            <option key={w.id} value={w.id} className="bg-zinc-900 text-white">
              {w.name}
            </option>
          ))}
        </select>

        <select
          value={theme}
          onChange={(e) => onSetTheme(e.target.value as CyberThemeId)}
          className="bg-white/10 text-white text-[11px] rounded-lg px-2 py-1 outline-none cursor-pointer"
          aria-label="Cyberpunk Theme"
        >
          {CYBER_THEMES.map((t) => (
            <option key={t.id} value={t.id} className="bg-zinc-900 text-white">
              {t.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onResetCamera}
          className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
          title="Reset Camera"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setHidden(true)}
          className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
          title="Hide City UI"
        >
          <EyeOff className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
