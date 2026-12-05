// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';
import { C } from './palette.js';

const WAYPOINTS = [
  { x: 2, z: 24 },
  { x: 14, z: 28 },
  { x: 22, z: 30 },
  { x: 16, z: 18 },
];

const WALK_SPEED = 0.8;
const FOLLOW_SPEED = 1.2;
const FETCH_SPEED = 1.0;
const FOLLOW_DIST = 3.0;
const SCAN_RADIUS = 15;
const SCAN_PULSE_TIME = 1.2;
const SCAN_RESCAN = 5.0;
const ARRIVE_R = 0.5;
const COLLECT_R = 3.5;
const ROBOT_RADIUS = 0.6;
const STEP_FREQ = 3.2;
const MODES = ['PATROL', 'FOLLOW', 'SCAN'];

function std(color, roughness, metalness, extra) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(extra || {}) });
}

function lamp(color, intensity) {
  return std(color, 0.3, 0.1, { emissive: new THREE.Color(color), emissiveIntensity: intensity });
}

function basic(color, opacity) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false,
  });
}

function makeMats() {
  return {
    hull: std(C.hudBorder, 0.45, 0.35),
    deck: std(C.warmDust, 0.7, 0.05),
    dark: std(C.hudPanel, 0.5, 0.3),
    steel: std(C.hudBorder, 0.4, 0.35),
    leg: std(C.basalt, 0.8, 0.1),
    rust: std(C.marsRust, 0.8, 0.05),
    amber: std(C.amber, 0.7, 0.05),
    eye: lamp(C.missionCyan, 2.2),
    beacon: lamp(C.amber, 0.4),
    pulse: basic(C.missionCyan, 0),
    markerBeam: basic(C.missionCyan, 0.45),
    markerRing: basic(C.missionCyan, 0.8),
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

function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 10) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
}

export function compass(dx, dz) {
  const ax = Math.abs(dx);
  const az = Math.abs(dz);
  const ns = dz < -az * 0.4 ? 'N' : dz > az * 0.4 ? 'S' : '';
  const ew = dx > ax * 0.4 ? 'E' : dx < -ax * 0.4 ? 'W' : '';
  return (ns + ew) || 'here';
}

export function createRobot({ scene, sampleHeight, resolveCircle, getPlayerPos, getDeposits, onCollect, log, sfx }) {
  const mats = makeMats();
  const say = typeof log === 'function' ? log : () => {};
  const sfxFn = typeof sfx === 'function' ? sfx : () => {};
  const group = new THREE.Group();
  group.name = 'quadruped-robot';

  const body = new THREE.Group();
  body.position.y = 0.08;
  group.add(body);
  body.add(box(0.72, 0.28, 1.15, mats.hull, 0, 0.6, 0));
  body.add(box(0.6, 0.1, 0.95, mats.deck, 0, 0.78, 0));
  body.add(box(0.74, 0.05, 1.0, mats.amber, 0, 0.5, 0));
  body.add(box(0.5, 0.08, 0.3, mats.dark, 0, 0.84, -0.38));
  body.add(box(0.2, 0.16, 0.2, mats.rust, -0.12, 0.96, -0.38));
  body.add(box(0.18, 0.12, 0.18, mats.steel, 0.13, 0.94, -0.38));

  const head = new THREE.Group();
  head.position.set(0, 0.82, 0.5);
  body.add(head);
  head.add(box(0.34, 0.22, 0.3, mats.dark, 0, 0.08, 0));
  head.add(box(0.3, 0.08, 0.03, mats.eye, 0, 0.09, 0.16));
  for (const ex of [-0.08, 0.08]) {
    head.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), mats.eye, ex, 0.09, 0.17));
  }
  head.add(cyl(0.015, 0.02, 0.34, mats.steel, 0.12, 0.36, -0.05, 6));
  head.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), mats.eye, 0.12, 0.54, -0.05));
  body.add(cyl(0.03, 0.04, 0.14, mats.steel, -0.18, 0.9, -0.42, 6));
  const beacon = mesh(new THREE.SphereGeometry(0.06, 10, 8), mats.beacon, -0.18, 1.0, -0.42);
  body.add(beacon);

  const legs = [];
  const hipY = 0.62;
  for (const [hx, hz, phase] of [
    [-0.42, 0.38, 0],
    [0.42, 0.38, Math.PI],
    [-0.42, -0.38, Math.PI],
    [0.42, -0.38, 0],
  ]) {
    const hip = new THREE.Group();
    hip.position.set(hx, hipY, hz);
    group.add(hip);
    hip.add(box(0.1, 0.3, 0.1, mats.leg, 0, -0.15, 0));
    const knee = new THREE.Group();
    knee.position.set(0, -0.3, 0);
    hip.add(knee);
    knee.add(box(0.08, 0.3, 0.08, mats.leg, 0, -0.15, 0));
    knee.add(box(0.14, 0.06, 0.2, mats.dark, 0, -0.32, 0.03));
    legs.push({ hip, knee, phase });
  }

  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40), mats.pulse);
  pulse.rotation.x = -Math.PI / 2;
  pulse.position.y = 0.06;
  pulse.name = 'robot-scan-pulse';
  group.add(pulse);

  const marker = new THREE.Group();
  marker.name = 'robot-scan-marker';
  marker.visible = false;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 7, 10, 1, true), mats.markerBeam);
  beam.position.y = 3.5;
  beam.castShadow = false;
  marker.add(beam);
  const mring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.35, 32), mats.markerRing);
  mring.rotation.x = -Math.PI / 2;
  mring.position.y = 0.1;
  marker.add(mring);
  scene.add(marker);

  const chip = document.createElement('div');
  chip.id = 'robot-chip';
  chip.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:20;'
    + 'background:rgba(16,25,35,0.90);border:1px solid #344B5C;border-radius:8px;'
    + 'padding:7px 10px;font-family:Rajdhani,Arial,sans-serif;font-size:12px;font-weight:600;'
    + 'letter-spacing:0.08em;color:#F4F7FA;pointer-events:none;';
  const ui = document.getElementById('ui');
  if (ui) ui.appendChild(chip);
  else document.body.appendChild(chip);

  const pos = new THREE.Vector3(WAYPOINTS[0].x, 0, WAYPOINTS[0].z);
  let wpIndex = 1;
  let heading = Math.atan2(
    WAYPOINTS[1].x - WAYPOINTS[0].x,
    WAYPOINTS[1].z - WAYPOINTS[0].z
  );
  let pauseLeft = 0;
  let phase = 0;
  let walkBlend = 0;
  let mode = 'PATROL';
  let samples = 0;
  const sampled = new Set();
  let scanTarget = null;
  let scanPhase = 'idle';
  let scanTimer = 0;
  let pulseT = 0;
  let pulseMax = 12;

  group.position.set(pos.x, sampleHeight(pos.x, pos.z), pos.z);
  group.rotation.y = heading;

  function renderChip() {
    chip.textContent = 'ROBOT ' + mode + ' | SAMPLES ' + samples;
  }
  renderChip();

  function faceToward(tx, tz, dt, rate) {
    const want = Math.atan2(tx - pos.x, tz - pos.z);
    let dh = want - heading;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    heading += dh * Math.min(1, dt * rate);
  }

  function stepToward(tx, tz, speed, dt, arriveR) {
    const dx = tx - pos.x;
    const dz = tz - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= arriveR) return false;
    const step = Math.min(dist, speed * dt);
    let nx = pos.x + (dx / dist) * step;
    let nz = pos.z + (dz / dist) * step;
    if (typeof resolveCircle === 'function') {
      const solved = resolveCircle(nx, nz, ROBOT_RADIUS);
      nx = solved.x;
      nz = solved.z;
    }
    pos.x = nx;
    pos.z = nz;
    faceToward(tx, tz, dt, 4);
    phase += STEP_FREQ * dt;
    return true;
  }

  function startPulse(maxScale) {
    pulseT = 0;
    pulseMax = maxScale;
  }

  function runPulse(dt) {
    pulseT += dt / SCAN_PULSE_TIME;
    if (pulseT >= 1) {
      mats.pulse.opacity = 0;
      return true;
    }
    const s = 1 + pulseT * (pulseMax - 1);
    pulse.scale.set(s, s, 1);
    mats.pulse.opacity = 0.75 * (1 - pulseT);
    return false;
  }

  function nearestDeposit() {
    if (typeof getDeposits !== 'function') return null;
    let best = null;
    let bestD = Infinity;
    for (const d of getDeposits()) {
      if (sampled.has(d.key)) continue;
      const dist = Math.hypot(d.x - pos.x, d.z - pos.z);
      if (dist <= SCAN_RADIUS && dist < bestD) {
        best = d;
        bestD = dist;
      }
    }
    return best ? { deposit: best, dist: bestD } : null;
  }

  function showMarker(d) {
    marker.position.set(d.x, sampleHeight(d.x, d.z), d.z);
    marker.visible = true;
  }

  function hideMarker() {
    marker.visible = false;
    scanTarget = null;
  }

  function setMode(next) {
    if (next === mode) return;
    mode = next;
    hideMarker();
    mats.pulse.opacity = 0;
    if (mode === 'SCAN') {
      scanPhase = 'pulse';
      scanTimer = 0;
      startPulse(30);
    } else {
      scanPhase = 'idle';
    }
    renderChip();
    say('Robot mode: ' + mode);
  }

  function cycleMode() {
    const i = MODES.indexOf(mode);
    sfxFn('ui');
    setMode(MODES[(i + 1) % MODES.length]);
  }

  function update(dt, time) {
    let moving = false;

    if (mode === 'PATROL') {
      const target = WAYPOINTS[wpIndex];
      if (pauseLeft > 0) {
        pauseLeft -= dt;
        if (runPulse(dt) && pauseLeft <= 0) {
          wpIndex = (wpIndex + 1) % WAYPOINTS.length;
        }
      } else {
        moving = stepToward(target.x, target.z, WALK_SPEED, dt, ARRIVE_R);
        if (!moving) {
          pauseLeft = 2.5;
          startPulse(12);
        }
      }
    } else if (mode === 'FOLLOW') {
      const p = typeof getPlayerPos === 'function' ? getPlayerPos() : null;
      if (p) {
        const d = Math.hypot(p.x - pos.x, p.z - pos.z);
        if (d > FOLLOW_DIST + 0.6) {
          moving = stepToward(p.x, p.z, FOLLOW_SPEED, dt, FOLLOW_DIST);
        } else {
          faceToward(p.x, p.z, dt, 3);
        }
      }
    } else if (mode === 'SCAN') {
      if (scanPhase === 'pulse') {
        if (runPulse(dt)) {
          const found = nearestDeposit();
          if (found) {
            scanTarget = found.deposit;
            showMarker(scanTarget);
            say('SCAN: ' + scanTarget.name + ' ' + found.dist.toFixed(1) + ' m '
              + compass(scanTarget.x - pos.x, scanTarget.z - pos.z));
            scanPhase = 'fetch';
          } else {
            say('SCAN: no signal in range');
            scanPhase = 'wait';
            scanTimer = SCAN_RESCAN;
          }
        }
      } else if (scanPhase === 'fetch' && scanTarget) {
        moving = stepToward(scanTarget.x, scanTarget.z, FETCH_SPEED, dt, COLLECT_R);
        if (!moving) {
          const got = typeof onCollect === 'function' ? onCollect(scanTarget.key) : true;
          sampled.add(scanTarget.key);
          if (got) {
            samples += 1;
            renderChip();
            say('Robot collected 1 sample (total ' + samples + ')');
          } else say('Deposit depleted before collection');
          hideMarker();
          scanPhase = 'wait';
          scanTimer = 1.0;
        }
      } else if (scanPhase === 'wait') {
        scanTimer -= dt;
        if (scanTimer <= 0) {
          scanPhase = 'pulse';
          startPulse(30);
        }
      }
    }

    walkBlend += ((moving ? 1 : 0) - walkBlend) * Math.min(1, dt * 6);

    for (const leg of legs) {
      const p = phase + leg.phase;
      const swing = Math.sin(p) * 0.45 * walkBlend;
      const lift = Math.max(0, Math.sin(p + 0.6)) * 0.8 * walkBlend;
      leg.hip.rotation.x = swing;
      leg.knee.rotation.x = -lift;
    }

    body.position.y = 0.08 + Math.abs(Math.cos(phase)) * 0.03 * walkBlend;
    body.rotation.z = Math.sin(phase) * 0.02 * walkBlend;
    body.rotation.x = Math.sin(phase * 2) * 0.012 * walkBlend;

    if (moving) {
      head.rotation.y += (0 - head.rotation.y) * Math.min(1, dt * 3);
    } else {
      head.rotation.y = Math.sin(time * 0.9) * 0.7;
    }

    mats.beacon.emissiveIntensity = (mode === 'SCAN')
      ? ((Math.sin(time * 9) > 0) ? 2.4 : 0.3)
      : 0.4;

    group.position.set(pos.x, sampleHeight(pos.x, pos.z), pos.z);
    group.rotation.y = heading;
  }

  function place(x, z) {
    pos.set(x, 0, z);
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < WAYPOINTS.length; i++) {
      const d = Math.hypot(WAYPOINTS[i].x - x, WAYPOINTS[i].z - z);
      if (d < bestD) { bestD = d; best = i; }
    }
    wpIndex = (best + 1) % WAYPOINTS.length;
    const t = WAYPOINTS[wpIndex];
    heading = Math.atan2(t.x - x, t.z - z);
    pauseLeft = 0;
    group.position.set(x, sampleHeight(x, z), z);
    group.rotation.y = heading;
  }

  scene.add(group);
  return {
    group,
    update,
    place,
    cycleMode,
    setMode,
    get mode() { return mode; },
    get samples() { return samples; },
    get scanTarget() { return scanTarget; },
    get scanPhase() { return scanPhase; },
    get position() { return pos; },
  };
}
