// The exhibition's 20-bone skeleton (names, hierarchy and standing rest pose that models.js expects),
// built on MakeHuman joints, with MakeHuman's 163-bone weights merged into it.
import * as THREE from 'three';
import { boneHead } from './mh.js';

export const BONES = [   // name, parent, MakeHuman bone whose head is this joint
  ['root', null, null], ['hips', 'root', 'spine05'], ['spine', 'hips', 'spine03'], ['chest', 'spine', 'spine01'],
  ['neck', 'chest', 'neck01'], ['head', 'neck', 'head'],
  ...['L', 'R'].flatMap((s) => [
    [`shoulder.${s}`, 'chest', `clavicle.${s}`], [`upper_arm.${s}`, `shoulder.${s}`, `upperarm01.${s}`],
    [`forearm.${s}`, `upper_arm.${s}`, `lowerarm01.${s}`], [`hand.${s}`, `forearm.${s}`, `wrist.${s}`],
  ]),
  ...['L', 'R'].flatMap((s) => [
    [`thigh.${s}`, 'hips', `upperleg01.${s}`], [`shin.${s}`, `thigh.${s}`, `lowerleg01.${s}`], [`foot.${s}`, `shin.${s}`, `foot.${s}`],
  ]),
];
const INDEX = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

// Which of our bones a MakeHuman bone belongs to.
export function mapBone(mh) {
  const s = mh.endsWith('.L') ? 'L' : mh.endsWith('.R') ? 'R' : '';
  const n = mh.replace(/\.[LR]$/, '');
  if (/^(root|spine05|pelvis)/.test(n)) return 'hips';
  if (/^spine0[34]/.test(n)) return 'spine';
  if (/^(spine0[12]|breast)/.test(n)) return 'chest';
  if (/^neck/.test(n)) return 'neck';
  if (/^(clavicle|shoulder)/.test(n)) return `shoulder.${s}`;
  if (/^upperarm/.test(n)) return `upper_arm.${s}`;
  if (/^lowerarm/.test(n)) return `forearm.${s}`;
  if (/^(wrist|metacarpal|finger)/.test(n)) return `hand.${s}`;
  if (/^upperleg/.test(n)) return `thigh.${s}`;
  if (/^lowerleg/.test(n)) return `shin.${s}`;
  if (/^(foot|toe)/.test(n)) return `foot.${s}`;
  return 'head';                                       // head, jaw, eyes, face muscles, tongue
}

// Per base vertex: 4 bone indices + 4 weights (Uint16Array / Float32Array, length 4n).
export function mergeWeights(count, mhWeights) {
  const acc = Array.from({ length: count }, () => new Map());
  for (const [mh, list] of Object.entries(mhWeights)) {
    const ours = INDEX[mapBone(mh)];
    for (const [v, w] of list) acc[v].set(ours, (acc[v].get(ours) || 0) + w);
  }
  const idx = new Uint16Array(count * 4), wt = new Float32Array(count * 4);
  for (let v = 0; v < count; v++) {
    const top = [...acc[v].entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = top.reduce((s, e) => s + e[1], 0);
    if (!sum) { idx[v * 4] = INDEX.hips; wt[v * 4] = 1; continue; }
    top.forEach(([b, w], k) => { idx[v * 4 + k] = b; wt[v * 4 + k] = w / sum; });
  }
  return { idx, wt };
}

// Rest joint positions (world, metres) from the current MakeHuman positions.
export function jointPositions(pos, skel) {
  return BONES.map(([name, , mh]) => (mh ? new THREE.Vector3(...boneHead(pos, skel, mh)) : new THREE.Vector3(0, 0, 0)));
}

// Bones with identity rotations, placed at the given world joints.
export function makeSkeleton(joints) {
  const bones = BONES.map(([name]) => { const b = new THREE.Bone(); b.name = name; return b; });
  BONES.forEach(([, parent], i) => {
    if (parent === null) { bones[i].position.copy(joints[i]); return; }
    const p = INDEX[parent]; bones[p].add(bones[i]); bones[i].position.copy(joints[i]).sub(joints[p]);
  });
  bones[0].updateMatrixWorld(true);
  return new THREE.Skeleton(bones);
}

// Linear-blend skin all positions by the skeleton's current pose (relative to its bind pose), in place.
export function bakePose(pos, skin, skeleton) {
  skeleton.bones[0].updateMatrixWorld(true);
  const m = skeleton.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, skeleton.boneInverses[i]).elements);
  for (let v = 0; v < pos.length / 3; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; let ox = 0, oy = 0, oz = 0;
    for (let k = 0; k < 4; k++) {
      const w = skin.wt[v * 4 + k]; if (!w) continue; const e = m[skin.idx[v * 4 + k]];
      ox += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); oy += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); oz += w * (e[2] * x + e[6] * y + e[10] * z + e[14]);
    }
    pos[v * 3] = ox; pos[v * 3 + 1] = oy; pos[v * 3 + 2] = oz;
  }
}

// Rotate a bone about a world axis through its joint (same convention as models.js).
export function turn(bone, axis, degrees) {
  const q = new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(degrees));
  const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent));
  bone.updateMatrixWorld(true);
}
export const boneIndex = (name) => INDEX[name];
