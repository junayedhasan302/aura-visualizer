import * as THREE from 'three';
import type { VisualizerContext, VisualizerMode, VisualizerRenderer } from '../types/visualizer';
import { drawAmbientOrbs, drawDynamicBackground } from './baseLayers';

export type ShaderModeId = 'aurora-fluid' | 'cloud-timelapse' | 'liquid-galaxy';

export type CloudPresetId =
  | 'aurora-sky'
  | 'purple-nebula'
  | 'ocean-clouds'
  | 'sunset-dreams'
  | 'cosmic-storm'
  | 'emerald-atmosphere'
  | 'rainbow-clouds'
  | 'midnight-galaxy';

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uBass;
  uniform float uMid;
  uniform float uTreble;
  uniform float uBeat;
  uniform float uIntensity;
  uniform float uFluidScale;
  uniform float uCloudDensity;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uAccent;
  uniform vec3 uBg;
  uniform int uMode; // 0 = aurora-fluid, 1 = cloud-timelapse, 2 = liquid-galaxy

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / min(uResolution.x, uResolution.y);
    float t = uTime * 0.25;

    // Domain warping
    vec2 q = vec2(
      fbm(uv * uFluidScale + vec2(0.0, t)),
      fbm(uv * uFluidScale + vec2(5.2, 1.3 - t * 0.8))
    );
    vec2 r = vec2(
      fbm(uv * (1.2 + uMid * 0.8) + 3.2 * q + vec2(1.7, 9.2) + t * 0.5),
      fbm(uv * (1.2 + uBass * 0.7) + 3.2 * q + vec2(8.3, 2.8) - t * 0.4)
    );

    float f = fbm(uv * (1.5 + uCloudDensity * 0.9) + r * (1.4 + uBass * 0.9));

    vec3 col = uBg;

    if (uMode == 0) {
      // Aurora Fluid: flowing curtains + liquid warp
      float ribbon = smoothstep(0.25, 0.85, sin(uv.y * 3.5 + f * 5.5 + t * 1.6) * 0.5 + 0.5);
      col = mix(uBg, uPrimary, clamp(f * 1.35 + uBass * 0.25, 0.0, 1.0));
      col = mix(col, uSecondary, clamp(ribbon * (0.55 + uMid * 0.55), 0.0, 1.0));
      col += uAccent * pow(clamp(f * ribbon, 0.0, 1.0), 2.2) * (0.65 + uTreble * 1.1 + uBeat * 0.5);
    } else if (uMode == 1) {
      // Cloud Timelapse: layered volumetric sky clouds
      float cloud1 = smoothstep(0.32 - uCloudDensity * 0.14, 0.88, f);
      float cloud2 = smoothstep(0.42, 0.95, fbm(uv * 2.6 - vec2(t * 1.3, 0.0) + q * 0.9));
      col = mix(uBg, uPrimary * 0.85, cloud1);
      col = mix(col, uSecondary, cloud2 * (0.65 + uMid * 0.35));
      float rim = pow(clamp(cloud1 - cloud2 * 0.5, 0.0, 1.0), 2.0);
      col += uAccent * rim * (0.5 + uTreble * 0.9 + uBeat * 0.6);
    } else {
      // Liquid Galaxy: cosmic nebula swirl + star specks
      float swirl = length(uv);
      float spiral = fbm(uv * 2.2 + r * 2.1 - swirl * (1.5 + uBass));
      col = mix(uBg, uPrimary, clamp(spiral * 1.2, 0.0, 1.0));
      col = mix(col, uSecondary, clamp(length(q) * 0.85, 0.0, 1.0));
      float stars = smoothstep(0.965, 0.999, hash(floor(gl_FragCoord.xy * 0.5)));
      col += uAccent * (pow(spiral, 3.0) * (0.8 + uTreble) + stars * (0.5 + uTreble * 0.8));
    }

    col *= (0.82 + uIntensity * 0.45);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

class SharedWebGLShaderHost {
  private static instance: SharedWebGLShaderHost | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.OrthographicCamera | null = null;
  private material: THREE.ShaderMaterial | null = null;
  private supported = true;

  public static getInstance(): SharedWebGLShaderHost {
    if (!SharedWebGLShaderHost.instance) {
      SharedWebGLShaderHost.instance = new SharedWebGLShaderHost();
    }
    return SharedWebGLShaderHost.instance;
  }

  private ensureInit(width: number, height: number): boolean {
    if (!this.supported) return false;
    if (this.renderer) return true;

    try {
      const canvas = document.createElement('canvas');
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(Math.max(2, Math.floor(width * 0.65)), Math.max(2, Math.floor(height * 0.65)), false);

      this.scene = new THREE.Scene();
      this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      this.material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uResolution: { value: new THREE.Vector2(width, height) },
          uBass: { value: 0 },
          uMid: { value: 0 },
          uTreble: { value: 0 },
          uBeat: { value: 0 },
          uIntensity: { value: 1 },
          uFluidScale: { value: 1.5 },
          uCloudDensity: { value: 1.0 },
          uPrimary: { value: new THREE.Color(0.1, 0.6, 0.8) },
          uSecondary: { value: new THREE.Color(0.5, 0.2, 0.9) },
          uAccent: { value: new THREE.Color(0.9, 0.4, 0.7) },
          uBg: { value: new THREE.Color(0.02, 0.02, 0.05) },
          uMode: { value: 0 },
        },
      });

      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
      this.scene.add(quad);
      return true;
    } catch {
      this.supported = false;
      return false;
    }
  }

  public renderToCanvas(context: VisualizerContext, modeIndex: number, opacity: number): boolean {
    const { ctx, width, height, time, audio, palette, settings, qualityScale } = context;
    if (!this.ensureInit(width, height) || !this.renderer || !this.scene || !this.camera || !this.material) {
      return false;
    }

    const scale = Math.min(0.85, Math.max(0.4, qualityScale * 0.75));
    const rw = Math.max(2, Math.floor(width * scale));
    const rh = Math.max(2, Math.floor(height * scale));
    if (this.renderer.domElement.width !== rw || this.renderer.domElement.height !== rh) {
      this.renderer.setSize(rw, rh, false);
    }

    const u = this.material.uniforms;
    u.uTime.value = time * settings.animationSpeed;
    u.uResolution.value.set(rw, rh);
    u.uBass.value = audio.bands.bass;
    u.uMid.value = audio.bands.mid;
    u.uTreble.value = audio.bands.treble;
    u.uBeat.value = audio.instruments.beatPulse;
    u.uIntensity.value = audio.intensity * settings.visualIntensity;
    u.uFluidScale.value = settings.fluidScale;
    u.uCloudDensity.value = settings.cloudDensity;
    u.uPrimary.value.setRGB(palette.primary.r / 255, palette.primary.g / 255, palette.primary.b / 255);
    u.uSecondary.value.setRGB(palette.secondary.r / 255, palette.secondary.g / 255, palette.secondary.b / 255);
    u.uAccent.value.setRGB(palette.accent.r / 255, palette.accent.g / 255, palette.accent.b / 255);
    u.uBg.value.setRGB(palette.background.r / 255, palette.background.g / 255, palette.background.b / 255);
    u.uMode.value = modeIndex;

    this.renderer.render(this.scene, this.camera);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.drawImage(this.renderer.domElement, 0, 0, width, height);
    ctx.restore();
    return true;
  }
}

export class WebGLShaderVisualizer implements VisualizerRenderer {
  public readonly id: VisualizerMode;
  public readonly name: string;
  private readonly modeIndex: number;

  constructor(id: ShaderModeId, name: string) {
    this.id = id;
    this.name = name;
    this.modeIndex = id === 'aurora-fluid' ? 0 : id === 'cloud-timelapse' ? 1 : 2;
  }

  public render(context: VisualizerContext, opacity: number): void {
    const rendered = SharedWebGLShaderHost.getInstance().renderToCanvas(
      context,
      this.modeIndex,
      opacity
    );
    // Automatic Canvas 2D fallback if WebGL is unavailable
    if (!rendered) {
      drawDynamicBackground(context, opacity, 1);
      drawAmbientOrbs(context, context.palette, opacity, 4, 1.3);
    }
  }
}
