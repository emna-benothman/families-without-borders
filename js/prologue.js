// The opening: Grandma first, then a memory of the goodbye at the airport.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { canvasTex } from './materials.js';

const A = new THREE.Vector3(8, 0, -30);                 // the memory is staged away from the house
const v = (x, y, z) => new THREE.Vector3(x, y, z);

export const SHOTS = [
  { eye: v(8.05, 1.42, 0.12), to: v(7.8, 1.36, 0.02), look: v(7.1, 1.1, -0.35),
    title: 'Meet Grandma', text: 'Tonight is her birthday in Tunisia. She has set the table and lit the candles for the whole family.' },
  { eye: v(8.3, 1.85, 1.5), to: v(8.15, 1.65, 1.05), look: v(7.75, 0.85, -0.75),
    title: 'One empty chair', text: 'She still pours one glass too many, for the granddaughter who moved to France.' },
  { eye: v(8.3, 1.65, -26.9), to: v(8.2, 1.55, -27.7), look: v(8, 1.05, -31.2), memory: true,
    title: 'A memory · The airport', text: 'The day she left: one suitcase, a boarding call, and a family trying to smile.' },
];

// Call before the family is seated: it copies the standing models.
export function buildAirport(scene, models) {
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(A.x + x, y, A.z + z); scene.add(m); return m; };
  const box = (w, h, d, mat, x, y, z) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const picture = (w, h, px, py, draw, x, y, z) => add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(px, py, draw), toneMapped: false }), x, y, z);

  add(new THREE.PlaneGeometry(12, 10), std('#6f7580', { roughness: 0.22, metalness: 0.35 }), 0, 0, 0).rotation.x = -Math.PI / 2;
  box(12, 4.2, 0.2, std('#3c4658'), 0, 2.1, -4.1);
  for (const s of [-1, 1]) box(0.2, 4.2, 10, std('#465166'), s * 6, 2.1, 0);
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
  // warm key, cool fill and a sunset rim from the window, so faces and folds have shape
  for (const [color, power, x, y, z] of [['#ffdcb4', 14, -2.2, 2.7, 1.2], ['#9fc0ff', 7, 2.8, 1.9, 0.8], ['#ff9a5c', 16, 0.2, 2.4, -3]]) {
    const light = new THREE.PointLight(color, power, 10, 1.7); light.position.set(A.x + x, y, A.z + z); scene.add(light);
  }
  // columns, ceiling light strips and their glow on the polished floor
  const strip = new THREE.MeshBasicMaterial({ color: '#ffe9c8', toneMapped: false });
  for (const x of [-4.9, 4.9]) { add(new THREE.CylinderGeometry(0.17, 0.17, 4.2, 32), std('#cdd3de', { metalness: 0.6, roughness: 0.3 }), x, 2.1, -2.2); }
  for (const x of [-3, 0, 3]) box(1.5, 0.04, 0.12, strip, x, 3.95, -2);
  const soft = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const shade = new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false });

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
    add(new THREE.PlaneGeometry(0.85, 0.85), shade, x, 0.004, z).rotation.x = -Math.PI / 2;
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
