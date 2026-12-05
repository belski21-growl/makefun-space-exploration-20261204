// ECHOES OF NYX: region landmarks, props, easter eggs, UFO event.
// Refs: REFERENCES.md (C1-C3 canyon, F1-F4 frost, K1-K3 crater, E1-E3 memes).
import * as THREE from '../vendor/three.module.min.js';
import { C } from './palette.js';

function std(c, r, m, e) { return new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e || {}) }); }
function lamp(c, i) { return std(c, 0.3, 0.1, { emissive: new THREE.Color(c), emissiveIntensity: i }); }
function basic(c, o) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false }); }
function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
function box(w, h, d, m, x = 0, y = 0, z = 0) { return mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z); }
function cyl(rt, rb, h, m, x = 0, y = 0, z = 0, s = 10) { return mesh(new THREE.CylinderGeometry(rt, rb, h, s), m, x, y, z); }
function sph(r, m, x = 0, y = 0, z = 0) { return mesh(new THREE.SphereGeometry(r, 12, 8), m, x, y, z); }

export function createWorld({ scene, sampleHeight, addCollider, getPlayerPos, onDiscover }) {
  const say = typeof onDiscover === 'function' ? onDiscover : () => {};
  const M = {
    rust: std(C.marsRust, 0.9, 0), terra: std(C.deepTerracotta, 0.9, 0), dust: std(C.warmDust, 0.85, 0),
    pale: std(C.bandPale, 0.85, 0), dark: std(C.darkRock, 0.95, 0), basalt: std(C.basalt, 0.9, 0),
    ice: std(C.iceWhite, 0.35, 0.05), iceBlue: std(C.icePale, 0.3, 0.05), vein: lamp(C.missionCyan, 2.4),
    tan: std(C.dogeTan, 0.8, 0), cream: std(C.dogeCream, 0.8, 0), green: std(C.pepeGreen, 0.7, 0),
    brown: std(0x6b4a2f, 0.8, 0), silver: std(C.ufoSilver, 0.25, 0.9),
    glass: basic(C.frozenCyan, 0.22), beam: basic(C.missionCyan, 0.16), eye: std(0x14100c, 0.4, 0),
  };
  const group = new THREE.Group();
  group.name = 'region-world';
  scene.add(group);
  const collide = (x, z, r) => { if (addCollider) addCollider(x, z, r); };
  function ground(g, x, z) { g.position.set(x, sampleHeight(x, z), z); group.add(g); return g; }

  // CANYON (C1-C3): banded layer-cake walls + spur + debris fan.
  function bandedWall(x, z, w, h, rot) {
    const g = new THREE.Group();
    const cols = [M.rust, M.dust, M.pale, M.terra];
    const hs = [0.32, 0.26, 0.24, 0.18];
    let y = 0;
    for (let i = 0; i < 4; i++) {
      const bh = h * hs[i];
      g.add(box(w - i * 1.2, bh, 3.2, cols[i], 0, y + bh / 2, 0));
      y += bh;
    }
    g.add(cyl(0.2, 2.6, h * 0.95, M.basalt, w / 2 + 1.5, h * 0.45, 0.5, 8));
    g.add(cyl(0.3, 6.5, 1.1, M.dust, -w / 4, 0.55, 2.2, 10));
    g.rotation.y = rot;
    ground(g, x, z);
    collide(x, z, w / 2);
  }
  bandedWall(110, -95, 24, 10, 0.4);
  bandedWall(185, -140, 27, 12, -0.3);
  bandedWall(150, -180, 21, 9, 1.2);

  // FROST: ice sheets between red rocks + frozen lake + layered red walls.
  for (const [x, z, r] of [[-170, 95, 5], [-146, 122, 4], [-166, 124, 6], [-140, 96, 4.5], [-176, 108, 5.5], [-152, 132, 4]]) {
    const s = mesh(new THREE.CircleGeometry(r, 20), M.ice, 0, 0.06, 0);
    s.rotation.x = -Math.PI / 2;
    ground(s, x, z);
  }
  const lake = mesh(new THREE.CircleGeometry(9, 28), M.iceBlue, 0, 0.08, 0);
  lake.rotation.x = -Math.PI / 2;
  ground(lake, -146, 112);
  collide(-146, 112, 9);
  bandedWall(-188, 138, 22, 9, 0.9);
  bandedWall(-128, 138, 20, 8, -0.5);

  // CRATER (K1-K3): dark rim bands + glowing mineral veins + Anomaly Spire.
  for (const [x, z, rot] of [[-95, -150, 0.5], [-70, -240, 1.4], [20, -260, 2.2], [35, -160, -0.6]]) {
    const g = new THREE.Group();
    g.add(box(12, 2.2, 1.6, M.dark, 0, 1.1, 0));
    g.add(box(12, 0.5, 1.8, M.pale, 0, 2.4, 0));
    g.rotation.y = rot;
    ground(g, x, z);
    collide(x, z, 6);
  }
  for (const [x, z, rot] of [[-70, -170, 0.6], [-50, -185, 1.2], [-35, -190, 0.2], [-45, -175, 2.4], [-60, -195, 0.9], [-25, -185, 1.8]]) {
    const g = new THREE.Group();
    g.add(box(4.5, 0.12, 0.4, M.vein, 0, 0.08, 0));
    g.rotation.y = rot;
    ground(g, x, z);
  }
  const spire = new THREE.Group();
  spire.add(box(2.2, 9, 2.2, M.dark, 0, 4.5, 0));
  spire.add(box(0.18, 8.4, 0.2, M.vein, 0, 4.5, 1.12));
  spire.add(box(0.2, 8.4, 0.18, M.vein, 1.12, 4.5, 0));
  spire.add(cyl(0.1, 3.4, 0.5, M.basalt, 0, 0.25, 0, 12));
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    spire.add(sph(0.8, M.dark, Math.cos(a) * 4.2, 0.5, Math.sin(a) * 4.2));
  }
  ground(spire, -30, -196);
  collide(-30, -196, 4.5);

  // DOGE (E1): BUFF DOGE, standing swole Shiba, glass helmet.
  const doge = new THREE.Group();
  doge.add(cyl(0.16, 0.18, 0.55, M.tan, -0.22, 0.28, 0, 8));
  doge.add(cyl(0.16, 0.18, 0.55, M.tan, 0.22, 0.28, 0, 8));
  const chest = sph(0.62, M.tan, 0, 1.05, 0);
  chest.scale.set(1.25, 1, 0.8);
  doge.add(chest);
  const belly = sph(0.45, M.cream, 0, 0.95, 0.32);
  belly.scale.set(1, 1.05, 0.6);
  doge.add(belly);
  for (const s of [-1, 1]) {
    doge.add(sph(0.34, M.tan, s * 0.82, 1.28, 0));
    doge.add(cyl(0.17, 0.19, 0.62, M.tan, s * 0.84, 0.72, 0.05, 8));
    doge.add(sph(0.2, M.cream, s * 0.84, 0.38, 0.08));
  }
  const dHead = new THREE.Group();
  dHead.position.set(0, 1.78, 0.05);
  dHead.add(sph(0.3, M.tan, 0, 0, 0));
  dHead.add(sph(0.13, M.cream, 0, -0.06, 0.24));
  dHead.add(mesh(new THREE.ConeGeometry(0.08, 0.2, 6), M.tan, -0.15, 0.28, 0));
  dHead.add(mesh(new THREE.ConeGeometry(0.08, 0.2, 6), M.tan, 0.15, 0.28, 0));
  dHead.add(sph(0.05, M.eye, -0.11, 0.07, 0.24));
  dHead.add(sph(0.05, M.eye, 0.11, 0.07, 0.24));
  doge.add(dHead);
  const helm = sph(0.44, M.glass, 0, 1.78, 0.05);
  helm.castShadow = false;
  doge.add(helm);
  doge.rotation.y = -2.35;
  ground(doge, -138, 100);
  collide(-138, 100, 1.4);

  // PEPE (E2): ALIEN PEPE, huge bulging eyes, wide flat mouth, two antennae.
  const pepe = new THREE.Group();
  pepe.add(cyl(1.2, 1.4, 0.5, M.basalt, 0, 0.25, 0, 12));
  const pBody = sph(0.4, M.green, 0, 0.85, 0);
  pBody.scale.set(1, 1.25, 0.85);
  pepe.add(pBody);
  pepe.add(sph(0.34, M.green, 0, 1.42, 0));
  pepe.add(sph(0.19, std(C.textWhite, 0.5, 0), -0.14, 1.6, 0.22));
  pepe.add(sph(0.19, std(C.textWhite, 0.5, 0), 0.14, 1.6, 0.22));
  pepe.add(sph(0.08, M.eye, -0.13, 1.65, 0.37));
  pepe.add(sph(0.08, M.eye, 0.13, 1.65, 0.37));
  pepe.add(box(0.52, 0.09, 0.06, M.brown, 0, 1.3, 0.3));
  for (const s of [-1, 1]) {
    const an = cyl(0.02, 0.02, 0.55, M.silver, s * 0.14, 1.95, 0, 6);
    an.rotation.z = -s * 0.35;
    pepe.add(an);
    pepe.add(sph(0.06, M.vein, s * 0.24, 2.21, 0));
  }
  pepe.rotation.y = -0.8;
  ground(pepe, 132, -118);
  collide(132, -118, 1.6);

  // UFO (E3): Adamski-type disc, dome, light band, beam. Hidden until triggered.
  const ufo = new THREE.Group();
  ufo.add(cyl(3.2, 2.2, 0.8, M.silver, 0, 0, 0, 24));
  const dome = sph(1.4, M.glass, 0, 0.4, 0);
  dome.scale.y = 0.7;
  dome.castShadow = false;
  ufo.add(dome);
  const band = mesh(new THREE.TorusGeometry(3.0, 0.14, 8, 32), lamp(C.amber, 2.0), 0, 0, 0);
  band.rotation.x = Math.PI / 2;
  ufo.add(band);
  for (const a of [0, 2.1, 4.2]) ufo.add(sph(0.28, M.silver, Math.cos(a) * 1.6, -0.7, Math.sin(a) * 1.6));
  const beam = cyl(0.15, 2.6, 20, M.beam, 0, -10.4, 0, 16);
  beam.castShadow = false;
  ufo.add(beam);
  ufo.position.set(-90, 70, -260);
  ufo.visible = false;
  scene.add(ufo);

  const spots = [
    { x: -138, z: 100, r: 7, id: 'doge', text: 'HIDDEN DISCOVERY: Buff Doge in a glass helmet. Swole Shiba, standing tall.' },
    { x: 132, z: -118, r: 7, id: 'pepe', text: 'HIDDEN DISCOVERY: Alien Pepe, two antennae, huge eyes. Feels good, man.' },
    { x: -30, z: -196, r: 12, id: 'spire', text: 'Landmark: The Anomaly Spire. Dark stone, glowing seams. The signal came from here.' },
    { x: -146, z: 112, r: 12, id: 'lake', text: 'Landmark: The Frozen Lake. A flat white sheet of ice in the basin heart.' },
    { x: 150, z: -140, r: 20, id: 'wall', text: 'Landmark: The Layer-Cake Wall. Banded stone stacked like a cake, older than the expedition.' },
  ];
  const found = {};
  let ufoT = -1;
  function update(dt, time) {
    const p = getPlayerPos ? getPlayerPos() : null;
    if (p) {
      for (const s of spots) {
        if (!found[s.id] && Math.hypot(p.x - s.x, p.z - s.z) < s.r) {
          found[s.id] = true;
          say(s.text);
        }
      }
    }
    if (ufoT >= 0) {
      ufoT += dt / 14;
      if (ufoT >= 1) { ufoT = -1; ufo.visible = false; return; }
      ufo.position.set(-90 + ufoT * 120, 40 - ufoT * 6 + Math.sin(time * 1.4) * 1.5, -260 + ufoT * 120);
      ufo.rotation.y = time * 0.4;
      band.material.emissiveIntensity = 1.2 + Math.sin(time * 6) * 0.9;
      beam.material.opacity = ufoT < 0.2 ? ufoT * 0.8 : ufoT > 0.8 ? (1 - ufoT) * 0.8 : 0.16;
    }
  }
  function triggerUfo() {
    if (ufoT < 0) { ufoT = 0; ufo.visible = true; say('Something crosses the sky above Echo Crater.'); }
  }
  return { update, triggerUfo, group, ufo };
}
