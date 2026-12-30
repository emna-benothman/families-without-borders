// Small family moments in the rooms that would otherwise hold only cards.
// Call before the family is seated: it copies the standing models.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { makeHologram, makeCake } from './holo.js';
import { seatRigged } from './models.js';

export function addScenes(scene, models, colliders, renderer) {
  const std = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
  const block = (x, z, r) => colliders.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r });
  const bone = (o, n) => o.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n));
  const turn = (b, axis, degrees) => {                                // rotate a bone about a world axis
    const q = new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(degrees));
    const parent = b.parent.getWorldQuaternion(new THREE.Quaternion());
    b.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent));
    b.updateMatrixWorld(true);
  };
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

  // gesture: 'wave' | 'point' | 'sit', with the right or left arm
  function person(name, x, z, face, { gesture, side = 'R', holo = false } = {}) {
    const body = clone(models[name]);
    body.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(body, true).getCenter(new THREE.Vector3());
    body.position.x -= c.x; body.position.z -= c.z;
    body.updateMatrixWorld(true);
    let y = 0;
    if (gesture === 'wave') {
      const out = Math.sign(bone(body, `upper_arm.${side}`).getWorldPosition(new THREE.Vector3()).x) || 1;
      turn(bone(body, `upper_arm.${side}`), Z, out * 130); turn(bone(body, `forearm.${side}`), Z, out * 35);
    } else if (gesture === 'point') {
      turn(bone(body, `upper_arm.${side}`), X, -55); turn(bone(body, `forearm.${side}`), X, -20);
    } else if (gesture === 'hug') {
      for (const s of ['L', 'R']) { turn(bone(body, `upper_arm.${s}`), X, -70); turn(bone(body, `forearm.${s}`), X, -15); }
    } else if (gesture === 'sit') {
      y = 0.535 - seatRigged(body).hipY;
      add(new THREE.CylinderGeometry(0.2, 0.17, 0.46, 24), std('#8c5a34'), x, 0.23, z);
    }
    const g = new THREE.Group(); g.add(body);
    g.position.set(x, y, z); g.rotation.y = Math.atan2(face[0] - x, face[1] - z);      // look at a point [x, z]
    g.traverse((o) => { o.frustumCulled = false; });
    scene.add(g);
    if (holo) makeHologram(g);
    block(x, z, 0.3);
    return g;
  }

  function table(x, z, r = 0.45, h = 0.64) {
    add(new THREE.CylinderGeometry(r, r, 0.04, 40), std('#a8743f'), x, h, z);
    add(new THREE.CylinderGeometry(0.05, 0.09, h, 16), std('#5a3a24'), x, h / 2, z);
    block(x, z, r);
  }

  // a portrait of her, taken once, for the screen of the video call
  function callTexture() {
    const view = new THREE.Scene();
    view.background = new THREE.Color('#2b3a55');
    view.add(new THREE.HemisphereLight('#ffffff', '#6a5560', 2.6));
    const girl = clone(models.daughter); view.add(girl); girl.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(girl, true), c = box.getCenter(new THREE.Vector3());
    const cam = new THREE.PerspectiveCamera(26, 4 / 3, 0.1, 10);
    cam.position.set(c.x, box.max.y - 0.25, c.z + 1.4); cam.lookAt(c.x, box.max.y - 0.27, c.z);
    const target = new THREE.WebGLRenderTarget(512, 384);
    renderer.setRenderTarget(target); renderer.render(view, cam); renderer.setRenderTarget(null);
    return target.texture;
  }

  // Living far from home: a birthday at home, with her chair left empty
  table(-2.7, -1.35, 0.55);
  makeCake(scene, -2.7, 0.66, -1.35);
  person('grand_mere', -3.35, -1.75, [-2.7, -1.35]);
  person('father', -3.3, -0.75, [-2.7, -1.35], { gesture: 'sit' });
  add(new THREE.CylinderGeometry(0.2, 0.17, 0.46, 24), std('#8c5a34'), -1.95, 0.23, -1.25);

  // A personal story: her mother on a video call, close on the screen and still far away
  person('mother', 2.3, -1.25, [3.35, -1.35], { gesture: 'sit' });
  table(3.35, -1.35, 0.3);
  const screen = new THREE.Group(); screen.position.set(3.35, 1.02, -1.35); screen.rotation.y = -Math.PI / 2 + 0.45; scene.add(screen);
  screen.add(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, 0.035), std('#14161c', 0.35)));
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.495), new THREE.MeshBasicMaterial({ map: callTexture(), toneMapped: false }));
  picture.position.z = 0.02; screen.add(picture);
  add(new THREE.BoxGeometry(0.05, 0.1, 0.05), std('#14161c'), 3.35, 0.7, -1.35);

  // How it works: the small device on a table brings her to sit with her brother
  table(18.3, -2.5);
  const device = clone(models.holographic_projector); device.position.set(18.3, 0.66, -2.5); scene.add(device);
  person('son', 17.55, -2.5, [18.3, -2.5], { gesture: 'sit' });
  person('daughter', 19.05, -2.5, [18.3, -2.5], { gesture: 'sit', holo: true });

  // Benefits: homework with his sister, although she is far away
  table(5.8, 5.9, 0.42, 0.62);
  add(new THREE.BoxGeometry(0.3, 0.025, 0.22), std('#f4efe2'), 5.85, 0.655, 5.9);
  add(new THREE.BoxGeometry(0.012, 0.028, 0.22), std('#2b74ba'), 5.85, 0.656, 5.9);
  person('son', 5.1, 5.9, [5.8, 5.9], { gesture: 'sit' });
  person('daughter', 6.55, 5.9, [5.8, 5.9], { gesture: 'sit', holo: true });

  // Risks: her mother reaches out, but a hologram cannot be hugged
  person('mother', 5.5, 10.2, [6.55, 10.3], { gesture: 'hug' });
  person('daughter', 6.55, 10.3, [5.5, 10.2], { gesture: 'hug', holo: true });

  // Our answers: a clear stop button, within her father's reach
  add(new THREE.CylinderGeometry(0.2, 0.24, 0.85, 32), std('#f4efe2'), 9.8, 0.425, 10.2);
  add(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 32), std('#2a2e38', 0.3), 9.8, 0.87, 10.2);
  add(new THREE.CylinderGeometry(0.085, 0.095, 0.06, 32), std('#d63a3a', 0.35), 9.8, 0.91, 10.2);
  block(9.8, 10.2, 0.3);
  person('father', 10.45, 10.15, [9.8, 10.2], { gesture: 'point' });
  person('daughter', 9.0, 10.4, [10.45, 10.15], { holo: true });

  // Take the quiz: it is Grandma's birthday, what would you do?
  person('father', -1.9, 10.2, [1.5, 7], { gesture: 'wave', side: 'L' });
  person('mother', -0.9, 10.5, [1.5, 7]);
  person('son', -0.1, 10.0, [1.5, 7], { gesture: 'wave' });
  table(-1.4, 8.6, 0.35, 0.7);
  makeCake(scene, -1.4, 0.72, 8.6);
  person('grand_mere', -2.2, 8.9, [1.5, 7]);
}
