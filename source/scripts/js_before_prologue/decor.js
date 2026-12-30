// Furnishings and soft lighting tricks. None of these has a GLB model.
import * as THREE from 'three';
import { canvasTex, rand } from './materials.js';

const H = Math.PI / 2;

export function createDecor({ scene, M, add, box, collide, onWall }) {
  const flat = (map, extra = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, ...extra });
  const ghost = (m) => { m.raycast = () => {}; return m; };          // never blocks a click

  // ---------- baked-looking soft shadows and light ----------
  const edgeMat = flat(canvasTex(4, 128, (g) => {
    const gr = g.createLinearGradient(0, 128, 0, 0);
    gr.addColorStop(0, 'rgba(35,18,6,.5)'); gr.addColorStop(0.35, 'rgba(35,18,6,.18)'); gr.addColorStop(1, 'rgba(35,18,6,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  }));
  const blobMat = flat(canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    gr.addColorStop(0, 'rgba(25,12,4,.55)'); gr.addColorStop(1, 'rgba(25,12,4,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }));
  const glowTex = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,214,150,.85)'); gr.addColorStop(0.25, 'rgba(255,180,100,.28)'); gr.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  const sunMat = flat(canvasTex(128, 256, (g) => {
    g.filter = 'blur(7px)'; g.fillStyle = 'rgba(255,205,130,.55)';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) g.fillRect(14 + i * 26, 14 + j * 33, 20, 27);
  }), { blending: THREE.AdditiveBlending });

  // A gradient strip whose dark edge sits on the local -y side.
  const strip = (w, h) => ghost(new THREE.Mesh(new THREE.PlaneGeometry(w, h), edgeMat));
  function blob(x, z, w, d, y = 0.014) {
    const m = ghost(new THREE.Mesh(new THREE.PlaneGeometry(w * 1.6, d * 1.6), blobMat));
    add(m, x, y, z).rotation.x = -H;
  }
  function glow(x, y, z, s) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    sp.scale.setScalar(s); add(sp, x, y, z);
  }
  const sunPatch = (x, z, rotZ) => { const m = ghost(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2), sunMat)); add(m, x, 0.02, z).rotation.set(-H, 0, rotZ); };

  // ---------- shapes ----------
  const lathe = (pts, m, x, y, z, parent = scene, seg = 24) =>
    add(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), m), x, y, z, parent);
  const cyl = (rt, rb, h, m, x, y, z, parent, seg = 20) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m), x, y, z, parent);
  const ball = (r, m, x, y, z, parent) => add(new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m), x, y, z, parent);

  function column(x, y, z, parent, h) {                 // slim marble column with a carved capital
    lathe([[0, 0], [0.13, 0], [0.13, 0.1], [0.09, 0.14], [0.1, 0.18], [0.075, 0.22], [0.065, h - 0.3], [0.085, h - 0.27], [0.07, h - 0.23], [0.13, h - 0.08], [0, h - 0.08]], M.stone, x, y, z, parent);
    box(0.29, 0.08, 0.29, M.stone, x, y + h - 0.04, z, parent);
  }

  function pot(x, y, z, s = 1, m = M.terra, parent = scene) {
    lathe([[0, 0], [0.08, 0], [0.14, 0.1], [0.15, 0.2], [0.09, 0.3], [0.07, 0.34], [0.09, 0.36]].map(([a, b]) => [a * s, b * s]), m, x, y, z, parent);
  }

  function jar(x, z, s = 1) {
    const prof = [[0, 0], [0.14, 0], [0.24, 0.18], [0.27, 0.4], [0.2, 0.6], [0.1, 0.68], [0.1, 0.76], [0.14, 0.8], [0.11, 0.8]].map(([a, b]) => [a * s, b * s]);
    lathe(prof, M.terra, x, 0, z, scene, 32);
    for (const h of [0.3, 0.52]) add(new THREE.Mesh(new THREE.TorusGeometry((h > 0.4 ? 0.235 : 0.262) * s, 0.012 * s, 6, 32), M.blue), x, h * s, z).rotation.x = H;
    blob(x, z, 0.55 * s, 0.55 * s); collide(x, z, 0.55 * s, 0.55 * s);
  }

  // Potted plant with long arching leaves; `bloom` adds bougainvillea.
  function plant(x, z, s = 1, bloom = false) {
    lathe([[0, 0], [0.17, 0], [0.25, 0.42], [0.28, 0.45], [0.23, 0.46], [0, 0.42]].map(([a, b]) => [a * s, b * s]), M.blue, x, 0, z);
    const leaf = new THREE.PlaneGeometry(0.11 * s, 0.75 * s, 1, 6);
    const p = leaf.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / (0.75 * s) + 0.5; p.setZ(i, t * t * 0.32 * s); p.setY(i, p.getY(i) + 0.375 * s - t * t * 0.1 * s); }
    leaf.computeVertexNormals();
    for (let i = 0; i < 34; i++) {
      const m = add(new THREE.Mesh(leaf, M.leaf), x, (0.4 + rand() * 0.25) * s, z);
      m.rotation.set(0.1 + rand() * 0.6, rand() * Math.PI * 2, 0, 'YXZ');
    }
    if (bloom) for (let i = 0; i < 40; i++) {
      const a = rand() * 7, r = (0.1 + rand() * 0.3) * s;
      const f = add(new THREE.Mesh(new THREE.CircleGeometry(0.032 * s, 5), M.flower), x + Math.sin(a) * r, (0.75 + rand() * 0.4) * s, z + Math.cos(a) * r);
      f.rotation.set(rand() * 2 - 1, rand() * 6, 0);
    }
    blob(x, z, 0.55 * s, 0.55 * s); collide(x, z, 0.5 * s, 0.5 * s);
  }

  // Sedari: the low cushioned banquette of a Tunisian sitting room. Built against a wall.
  function banquette(x, z, rotY, len) {
    const g = onWall(x, 0, z, rotY);                   // local +z points into the room
    box(len, 0.3, 0.66, M.wood, 0, 0.15, 0.34, g);
    for (let u = -len / 2 + 0.25; u < len / 2; u += 0.5) add(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 16, Math.PI), M.brass), u, 0.1, 0.675, g);
    const pad = (w, h, d, m, px, py, pz) => {
      const c = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.001, 4, 12), m), px, py, pz, g);
      c.rotation.z = H; c.scale.set(h, w / 1.0, d); return c;
    };
    box(len - 0.04, 0.16, 0.62, M.weave, 0, 0.38, 0.34, g);
    const n = Math.round(len / 0.75), w = len / n;
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + w * (i + 0.5);
      const back = box(w - 0.05, 0.42, 0.16, i % 2 ? M.weave : M.terra, u, 0.66, 0.13, g);
      back.rotation.x = -0.14;
      if (i % 2 === 0) { const c = box(0.34, 0.3, 0.12, M.blue, u, 0.6, 0.27, g); c.rotation.set(-0.3, 0, rand() * 0.2 - 0.1); }
    }
    for (const sx of [-1, 1]) pad(0.62, 0.2, 0.2, M.terra, sx * (len / 2 - 0.1), 0.55, 0.36).rotation.set(H, 0, 0);
    const flatWall = Math.abs(Math.sin(rotY)) < 0.5;
    const cx = x + Math.sin(rotY) * 0.34, cz = z + Math.cos(rotY) * 0.34;
    blob(cx, cz, flatWall ? len * 0.8 : 0.75, flatWall ? 0.75 : len * 0.8);
    collide(cx, cz, flatWall ? len : 0.7, flatWall ? 0.7 : len);
  }

  // Copper tray on a folding stand, with small cups.
  function trayTable(x, z) {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const l = cyl(0.015, 0.02, 0.44, M.wood, x + Math.sin(a) * 0.17, 0.21, z + Math.cos(a) * 0.17); l.rotation.set(-Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18); }
    cyl(0.36, 0.36, 0.025, M.brass, x, 0.44, z, scene, 40);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.018, 8, 40), M.brass), x, 0.455, z).rotation.x = H;
    for (let i = 0; i < 4; i++) cyl(0.03, 0.025, 0.07, M.white, x + Math.sin(i * 1.6) * 0.17, 0.49, z + Math.cos(i * 1.6) * 0.17);
    pot(x, 0.452, z, 0.45, M.blue);
    blob(x, z, 0.65, 0.65); collide(x, z, 0.72, 0.72);
  }

  function shelf(x, y, z, rotY, len) {
    const g = onWall(x, y, z, rotY);
    box(len, 0.05, 0.28, M.wood, 0, 0, 0.14, g);
    for (const sx of [-1, 1]) box(0.05, 0.2, 0.2, M.wood, sx * (len / 2 - 0.15), -0.12, 0.1, g);
    let u = -len / 2 + 0.22, i = 0;
    while (u < len / 2 - 0.15) {
      pot(u, 0.025, 0.14, 0.6 + rand() * 0.5, [M.terra, M.blue, M.white, M.brass][i++ % 4], g);
      u += 0.3 + rand() * 0.12;
    }
  }

  function peppers(x, y, z) {                           // strings of drying harissa peppers
    cyl(0.006, 0.006, 0.9, M.iron, x, y - 0.45, z);
    const g = new THREE.ConeGeometry(0.028, 0.17, 7);
    for (let i = 0; i < 34; i++) {
      const m = add(new THREE.Mesh(g, M.pepper), x + rand() * 0.1 - 0.05, y - 0.15 - i * 0.022, z + rand() * 0.1 - 0.05);
      m.rotation.set(Math.PI + rand() - 0.5, 0, rand() * 1.4 - 0.7);
    }
  }

  function cage(x, y, z) {                              // the white-and-blue Sidi Bou Said bird cage
    const g = onWall(x, y, z, 0);
    cyl(0.005, 0.005, 0.5, M.iron, 0, 0.62, 0, g);
    cyl(0.22, 0.22, 0.05, M.blue, 0, -0.2, 0, g);
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; cyl(0.006, 0.006, 0.36, M.white, Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2, g, 6); }
    for (let i = 0; i < 8; i++) { const r = add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.006, 6, 24, Math.PI), M.white), 0, 0.18, 0, g); r.rotation.y = i * Math.PI / 8; }
    for (const h of [-0.02, 0.18]) add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.01, 6, 32), M.blue), 0, h, 0, g).rotation.x = H;
    ball(0.035, M.brass, 0, 0.4, 0, g);
  }

  // Painted pictures in carved frames.
  const scenes = [
    (g, w, h) => {                                       // a Sidi Bou Said lane
      g.fillStyle = '#7fc0e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6fa8'; g.fillRect(0, h * 0.42, w, h * 0.14);
      for (const [x, y, bw, bh] of [[10, 90, 80, 140], [80, 130, 90, 100], [160, 70, 85, 160]]) {
        g.fillStyle = '#f7f4ec'; g.fillRect(x, y, bw, bh); g.beginPath(); g.arc(x + bw / 2, y, bw / 3, Math.PI, 0); g.fill();
        g.fillStyle = '#1d5c99'; g.fillRect(x + bw * 0.35, y + bh - 50, bw * 0.3, 50); g.fillRect(x + bw * 0.2, y + 25, 18, 24); g.fillRect(x + bw * 0.65, y + 25, 18, 24);
      }
      g.fillStyle = '#c2367a'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(150 + rand() * 40, 60 + rand() * 90, 5, 0, 7); g.fill(); }
      g.fillStyle = '#d9c29a'; g.fillRect(0, h - 28, w, 28);
    },
    (g, w, h) => {                                       // the sea at sunset
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f2a65a'); gr.addColorStop(0.55, '#f7d9a0'); gr.addColorStop(0.56, '#2a6f97'); gr.addColorStop(1, '#14415e');
      g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff0c4'; g.beginPath(); g.arc(w * 0.62, h * 0.42, 28, 0, 7); g.fill();
      g.fillStyle = '#f7f4ec'; g.beginPath(); g.moveTo(70, 190); g.lineTo(100, 110); g.lineTo(105, 190); g.fill();
      g.fillStyle = '#5a3a22'; g.fillRect(60, 192, 65, 10);
    },
  ];
  function picture(x, y, z, rotY, which, w = 0.6, h = 0.6) {
    const g = onWall(x, y, z, rotY);
    box(w + 0.1, h + 0.1, 0.04, M.brass, 0, 0, 0.02, g);
    add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, scenes[which]), roughness: 0.7 })), 0, 0, 0.043, g);
  }

  function hanging(x, y, z, rotY, w, h) {               // woven margoum
    const g = onWall(x, y, z, rotY);
    add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.weave), 0, 0, 0.02, g);
    cyl(0.018, 0.018, w + 0.16, M.wood, 0, h / 2 + 0.02, 0.03, g).rotation.z = H;
    for (let u = -w / 2 + 0.03; u < w / 2; u += 0.06) box(0.012, 0.1, 0.008, M.white, u, -h / 2 - 0.05, 0.02, g);
  }

  function sconce(x, y, z, rotY) {                      // pierced brass wall lantern
    const g = onWall(x, y, z, rotY);
    box(0.09, 0.2, 0.02, M.brass, 0, 0, 0.01, g); box(0.03, 0.03, 0.14, M.brass, 0, 0.06, 0.08, g);
    add(new THREE.Mesh(new THREE.OctahedronGeometry(0.085), new THREE.MeshBasicMaterial({ color: '#ffd594' })), 0, -0.04, 0.16, g);
    add(new THREE.Mesh(new THREE.OctahedronGeometry(0.098), new THREE.MeshBasicMaterial({ color: '#6b4a1c', wireframe: true })), 0, -0.04, 0.16, g);
    cyl(0.01, 0.075, 0.07, M.brass, 0, 0.07, 0.16, g, 8);
    glow(x + Math.sin(rotY) * 0.2, y - 0.04, z + Math.cos(rotY) * 0.2, 0.9);
  }

  return { strip, blob, glow, sunPatch, column, pot, jar, plant, banquette, trayTable, shelf, peppers, cage, picture, hanging, sconce };
}
