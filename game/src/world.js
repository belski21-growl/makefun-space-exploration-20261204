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
    blue: std(0x3a6fd8, 0.7, 0), brown: std(0x6b4a2f, 0.8, 0), silver: std(C.ufoSilver, 0.25, 0.9),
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

  // FROST (F1-F4): ice spikes + crack polygons + frozen boulders.
  for (const [x, z, h] of [[-170, 95, 4.2], [-146, 122, 3.4], [-166, 124, 5.0], [-140, 96, 3.8], [-176, 108, 4.6], [-152, 132, 3.2]]) {
    const g = new THREE.Group();
    g.add(cyl(0.06, 1.3, h, M.ice, 0, h / 2, 0, 8));
    g.add(cyl(0.05, 0.9, h * 0.6, M.iceBlue, 1.6, h * 0.3, 0.8, 8));
    ground(g, x, z);
    collide(x, z, 1.6);
  }
  for (const [x, z, rot] of [[-160, 100, 0.3], [-148, 116, 1.1], [-168, 118, 2.0], [-156, 128, 0.8]]) {
    const g = new THREE.Group();
    g.add(box(7, 0.08, 0.5, M.dark, 0, 0.05, 0));
    g.add(box(0.5, 0.08, 5, M.dark, 0, 0.05, 0));
    g.rotation.y = rot;
    ground(g, x, z);
  }
  for (const [x, z, r] of [[-162, 92, 1.4], [-144, 108, 1.1], [-170, 128, 1.6], [-138, 116, 1.2]]) {
    const s = sph(r, M.iceBlue, 0, r * 0.45, 0);
    s.scale.y = 0.7;
    ground(new THREE.Group().add(s), x, z);
  }
  // Landmark: THE WHITE SWIRL, spiral of ice blocks (F4 layered ice-dust stack).
  const swirl = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = i * 0.9, r = 3 + i * 0.9;
    const b = box(2.4 - i * 0.15, 1.6 + i * 0.25, 1.2, i % 2 ? M.ice : M.iceBlue, Math.cos(a) * r, 0.8 + i * 0.12, Math.sin(a) * r);
    b.rotation.y = -a;
    swirl.add(b);
  }
  ground(swirl, -158, 108);
  collide(-158, 108, 9);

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

  // DOGE (E1): sitting Shiba, crossed front paws, sideways glance, glass helmet.
  const doge = new THREE.Group();
  const body = sph(0.55, M.tan, 0, 0.38, 0);
  body.scale.set(1, 0.75, 1.25);
  doge.add(body);
  const chest = sph(0.4, M.cream, 0, 0.34, 0.3);
  chest.scale.set(1, 0.9, 0.7);
  doge.add(chest);
  const head = new THREE.Group();
  head.position.set(0, 0.82, 0.5);
  head.rotation.y = 0.7;
  head.add(sph(0.32, M.tan, 0, 0, 0));
  head.add(sph(0.14, M.cream, 0, -0.06, 0.26));
  head.add(sph(0.05, M.eye, 0, 0.02, 0.3));
  head.add(mesh(new THREE.ConeGeometry(0.09, 0.22, 6), M.tan, -0.16, 0.3, 0));
  head.add(mesh(new THREE.ConeGeometry(0.09, 0.22, 6), M.tan, 0.16, 0.3, 0));
  head.add(sph(0.055, M.eye, -0.12, 0.08, 0.26));
  head.add(sph(0.055, M.eye, 0.12, 0.08, 0.26));
  doge.add(head);
  const pawL = cyl(0.07, 0.07, 0.5, M.cream, -0.14, 0.08, 0.62, 6);
  pawL.rotation.set(Math.PI / 2, 0, 0.5);
  const pawR = cyl(0.07, 0.07, 0.5, M.cream, 0.14, 0.08, 0.62, 6);
  pawR.rotation.set(Math.PI / 2, 0, -0.5);
  doge.add(pawL, pawR);
  doge.add(mesh(new THREE.TorusGeometry(0.2, 0.07, 8, 14), M.tan, 0, 0.3, -0.62));
  const helm = sph(0.52, M.glass, 0, 0.82, 0.5);
  helm.castShadow = false;
  doge.add(helm);
  doge.rotation.y = -0.9;
  doge.scale.set(1.3, 1.3, 1.3);
  ground(doge, -138, 100);
  collide(-138, 100, 1.4);

  // PEPE (E2): relaxed original, green, big white eyes, brown smile, blue shirt.
  const pepe = new THREE.Group();
  pepe.add(cyl(1.2, 1.4, 0.5, M.basalt, 0, 0.25, 0, 12));
  const pBody = sph(0.4, M.green, 0, 0.85, 0);
  pBody.scale.set(1, 1.25, 0.85);
  pepe.add(pBody);
  pepe.add(box(0.72, 0.34, 0.5, M.blue, 0, 0.85, 0));
  pepe.add(sph(0.34, M.green, 0, 1.42, 0));
  pepe.add(sph(0.13, std(C.textWhite, 0.5, 0), -0.13, 1.56, 0.24));
  pepe.add(sph(0.13, std(C.textWhite, 0.5, 0), 0.13, 1.56, 0.24));
  pepe.add(sph(0.06, M.eye, -0.1, 1.56, 0.35));
  pepe.add(sph(0.06, M.eye, 0.16, 1.56, 0.35));
  const smile = mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 16, Math.PI), M.brown, 0, 1.32, 0.28);
  smile.rotation.z = Math.PI;
  smile.rotation.x = -0.2;
  pepe.add(smile);
  pepe.add(cyl(0.02, 0.02, 0.5, M.silver, 0.2, 1.85, 0, 6));
  pepe.add(sph(0.05, M.vein, 0.2, 2.12, 0));
  pepe.rotation.y = 0.5;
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
    { x: -138, z: 100, r: 7, id: 'doge', text: 'HIDDEN DISCOVERY: Alien Doge in a glass helmet, watching you from the ice.' },
    { x: 132, z: -118, r: 7, id: 'pepe', text: 'HIDDEN DISCOVERY: Alien Pepe, relaxing on a canyon rock. Feels good, man.' },
    { x: -30, z: -196, r: 12, id: 'spire', text: 'Landmark: The Anomaly Spire. Dark stone, glowing seams. The signal came from here.' },
    { x: -158, z: 108, r: 12, id: 'swirl', text: 'Landmark: The White Swirl. Ice blocks spiral out of the frost like a frozen wave.' },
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
