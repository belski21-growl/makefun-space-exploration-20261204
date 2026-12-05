// Systems 9-11: scanner (F), resources, HUD, Discovery Log (L), missions.
import * as THREE from '../vendor/three.module.min.js';
import { C, REGIONS } from './palette.js';
import { compass } from './robot.js';

const TYPES = {
  iron: ['Iron Ore', 'Minerals', 'Ore for equipment repairs.', C.marsRust],
  titanium: ['Titanium', 'Minerals', 'Alloy for structural upgrades.', C.warmDust],
  rare: ['Rare Minerals', 'Rare materials', 'Exotic minerals for advanced gear.', C.amber],
  ice: ['Ice', 'Underground ice', 'Frozen water for oxygen.', C.frozenCyan],
  energy: ['Energy Cells', 'Energy cells', 'Charged cells for suit and gear.', C.missionCyan],
  research: ['Research Samples', 'Research samples', 'Samples for progression.', C.softGreen],
};
const KEY_TYPE = { c0: 'iron', c1: 'titanium', c2: 'rare', c3: 'ice', c4: 'energy', c5: 'research', c6: 'iron', c7: 'titanium', b0: 'rare', b1: 'ice', b2: 'research' };
const ORDER = ['iron', 'titanium', 'rare', 'ice', 'energy', 'research'];
const SCAN_R = 25, SCAN_CD = 3, MARK_T = 6, CHARGES = 3;
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

export function createSystems({ scene, sampleHeight, regionAt, interaction, getPlayerPos, isDriving, deposits, log, scanGate, scanR, sfx }) {
  const ui = document.getElementById('ui');
  const say = typeof log === 'function' ? log : () => {};
  const inv = { iron: 0, titanium: 0, rare: 0, ice: 0, energy: 0, research: 0 };
  const types = new Set();
  const byKey = {};
  let mission = 'M01', m01done = false, m02done = false;
  let now = 0, lastScan = -99, pulseT = -1, markLeft = 0, cdShown = '', logEmpty = true;

  const resPanel = el('div', 'sys-panel sys-res', ui);
  el('div', 'sys-title', resPanel, 'RESOURCES');
  const valEls = {};
  for (const t of ORDER) {
    const row = el('div', 'sys-row', resPanel);
    const dot = el('span', 'sys-dot', row);
    dot.style.background = hex(TYPES[t][3]);
    el('span', 'sys-name', row, TYPES[t][0]);
    valEls[t] = el('span', 'sys-val', row, '0');
  }

  const scanPanel = el('div', 'sys-panel sys-scan', ui);
  el('div', 'sys-title', scanPanel, 'SCANNER [F]');
  const scanState = el('div', 'sys-line dim', scanPanel, 'READY');
  const sigName = el('div', 'sys-line', scanPanel, 'No scan yet.');
  const sigDist = el('div', 'sys-line dim', scanPanel, 'Press F to sweep 25 m.');
  const sigStr = el('div', 'sys-line', scanPanel, '');

  const misPanel = el('div', 'sys-panel sys-mission', ui);
  const misTitle = el('div', 'sys-title', misPanel, 'M01 FIRST FOOTPRINT');
  const misObj = el('div', 'sys-obj', misPanel, 'Collect 3 samples from nearby deposits.');
  const misProg = el('div', 'sys-prog', misPanel, '0/3 SAMPLES');

  const logPanel = el('div', 'sys-panel sys-log', ui);
  logPanel.hidden = true;
  el('div', 'sys-title', logPanel, 'DISCOVERY LOG [L]');
  const logBody = el('div', '', logPanel, 'Nothing discovered yet. Scan and collect to fill this log.');
  const entries = {};

  const pulseMat = new THREE.MeshBasicMaterial({ color: C.missionCyan, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40), pulseMat);
  pulse.rotation.x = -Math.PI / 2;
  pulse.visible = false;
  scene.add(pulse);
  const beamGeo = new THREE.CylinderGeometry(0.12, 0.12, 6, 8, 1, true);
  const beamOn = new THREE.MeshBasicMaterial({ color: C.missionCyan, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const beamOff = new THREE.MeshBasicMaterial({ color: C.textMuted, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });

  for (const d of deposits) {
    const type = KEY_TYPE[d.key] || 'iron';
    const st = { key: d.key, x: d.x, z: d.z, type, charges: CHARGES };
    byKey[d.key] = st;
    const beam = new THREE.Mesh(beamGeo, beamOn);
    beam.position.set(d.x, sampleHeight(d.x, d.z) + 3, d.z);
    beam.visible = false;
    scene.add(beam);
    st.beam = beam;
    interaction.register({
      id: 'dep-' + d.key, x: d.x, z: d.z, range: 3.5, key: 'KeyE', keyLabel: 'E',
      label: 'Collect ' + TYPES[type][0],
      markerY: sampleHeight(d.x, d.z) + 2.6,
      available: () => st.charges > 0,
      onActivate: () => collect(d.key, 'player'),
    });
  }

  function totalSamples() { let n = 0; for (const t of ORDER) n += inv[t]; return n; }
  function renderRes() { for (const t of ORDER) valEls[t].textContent = String(inv[t]); }
  function renderMission() {
    if (mission === 'M01') {
      misTitle.textContent = 'M01 FIRST FOOTPRINT';
      misObj.textContent = 'Collect 3 samples from nearby deposits.';
      misProg.textContent = totalSamples() + '/3 SAMPLES';
    } else if (!m02done) {
      misTitle.textContent = 'M02 RESOURCE SURVEY';
      misObj.textContent = 'Collect 3 different resource types.';
      misProg.textContent = types.size + '/3 TYPES';
    } else {
      misTitle.textContent = 'M02 RESOURCE SURVEY';
      misObj.textContent = 'Survey complete. Await further orders.';
      misProg.textContent = 'COMPLETE';
    }
  }

  function logEntry(st) {
    const region = REGIONS[regionAt(st.x, st.z)] || REGIONS.ares;
    const status = st.charges <= 0 ? 'DEPLETED' : 'COLLECTED (' + st.charges + ' LEFT)';
    const e = entries[st.key];
    if (!e) {
      if (logEmpty) { logBody.textContent = ''; logEmpty = false; }
      const row = el('div', 'sys-entry', logBody);
      el('div', 'sys-entry-name', row, TYPES[st.type][0] + ' deposit');
      el('div', 'sys-entry-meta', row, TYPES[st.type][1].toUpperCase() + ' - ' + region.name);
      el('div', 'sys-entry-desc', row, TYPES[st.type][2]);
      entries[st.key] = { statusEl: el('div', 'sys-entry-meta', row, status) };
    } else e.statusEl.textContent = status;
  }

  function collect(key, source) {
    const st = byKey[key];
    if (!st || st.charges <= 0) return false;
    st.charges -= 1;
    inv[st.type] += 1;
    types.add(st.type);
    renderRes();
    logEntry(st);
    say((source === 'robot' ? 'Robot collected 1 ' : 'Collected 1 ') + TYPES[st.type][0]
      + ' (' + inv[st.type] + ' total)' + (st.charges === 0 ? '. Deposit depleted.' : ''));
    if (sfx) sfx('collect');
    if (!m01done && totalSamples() >= 3) {
      m01done = true;
      mission = 'M02';
      say('M01 step complete.');
      if (sfx) sfx('discovery');
      say('M02 RESOURCE SURVEY active: collect 3 different resource types.');
    }
    if (m01done && !m02done && types.size >= 3) {
      m02done = true;
      say('M02 step complete.');
      if (sfx) sfx('discovery');
    }
    renderMission();
    return true;
  }

  function strength(d) {
    return d < 10 ? ['STRONG', C.softGreen] : d < 18 ? ['MEDIUM', C.amber] : ['WEAK', C.textMuted];
  }

  function scan() {
    if (window.NYX && window.NYX.paused) return;
    if (isDriving && isDriving()) return;
    if (now - lastScan < SCAN_CD) { say('Scanner recharging.'); return; }
    if (scanGate && !scanGate()) return;
    lastScan = now;
    const R = scanR ? scanR() : SCAN_R;
    const p = getPlayerPos();
    pulse.position.set(p.x, sampleHeight(p.x, p.z) + 0.06, p.z);
    pulse.visible = true;
    pulseT = 0;
    let best = null, bestD = Infinity;
    for (const k in byKey) {
      const st = byKey[k];
      st.beam.visible = false;
      const d = Math.hypot(st.x - p.x, st.z - p.z);
      if (d <= R) {
        st.beam.material = st.charges > 0 ? beamOn : beamOff;
        st.beam.visible = true;
        if (st.charges > 0 && d < bestD) { best = st; bestD = d; }
      }
    }
    markLeft = MARK_T;
    if (best) {
      const s = strength(bestD);
      const dir = compass(best.x - p.x, best.z - p.z);
      sigName.textContent = TYPES[best.type][0] + ' deposit';
      sigDist.textContent = bestD.toFixed(0) + ' m ' + dir;
      sigStr.textContent = 'SIGNAL ' + s[0];
      sigStr.style.color = hex(s[1]);
      say('SCAN: ' + TYPES[best.type][0] + ' ' + bestD.toFixed(1) + ' m ' + dir + ' - ' + s[0]);
      if (sfx) sfx('scan', s[0]);
    } else {
      sigName.textContent = 'No signal in range.';
      sigDist.textContent = 'Nearest deposit is beyond ' + R + ' m.';
      sigStr.textContent = '';
      say('SCAN: no signal in range');
      if (sfx) sfx('scan', '');
    }
  }

  function update(dt, time) {
    now = time;
    if (pulseT >= 0) {
      pulseT += dt / 1.2;
      if (pulseT >= 1) { pulseMat.opacity = 0; pulse.visible = false; pulseT = -1; }
      else {
        const s = 1 + pulseT * 49;
        pulse.scale.set(s, s, 1);
        pulseMat.opacity = 0.75 * (1 - pulseT);
      }
    }
    if (markLeft > 0) {
      markLeft -= dt;
      if (markLeft <= 0) for (const k in byKey) byKey[k].beam.visible = false;
    }
    const cd = Math.max(0, SCAN_CD - (now - lastScan));
    const txt = cd > 0 ? 'COOLDOWN ' + cd.toFixed(0) + 's' : 'READY';
    if (txt !== cdShown) { cdShown = txt; scanState.textContent = txt; }
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'KeyF') scan();
    else if (e.code === 'KeyL') { logPanel.hidden = !logPanel.hidden; if (sfx) sfx('ui'); }
  });

  renderRes();
  renderMission();
  return {
    inventory: inv, collect, scan, update, refresh: renderRes,
    isDepleted: (key) => { const st = byKey[key]; return !st || st.charges <= 0; },
    get mission() { return mission; },
    get logVisible() { return !logPanel.hidden; },
  };
}
