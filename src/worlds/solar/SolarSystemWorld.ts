import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { AudioAnalysisFrame } from '../../types/audio';
import type { ColorPalette } from '../../types/visualizer';
import { createEarthCloudTexture, createPlanetTexture, createSaturnRingTexture } from './planetTextures';
import { PLANETS_DATA, SUN_DATA, type CelestialBodyData, type MoonData, type SolarThemeId } from './solarData';

export interface SolarWorldState {
  selectedBody: CelestialBodyData | null;
  selectedMoon: MoonData | null;
  simSpeed: number;
  isSimPaused: boolean;
  scientificScale: boolean;
  showOrbits: boolean;
  theme: SolarThemeId;
  simDateLabel: string;
}

const SUN_VERT = `
  varying vec3 vNormal;
  varying vec3 vPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SUN_FRAG = `
  uniform float uTime;
  uniform float uBass;
  uniform float uTreble;
  uniform float uBeat;
  uniform vec3 uAccent;
  varying vec3 vNormal;
  varying vec3 vPos;

  float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 p = normalize(vPos) * (3.2 + uBass * 1.4);
    float n1 = noise(p + vec3(uTime * 0.35));
    float n2 = noise(p * 2.4 - vec3(uTime * 0.5));
    float plasma = n1 * 0.65 + n2 * 0.35;

    vec3 core = mix(vec3(1.0, 0.35, 0.02), vec3(1.0, 0.88, 0.35), plasma);
    core += uAccent * (uBeat * 0.35 + uTreble * 0.25);

    float fresnel = pow(1.0 - max(0.0, dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.5);
    core += vec3(1.0, 0.55, 0.1) * fresnel * (0.9 + uBass * 0.8);

    gl_FragColor = vec4(core, 1.0);
  }
`;

interface PlanetRuntime {
  data: CelestialBodyData;
  orbitGroup: THREE.Group;
  tiltGroup: THREE.Group;
  mesh: THREE.Mesh;
  cloudMesh?: THREE.Mesh;
  orbitLine: THREE.Line;
  angle: number;
  moons: Array<{
    data: MoonData;
    mesh: THREE.Mesh;
    angle: number;
  }>;
}

export class SolarSystemWorld {
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private sunMesh: THREE.Mesh;
  private sunMaterial: THREE.ShaderMaterial;
  private coronaSprite: THREE.Mesh;
  private planets: PlanetRuntime[] = [];
  private asteroidBelt: THREE.InstancedMesh;
  private solarWind: THREE.Points;
  private cometGroup: THREE.Group;
  private cometTail: THREE.Mesh;
  private starfield: THREE.Points;
  private clickables: THREE.Object3D[] = [];

  private simDays = 0;
  private simSpeed = 1;
  private isSimPaused = false;
  private scientificScale = false;
  private showOrbits = true;
  private theme: SolarThemeId = 'cinematic';

  private focusedObject: THREE.Object3D | null = null;
  private targetCamPos: THREE.Vector3 | null = null;
  private targetLookAt = new THREE.Vector3(0, 0, 0);

  constructor(domElement: HTMLElement, width: number, height: number) {
    this.camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 2500);
    this.camera.position.set(0, 58, 125);

    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxDistance = 520;
    this.controls.minDistance = 1.6;

    // Lighting
    const sunLight = new THREE.PointLight('#fffbeb', 3.4, 900, 0.25);
    this.scene.add(sunLight);
    this.scene.add(new THREE.AmbientLight('#1e293b', 0.42));

    // Deep-space starfield
    const starCount = 3200;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 380 + Math.random() * 650;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = r * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starfield = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#e2e8f0', size: 1.15, sizeAttenuation: true })
    );
    this.scene.add(this.starfield);

    // Sun with procedural GLSL plasma shader
    this.sunMaterial = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: SUN_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uBass: { value: 0 },
        uTreble: { value: 0 },
        uBeat: { value: 0 },
        uAccent: { value: new THREE.Color('#fbbf24') },
      },
    });
    this.sunMesh = new THREE.Mesh(new THREE.SphereGeometry(SUN_DATA.cinematicRadius, 48, 48), this.sunMaterial);
    this.sunMesh.userData = { bodyData: SUN_DATA };
    this.scene.add(this.sunMesh);
    this.clickables.push(this.sunMesh);

    this.coronaSprite = new THREE.Mesh(
      new THREE.SphereGeometry(SUN_DATA.cinematicRadius * 1.24, 32, 32),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
      })
    );
    this.scene.add(this.coronaSprite);

    // Build all 8 planets + 5 dwarf planets + moons
    for (let i = 0; i < PLANETS_DATA.length; i++) {
      this.createPlanet(PLANETS_DATA[i], i * 1.15);
    }

    // Main Asteroid Belt (InstancedMesh)
    const astCount = 850;
    const astGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const astMat = new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.9 });
    this.asteroidBelt = new THREE.InstancedMesh(astGeo, astMat, astCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < astCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 47 + Math.random() * 10;
      const y = (Math.random() - 0.5) * 2.4;
      dummy.position.set(Math.cos(a) * dist, y, Math.sin(a) * dist);
      dummy.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      const s = 0.4 + Math.random() * 1.4;
      dummy.scale.set(s, s * 0.8, s * 1.1);
      dummy.updateMatrix();
      this.asteroidBelt.setMatrixAt(i, dummy.matrix);
    }
    this.scene.add(this.asteroidBelt);

    // Comet with ion/dust tail
    this.cometGroup = new THREE.Group();
    const nucleus = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#0284c7', emissiveIntensity: 0.5 })
    );
    this.cometTail = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 14, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.cometTail.rotation.x = Math.PI * 0.5;
    this.cometTail.position.z = 7;
    this.cometGroup.add(nucleus, this.cometTail);
    this.scene.add(this.cometGroup);

    // Solar Wind & Cosmic Ray particles
    const windCount = 900;
    const windPos = new Float32Array(windCount * 3);
    for (let i = 0; i < windCount; i++) {
      const r = 10 + Math.random() * 180;
      const a = Math.random() * Math.PI * 2;
      windPos[i * 3] = Math.cos(a) * r;
      windPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      windPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const windGeo = new THREE.BufferGeometry();
    windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
    this.solarWind = new THREE.Points(
      windGeo,
      new THREE.PointsMaterial({
        color: '#38bdf8',
        size: 0.65,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
      })
    );
    this.scene.add(this.solarWind);
  }

  private createPlanet(data: CelestialBodyData, initialAngle: number): void {
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.z = THREE.MathUtils.degToRad(data.orbitalInclinationDeg * 0.35);
    this.scene.add(orbitGroup);

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = THREE.MathUtils.degToRad(data.axialTiltDeg);
    tiltGroup.position.set(Math.cos(initialAngle) * data.cinematicDistance, 0, Math.sin(initialAngle) * data.cinematicDistance);
    orbitGroup.add(tiltGroup);

    const tex = createPlanetTexture(data.id);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: data.id === 'earth' ? 0.55 : 0.82,
      metalness: 0.05,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(data.cinematicRadius, 36, 36), mat);
    mesh.userData = { bodyData: data };
    tiltGroup.add(mesh);
    this.clickables.push(mesh);

    let cloudMesh: THREE.Mesh | undefined;
    if (data.id === 'earth') {
      cloudMesh = new THREE.Mesh(
        new THREE.SphereGeometry(data.cinematicRadius * 1.025, 32, 32),
        new THREE.MeshStandardMaterial({
          map: createEarthCloudTexture(),
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        })
      );
      tiltGroup.add(cloudMesh);

      // Atmospheric blue rim
      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(data.cinematicRadius * 1.07, 32, 32),
        new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          transparent: true,
          opacity: 0.16,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
        })
      );
      tiltGroup.add(atmo);
    }

    if (data.hasRings && data.ringInner && data.ringOuter) {
      const ringGeo = new THREE.RingGeometry(data.ringInner, data.ringOuter, 72);
      const ringMat = new THREE.MeshBasicMaterial({
        map: data.id === 'saturn' ? createSaturnRingTexture() : undefined,
        color: data.id === 'uranus' ? '#67e8f9' : '#ffffff',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: data.id === 'uranus' ? 0.35 : 0.88,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.5;
      tiltGroup.add(ring);
    }

    // Orbital path ring
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * data.cinematicDistance, 0, Math.sin(a) * data.cinematicDistance));
    }
    const orbitLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: data.accentColor, transparent: true, opacity: 0.22 })
    );
    orbitGroup.add(orbitLine);

    // Moons
    const moons: PlanetRuntime['moons'] = [];
    for (let m = 0; m < data.moons.length; m++) {
      const md = data.moons[m];
      const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(md.radius, 20, 20),
        new THREE.MeshStandardMaterial({ color: md.color, roughness: 0.85 })
      );
      moonMesh.userData = { moonData: md, parentData: data };
      tiltGroup.add(moonMesh);
      this.clickables.push(moonMesh);
      moons.push({ data: md, mesh: moonMesh, angle: m * 1.8 });
    }

    this.planets.push({
      data,
      orbitGroup,
      tiltGroup,
      mesh,
      cloudMesh,
      orbitLine,
      angle: initialAngle,
      moons,
    });
  }

  public pickAtNormalizedCoords(ndcX: number, ndcY: number): { body?: CelestialBodyData; moon?: MoonData } | null {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = raycaster.intersectObjects(this.clickables, false);
    if (hits.length === 0) return null;

    const hitObj = hits[0].object;
    if (hitObj.userData.bodyData) {
      this.focusObject(hitObj, (hitObj.userData.bodyData as CelestialBodyData).cinematicRadius);
      return { body: hitObj.userData.bodyData as CelestialBodyData };
    }
    if (hitObj.userData.moonData) {
      const md = hitObj.userData.moonData as MoonData;
      this.focusObject(hitObj, md.radius);
      return { moon: md, body: hitObj.userData.parentData as CelestialBodyData };
    }
    return null;
  }

  public focusById(id: string): { body?: CelestialBodyData; moon?: MoonData } | null {
    if (id === 'sun') {
      this.focusObject(this.sunMesh, SUN_DATA.cinematicRadius);
      return { body: SUN_DATA };
    }
    for (const p of this.planets) {
      if (p.data.id === id) {
        const rad = this.scientificScale ? p.data.scientificRadius : p.data.cinematicRadius;
        this.focusObject(p.mesh, rad);
        return { body: p.data };
      }
      for (const m of p.moons) {
        if (m.data.id === id) {
          this.focusObject(m.mesh, m.data.radius);
          return { moon: m.data, body: p.data };
        }
      }
    }
    return null;
  }

  private focusObject(obj: THREE.Object3D, radius: number): void {
    this.focusedObject = obj;
    const worldPos = new THREE.Vector3();
    obj.getWorldPosition(worldPos);
    const offset = Math.max(2.6, radius * 4.2);
    this.targetCamPos = worldPos.clone().add(new THREE.Vector3(offset, offset * 0.55, offset));
  }

  public resetCamera(): void {
    this.focusedObject = null;
    this.targetCamPos = new THREE.Vector3(0, 58, 125);
    this.targetLookAt.set(0, 0, 0);
  }

  public setSimSpeed(speed: number): void {
    this.simSpeed = speed;
  }

  public setPaused(paused: boolean): void {
    this.isSimPaused = paused;
  }

  public setShowOrbits(show: boolean): void {
    this.showOrbits = show;
    for (const p of this.planets) p.orbitLine.visible = show;
  }

  public setScientificScale(scientific: boolean): void {
    this.scientificScale = scientific;
    for (const p of this.planets) {
      const s = scientific ? p.data.scientificRadius / p.data.cinematicRadius : 1;
      p.mesh.scale.setScalar(s);
      p.cloudMesh?.scale.setScalar(s);
    }
  }

  public setTheme(theme: SolarThemeId): void {
    this.theme = theme;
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
  ): string {
    const inst = audio.instruments;

    // Sun GLSL shader music reactivity
    this.sunMaterial.uniforms.uTime.value = elapsed;
    this.sunMaterial.uniforms.uBass.value = this.theme === 'nasa' ? inst.kick * 0.25 : inst.kick;
    this.sunMaterial.uniforms.uTreble.value = this.theme === 'nasa' ? inst.hihat * 0.25 : inst.hihat;
    this.sunMaterial.uniforms.uBeat.value = this.theme === 'nasa' ? 0 : inst.beatPulse;
    this.sunMaterial.uniforms.uAccent.value.setRGB(
      palette.accent.r / 255,
      palette.accent.g / 255,
      palette.accent.b / 255
    );

    const coronaScale = 1 + (this.theme === 'minimal' ? 0 : inst.beatPulse * 0.14 + inst.kick * 0.1);
    this.coronaSprite.scale.setScalar(coronaScale);

    // Simulation time step (independent of FPS)
    const dtDays = this.isSimPaused ? 0 : deltaTime * 12 * this.simSpeed;
    this.simDays += dtDays;

    for (const p of this.planets) {
      const dist = this.scientificScale ? p.data.scientificDistance : p.data.cinematicDistance;
      if (p.data.orbitalPeriodDays > 0 && dtDays !== 0) {
        p.angle += (dtDays / p.data.orbitalPeriodDays) * Math.PI * 2;
      }
      p.tiltGroup.position.set(Math.cos(p.angle) * dist, 0, Math.sin(p.angle) * dist);

      // Axial rotation (retrograde if rotationPeriodHours < 0)
      if (dtDays !== 0 && p.data.rotationPeriodHours !== 0) {
        const rotDir = p.data.rotationPeriodHours < 0 ? -1 : 1;
        const rotDays = Math.abs(p.data.rotationPeriodHours) / 24;
        p.mesh.rotation.y += rotDir * (dtDays / rotDays) * 0.4;
        if (p.cloudMesh) p.cloudMesh.rotation.y += (dtDays / rotDays) * 0.48;
      }

      // Moons
      for (const m of p.moons) {
        if (dtDays !== 0) {
          const mDir = m.data.retrograde ? -1 : 1;
          m.angle += mDir * (dtDays / m.data.orbitalPeriodDays) * Math.PI * 2 * 0.45;
        }
        m.mesh.position.set(
          Math.cos(m.angle) * m.data.distanceFromParent,
          0,
          Math.sin(m.angle) * m.data.distanceFromParent
        );
      }

      // Audio-reactive orbital line accent
      const lineMat = p.orbitLine.material as THREE.LineBasicMaterial;
      lineMat.opacity = this.showOrbits ? 0.18 + inst.snare * 0.35 : 0;
    }

    // Asteroid belt rotation
    if (!this.isSimPaused) {
      this.asteroidBelt.rotation.y += deltaTime * 0.025 * this.simSpeed;
    }

    // Comet orbital sweep + tail pointing away from Sun
    const cometAngle = elapsed * 0.12 * (this.isSimPaused ? 0 : 1);
    this.cometGroup.position.set(Math.cos(cometAngle) * 76, 8 * Math.sin(cometAngle * 2), Math.sin(cometAngle) * 58);
    this.cometGroup.lookAt(0, 0, 0);

    // Solar wind reactive shimmer
    const windMat = this.solarWind.material as THREE.PointsMaterial;
    windMat.opacity = this.theme === 'nasa' ? 0.2 : 0.3 + inst.hihat * 0.55;
    if (this.theme === 'electric' || this.theme === 'aurora') {
      windMat.color.setRGB(palette.hihatColor.r / 255, palette.hihatColor.g / 255, palette.hihatColor.b / 255);
    } else {
      windMat.color.set('#38bdf8');
    }
    this.solarWind.rotation.y += deltaTime * (0.04 + inst.guitar * 0.12);

    // Smooth camera tracking & focus transition
    if (this.focusedObject) {
      const worldPos = new THREE.Vector3();
      this.focusedObject.getWorldPosition(worldPos);
      this.targetLookAt.lerp(worldPos, 0.08);
      this.controls.target.copy(this.targetLookAt);
    } else {
      this.controls.target.lerp(this.targetLookAt, 0.08);
    }

    if (this.targetCamPos) {
      this.camera.position.lerp(this.targetCamPos, 0.06);
      if (this.camera.position.distanceTo(this.targetCamPos) < 0.35) {
        this.targetCamPos = null;
      }
    }

    this.controls.update();
    renderer.render(this.scene, this.camera);

    const baseDate = new Date(2026, 0, 1);
    baseDate.setDate(baseDate.getDate() + Math.round(this.simDays));
    return baseDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  public dispose(): void {
    this.controls.dispose();
  }
}
