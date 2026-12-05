// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';
import { C } from './palette.js';

const MAX_SPEED = 12.0;
const REVERSE_MAX = 4.5;
const ACCEL = 6.5;
const BRAKE_DECEL = 12.0;
const COAST_DECEL = 1.8;
const STEER_MAX = 0.5;
const STEER_RATE = 2.6;
const WHEELBASE = 2.4;
const MAX_TURN_RATE = 1.2;
const MAX_SLOPE = 0.7;
const ROVER_RADIUS = 1.7;
const WORLD_BOUND = 272;
const WHEEL_R = 0.62;

const SPAWN = { x: 26, z: 22 };
const SPAWN_HEADING = 0.96;

function std(color, roughness, metalness, extra) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(extra || {}) });
}

function lamp(color, intensity) {
  return std(color, 0.3, 0.1, { emissive: new THREE.Color(color), emissiveIntensity: intensity });
}

function makeMats() {
  return {
    hull: std(0xd17a4c, 0.6, 0.1),
    hullWarm: std(C.hudBorder, 0.5, 0.3),
    dark: std(C.hudPanel, 0.5, 0.3),
    steel: std(C.hudBorder, 0.4, 0.35),
    rust: std(C.marsRust, 0.8, 0.05),
    tyre: std(0x1c1714, 0.95, 0.0),
    hub: std(C.amber, 0.5, 0.3),
    glass: std(C.hudDeepSpace, 0.25, 0.4, { emissive: new THREE.Color(C.missionCyan), emissiveIntensity: 0.4 }),
    cyanLamp: lamp(C.missionCyan, 1.8),
    amberLamp: lamp(C.amber, 1.8),
    headlamp: std(0xfff2cc, 0.2, 0.1, { emissive: new THREE.Color(0xffe9a8), emissiveIntensity: 2.2 }),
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

function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 12) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
}

export function createRover({ scene, sampleHeight, astronaut, cameraController, resolveCircle }) {
  const mats = makeMats();
  const group = new THREE.Group();
  group.name = 'rover-nyx-01';

  const wheels = [];
  const steerGroups = [];

  group.add(box(2.0, 0.42, 3.4, mats.hull, 0, 0.95, 0));
  group.add(box(2.06, 0.12, 3.44, mats.steel, 0, 0.72, 0));
  group.add(box(0.5, 0.18, 3.0, mats.rust, 0, 1.2, -0.1));
  group.add(box(0.04, 0.14, 3.0, mats.amberLamp, 1.02, 0.95, 0));
  group.add(box(0.04, 0.14, 3.0, mats.amberLamp, -1.02, 0.95, 0));
  group.add(box(1.2, 0.1, 0.06, mats.cyanLamp, 0, 1.05, 1.72));
  group.add(box(0.9, 0.22, 0.05, mats.dark, 0, 0.95, 1.73));
  group.add(box(0.9, 0.22, 0.05, mats.dark, 0, 0.95, -1.73));

  group.add(box(1.7, 0.62, 1.3, mats.hullWarm, 0, 1.45, 0.55));
  const screen = box(1.6, 0.7, 0.08, mats.glass, 0, 1.52, 1.22);
  screen.rotation.x = -0.28;
  group.add(screen);
  for (const sx of [-0.88, 0.88]) {
    group.add(box(0.05, 0.35, 0.8, mats.glass, sx, 1.45, 0.55));
  }
  group.add(box(1.8, 0.08, 1.4, mats.dark, 0, 1.8, 0.55));
  group.add(box(0.5, 0.3, 0.5, mats.dark, -0.5, 2.0, 0.55));
  group.add(box(0.06, 0.06, 1.2, mats.amberLamp, 0.85, 1.86, 0.55));
  group.add(box(0.06, 0.06, 1.2, mats.amberLamp, -0.85, 1.86, 0.55));

  group.add(box(1.7, 0.1, 1.1, mats.dark, 0, 1.2, -1.05));
  group.add(box(0.6, 0.5, 0.6, mats.rust, -0.45, 1.5, -1.05));
  group.add(box(0.5, 0.4, 0.5, mats.hullWarm, 0.4, 1.45, -1.1));
  group.add(box(1.7, 0.08, 0.08, mats.steel, 0, 1.35, -1.62));

  group.add(cyl(0.05, 0.07, 0.9, mats.steel, -0.7, 1.6, -1.45, 8));
  const dishPivot = new THREE.Group();
  dishPivot.position.set(-0.7, 2.1, -1.45);
  const dish = mesh(new THREE.SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), mats.hullWarm, 0, 0.12, 0);
  dish.rotation.x = -0.7;
  dishPivot.add(dish);
  dishPivot.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), mats.cyanLamp, 0, 0.3, 0));
  group.add(dishPivot);

  group.add(cyl(0.015, 0.02, 0.9, mats.steel, 0.75, 1.65, -1.5, 6));
  group.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), mats.cyanLamp, 0.75, 2.12, -1.5));

  for (const sx of [-0.7, 0.7]) {
    group.add(box(0.34, 0.2, 0.1, mats.dark, sx, 0.92, 1.74));
    group.add(box(0.26, 0.12, 0.05, mats.headlamp, sx, 0.92, 1.8));
  }
  group.add(box(1.9, 0.12, 0.12, mats.steel, 0, 0.75, 1.85));
  group.add(box(1.6, 0.08, 0.06, mats.amberLamp, 0, 1.0, -1.75));
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, 0, 10);
  group.add(spotTarget);
  const spot = new THREE.SpotLight(0xffe9a8, 60, 32, 0.55, 0.45, 1.2);
  spot.position.set(0, 1.0, 1.7);
  spot.target = spotTarget;
  group.add(spot);

  function buildWheel(x, z, steers) {
    const steer = new THREE.Group();
    steer.position.set(x, 0, z);
    const spin = new THREE.Group();
    steer.add(spin);
    const tyreGeo = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.3, 18);
    const tyre = new THREE.Mesh(tyreGeo, mats.tyre);
    tyre.rotation.z = Math.PI / 2;
    tyre.castShadow = true;
    tyre.receiveShadow = true;
    spin.add(tyre);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 10), mats.hub);
    hub.rotation.z = Math.PI / 2;
    hub.castShadow = true;
    spin.add(hub);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tread = box(0.32, 0.08, 0.14, mats.tyre, 0, Math.sin(a) * WHEEL_R, Math.cos(a) * WHEEL_R);
      tread.rotation.x = a;
      spin.add(tread);
    }
    spin.position.y = WHEEL_R;
    group.add(steer);
    steer.add(box(0.36, 0.06, 1.0, mats.steel, 0, 1.3, 0));
    const arm = box(0.1, 0.1, 0.62, mats.steel, x * 0.92, 0.78, z);
    arm.rotation.x = x > 0 ? 0.5 : -0.5;
    arm.rotation.z = x > 0 ? 0.45 : -0.45;
    group.add(arm);
    wheels.push(spin);
    if (steers) steerGroups.push(steer);
    return steer;
  }
  for (const z of [-1.3, 0, 1.3]) {
    buildWheel(1.08, z, z > 0);
    buildWheel(-1.08, z, z > 0);
  }

  group.position.set(SPAWN.x, sampleHeight(SPAWN.x, SPAWN.z), SPAWN.z);
  group.rotation.y = SPAWN_HEADING;
  scene.add(group);

  const keys = new Set();
  let heading = SPAWN_HEADING;
  let speed = 0;
  let steer = 0;
  let driving = false;
  let onDriveChange = null;
  let impact = 0;
  let stormF = 1;

  function onKeyDown(e) {
    if (window.NYX && window.NYX.paused) return;
    if (e.code === 'Space') e.preventDefault();
    if (e.code === 'KeyR' && driving && !e.repeat) {
      exit();
      return;
    }
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onBlur() {
    keys.clear();
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  function slopeOk(fromX, fromZ, toX, toZ) {
    const dx = toX - fromX;
    const dz = toZ - fromZ;
    const step = Math.sqrt(dx * dx + dz * dz);
    if (step < 1e-4) return true;
    const rise = sampleHeight(toX, toZ) - sampleHeight(fromX, fromZ);
    return rise <= MAX_SLOPE * step;
  }

  function enter() {
    if (driving) return false;
    driving = true;
    speed = 0;
    steer = 0;
    keys.clear();
    astronaut.visible = false;
    cameraController.setTarget(group);
    cameraController.setRoverMode(true);
    if (onDriveChange) onDriveChange(true);
    return true;
  }

  function exit() {
    if (!driving) return false;
    driving = false;
    speed = 0;
    steer = 0;
    keys.clear();
    const sideX = Math.cos(heading);
    const sideZ = -Math.sin(heading);
    const ax = group.position.x + sideX * 2.4;
    const az = group.position.z + sideZ * 2.4;
    astronaut.position.set(ax, sampleHeight(ax, az), az);
    astronaut.visible = true;
    cameraController.setTarget(astronaut);
    cameraController.setRoverMode(false);
    cameraController.snapToTarget();
    if (onDriveChange) onDriveChange(false);
    return true;
  }

  const rover = {
    group,
    spawn: { ...SPAWN, heading: SPAWN_HEADING },
    maxSpeed: MAX_SPEED,
    reverseMax: REVERSE_MAX,
    get driving() { return driving; },
    get speed() { return speed; },
    get heading() { return heading; },
    get steer() { return steer; },
    get keysDown() { return Array.from(keys); },
    get stormF() { return stormF; },
    setStorm(f) { stormF = f; },
    consumeImpact() { const v = impact; impact = 0; return v; },
    get position() { return group.position; },
    set onDriveChange(fn) { onDriveChange = fn; },
    enter,
    exit,

    setPose(x, z, h) {
      heading = h;
      speed = 0;
      steer = 0;
      group.position.set(x, sampleHeight(x, z), z);
      group.rotation.set(0, heading, 0);
    },

    update(dt) {
      dishPivot.rotation.y += dt * 0.8;

      if (!driving) return 0;

      const throttle = keys.has('KeyW') || keys.has('ArrowUp');
      const reverse = keys.has('KeyS') || keys.has('ArrowDown');
      const steerLeft = keys.has('KeyA') || keys.has('ArrowLeft');
      const steerRight = keys.has('KeyD') || keys.has('ArrowRight');
      const brake = keys.has('Space');

      if (throttle) {
        speed += ACCEL * dt * (speed < 0 ? 2.0 : 1.0);
        if (speed > MAX_SPEED * stormF) speed = MAX_SPEED * stormF;
      } else if (reverse) {
        if (speed > 0.5) speed -= BRAKE_DECEL * dt;
        else {
          speed -= ACCEL * 0.7 * dt;
          if (speed < -REVERSE_MAX) speed = -REVERSE_MAX;
        }
      }
      if (brake) {
        if (speed > 0) speed = Math.max(0, speed - BRAKE_DECEL * dt);
        else if (speed < 0) speed = Math.min(0, speed + BRAKE_DECEL * dt);
      }
      if (!throttle && !reverse && !brake) {
        if (speed > 0) speed = Math.max(0, speed - COAST_DECEL * dt);
        else if (speed < 0) speed = Math.min(0, speed + COAST_DECEL * dt);
      }
      if (Math.abs(speed) < 0.02 && !throttle && !reverse) speed = 0;

      const steerTarget = steerLeft ? STEER_MAX : steerRight ? -STEER_MAX : 0;
      const steerStep = STEER_RATE * dt;
      if (steer < steerTarget) steer = Math.min(steerTarget, steer + steerStep);
      else if (steer > steerTarget) steer = Math.max(steerTarget, steer - steerStep);
      for (let i = 0; i < steerGroups.length; i++) steerGroups[i].rotation.y = steer;

      if (Math.abs(speed) > 0.05 && Math.abs(steer) > 0.001) {
        let turnRate = (speed / WHEELBASE) * Math.tan(steer);
        turnRate = Math.max(-MAX_TURN_RATE, Math.min(MAX_TURN_RATE, turnRate));
        heading += turnRate * dt;
      }

      const oldX = group.position.x;
      const oldZ = group.position.z;
      const step = speed * dt;
      let nx = oldX + Math.sin(heading) * step;
      let nz = oldZ + Math.cos(heading) * step;

      if (!slopeOk(oldX, oldZ, nx, nz)) {
        nx = oldX;
        nz = oldZ;
        speed = 0;
      } else if (typeof resolveCircle === 'function') {
        const solved = resolveCircle(nx, nz, ROVER_RADIUS);
        if (Math.abs(solved.x - nx) > 0.01 || Math.abs(solved.z - nz) > 0.01) {
          if (Math.abs(speed) > 4) impact = Math.max(impact, Math.abs(speed));
          nx = solved.x;
          nz = solved.z;
          speed = 0;
        } else {
          nx = solved.x;
          nz = solved.z;
        }
      }
      nx = Math.max(-WORLD_BOUND, Math.min(WORLD_BOUND, nx));
      nz = Math.max(-WORLD_BOUND, Math.min(WORLD_BOUND, nz));

      const moved = Math.hypot(nx - oldX, nz - oldZ);
      const realSpeed = dt > 0 ? moved / dt : 0;
      if (moved < 1e-5) speed = 0;

      group.position.set(nx, sampleHeight(nx, nz), nz);
      group.rotation.y = heading;

      const fwdX = Math.sin(heading);
      const fwdZ = Math.cos(heading);
      const sideX = Math.cos(heading);
      const sideZ = -Math.sin(heading);
      const hF = sampleHeight(nx + fwdX * 1.6, nz + fwdZ * 1.6);
      const hB = sampleHeight(nx - fwdX * 1.6, nz - fwdZ * 1.6);
      const hR = sampleHeight(nx + sideX * 1.4, nz + sideZ * 1.4);
      const hL = sampleHeight(nx - sideX * 1.4, nz - sideZ * 1.4);
      const pitch = Math.max(-0.12, Math.min(0.12, Math.atan2(hB - hF, 3.2)));
      const roll = Math.max(-0.12, Math.min(0.12, Math.atan2(hL - hR, 2.8)));
      group.rotation.x = pitch;
      group.rotation.z = roll;

      const spin = (dt > 0 ? moved / dt : 0) * dt / WHEEL_R * Math.sign(speed || 1);
      for (let i = 0; i < wheels.length; i++) wheels[i].rotation.x += spin;

      return realSpeed * Math.sign(speed || 1);
    },

    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };

  return rover;
}
