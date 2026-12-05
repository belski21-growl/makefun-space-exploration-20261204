// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';
import { C } from './palette.js';

const HINTS_FOOT = 'WASD Move - E Interact - F Scanner - R Rover - Shift Sprint - L Log';
const HINTS_ROVER = 'W Accelerate - S Reverse - A/D Steer - Space Brake - R Exit Rover';
const LOG_MAX = 6;

export function createInteraction({ scene, getPlayerPos, isDriving }) {
  const ui = document.getElementById('ui');

  const promptEl = document.createElement('div');
  promptEl.className = 'ix-prompt';
  promptEl.hidden = true;
  ui.appendChild(promptEl);

  const hintsEl = document.createElement('div');
  hintsEl.className = 'ix-hints';
  hintsEl.textContent = HINTS_FOOT;
  ui.appendChild(hintsEl);

  const logEl = document.createElement('div');
  logEl.className = 'ix-log';
  const logTitle = document.createElement('div');
  logTitle.className = 'ix-log-title';
  logTitle.textContent = 'SYSTEM LOG';
  logEl.appendChild(logTitle);
  const logBody = document.createElement('div');
  logBody.className = 'ix-log-body';
  logEl.appendChild(logBody);
  ui.appendChild(logEl);

  const briefEl = document.createElement('div');
  briefEl.className = 'ix-brief';
  briefEl.hidden = true;
  ui.appendChild(briefEl);

  const items = [];
  const logLines = [];
  let active = null;
  let driving = false;

  function addMarker(def) {
    const mat = new THREE.MeshStandardMaterial({
      color: C.missionCyan, roughness: 0.3, metalness: 0.1,
      emissive: new THREE.Color(C.missionCyan), emissiveIntensity: 1.6,
    });
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mat);
    marker.position.set(def.x, def.markerY, def.z);
    marker.visible = false;
    marker.name = 'ix-marker-' + def.id;
    scene.add(marker);
    return marker;
  }

  function renderLog() {
    logBody.textContent = '';
    for (let i = 0; i < logLines.length; i++) {
      const line = document.createElement('div');
      line.className = logLines[i].startsWith('HIDDEN DISCOVERY') ? 'ix-log-line hid' : 'ix-log-line';
      line.textContent = logLines[i];
      logBody.appendChild(line);
    }
  }

  const api = {
    get activeId() { return active ? active.id : null; },
    get promptVisible() { return !promptEl.hidden; },
    get promptText() { return promptEl.textContent; },
    get hintsText() { return hintsEl.textContent; },
    get log() { return logLines.slice(); },
    get briefVisible() { return !briefEl.hidden; },
    get count() { return items.length; },

    register(def) {
      const item = {
        id: def.id,
        x: def.x,
        z: def.z,
        range: def.range || 3.5,
        key: def.key || 'KeyE',
        keyLabel: def.keyLabel || 'E',
        label: def.label || 'Interact',
        markerY: def.markerY || 2.4,
        getPos: def.getPos || null,
        onActivate: def.onActivate,
        available: def.available || null,
        marker: null,
      };
      item.marker = addMarker(item);
      items.push(item);
      return item;
    },

    setDriving(value) {
      driving = value;
      hintsEl.textContent = driving ? HINTS_ROVER : HINTS_FOOT;
      if (driving) {
        promptEl.hidden = true;
        active = null;
      }
    },

    log(text) {
      logLines.push(text);
      while (logLines.length > LOG_MAX) logLines.shift();
      renderLog();
    },

    showBrief(title, lines) {
      briefEl.textContent = '';
      const t = document.createElement('div');
      t.className = 'ix-brief-title';
      t.textContent = title;
      briefEl.appendChild(t);
      for (let i = 0; i < lines.length; i++) {
        const line = document.createElement('div');
        line.className = 'ix-brief-line';
        line.textContent = lines[i];
        briefEl.appendChild(line);
      }
      briefEl.hidden = false;
    },

    hideBrief() {
      briefEl.hidden = true;
    },

    update(dt, time) {
      if (driving) {
        if (active) active = null;
        promptEl.hidden = true;
        for (let i = 0; i < items.length; i++) items[i].marker.visible = false;
        return;
      }
      const p = getPlayerPos();
      let best = null;
      let bestD = Infinity;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const live = item.getPos ? item.getPos() : null;
        const ix = live ? live.x : item.x;
        const iz = live ? live.z : item.z;
        const iy = live && live.y !== undefined ? live.y : item.markerY;
        item.marker.position.x = ix;
        item.marker.position.z = iz;
        if (item.available && !item.available()) {
          item.marker.visible = false;
          continue;
        }
        const d = Math.hypot(p.x - ix, p.z - iz);
        const inRange = d <= item.range;
        item.marker.visible = inRange;
        if (inRange) {
          const pulse = 1 + Math.sin(time * 4) * 0.15;
          item.marker.scale.set(pulse, pulse, pulse);
          item.marker.rotation.y += dt * 1.5;
          item.marker.position.y = iy + Math.sin(time * 2) * 0.12;
          if (d < bestD) {
            best = item;
            bestD = d;
          }
        }
      }
      active = best;
      if (best) {
        promptEl.textContent = '[' + best.keyLabel + '] ' + best.label;
        promptEl.hidden = false;
      } else {
        promptEl.hidden = true;
      }
    },

    dispose() {
      window.removeEventListener('keydown', onKeyDown);
    },
  };

  function onKeyDown(e) {
    if (e.repeat) return;
    if (window.NYX && window.NYX.paused) return;
    if (driving) return;
    if (!active) return;
    if (e.code !== active.key) return;
    const item = active;
    if (typeof item.onActivate === 'function') item.onActivate(item);
  }
  window.addEventListener('keydown', onKeyDown);

  return api;
}
