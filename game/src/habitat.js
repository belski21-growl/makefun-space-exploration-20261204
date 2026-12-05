// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';
import { C } from './palette.js';

function std(color, roughness, metalness, extra) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(extra || {}) });
}

function lamp(color, intensity) {
  return std(color, 0.3, 0.1, { emissive: new THREE.Color(color), emissiveIntensity: intensity });
}

function makeMats() {
  return {
    hull: std(0xf1f4f8, 0.55, 0.12),
    hullWarm: std(0xdbe1e8, 0.65, 0.08),
    dark: std(C.hudPanel, 0.5, 0.3),
    steel: std(C.hudBorder, 0.4, 0.35),
    rust: std(C.marsRust, 0.8, 0.05),
    panel: std(C.hudBorder, 0.35, 0.25),
    glass: std(C.hudDeepSpace, 0.25, 0.4, { emissive: new THREE.Color(C.missionCyan), emissiveIntensity: 0.5 }),
    cyanLamp: lamp(C.missionCyan, 1.8),
    amberLamp: lamp(C.amber, 1.8),
    greenLamp: lamp(C.softGreen, 1.8),
    terracotta: std(C.deepTerracotta, 0.8, 0.05),
    warmDustMat: std(C.warmDust, 0.75, 0.05),
    basaltMat: std(C.basalt, 0.9, 0.0),
    amberPaint: std(C.amber, 0.7, 0.05),
    pipeCyan: std(C.missionCyan, 0.5, 0.2),
    domeGlass: std(C.frozenCyan, 0.08, 0.1, {
      transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false,
      emissive: new THREE.Color(C.frozenCyan), emissiveIntensity: 0.12,
    }),
    greenMat: std(C.softGreen, 0.85, 0.0),
  };
}

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
}

function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 14) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
}

function ports(g, mats, xs, y, z, r) {
  for (const x of xs) {
    const port = cyl(r, r, 0.08, mats.glass, x, y, z, 16);
    port.rotation.x = Math.PI / 2;
    g.add(port);
    g.add(mesh(new THREE.TorusGeometry(r + 0.04, 0.05, 8, 20), mats.steel, x, y, z + 0.02));
  }
}

function ground(group, sampleHeight, x, z, sink = 0.12) {
  group.position.set(x, sampleHeight(x, z) - sink, z);
  return group;
}

function buildTrack(sampleHeight, waypoints, width = 1.15) {
  const positions = [];
  const indices = [];
  let vi = 0;
  for (let w = 0; w < waypoints.length - 1; w++) {
    const a = waypoints[w];
    const b = waypoints[w + 1];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const steps = Math.max(2, Math.ceil(len / 0.8));
    const nx = -dz / len;
    const nz = dx / len;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = a[0] + dx * t;
      const cz = a[1] + dz * t;
      const y = sampleHeight(cx, cz) + 0.06;
      positions.push(cx + nx * width / 2, y, cz + nz * width / 2);
      positions.push(cx - nx * width / 2, y, cz - nz * width / 2);
      if (s > 0 || w > 0) {
        const base = vi;
        indices.push(base - 2, base, base - 1, base - 1, base, base + 1);
      }
      vi += 2;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: C.deepTerracotta, roughness: 1.0, metalness: 0.0,
  }));
  m.receiveShadow = true;
  m.name = 'expedition-track';
  return m;
}

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pipeRun(sampleHeight, waypoints, mat, radius = 0.18) {
  const g = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);
  for (let w = 0; w < waypoints.length - 1; w++) {
    const [ax, az] = waypoints[w];
    const [bx, bz] = waypoints[w + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
    seg.position.set(mx, sampleHeight(mx, mz) + 0.18, mz);
    seg.quaternion.setFromUnitVectors(up, new THREE.Vector3(bx - ax, 0, bz - az).normalize());
    seg.castShadow = true;
    seg.receiveShadow = true;
    g.add(seg);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), mat);
    post.position.set(mx, sampleHeight(mx, mz) + 0.11, mz);
    post.castShadow = true;
    g.add(post);
  }
  return g;
}

function strut(a, b, r, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createHabitat(scene, sampleHeight, addCollider) {
  const mats = makeMats();
  const group = new THREE.Group();
  group.name = 'ares-habitat';
  const blinkers = [];
  const colliders = [];

  function collide(x, z, r) {
    if (addCollider) colliders.push(addCollider(x, z, r));
  }

  {
    const g = new THREE.Group();
    const body = cyl(3.0, 3.0, 10, mats.warmDustMat, 0, 3.0, 0, 20);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const capL = mesh(new THREE.SphereGeometry(3.0, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mats.terracotta, -5, 3.0, 0);
    capL.rotation.z = Math.PI / 2;
    capL.scale.set(1, 0.45, 1);
    g.add(capL);
    const capR = capL.clone();
    capR.position.x = 5;
    capR.rotation.z = -Math.PI / 2;
    g.add(capR);
    ports(g, mats, [-3.6, -1.8, 0, 1.8, 3.6], 3.6, 2.92, 0.38);
    g.add(box(2.2, 3.0, 1.4, mats.dark, 0, 1.5, 3.4));
    g.add(box(1.2, 2.2, 0.15, mats.steel, 0, 1.4, 4.15));
    g.add(box(0.5, 0.12, 0.1, mats.cyanLamp, 0, 2.9, 4.2));
    g.add(box(9.0, 0.35, 0.6, mats.steel, 0, 0.35, 2.2));
    g.add(box(9.0, 0.35, 0.6, mats.steel, 0, 0.35, -2.2));
    g.add(box(8.0, 0.25, 0.5, mats.steel, 0, 6.05, 0));
    for (const lx of [-4.2, 4.2]) {
      const lamp = mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.amberLamp, lx, 6.35, 0);
      g.add(lamp);
      blinkers.push(lamp);
    }
    for (const rx of [-2.5, 2.5]) {
      const ring = mesh(new THREE.TorusGeometry(3.02, 0.06, 8, 28), mats.steel, rx, 3.0, 0);
      ring.rotation.y = Math.PI / 2;
      g.add(ring);
    }
    const roofPipe = cyl(0.09, 0.09, 8.0, mats.steel, 0, 6.32, 0.55, 8);
    roofPipe.rotation.z = Math.PI / 2;
    g.add(roofPipe);
    for (const vx of [-2, 0, 2]) {
      g.add(box(0.9, 0.5, 0.06, mats.dark, vx, 3.6, -3.02));
    }
    g.add(cyl(0.7, 0.7, 2.0, mats.basaltMat, 3.2, 1.0, -3.35, 14));
    g.add(box(0.12, 0.12, 0.8, mats.steel, 3.2, 1.8, -3.1));
    g.add(box(6.0, 0.3, 0.08, mats.steel, 0, 4.6, 2.98));
    g.add(box(1.6, 0.5, 0.08, mats.dark, -3.2, 4.6, 2.99));
    g.add(box(13.5, 0.3, 7.6, mats.basaltMat, 0, 0.15, 0));
    g.add(box(13.5, 0.08, 0.3, mats.amberPaint, 0, 0.32, 3.7));
    ground(g, sampleHeight, 0, -2);
    group.add(g);
    collide(0, -2, 5.6);
    collide(-4.5, -2, 3.0);
    collide(4.5, -2, 3.0);
  }

  {
    const g = new THREE.Group();
    const pad = cyl(6.0, 6.4, 0.3, mats.dark, 0, 0.15, 0, 28);
    pad.castShadow = false;
    g.add(pad);
    const body = cyl(1.6, 2.4, 3.4, mats.hull, 0, 3.6, 0, 16);
    g.add(body);
    const nose = mesh(new THREE.ConeGeometry(1.6, 2.2, 16), mats.warmDustMat, 0, 6.4, 0);
    g.add(nose);
    const nozzle = cyl(0.9, 1.3, 1.0, mats.steel, 0, 1.5, 0, 12);
    g.add(nozzle);
    const band = cyl(1.82, 1.82, 0.35, mats.rust, 0, 4.6, 0, 16);
    g.add(band);
    g.add(cyl(2.28, 2.28, 0.18, mats.steel, 0, 2.6, 0, 18));
    g.add(cyl(2.1, 2.1, 0.18, mats.steel, 0, 3.4, 0, 18));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const win = cyl(0.3, 0.3, 0.08, mats.glass, Math.sin(a) * 1.67, 4.9, Math.cos(a) * 1.67, 12);
      win.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(a), 0, Math.cos(a)));
      g.add(win);
    }
    for (const wx of [-1, 1]) {
      g.add(box(0.9, 0.6, 0.1, mats.glass, wx * 0.9, 4.2, 1.84));
    }
    for (const lx of [-0.25, 0.25]) {
      g.add(box(0.06, 2.4, 0.06, mats.steel, lx, 3.2, 1.84));
    }
    for (const ry of [2.3, 2.9, 3.5, 4.1]) {
      g.add(box(0.5, 0.05, 0.05, mats.steel, 0, ry, 1.84));
    }
    for (const fa of [0, 2.094, 4.189]) {
      const fin = box(0.12, 1.8, 1.3, mats.warmDustMat, Math.sin(fa) * 1.55, 1.0, Math.cos(fa) * 1.55);
      fin.rotation.y = fa;
      g.add(fin);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = cyl(0.09, 0.09, 3.4, mats.steel, Math.sin(a) * 2.2, 1.7, Math.cos(a) * 2.2, 8);
      leg.rotation.z = Math.sin(a) * 0.5;
      leg.rotation.x = -Math.cos(a) * 0.5;
      g.add(leg);
      g.add(cyl(0.5, 0.6, 0.25, mats.dark, Math.sin(a) * 3.1, 0.35, Math.cos(a) * 3.1, 10));
    }
    g.add(box(0.8, 0.08, 0.08, mats.steel, 2.0, 5.2, 0.6));
    const dish = mesh(new THREE.SphereGeometry(0.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), mats.steel, 2.4, 5.2, 0.6);
    dish.rotation.z = -0.9;
    g.add(dish);
    ground(g, sampleHeight, -24, -14);
    group.add(g);
    collide(-24, -14, 4.2);
  }

  {
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const x = 21 + col * 6.5;
        const z = -5 + row * 9;
        const g = new THREE.Group();
        const panel = box(4.6, 0.12, 3.0, mats.panel, 0, 1.5, 0);
        panel.rotation.x = -0.42;
        g.add(panel);
        for (const gz of [-0.8, 0, 0.8]) {
          const grid = box(4.6, 0.02, 0.08, mats.hullWarm, 0, 1.5 + gz * 0.408 + 0.08, gz * 0.913);
          grid.rotation.x = -0.42;
          g.add(grid);
        }
        g.add(box(4.6, 0.06, 0.12, mats.cyanLamp, 0, 1.78, -1.28));
        const post = cyl(0.09, 0.12, 1.5, mats.steel, 0, 0.75, 0, 8);
        g.add(post);
        g.add(box(0.3, 0.25, 0.2, mats.dark, 0, 1.0, 0));
        g.add(box(0.9, 0.08, 0.9, mats.dark, 0, 0.1, 0));
        ground(g, sampleHeight, x, z);
        group.add(g);
        collide(x, z, 1.6);
      }
    }
  }

  {
    const g = new THREE.Group();
    g.add(cyl(0.35, 0.5, 1.0, mats.dark, 0, 0.5, 0, 10));
    g.add(cyl(0.12, 0.2, 8.0, mats.steel, 0, 5.0, 0, 8));
    for (const hy of [3.2, 5.4, 7.2]) {
      const bar = box(2.6, 0.08, 0.08, mats.steel, 0, hy, 0);
      g.add(bar);
    }
    const dish = mesh(new THREE.SphereGeometry(1.1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), mats.steel, 0, 8.6, 0);
    dish.rotation.x = -0.5;
    g.add(dish);
    const beacon = mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.amberLamp, 0, 9.4, 0);
    g.add(beacon);
    blinkers.push(beacon);
    ground(g, sampleHeight, 14, -18);
    group.add(g);
    collide(14, -18, 0.9);
  }

  {
    const g = new THREE.Group();
    g.add(cyl(4.6, 4.8, 0.4, mats.dark, 0, 0.2, 0, 24));
    const floor = mesh(new THREE.CircleGeometry(4.3, 24), mats.greenMat, 0, 0.42, 0);
    floor.rotation.x = -Math.PI / 2;
    floor.castShadow = false;
    g.add(floor);
    const bedPos = [[-2.2, -1.2], [2.0, -1.6], [-1.4, 1.8], [1.8, 1.4], [0, 0]];
    bedPos.forEach(([bx, bz], bi) => {
      g.add(box(1.6, 0.5, 0.9, mats.steel, bx, 0.65, bz));
      g.add(mesh(new THREE.ConeGeometry(0.35, 1.1, 8), mats.greenMat, bx, 1.4, bz));
      if (bi === 0 || bi === 2) {
        g.add(mesh(new THREE.ConeGeometry(0.28, 1.7, 8), mats.greenMat, bx + 0.45, 1.65, bz + 0.3));
      }
    });
    g.add(cyl(0.45, 0.45, 1.3, mats.steel, 0, 1.05, -2.8, 12));
    g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), mats.cyanLamp, 0, 1.8, -2.8));
    const ringBase = mesh(new THREE.TorusGeometry(4.7, 0.18, 8, 32), mats.amberPaint, 0, 0.45, 0);
    ringBase.rotation.x = Math.PI / 2;
    g.add(ringBase);
    g.add(box(1.3, 1.0, 1.1, mats.hull, -2.8, 0.9, 0.6));
    g.add(box(0.5, 0.4, 0.06, mats.glass, -2.8, 1.0, 1.18));
    g.add(cyl(0.12, 0.16, 1.2, mats.dark, 2.6, 1.0, 0.2, 8));
    g.add(mesh(new THREE.ConeGeometry(0.6, 2.6, 8), mats.greenMat, 2.6, 2.5, 0.2));
    const dome = mesh(new THREE.SphereGeometry(4.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mats.domeGlass, 0, 0.4, 0);
    dome.castShadow = false;
    g.add(dome);
    for (let i = 0; i < 5; i++) {
      const rib = mesh(new THREE.TorusGeometry(4.5, 0.07, 6, 24, Math.PI), mats.steel, 0, 0.4, 0);
      rib.rotation.y = (i / 5) * Math.PI;
      g.add(rib);
    }
    ground(g, sampleHeight, -16, -6);
    group.add(g);
    collide(-16, -6, 4.8);
  }

  {
    const g = new THREE.Group();
    g.add(box(2.0, 1.4, 1.6, mats.rust, 0, 0.7, 0));
    g.add(box(1.6, 1.2, 1.4, mats.steel, 2.4, 0.6, 0.4));
    const top = box(1.6, 1.0, 1.3, mats.amberPaint, 0.2, 1.9, 0);
    top.rotation.y = 0.3;
    g.add(top);
    g.add(box(0.08, 1.8, 0.08, mats.steel, 3.6, 0.9, -0.8));
    g.add(box(0.08, 1.8, 0.08, mats.steel, 3.6, 0.9, 0.8));
    g.add(box(0.08, 0.08, 1.8, mats.steel, 3.6, 1.7, 0));
    ground(g, sampleHeight, -14, 10);
    group.add(g);
    collide(-14, 10, 2.2);
    collide(-11.6, 10.4, 1.4);
  }

  {
    const g = new THREE.Group();
    g.add(box(5.0, 3.0, 4.0, mats.basaltMat, 0, 1.5, 0));
    g.add(box(5.4, 0.25, 4.4, mats.warmDustMat, 0, 3.1, 0));
    g.add(box(1.7, 2.5, 0.04, mats.amberPaint, -1.2, 1.1, 2.02));
    g.add(box(1.4, 2.2, 0.12, mats.steel, -1.2, 1.1, 2.05));
    ports(g, mats, [0.6, 1.8], 2.0, 2.06, 0.32);
    g.add(box(5.0, 0.14, 0.1, mats.cyanLamp, 0, 2.9, 2.05));
    g.add(box(5.5, 0.08, 4.5, mats.amberPaint, 0, 2.96, 0));
    g.add(cyl(0.22, 0.28, 1.2, mats.steel, 1.5, 3.7, -1, 10));
    g.add(cyl(0.24, 0.24, 0.15, mats.amberPaint, 1.5, 4.32, -1, 10));
    for (const vx of [-1.5, 1.5]) {
      g.add(box(0.8, 0.35, 0.8, mats.dark, vx, 3.35, 0));
    }
    for (const sx of [-2.2, 2.2]) {
      g.add(box(0.08, 2.6, 0.06, mats.dark, sx, 1.5, 2.03));
    }
    g.add(box(1.2, 1.0, 1.2, mats.rust, 3.6, 0.5, 1.2));
    g.add(box(0.9, 0.9, 0.9, mats.steel, 3.5, 1.45, 1.1));
    const lamp = mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.amberLamp, 2.4, 3.35, 1.8);
    g.add(lamp);
    blinkers.push(lamp);
    ground(g, sampleHeight, 12, 14);
    group.add(g);
    collide(12, 14, 3.2);
    collide(15.5, 15.2, 1.2);
  }

  {
    const g = new THREE.Group();
    g.add(cyl(1.6, 1.6, 3.2, mats.warmDustMat, 0, 1.6, 0, 16));
    g.add(cyl(1.65, 1.65, 0.3, mats.rust, 0, 3.1, 0, 16));
    const hopper = mesh(new THREE.ConeGeometry(1.1, 1.4, 12), mats.dark, 2.6, 2.2, 0);
    hopper.rotation.z = Math.PI;
    g.add(hopper);
    const pipe = cyl(0.18, 0.18, 3.4, mats.steel, 1.3, 1.0, 0, 8);
    pipe.rotation.z = Math.PI / 2;
    g.add(pipe);
    g.add(cyl(0.22, 0.3, 2.4, mats.steel, -1.9, 1.6, -0.8, 8));
    const lamp = mesh(new THREE.SphereGeometry(0.15, 10, 8), mats.amberLamp, -1.9, 2.95, -0.8);
    g.add(lamp);
    blinkers.push(lamp);
    ground(g, sampleHeight, -18, -26);
    group.add(g);
    collide(-18, -26, 2.6);
    collide(-15.4, -26, 1.4);
  }

  {
    const g = new THREE.Group();
    const pad = cyl(4.2, 4.4, 0.18, mats.dark, 0, 0.09, 0, 28);
    pad.castShadow = false;
    g.add(pad);
    const ring = mesh(new THREE.TorusGeometry(3.4, 0.09, 8, 32), mats.amberLamp, 0, 0.22, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    for (const [px, pz] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]]) {
      g.add(cyl(0.09, 0.09, 1.1, mats.steel, px, 0.55, pz, 8));
      const lamp = mesh(new THREE.SphereGeometry(0.13, 10, 8), mats.amberLamp, px, 1.2, pz);
      g.add(lamp);
      blinkers.push(lamp);
      collide(26 + px, 22 + pz, 0.35);
    }
    ground(g, sampleHeight, 26, 22);
    group.add(g);
  }

  {
    const g = new THREE.Group();
    g.add(cyl(0.9, 0.9, 2.2, mats.basaltMat, 0, 1.1, 0, 14));
    g.add(cyl(0.95, 0.95, 0.25, mats.rust, 0, 2.2, 0, 14));
    const post = cyl(0.08, 0.08, 1.6, mats.steel, 1.2, 0.8, 0, 8);
    g.add(post);
    const hose = mesh(new THREE.TorusGeometry(0.35, 0.07, 8, 16), mats.dark, 1.2, 1.1, 0);
    g.add(hose);
    g.add(box(0.5, 0.35, 0.15, mats.dark, 1.2, 1.75, 0));
    g.add(box(0.2, 0.1, 0.06, mats.greenLamp, 1.2, 1.78, 0.1));
    ground(g, sampleHeight, 6, -12);
    group.add(g);
    collide(6, -12, 1.3);
  }

  {
    const g = new THREE.Group();
    const desk = box(2.4, 1.0, 0.9, mats.basaltMat, 0, 0.5, 0);
    desk.rotation.y = 0.35;
    g.add(desk);
    const stand = box(0.15, 0.6, 0.15, mats.steel, 0, 1.3, -0.15);
    stand.rotation.y = 0.35;
    g.add(stand);
    const screen = box(1.6, 1.0, 0.08, mats.glass, 0, 1.9, -0.15);
    screen.rotation.y = 0.35;
    screen.rotation.x = -0.15;
    g.add(screen);
    const keys = box(1.8, 0.06, 0.5, mats.dark, 0, 1.03, 0.15);
    keys.rotation.y = 0.35;
    g.add(keys);
    for (let k = 0; k < 5; k++) {
      const key = box(0.24, 0.04, 0.3, mats.cyanLamp, -0.6 + k * 0.3, 1.07, 0.15);
      key.rotation.y = 0.35;
      g.add(key);
    }
    g.add(cyl(0.06, 0.06, 1.8, mats.steel, 1.4, 0.9, -0.6, 8));
    g.add(cyl(0.08, 0.08, 0.3, mats.steel, 1.4, 1.85, -0.6, 8));
    const dish = mesh(new THREE.SphereGeometry(0.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), mats.steel, 1.4, 1.95, -0.6);
    dish.rotation.x = -0.6;
    g.add(dish);
    g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), mats.cyanLamp, 1.4, 2.2, -0.35));
    g.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), mats.amberLamp, -1.05, 1.05, 0.3));
    ground(g, sampleHeight, -6, 18);
    group.add(g);
    collide(-6, 18, 1.6);
  }

  {
    const g = new THREE.Group();
    const body = cyl(2.2, 2.2, 6.0, mats.steel, 0, 2.2, 0, 18);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const capL = mesh(new THREE.SphereGeometry(2.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mats.terracotta, -3, 2.2, 0);
    capL.rotation.z = Math.PI / 2;
    capL.scale.set(1, 0.45, 1);
    g.add(capL);
    const capR = capL.clone();
    capR.position.x = 3;
    capR.rotation.z = -Math.PI / 2;
    g.add(capR);
    for (const rx of [-1.5, 1.5]) {
      const ring = mesh(new THREE.TorusGeometry(2.26, 0.06, 8, 24), mats.steel, rx, 2.2, 0);
      ring.rotation.y = Math.PI / 2;
      g.add(ring);
    }
    ports(g, mats, [-1.7, 0, 1.7], 2.7, 2.12, 0.3);
    g.add(box(1.6, 2.2, 1.0, mats.dark, 0, 1.1, 2.5));
    g.add(box(6.4, 0.3, 0.5, mats.steel, 0, 0.25, 1.6));
    g.add(box(6.4, 0.3, 0.5, mats.steel, 0, 0.25, -1.6));
    g.add(box(5.0, 0.2, 0.4, mats.steel, 0, 4.5, 0));
    const lamp = mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.amberLamp, -2.6, 4.75, 0);
    g.add(lamp);
    blinkers.push(lamp);
    g.add(cyl(0.07, 0.1, 2.4, mats.steel, 2.8, 5.4, -0.8, 8));
    g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), mats.cyanLamp, 2.8, 6.7, -0.8));
    g.add(box(5.4, 0.25, 0.06, mats.steel, 0, 3.4, 1.86));
    g.rotation.y = 0.5;
    ground(g, sampleHeight, 11, -9);
    group.add(g);
    collide(11, -9, 3.5);
  }

  {
    const tanks = [
      { x: -23, z: -23, h: 3.0, mat: mats.basaltMat },
      { x: -25.5, z: -26, h: 3.6, mat: mats.warmDustMat },
      { x: -22, z: -27.5, h: 2.6, mat: mats.steel },
    ];
    for (const t of tanks) {
      const g = new THREE.Group();
      g.add(cyl(1.0, 1.0, t.h, t.mat, 0, t.h / 2, 0, 14));
      g.add(cyl(1.04, 1.04, 0.25, mats.rust, 0, t.h - 0.5, 0, 14));
      g.add(mesh(new THREE.SphereGeometry(1.0, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), t.mat, 0, t.h, 0));
      ground(g, sampleHeight, t.x, t.z);
      group.add(g);
      collide(t.x, t.z, 1.2);
    }
    group.add(pipeRun(sampleHeight, [[-23, -23], [-25.5, -26]], mats.steel));
  }

  {
    const g = new THREE.Group();
    g.add(cyl(0.3, 0.45, 0.8, mats.basaltMat, 0, 0.4, 0, 10));
    const legTop = 0.3;
    const legBot = 1.2;
    const legH = 5.0;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      g.add(strut(
        new THREE.Vector3(Math.cos(a) * legBot, 0.6, Math.sin(a) * legBot),
        new THREE.Vector3(Math.cos(a) * legTop, legH, Math.sin(a) * legTop),
        0.08, mats.steel,
      ));
    }
    for (const hy of [2.0, 3.5]) {
      const rr = legBot + (legTop - legBot) * (hy / legH);
      for (let i = 0; i < 3; i++) {
        const a1 = (i / 3) * Math.PI * 2 + 0.5;
        const a2 = ((i + 1) / 3) * Math.PI * 2 + 0.5;
        g.add(strut(
          new THREE.Vector3(Math.cos(a1) * rr, hy, Math.sin(a1) * rr),
          new THREE.Vector3(Math.cos(a2) * rr, hy, Math.sin(a2) * rr),
          0.05, mats.steel,
        ));
      }
    }
    g.add(box(0.9, 0.15, 0.9, mats.steel, 0, 5.1, 0));
    const dish = mesh(new THREE.SphereGeometry(0.9, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), mats.steel, 0, 5.6, 0);
    dish.rotation.x = -0.5;
    g.add(dish);
    g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), mats.cyanLamp, 0, 6.1, 0));
    g.add(box(1.2, 0.9, 1.2, mats.basaltMat, 0.9, 0.45, 0.6));
    ground(g, sampleHeight, -8, 2);
    group.add(g);
    collide(-8, 2, 0.8);
  }

  for (const [lx, lz] of [[8, 6], [-8, 4], [18, 8], [10, 20], [-2, -10]]) {
    const g = new THREE.Group();
    g.add(cyl(0.22, 0.3, 0.4, mats.basaltMat, 0, 0.2, 0, 10));
    g.add(cyl(0.07, 0.1, 3.2, mats.steel, 0, 1.8, 0, 8));
    g.add(box(0.9, 0.07, 0.07, mats.steel, 0.45, 3.35, 0));
    const lamp = mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.amberLamp, 0.9, 3.3, 0);
    g.add(lamp);
    blinkers.push(lamp);
    ground(g, sampleHeight, lx, lz);
    group.add(g);
    collide(lx, lz, 0.3);
  }

  {
    const clusters = [
      { x: -11, z: 13, n: 4 },
      { x: 16, z: 11, n: 3 },
      { x: -14, z: -22, n: 4 },
      { x: 20, z: 27, n: 3 },
    ];
    const cols = [C.marsRust, C.hudBorder, C.basalt, C.warmDust];
    const geo = new THREE.CylinderGeometry(0.45, 0.45, 1.0, 12);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0.1 });
    const inst = new THREE.InstancedMesh(geo, mat, 14);
    inst.castShadow = true;
    inst.receiveShadow = true;
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(1, 1, 1);
    const col = new THREE.Color();
    const rnd = mulberry32(7);
    let bi = 0;
    for (const c of clusters) {
      for (let i = 0; i < c.n; i++) {
        const ox = (rnd() - 0.5) * 1.6;
        const oz = (rnd() - 0.5) * 1.6;
        const bx = c.x + ox;
        const bz = c.z + oz;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI * 2);
        m4.compose(new THREE.Vector3(bx, sampleHeight(bx, bz) + 0.5, bz), q, s);
        inst.setMatrixAt(bi, m4);
        col.setHex(cols[bi % cols.length]);
        inst.setColorAt(bi, col);
        bi++;
      }
      collide(c.x, c.z, 1.1);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.name = 'barrels';
    group.add(inst);
  }

  for (const [cx, cz, rot] of [[-10, -10, 0.4], [15, -4, 1.1], [-20, -20, 0.2]]) {
    const g = new THREE.Group();
    g.add(box(1.4, 1.0, 1.2, mats.terracotta, 0, 0.5, 0));
    const top = box(1.1, 0.9, 1.0, mats.steel, 0.2, 1.45, 0.1);
    top.rotation.y = 0.5;
    g.add(top);
    g.add(box(0.9, 0.8, 0.9, mats.amberPaint, 1.4, 0.4, 0.5));
    g.rotation.y = rot;
    ground(g, sampleHeight, cx, cz);
    group.add(g);
    collide(cx, cz, 1.2);
  }

  {
    const g = new THREE.Group();
    const wheel = mesh(new THREE.TorusGeometry(0.7, 0.22, 10, 20), mats.dark, -0.8, 0.7, 0);
    wheel.rotation.y = 0.4;
    g.add(wheel);
    const panel = box(1.8, 0.06, 1.2, mats.steel, 0.8, 0.9, 0.3);
    panel.rotation.z = 0.5;
    panel.rotation.y = -0.3;
    g.add(panel);
    g.add(box(0.8, 0.7, 0.8, mats.terracotta, 0.9, 0.35, -0.7));
    g.add(box(0.6, 0.5, 0.6, mats.amberPaint, -0.2, 0.25, -0.9));
    ground(g, sampleHeight, 17, 14);
    group.add(g);
    collide(17, 14, 1.2);
  }

  group.add(pipeRun(sampleHeight, [[-18, -26], [-14, -18], [-8, -10], [-5, -4]], mats.steel));
  group.add(pipeRun(sampleHeight, [[6, -12], [6, -7], [5, -4]], mats.pipeCyan));
  {
    const g = new THREE.Group();
    g.add(box(1.0, 0.8, 0.8, mats.basaltMat, 0, 0.7, 0));
    g.add(box(1.05, 0.1, 0.85, mats.amberPaint, 0, 1.15, 0));
    const wheel = mesh(new THREE.TorusGeometry(0.25, 0.05, 8, 16), mats.rust, 0, 1.25, 0);
    wheel.rotation.x = Math.PI / 2;
    g.add(wheel);
    ground(g, sampleHeight, -5, -4);
    group.add(g);
  }

  for (const bx of [20, 23.5, 27, 30.5, 34]) {
    const g = new THREE.Group();
    g.add(cyl(0.09, 0.12, 0.6, mats.steel, 0, 0.3, 0, 8));
    g.add(mesh(new THREE.SphereGeometry(0.11, 8, 6), mats.amberLamp, 0, 0.65, 0));
    ground(g, sampleHeight, bx, 8);
    group.add(g);
  }

  {
    const t1 = buildTrack(sampleHeight, [[0, 16], [0, 8], [0, 2]]);
    const t2 = buildTrack(sampleHeight, [[0, 2], [10, 12], [20, 19], [26, 22]]);
    const t3 = buildTrack(sampleHeight, [[0, 2], [10, -2], [20, -5]]);
    group.add(t1, t2, t3);
  }

  scene.add(group);

  function update(dt, time) {
    const on = (Math.sin(time * 2.2) > 0) ? 1.8 : 0.25;
    for (let i = 0; i < blinkers.length; i++) {
      blinkers[i].material.emissiveIntensity = on;
    }
  }

  return { group, colliders, update, blinkerCount: blinkers.length };
}
