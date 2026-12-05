// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';
import { C } from './palette.js';

const BASE = { x: 0, z: 16 }, BASE_R = 20;
const OXY_DRAIN = 100 / 600, NRG_SCAN = 10, NRG_CELL = 40;
const STORM_FIRST = 180, STORM_WARN = 15, STORM_LEN = 45, STORM_GAP = 240;
const REFILL = { x: 17, z: 14 }, WORKSHOP = { x: -14, z: 10 };

function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

export function createSurvival(o) {
  const say = o.log || (() => {});
  const sfx = typeof o.sfx === 'function' ? o.sfx : () => {};
  const inv = o.systems.inventory;
  let oxy = 100, nrg = 100, integ = 100, over = false, mode = 'menu';
  let nextStorm = STORM_FIRST, stormUntil = 0, warned = false, storm = false;
  let w30 = false, w15 = false, wDry = false, drainMul = 1, nowT = 0, upScan = 0, upSuit = 0;
  const ui = document.getElementById('ui');

  const vit = el('div', 'sys-panel sys-vital', ui);
  el('div', 'sys-title', vit, 'SUIT VITALS');
  const meters = {};
  for (const [k, label] of [['oxy', 'OXYGEN'], ['nrg', 'SUIT ENERGY'], ['integ', 'SUIT INTEGRITY']]) {
    const row = el('div', 'vit-row', vit);
    const head = el('div', 'vit-head', row);
    el('span', 'vit-label', head, label);
    const val = el('span', 'vit-val', head, '100%');
    const bar = el('div', 'vit-bar', row);
    meters[k] = { val, fill: el('div', 'vit-fill', bar), last: -1 };
  }
  const upg = el('div', 'sys-panel sys-upg', ui);
  upg.hidden = true;
  el('div', 'sys-title', upg, 'WORKSHOP UPGRADES [U]');
  const upgL1 = el('div', 'sys-line', upg, '');
  const upgL2 = el('div', 'sys-line', upg, '');
  el('div', 'sys-line dim', upg, 'Press 1 or 2 to buy. U to close.');
  function renderUpg() {
    upgL1.textContent = '1 Scanner Mk2 (3 Titanium): scan 25 m to 40 m. ' + (upScan ? 'OWNED' : 'NOT OWNED');
    upgL2.textContent = '2 Suit Mk2 (3 Iron): oxygen drains 30% slower. ' + (upSuit ? 'OWNED' : 'NOT OWNED');
  }
  function buyUpg(n) {
    if (n === 1 && !upScan && inv.titanium >= 3) { inv.titanium -= 3; upScan = 1; say('Scanner Mk2 installed. Scan range is now 40 m.'); }
    else if (n === 2 && !upSuit && inv.iron >= 3) { inv.iron -= 3; upSuit = 1; drainMul = 0.7; say('Suit Mk2 installed. Oxygen drains 30% slower.'); }
    else { say('Cannot buy that upgrade. Check minerals or ownership.'); return; }
    o.systems.refresh();
    sfx('discovery');
    renderUpg();
  }
  const banner = el('div', 'sys-panel storm', ui);
  banner.hidden = true;

  const SN = 120, sPos = new Float32Array(SN * 3), sOff = [];
  for (let i = 0; i < SN; i++) sOff.push([(Math.random() - 0.5) * 60, 0.5 + Math.random() * 8, (Math.random() - 0.5) * 60]);
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sPts = new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xd17a4c, size: 0.6, transparent: true, opacity: 0.55, depthWrite: false }));
  sPts.visible = false;
  sPts.frustumCulled = false;
  o.scene.add(sPts);

  const overlay = document.createElement('div');
  overlay.className = 'mn';
  overlay.innerHTML = '<div class="mn-card" id="mn-menu"><div class="mn-title">ECHOES OF NYX</div><div class="mn-sub">MARS FRONTIER</div><div class="mn-tag">EXPLORE THE UNKNOWN. BUILD THE FUTURE. SURVIVE THE FRONTIER.</div><div class="mn-story">YEAR 2049. You are an astronaut of the Mars Frontier Expedition.<br>A strange signal rises from beneath Echo Crater.<br>Survey the regions, gather resources, and find what is calling.</div><button class="mn-btn" id="mn-start">START EXPEDITION</button><button class="mn-btn mn-ghost" id="mn-how">HOW TO PLAY</button><div class="mn-how" id="mn-howto" hidden>WASD Move - Mouse drag rotate - Wheel zoom<br>E Interact - F Scanner - R Rover - Shift Sprint<br>C Use Energy Cell - L Discovery Log - U Upgrades - Esc Pause<br>Watch oxygen, suit energy and suit integrity.</div></div>'
    + '<div class="mn-card" id="mn-pause" hidden><div class="mn-title">PAUSED</div><div class="mn-tag">EXPEDITION ON HOLD</div><button class="mn-btn" id="mn-resume">RESUME</button><button class="mn-btn mn-ghost" id="mn-restart">RESTART</button><button class="mn-btn mn-ghost" id="mn-quit">MAIN MENU</button></div>'
    + '<div class="mn-card" id="mn-over" hidden><div class="mn-title">EXPEDITION FAILED</div><div class="mn-cause" id="mn-cause"></div><button class="mn-btn" id="mn-again">RESTART EXPEDITION</button><button class="mn-btn mn-ghost" id="mn-over-menu">MAIN MENU</button></div>';
  document.body.appendChild(overlay);
  const byId = (id) => document.getElementById(id);
  const showOnly = (id) => {
    overlay.hidden = false;
    for (const c of ['mn-menu', 'mn-pause', 'mn-over']) byId(c).hidden = c !== id;
  };

  function start() {
    mode = 'playing';
    o.game.paused = false;
    overlay.hidden = true;
    sfx('unlock');
    sfx('ui');
    say('Expedition started. M01: First Footprint.');
  }
  function pause() {
    if (mode !== 'playing') return;
    mode = 'paused';
    o.game.paused = true;
    sfx('ui');
    showOnly('mn-pause');
  }
  function resume() {
    if (mode !== 'paused') return;
    mode = 'playing';
    o.game.paused = false;
    overlay.hidden = true;
    sfx('ui');
  }
  function restart() {
    try { sessionStorage.setItem('nyx-auto', '1'); } catch (e) { /* storage unavailable */ }
    location.reload();
  }
  function toMenu() { location.reload(); }
  function gameOver(cause) {
    if (over) return;
    over = true;
    mode = 'over';
    o.game.paused = true;
    byId('mn-cause').textContent = cause + ' The frontier keeps its secrets for now.';
    showOnly('mn-over');
    sfx('over');
    say('Expedition failed. ' + cause);
  }
  byId('mn-start').onclick = start;
  byId('mn-how').onclick = () => { byId('mn-howto').hidden = !byId('mn-howto').hidden; sfx('ui'); };
  byId('mn-resume').onclick = resume;
  byId('mn-restart').onclick = restart;
  byId('mn-quit').onclick = toMenu;
  byId('mn-again').onclick = restart;
  byId('mn-over-menu').onclick = toMenu;

  function useCell() {
    if (mode !== 'playing') return;
    if (inv.energy <= 0) { say('No Energy Cells in inventory.'); return; }
    if (nrg >= 100) { say('Suit energy already full.'); return; }
    inv.energy -= 1;
    nrg = Math.min(100, nrg + NRG_CELL);
    o.systems.refresh();
    sfx('ui');
    say('Used 1 Energy Cell. Suit energy now ' + Math.round(nrg) + '%.');
  }

  function tryScan() {
    if (nrg < NRG_SCAN) { say('Suit energy low. Scan needs 10 energy.'); sfx('warn'); return false; }
    nrg -= NRG_SCAN;
    return true;
  }

  o.interaction.register({
    id: 'refill', x: REFILL.x, z: REFILL.z, range: 4, key: 'KeyE', keyLabel: 'E',
    label: 'Refill Oxygen', markerY: o.sampleHeight(REFILL.x, REFILL.z) + 2.2,
    available: () => oxy < 99 && mode === 'playing',
    onActivate: () => { oxy = 100; sfx('ui'); say('Oxygen refilled to 100%.'); },
  });
  o.interaction.register({
    id: 'repair', x: WORKSHOP.x, z: WORKSHOP.z, range: 4, key: 'KeyE', keyLabel: 'E',
    label: 'Repair Suit', markerY: o.sampleHeight(WORKSHOP.x, WORKSHOP.z) + 2.2,
    available: () => integ < 99 && mode === 'playing',
    onActivate: () => {
      if (inv.iron < 2) { say('Repair needs 2 Iron Ore. You have ' + inv.iron + '.'); return; }
      inv.iron -= 2;
      integ = Math.min(100, integ + 50);
      o.systems.refresh();
      sfx('ui');
      say('Suit repaired +50 integrity (2 Iron Ore used).');
    },
  });

  function renderMeters() {
    const vals = { oxy, nrg, integ };
    for (const k in meters) {
      const v = Math.round(vals[k]);
      if (v === meters[k].last) continue;
      meters[k].last = v;
      meters[k].val.textContent = v + '%';
      meters[k].fill.style.width = v + '%';
      meters[k].fill.style.background = v < 15 ? '#' + C.signalRed.toString(16).padStart(6, '0')
        : v < 30 ? '#' + C.amber.toString(16).padStart(6, '0') : '#' + C.missionCyan.toString(16).padStart(6, '0');
    }
  }

  function update(dt, time) {
    nowT = time;
    if (mode !== 'playing') return;
    const p = o.getPlayerPos();
    const nearBase = Math.hypot(p.x - BASE.x, p.z - BASE.z) < BASE_R;
    if (!nearBase) {
      oxy = Math.max(0, oxy - OXY_DRAIN * drainMul * dt);
      if (oxy < 30 && !w30) { w30 = true; sfx('warn'); say('Oxygen low: ' + Math.round(oxy) + '%. Return to the habitat to refill.'); }
      if (oxy < 15 && !w15) { w15 = true; sfx('warn'); say('Oxygen critical: ' + Math.round(oxy) + '%. Refill now.'); }
      if (oxy <= 0) {
        if (!wDry) { wDry = true; say('Oxygen depleted. Suit integrity falling.'); }
        integ -= 2 * drainMul * dt;
      }
    } else if (oxy > 35) { w30 = false; w15 = false; wDry = false; }
    if (o.movement.sprinting && !o.isDriving()) nrg = Math.max(0, nrg - 2 * drainMul * dt);
    nrg = Math.min(100, nrg + (nearBase ? 4 : 1) * dt);
    const hit = o.rover.consumeImpact();
    if (hit > 0) {
      const dmg = Math.round((hit - 4) * 2);
      integ -= dmg;
      sfx('warn');
      say('Hard impact at ' + hit.toFixed(1) + ' m/s. Suit integrity -' + dmg + '.');
    }
    if (!storm && time >= nextStorm - STORM_WARN && !warned) {
      warned = true;
      banner.textContent = 'DUST STORM INBOUND';
      banner.hidden = false;
      banner.classList.add('warn');
      sfx('warn');
      say('Dust storm inbound in 15 seconds. Seek shelter near the habitat.');
    }
    if (!storm && time >= nextStorm) {
      storm = true;
      stormUntil = time + STORM_LEN;
      o.scene.fog.near = 60;
      o.scene.fog.far = 220;
      o.sun.intensity = 2.2;
      o.hemi.intensity = 0.35;
      o.rover.setStorm(0.6);
      sPts.visible = true;
      banner.textContent = 'DUST STORM';
      banner.classList.remove('warn');
      banner.classList.add('active');
      sfx('storm');
      say('Dust storm hit. Visibility low, scanner range halved, rover slowed.');
    }
    if (storm) {
      for (let i = 0; i < SN; i++) {
        sOff[i][0] += 22 * dt;
        if (sOff[i][0] > 30) sOff[i][0] = -30;
        sPos[i * 3] = p.x + sOff[i][0];
        sPos[i * 3 + 1] = p.y + sOff[i][1];
        sPos[i * 3 + 2] = p.z + sOff[i][2];
      }
      sGeo.attributes.position.needsUpdate = true;
      if (!nearBase) integ -= 0.5 * drainMul * dt;
      if (time >= stormUntil) {
        storm = false;
        warned = false;
        nextStorm = time + STORM_GAP;
        o.scene.fog.near = 170;
        o.scene.fog.far = 560;
        o.sun.intensity = 3.8;
        o.hemi.intensity = 0.5;
        o.rover.setStorm(1);
        sPts.visible = false;
        banner.hidden = true;
        banner.classList.remove('active');
        say('Dust storm passed. Skies clearing.');
      }
    }
    if (integ <= 0) {
      integ = 0;
      renderMeters();
      gameOver(oxy <= 0 ? 'Oxygen depleted and suit integrity lost.' : 'Suit integrity lost.');
      return;
    }
    renderMeters();
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (mode === 'playing') pause();
      else if (mode === 'paused') resume();
    } else if (e.code === 'KeyC') useCell();
    else if (e.code === 'KeyU' && mode === 'playing') { upg.hidden = !upg.hidden; if (!upg.hidden) renderUpg(); sfx('ui'); }
    else if (e.code === 'Digit1' && !upg.hidden) buyUpg(1);
    else if (e.code === 'Digit2' && !upg.hidden) buyUpg(2);
  });

  const scanR = () => (storm ? 12.5 : 25) * (1 + 0.6 * upScan);
  if (o.scanHooks) {
    o.scanHooks.tryScan = tryScan;
    o.scanHooks.scanRadius = scanR;
  }
  renderMeters();
  let auto = false;
  try { auto = sessionStorage.getItem('nyx-auto') === '1'; sessionStorage.removeItem('nyx-auto'); } catch (e) { /* storage unavailable */ }
  if (auto) start();
  else { mode = 'menu'; o.game.paused = true; showOnly('mn-menu'); }

  return {
    update, tryScan,
    scanRadius: scanR,
    get oxy() { return oxy; },
    get energy() { return nrg; },
    get integrity() { return integ; },
    get stormActive() { return storm; },
    get upgrades() { return { scan: upScan, suit: upSuit }; },
    get mode() { return mode; },
    start, pause, resume, restart, toMenu,
    debug: {
      setOxy(v) { oxy = v; },
      setEnergy(v) { nrg = v; },
      setInteg(v) { integ = v; },
      setDrain(m) { drainMul = m; },
      stormIn(s) { nextStorm = nowT + s; warned = false; },
      endStorm() { stormUntil = nowT; },
      state() { return { oxy, nrg, integ, storm, nextStorm, time: nowT, mode, drain: drainMul }; },
    },
  };
}
