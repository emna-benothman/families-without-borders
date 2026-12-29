// Between the two homes: the globe flight Tunisia ↔ France and the daughter's Paris apartment.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { canvasTex } from './materials.js';
import { makeHologram } from './holo.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const G = v(0, -100, 0), P = v(0, -200, 0), R = 1.5;          // globe and apartment, far from the house
const smooth = (x) => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const onGlobe = ([lon, lat], r = R) => {
  const a = THREE.MathUtils.degToRad(lon + 180), t = THREE.MathUtils.degToRad(90 - lat);
  return v(-Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)).multiplyScalar(r);
};

// Simplified outlines, [longitude, latitude].
const TUNISIA = [[8.6,36.9],[9.8,37.3],[11.1,37.1],[10.5,36.4],[11,35.6],[10,34.3],[11.1,33.6],[11.5,33.2],[11.5,32.4],[10.2,31.7],[9.5,30.2],[9,32],[7.5,33.8],[8.3,34.7],[8.2,36.5]];
const FRANCE = [[-1.8,43.4],[-1.2,46],[-2.5,47.3],[-4.7,48.4],[-1.6,48.7],[-1.9,49.7],[1.6,50.9],[2.5,51.1],[4.8,50],[8.2,49],[7.5,47.6],[6,46.2],[7,45.9],[7.5,43.8],[5,43.3],[3.1,42.5],[1,42.7]];
const LAND = [
  // Africa with the Middle East
  [[-5.9,35.8],[-2,35.1],[3,36.8],[10,37.3],[11,35],[10,34],[15,32.4],[20,31],[25,31.8],[32,31.3],[34.5,31.5],[36,36],[30,36.5],[27,37],[26,40],[29,41],[36,42],[42,42],[55,40],[60,25],[52,17],[43,13],[35,28],[33,29],[38,18],[43,11.5],[51,12],[40,-3],[40,-15],[33,-26],[27,-34],[18,-34],[12,-17],[9,-1],[9,4],[-8,4.5],[-17,14.7],[-17,21],[-13,28],[-9.8,31],[-6.8,34]],
  // Europe
  [[-9.5,37],[-9,43],[-1.8,43.4],[-1.2,46],[-4.7,48.4],[1.6,50.9],[4,51.5],[8.5,53.5],[8,57],[10.5,57.7],[10,54.5],[14,54],[21,55],[30,60],[24,65],[18,60],[11,59],[5,59],[5,62],[15,69],[28,71],[60,69],[60,46],[40,47],[31,46.5],[28,43],[29,41],[23,40.5],[24,38],[22,36.5],[19.5,42],[13.5,45.7],[12.3,45],[18.5,40],[16,38],[15.6,40],[10,44],[7.5,43.8],[3.1,42.5],[-0.5,39],[-2,36.7],[-5.6,36]],
  [[-5.7,50],[1.4,51.3],[0,53.5],[-2,56],[-3,58.6],[-6,57],[-3,54],[-5,52]],
  [[-10,51.8],[-6,52.2],[-6,55.2],[-10,54]],
  [[12.4,38],[15.6,38.3],[15,36.7]], [[8.2,41],[9.7,41],[9.5,39],[8.4,39]],
];

function earthTexture() {
  return canvasTex(4096, 2048, (c, w, h) => {
    const sea = c.createLinearGradient(0, 0, 0, h); sea.addColorStop(0, '#0b2344'); sea.addColorStop(0.5, '#16477a'); sea.addColorStop(1, '#0b2344');
    c.fillStyle = sea; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(150,200,255,.14)'; c.lineWidth = 2;
    for (let x = 0; x <= w; x += w / 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y <= h; y += h / 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    const poly = (pts, fill, line, lw) => {
      c.beginPath(); pts.forEach(([lo, la], i) => c[i ? 'lineTo' : 'moveTo']((lo + 180) / 360 * w, (90 - la) / 180 * h)); c.closePath();
      c.fillStyle = fill; c.fill(); c.strokeStyle = line; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke();
    };
    for (const p of LAND) poly(p, '#4f7d5a', '#a9d3a0', 3);
    poly(TUNISIA, '#e0483e', '#ffe3c2', 3);
    poly(FRANCE, '#4a86e8', '#e6f0ff', 3);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '600 16px sans-serif';
    for (const [t, lo, la] of [['TUNISIA', 9.4, 34.3], ['FRANCE', 2.4, 46.4]]) c.fillText(t, (lo + 180) / 360 * w, (90 - la) / 180 * h);
  });
}

// Paris at dusk, seen through her window.
function skylineTexture() {
  return canvasTex(1024, 640, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#1c2b55'); sky.addColorStop(0.65, '#8d6f9c'); sky.addColorStop(1, '#e79a78');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = '#141a30';
    c.beginPath(); c.moveTo(620, 560); c.quadraticCurveTo(695, 430, 710, 90); c.lineTo(718, 90); c.quadraticCurveTo(733, 430, 808, 560); c.lineTo(766, 560); c.quadraticCurveTo(714, 450, 662, 560); c.fill();
    c.fillRect(678, 390, 72, 10); c.fillRect(695, 260, 38, 8);
    for (let i = 0, x = 0; x < w; i++) {
      const bw = 60 + (i * 37) % 55, top = 455 + (i * 53) % 90;
      c.fillStyle = '#10152a'; c.fillRect(x, top, bw, h - top);
      c.beginPath(); c.moveTo(x, top); c.lineTo(x + 10, top - 22); c.lineTo(x + bw - 10, top - 22); c.lineTo(x + bw, top); c.fill();
      c.fillStyle = '#ffd48a';
      for (let wx = x + 9; wx < x + bw - 10; wx += 17) for (let wy = top + 14; wy < h - 12; wy += 24) if ((wx * 7 + wy * 3) % 5 < 2) c.fillRect(wx, wy, 6, 10);
      x += bw + 4;
    }
  });
}

export function buildAbroad(scene, models) {
  const root = new THREE.Group(); scene.add(root);
  const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const std = (color, roughness = 0.8, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const lit = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, toneMapped: false });
  const box = (w, h, d, mat, x, y, z) => mesh(root, new THREE.BoxGeometry(w, h, d), mat, P.x + x, P.y + y, P.z + z);

  // ---- globe ----
  const globe = new THREE.Group(); globe.position.copy(G); root.add(globe);
  mesh(globe, new THREE.SphereGeometry(R, 96, 64), new THREE.MeshBasicMaterial({ map: earthTexture(), toneMapped: false }));
  mesh(globe, new THREE.SphereGeometry(R * 1.035, 64, 48), new THREE.MeshBasicMaterial({ color: '#5fc4ff', side: THREE.BackSide, transparent: true, opacity: 0.22 }));
  const tunis = [10.18, 36.8], paris = [2.35, 48.86];
  const a = onGlobe(tunis).normalize(), b = onGlobe(paris).normalize();
  const along = (s) => a.clone().lerp(b, s).normalize();
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => along(i / 32).multiplyScalar(R + 0.004 + 0.07 * Math.sin(Math.PI * i / 32))));
  const arc = mesh(globe, new THREE.TubeGeometry(curve, 128, 0.0035, 8), lit('#8fe3ff'));
  for (const d of [a, b]) mesh(globe, new THREE.SphereGeometry(0.009, 16, 12), lit('#ffffff')).position.copy(d).multiplyScalar(R + 0.006);
  const pulse = mesh(globe, new THREE.SphereGeometry(0.011, 16, 12), lit('#ffffff'));
  const stars = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 700 }, (_, i) => new THREE.Vector3().setFromSphericalCoords(12 + (i % 7), Math.acos(1 - 2 * ((i * 0.618) % 1)), i * 2.4)));
  globe.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: '#cfe2ff', size: 0.05 })));

  // Start over one country, pull back to see the planet, dive into the other.
  const flight = (back) => (k) => {
    const s = smooth((k - 0.25) / 0.5), t = back ? 1 - s : s;
    const eye = along(t).multiplyScalar(R + 0.55 + 2.3 * Math.sin(Math.PI * smooth(k)) ** 2).add(G);
    const drawn = Math.floor(128 * smooth((k - 0.2) / 0.5)) * 48;
    arc.geometry.setDrawRange(back ? arc.geometry.index.count - drawn : 0, drawn);
    return { eye, look: G };
  };

  // ---- apartment ----
  const wall = std('#d9dde3'), dark = std('#2b3140', 0.5), wood = std('#c7a57e', 0.6), sofa = std('#4a6a86', 0.95);
  box(5, 0.1, 4.6, wood, 0, -0.05, 0.3);
  box(5, 0.5, 0.1, wall, 0, 0.25, -2); box(5, 0.5, 0.1, wall, 0, 2.75, -2);
  box(0.7, 2, 0.1, wall, -2.15, 1.5, -2); box(0.7, 2, 0.1, wall, 2.15, 1.5, -2);
  box(0.1, 3, 4.6, wall, -2.5, 1.5, 0.3); box(0.1, 3, 4.6, wall, 2.5, 1.5, 0.3);
  mesh(root, new THREE.PlaneGeometry(4.2, 2.3), new THREE.MeshBasicMaterial({ map: skylineTexture(), toneMapped: false }), P.x, P.y + 1.5, P.z - 2.12);
  for (const x of [-1.8, -0.6, 0.6, 1.8]) box(0.04, 2, 0.05, dark, x, 1.5, -1.97);
  box(1.9, 0.4, 0.8, sofa, -1.3, 0.25, -1.4); box(1.9, 0.55, 0.22, sofa, -1.3, 0.6, -1.72);
  box(1.2, 0.05, 0.7, dark, 0.35, 0.72, -0.35);
  for (const x of [-0.2, 0.9]) for (const z of [-0.65, -0.05]) box(0.05, 0.7, 0.05, dark, x, 0.35, z);
  box(0.03, 1.6, 0.03, dark, 1.9, 0.8, -1.5); mesh(root, new THREE.ConeGeometry(0.22, 0.25, 24, 1, true), lit('#ffe2b0'), P.x + 1.9, P.y + 1.7, P.z - 1.5);
  mesh(root, new THREE.CylinderGeometry(0.04, 0.03, 0.1, 16), std('#e9e4da', 0.3), P.x + 0.75, P.y + 0.8, P.z - 0.2);
  for (const [x, y, z, color, i] of [[1.6, 1.9, -0.9, '#ffc98a', 5], [-1.2, 2.3, 1.2, '#a9c8ff', 6]]) {
    const l = new THREE.PointLight(color, i, 6, 2); l.position.set(P.x + x, P.y + y, P.z + z); root.add(l);
  }
  const put = (name, x, y, z, ry = 0, scale = 1) => {
    const body = clone(models[name]); body.scale.multiplyScalar(scale); body.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(body, true).getCenter(new THREE.Vector3());
    body.position.x -= c.x; body.position.z -= c.z;
    const g = new THREE.Group(); g.add(body); g.position.set(P.x + x, P.y + y, P.z + z); g.rotation.y = ry; root.add(g);
    g.traverse((o) => { o.frustumCulled = false; });
    return g;
  };
  put('daughter', -0.55, 0, -0.15, 1.2);
  put('holographic_projector', 0.35, 0.745, -0.35);
  const gran = put('grand_mere', 0.35, 0.86, -0.35, -0.6, 0.3); makeHologram(gran);

  // the scan ring that reads her, and the points of light that leave for home
  const ring = mesh(root, new THREE.TorusGeometry(0.42, 0.008, 8, 64), lit('#8fe3ff'), P.x - 0.55, P.y, P.z - 0.15); ring.rotation.x = Math.PI / 2;
  const n = 90, bits = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const stream = new THREE.Points(bits, new THREE.PointsMaterial({ color: '#8fe3ff', size: 0.028, toneMapped: false })); stream.frustumCulled = false; root.add(stream);
  const path = new THREE.QuadraticBezierCurve3(v(-0.45, 1.2, -0.15).add(P), v(0.2, 0.75, -0.2).add(P), v(1.5, 2.3, -1.95).add(P));

  const only = (r, s, g) => () => { ring.visible = r; stream.visible = s; gran.visible = g; };
  const chapter = 'From one home to the other';
  const shot = (o) => ({ station: 1, chapter, enter: only(false, false, false), ...o });
  const trip = (back, o) => shot({ frame: flight(back), seconds: 9, ...flight(back)(0), ...o });

  const shots = [
    trip(false, { place: 'Tunis → Paris', title: 'So far from home', text: 'From Grandma’s table in Tunisia to her granddaughter’s new life in France.' }),
    shot({ place: 'Her apartment, Paris', eye: v(0.5, 1.55, 2.5).add(P), to: v(0.25, 1.45, 1.9).add(P), look: v(0, 1.05, -0.5).add(P),
      title: 'Her apartment', text: 'A new city, a new language, a flat of her own. On the table sits the same kind of projector as the one at home.', enter: only(false, false, true) }),
    shot({ place: 'How it works · 1 of 4', eye: v(0.5, 1.45, 1.5).add(P), to: v(0.3, 1.35, 1.2).add(P), look: v(-0.45, 0.95, -0.2).add(P),
      title: '1 · Capture', text: 'Cameras and depth sensors read her shape, face and movements, many times every second.', enter: only(true, false, false) }),
    shot({ place: 'How it works · 2 of 4', eye: v(-0.2, 1.6, 1.9).add(P), to: v(0, 1.55, 1.55).add(P), look: v(0.45, 1.25, -0.8).add(P),
      title: '2 · Send', text: 'The picture becomes data: compressed, encrypted and sent across the network.', enter: only(false, true, false) }),
    trip(true, { place: 'How it works · 3 of 4', title: '3 · Travel', text: 'In a fraction of a second it crosses the Mediterranean. Next, step 4: she appears at the family table.' }),
  ];

  return {
    shots,
    update(t) {
      pulse.position.copy(curve.getPoint(1 - (t * 0.5) % 1));
      ring.position.y = P.y + 0.85 + 0.8 * Math.sin(t * 1.6);
      for (let i = 0; i < n; i++) {
        const p = path.getPoint((i / n + t * 0.3) % 1);
        bits.attributes.position.setXYZ(i, p.x + Math.sin(i * 12.9) * 0.04, p.y + Math.sin(i * 7.7) * 0.04, p.z + Math.cos(i * 5.3) * 0.04);
      }
      bits.attributes.position.needsUpdate = true;
    },
  };
}
