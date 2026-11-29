import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { AudioAnalysisFrame } from '../../types/audio';
import type { ColorPalette } from '../../types/visualizer';
import {
  COSMIC_CATALOG,
  type CosmicObjectEntry,
  type CosmicScaleId,
} from './cosmicCatalog';

const BLACK_HOLE_FRAG = `
  uniform float uTime;
  uniform float uBass;
  uniform float uBeat;
  uniform vec3 uAccent;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Event horizon shadow
    if (r < 0.26) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }

    // Photon ring
    float photonRing = exp(-pow((r - 0.29) * 28.0, 2.0)) * 1.4;

    // Relativistic accretion disk with Doppler beaming asymmetry
    float doppler = 0.65 + 0.45 * cos(angle + 0.6);
    float swirl = sin(angle * 3.0 - uTime * 2.4 + r * 12.0) * 0.5 + 0.5;
    float disk = exp(-pow((r - 0.52) * 5.2, 2.0)) * (0.65 + swirl * 0.45) * doppler;

    vec3 diskCol = mix(vec3(0.95, 0.32, 0.05), vec3(1.0, 0.85, 0.45), disk);
    diskCol += uAccent * (uBeat * 0.35 + uBass * 0.25);

    vec3 col = diskCol * (disk + photonRing);
    float alpha = clamp(disk + photonRing, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

const DEFAULT_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export class CosmicUniverseWorld {
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private rootGroup = new THREE.Group();
  private clickables: THREE.Object3D[] = [];
  private blackHoleMat: THREE.ShaderMaterial | null = null;
  private dustPoints: THREE.Points | null = null;

  private currentScale: CosmicScaleId = 'milky-way';
  private targetCamPos: THREE.Vector3 | null = null;
  private targetLookAt = new THREE.Vector3(0, 0, 0);

  constructor(domElement: HTMLElement, width: number, height: number) {
    this.camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 3000);
    this.camera.position.set(0, 48, 95);

    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxDistance = 600;
    this.controls.minDistance = 2.5;

    this.scene.background = new THREE.Color('#020206');
    this.scene.add(new THREE.AmbientLight('#334155', 0.7));
    this.scene.add(this.rootGroup);

    this.buildScaleScene('milky-way');
  }

  public setScale(scale: CosmicScaleId): void {
    if (this.currentScale === scale) return;
    this.currentScale = scale;
    this.buildScaleScene(scale);
  }

  public getScale(): CosmicScaleId {
    return this.currentScale;
  }

  private clearScene(): void {
    while (this.rootGroup.children.length > 0) {
      const child = this.rootGroup.children[0];
      this.rootGroup.remove(child);
    }
    this.clickables = [];
    this.blackHoleMat = null;
    this.dustPoints = null;
  }

  private buildScaleScene(scale: CosmicScaleId): void {
    this.clearScene();
    this.targetLookAt.set(0, 0, 0);

    // Background deep-space stars
    this.addStarfield(1800, 380);

    const catalogItems = COSMIC_CATALOG.filter((o) => o.scaleLevel === scale);

    if (scale === 'nearby-stars') {
      this.targetCamPos = new THREE.Vector3(0, 26, 78);
      // Sun at center
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(2.0, 24, 24),
        new THREE.MeshBasicMaterial({ color: '#fde047' })
      );
      this.rootGroup.add(sun);
      this.addCatalogMarkers(catalogItems);
    } else if (scale === 'milky-way') {
      this.targetCamPos = new THREE.Vector3(0, 46, 92);
      this.buildSpiralGalaxy(9500, 56, '#38bdf8', '#c084fc');
      // Sagittarius A* relativistic black hole at galactic core
      this.addBlackHoleCore(11);
      // Solar System location marker (~26,670 ly from core)
      const solMarker = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 16, 16),
        new THREE.MeshBasicMaterial({ color: '#fde047' })
      );
      solMarker.position.set(24, 0.5, 10);
      this.rootGroup.add(solMarker);
      this.addCatalogMarkers(catalogItems);
    } else if (scale === 'local-group') {
      this.targetCamPos = new THREE.Vector3(0, 44, 105);
      // Milky Way disk
      this.buildSpiralGalaxy(3500, 14, '#38bdf8', '#818cf8');
      this.addCatalogMarkers(catalogItems);
    } else if (scale === 'galaxy-clusters' || scale === 'cosmic-web') {
      this.targetCamPos = new THREE.Vector3(0, 55, 130);
      this.buildCosmicWeb(scale === 'cosmic-web' ? 5000 : 3000);
      this.addCatalogMarkers(catalogItems);
    } else if (scale === 'observable-universe') {
      this.targetCamPos = new THREE.Vector3(0, 45, 135);
      this.buildCosmicWeb(4200);
      // Observable Horizon Sphere (Conceptual ΛCDM Particle Horizon)
      const horizon = new THREE.Mesh(
        new THREE.SphereGeometry(68, 48, 48),
        new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          wireframe: true,
          transparent: true,
          opacity: 0.14,
        })
      );
      this.rootGroup.add(horizon);
    } else if (scale === 'multiverse') {
      this.targetCamPos = new THREE.Vector3(0, 34, 96);
      // Speculative Bubble Universes
      const bubbleColors = ['#ec4899', '#38bdf8', '#a855f7', '#10b981', '#f59e0b', '#e879f9'];
      for (let i = 0; i < 14; i++) {
        const r = 6 + (i % 4) * 4.5;
        const a = (i / 14) * Math.PI * 2;
        const dist = i === 0 ? 0 : 22 + (i % 3) * 18;
        const bubble = new THREE.Mesh(
          new THREE.SphereGeometry(r, 32, 32),
          new THREE.MeshBasicMaterial({
            color: bubbleColors[i % bubbleColors.length],
            transparent: true,
            opacity: 0.24,
            wireframe: i % 2 === 0,
            blending: THREE.AdditiveBlending,
          })
        );
        bubble.position.set(
          Math.cos(a) * dist,
          Math.sin(i * 1.7) * 16,
          Math.sin(a) * dist
        );
        this.rootGroup.add(bubble);
      }
      this.addCatalogMarkers(catalogItems);
    }
  }

  private addStarfield(count: number, radius: number): void {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = radius * (0.45 + Math.random() * 0.55);
      const t = Math.random() * Math.PI * 2;
      const p = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(p) * Math.cos(t);
      pos[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
      pos[i * 3 + 2] = r * Math.cos(p);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: '#cbd5e1', size: 0.9, transparent: true, opacity: 0.75 })
    );
    this.rootGroup.add(pts);
  }

  private buildSpiralGalaxy(count: number, radius: number, armHex: string, coreHex: string): void {
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const cArm = new THREE.Color(armHex);
    const cCore = new THREE.Color(coreHex);
    const arms = 4;

    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 1.65) * radius;
      const armAngle = ((i % arms) / arms) * Math.PI * 2;
      const spin = r * 0.14;
      const scatter = (Math.random() - 0.5) * (0.4 + (1 - r / radius) * 0.9);
      const angle = armAngle + spin + scatter;

      pos[i * 3] = Math.cos(angle) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * (2.8 * (1 - r / (radius * 1.1)));
      pos[i * 3 + 2] = Math.sin(angle) * r;

      const mix = cCore.clone().lerp(cArm, r / radius);
      cols[i * 3] = mix.r;
      cols[i * 3 + 1] = mix.g;
      cols[i * 3 + 2] = mix.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    this.dustPoints = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.65,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.rootGroup.add(this.dustPoints);
  }

  private buildCosmicWeb(count: number): void {
    // Filamentary density nodes + voids
    const nodes: THREE.Vector3[] = [];
    for (let n = 0; n < 18; n++) {
      nodes.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 95,
          (Math.random() - 0.5) * 55,
          (Math.random() - 0.5) * 95
        )
      );
    }

    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = nodes[i % nodes.length];
      const b = nodes[(i + 3) % nodes.length];
      const t = Math.random();
      const jitter = 2.6 + Math.sin(t * Math.PI) * 5.2;
      pos[i * 3] = THREE.MathUtils.lerp(a.x, b.x, t) + (Math.random() - 0.5) * jitter;
      pos[i * 3 + 1] = THREE.MathUtils.lerp(a.y, b.y, t) + (Math.random() - 0.5) * jitter;
      pos[i * 3 + 2] = THREE.MathUtils.lerp(a.z, b.z, t) + (Math.random() - 0.5) * jitter;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dustPoints = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: '#38bdf8',
        size: 0.72,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.rootGroup.add(this.dustPoints);
  }

  private addBlackHoleCore(size: number): void {
    this.blackHoleMat = new THREE.ShaderMaterial({
      vertexShader: DEFAULT_VERT,
      fragmentShader: BLACK_HOLE_FRAG,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uBass: { value: 0 },
        uBeat: { value: 0 },
        uAccent: { value: new THREE.Color('#f97316') },
      },
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), this.blackHoleMat);
    plane.rotation.x = -Math.PI * 0.35;
    this.rootGroup.add(plane);
  }

  private addCatalogMarkers(items: CosmicObjectEntry[]): void {
    for (const item of items) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(item.radius, 24, 24),
        new THREE.MeshBasicMaterial({ color: item.color })
      );
      mesh.position.set(...item.position);
      mesh.userData = { cosmicEntry: item };
      this.rootGroup.add(mesh);
      this.clickables.push(mesh);

      // Subtle halo ring for clickable discovery
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(item.radius * 1.35, item.radius * 1.55, 32),
        new THREE.MeshBasicMaterial({
          color: item.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.5,
        })
      );
      ring.position.set(...item.position);
      ring.rotation.x = Math.PI * 0.5;
      this.rootGroup.add(ring);
    }
  }

  public focusCatalogObject(entry: CosmicObjectEntry): void {
    if (entry.scaleLevel !== this.currentScale) {
      this.setScale(entry.scaleLevel);
    }
    const target = new THREE.Vector3(...entry.position);
    this.targetLookAt.copy(target);
    const offset = Math.max(8, entry.radius * 4.5);
    this.targetCamPos = target.clone().add(new THREE.Vector3(offset, offset * 0.55, offset));
  }

  public pickAtNormalizedCoords(ndcX: number, ndcY: number): CosmicObjectEntry | null {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = raycaster.intersectObjects(this.clickables, false);
    if (hits.length === 0) return null;
    const entry = hits[0].object.userData.cosmicEntry as CosmicObjectEntry | undefined;
    if (entry) {
      this.focusCatalogObject(entry);
      return entry;
    }
    return null;
  }

  public resetCamera(): void {
    this.targetLookAt.set(0, 0, 0);
    this.targetCamPos = new THREE.Vector3(0, 48, 95);
  }

  public resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  public update(
    renderer: THREE.WebGLRenderer,
    deltaTime: number,
    elapsed: number,
    audio: AudioAnalysisFrame,
    palette: ColorPalette
  ): void {
    const inst = audio.instruments;

    if (this.blackHoleMat) {
      this.blackHoleMat.uniforms.uTime.value = elapsed;
      this.blackHoleMat.uniforms.uBass.value = inst.kick;
      this.blackHoleMat.uniforms.uBeat.value = inst.beatPulse;
      this.blackHoleMat.uniforms.uAccent.value.setRGB(
        palette.accent.r / 255,
        palette.accent.g / 255,
        palette.accent.b / 255
      );
    }

    if (this.dustPoints) {
      const mat = this.dustPoints.material as THREE.PointsMaterial;
      mat.size = 0.62 + inst.hihat * 0.45 + inst.beatPulse * 0.25;
      this.dustPoints.rotation.y += deltaTime * 0.015;
    }

    if (this.targetCamPos) {
      this.camera.position.lerp(this.targetCamPos, 0.06);
      if (this.camera.position.distanceTo(this.targetCamPos) < 0.4) {
        this.targetCamPos = null;
      }
    }
    this.controls.target.lerp(this.targetLookAt, 0.08);
    this.controls.update();
    renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.controls.dispose();
  }
}
