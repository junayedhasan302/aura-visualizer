import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ColorEngine } from '../services/colorEngine';
import type { AudioAnalysisFrame } from '../types/audio';
import type { VisualizerSettings } from '../types/settings';
import type { AudioStatsSnapshot } from '../components/VisualizerCanvas';
import { CosmicHUD } from './cosmic/CosmicHUD';
import { CosmicUniverseWorld } from './cosmic/CosmicUniverseWorld';
import type { CosmicObjectEntry, CosmicScaleId } from './cosmic/cosmicCatalog';
import { CyberpunkCityWorld } from './cyberpunk/CyberpunkCityWorld';
import { CyberpunkHUD } from './cyberpunk/CyberpunkHUD';
import type {
  CyberCameraMode,
  CyberDistrict,
  CyberThemeId,
  CyberWeatherPreset,
} from './cyberpunk/cyberpunkData';
import { SolarSystemHUD } from './solar/SolarSystemHUD';
import { SolarSystemWorld } from './solar/SolarSystemWorld';
import type { CelestialBodyData, MoonData, SolarThemeId } from './solar/solarData';

interface InteractiveWorldViewportProps {
  world: 'cosmic-universe' | 'solar-system' | 'cyberpunk-city';
  settings: VisualizerSettings;
  analyzeAudio: (settings: VisualizerSettings, deltaTime: number) => AudioAnalysisFrame;
  onStatsUpdate?: (stats: AudioStatsSnapshot) => void;
}

export function InteractiveWorldViewport({
  world,
  settings,
  analyzeAudio,
  onStatsUpdate,
}: InteractiveWorldViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const solarRef = useRef<SolarSystemWorld | null>(null);
  const cyberRef = useRef<CyberpunkCityWorld | null>(null);
  const cosmicRef = useRef<CosmicUniverseWorld | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const analyzeRef = useRef(analyzeAudio);
  analyzeRef.current = analyzeAudio;
  const statsCbRef = useRef(onStatsUpdate);
  statsCbRef.current = onStatsUpdate;

  // Cosmic Universe state
  const [cosmicScale, setCosmicScale] = useState<CosmicScaleId>('milky-way');
  const [selectedCosmicObject, setSelectedCosmicObject] = useState<CosmicObjectEntry | null>(null);

  // Solar System HUD state
  const [selectedBody, setSelectedBody] = useState<CelestialBodyData | null>(null);
  const [selectedMoon, setSelectedMoon] = useState<MoonData | null>(null);
  const [simSpeed, setSimSpeed] = useState(1);
  const [isSimPaused, setIsSimPaused] = useState(false);
  const [scientificScale, setScientificScale] = useState(false);
  const [showOrbits, setShowOrbits] = useState(true);
  const [solarTheme, setSolarTheme] = useState<SolarThemeId>('cinematic');
  const [simDateLabel, setSimDateLabel] = useState('Jan 1, 2026');

  // Cyberpunk HUD state
  const [cyberCameraMode, setCyberCameraMode] = useState<CyberCameraMode>('cinematic');
  const [cyberWeather, setCyberWeather] = useState<CyberWeatherPreset>('light-rain');
  const [cyberTheme, setCyberTheme] = useState<CyberThemeId>('neon-tokyo');
  const [activeDistrictId, setActiveDistrictId] = useState('downtown');

  const isSolarActive =
    world === 'solar-system' ||
    (world === 'cosmic-universe' && (cosmicScale === 'earth' || cosmicScale === 'solar-system'));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const colorEngine = new ColorEngine();

    let solar: SolarSystemWorld | null = null;
    let cyber: CyberpunkCityWorld | null = null;
    let cosmic: CosmicUniverseWorld | null = null;

    if (isSolarActive) {
      solar = new SolarSystemWorld(renderer.domElement, window.innerWidth, window.innerHeight);
      if (world === 'cosmic-universe' && cosmicScale === 'earth') {
        const hit = solar.focusById('earth');
        if (hit) setSelectedBody(hit.body ?? null);
      }
      solarRef.current = solar;
      cyberRef.current = null;
      cosmicRef.current = null;
    } else if (world === 'cosmic-universe') {
      cosmic = new CosmicUniverseWorld(renderer.domElement, window.innerWidth, window.innerHeight);
      cosmic.setScale(cosmicScale);
      cosmicRef.current = cosmic;
      solarRef.current = null;
      cyberRef.current = null;
    } else {
      cyber = new CyberpunkCityWorld(renderer.domElement, window.innerWidth, window.innerHeight);
      cyberRef.current = cyber;
      solarRef.current = null;
      cosmicRef.current = null;
    }

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      solar?.resize(w, h);
      cyber?.resize(w, h);
      cosmic?.resize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Click-to-select planets, moons, stars, galaxies & black holes
    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 6) return;
      const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
      const ndcY = -(e.clientY / window.innerHeight) * 2 + 1;

      if (solar) {
        const hit = solar.pickAtNormalizedCoords(ndcX, ndcY);
        if (hit) {
          setSelectedBody(hit.body ?? null);
          setSelectedMoon(hit.moon ?? null);
        }
      } else if (cosmic) {
        const hit = cosmic.pickAtNormalizedCoords(ndcX, ndcY);
        if (hit) {
          setSelectedCosmicObject(hit);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastDateUpdate = 0;
    let lastStatsEmit = 0;
    let disposed = false;

    const loop = (now: number) => {
      if (disposed) return;
      const deltaMs = Math.min(50, Math.max(1, now - lastTime));
      const dt = deltaMs / 1000;
      lastTime = now;
      elapsed += dt;

      const s = settingsRef.current;
      const audio = analyzeRef.current(s, dt);
      const palette = colorEngine.update(audio, s, world, elapsed, dt);

      if (solar) {
        const dateStr = solar.update(renderer, dt, elapsed, audio, palette);
        if (now - lastDateUpdate > 300) {
          lastDateUpdate = now;
          setSimDateLabel(dateStr);
        }
      } else if (cosmic) {
        cosmic.update(renderer, dt, elapsed, audio, palette);
      } else if (cyber) {
        cyber.update(renderer, dt, elapsed, audio, palette);
      }

      if (s.showStats && statsCbRef.current && now - lastStatsEmit > 100) {
        lastStatsEmit = now;
        statsCbRef.current({
          pitchHz: audio.pitch.frequency,
          pitchNote: audio.pitch.note,
          pitchConfidence: audio.pitch.confidence,
          bass: audio.bands.bass,
          mid: audio.bands.mid,
          treble: audio.bands.treble,
          intensity: audio.intensity,
          fps: Math.round(1000 / deltaMs),
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      solar?.dispose();
      cosmic?.dispose();
      cyber?.dispose();
      renderer.dispose();
    };
  }, [world, isSolarActive, cosmicScale]);

  return (
    <>
      <div ref={containerRef} className="fixed inset-0 w-full h-full z-0" />
      {world === 'cosmic-universe' && (
        <CosmicHUD
          currentScale={cosmicScale}
          selectedObject={selectedCosmicObject}
          onSelectScale={(s) => {
            setCosmicScale(s);
            setSelectedCosmicObject(null);
            if (s !== 'earth' && s !== 'solar-system') {
              cosmicRef.current?.setScale(s);
            }
          }}
          onSelectCatalogObject={(entry) => {
            setCosmicScale(entry.scaleLevel);
            setSelectedCosmicObject(entry);
            window.setTimeout(() => {
              cosmicRef.current?.focusCatalogObject(entry);
            }, 60);
          }}
          onSelectSolarBody={(id) => {
            setCosmicScale('solar-system');
            setSelectedCosmicObject(null);
            window.setTimeout(() => {
              const hit = solarRef.current?.focusById(id);
              if (hit) {
                setSelectedBody(hit.body ?? null);
                setSelectedMoon(hit.moon ?? null);
              }
            }, 80);
          }}
          onResetCamera={() => {
            setSelectedCosmicObject(null);
            solarRef.current?.resetCamera();
            cosmicRef.current?.resetCamera();
          }}
        />
      )}
      {world === 'solar-system' && (
        <SolarSystemHUD
          selectedBody={selectedBody}
          selectedMoon={selectedMoon}
          simSpeed={simSpeed}
          isSimPaused={isSimPaused}
          scientificScale={scientificScale}
          showOrbits={showOrbits}
          theme={solarTheme}
          simDateLabel={simDateLabel}
          onFocusBody={(id) => {
            const hit = solarRef.current?.focusById(id);
            if (hit) {
              setSelectedBody(hit.body ?? null);
              setSelectedMoon(hit.moon ?? null);
            }
          }}
          onResetCamera={() => {
            solarRef.current?.resetCamera();
            setSelectedBody(null);
            setSelectedMoon(null);
          }}
          onSetSimSpeed={(spd) => {
            setSimSpeed(spd);
            solarRef.current?.setSimSpeed(spd);
          }}
          onTogglePause={() => {
            setIsSimPaused((p) => {
              solarRef.current?.setPaused(!p);
              return !p;
            });
          }}
          onToggleScientific={() => {
            setScientificScale((s) => {
              solarRef.current?.setScientificScale(!s);
              return !s;
            });
          }}
          onToggleOrbits={() => {
            setShowOrbits((o) => {
              solarRef.current?.setShowOrbits(!o);
              return !o;
            });
          }}
          onSetTheme={(t) => {
            setSolarTheme(t);
            solarRef.current?.setTheme(t);
          }}
        />
      )}
      {world === 'cyberpunk-city' && (
        <CyberpunkHUD
          cameraMode={cyberCameraMode}
          weather={cyberWeather}
          theme={cyberTheme}
          activeDistrictId={activeDistrictId}
          onSetCameraMode={(m) => {
            setCyberCameraMode(m);
            cyberRef.current?.setCameraMode(m);
          }}
          onSelectDistrict={(d: CyberDistrict) => {
            setActiveDistrictId(d.id);
            setCyberCameraMode('orbit');
            cyberRef.current?.focusDistrict(d);
          }}
          onSetWeather={(w) => {
            setCyberWeather(w);
            cyberRef.current?.setWeather(w);
          }}
          onSetTheme={(t) => {
            setCyberTheme(t);
            cyberRef.current?.setTheme(t);
          }}
          onResetCamera={() => {
            setActiveDistrictId('downtown');
            setCyberCameraMode('orbit');
            cyberRef.current?.resetCamera();
          }}
        />
      )}
    </>
  );
}
