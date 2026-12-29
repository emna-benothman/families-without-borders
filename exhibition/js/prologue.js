// The opening: Grandma first, then a memory of the goodbye at the airport.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { canvasTex } from './materials.js';

const A = new THREE.Vector3(8, 0, -30);                 // the memory is staged away from the house
const v = (x, y, z) => new THREE.Vector3(x, y, z);

export const SHOTS = [
  { eye: v(8.05, 1.42, 0.12), to: v(7.8, 1.36, 0.02), look: v(7.1, 1.1, -0.35),
    title: 'Prologue · Meet Grandma', text: 'This is Grandma. Tonight is her birthday. She has set the table, lit the candles and kept one chair exactly where it always was.' },
  { eye: v(8.3, 1.85, 1.5), to: v(8.15, 1.65, 1.05), look: v(7.75, 0.85, -0.75),
    title: 'The chair', text: 'She still pours one glass of tea too many. Some habits do not know that someone has left.' },
  { eye: v(8.3, 1.65, -26.9), to: v(8.2, 1.55, -27.7), look: v(8, 1.05, -31.2), memory: true,
    title: 'A memory · The airport', text: 'The morning she left: one suitcase, a boarding call, and a family trying to be cheerful. Her father checked her ticket twice. Her little brother waved long before it was time.' },
  { eye: v(8.55, 1.55, -29.2), to: v(8.5, 1.5, -29.65), look: v(8.4, 1.25, -31), memory: true,
    title: 'The goodbye', text: 'Grandma held her a little longer and asked her to call when she landed. She did. She still calls. But every call ends, and the chair stays empty.' },
];

// Call before the family is seated: it copies the standing models.
export function buildAirport(scene, models) {
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(A.x + x, y, A.z + z); scene.add(m); return m; };
  const box = (w, h, d, mat, x, y, z) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const picture = (w, h, px, py, draw, x, y, z) => add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(px, py, draw), toneMapped: false }), x, y, z);

  add(new THREE.PlaneGeometry(12, 10), std('#c9ccd1', { roughness: 0.25, metalness: 0.2 }), 0, 0, 0).rotation.x = -Math.PI / 2;
  box(12, 4.2, 0.2, std('#d9dde2'), 0, 2.1, -4.1);
  for (const s of [-1, 1]) box(0.2, 4.2, 10, std('#cfd3d9'), s * 6, 2.1, 0);
  // the departure window: evening sky, runway and a waiting plane
  picture(9, 2.5, 1024, 300, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#5d7fb8'); sky.addColorStop(0.7, '#f4b27a'); sky.addColorStop(1, '#f8d9a8');
    g.fillStyle = sky; g.fillRect(0, 0, w, h); g.fillStyle = '#6d6f78'; g.fillRect(0, h - 55, w, 55);
    g.fillStyle = '#f2e9b0'; for (let x = 0; x < w; x += 70) g.fillRect(x, h - 24, 34, 4);
    g.fillStyle = '#f7f7fa';
    g.beginPath(); g.ellipse(600, 190, 230, 34, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(400, 190); g.lineTo(370, 90); g.lineTo(420, 90); g.lineTo(490, 180); g.fill();
    g.fillStyle = '#c9ccd6'; g.beginPath(); g.moveTo(580, 196); g.lineTo(500, 260); g.lineTo(545, 262); g.lineTo(690, 200); g.fill();
    g.fillStyle = '#2b4a73'; for (let x = 450; x < 780; x += 24) { g.beginPath(); g.arc(x, 184, 5, 0, 7); g.fill(); }
  }, 0, 1.75, -3.98);
  for (let x = -4.5; x <= 4.5; x += 1.5) box(0.06, 2.5, 0.06, std('#4a5058'), x, 1.75, -3.95);
  picture(4.2, 0.7, 1024, 170, (g, w, h) => {
    g.fillStyle = '#0d1726'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
    g.fillStyle = '#ffd35a'; g.font = 'bold 60px monospace'; g.fillText('DEPARTURES', 40, 45);
    g.fillStyle = '#e8eef7'; g.font = '46px monospace'; g.fillText('TUNIS  →  ABROAD     BOARDING', 40, 122);
  }, 0, 3.5, -3.96);
  // rows of seats and queue posts
  const blue = std('#2d5f93'), steel = std('#9aa1aa', { metalness: 0.8, roughness: 0.3 });
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = side * (2.7 + i * 0.6);
    box(0.52, 0.08, 0.5, blue, x, 0.45, -2.6); box(0.52, 0.55, 0.07, blue, x, 0.78, -2.87); box(0.06, 0.42, 0.4, steel, x, 0.21, -2.6);
  }
  for (const x of [1.9, 2.6, 3.3]) { add(new THREE.CylinderGeometry(0.035, 0.035, 0.95), steel, x, 0.48, -0.9); add(new THREE.CylinderGeometry(0.16, 0.16, 0.03), steel, x, 0.015, -0.9); }
  box(1.4, 0.05, 0.02, std('#8c2f24'), 2.6, 0.9, -0.9);
  const light = new THREE.PointLight('#ffd2a0', 8, 9, 1.6); light.position.set(A.x, 3, A.z - 1.5); scene.add(light);

  // the family, standing
  function person(name, x, z, rot, wave) {
    const body = clone(models[name]);
    body.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(body, true).getCenter(new THREE.Vector3());
    body.position.x -= c.x; body.position.z -= c.z;
    if (wave) {
      body.updateMatrixWorld(true);
      for (const [bone, deg] of [['upper_arm', 130], ['forearm', 35]]) {
        const b = body.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(`${bone}.${wave}`));
        const side = Math.sign(body.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(`upper_arm.${wave}`)).getWorldPosition(new THREE.Vector3()).x) || 1;
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(side * deg));
        const parent = b.parent.getWorldQuaternion(new THREE.Quaternion());
        b.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent));
        b.updateMatrixWorld(true);
      }
    }
    const g = new THREE.Group(); g.add(body); g.position.set(A.x + x, 0, A.z + z); g.rotation.y = rot;
    g.traverse((o) => { o.frustumCulled = false; });
    scene.add(g);
  }
  person('daughter', 0.95, -1, -1.0, 'R');
  person('grand_mere', 0.15, -1.05, 1.35);
  person('mother', -0.6, -0.65, 1.3);
  person('father', -1.15, -1.55, 1.15, 'R');
  person('son', -0.35, -1.75, 0.9, 'L');
  const bag = clone(models.suitcase); bag.position.set(A.x + 1.45, 0, A.z - 0.85); scene.add(bag);
}

// Festive strings of bulbs for the birthday rooms.
export function festoons(scene) {
  const colours = ['#ffd27a', '#ff8f6b', '#8fd8ff', '#fff1c9'];
  const bulbs = colours.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  const geo = new THREE.SphereGeometry(0.028, 8, 6), wire = new THREE.LineBasicMaterial({ color: '#2a1a10' });
  for (const [cx, cz] of [[8, 0], [16, 8], [0, 8]]) for (const dz of [-2.4, 2.4]) {
    const points = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      points.push(new THREE.Vector3(cx - 3.8 + u * 7.6, 3.3 - 0.45 * Math.sin(u * Math.PI * 2) ** 2, cz + dz));
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), wire));
    points.forEach((p, i) => { const m = new THREE.Mesh(geo, bulbs[i % 4]); m.position.copy(p).y -= 0.035; scene.add(m); });
  }
}
