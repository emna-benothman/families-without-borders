// Builds a character from the MakeHuman base mesh and a measurement recipe (see mother.js).
import * as THREE from 'three';
import { loadBase, loadTarget, applyTarget, loadSkeleton, groupVerts } from './mh.js';
import { mergeWeights, jointPositions, makeSkeleton, bakePose, turn, boneIndex } from './rig.js';
import { buildGeometry, baseNormals, facesOf } from './mesh.js';

const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

export async function buildBody(recipe, log = console.log) {
  const [base, skel] = await Promise.all([loadBase(), loadSkeleton()]);
  const pos = base.pos.slice();
  const count = pos.length / 3;

  // 1. MakeHuman macro shape: female, age, weight
  const { age, weight } = recipe.macro;
  const T = (p) => loadTarget(p);
  const [young, old, thin, heavy] = await Promise.all([
    T('macrodetails/caucasian-female-young'), T('macrodetails/caucasian-female-old'),
    T('macrodetails/universal-female-young-averagemuscle-minweight'), T('macrodetails/universal-female-young-averagemuscle-maxweight')]);
  applyTarget(pos, young, 1 - age); applyTarget(pos, old, age);
  if (weight < 0) applyTarget(pos, thin, -weight); else applyTarget(pos, heavy, weight);

  // 2. skin weights and a first skeleton, then fix the rest pose to the sheet's A-pose
  const skin = mergeWeights(count, skel.weights);
  let skeleton = makeSkeleton(jointPositions(pos, skel));
  skeleton.calculateInverses();
  const b = (n) => skeleton.bones[boneIndex(n)];
  for (const [s, sign] of [['L', -1], ['R', 1]]) {
    turn(b(`upper_arm.${s}`), Z, sign * recipe.armDown);
    turn(b(`forearm.${s}`), X, recipe.forearmBack);
    turn(b(`thigh.${s}`), Z, sign * recipe.legsIn);
    turn(b(`foot.${s}`), Z, -sign * recipe.legsIn);
  }
  bakePose(pos, skin, skeleton);

  // 3. scale to the scene height (soles to skull top; hair is added later) and stand on y = 0
  const body = groupVerts(base, 'body');
  let lo = Infinity, hi = -Infinity;
  for (const v of body) { lo = Math.min(lo, pos[v * 3 + 1]); hi = Math.max(hi, pos[v * 3 + 1]); }
  const s = recipe.skullHeight / (hi - lo);
  for (let i = 0; i < count; i++) { pos[i * 3] *= s; pos[i * 3 + 1] = (pos[i * 3 + 1] - lo) * s; pos[i * 3 + 2] *= s; }
  log(`body: raw height ${(hi - lo).toFixed(3)} m, scaled x${s.toFixed(3)}`);

  // 4. final rest skeleton on the posed, scaled joints
  skeleton = makeSkeleton(jointPositions(pos, skel));
  skeleton.calculateInverses();
  return { base, skel, pos, skin, skeleton };
}

// A skinned mesh of selected base faces.
export function skinnedPart(ctx, faces, material, name) {
  const { base, pos, skin, skeleton } = ctx;
  const normals = baseNormals(base, pos, facesOf(base, 'body'));
  const geo = buildGeometry(base, pos, faces, normals, skin);
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.name = name;
  mesh.add(skeleton.bones[0]);
  mesh.bind(skeleton, new THREE.Matrix4());
  return mesh;
}
