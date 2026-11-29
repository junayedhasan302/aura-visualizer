import { vocabularyDB } from '../typography/VocabularyDatabase';
import type { VisualizerContext, VisualizerRenderer } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';
import { clamp } from '../utils/smoothing';
import { drawAmbientOrbs, drawDynamicBackground } from './baseLayers';

interface WordParticle {
  text: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  baseSize: number;
  rot: number;
  rotSpeed: number;
  band: 0 | 1 | 2;
  alpha: number;
}

/**
 * Full-screen 3D perspective Kinetic Typography visualizer.
 * Words fly from deep space toward the viewer, reacting to bass,
 * kick, snare, guitar, vocals, and hi-hats.
 */
export class KineticTypographyVisualizer implements VisualizerRenderer {
  public readonly id = 'kinetic-typography' as const;
  public readonly name = 'Kinetic Words';

  private words: WordParticle[] = [];
  private spawnAccum = 0;

  public init(_width: number, _height: number, qualityScale: number): void {
    const initial = Math.round(28 * qualityScale);
    this.words = Array.from({ length: initial }, () => this.createWord(true));
  }

  private createWord(randomDepth = false): WordParticle {
    return {
      text: vocabularyDB.nextWord(),
      x: (Math.random() - 0.5) * 1800,
      y: (Math.random() - 0.5) * 1100,
      z: randomDepth ? 180 + Math.random() * 1400 : 1450 + Math.random() * 350,
      vx: (Math.random() - 0.5) * 40,
      vy: (Math.random() - 0.5) * 40,
      vz: 140 + Math.random() * 210,
      baseSize: 22 + Math.random() * 44,
      rot: (Math.random() - 0.5) * 0.35,
      rotSpeed: (Math.random() - 0.5) * 0.25,
      band: (Math.floor(Math.random() * 3) as 0 | 1 | 2),
      alpha: 0,
    };
  }

  public render(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const inst = audio.instruments;
    const vi = settings.visualIntensity;
    const speed = settings.animationSpeed;
    const cx = width * 0.5;
    const cy = height * 0.5;

    drawDynamicBackground(context, opacity, 2);
    drawAmbientOrbs(context, palette, opacity * 0.65, 3, 1.25);

    const maxVisible = clamp(
      Math.round(36 * settings.particleDensity * context.qualityScale),
      12,
      65
    );

    if (deltaTime > 0) {
      this.spawnAccum += deltaTime * (2.5 + inst.hihat * 6 * vi);
      while (this.words.length < maxVisible && this.spawnAccum >= 1) {
        this.words.push(this.createWord(false));
        this.spawnAccum -= 1;
      }
      if (this.words.length > maxVisible) {
        this.words.length = maxVisible;
      }
    }

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Sort far-to-near for clean depth layering
    this.words.sort((a, b) => b.z - a.z);

    const forwardBoost = 1 + inst.kick * 2.2 * vi + inst.beatPulse * 1.4 * vi;

    for (let i = 0; i < this.words.length; i++) {
      const w = this.words[i];

      if (deltaTime > 0) {
        w.z -= w.vz * forwardBoost * speed * deltaTime;
        w.x += w.vx * (1 + inst.hihat * 2 * vi) * deltaTime;
        w.y += (w.vy + Math.sin(time * 2 + i) * inst.guitar * 55 * vi) * deltaTime;
        w.rot += w.rotSpeed * (1 + inst.snare * 2 * vi) * deltaTime;

        if (w.z <= 45) {
          Object.assign(w, this.createWord(false));
        }
      }

      const perspective = 520 / Math.max(45, w.z);
      const sx = cx + w.x * perspective;
      const sy = cy + w.y * perspective;

      // Frustum culling
      if (sx < -300 || sx > width + 300 || sy < -200 || sy > height + 200) {
        continue;
      }

      const depthFade = clamp(1 - w.z / 1650, 0, 1) * clamp((w.z - 55) / 140, 0, 1);
      const vocalBoost = 0.55 + inst.vocals * 0.45 * vi;
      const alpha = clamp(depthFade * vocalBoost, 0, 1);
      if (alpha < 0.02) continue;

      const scaleBump =
        1 +
        (w.band === 0 ? inst.kick * 0.38 : w.band === 1 ? inst.snare * 0.34 : inst.hihat * 0.25) *
          vi;
      const fontSize = clamp(w.baseSize * perspective * scaleBump, 10, 180);

      const color =
        w.band === 0
          ? palette.kickColor
          : w.band === 1
          ? palette.vocalColor
          : palette.hihatColor;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(w.rot);
      ctx.font = `600 ${fontSize.toFixed(1)}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
      ctx.shadowColor = rgba(color, alpha * 0.85);
      ctx.shadowBlur = 14 + inst.vocals * 18 * vi;
      ctx.fillStyle = hsla(color, alpha, 16);
      ctx.fillText(w.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }
}
