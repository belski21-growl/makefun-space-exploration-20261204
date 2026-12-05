// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';
import { C, WORLD, REGIONS } from './palette.js';

const SEED = 0x4e5958;

function hash32(x, y) {
  let h = (x * 374761393) ^ (y * 668265263) ^ SEED;
  h = ((h >>> 16) ^ h) * 0x45d9f3b;
  h = ((h >>> 16) ^ h) * 0x45d9f3b;
  h = (h >>> 16) ^ h;
  return (h >>> 0) / 0x100000000;
}

function valueNoise(x, y, freq) {
  const fx = x * freq;
  const fy = y * freq;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const h00 = hash32(ix, iy);
  const h10 = hash32(ix + 1, iy);
  const h01 = hash32(ix, iy + 1);
  const h11 = hash32(ix + 1, iy + 1);
  const n0 = h00 + (h10 - h00) * sx;
  const n1 = h01 + (h11 - h01) * sx;
  return n0 + (n1 - n0) * sy;
}

function fbm(x, y, octaves = 5, lacunarity = 2.0, gain = 0.5) {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x, y, freq) * amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return sum;
}

function regionWeights(wx, wz) {
  const w = { ares: 0, canyon: 0, frost: 0, crater: 0 };
  let sum = 0;
  for (const [key, r] of Object.entries(REGIONS)) {
    const dx = (wx - r.x) / r.radius;
    const dz = (wz - r.z) / r.radius;
    const d2 = dx * dx + dz * dz;
    const wgt = d2 < 1 ? (1 - d2) * (1 - d2) : 0;
    w[key] = wgt;
    sum += wgt;
  }
  if (sum > 0) {
    for (const k of Object.keys(w)) w[k] /= sum;
  } else {
    w.ares = 1;
  }
  return w;
}

export function sampleHeight(wx, wz) {
  const gx = (wx + WORLD.half) / WORLD.size * WORLD.segments;
  const gz = (wz + WORLD.half) / WORLD.size * WORLD.segments;

  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const tx = gx - ix;
  const tz = gz - iz;

  const idx = (iz * (WORLD.segments + 1) + ix);
  const stride = WORLD.segments + 1;
  const h00 = HEIGHT_GRID[idx];
  const h10 = HEIGHT_GRID[idx + 1];
  const h01 = HEIGHT_GRID[idx + stride];
  const h11 = HEIGHT_GRID[idx + stride + 1];

  const n0 = h00 + (h10 - h00) * tx;
  const n1 = h01 + (h11 - h01) * tx;
  return n0 + (n1 - n0) * tz;
}

export function regionAt(wx, wz) {
  const w = regionWeights(wx, wz);
  let best = 'ares';
  let max = 0;
  for (const [k, v] of Object.entries(w)) {
    if (v > max) { max = v; best = k; }
  }
  return best;
}

function regionColour(wx, wz, h, slope) {
  const w = regionWeights(wx, wz);
  const ARES_BASE = new THREE.Color(C.marsRust);
  const CANYON_BASE = new THREE.Color(C.deepTerracotta);
  const FROST_BASE = new THREE.Color(C.warmDust).lerp(new THREE.Color(C.frozenCyan), 0.8);
  const CRATER_BASE = new THREE.Color(C.basalt);
  const r = new THREE.Color(0, 0, 0);
  r.r = ARES_BASE.r * w.ares + CANYON_BASE.r * w.canyon + FROST_BASE.r * w.frost + CRATER_BASE.r * w.crater;
  r.g = ARES_BASE.g * w.ares + CANYON_BASE.g * w.canyon + FROST_BASE.g * w.frost + CRATER_BASE.g * w.crater;
  r.b = ARES_BASE.b * w.ares + CANYON_BASE.b * w.canyon + FROST_BASE.b * w.frost + CRATER_BASE.b * w.crater;

  const big = fbm(wx * 0.025 + 4.2, wz * 0.025 + 8.9, 2) / 1.5;
  const orange = new THREE.Color(C.warmDust);
  const brown = new THREE.Color(C.marsRust).lerp(new THREE.Color(C.basalt), 0.55);
  if (big > 0.55) r.lerp(orange, Math.min(0.7, (big - 0.55) * 1.8));
  else if (big < 0.45) r.lerp(brown, Math.min(0.7, (0.45 - big) * 1.8));

  const mottle = fbm(wx * 0.08 + 13.7, wz * 0.08 + 7.3, 3) / 1.75;
  const fine = fbm(wx * 0.35 + 3.1, wz * 0.35 + 9.4, 2) / 1.5;
  const dust = new THREE.Color(C.warmDust);
  const dark = new THREE.Color(C.deepTerracotta).lerp(new THREE.Color(C.basalt), 0.5);
  if (mottle > 0.62) r.lerp(dust, Math.min(0.85, (mottle - 0.62) * 2.2));
  else if (mottle < 0.38) r.lerp(dark, Math.min(0.85, (0.38 - mottle) * 2.2));
  if (fine > 0.62) r.lerp(dust, (fine - 0.62) * 1.1);
  else if (fine < 0.38) r.lerp(dark, (0.38 - fine) * 1.1);

  const steep = Math.min(1, slope / 0.9);
  r.lerp(new THREE.Color(C.basalt), steep * 0.65);

  const hn = Math.max(0, Math.min(1, (h + 0.5) / 8));
  r.lerp(dust, hn * 0.3);
  r.lerp(new THREE.Color(C.deepTerracotta), (1 - hn) * 0.15);
  return r;
}

const CRATERS = [
  { x: -70, z: 60, r: 7, depth: 1.6 },
  { x: 72, z: -48, r: 6, depth: 1.4 },
  { x: -62, z: -62, r: 8, depth: 1.8 },
  { x: 64, z: 72, r: 6, depth: 1.3 },
  { x: -95, z: -5, r: 7, depth: 1.5 },
  { x: 28, z: -72, r: 6, depth: 1.3 },
  { x: 95, z: 30, r: 8, depth: 1.7 },
  { x: -28, z: 88, r: 6, depth: 1.3 },
  { x: 40, z: -42, r: 5, depth: 1.2 },
  { x: -46, z: 32, r: 5, depth: 1.2 },
];

const HEIGHT_GRID = new Float32Array((WORLD.segments + 1) * (WORLD.segments + 1));

function buildHeightGrid() {
  const s = WORLD.segments;
  const hs = WORLD.half;
  for (let iz = 0; iz <= s; iz++) {
    for (let ix = 0; ix <= s; ix++) {
      const wx = (ix / s) * WORLD.size - hs;
      const wz = (iz / s) * WORLD.size - hs;
      const w = regionWeights(wx, wz);

      let h = fbm(wx * 0.006, wz * 0.006, 5) * 4.5;
      h += fbm(wx * 0.02 + 5.1, wz * 0.02 + 2.7, 3) * 1.6;

      if (w.ares > 0.5) {
        const dx = wx - REGIONS.ares.x;
        const dz = wz - REGIONS.ares.z;
        const d = Math.sqrt(dx * dx + dz * dz) / REGIONS.ares.radius;
        const flat = 1 - Math.min(1, d);
        h = h * (1 - flat * 0.5);
      }

      if (w.canyon > 0.2) {
        const ridge = Math.abs(fbm(wx * 0.02, wz * 0.02, 3) - 0.5) * 2;
        h += ridge * 6 * w.canyon;
      }

      if (w.frost > 0.3) {
        const dx = wx - REGIONS.frost.x;
        const dz = wz - REGIONS.frost.z;
        const d = Math.sqrt(dx * dx + dz * dz) / REGIONS.frost.radius;
        const bowl = 1 - Math.min(1, d);
        h -= bowl * 4 * w.frost;
      }

      if (w.crater > 0.2) {
        const dx = wx - REGIONS.crater.x;
        const dz = wz - REGIONS.crater.z;
        const d = Math.sqrt(dx * dx + dz * dz);
        const rr = REGIONS.crater.radius;
        if (d < rr * 0.75) {
          const floor = 1 - d / (rr * 0.75);
          h -= floor * 3.5 * w.crater;
        } else if (d < rr) {
          const rim = (d - rr * 0.75) / (rr * 0.25);
          h += rim * 5 * w.crater;
        }
      }

      {
        const dcx = wx;
        const dcz = wz;
        const dd = Math.sqrt(dcx * dcx + dcz * dcz);
        if (dd > 195) {
          let rt = (dd - 195) / 65;
          if (rt > 1) rt = 1;
          rt = rt * rt * (3 - 2 * rt);
          const gate = fbm(wx * 0.0025 + 7.7, wz * 0.0025 + 1.2, 2) / 1.5;
          h += 6 * rt;
          h += fbm(wx * 0.008 + 11.3, wz * 0.008 + 4.7, 4) * 26 * rt * (0.35 + 0.65 * gate);
        }
      }

      for (let ci = 0; ci < CRATERS.length; ci++) {        const cr = CRATERS[ci];
        const cdx = wx - cr.x;
        const cdz = wz - cr.z;
        const cd = Math.sqrt(cdx * cdx + cdz * cdz);
        if (cd < cr.r) {
          const bowl = 1 - (cd / cr.r) * (cd / cr.r);
          h -= bowl * cr.depth;
        } else if (cd < cr.r * 1.35) {
          const rim = Math.sin((cd - cr.r) / (cr.r * 0.35) * Math.PI);
          h += rim * cr.depth * 0.45;
        }
      }

      HEIGHT_GRID[iz * (s + 1) + ix] = Math.max(-0.5, Math.min(48, h));
    }
  }
}
buildHeightGrid();

function makeGroundTexture() {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#ddd3c8';
  ctx.fillRect(0, 0, S, S);
  let s = 0x4752414e;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const SPECK = ['#a64f35', '#7e382b', '#d17a4c', '#392d2a', '#c98d64', '#e08a4c', '#4a3226', '#b5651d'];
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 0.6 + rnd() * 1.4;
    ctx.globalAlpha = 0.12 + rnd() * 0.25;
    ctx.fillStyle = SPECK[(rnd() * SPECK.length) | 0];
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 18 + rnd() * 46;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, SPECK[(rnd() * SPECK.length) | 0]);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.10 + rnd() * 0.12;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createTerrainMesh() {
  const s = WORLD.segments;
  const hs = WORLD.size;
  const seg = s;

  const positions = new Float32Array((s + 1) * (s + 1) * 3);
  const normals = new Float32Array((s + 1) * (s + 1) * 3);
  const colors = new Float32Array((s + 1) * (s + 1) * 3);
  const uvs = new Float32Array((s + 1) * (s + 1) * 2);
  const indices = [];

  function h(ix, iz) {
    if (ix < 0) ix = 0;
    if (ix > s) ix = s;
    if (iz < 0) iz = 0;
    if (iz > s) iz = s;
    return HEIGHT_GRID[iz * (s + 1) + ix];
  }

  for (let iz = 0; iz <= s; iz++) {
    for (let ix = 0; ix <= s; ix++) {
      const idx = (iz * (s + 1) + ix) * 3;
      const wx = (ix / s) * hs - hs / 2;
      const wz = (iz / s) * hs - hs / 2;
      const wy = HEIGHT_GRID[iz * (s + 1) + ix];

      positions[idx] = wx;
      positions[idx + 1] = wy;
      positions[idx + 2] = wz;

      const hx0 = h(ix + 1, iz) - h(ix - 1, iz);
      const hz0 = h(ix, iz + 1) - h(ix, iz - 1);
      const slope = Math.sqrt(hx0 * hx0 + hz0 * hz0) / 5;
      const col = regionColour(wx, wz, wy, slope);
      colors[idx] = col.r;
      colors[idx + 1] = col.g;
      colors[idx + 2] = col.b;

      uvs[(iz * (s + 1) + ix) * 2] = ix / s;
      uvs[(iz * (s + 1) + ix) * 2 + 1] = iz / s;

      const hx = h(ix + 1, iz) - h(ix - 1, iz);
      const hz = h(ix, iz + 1) - h(ix, iz - 1);
      const nx = -hx;
      const ny = 2 * (hs / s);
      const nz = -hz;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      normals[idx] = nx / len;
      normals[idx + 1] = ny / len;
      normals[idx + 2] = nz / len;
    }
  }

  for (let iz = 0; iz < s; iz++) {
    for (let ix = 0; ix < s; ix++) {
      const a = iz * (s + 1) + ix;
      const b = a + 1;
      const c = a + (s + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  geo.computeBoundingBox();

  const mat = new THREE.MeshStandardMaterial({
    map: makeGroundTexture(),
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
    flatShading: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'mars-terrain';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = true;
  return mesh;
}
