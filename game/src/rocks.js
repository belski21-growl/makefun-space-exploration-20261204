// ECHOES OF NYX: MARS FRONTIER
import * as THREE from '../vendor/three.module.min.js';
import { C } from './palette.js';

function seededRand(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CLUSTERS = [
  { x: -52, z: -30, n: 4, spread: 9 },
  { x: 52, z: 30, n: 4, spread: 10 },
  { x: -40, z: 48, n: 3, spread: 8 },
  { x: 58, z: -20, n: 3, spread: 8 },
  { x: -75, z: 15, n: 3, spread: 9 },
  { x: 75, z: 55, n: 3, spread: 9 },
  { x: -30, z: -55, n: 3, spread: 8 },
  { x: 30, z: 65, n: 3, spread: 8 },
  { x: -150, z: 100, n: 3, spread: 8 },
  { x: -172, z: 118, n: 3, spread: 8 },
  { x: -138, z: 128, n: 3, spread: 8 },
  { x: 150, z: -130, n: 3, spread: 9 },
  { x: 128, z: -152, n: 3, spread: 8 },
  { x: -30, z: -196, n: 3, spread: 8 },
];

export const BIG_ROCKS = [
  { x: -88, z: -38, r: 3.6 },
  { x: 92, z: -12, r: 4.1 },
  { x: -12, z: -95, r: 3.2 },
];

const ROCK_COLORS = [C.basalt, C.deepTerracotta, C.marsRust];

export function createRocks(scene, sampleHeight, addCollider) {
  const group = new THREE.Group();
  group.name = 'ares-boulders';
  const rand = seededRand(0x524f434b);
  const colliders = [];
  const rockMat = (color) => new THREE.MeshStandardMaterial({
    color, roughness: 0.95, metalness: 0.0, flatShading: true,
  });

  function addRock(x, z, r, sink, yBase, s) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0),
      rockMat(ROCK_COLORS[Math.floor(rand() * ROCK_COLORS.length)]));
    rock.position.set(x, sampleHeight(x, z) + r * sink, z);
    rock.rotation.set(rand() * Math.PI, rand() * Math.PI * 2, rand() * Math.PI);
    rock.scale.set(1 + rand() * s, yBase + rand() * s, 1 + rand() * s);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
    if (addCollider) colliders.push(addCollider(x, z, r * 0.85));
  }

  for (const cluster of CLUSTERS) {
    for (let i = 0; i < cluster.n; i++) {
      const ox = (rand() - 0.5) * 2 * cluster.spread;
      const oz = (rand() - 0.5) * 2 * cluster.spread;
      const x = cluster.x + ox;
      const z = cluster.z + oz;
      addRock(x, z, 0.9 + rand() * 1.9, 0.55, 0.75, 0.3);
    }
  }

  scene.add(group);

  for (const big of BIG_ROCKS) {
    addRock(big.x, big.z, big.r, 0.45, 0.7, 0.25);
  }

  const pebbleGeo = new THREE.DodecahedronGeometry(1, 0);
  const pebbleMat = rockMat(0xffffff);
  const PEBBLES = 160;
  const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, PEBBLES);
  pebbles.name = 'ares-pebbles';
  const dummy = new THREE.Object3D();
  const pebbleColor = new THREE.Color();
  let placed = 0;
  let guard = 0;
  while (placed < PEBBLES && guard < PEBBLES * 40) {
    guard++;
    const a = rand() * Math.PI * 2;
    const dist = 12 + rand() * 83;
    const x = Math.cos(a) * dist;
    const z = 10 + Math.sin(a) * dist;
    if (x > -18 && x < 18 && z > -8 && z < 28) continue;
    if (Math.abs(x) < 8 && z > -2 && z < 24) continue;
    const pdx = x - 26;
    const pdz = z - 22;
    if (pdx * pdx + pdz * pdz < 64) continue;
    const r = 0.15 + rand() * 0.35;
    dummy.position.set(x, sampleHeight(x, z) + r * 0.45, z);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI * 2, rand() * Math.PI);
    dummy.scale.setScalar(r);
    dummy.updateMatrix();
    pebbles.setMatrixAt(placed, dummy.matrix);
    pebbleColor.setHex(ROCK_COLORS[Math.floor(rand() * ROCK_COLORS.length)]);
    pebbles.setColorAt(placed, pebbleColor);
    placed++;
  }
  pebbles.count = placed;
  pebbles.castShadow = false;
  pebbles.receiveShadow = true;
  pebbles.instanceMatrix.needsUpdate = true;
  if (pebbles.instanceColor) pebbles.instanceColor.needsUpdate = true;
  scene.add(pebbles);

  return { group, colliders, count: group.children.length, pebbles: placed };
}
