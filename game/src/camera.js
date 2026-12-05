// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';

export function createCameraController(camera, domElement, sampleHeight) {
  const PITCH_MIN = 15 * (Math.PI / 180);
  const PITCH_MAX = 55 * (Math.PI / 180);
  const DEFAULT_PITCH = 18 * (Math.PI / 180);

  const DIST_MIN = 9;
  const DIST_MAX = 32;
  const DEFAULT_DIST = 12;

  const FOLLOW_RATE = 7.5;
  const ROTATE_RATE = 10.0;
  const ZOOM_RATE = 9.0;

  let followTarget = null;

  const state = {
    focus: new THREE.Vector3(0, 1.2, 0),
    targetFocus: new THREE.Vector3(0, 1.2, 0),

    yaw: Math.PI * 0.25,
    targetYaw: Math.PI * 0.25,
    pitch: DEFAULT_PITCH,
    targetPitch: DEFAULT_PITCH,
    dist: DEFAULT_DIST,
    targetDist: DEFAULT_DIST,

    distMultiplier: 1.0,
    targetDistMultiplier: 1.0,

    isDragging: false,
    prevMouseX: 0,
    prevMouseY: 0,
  };

  const vOffset = new THREE.Vector3();
  const vDesired = new THREE.Vector3();

  function onMouseDown(e) {
    if (e.button === 0 || e.button === 2) {
      state.isDragging = true;
      state.prevMouseX = e.clientX;
      state.prevMouseY = e.clientY;
    }
  }

  function onMouseMove(e) {
    if (!state.isDragging) return;
    const dx = e.clientX - state.prevMouseX;
    const dy = e.clientY - state.prevMouseY;
    state.prevMouseX = e.clientX;
    state.prevMouseY = e.clientY;

    const SENSITIVITY_X = 0.0055;
    state.targetYaw -= dx * SENSITIVITY_X;

    const SENSITIVITY_Y = 0.0035;
    state.targetPitch = Math.max(
      PITCH_MIN,
      Math.min(PITCH_MAX, state.targetPitch + dy * SENSITIVITY_Y)
    );
  }

  function onMouseUp(e) {
    if (e.button === 0 || e.button === 2) {
      state.isDragging = false;
    }
  }

  function onWheel(e) {
    const step = Math.sign(e.deltaY) * 2.2;
    state.targetDist = Math.max(
      DIST_MIN,
      Math.min(DIST_MAX, state.targetDist + step)
    );
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  const targetEl = domElement || window;
  targetEl.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  targetEl.addEventListener('wheel', onWheel, { passive: true });
  targetEl.addEventListener('contextmenu', onContextMenu);

  const controller = {
    setTarget(target) {
      followTarget = target;
      if (target) {
        state.targetFocus.copy(target.position);
        state.targetFocus.y += 1.2;
        state.focus.copy(state.targetFocus);
      }
    },

    setRoverMode(active) {
      state.targetDistMultiplier = active ? 1.45 : 1.0;
    },

    setPose(pitchDeg, dist, yawDeg) {
      if (typeof pitchDeg === 'number') {
        state.targetPitch = Math.max(
          PITCH_MIN,
          Math.min(PITCH_MAX, pitchDeg * (Math.PI / 180))
        );
      }
      if (typeof dist === 'number') {
        state.targetDist = Math.max(DIST_MIN, Math.min(DIST_MAX, dist));
      }
      if (typeof yawDeg === 'number') {
        state.targetYaw = yawDeg * (Math.PI / 180);
      }
      this.snapToTarget();
    },

    snapToTarget() {
      if (followTarget) {
        state.targetFocus.copy(followTarget.position);
        state.targetFocus.y += 1.2;
        state.focus.copy(state.targetFocus);
      }
      state.yaw = state.targetYaw;
      state.pitch = state.targetPitch;
      state.dist = state.targetDist;
      this.update(0);
    },

    update(dt) {
      if (followTarget) {
        state.targetFocus.copy(followTarget.position);
        state.targetFocus.y += 1.2;
      }

      if (dt > 0) {
        const tFollow = 1.0 - Math.exp(-FOLLOW_RATE * dt);
        state.focus.lerp(state.targetFocus, tFollow);

        const tRot = 1.0 - Math.exp(-ROTATE_RATE * dt);
        state.yaw += (state.targetYaw - state.yaw) * tRot;
        state.pitch += (state.targetPitch - state.pitch) * tRot;

        const tZoom = 1.0 - Math.exp(-ZOOM_RATE * dt);
        state.distMultiplier += (state.targetDistMultiplier - state.distMultiplier) * tZoom;
        state.dist += (state.targetDist - state.dist) * tZoom;
      } else {
        state.focus.copy(state.targetFocus);
        state.yaw = state.targetYaw;
        state.pitch = state.targetPitch;
        state.dist = state.targetDist;
        state.distMultiplier = state.targetDistMultiplier;
      }

      const effectiveDist = state.dist * state.distMultiplier;
      const groundDist = Math.cos(state.pitch) * effectiveDist;
      const offsetY = Math.sin(state.pitch) * effectiveDist;
      const offsetX = Math.sin(state.yaw) * groundDist;
      const offsetZ = Math.cos(state.yaw) * groundDist;

      vDesired.set(
        state.focus.x + offsetX,
        state.focus.y + offsetY,
        state.focus.z + offsetZ
      );

      if (typeof sampleHeight === 'function') {
        const terrainH = sampleHeight(vDesired.x, vDesired.z);
        const MIN_CLEARANCE = 2.4;
        if (vDesired.y < terrainH + MIN_CLEARANCE) {
          vDesired.y = terrainH + MIN_CLEARANCE;
        }
      }

      camera.position.copy(vDesired);
      camera.lookAt(state.focus);
    },

    dispose() {
      targetEl.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      targetEl.removeEventListener('wheel', onWheel);
      targetEl.removeEventListener('contextmenu', onContextMenu);
    },

    get focus() { return state.focus; },
    get yaw() { return state.yaw; },
    get pitch() { return state.pitch; },
    get dist() { return state.dist; },
  };

  return controller;
}
