import { Eye, EyeOff, Orbit, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  PLANETS_DATA,
  SOLAR_THEMES,
  SUN_DATA,
  type CelestialBodyData,
  type MoonData,
  type SolarThemeId,
} from './solarData';

interface SolarSystemHUDProps {
  selectedBody: CelestialBodyData | null;
  selectedMoon: MoonData | null;
  simSpeed: number;
  isSimPaused: boolean;
  scientificScale: boolean;
  showOrbits: boolean;
  theme: SolarThemeId;
  simDateLabel: string;
  onFocusBody: (id: string) => void;
  onResetCamera: () => void;
  onSetSimSpeed: (speed: number) => void;
  onTogglePause: () => void;
  onToggleScientific: () => void;
  onToggleOrbits: () => void;
  onSetTheme: (theme: SolarThemeId) => void;
}

export function SolarSystemHUD({
  selectedBody,
  selectedMoon,
  simSpeed,
  isSimPaused,
  scientificScale,
  showOrbits,
  theme,
  simDateLabel,
  onFocusBody,
  onResetCamera,
  onSetSimSpeed,
  onTogglePause,
  onToggleScientific,
  onToggleOrbits,
  onSetTheme,
}: SolarSystemHUDProps) {
  const [hidden, setHidden] = useState(false);

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => setHidden(false)}
        className="fixed top-4 right-4 z-30 p-2.5 rounded-full bg-black/50 backdrop-blur-xl border border-white/15 text-white/75 hover:text-white cursor-pointer"
        title="Show Solar System UI"
      >
        <Eye className="w-4 h-4" />
      </button>
    );
  }

  return (
    <>
      {/* Top Bar: Quick Body Selector & Time Controls */}
      <div className="fixed top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1 overflow-x-auto max-w-full sm:max-w-2xl rounded-2xl bg-black/55 backdrop-blur-xl border border-white/12 px-2.5 py-1.5 aura-scroll">
          <button
            type="button"
            onClick={onResetCamera}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap cursor-pointer ${
              !selectedBody && !selectedMoon
                ? 'bg-white text-black'
                : 'text-white/75 hover:bg-white/10'
            }`}
          >
            Solar System
          </button>
          {[SUN_DATA, ...PLANETS_DATA].map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onFocusBody(b.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                selectedBody?.id === b.id && !selectedMoon
                  ? 'bg-white text-black'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl bg-black/55 backdrop-blur-xl border border-white/12 px-3 py-1.5 text-xs text-white/85">
          <span className="font-mono text-[11px] text-cyan-300 mr-1">{simDateLabel}</span>
          <button
            type="button"
            onClick={onTogglePause}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
            title={isSimPaused ? 'Resume Simulation' : 'Pause Simulation'}
          >
            {isSimPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          {[-2, 0.25, 1, 5, 20].map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onSetSimSpeed(spd)}
              className={`px-2 py-0.5 rounded-md font-mono text-[10px] cursor-pointer ${
                simSpeed === spd ? 'bg-white text-black font-semibold' : 'bg-white/8 text-white/70 hover:bg-white/15'
              }`}
            >
              {spd}x
            </button>
          ))}
          <button
            type="button"
            onClick={onToggleOrbits}
            className={`p-1.5 rounded-full cursor-pointer ${showOrbits ? 'bg-white text-black' : 'bg-white/10 text-white/70'}`}
            title="Toggle Orbital Paths"
          >
            <Orbit className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleScientific}
            className={`px-2 py-1 rounded-lg text-[10px] font-medium cursor-pointer ${
              scientificScale ? 'bg-cyan-400 text-black' : 'bg-white/10 text-white/75'
            }`}
            title="Toggle Scientific vs Cinematic Scale"
          >
            {scientificScale ? 'Scientific' : 'Cinematic'}
          </button>
          <select
            value={theme}
            onChange={(e) => onSetTheme(e.target.value as SolarThemeId)}
            className="bg-white/10 text-white text-[11px] rounded-lg px-2 py-1 outline-none cursor-pointer"
            aria-label="Solar System Theme"
          >
            {SOLAR_THEMES.map((t) => (
              <option key={t.id} value={t.id} className="bg-zinc-900 text-white">
                {t.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setHidden(true)}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
            title="Hide Solar UI"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Left Info Panel when a Planet, Dwarf Planet, Sun, or Moon is selected */}
      {(selectedBody || selectedMoon) && (
        <div className="fixed top-20 left-4 z-20 w-72 max-h-[calc(100vh-12rem)] overflow-y-auto aura-scroll rounded-2xl bg-black/65 backdrop-blur-2xl border border-white/15 p-4 text-xs text-white/85 shadow-2xl">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-cyan-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>{selectedMoon ? 'Natural Satellite' : selectedBody?.category}</span>
              </div>
              <h3 className="text-lg font-medium text-white">
                {selectedMoon ? selectedMoon.name : selectedBody?.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={selectedMoon && selectedBody ? () => onFocusBody(selectedBody.id) : onResetCamera}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/22 text-[10px] text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{selectedMoon && selectedBody ? `Back to ${selectedBody.name}` : 'Full System'}</span>
            </button>
          </div>

          {selectedMoon ? (
            <div className="space-y-1.5 text-[11px] text-white/75">
              <p className="text-white/90 leading-relaxed mb-2">{selectedMoon.description}</p>
              <div className="flex justify-between"><span>Parent Planet</span><span className="text-white">{selectedBody?.name}</span></div>
              <div className="flex justify-between"><span>Diameter</span><span className="text-white">{selectedMoon.diameterKm}</span></div>
              <div className="flex justify-between"><span>Orbital Period</span><span className="text-white">{selectedMoon.orbitalPeriodDays} days</span></div>
            </div>
          ) : selectedBody && (
            <>
              <div className="space-y-1.5 text-[11px] text-white/75 border-t border-white/10 pt-2.5">
                <div className="flex justify-between"><span>Diameter</span><span className="text-white">{selectedBody.diameterKm}</span></div>
                <div className="flex justify-between"><span>Mass</span><span className="text-white">{selectedBody.massLabel}</span></div>
                <div className="flex justify-between"><span>Distance from Sun</span><span className="text-white">{selectedBody.distanceAU}</span></div>
                <div className="flex justify-between"><span>Orbital Period</span><span className="text-white">{selectedBody.orbitalPeriodDays ? `${selectedBody.orbitalPeriodDays} days` : '—'}</span></div>
                <div className="flex justify-between"><span>Rotation Period</span><span className="text-white">{selectedBody.rotationPeriodHours} hrs</span></div>
                <div className="flex justify-between"><span>Axial Tilt</span><span className="text-white">{selectedBody.axialTiltDeg}°</span></div>
                <div className="flex justify-between"><span>Surface Gravity</span><span className="text-white">{selectedBody.gravity}</span></div>
                <div className="flex justify-between"><span>Temperature</span><span className="text-white">{selectedBody.temperature}</span></div>
                <div className="flex justify-between"><span>Known Moons</span><span className="text-white">{selectedBody.knownMoons}</span></div>
              </div>
              <div className="mt-2.5 pt-2 border-t border-white/10 text-[11px] space-y-1">
                <p><span className="text-white/50">Atmosphere:</span> {selectedBody.atmosphere}</p>
                <p><span className="text-white/50">Composition:</span> {selectedBody.composition}</p>
              </div>
              {selectedBody.moons.length > 0 && (
                <div className="mt-3 pt-2 border-t border-white/10">
                  <div className="text-[10px] uppercase tracking-wider text-white/50 mb-1.5">Explore Moons</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedBody.moons.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onFocusBody(m.id)}
                        className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] text-white cursor-pointer"
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
