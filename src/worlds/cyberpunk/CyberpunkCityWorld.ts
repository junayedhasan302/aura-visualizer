import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { AudioAnalysisFrame } from '../../types/audio';
import type { ColorPalette } from '../../types/visualizer';
import {
  CYBER_DISTRICTS,
  CYBER_THEMES,
  type CyberCameraMode,
  type CyberDistrict,
  type CyberThemeId,
  type CyberWeatherPreset,
} from './cyberpunkData';

function createBuildingWindowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#070913';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 8; y < 504; y += 16) {
    for (let x = 8; x < 248; x += 16) {
      const r = Math.random();
      if (r > 0.45) {
        ctx.fillStyle =
          r > 0.88 ? '#38bdf8' : r > 0.78 ? '#f472b6' : r > 0.65 ? '#fde047' : '#e2e8f0';
        ctx.globalAlpha = 0.35 + Math.random() * 0.65;
        ctx.fillRect(x, y, 10, 9);
      }
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBillboardTexture(label: string, color: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#05050d';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = color;
  ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CarAgent {
  x: number;
  z: number;
  dir: 1 | -1;
  axis: 'x' | 'z';
  speed: number;
}

interface FlyerAgent {
  x: number;
  y: number;
  z: number;
  speed: number;
  angle: number;
  radius: number;
}

export class CyberpunkCityWorld {
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private buildingMat: THREE.MeshStandardMaterial;
  private neonTrimMat: THREE.MeshBasicMaterial;
  private billboardMeshes: THREE.Mesh[] = [];
  private groundCars: THREE.InstancedMesh;
  private carAgents: CarAgent[] = [];
  private flyers: THREE.InstancedMesh;
  private flyerAgents: FlyerAgent[] = [];
  private trainGroup: THREE.Group;
  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private fog: THREE.FogExp2;

  private cameraMode: CyberCameraMode = 'cinematic';
  private weather: CyberWeatherPreset = 'light-rain';
  private themeId: CyberThemeId = 'neon-tokyo';
  private targetCamPos: THREE.Vector3 | null = null;
  private targetLookAt = new THREE.Vector3(0, 12, 0);
  private keys = new Set<string>();
  private dummy = new THREE.Object3D();

  constructor(domElement: HTMLElement, width: number, height: number) {
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.2, 650);
    this.camera.position.set(0, 26, 68);

    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxDistance = 240;
    this.controls.minDistance = 2;
    this.controls.maxPolarAngle = Math.PI * 0.495;

    this.fog = new THREE.FogExp2('#070414', 0.0085);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color('#05030d');

    // Lighting
    this.scene.add(new THREE.AmbientLight('#1e1b4b', 0.85));
    const moonLight = new THREE.DirectionalLight('#67e8f9', 1.2);
    moonLight.position.set(40, 90, 30);
    this.scene.add(moonLight);

    // Wet reflective ground plane
    const roadMat = new THREE.MeshStandardMaterial({
      color: '#05070e',
      roughness: 0.18,
      metalness: 0.72,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), roadMat);
    ground.rotation.x = -Math.PI * 0.5;
    this.scene.add(ground);

    // Glowing street grid lines
    const grid = new THREE.GridHelper(280, 28, '#ec4899', '#0f172a');
    grid.position.y = 0.04;
    this.scene.add(grid);

    // Shared building & neon trim materials
    const winTex = createBuildingWindowTexture();
    this.buildingMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      map: winTex,
      emissive: '#38bdf8',
      emissiveMap: winTex,
      emissiveIntensity: 0.85,
      roughness: 0.35,
      metalness: 0.65,
    });
    this.neonTrimMat = new THREE.MeshBasicMaterial({ color: '#ec4899' });

    // Procedural city blocks (InstancedMesh skyscrapers + neon crowns)
    const blockCoords: Array<[number, number]> = [];
    for (let gx = -5; gx <= 5; gx++) {
      for (let gz = -5; gz <= 5; gz++) {
        // Leave central avenues open for traffic & street view
        if (gx === 0 || gz === 0) continue;
        blockCoords.push([gx * 18, gz * 18]);
      }
    }

    const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
    const bldgMesh = new THREE.InstancedMesh(bldgGeo, this.buildingMat, blockCoords.length);
    const trimGeo = new THREE.BoxGeometry(1.03, 0.025, 1.03);
    const trimMesh = new THREE.InstancedMesh(trimGeo, this.neonTrimMat, blockCoords.length);

    blockCoords.forEach(([bx, bz], idx) => {
      const dist = Math.hypot(bx, bz);
      const h = Math.max(12, 58 - dist * 0.32 + ((idx * 17) % 26));
      const w = 8 + (idx % 4) * 1.4;
      const d = 8 + ((idx + 2) % 4) * 1.4;

      this.dummy.position.set(bx, h * 0.5, bz);
      this.dummy.scale.set(w, h, d);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.updateMatrix();
      bldgMesh.setMatrixAt(idx, this.dummy.matrix);

      this.dummy.position.set(bx, h * 0.88, bz);
      this.dummy.scale.set(w, h, d);
      this.dummy.updateMatrix();
      trimMesh.setMatrixAt(idx, this.dummy.matrix);
    });
    this.scene.add(bldgMesh, trimMesh);

    // Holographic billboards
    const brands = [
      { text: 'AURA // OS', color: '#22d3ee', pos: [-11, 22, -11] },
      { text: 'NEON-IX', color: '#ec4899', pos: [11, 26, -11] },
      { text: 'SYNTHWAVE', color: '#a855f7', pos: [-11, 18, 11] },
      { text: 'ORBITAL', color: '#facc15', pos: [11, 30, 11] },
    ];
    for (const b of brands) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(9, 4.5),
        new THREE.MeshBasicMaterial({
          map: createBillboardTexture(b.text, b.color),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92,
        })
      );
      mesh.position.set(b.pos[0], b.pos[1], b.pos[2]);
      mesh.lookAt(0, b.pos[1], 0);
      this.scene.add(mesh);
      this.billboardMeshes.push(mesh);
    }

    // Elevated Skybridge & Monorail Train
    const track = new THREE.Mesh(
      new THREE.BoxGeometry(240, 0.8, 2.8),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8, roughness: 0.3 })
    );
    track.position.set(0, 16, 0);
    this.scene.add(track);

    this.trainGroup = new THREE.Group();
    for (let c = 0; c < 4; c++) {
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(5.5, 1.8, 2.1),
        new THREE.MeshBasicMaterial({ color: c === 0 ? '#38bdf8' : '#22d3ee' })
      );
      car.position.set(c * 6.2, 17.4, 0);
      this.trainGroup.add(car);
    }
    this.scene.add(this.trainGroup);

    // Ground Traffic (InstancedMesh)
    const carCount = 60;
    this.groundCars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.4, 0.6, 2.8),
      new THREE.MeshBasicMaterial({ color: '#f43f5e' }),
      carCount
    );
    for (let i = 0; i < carCount; i++) {
      const axis = i % 2 === 0 ? 'x' : 'z';
      const dir = i % 4 < 2 ? 1 : -1;
      this.carAgents.push({
        x: axis === 'x' ? (Math.random() - 0.5) * 200 : dir * 3.2,
        z: axis === 'z' ? (Math.random() - 0.5) * 200 : dir * 3.2,
        dir,
        axis,
        speed: 14 + Math.random() * 14,
      });
    }
    this.scene.add(this.groundCars);

    // Flying Hover Vehicles (InstancedMesh)
    const flyerCount = 45;
    this.flyers = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.65, 2.8, 4),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
      flyerCount
    );
    for (let i = 0; i < flyerCount; i++) {
      this.flyerAgents.push({
        x: 0,
        y: 18 + Math.random() * 44,
        z: 0,
        speed: 0.18 + Math.random() * 0.25,
        angle: Math.random() * Math.PI * 2,
        radius: 18 + Math.random() * 68,
      });
    }
    this.scene.add(this.flyers);

    // Rain Particles
    const rainCount = 2200;
    this.rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 180;
      this.rainPositions[i * 3 + 1] = Math.random() * 90;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 180;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: '#bae6fd', size: 0.32, transparent: true, opacity: 0.45 })
    );
    this.scene.add(this.rainPoints);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.key.toLowerCase());
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  public setCameraMode(mode: CyberCameraMode): void {
    this.cameraMode = mode;
    if (mode === 'street') {
      this.targetCamPos = new THREE.Vector3(0, 2.6, 36);
      this.targetLookAt.set(0, 3.2, -20);
    } else if (mode === 'orbit') {
      this.targetCamPos = new THREE.Vector3(0, 32, 68);
      this.targetLookAt.set(0, 12, 0);
    }
  }

  public focusDistrict(district: CyberDistrict): void {
    this.cameraMode = 'orbit';
    this.targetCamPos = new THREE.Vector3(...district.position);
    this.targetLookAt.set(...district.lookAt);
  }

  public setWeather(weather: CyberWeatherPreset): void {
    this.weather = weather;
    this.rainPoints.visible = weather !== 'clear-night' && weather !== 'dense-fog';
    this.fog.density =
      weather === 'dense-fog' ? 0.022 : weather === 'heavy-rain' ? 0.013 : 0.0085;
  }

  public setTheme(themeId: CyberThemeId): void {
    this.themeId = themeId;
    const t = CYBER_THEMES.find((c) => c.id === themeId) ?? CYBER_THEMES[0];
    this.neonTrimMat.color.set(t.primary);
    this.buildingMat.emissive.set(t.secondary);
    this.fog.color.set(t.fog);
    (this.scene.background as THREE.Color).set(t.fog);
  }

  public resetCamera(): void {
    this.focusDistrict(CYBER_DISTRICTS[0]);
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

    // Music-reactive city lighting & spatial color propagation
    this.buildingMat.emissiveIntensity = 0.65 + inst.bassGuitar * 0.9 + inst.guitar * 0.6;
    if (this.themeId === 'rainbow' || audio.intensity > 0.35) {
      this.neonTrimMat.color.setRGB(
        palette.kickColor.r / 255,
        palette.kickColor.g / 255,
        palette.kickColor.b / 255
      );
    }

    // Billboard vocal & snare pulse
    for (let i = 0; i < this.billboardMeshes.length; i++) {
      const b = this.billboardMeshes[i];
      const s = 1 + inst.vocals * 0.14 + inst.snare * 0.08;
      b.scale.set(s, s, 1);
    }

    // Elevated train movement
    const trainX = ((elapsed * (16 + inst.kick * 8)) % 240) - 120;
    this.trainGroup.position.x = trainX;

    // Ground cars along avenues
    for (let i = 0; i < this.carAgents.length; i++) {
      const c = this.carAgents[i];
      const spd = c.speed * (1 + inst.beatPulse * 0.35) * deltaTime;
      if (c.axis === 'x') {
        c.x += c.dir * spd;
        if (c.x > 110) c.x = -110;
        if (c.x < -110) c.x = 110;
      } else {
        c.z += c.dir * spd;
        if (c.z > 110) c.z = -110;
        if (c.z < -110) c.z = 110;
      }
      this.dummy.position.set(c.x, 0.35, c.z);
      this.dummy.rotation.set(0, c.axis === 'x' ? Math.PI * 0.5 : 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      this.groundCars.setMatrixAt(i, this.dummy.matrix);
    }
    this.groundCars.instanceMatrix.needsUpdate = true;

    // Flying vehicles along aerial corridors
    for (let i = 0; i < this.flyerAgents.length; i++) {
      const f = this.flyerAgents[i];
      f.angle += f.speed * (1 + inst.hihat * 0.6) * deltaTime;
      f.x = Math.cos(f.angle) * f.radius;
      f.z = Math.sin(f.angle) * f.radius;
      this.dummy.position.set(f.x, f.y + Math.sin(elapsed + i) * 1.2, f.z);
      this.dummy.rotation.set(Math.PI * 0.5, -f.angle, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      this.flyers.setMatrixAt(i, this.dummy.matrix);
    }
    this.flyers.instanceMatrix.needsUpdate = true;

    // Rain animation
    if (this.rainPoints.visible) {
      const rainSpeed = this.weather === 'heavy-rain' || this.weather === 'neon-storm' ? 75 : 46;
      for (let i = 0; i < this.rainPositions.length; i += 3) {
        this.rainPositions[i + 1] -= rainSpeed * deltaTime;
        if (this.rainPositions[i + 1] < 0) {
          this.rainPositions[i + 1] = 88;
        }
      }
      this.rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Camera modes
    if (this.cameraMode === 'cinematic') {
      const a = elapsed * 0.1;
      const desired = new THREE.Vector3(
        Math.cos(a) * 62,
        24 + Math.sin(elapsed * 0.22) * 10,
        Math.sin(a) * 62
      );
      this.camera.position.lerp(desired, 0.03);
      this.controls.target.lerp(new THREE.Vector3(0, 12, 0), 0.05);
    } else if (this.cameraMode === 'fly' || this.cameraMode === 'street') {
      const moveSpeed = (this.keys.has('shift') ? 45 : 20) * deltaTime;
      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      if (this.cameraMode === 'street') forward.y = 0;
      forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, this.camera.up).normalize();

      if (this.keys.has('w') || this.keys.has('arrowup')) {
        this.camera.position.addScaledVector(forward, moveSpeed);
        this.controls.target.addScaledVector(forward, moveSpeed);
      }
      if (this.keys.has('s') || this.keys.has('arrowdown')) {
        this.camera.position.addScaledVector(forward, -moveSpeed);
        this.controls.target.addScaledVector(forward, -moveSpeed);
      }
      if (this.keys.has('a')) {
        this.camera.position.addScaledVector(right, -moveSpeed);
        this.controls.target.addScaledVector(right, -moveSpeed);
      }
      if (this.keys.has('d')) {
        this.camera.position.addScaledVector(right, moveSpeed);
        this.controls.target.addScaledVector(right, moveSpeed);
      }
      if (this.cameraMode === 'fly' && this.keys.has(' ')) {
        this.camera.position.y += moveSpeed;
        this.controls.target.y += moveSpeed;
      }
    }

    if (this.targetCamPos) {
      this.camera.position.lerp(this.targetCamPos, 0.06);
      this.controls.target.lerp(this.targetLookAt, 0.07);
      if (this.camera.position.distanceTo(this.targetCamPos) < 0.6) {
        this.targetCamPos = null;
      }
    }

    this.controls.update();
    renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.controls.dispose();
  }
}
