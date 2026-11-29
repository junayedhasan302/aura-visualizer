import type { VisualizerContext, VisualizerMode, VisualizerRenderer } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';
import { drawAmbientOrbs, drawDynamicBackground } from './baseLayers';

export type PsychedelicMode = Extract<
  VisualizerMode,
  | 'lsd-kaleido'
  | 'liquid-melt'
  | 'fractal-bloom'
  | 'chromatic-echo'
  | 'breathing-wall'
  | 'dmt-tunnel'
  | 'aurora-hallucination'
  | 'spiral-hypnosis'
  | 'moire-waves'
  | 'cosmic-eye'
  | 'mushroom-glow'
  | 'prism-split'
  | 'zen-trance'
  | 'electric-lotus'
  | 'time-warp'
  | 'neural-web'
  | 'infinity-mirror'
  | 'op-art'
  | 'astral-drift'
  | 'psy-smoke'
>;

export class PsychedelicVisualizer implements VisualizerRenderer {
  public readonly id: PsychedelicMode;
  public readonly name: string;

  private nodes: Array<{ x: number; y: number; p: number; s: number }> = [];

  constructor(id: PsychedelicMode, name: string) {
    this.id = id;
    this.name = name;
  }

  public init(width: number, height: number, qualityScale: number): void {
    const count = Math.round(52 * qualityScale);
    this.nodes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      p: Math.random() * Math.PI * 2,
      s: 0.6 + Math.random() * 1.4,
    }));
  }

  public resize(width: number, height: number, qualityScale: number): void {
    if (this.nodes.length === 0) this.init(width, height, qualityScale);
  }

  public render(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const inst = audio.instruments;
    const vi = settings.visualIntensity;
    const speed = settings.animationSpeed;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const minDim = Math.min(width, height);

    drawDynamicBackground(context, opacity, 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    switch (this.id) {
      case 'lsd-kaleido': {
        const folds = 12;
        ctx.translate(cx, cy);
        for (let f = 0; f < folds; f++) {
          ctx.save();
          ctx.rotate((f / folds) * Math.PI * 2 + inst.beatPhase * 0.14);
          for (let r = 1; r <= 5; r++) {
            const dist = minDim * (0.07 * r) * (1 + inst.kick * 0.28 * vi);
            const size = minDim * (0.025 + inst.guitar * 0.045 * vi);
            const c = r % 3 === 0 ? palette.kickColor : r % 3 === 1 ? palette.guitarColor : palette.vocalColor;
            ctx.fillStyle = hsla(c, 0.28 + inst.vocals * 0.32 * vi, 10);
            ctx.beginPath();
            ctx.ellipse(dist, Math.sin(time + r) * 18, size * 1.4, size * 0.7, time * 0.4 + r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        break;
      }

      case 'liquid-melt': {
        for (let w = 0; w < 6; w++) {
          const baseY = height * (0.16 + w * 0.14);
          const c = w % 3 === 0 ? palette.kickColor : w % 3 === 1 ? palette.guitarColor : palette.vocalColor;
          ctx.beginPath();
          for (let x = 0; x <= width + 18; x += 18) {
            const nx = x / width;
            const melt =
              Math.sin(nx * 6 + time * 0.8 * speed + w) * (34 + inst.kick * 75 * vi) +
              Math.cos(nx * 11 - time * 1.1 * speed) * (16 + inst.guitar * 45 * vi);
            const y = baseY + melt;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = hsla(c, 0.35 + inst.vocals * 0.35 * vi, 12);
          ctx.lineWidth = 22 + inst.bassGuitar * 24 * vi;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        break;
      }

      case 'fractal-bloom': {
        ctx.translate(cx, cy);
        const rings = 6;
        for (let k = 0; k < rings; k++) {
          const petals = 6 + k * 2;
          const r = minDim * (0.08 + k * 0.062) * (1 + inst.beatPulse * 0.16 * vi);
          const c = k % 2 === 0 ? palette.guitarColor : palette.vocalColor;
          ctx.save();
          ctx.rotate(time * (0.12 * (k % 2 === 0 ? 1 : -1)) * speed);
          for (let i = 0; i < petals; i++) {
            const a = (i / petals) * Math.PI * 2;
            ctx.fillStyle = hsla(c, 0.18 + inst.vocals * 0.25 * vi, 10);
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r, Math.sin(a) * r, minDim * (0.04 + inst.hihat * 0.03 * vi), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        break;
      }

      case 'chromatic-echo': {
        const channels = [palette.kickColor, palette.guitarColor, palette.hihatColor];
        for (let ch = 0; ch < 3; ch++) {
          const offset = (ch - 1) * (12 + inst.snare * 34 * vi);
          ctx.strokeStyle = hsla(channels[ch], 0.55, 14);
          ctx.lineWidth = 2.5 + inst.kick * 2.5 * vi;
          ctx.beginPath();
          const wf = audio.waveform;
          const step = Math.max(4, Math.floor(wf.length / 160));
          for (let i = 0; i < wf.length; i += step) {
            const x = (i / (wf.length - 1)) * width + offset;
            const y = cy + (wf[i] ?? 0) * height * (0.24 + inst.guitar * 0.14 * vi) + Math.sin(time + ch) * 14;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        break;
      }

      case 'breathing-wall': {
        const cols = 10;
        const rows = 6;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = ((c + 0.5) / cols) * width;
            const y = ((r + 0.5) / rows) * height;
            const breathe = Math.sin(time * 1.4 * speed + c * 0.5 + r * 0.5);
            const rad = minDim * (0.045 + breathe * 0.015 + inst.kick * 0.04 * vi);
            const color = (r + c) % 2 === 0 ? palette.guitarColor : palette.vocalColor;
            ctx.strokeStyle = hsla(color, 0.25 + inst.vocals * 0.35 * vi, 10);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, Math.max(4, rad), 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        break;
      }

      case 'dmt-tunnel': {
        for (let i = 0; i < 14; i++) {
          const p = ((time * (0.35 + inst.kick * 0.5 * vi) * speed + i / 14) % 1);
          const r = Math.pow(p, 1.7) * minDim * 0.72;
          const c = i % 3 === 0 ? palette.kickColor : i % 3 === 1 ? palette.guitarColor : palette.hihatColor;
          ctx.strokeStyle = hsla(c, p * (0.5 + inst.vocals * 0.4 * vi), 14);
          ctx.lineWidth = 2 + p * 3;
          ctx.beginPath();
          for (let s = 0; s <= 8; s++) {
            const a = (s / 8) * Math.PI * 2 + time * 0.25 + p * 1.5;
            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        break;
      }

      case 'aurora-hallucination': {
        drawAmbientOrbs(context, palette, opacity, 4, 1.35);
        for (let i = 0; i < 4; i++) {
          const grad = ctx.createRadialGradient(
            cx + Math.sin(time * 0.7 + i) * width * 0.25,
            cy + Math.cos(time * 0.6 + i) * height * 0.2,
            0,
            cx,
            cy,
            minDim * (0.45 + inst.vocals * 0.25 * vi)
          );
          grad.addColorStop(0, rgba(i % 2 === 0 ? palette.vocalColor : palette.hihatColor, 0.22));
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
        }
        break;
      }

      case 'spiral-hypnosis': {
        ctx.translate(cx, cy);
        for (let arm = 0; arm < 4; arm++) {
          ctx.beginPath();
          for (let i = 0; i < 80; i++) {
            const t = i / 80;
            const a = t * Math.PI * 6 + (arm / 4) * Math.PI * 2 + time * 0.9 * speed;
            const r = t * minDim * (0.46 + inst.kick * 0.08 * vi);
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = hsla(arm % 2 === 0 ? palette.guitarColor : palette.vocalColor, 0.45 + inst.vocals * 0.35 * vi, 12);
          ctx.lineWidth = 3 + inst.bassGuitar * 4 * vi;
          ctx.stroke();
        }
        break;
      }

      case 'moire-waves': {
        for (let g = 0; g < 2; g++) {
          const ox = cx + Math.sin(time * 0.5 * speed + g * Math.PI) * (40 + inst.guitar * 80 * vi);
          const oy = cy + Math.cos(time * 0.4 * speed + g * Math.PI) * (30 + inst.kick * 60 * vi);
          ctx.strokeStyle = hsla(g === 0 ? palette.kickColor : palette.hihatColor, 0.28 + inst.hihat * 0.25 * vi, 10);
          ctx.lineWidth = 1.6;
          for (let r = 20; r < minDim * 0.65; r += 18) {
            ctx.beginPath();
            ctx.arc(ox, oy, r, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        break;
      }

      case 'cosmic-eye': {
        const irisR = minDim * (0.2 + inst.kick * 0.06 * vi);
        const pupilR = irisR * (0.35 + inst.vocals * 0.25 * vi);
        const grad = ctx.createRadialGradient(cx, cy, pupilR, cx, cy, irisR * 1.4);
        grad.addColorStop(0, rgba(palette.vocalColor, 0.85));
        grad.addColorStop(0.5, rgba(palette.guitarColor, 0.45));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, irisR * 1.6, irisR * 0.95, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = rgba(palette.hihatColor, 0.7);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'mushroom-glow': {
        for (let i = 0; i < 7; i++) {
          const mx = width * (0.14 + i * 0.12);
          const my = height * 0.65 + Math.sin(time + i) * 18;
          const capR = minDim * (0.045 + (i % 3) * 0.015 + inst.kick * 0.03 * vi);
          ctx.fillStyle = hsla(i % 2 === 0 ? palette.guitarColor : palette.vocalColor, 0.55 + inst.vocals * 0.35 * vi, 14);
          ctx.beginPath();
          ctx.arc(mx, my, capR, Math.PI, 0);
          ctx.fill();
          ctx.strokeStyle = rgba(palette.hihatColor, 0.4);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(mx, height);
          ctx.stroke();
        }
        break;
      }

      case 'prism-split': {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + time * 0.25 * speed;
          const c = i % 3 === 0 ? palette.kickColor : i % 3 === 1 ? palette.guitarColor : palette.hihatColor;
          ctx.strokeStyle = hsla(c, 0.4 + inst.hihat * 0.4 * vi, 14);
          ctx.lineWidth = 14 + inst.guitar * 18 * vi;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a) * width, cy + Math.sin(a) * width);
          ctx.stroke();
        }
        break;
      }

      case 'zen-trance': {
        drawAmbientOrbs(context, palette, opacity, 5, 1.45);
        const r = minDim * (0.24 + inst.vocals * 0.1 * vi);
        ctx.strokeStyle = rgba(palette.highlight, 0.28 + inst.beatPulse * 0.25 * vi);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'electric-lotus': {
        ctx.translate(cx, cy);
        for (let layer = 0; layer < 3; layer++) {
          const petals = 10 + layer * 4;
          const r = minDim * (0.14 + layer * 0.1) * (1 + inst.kick * 0.2 * vi);
          const c = layer === 0 ? palette.vocalColor : layer === 1 ? palette.guitarColor : palette.hihatColor;
          ctx.save();
          ctx.rotate(time * (0.15 * (layer % 2 === 0 ? 1 : -1)));
          for (let i = 0; i < petals; i++) {
            ctx.save();
            ctx.rotate((i / petals) * Math.PI * 2);
            ctx.strokeStyle = hsla(c, 0.55 + inst.vocals * 0.35 * vi, 14);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(r * 0.5, -r * 0.25, r, 0);
            ctx.quadraticCurveTo(r * 0.5, r * 0.25, 0, 0);
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        }
        break;
      }

      case 'time-warp': {
        const lines = 14;
        for (let i = 0; i < lines; i++) {
          const yBase = (i / (lines - 1)) * height;
          ctx.beginPath();
          for (let x = 0; x <= width; x += 24) {
            const d = Math.hypot(x - cx, yBase - cy);
            const bend = Math.exp(-d / (minDim * 0.4)) * (40 + inst.kick * 90 * vi) * Math.sin(time * 2 - d * 0.02);
            const y = yBase + bend;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = hsla(i % 2 === 0 ? palette.guitarColor : palette.hihatColor, 0.35, 10);
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        break;
      }

      case 'neural-web': {
        const maxD = minDim * 0.24;
        for (let i = 0; i < this.nodes.length; i++) {
          const n = this.nodes[i];
          n.x += Math.cos(time * 0.5 + n.p) * 22 * deltaTime;
          n.y += Math.sin(time * 0.5 + n.p) * 22 * deltaTime;
          ctx.fillStyle = rgba(palette.vocalColor, 0.65 + inst.vocals * 0.35);
          ctx.beginPath();
          ctx.arc(n.x, n.y, 2.5 + inst.hihat * 4 * vi, 0, Math.PI * 2);
          ctx.fill();
          for (let j = i + 1; j < this.nodes.length; j++) {
            const m = this.nodes[j];
            const d = Math.hypot(n.x - m.x, n.y - m.y);
            if (d < maxD) {
              ctx.strokeStyle = rgba(palette.guitarColor, (1 - d / maxD) * (0.2 + inst.guitar * 0.55 * vi));
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(n.x, n.y);
              ctx.lineTo(m.x, m.y);
              ctx.stroke();
            }
          }
        }
        break;
      }

      case 'infinity-mirror': {
        for (let i = 0; i < 12; i++) {
          const p = (i + 1) / 12;
          const w = width * p * (0.85 + inst.kick * 0.1 * vi);
          const h = height * p * (0.85 + inst.kick * 0.1 * vi);
          const c = i % 2 === 0 ? palette.kickColor : palette.vocalColor;
          ctx.strokeStyle = hsla(c, 0.25 + (1 - p) * 0.55, 14);
          ctx.lineWidth = 2 + inst.beatPulse * 2 * vi;
          ctx.strokeRect(cx - w * 0.5, cy - h * 0.5, w, h);
        }
        break;
      }

      case 'op-art': {
        for (let i = 0; i < 16; i++) {
          const r = (i + 1) * (minDim * 0.04) * (1 + Math.sin(time * 1.6 + i * 0.4) * 0.08 + inst.kick * 0.12 * vi);
          ctx.strokeStyle = hsla(i % 2 === 0 ? palette.guitarColor : palette.hihatColor, 0.38 + inst.snare * 0.35 * vi, 10);
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }

      case 'astral-drift': {
        drawAmbientOrbs(context, palette, opacity, 3, 1.3);
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          for (let x = 0; x <= width; x += 24) {
            const y =
              height * (0.25 + i * 0.12) +
              Math.sin(x * 0.005 + time * 0.5 * speed + i) * (40 + inst.vocals * 70 * vi);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = hsla(palette.vocalColor, 0.22 + inst.guitar * 0.25 * vi, 14);
          ctx.lineWidth = 18;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        break;
      }

      case 'psy-smoke': {
        for (let i = 0; i < 24; i++) {
          const n = this.nodes[i % this.nodes.length];
          n.y -= (28 + inst.kick * 75 * vi) * speed * deltaTime;
          n.x += Math.sin(time + n.p) * 30 * deltaTime;
          if (n.y < -120) {
            n.y = height + 120;
            n.x = width * (0.2 + Math.random() * 0.6);
          }
          const r = minDim * (0.12 + inst.vocals * 0.1 * vi);
          const c = i % 3 === 0 ? palette.kickColor : i % 3 === 1 ? palette.guitarColor : palette.hihatColor;
          const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r);
          grad.addColorStop(0, hsla(c, 0.2 + inst.guitar * 0.2 * vi, 12));
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
    }

    ctx.restore();
  }
}
