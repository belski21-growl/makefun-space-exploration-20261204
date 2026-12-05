// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';
import { C } from './palette.js';
import { createTerrainMesh, sampleHeight, regionAt } from './terrain.js';
import { createAstronaut } from './astronaut.js';
import { createCameraController } from './camera.js';
import { createMovementController } from './movement.js';
import { createRocks, CLUSTERS, BIG_ROCKS } from './rocks.js';
import { createHabitat } from './habitat.js';
import { createRover } from './rover.js';
import { createInteraction } from './interaction.js';
import { createRobot } from './robot.js';
import { createSystems } from './systems.js';
import { createWorld } from './world.js';
import { createSurvival } from './survival.js';
import { createAudio } from './audio.js';

const host = document.getElementById('app');
const bootEl = document.getElementById('boot');
const bootMsg = document.getElementById('boot-msg');
const fallbackEl = document.getElementById('fallback');

function showFallback(reason) {
  if (bootEl) bootEl.classList.add('is-hidden');
  if (fallbackEl) fallbackEl.hidden = false;
  console.error('[NYX] WebGL2 unavailable:', reason);
}

const probe = document.createElement('canvas');
const gl2 = probe.getContext('webgl2');
if (!gl2) {
  showFallback('no webgl2 context');
  throw new Error('WebGL2 required');
}

const renderer = new THREE.WebGLRenderer({
  canvas: undefined,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
  stencil: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const HORIZON = new THREE.Color(0x180b08);
scene.fog = new THREE.Fog(HORIZON.getHex(), 170, 560);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.4, 2600);
camera.position.set(0, 62, 76);
camera.lookAt(0, 0, 0);

function buildSky() {
  const geo = new THREE.SphereGeometry(1800, 40, 24);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const zenith = new THREE.Color(0x000000);
  const mid = new THREE.Color(0x140604);
  const horizon = new THREE.Color(0x2a0d08);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 1800;
    const h = Math.max(0, Math.min(1, y * 0.5 + 0.5));
    if (h < 0.5) tmp.copy(horizon).lerp(mid, h / 0.5);
    else tmp.copy(mid).lerp(zenith, (h - 0.5) / 0.5);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'sky';
  mesh.frustumCulled = false;
  return mesh;
}
function skyBits(){const g=new THREE.Group(),n=900,p=new Float32Array(n*3),c=new Float32Array(n*3);for(let i=0;i<n;i++){const y=1-(i/n)*1.05,r=Math.sqrt(1-y*y),t=i*2.39996,b=.4+.6*Math.sin(i*78.233)**2;p[i*3]=1750*r*Math.cos(t);p[i*3+1]=1750*y;p[i*3+2]=1750*r*Math.sin(t);c[i*3]=c[i*3+1]=c[i*3+2]=b;}const s=new THREE.BufferGeometry();s.setAttribute('position',new THREE.BufferAttribute(p,3));s.setAttribute('color',new THREE.BufferAttribute(c,3));g.add(new THREE.Points(s,new THREE.PointsMaterial({size:2,sizeAttenuation:0,vertexColors:1,fog:0})));const pl=new THREE.Group(),d=new THREE.Mesh(new THREE.CircleGeometry(45,40),new THREE.MeshBasicMaterial({color:0x8fb4c7,fog:0}));pl.add(d);const rg=new THREE.Mesh(new THREE.RingGeometry(58,88,40),new THREE.MeshBasicMaterial({color:0xcbb98a,fog:0}));rg.rotation.set(-.6,.35,0);pl.add(rg);pl.position.set(1397,174,873);pl.lookAt(0,1.2,0);g.add(pl);return g;}
scene.add(buildSky(),skyBits());

const sun = new THREE.DirectionalLight(0xffe7bd, 3.8);
sun.position.set(210, 130, 110);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 20;
sun.shadow.camera.far = 720;
sun.shadow.camera.left = -170;
sun.shadow.camera.right = 170;
sun.shadow.camera.top = 170;
sun.shadow.camera.bottom = -170;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.3;
scene.add(sun);
scene.add(sun.target);

const hemi = new THREE.HemisphereLight(0xc9a08a, 0x3a1c14, 0.5);
scene.add(hemi);

const fill = new THREE.DirectionalLight(0x91b6cf, 0.18);
fill.position.set(-140, 90, -120);
scene.add(fill);

const terrain = createTerrainMesh();
terrain.receiveShadow = true;
terrain.name = 'mars-terrain';
scene.add(terrain);

const SPAWN = { x: 0, z: 16 };
const astronaut = createAstronaut();
astronaut.position.set(SPAWN.x, sampleHeight(SPAWN.x, SPAWN.z), SPAWN.z);
scene.add(astronaut);

const game = {
  THREE,
  renderer,
  scene,
  camera,
  sun,
  clock: new THREE.Clock(),
  time: 0,
  paused: false,
  updaters: [],
  astronaut,
  player: {
    obj: astronaut,
    speed: 0,
    grounded: true,
  },
  onUpdate(fn) {
    this.updaters.push(fn);
    return fn;
  },
};
const cameraController = createCameraController(camera, renderer.domElement, sampleHeight);
cameraController.setTarget(astronaut);
cameraController.snapToTarget();
game.cameraController = cameraController;

const movement = createMovementController({ astronaut, sampleHeight, cameraController });
game.movement = movement;

const rocks = createRocks(scene, sampleHeight, (x, z, r) => movement.addCollider(x, z, r));
game.rocks = rocks;

const habitat = createHabitat(scene, sampleHeight, (x, z, r) => movement.addCollider(x, z, r));
game.habitat = habitat;
game.onUpdate((dt, time) => habitat.update(dt, time));

const DUST_COUNT = 260;
const dustPos = new Float32Array(DUST_COUNT * 3);
const dustSpeed = new Float32Array(DUST_COUNT);
for (let i = 0; i < DUST_COUNT; i++) {
  const dx = (Math.random() - 0.5) * 120;
  const dz = 10 + (Math.random() - 0.5) * 120;
  dustPos[i * 3] = dx;
  dustPos[i * 3 + 1] = sampleHeight(dx, dz) + 0.5 + Math.random() * 9;
  dustPos[i * 3 + 2] = dz;
  dustSpeed[i] = 0.4 + Math.random() * 0.9;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  color: 0xd17a4c,
  size: 0.35,
  transparent: true,
  opacity: 0.3,
  depthWrite: false,
  sizeAttenuation: true,
}));
dust.name = 'dust-motes';
dust.frustumCulled = false;
scene.add(dust);
game.onUpdate((dt) => {
  const p = dustGeo.attributes.position.array;
  for (let i = 0; i < DUST_COUNT; i++) {
    p[i * 3] += dustSpeed[i] * dt;
    p[i * 3 + 1] += Math.sin(game.time * 0.7 + i) * 0.02 * dt * 10;
    if (p[i * 3] > 60) p[i * 3] = -60;
  }
  dustGeo.attributes.position.needsUpdate = true;
});

const rover = createRover({
  scene,
  sampleHeight,
  astronaut,
  cameraController,
  resolveCircle: (x, z, r) => movement.resolveCircle(x, z, r),
});
game.rover = rover;

const interaction = createInteraction({
  scene,
  getPlayerPos: () => astronaut.position,
  isDriving: () => rover.driving,
});
game.interaction = interaction;
const audio = createAudio((m) => interaction.log(m));
game.audio = audio;

interaction.register({
  id: 'rover',
  range: 4.0,
  key: 'KeyR',
  keyLabel: 'R',
  label: 'Enter Rover',
  getPos: () => ({
    x: rover.group.position.x,
    z: rover.group.position.z,
    y: rover.group.position.y + 2.8,
  }),
  available: () => !rover.driving,
  onActivate: () => {
    audio.event('ui');
    if (rover.enter()) {
      interaction.log('NYX-01 rover online. Drive safe, explorer.');
    }
  },
});

const BRIEF = {
  M01: ['MISSION 01: FIRST FOOTPRINT', ['Collect 3 samples from nearby deposits.', 'Press F to scan for signals within 25 m.', 'Press E near a deposit to collect 1 unit.', 'Watch the mission chip for live progress.']],
  M02: ['MISSION 02: RESOURCE SURVEY', ['Collect 3 different resource types.', 'Scan (F) to find new deposit types.', 'Each deposit gives 1 unit per collect.']],
  M03: ['MISSION 03: THE FROST BASIN', ['Travel to Frost Basin, the pale ice region.', 'Collect 3 Ice from Frost Basin deposits.', 'Use the rover (R) for the long trip.']],
  M04: ['MISSION 04: SIGNAL FROM BELOW', ['Reach Echo Crater, the dark crater region.', 'Scan (F) inside the crater to investigate the anomaly.']],
  DONE: ['EXPEDITION COMPLETE', ['All four missions are done.', 'Keep exploring the frontier.']],
};
const TERMINAL = { x: -6, z: 18 };
interaction.register({
  id: 'terminal',
  x: TERMINAL.x,
  z: TERMINAL.z,
  range: 3.5,
  key: 'KeyE',
  keyLabel: 'E',
  label: 'Mission Terminal',
  markerY: sampleHeight(TERMINAL.x, TERMINAL.z) + 2.6,
  onActivate: () => {
    audio.event('ui');
    astronaut.userData.api.raiseArm(0.9);
    if (interaction.briefVisible) {
      interaction.hideBrief();
      return;
    }
    const b = BRIEF[systems.mission] || BRIEF.M01;
    interaction.showBrief(b[0], b[1]);
    interaction.log(systems.mission + ': briefing opened at the mission terminal.');
  },
});

rover.onDriveChange = (driving) => {
  interaction.setDriving(driving);
  if (!driving) interaction.log('Exited the rover. On foot again.');
};
interaction.log('Expedition systems online. M01: First Footprint.');

const deposits = [
  ...CLUSTERS.map((c, i) => ({ x: c.x, z: c.z, name: 'Deposit', key: 'c' + i })),
  ...BIG_ROCKS.map((b, i) => ({ x: b.x, z: b.z, name: 'Landmark boulder', key: 'b' + i })),
];
const scanHooks = {};
const systems = createSystems({
  scene,
  sampleHeight,
  regionAt,
  interaction,
  getPlayerPos: () => astronaut.position,
  isDriving: () => rover.driving,
  deposits,
  log: (m) => interaction.log(m),
  scanGate: () => !scanHooks.tryScan || scanHooks.tryScan(),
  scanR: () => (scanHooks.scanRadius ? scanHooks.scanRadius() : 25),
  sfx: (n, a) => audio.event(n, a),
  onAnomaly: () => world.triggerUfo(),
});
game.systems = systems;
game.onUpdate((dt, time) => systems.update(dt, time));

const world = createWorld({
  scene,
  sampleHeight,
  addCollider: (x, z, r) => movement.addCollider(x, z, r),
  getPlayerPos: () => astronaut.position,
  onDiscover: (m) => interaction.log(m),
});
game.world = world;
game.onUpdate((dt, time) => world.update(dt, time));

const robot = createRobot({
  scene,
  sampleHeight,
  resolveCircle: (x, z, r) => movement.resolveCircle(x, z, r),
  getPlayerPos: () => astronaut.position,
  getDeposits: () => deposits.filter((d) => !systems.isDepleted(d.key)),
  onCollect: (k) => systems.collect(k, 'robot'),
  log: (msg) => interaction.log(msg),
  sfx: (n, a) => audio.event(n, a),
});
game.robot = robot;
game.onUpdate((dt, time) => robot.update(dt, time));

interaction.register({
  id: 'robot',
  range: 4.5,
  key: 'KeyE',
  keyLabel: 'E',
  label: 'Robot Explorer',
  getPos: () => ({
    x: robot.group.position.x,
    z: robot.group.position.z,
    y: robot.group.position.y + 1.4,
  }),
  available: () => !rover.driving,
  onActivate: () => robot.cycleMode(),
});

const survival = createSurvival({
  scene,
  sun,
  hemi,
  game,
  sampleHeight,
  getPlayerPos: () => astronaut.position,
  isDriving: () => rover.driving,
  movement,
  rover,
  systems,
  interaction,
  scanHooks,
  log: (m) => interaction.log(m),
  sfx: (n, a) => audio.event(n, a),
});
game.survival = survival;
game.onUpdate((dt, time) => survival.update(dt, time));

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

let frames = 0;
let fpsWindow = 0;
let fps = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(game.clock.getDelta(), 0.05);
  if (!game.paused) {
    game.time += dt;
    if (game.rover.driving) {
      game.player.speed = game.rover.update(dt);
      game.astronaut.userData.api.update(dt, 0, game.player.grounded);
    } else {
      game.rover.update(dt);
      game.player.speed = game.movement.update(dt);
      game.astronaut.userData.api.update(dt, game.player.speed, game.player.grounded);
    }
    game.interaction.update(dt, game.time);
    game.cameraController.update(dt);
    for (let i = 0; i < game.updaters.length; i++) game.updaters[i](dt, game.time);
    audio.update(dt, game.player.speed, game.rover.driving, survival.stormActive);
  } else {
    audio.update(dt, 0, false, false);
  }
  renderer.render(scene, camera);

  frames++;
  fpsWindow += dt;
  if (fpsWindow >= 0.5) {
    fps = Math.round(frames / fpsWindow);
    frames = 0;
    fpsWindow = 0;
  }
}

animate();

window.NYX = game;
window.NYX.audio = audio;
window.NYX.survival = survival;
window.NYX.sampleHeight = sampleHeight;
window.NYX.regionAt = regionAt;
window.NYX.setCameraPose = (pitchDeg, dist, yawDeg) =>
  cameraController.setPose(pitchDeg, dist, yawDeg);
window.NYX.state = { fps, ready: false };

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    window.NYX.state.ready = true;
    if (bootMsg) bootMsg.textContent = 'Expedition systems online';
    if (bootEl) {
      bootEl.classList.add('is-hidden');
      setTimeout(() => bootEl.remove(), 700);
    }
  });
});
