import type { VisualizerContext, VisualizerMode, VisualizerRenderer } from '../types/visualizer';
import { hslToRgbInto, wrapHue } from '../utils/colorUtils';
import { clamp, lerp, lerpAngle } from '../utils/smoothing';

/**
 * Full-screen solid color visualizer.
 * Reacts to tune softness/harshness/lightness and vocal/lyric energy
 * across millions of continuous HSL/RGB colors.
 */
export class SolidColorVisualizer implements VisualizerRenderer {
  public readonly id: VisualizerMode;
  public readonly name: string;

  private currentHue = 220;
  private currentSat = 72;
  private currentLight = 42;
  private vocalPopEnvelope = 0;
  private prevVocal = 0;
  private outColor = { h: 220, s: 72, l: 42, r: 0, g: 0, b: 0 };

  constructor(mode: 'solid' | 'solid-vocal') {
    this.id = mode;
    this.name = mode === 'solid' ? 'Solid Aura' : 'Vocal Pop';
  }

  public render(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, audio, palette, settings, deltaTime } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    // Freeze color changes when active audio is silent/paused
    const isFrozen = audio.isActive && audio.playbackActivity < 0.02;

    if (!isFrozen) {
      const dt = clamp(deltaTime || 0.016, 0.004, 0.05);

      // Detect vocal/lyric onset pop
      const vocalDelta = Math.max(0, audio.vocalEnergy - this.prevVocal);
      this.prevVocal = audio.vocalEnergy;

      if (this.id === 'solid-vocal') {
        const trigger = vocalDelta * 3.4 + audio.spectralFlux * 0.65;
        if (trigger > 0.14) {
          this.vocalPopEnvelope = Math.min(1, this.vocalPopEnvelope + trigger * 0.9);
          // Shift hue decisively when lyrics/vocals pop
          this.currentHue = wrapHue(this.currentHue + 28 + audio.vocalEnergy * 55);
        }
        this.vocalPopEnvelope *= Math.pow(0.06, dt);
      } else {
        this.vocalPopEnvelope = audio.vocalEnergy * 0.45;
      }

      // Target hue blends primary (bass), secondary (mid), and accent (treble/pitch)
      const targetHue = wrapHue(
        palette.primary.h * 0.45 +
          palette.secondary.h * 0.35 +
          palette.accent.h * 0.2 +
          treble * 25
      );

      // Tune-aware softness vs harshness vs light tune
      // Soft tune: lower saturation, velvety mid-lightness, gentle glide
      // Light tune: higher lightness, airy pastel-bright feel
      // Harsh tune: high saturation, punchy contrast, fast reaction
      const lightTune = clamp(audio.spectralCentroid * audio.softness * 1.5, 0, 1);
      const baseSat =
        52 +
        audio.harshness * 42 * vi -
        audio.softness * 14 +
        audio.intensity * 18;
      const baseLight =
        (24 +
          bass * 18 * vi +
          mid * 12 * vi +
          lightTune * 24 +
          this.vocalPopEnvelope * (this.id === 'solid-vocal' ? 28 : 14) * vi) *
        clamp(settings.brightness, 0.3, 1.65);

      const speedFactor =
        (this.id === 'solid-vocal' ? 6.5 : 3.2) *
        settings.colorTransitionSpeed *
        (0.7 + audio.harshness * 1.1);
      const t = clamp(1 - Math.exp(-dt * speedFactor), 0, 1);

      this.currentHue = lerpAngle(this.currentHue, targetHue, t);
      this.currentSat = lerp(this.currentSat, clamp(baseSat, 22, 100), t);
      this.currentLight = lerp(this.currentLight, clamp(baseLight, 10, 86), t);
    }

    hslToRgbInto(this.currentHue, this.currentSat, this.currentLight, this.outColor);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = `rgb(${this.outColor.r}, ${this.outColor.g}, ${this.outColor.b})`;
    ctx.fillRect(0, 0, width, height);

    // Subtle vocal pop edge vignette / glow so lyrics feel tactile yet still solid
    if (this.vocalPopEnvelope > 0.05 && this.id === 'solid-vocal') {
      const popAlpha = clamp(this.vocalPopEnvelope * 0.28 * vi, 0, 0.38);
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.15,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.75
      );
      grad.addColorStop(0, `rgba(255,255,255,${popAlpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
  }
}
