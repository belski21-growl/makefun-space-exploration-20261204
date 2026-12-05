// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';

const WALK_SPEED = 3.2;
const SPRINT_SPEED = 6.4;
const ACCEL_RATE = 9.0;
const DECEL_RATE = 11.0;
const MAX_SLOPE = 0.7;
const PLAYER_RADIUS = 0.38;
const WORLD_BOUND = 272;

export function createMovementController({ astronaut, sampleHeight, cameraController }) {
  const pos = astronaut.position;
  const colliders = [];
  const keys = new Set();
  const vel = new THREE.Vector3();
  const targetVel = new THREE.Vector3();
  const moveDir = new THREE.Vector3();
  let speed = 0;
  let facing = 0;

  function onKeyDown(e) {
    if (e.repeat) return;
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

  function resolveCollisions(x, z) {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        const dx = x - c.x;
        const dz = z - c.z;
        const minD = c.r + PLAYER_RADIUS;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD && d2 > 1e-8) {
          const d = Math.sqrt(d2);
          const push = minD - d;
          x += (dx / d) * push;
          z += (dz / d) * push;
        } else if (d2 <= 1e-8) {
          x = c.x + minD;
        }
      }
    }
    return { x, z };
  }

  function slopeOk(fromX, fromZ, toX, toZ) {
    const dx = toX - fromX;
    const dz = toZ - fromZ;
    const step = Math.sqrt(dx * dx + dz * dz);
    if (step < 1e-4) return true;
    const rise = sampleHeight(toX, toZ) - sampleHeight(fromX, fromZ);
    return rise <= MAX_SLOPE * step;
  }

  const controller = {
    addCollider(x, z, r) {
      colliders.push({ x, z, r });
      return colliders[colliders.length - 1];
    },
    removeCollider(c) {
      const i = colliders.indexOf(c);
      if (i >= 0) colliders.splice(i, 1);
    },
    resolveCircle(x, z, r) {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          const dx = x - c.x;
          const dz = z - c.z;
          const minD = c.r + r;
          const d2 = dx * dx + dz * dz;
          if (d2 < minD * minD && d2 > 1e-8) {
            const d = Math.sqrt(d2);
            const push = minD - d;
            x += (dx / d) * push;
            z += (dz / d) * push;
          } else if (d2 <= 1e-8) {
            x = c.x + minD;
          }
        }
      }
      return { x, z };
    },
    get colliderCount() { return colliders.length; },
    get speed() { return speed; },
    get sprinting() { return (keys.has('ShiftLeft') || keys.has('ShiftRight')) && speed > 0.15; },
    get moving() { return speed > 0.15; },

    update(dt) {
      const fwdIn = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0)
        - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const rightIn = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)
        - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');

      const yaw = cameraController.yaw;
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      const fwdX = -sinY;
      const fwdZ = -cosY;
      const rightX = cosY;
      const rightZ = -sinY;

      moveDir.set(
        fwdX * fwdIn + rightX * rightIn,
        0,
        fwdZ * fwdIn + rightZ * rightIn
      );
      if (moveDir.lengthSq() > 0) moveDir.normalize();

      const targetSpeed = moveDir.lengthSq() > 0
        ? (sprint ? SPRINT_SPEED : WALK_SPEED)
        : 0;
      targetVel.copy(moveDir).multiplyScalar(targetSpeed);

      const rate = targetSpeed > 0 ? ACCEL_RATE : DECEL_RATE;
      const t = 1 - Math.exp(-rate * dt);
      vel.lerp(targetVel, t);

      const oldX = pos.x;
      const oldZ = pos.z;
      let nx = oldX + vel.x * dt;
      let nz = oldZ + vel.z * dt;

      if (!slopeOk(oldX, oldZ, nx, nz)) {
        const xOk = slopeOk(oldX, oldZ, nx, oldZ);
        const zOk = slopeOk(oldX, oldZ, oldX, nz);
        if (xOk && !zOk) nz = oldZ;
        else if (zOk && !xOk) nx = oldX;
        else if (xOk && zOk) {
          if (Math.abs(nx - oldX) >= Math.abs(nz - oldZ)) nz = oldZ;
          else nx = oldX;
        } else {
          nx = oldX;
          nz = oldZ;
        }
      }

      const solved = resolveCollisions(nx, nz);
      nx = solved.x;
      nz = solved.z;

      nx = Math.max(-WORLD_BOUND, Math.min(WORLD_BOUND, nx));
      nz = Math.max(-WORLD_BOUND, Math.min(WORLD_BOUND, nz));

      pos.set(nx, sampleHeight(nx, nz), nz);

      const dx = nx - oldX;
      const dz = nz - oldZ;
      const travelled = Math.sqrt(dx * dx + dz * dz);
      speed = dt > 0 ? travelled / dt : 0;
      if (travelled > 1e-5) {
        vel.set(dx / dt, 0, dz / dt);
      } else {
        vel.set(0, 0, 0);
      }

      if (speed > 0.2) {
        const targetFacing = Math.atan2(vel.x, vel.z);
        let diff = targetFacing - facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        facing += diff * Math.min(1, dt * 12);
        astronaut.rotation.y = facing;
      }
      return speed;
    },

    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };

  return controller;
}
