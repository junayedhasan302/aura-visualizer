# AURA — Real-Time Audio Reactive Visualizer

**Turn sound into color.**

AURA is a full-screen, real-time, generative Audio Reactive Visualizer built with React, TypeScript, Tailwind CSS, the Web Audio API, and HTML5 Canvas. It captures live audio from your microphone locally in the browser, analyzes its frequency spectrum, amplitude, spectral centroid, and fundamental pitch, and transforms sound into fluid, luminous visual art.

## Features

- **100% Local Audio Processing**: Uses `navigator.mediaDevices.getUserMedia()` and the Web Audio API (`AudioContext` + `AnalyserNode`). No audio is ever recorded or uploaded.
- **Multi-Band Frequency & Pitch Engine**:
  - Real-time FFT analysis across **Bass (20–250 Hz)**, **Mid (250–4000 Hz)**, and **Treble (4000–20000 Hz)** with attack/release envelope smoothing.
  - **YIN Fundamental Pitch Estimation** (distinct from dominant FFT frequency) with musical note detection and graceful spectral fallback when unpitched.
  - RMS, peak amplitude, spectral centroid, and spectral flux (transient) tracking.
- **Algorithmic Dynamic Color Engine**:
  - Continuous HSL / HSV / RGB synthesis with smooth circular hue interpolation and zero abrupt flashing.
  - Maps bass to warm/deep foundations, mids to vibrant cores, treble to luminous accents, pitch to hue rotation, and amplitude to saturation and brightness.
- **Six Full-Screen Visualization Modes** (with smooth cross-fade transitions):
  1. **Aurora**: Northern-light flowing ribbons, vertical light pillars, and stardust.
  2. **Fluid**: Organic liquid waves with luminous crests and floating droplets.
  3. **Neon**: Glowing concentric energy rings, electric waveform, and neon flares.
  4. **Particle**: Audio-reactive particle cosmos with bass radial expansion and energy filaments.
  5. **Spectrum**: Symmetrical radial frequency mandala and horizon spectrum.
  6. **Dream**: Soft pastel silk ribbons and slow-breathing bokeh motes.
- **Minimal Floating Controls & Advanced Settings**:
  - Start / Stop, Pause / Resume, Mode Selector, Quick Sliders (Sensitivity, Brightness, Color Intensity), Fullscreen Toggle, Optional Audio Telemetry HUD, and an Advanced Settings drawer (FFT size `512–8192`, smoothing, color speed, animation speed, particle density, bass/treble sensitivity, and Reset).
- **Performance & Responsiveness**:
  - Single `requestAnimationFrame` loop decoupled from React UI state, adaptive quality scaling, `devicePixelRatio` support, and full desktop/tablet/mobile responsiveness.

## Technology Stack

- **React 19** + **TypeScript**
- **Vite 6**
- **Tailwind CSS v4**
- **Web Audio API** & **HTML5 Canvas 2D**
- **Framer Motion** (UI transitions)
- **Lucide React** (icons)

## Installation

```bash
npm install
```

## Development

Start the local Vite development server:

```bash
npm run dev
```

## Production Build

Type-check and build the optimized production bundle:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## Microphone Permission & Privacy

- Browsers require a **secure context** (`https://` or `http://localhost`) to access `navigator.mediaDevices.getUserMedia()`.
- Click **Start Listening** and grant microphone permission when prompted.
- All audio streams stay strictly inside your browser's memory and are released immediately when you click **Stop** or leave the page.

## Browser Compatibility

- **Chrome / Edge** (Desktop & Android): Full support.
- **Firefox**: Full support.
- **Safari** (macOS & iOS): Supported over HTTPS/localhost; iOS Safari restricts programmatic fullscreen on non-video elements, in which case the fullscreen toggle is hidden automatically.

## Project Architecture

```text
src/
  components/
    AudioStats.tsx         # Optional minimal floating telemetry HUD
    ControlPanel.tsx       # Minimal floating control dock
    ModeSelector.tsx       # 6-mode pill selector
    SettingsPanel.tsx      # Real-time advanced settings drawer
    StartScreen.tsx        # Landing screen & error/permission handling
    VisualizerCanvas.tsx   # Full-screen Canvas & single rAF render loop
  hooks/
    useAudioAnalyzer.ts    # AudioEngine lifecycle & cleanup hook
    useFullscreen.ts       # Cross-browser fullscreen state hook
  services/
    audioEngine.ts         # MediaStream, AudioContext, AnalyserNode manager
    colorEngine.ts         # Algorithmic HSL/HSV/RGB audio-to-color engine
    frequencyAnalyzer.ts   # Band energy, RMS, flux, centroid & smoothing
    pitchDetector.ts       # YIN fundamental pitch estimation
  types/
    audio.ts
    settings.ts
    visualizer.ts
  utils/
    colorUtils.ts
    performance.ts
    smoothing.ts
  visualizers/
    AuroraVisualizer.ts
    DreamVisualizer.ts
    FluidVisualizer.ts
    NeonVisualizer.ts
    ParticleVisualizer.ts
    SpectrumVisualizer.ts
    baseLayers.ts
    index.ts
  App.tsx
  index.css
  main.tsx
```
