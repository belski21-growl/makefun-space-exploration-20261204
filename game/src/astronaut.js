// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';
import { C } from './palette.js';

const DIM = {
  hipHeight: 0.94,
  thigh: 0.44,
  shin: 0.40,
  bootH: 0.12,
  torsoH: 0.52,
  shoulderY: 1.42,
  shoulderX: 0.315,
  headY: 1.65,
  headR: 0.205,
};

const STRIDE = 1.5;

function makeMats() {
  return {
    shell: new THREE.MeshStandardMaterial({ color: 0xf1f4f8, roughness: 0.62, metalness: 0.04 }),
    shellWarm: new THREE.MeshStandardMaterial({ color: 0xdbe1e8, roughness: 0.7, metalness: 0.03 }),
    joint: new THREE.MeshStandardMaterial({ color: C.hudBorder, roughness: 0.48, metalness: 0.35 }),
    dark: new THREE.MeshStandardMaterial({ color: C.hudPanel, roughness: 0.5, metalness: 0.28 }),
    visor: new THREE.MeshStandardMaterial({
      color: C.hudDeepSpace,
      roughness: 0.25,
      metalness: 0.5,
      emissive: new THREE.Color(C.missionCyan),
      emissiveIntensity: 0.42,
    }),
    accent: new THREE.MeshStandardMaterial({ color: C.amber, roughness: 0.55, metalness: 0.1 }),
    lamp: new THREE.MeshStandardMaterial({
      color: C.missionCyan,
      emissive: new THREE.Color(C.missionCyan),
      emissiveIntensity: 1.6,
      roughness: 0.3,
    }),
  };
}

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function segment(len, radius, mat) {
  const g = new THREE.Group();
  const geo = new THREE.CapsuleGeometry(radius, Math.max(0.02, len - radius * 2), 4, 10);
  const m = new THREE.Mesh(geo, mat);
  m.position.y = -len / 2;
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return g;
}

export function createAstronaut() {
  const mats = makeMats();
  const root = new THREE.Group();
  root.name = 'astronaut';

  const rig = new THREE.Group();
  root.add(rig);

  const hips = new THREE.Group();
  hips.position.y = DIM.hipHeight;
  rig.add(hips);

  hips.add(mesh(new THREE.CapsuleGeometry(0.20, 0.12, 4, 12), mats.shellWarm, 0, 0.02, 0));
  const belt = mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.07, 14), mats.joint, 0, 0.09, 0);
  hips.add(belt);
  hips.add(mesh(new THREE.BoxGeometry(0.11, 0.07, 0.03), mats.accent, 0, 0.09, 0.205));

  const torso = new THREE.Group();
  hips.add(torso);

  const chest = mesh(new THREE.CapsuleGeometry(0.235, DIM.torsoH - 0.3, 6, 14), mats.shell, 0, 0.30, 0);
  chest.scale.set(1.06, 1.0, 0.82);
  torso.add(chest);

  const plate = mesh(new THREE.BoxGeometry(0.26, 0.20, 0.04), mats.shellWarm, 0, 0.34, 0.185);
  plate.rotation.x = -0.06;
  torso.add(plate);
  torso.add(mesh(new THREE.BoxGeometry(0.13, 0.09, 0.03), mats.dark, 0, 0.36, 0.212));
  torso.add(mesh(new THREE.BoxGeometry(0.05, 0.03, 0.015), mats.lamp, -0.028, 0.37, 0.232));
  torso.add(mesh(new THREE.BoxGeometry(0.03, 0.015, 0.012), mats.accent, 0.03, 0.345, 0.232));
  torso.add(mesh(new THREE.BoxGeometry(0.40, 0.035, 0.02), mats.accent, 0, 0.52, 0.16));

  const pack = mesh(new THREE.BoxGeometry(0.36, 0.44, 0.20), mats.dark, 0, 0.33, -0.235);
  pack.rotation.x = 0.03;
  torso.add(pack);
  const tankGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.34, 10);
  torso.add(mesh(tankGeo, mats.shellWarm, -0.09, 0.33, -0.35));
  torso.add(mesh(tankGeo, mats.shellWarm, 0.09, 0.33, -0.35));
  torso.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 6), mats.joint, 0.14, 0.62, -0.30));
  torso.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), mats.lamp, 0.14, 0.75, -0.30));
  torso.add(mesh(new THREE.CapsuleGeometry(0.085, 0.14, 3, 10), mats.shellWarm, 0, 0.55, -0.02));

  const head = new THREE.Group();
  head.position.y = 0.60;
  torso.add(head);
  head.add(mesh(new THREE.CylinderGeometry(0.135, 0.155, 0.09, 14), mats.joint, 0, 0.02, 0));
  const dome = mesh(new THREE.SphereGeometry(DIM.headR, 20, 16), mats.shell, 0, 0.20, 0);
  dome.scale.set(1.0, 1.04, 0.98);
  head.add(dome);

  const visor = mesh(new THREE.SphereGeometry(0.185, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), mats.visor, 0, 0.21, 0.055);
  visor.scale.set(1.0, 0.86, 0.92);
  visor.rotation.x = Math.PI * 0.52;
  head.add(visor);

  head.add(mesh(new THREE.BoxGeometry(0.10, 0.05, 0.05), mats.dark, 0, 0.34, 0.14));
  head.add(mesh(new THREE.BoxGeometry(0.045, 0.02, 0.02), mats.lamp, 0, 0.335, 0.172));
  head.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 5), mats.joint, 0.16, 0.30, -0.02));

  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * DIM.shoulderX, 0.52, 0);
    torso.add(shoulder);
    shoulder.add(mesh(new THREE.SphereGeometry(0.095, 12, 10), mats.joint, 0, 0, 0));

    const upper = segment(0.30, 0.075, mats.shell);
    shoulder.add(upper);
    upper.add(mesh(new THREE.CapsuleGeometry(0.082, 0.10, 3, 10), mats.shellWarm, 0, -0.05, 0));
    upper.add(mesh(new THREE.TorusGeometry(0.076, 0.014, 6, 12), mats.accent, 0, -0.16, 0));

    const elbow = new THREE.Group();
    elbow.position.y = -0.30;
    upper.add(elbow);
    elbow.add(mesh(new THREE.SphereGeometry(0.072, 10, 8), mats.joint, 0, 0, 0));

    const fore = segment(0.27, 0.066, mats.shellWarm);
    elbow.add(fore);
    const glove = mesh(new THREE.CapsuleGeometry(0.068, 0.06, 4, 10), mats.dark, 0, -0.27, 0.005);
    glove.scale.set(1.0, 1.0, 1.25);
    elbow.add(glove);
    return { shoulder, upper, elbow };
  }

  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.135, -0.02, 0);
    hips.add(hip);

    const thigh = segment(DIM.thigh, 0.098, mats.shell);
    hip.add(thigh);
    thigh.add(mesh(new THREE.CapsuleGeometry(0.104, 0.10, 3, 10), mats.shellWarm, 0, -0.03, 0));

    const knee = new THREE.Group();
    knee.position.y = -DIM.thigh;
    thigh.add(knee);
    knee.add(mesh(new THREE.SphereGeometry(0.088, 10, 8), mats.joint, 0, 0, 0));
    knee.add(mesh(new THREE.BoxGeometry(0.13, 0.07, 0.03), mats.accent, 0, 0.01, 0.085));

    const shin = segment(DIM.shin, 0.082, mats.shellWarm);
    knee.add(shin);
    shin.add(mesh(new THREE.CylinderGeometry(0.088, 0.078, 0.10, 10), mats.joint, 0, -0.30, 0));

    const boot = mesh(new THREE.BoxGeometry(0.155, DIM.bootH, 0.27), mats.dark, 0, -0.42, 0.045);
    knee.add(boot);
    knee.add(mesh(new THREE.BoxGeometry(0.145, 0.035, 0.075), mats.joint, 0, -0.462, 0.155));
    return { hip, thigh, knee };
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  const state = {
    phase: 0,
    gait: 0,
    lean: 0,
    lift: 0,
    liftTimer: 0,
    idleT: 0,
  };

  const api = {
    update(dt, speed = 0, grounded = true) {
      const s = Math.max(0, speed);
      state.idleT += dt;

      const targetGait = s < 0.15 ? 0 : s < 5.6 ? 1 : 2;
      state.gait += (targetGait - state.gait) * Math.min(1, dt * 7);
      const g = state.gait;

      if (s > 0.05 && grounded) {
        state.phase += (s * dt * Math.PI * 2) / (STRIDE * (1 + 0.22 * (g - 1)));
      }
      if (state.phase > Math.PI * 2) state.phase -= Math.PI * 2;

      const walking = Math.min(1, Math.max(0, g));
      const running = Math.max(0, g - 1);
      const swing = 0.52 * walking + 0.24 * running;
      const kneeBend = 0.95 * walking + 0.55 * running;
      const armSwing = 0.42 * walking + 0.30 * running;

      const p = state.phase;
      const sinP = Math.sin(p);
      const cosP = Math.cos(p);

      legL.thigh.rotation.x = sinP * swing;
      legR.thigh.rotation.x = -sinP * swing;
      legL.knee.rotation.x = 0.06 + Math.max(0, -sinP) * kneeBend;
      legR.knee.rotation.x = 0.06 + Math.max(0, sinP) * kneeBend;
      legL.hip.rotation.z = 0.02;
      legR.hip.rotation.z = -0.02;

      armL.shoulder.rotation.x = -sinP * armSwing;
      armR.shoulder.rotation.x = sinP * armSwing;
      armL.shoulder.rotation.z = -0.10 - 0.03 * g;
      armR.shoulder.rotation.z = 0.10 + 0.03 * g;
      armL.elbow.rotation.x = -0.28 - 0.22 * walking - 0.30 * running;
      armR.elbow.rotation.x = -0.28 - 0.22 * walking - 0.30 * running;

      state.liftTimer = Math.max(0, state.liftTimer - dt);
      const targetLift = state.liftTimer > 0 ? 1 : 0;
      state.lift += (targetLift - state.lift) * Math.min(1, dt * 7);
      const lift = state.lift;
      armR.shoulder.rotation.x -= lift * 1.15;
      armR.elbow.rotation.x -= lift * 0.95;
      armL.shoulder.rotation.x += lift * 0.15;
      torso.rotation.x = -lift * 0.07;

      const bob = -(0.034 * walking + 0.022 * running) * Math.abs(sinP);
      const breathe = Math.sin(state.idleT * 1.6) * 0.008 * (1 - walking);
      rig.position.y = bob + breathe;

      const targetLean = 0.10 * walking + 0.10 * running;
      state.lean += (targetLean - state.lean) * Math.min(1, dt * 5);
      rig.rotation.x = state.lean;
      rig.rotation.z = cosP * 0.02 * walking;

      if (walking < 0.2 && lift < 0.2) {
        head.rotation.y = Math.sin(state.idleT * 0.35) * 0.22;
        head.rotation.x = Math.sin(state.idleT * 0.52) * 0.05;
        armL.shoulder.rotation.x += Math.sin(state.idleT * 1.6) * 0.02;
        armR.shoulder.rotation.x -= Math.sin(state.idleT * 1.6) * 0.02;
        torso.rotation.y = Math.sin(state.idleT * 0.22) * 0.05;
      } else {
        head.rotation.y *= 1 - Math.min(1, dt * 4);
        head.rotation.x *= 1 - Math.min(1, dt * 4);
        torso.rotation.y *= 1 - Math.min(1, dt * 4);
      }
    },

    raiseArm(hold = 0.9) {
      state.liftTimer = Math.max(state.liftTimer, hold);
    },

    get lift() { return state.lift; },

    get phase() { return state.phase; },

    get gait() { return state.gait; },
  };

  root.userData.api = api;
  root.userData.isAstronaut = true;
  root.userData.height = 1.86;
  root.userData.radius = 0.38;

  api.update(0, 0, true);

  return root;
}
