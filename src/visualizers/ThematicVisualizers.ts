import type { VisualizerContext, VisualizerMode, VisualizerRenderer } from '../types/visualizer';
import { hsla, rgba } from '../utils/colorUtils';
import { drawAmbientOrbs, drawDynamicBackground } from './baseLayers';

export type ThematicMode = Extract<
  VisualizerMode,
  | 'milky-way'
  | 'nebula'
  | 'borealis'
  | 'birds'
  | 'ocean-fish'
  | 'guitar-strings'
  | 'smoke'
  | 'fireflies'
  | 'lightning'
  | 'rainforest'
  | 'sakura'
  | 'lava-lamp'
  | 'sunburst'
  | 'heartbeat'
  | 'vinyl'
  | 'snowfall'
  | 'black-hole'
  | 'jellyfish'
  | 'constellation'
  | 'sand-dunes'
  | 'tunnel'
  | 'watercolor'
  | 'fireworks'
  | 'comet'
  | 'crystal'
>;

interface Agent2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  hueType: 0 | 1 | 2;
}

export class ThematicVisualizer implements VisualizerRenderer {
  public readonly id: ThematicMode;
  public readonly name: string;

  private agents: Agent2D[] = [];
  private sparks: FireworkParticle[] = [];
  private boltTimer = 0;
  private boltX = 0.5;
  private ecgHistory: number[] = [];

  constructor(id: ThematicMode, name: string) {
    this.id = id;
    this.name = name;
  }

  public init(width: number, height: number, qualityScale: number): void {
    const count = Math.round(75 * qualityScale);
    this.agents = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 20 + Math.random() * 60,
      vy: (Math.random() - 0.5) * 30,
      size: 2 + Math.random() * 6,
      phase: Math.random() * Math.PI * 2,
    }));
    this.ecgHistory = new Array(120).fill(0);
  }

  public resize(width: number, height: number, qualityScale: number): void {
    if (this.agents.length === 0) this.init(width, height, qualityScale);
  }

  public render(context: VisualizerContext, opacity: number): void {
    switch (this.id) {
      case 'milky-way':
        this.renderMilkyWay(context, opacity);
        break;
      case 'nebula':
        this.renderNebula(context, opacity);
        break;
      case 'borealis':
        this.renderBorealis(context, opacity);
        break;
      case 'birds':
        this.renderBirds(context, opacity);
        break;
      case 'ocean-fish':
        this.renderOceanFish(context, opacity);
        break;
      case 'guitar-strings':
        this.renderGuitarStrings(context, opacity);
        break;
      case 'smoke':
        this.renderSmoke(context, opacity);
        break;
      case 'fireflies':
        this.renderFireflies(context, opacity);
        break;
      case 'lightning':
        this.renderLightning(context, opacity);
        break;
      case 'rainforest':
        this.renderNeonRain(context, opacity);
        break;
      case 'sakura':
        this.renderSakura(context, opacity);
        break;
      case 'lava-lamp':
        this.renderLavaLamp(context, opacity);
        break;
      case 'sunburst':
        this.renderSunburst(context, opacity);
        break;
      case 'heartbeat':
        this.renderHeartbeat(context, opacity);
        break;
      case 'vinyl':
        this.renderVinyl(context, opacity);
        break;
      case 'snowfall':
        this.renderSnowfall(context, opacity);
        break;
      case 'black-hole':
        this.renderBlackHole(context, opacity);
        break;
      case 'jellyfish':
        this.renderJellyfish(context, opacity);
        break;
      case 'constellation':
        this.renderConstellation(context, opacity);
        break;
      case 'sand-dunes':
        this.renderSandDunes(context, opacity);
        break;
      case 'tunnel':
        this.renderTunnel(context, opacity);
        break;
      case 'watercolor':
        this.renderWatercolor(context, opacity);
        break;
      case 'fireworks':
        this.renderFireworks(context, opacity);
        break;
      case 'comet':
        this.renderComet(context, opacity);
        break;
      case 'crystal':
        this.renderCrystal(context, opacity);
        break;
    }
  }

  private renderMilkyWay(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 3);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    // Diagonal galactic dust band
    ctx.save();
    ctx.translate(width * 0.5, height * 0.5);
    ctx.rotate(-0.42 + Math.sin(time * 0.08) * 0.05);
    const bandH = height * (0.26 + bass * 0.14 * vi);
    const grad = ctx.createLinearGradient(0, -bandH, 0, bandH);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, rgba(palette.primary, 0.25 + mid * 0.28 * vi));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-width, -bandH, width * 2, bandH * 2);

    // Dense star clusters along the band
    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      const sx = ((a.x / width) - 0.5) * width * 1.4;
      const sy = Math.sin(a.phase * 3 + sx * 0.004) * bandH * 0.65;
      const r = (a.size * 0.35) * (1 + treble * 1.2 * vi);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + a.phase));
      ctx.fillStyle = rgba(i % 3 === 0 ? palette.highlight : palette.accent, twinkle);
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  private renderNebula(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + time * 0.12 * settings.animationSpeed;
      const dist = Math.min(width, height) * (0.14 + (i % 3) * 0.08);
      const cx = width * 0.5 + Math.cos(angle) * dist;
      const cy = height * 0.5 + Math.sin(angle * 0.8) * dist;
      const r = Math.min(width, height) * (0.24 + bass * 0.18 * vi + (i % 2) * mid * 0.12 * vi);
      const color = i % 3 === 0 ? palette.primary : i % 3 === 1 ? palette.secondary : palette.accent;

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, hsla(color, 0.24 + treble * 0.22 * vi, 8));
      grad.addColorStop(0.5, hsla(color, 0.08, 0));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderBorealis(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let layer = 0; layer < 6; layer++) {
      const baseY = height * (0.18 + layer * 0.11);
      const color = layer % 3 === 0 ? palette.primary : layer % 3 === 1 ? palette.secondary : palette.accent;
      ctx.beginPath();
      const step = Math.max(14, Math.floor(width / 50));
      for (let x = 0; x <= width + step; x += step) {
        const y =
          baseY +
          Math.sin(x * 0.004 + time * (0.5 + layer * 0.12) * settings.animationSpeed + layer) *
            (height * 0.06 + bass * height * 0.1 * vi);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(width + step, baseY - height * 0.22);
      ctx.lineTo(0, baseY - height * 0.22);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - height * 0.22, 0, baseY + height * 0.08);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.65, hsla(color, 0.16 + mid * 0.24 * vi, 10));
      grad.addColorStop(1, hsla(palette.highlight, 0.12 + treble * 0.2 * vi, 12));
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();
  }

  private renderBirds(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 0);
    drawAmbientOrbs(context, palette, opacity * 0.9, 2, 1.3);

    ctx.save();
    ctx.globalAlpha = opacity;
    const birdCount = Math.min(28, Math.round(this.agents.length * 0.4));

    for (let i = 0; i < birdCount; i++) {
      const b = this.agents[i];
      b.x += (b.vx * (0.8 + mid * 1.8 * vi)) * settings.animationSpeed * deltaTime;
      b.y += Math.sin(time * 1.5 + b.phase) * (18 + bass * 45 * vi) * deltaTime;
      if (b.x > width + 40) {
        b.x = -40;
        b.y = height * (0.15 + Math.random() * 0.55);
      }

      const flap = Math.sin(time * (6 + treble * 8 * vi) + b.phase) * (8 + bass * 8 * vi);
      const wing = 10 + b.size * 1.8;

      ctx.strokeStyle = hsla(palette.highlight, 0.72 + audio.intensity * 0.28, 18);
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x - wing, b.y - flap);
      ctx.quadraticCurveTo(b.x - wing * 0.4, b.y - flap * 0.6, b.x, b.y);
      ctx.quadraticCurveTo(b.x + wing * 0.4, b.y - flap * 0.6, b.x + wing, b.y - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderOceanFish(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    // Rising bubbles
    const bubbleCount = Math.min(45, this.agents.length);
    for (let i = 0; i < bubbleCount; i++) {
      const b = this.agents[i];
      b.y -= (25 + treble * 110 * vi + bass * 50 * vi) * settings.animationSpeed * deltaTime;
      b.x += Math.sin(time * 2 + b.phase) * 18 * deltaTime;
      if (b.y < -20) {
        b.y = height + 20;
        b.x = Math.random() * width;
      }
      const r = 2 + (b.size * 0.9) * (1 + bass * 0.7 * vi);
      ctx.strokeStyle = rgba(palette.highlight, 0.35 + treble * 0.45 * vi);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Swimming luminous fish silhouettes
    const fishCount = 14;
    for (let i = 0; i < fishCount; i++) {
      const f = this.agents[i];
      const dir = i % 2 === 0 ? 1 : -1;
      const fx = ((f.x + time * (35 + mid * 75 * vi) * dir * settings.animationSpeed) % (width + 120) + (width + 120)) % (width + 120) - 60;
      const fy = height * (0.2 + ((i * 0.058) % 0.65)) + Math.sin(time * 1.8 + f.phase) * (12 + bass * 24 * vi);
      const bodyLen = 18 + f.size * 2.4;
      const bodyH = bodyLen * 0.38;

      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(dir, 1);
      ctx.fillStyle = hsla(i % 2 === 0 ? palette.secondary : palette.accent, 0.5 + audio.intensity * 0.4, 12);
      ctx.beginPath();
      ctx.ellipse(0, 0, bodyLen * 0.6, bodyH, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tail fin
      const wag = Math.sin(time * 7 + f.phase) * 5;
      ctx.beginPath();
      ctx.moveTo(-bodyLen * 0.55, 0);
      ctx.lineTo(-bodyLen * 0.95, -bodyH * 0.9 + wag);
      ctx.lineTo(-bodyLen * 0.95, bodyH * 0.9 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private renderGuitarStrings(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const strings = 6;
    for (let s = 0; s < strings; s++) {
      const baseY = height * (0.22 + (s / (strings - 1)) * 0.56);
      const bandEnergy = s < 2 ? bass : s < 4 ? mid : treble;
      const color = s < 2 ? palette.primary : s < 4 ? palette.secondary : palette.accent;
      const amp = (4 + bandEnergy * 65 * vi) * Math.sin(time * (16 + s * 6) * settings.animationSpeed);

      ctx.beginPath();
      const segs = 60;
      for (let i = 0; i <= segs; i++) {
        const nx = i / segs;
        const envelope = Math.sin(nx * Math.PI);
        const y = baseY + Math.sin(nx * Math.PI * (1 + (s % 3))) * amp * envelope;
        const x = nx * width;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.shadowColor = rgba(color, 0.85);
      ctx.shadowBlur = 12 + bandEnergy * 18 * vi;
      ctx.strokeStyle = hsla(color, 0.75 + bandEnergy * 0.25, 16);
      ctx.lineWidth = 3.2 - s * 0.35;
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderSmoke(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const puffs = Math.min(34, this.agents.length);
    for (let i = 0; i < puffs; i++) {
      const p = this.agents[i];
      p.y -= (20 + bass * 75 * vi + mid * 45 * vi) * settings.animationSpeed * deltaTime;
      p.x += Math.sin(time * 0.9 + p.phase) * (25 + treble * 40 * vi) * deltaTime;
      if (p.y < -120) {
        p.y = height + 100;
        p.x = width * (0.25 + Math.random() * 0.5);
      }

      const r = Math.min(width, height) * (0.1 + (p.size / 10) * 0.14) * (1 + bass * 0.5 * vi);
      const color = i % 3 === 0 ? palette.primary : i % 3 === 1 ? palette.secondary : palette.accent;
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      grad.addColorStop(0, hsla(color, 0.14 + audio.intensity * 0.18 * vi, 8));
      grad.addColorStop(0.55, hsla(color, 0.05, 0));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderFireflies(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < this.agents.length; i++) {
      const f = this.agents[i];
      f.x += Math.cos(time * 0.7 + f.phase) * 32 * settings.animationSpeed * deltaTime;
      f.y += Math.sin(time * 0.9 + f.phase * 1.3) * 28 * settings.animationSpeed * deltaTime;
      if (f.x < 0) f.x = width;
      if (f.x > width) f.x = 0;
      if (f.y < 0) f.y = height;
      if (f.y > height) f.y = 0;

      const pulse = 0.25 + 0.75 * Math.abs(Math.sin(time * 2.5 + f.phase)) * (0.4 + audio.vocalEnergy * 0.9 * vi);
      const r = (4 + f.size * 1.6) * (1 + treble * 0.8 * vi);
      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r * 2);
      grad.addColorStop(0, rgba(palette.highlight, pulse));
      grad.addColorStop(0.4, rgba(palette.accent, pulse * 0.4));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderLightning(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, deltaTime, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 3);
    if (deltaTime > 0 && (audio.spectralFlux > 0.26 || bass > 0.65) && this.boltTimer <= 0) {
      this.boltTimer = 0.22;
      this.boltX = 0.15 + Math.random() * 0.7;
    }
    this.boltTimer = Math.max(0, this.boltTimer - deltaTime);

    if (this.boltTimer > 0) {
      ctx.save();
      ctx.globalAlpha = opacity * (this.boltTimer / 0.22);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = hsla(palette.highlight, 0.95, 22);
      ctx.shadowColor = rgba(palette.accent, 0.95);
      ctx.shadowBlur = 24;
      ctx.lineWidth = 2.5 + treble * 3 * vi;

      let x = width * this.boltX;
      let y = 0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      while (y < height) {
        y += height / 14;
        x += (Math.random() - 0.5) * 90;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderNeonRain(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, deltaTime, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < this.agents.length; i++) {
      const r = this.agents[i];
      r.y += (260 + treble * 520 * vi) * settings.animationSpeed * deltaTime;
      r.x += 55 * deltaTime;
      if (r.y > height + 40) {
        r.y = -40;
        r.x = Math.random() * width;
      }
      if (r.x > width + 20) r.x = -20;

      ctx.strokeStyle = rgba(i % 2 === 0 ? palette.secondary : palette.accent, 0.45 + bass * 0.45 * vi);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 6, r.y - (18 + treble * 34 * vi));
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderSakura(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { bass, mid } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 0);
    drawAmbientOrbs(context, palette, opacity * 0.85, 2, 1.3);

    ctx.save();
    ctx.globalAlpha = opacity;
    const count = Math.min(48, this.agents.length);
    for (let i = 0; i < count; i++) {
      const p = this.agents[i];
      p.y += (35 + bass * 65 * vi) * settings.animationSpeed * deltaTime;
      p.x += (28 + Math.sin(time * 1.4 + p.phase) * 35 + mid * 40 * vi) * settings.animationSpeed * deltaTime;
      if (p.y > height + 20) {
        p.y = -20;
        p.x = Math.random() * width;
      }
      if (p.x > width + 20) p.x = -20;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(time * 1.2 + p.phase);
      ctx.fillStyle = hsla(palette.accent, 0.65, 20);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private renderLavaLamp(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < 7; i++) {
      const x = width * (0.2 + (i / 6) * 0.6) + Math.sin(time * 0.4 + i) * 60;
      const y = height * 0.5 + Math.cos(time * (0.35 + i * 0.06) * settings.animationSpeed + i * 1.3) * height * 0.3;
      const r = Math.min(width, height) * (0.12 + (i % 3) * 0.04 + bass * 0.09 * vi);
      const color = i % 2 === 0 ? palette.primary : palette.secondary;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, hsla(color, 0.72 + mid * 0.25 * vi, 12));
      grad.addColorStop(0.7, hsla(color, 0.32, 0));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderSunburst(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.hypot(cx, cy);

    drawDynamicBackground(context, opacity, 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const rays = 18;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + time * 0.18 * settings.animationSpeed;
      const spread = 0.05 + bass * 0.08 * vi;
      ctx.fillStyle = rgba(i % 2 === 0 ? palette.primary : palette.accent, 0.14 + treble * 0.22 * vi);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - spread) * maxR, cy + Math.sin(a - spread) * maxR);
      ctx.lineTo(cx + Math.cos(a + spread) * maxR, cy + Math.sin(a + spread) * maxR);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private renderHeartbeat(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, deltaTime, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cy = height * 0.5;

    drawDynamicBackground(context, opacity, 2);
    if (deltaTime > 0) {
      this.ecgHistory.push((bass * 0.8 + audio.spectralFlux * 0.9) * (Math.random() > 0.5 ? 1 : -0.5));
      if (this.ecgHistory.length > 120) this.ecgHistory.shift();
    }

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hsla(palette.highlight, 0.9, 14);
    ctx.shadowColor = rgba(palette.primary, 0.95);
    ctx.shadowBlur = 18;
    ctx.lineWidth = 2.5 + treble * 2 * vi;

    ctx.beginPath();
    for (let i = 0; i < this.ecgHistory.length; i++) {
      const x = (i / (this.ecgHistory.length - 1)) * width;
      const y = cy - this.ecgHistory[i] * height * 0.34 * vi;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  private renderVinyl(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.min(width, height) * 0.38;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.8 * settings.animationSpeed);

    for (let i = 1; i <= 14; i++) {
      const r = (i / 14) * maxR * (1 + bass * 0.08 * vi);
      ctx.strokeStyle = rgba(i % 2 === 0 ? palette.primary : palette.secondary, 0.25 + mid * 0.4 * vi);
      ctx.lineWidth = 1.5 + (audio.smoothedSpectrum[i * 4] ?? 0) * 4 * vi;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = rgba(palette.accent, 0.75 + treble * 0.25);
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderSnowfall(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 1);
    ctx.save();
    ctx.globalAlpha = opacity;

    for (let i = 0; i < this.agents.length; i++) {
      const s = this.agents[i];
      s.y += (22 + treble * 65 * vi) * settings.animationSpeed * deltaTime;
      s.x += Math.sin(time * 0.8 + s.phase) * 20 * deltaTime;
      if (s.y > height + 10) {
        s.y = -10;
        s.x = Math.random() * width;
      }
      ctx.fillStyle = rgba(palette.highlight, 0.4 + (s.size / 10) * 0.5);
      ctx.beginPath();
      ctx.arc(s.x, s.y, 1.5 + s.size * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderBlackHole(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const coreR = Math.min(width, height) * (0.13 + bass * 0.04 * vi);

    drawDynamicBackground(context, opacity, 3);
    ctx.save();
    ctx.globalAlpha = opacity;

    // Accretion disk
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.25);
    ctx.scale(1, 0.34);
    for (let i = 0; i < 6; i++) {
      const r = coreR * (1.6 + i * 0.42);
      ctx.strokeStyle = hsla(i % 2 === 0 ? palette.primary : palette.accent, 0.45 + treble * 0.4 * vi, 12);
      ctx.lineWidth = 5 + bass * 6 * vi;
      ctx.beginPath();
      ctx.arc(0, 0, r, time * 0.5 + i, time * 0.5 + i + Math.PI * 1.65);
      ctx.stroke();
    }
    ctx.restore();

    // Event horizon
    ctx.fillStyle = '#020204';
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderJellyfish(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let j = 0; j < 5; j++) {
      const jx = width * (0.16 + j * 0.17) + Math.sin(time * 0.6 + j) * 28;
      const jy = height * 0.5 + Math.cos(time * 0.5 + j * 1.4) * height * 0.18;
      const bellR = Math.min(width, height) * (0.055 + bass * 0.03 * vi);
      const color = j % 2 === 0 ? palette.secondary : palette.accent;

      ctx.fillStyle = hsla(color, 0.45 + mid * 0.35 * vi, 14);
      ctx.beginPath();
      ctx.arc(jx, jy, bellR, Math.PI, 0);
      ctx.fill();

      ctx.strokeStyle = rgba(palette.highlight, 0.4 + treble * 0.4 * vi);
      ctx.lineWidth = 1.5;
      for (let t = -2; t <= 2; t++) {
        ctx.beginPath();
        ctx.moveTo(jx + t * (bellR * 0.32), jy);
        ctx.quadraticCurveTo(
          jx + t * (bellR * 0.45) + Math.sin(time * 3 + j + t) * 14,
          jy + bellR * 1.1,
          jx + t * (bellR * 0.25),
          jy + bellR * 2.2
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private renderConstellation(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, deltaTime, audio, palette, settings } = context;
    const { mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const count = Math.min(48, this.agents.length);
    const maxD = Math.min(width, height) * 0.22;
    for (let i = 0; i < count; i++) {
      const a = this.agents[i];
      a.x += Math.sin(time * 0.3 + a.phase) * 12 * deltaTime;
      a.y += Math.cos(time * 0.25 + a.phase) * 12 * deltaTime;

      ctx.fillStyle = rgba(palette.highlight, 0.75);
      ctx.beginPath();
      ctx.arc(a.x, a.y, 2 + treble * 3 * vi, 0, Math.PI * 2);
      ctx.fill();

      for (let j = i + 1; j < count; j++) {
        const b = this.agents[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < maxD) {
          ctx.strokeStyle = rgba(palette.secondary, (1 - d / maxD) * (0.25 + mid * 0.5 * vi));
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private renderSandDunes(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 0);
    ctx.save();
    ctx.globalAlpha = opacity;

    for (let d = 0; d < 5; d++) {
      const baseY = height * (0.45 + d * 0.11);
      const color = d % 2 === 0 ? palette.primary : palette.secondary;
      ctx.beginPath();
      for (let x = 0; x <= width + 20; x += 20) {
        const y =
          baseY +
          Math.sin(x * 0.003 + time * 0.35 * settings.animationSpeed + d * 1.2) *
            (height * 0.04 + bass * height * 0.08 * vi);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(width + 20, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = hsla(color, 0.25 + mid * 0.25 * vi, -d * 4);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderTunnel(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.hypot(cx, cy);

    drawDynamicBackground(context, opacity, 3);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < 12; i++) {
      const p = ((time * (0.6 + bass * 0.8 * vi) * settings.animationSpeed + i / 12) % 1);
      const r = Math.pow(p, 1.8) * maxR;
      ctx.strokeStyle = hsla(i % 2 === 0 ? palette.primary : palette.accent, p * (0.45 + treble * 0.5 * vi), 12);
      ctx.lineWidth = 1.5 + p * 3;
      ctx.beginPath();
      for (let s = 0; s <= 6; s++) {
        const a = (s / 6) * Math.PI * 2 + time * 0.3;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderWatercolor(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 0);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < 9; i++) {
      const x = width * (0.15 + ((i * 0.11) % 0.75)) + Math.sin(time * 0.3 + i) * 45;
      const y = height * (0.25 + ((i * 0.17) % 0.55)) + Math.cos(time * 0.25 + i) * 45;
      const r = Math.min(width, height) * (0.18 + bass * 0.14 * vi);
      const color = i % 3 === 0 ? palette.primary : i % 3 === 1 ? palette.secondary : palette.accent;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, hsla(color, 0.2 + (mid + treble) * 0.14 * vi, 14));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderFireworks(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, deltaTime, audio, palette, settings } = context;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 2);

    if (deltaTime > 0 && audio.spectralFlux > 0.28 && this.sparks.length < 180) {
      const bx = width * (0.18 + Math.random() * 0.64);
      const by = height * (0.15 + Math.random() * 0.45);
      const hueType = (Math.floor(Math.random() * 3) as 0 | 1 | 2);
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2 + Math.random() * 0.2;
        const spd = 80 + Math.random() * 200 * vi;
        this.sparks.push({ x: bx, y: by, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1, hueType });
      }
    }

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * deltaTime;
      s.y += s.vy * deltaTime;
      s.vy += 90 * deltaTime;
      s.life -= 0.85 * deltaTime;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      const c = s.hueType === 0 ? palette.primary : s.hueType === 1 ? palette.secondary : palette.accent;
      ctx.fillStyle = rgba(c, s.life);
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.5 * s.life + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderComet(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, treble } = audio.bands;
    const vi = settings.visualIntensity;

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    for (let c = 0; c < 4; c++) {
      const p = ((time * (0.28 + c * 0.08) * settings.animationSpeed + c * 0.25) % 1);
      const x = -80 + p * (width + 160);
      const y = height * (0.15 + c * 0.2) + Math.sin(p * Math.PI) * height * 0.12;
      const tail = 140 + treble * 160 * vi;

      const grad = ctx.createLinearGradient(x - tail, y - tail * 0.2, x, y);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, rgba(palette.highlight, 0.9));
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3 + bass * 3 * vi;
      ctx.beginPath();
      ctx.moveTo(x - tail, y - tail * 0.2);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderCrystal(context: VisualizerContext, opacity: number): void {
    const { ctx, width, height, time, audio, palette, settings } = context;
    const { bass, mid, treble } = audio.bands;
    const vi = settings.visualIntensity;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const minDim = Math.min(width, height);

    drawDynamicBackground(context, opacity, 2);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'screen';

    const shards = 12;
    for (let i = 0; i < shards; i++) {
      const a = (i / shards) * Math.PI * 2 + time * 0.15 * settings.animationSpeed;
      const len = minDim * (0.2 + (audio.smoothedSpectrum[i * 5] ?? 0) * 0.25 * vi + bass * 0.08);
      const w = minDim * 0.05;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = hsla(i % 2 === 0 ? palette.primary : palette.accent, 0.25 + (mid + treble) * 0.3 * vi, 12);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len * 0.65, -w);
      ctx.lineTo(len, 0);
      ctx.lineTo(len * 0.65, w);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
