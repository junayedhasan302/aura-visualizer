import type { AudioAnalysisFrame } from '../types/audio';
import type { VisualizerSettings } from '../types/settings';
import type { ColorPalette, VisualizerMode } from '../types/visualizer';
import {
  createDynamicColor,
  hsvToDynamicColorInto,
  lerpColorInto,
  wrapHue,
} from '../utils/colorUtils';
import { clamp, lerp, lerpAngle } from '../utils/smoothing';

/**
 * Algorithmic Audio-to-Color Engine.
 * Continuously synthesizes millions of HSL/HSV/RGB color combinations
 * from live frequency bands, pitch, amplitude, and spectral centroid.
 */
export class ColorEngine {
  private palette: ColorPalette;
  private baseHue = 225;
  private temperature = 0;
  private prevBeatPulse = 0;
  private beatHueOffset = 0;

  constructor() {
    this.palette = {
      primary: createDynamicColor(235, 78, 42),
      secondary: createDynamicColor(195, 82, 52),
      accent: createDynamicColor(310, 88, 62),
      background: createDynamicColor(240, 55, 8),
      highlight: createDynamicColor(185, 95, 78),
      kickColor: createDynamicColor(350, 88, 52),
      guitarColor: createDynamicColor(165, 84, 56),
      vocalColor: createDynamicColor(285, 86, 66),
      hihatColor: createDynamicColor(195, 94, 72),
      hueAngle: 225,
      temperature: 0,
    };
  }

  public update(
    audio: AudioAnalysisFrame,
    settings: VisualizerSettings,
    mode: VisualizerMode,
    time: number,
    deltaTime: number
  ): ColorPalette {
    const { bass, mid, treble } = audio.bands;
    const intensity = audio.intensity;
    const speed = settings.colorTransitionSpeed;
    const dt = clamp(deltaTime, 0.001, 0.1);

    // Freeze color evolution when live audio is active but song is paused/silent
    if (audio.isActive && audio.playbackActivity < 0.02) {
      return this.palette;
    }

    const activityScale = audio.isActive ? audio.playbackActivity : 1;
    const inst = audio.instruments;

    // Fast beat-synced color jump on every kick/snare beat hit
    if (inst.beatPulse > 0.78 && this.prevBeatPulse <= 0.78) {
      this.beatHueOffset = wrapHue(
        this.beatHueOffset + 38 + inst.kick * 45 + inst.hihat * 32
      );
    }
    this.prevBeatPulse = inst.beatPulse;

    // Fast, punchy interpolation boosted by beatPulse and colorTransitionSpeed
    const tuneSnappiness = 0.9 + audio.harshness * 1.1 + inst.beatPulse * 2.6;
    const interp = clamp(
      1 - Math.exp(-dt * 4.8 * speed * tuneSnappiness * activityScale),
      0,
      1
    );

    // 1. Continuous ambient drift (only advances when audio is playing or on idle start screen)
    const idleDrift = time * 8 * speed;

    // 2. Pitch-to-hue mapping (logarithmic musical pitch -> 360 deg wheel)
    // Falls back smoothly to spectral centroid + dominant frequency when pitch confidence is low
    let pitchHueOffset = 0;
    if (audio.pitch.confidence > 0.5 && audio.pitch.frequency > 0) {
      const logPitch = Math.log2(clamp(audio.pitch.frequency, 55, 1400) / 55) / Math.log2(1400 / 55);
      pitchHueOffset = logPitch * 280 * audio.pitch.confidence;
    } else {
      pitchHueOffset = audio.spectralCentroid * 220;
    }

    // 3. Band-driven hue & temperature synthesis
    // Bass pushes toward deep warm tones (reds/ambers/magentas); treble pushes toward cool electric tones
    const targetTemp = clamp((bass * 1.15 - treble * 0.95) * 1.2, -1, 1);
    this.temperature = lerp(this.temperature, targetTemp, interp * 0.8);

    // Continuous base hue combining drift, pitch/centroid, band balance, and beat-jump offset
    const bandHueShift = bass * -55 + mid * 45 + treble * 95;
    const rawTargetHue = wrapHue(
      215 + idleDrift + this.beatHueOffset + pitchHueOffset + bandHueShift
    );
    this.baseHue = lerpAngle(this.baseHue, rawTargetHue, clamp(interp * 0.85, 0, 1));

    // Mode-specific harmonic offsets (still 100% continuous & audio-driven, not static palettes)
    let primaryHue = this.baseHue;
    let secondaryHue = wrapHue(this.baseHue + 42 + mid * 48);
    let accentHue = wrapHue(this.baseHue + 155 + treble * 65);
    let satBoost = 0;
    let lightBoost = 0;

    if (mode === 'aurora') {
      // Northern lights: emerald/cyan/violet/magenta ribbons
      primaryHue = wrapHue(145 + bass * 110 + pitchHueOffset * 0.45 + Math.sin(time * 0.18) * 30);
      secondaryHue = wrapHue(primaryHue + 55 + mid * 50);
      accentHue = wrapHue(primaryHue + 135 + treble * 60);
    } else if (mode === 'neon') {
      // Electric high-saturation complementary neon
      primaryHue = wrapHue(this.baseHue + bass * 40);
      secondaryHue = wrapHue(primaryHue + 180 - mid * 35);
      accentHue = wrapHue(primaryHue + 95 + treble * 75);
      satBoost = 14;
      lightBoost = 6;
    } else if (mode === 'dream') {
      // Soft pastel luminous hues
      secondaryHue = wrapHue(primaryHue + 35 + mid * 25);
      accentHue = wrapHue(primaryHue + 115 + treble * 40);
      satBoost = -22;
      lightBoost = 16;
    } else if (mode === 'solid' || mode === 'solid-vocal') {
      // Tune-aware solid color character:
      // Soft tune -> velvety muted saturation; Light tune -> bright airy lightness; Harsh tune -> vivid punchy color
      const lightTune = clamp(audio.spectralCentroid * audio.softness * 1.4, 0, 1);
      satBoost = -audio.softness * 22 + audio.harshness * 22;
      lightBoost = lightTune * 20 - audio.harshness * 6 + audio.vocalEnergy * 10;
    }

    const brightnessScale = clamp(settings.brightness, 0.25, 1.8);
    const ampBoost = intensity * 26 * settings.visualIntensity;

    // Primary: Bass-driven deep & warm foundation (rich jewel-tone saturation)
    const pSat = clamp(74 + bass * 24 + intensity * 12 + satBoost, 30, 99);
    const pLight = clamp((30 + bass * 22 + ampBoost * 0.65 + lightBoost) * brightnessScale, 14, 76);
    lerpColorInto(this.palette.primary, primaryHue, pSat, pLight, interp);

    // Secondary: Mid-driven vibrant & balanced core
    const sSat = clamp(78 + mid * 22 + satBoost, 34, 99);
    const sLight = clamp((42 + mid * 24 + ampBoost * 0.75 + lightBoost) * brightnessScale, 20, 84);
    lerpColorInto(this.palette.secondary, secondaryHue, sSat, sLight, interp);

    // Accent: Treble-driven bright & energetic highlights (using HSV for vividness)
    const aSat = clamp(80 + treble * 20 + satBoost * 0.6, 38, 100);
    const aVal = clamp((68 + treble * 30 + audio.spectralFlux * 16) * brightnessScale, 34, 100);
    const tempAccent = createDynamicColor(accentHue, aSat, 60);
    hsvToDynamicColorInto(accentHue, aSat, aVal, tempAccent);
    lerpColorInto(this.palette.accent, tempAccent.h, tempAccent.s, tempAccent.l, interp * 1.15);

    // Background: Deep atmospheric tint
    const bgHue = wrapHue(primaryHue - 18);
    const bgSat = clamp(45 + intensity * 28, 25, 82);
    const bgLight = clamp((5 + bass * 10 + intensity * 6) * brightnessScale, 2, 22);
    lerpColorInto(this.palette.background, bgHue, bgSat, bgLight, interp * 0.7);

    // Highlight: Luminous core for glows & particles
    const hlHue = wrapHue(lerpAngle(secondaryHue, accentHue, 0.5));
    const hlSat = clamp(80 + treble * 18 + satBoost * 0.4, 40, 100);
    const hlLight = clamp((65 + intensity * 26 + audio.spectralFlux * 12) * brightnessScale, 42, 94);
    lerpColorInto(this.palette.highlight, hlHue, hlSat, hlLight, interp * 1.2);

    // Per-instrument synchronized color channels
    lerpColorInto(
      this.palette.kickColor,
      wrapHue(primaryHue - 25 + inst.beatPulse * 18),
      clamp(76 + inst.kick * 22, 40, 100),
      clamp((34 + inst.kick * 28 + inst.beatPulse * 16) * brightnessScale, 16, 78),
      interp * 1.25
    );
    lerpColorInto(
      this.palette.guitarColor,
      wrapHue(primaryHue + 95 + inst.guitar * 45),
      clamp(74 + inst.guitar * 24, 38, 100),
      clamp((40 + inst.guitar * 28) * brightnessScale, 20, 82),
      interp * 1.15
    );
    lerpColorInto(
      this.palette.vocalColor,
      wrapHue(secondaryHue + 115 + inst.vocals * 35),
      clamp(78 + inst.vocals * 22, 42, 100),
      clamp((50 + inst.vocals * 30) * brightnessScale, 26, 88),
      interp * 1.2
    );
    lerpColorInto(
      this.palette.hihatColor,
      wrapHue(accentHue + 35 + inst.hihat * 40),
      clamp(82 + inst.hihat * 18, 45, 100),
      clamp((58 + inst.hihat * 32) * brightnessScale, 32, 94),
      interp * 1.35
    );

    this.palette.hueAngle = this.baseHue;
    this.palette.temperature = this.temperature;

    return this.palette;
  }

  public get current(): ColorPalette {
    return this.palette;
  }
}
