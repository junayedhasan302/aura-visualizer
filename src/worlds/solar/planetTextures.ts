import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createPlanetTexture(id: string): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const [canvas, ctx] = createCanvas(w, h);

  if (id === 'earth') {
    // Deep ocean
    ctx.fillStyle = '#0c3b75';
    ctx.fillRect(0, 0, w, h);

    // Continents (procedural organic shapes)
    ctx.fillStyle = '#2e6f40';
    for (let i = 0; i < 28; i++) {
      const cx = ((i * 73) % w);
      const cy = 38 + ((i * 47) % (h - 76));
      const rx = 18 + (i % 5) * 14;
      const ry = 14 + (i % 4) * 11;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, (i * 0.6) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Arid landmasses
    ctx.fillStyle = '#927848';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 107) % w, 55 + ((i * 39) % (h - 110)), 14, 9, i, 0, Math.PI * 2);
      ctx.fill();
    }
    // Polar ice caps
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h - 16, w, 16);
  } else if (id === 'mars') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f1f5f9');
    grad.addColorStop(0.08, '#9a3412');
    grad.addColorStop(0.5, '#c2410c');
    grad.addColorStop(0.92, '#7c2d12');
    grad.addColorStop(1, '#f1f5f9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Valles Marineris & dark basaltic plains
    ctx.fillStyle = 'rgba(45, 16, 8, 0.45)';
    ctx.fillRect(140, 118, 120, 12);
    for (let i = 0; i < 65; i++) {
      ctx.beginPath();
      ctx.arc((i * 89) % w, 24 + ((i * 53) % (h - 48)), 4 + (i % 7) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Olympus Mons highlight
    ctx.fillStyle = 'rgba(251, 146, 60, 0.55)';
    ctx.beginPath();
    ctx.arc(90, 96, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'jupiter') {
    const bands = ['#d97706', '#fef3c7', '#b45309', '#f59e0b', '#78350f', '#fde68a', '#c2410c'];
    for (let y = 0; y < h; y += 8) {
      ctx.fillStyle = bands[(y / 8) % bands.length];
      ctx.fillRect(0, y, w, 9);
    }
    // Great Red Spot
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.ellipse(w * 0.62, h * 0.62, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (id === 'saturn') {
    const bands = ['#fde68a', '#fcd34d', '#d97706', '#fef9c3', '#ca8a04'];
    for (let y = 0; y < h; y += 10) {
      ctx.fillStyle = bands[(y / 10) % bands.length];
      ctx.fillRect(0, y, w, 11);
    }
  } else if (id === 'venus') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#ca8a04');
    grad.addColorStop(0.5, '#fef08a');
    grad.addColorStop(1, '#a16207');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let y = 0; y < h; y += 18) {
      ctx.beginPath();
      ctx.ellipse(w * 0.5, y, w * 0.6, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'uranus') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#a5f3fc');
    grad.addColorStop(0.5, '#22d3ee');
    grad.addColorStop(1, '#0891b2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (id === 'neptune') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1d4ed8');
    grad.addColorStop(0.5, '#2563eb');
    grad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Great Dark Spot
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.ellipse(w * 0.4, h * 0.58, 28, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Mercury / Pluto / Dwarf planets cratered surface
    const base = id === 'pluto' ? '#c2b2a3' : id === 'makemake' ? '#c27d53' : '#78716c';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) {
      const cx = (i * 97) % w;
      const cy = (i * 61) % h;
      const r = 3 + (i % 9) * 1.8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEarthCloudTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);
  for (let i = 0; i < 95; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.18 + (i % 4) * 0.08})`;
    ctx.beginPath();
    ctx.ellipse((i * 83) % 512, 20 + ((i * 41) % 216), 24 + (i % 6) * 8, 9 + (i % 3) * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export function createSaturnRingTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 32);
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, 'rgba(210,180,140,0.0)');
  grad.addColorStop(0.15, 'rgba(225,198,153,0.45)');
  grad.addColorStop(0.45, 'rgba(245,222,179,0.88)');
  // Cassini Division gap
  grad.addColorStop(0.58, 'rgba(40,30,20,0.12)');
  grad.addColorStop(0.64, 'rgba(40,30,20,0.12)');
  grad.addColorStop(0.68, 'rgba(235,212,169,0.78)');
  grad.addColorStop(0.92, 'rgba(200,175,135,0.35)');
  grad.addColorStop(1.0, 'rgba(200,175,135,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
