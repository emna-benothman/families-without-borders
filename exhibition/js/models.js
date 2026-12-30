// Loads the project's GLB files into the slots defined by house.js, and seats the family.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const FILES = ['table', 'chair', 'holographic_projector', 'teapot_and_glasses', 'suitcase', 'grand_mere', 'father', 'mother', 'son', 'daughter'];
const LITE = new Set(['mother']);                     // characters that also ship a <name>_lite.glb
const MOBILE = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 820;

export async function loadModels(onProgress) {
  const loader = new GLTFLoader();
  let done = 0;
  const entries = await Promise.all(FILES.map(async (name) => {
    const url = (n) => new URL(`../models/${n}.glb`, import.meta.url).href;
    // phones and tablets get the lighter build (smaller textures) when one exists
    const { scene } = LITE.has(name) && MOBILE
      ? await loader.loadAsync(url(`${name}_lite`)).catch(() => loader.loadAsync(url(name)))
      : await loader.loadAsync(url(name));
    onProgress(++done / FILES.length, name);
    return [name, scene];
  }));
  return Object.fromEntries(entries);
}

// Centre the footprint on the origin and stand the model on y = 0 (some were exported metres off-centre).
function grounded(object) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object, true), c = box.getCenter(new THREE.Vector3());
  object.position.x -= c.x; object.position.z -= c.z; object.position.y -= box.min.y;
  const wrap = new THREE.Group(); wrap.add(object);
  return wrap;
}

// ---------- seating ----------
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
function turn(bone, axis, degrees) {                 // rotate a bone about a world axis
  const q = new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(degrees));
  const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent));
  bone.updateMatrixWorld(true);
}

// Rigged characters: bend hips and knees, rest the hands above the lap.
function seatRigged(object) {
  const bone = (n) => object.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n));
  object.updateMatrixWorld(true);
  const hip = bone('thigh.L').getWorldPosition(new THREE.Vector3());
  for (const s of ['L', 'R']) {
    turn(bone(`thigh.${s}`), X, -88);
    turn(bone(`shin.${s}`), X, 86);
    turn(bone(`upper_arm.${s}`), X, -18);
    turn(bone(`forearm.${s}`), X, -46);
  }
  object.traverse((o) => { if (o.isSkinnedMesh) { o.computeBoundingBox(); o.computeBoundingSphere(); } });
  return { hipY: hip.y, hipZ: hip.z };
}

// The grandmother has no skeleton: bend the mesh itself at the hips and knees (her long dress follows).
function seatUnrigged(object) {
  object.updateMatrixWorld(true);
  const hipY = 0.84, knee = 0.42, soft = 0.07, v = new THREE.Vector3();
  const meshes = [];
  object.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const mesh of meshes) {
    if (/sleeve|palm|finger|thumb/i.test(mesh.name)) continue;   // arms stay with the upper body
    const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const d = hipY - v.y;                                        // distance down the leg
      if (d <= 0) continue;
      const bend = THREE.MathUtils.smoothstep(d, 0, soft * 2);
      const along = Math.min(d, knee), below = Math.max(d - knee, 0) * 1.19;   // reach the floor
      const front = Math.min(v.z, 0.11);
      p.setXYZ(i, v.x,
        THREE.MathUtils.lerp(v.y, hipY + front * (below ? Math.max(0, 1 - below / soft) : 1) - below, bend),
        THREE.MathUtils.lerp(v.z, along + (below ? v.z * Math.min(1, below / soft) : 0), bend));
    }
    geo.computeVertexNormals();
    mesh.geometry = geo;
    mesh.position.set(0, 0, 0); mesh.quaternion.identity(); mesh.scale.set(1, 1, 1);
    object.add(mesh);
  }
  object.updateMatrixWorld(true);
  return { hipY, hipZ: 0 };
}

export function placeModels(scene, models, slots, clickables) {
  // projector ring glows with its own colour
  models.holographic_projector.traverse((o) => {
    if (o.material?.name === 'M_Projector_Glow') { o.material.emissive.set('#ffffff'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 1.4; }
  });
  models.suitcase.traverse((o) => { if (o.material) o.material.envMapIntensity = 3; });

  // chair measurements come from the file itself
  let seatY = 0.47, back = 0, n = 0;
  models.chair.updateMatrixWorld(true);
  models.chair.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.name === 'M_Leather') seatY = new THREE.Box3().setFromObject(o, true).max.y;
    const p = o.geometry.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) if (v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y > 0.75) { back += v.z; n++; }
  });
  const chairTurn = back / n > 0 ? Math.PI : 0;       // so that the seat faces local +z

  // copy the standing daughter before the seated one is posed
  const standingCopies = new Map(slots.filter((s) => s.holo).map((s) => [s, clone(models[s.file])]));
  const placed = [];
  for (const slot of slots) {
    const source = models[slot.file];
    let object, x = slot.x, y = slot.y, z = slot.z;
    if (slot.seated) {
      const figure = source.clone(true);                // each person is seated once
      const rigged = !!figure.getObjectByProperty('isSkinnedMesh', true);
      const body = rigged ? source : figure;
      // recentre before posing, from the standing pose
      const standing = new THREE.Box3().setFromObject(body, true).getCenter(new THREE.Vector3());
      body.position.x -= standing.x; body.position.z -= standing.z;
      const { hipY, hipZ } = rigged ? seatRigged(body) : seatUnrigged(body);
      object = new THREE.Group(); object.add(body);
      const fx = Math.sin(slot.rot), fz = Math.cos(slot.rot);        // direction the person faces
      const hipZc = rigged ? hipZ - standing.z : hipZ;
      const shift = -0.05 - hipZc;                      // hips sit just behind the seat centre
      x += fx * shift; z += fz * shift;
      y = seatY + 0.075 - hipY;
    } else {
      object = grounded(standingCopies.get(slot) ?? source.clone(true));
      if (slot.file === 'chair') object.children[0].rotation.y += chairTurn;
      if (slot.scale) object.scale.setScalar(slot.scale);
    }
    object.position.set(x, y, z);
    object.rotation.y = slot.rot ?? 0;
    object.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.info = { title: slot.label, text: slot.text };
      clickables.push(o);
    });
    scene.add(object);
    if (slot.seated) {                                   // long legs: feet rest on the rug, not in it
      object.updateMatrixWorld(true);
      const low = new THREE.Box3().setFromObject(object, true).min.y;
      if (low < 0.022) object.position.y += 0.022 - low;
    }
    placed.push({ slot, object });
  }
  return { placed, seatY };
}
