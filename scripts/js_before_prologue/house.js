// Architecture only. Exhibit objects are temporary placeholders until Stage 2 loads the GLB files.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex as tex, createMaterials, rand } from './materials.js';
import { createDecor } from './decor.js';
import { KAHOOT_LINK, PANELS } from './content.js';

export const ROOM = 8, HEIGHT = 3.6, DOOR_W = 2.2;
const T = 0.26;                                   // wall thickness

// Serpentine route: 01 → 02 → 03 along the top, then 04 → 05 → 06 back along the bottom.
export const STATIONS = [
  { name: 'The Entrance: Families Apart',     c: [0, 0],  eye: [-2.9, 1.3],   look: [1.2, -1.2] },
  { name: 'The Family Room: Together Again',  c: [8, 0],  eye: [0.12, 2.35],  look: [0, -0.8], lookY: 0.9 },
  { name: 'How It Works',                     c: [16, 0], eye: [-2.4, 1.6],   look: [0.8, -1.0] },
  { name: "Grandma's Couscous",               c: [16, 8], eye: [-2.7, -2.0],  look: [1.0, 0.5] },
  { name: 'Benefits, Risks & Limitations',    c: [8, 8],  eye: [3.4, 0],      look: [-1.0, 0] },
  { name: 'Interactive Quiz',                 c: [0, 8],  eye: [2.4, -1.6],   look: [-1.6, 0.8] },
];

export function buildHouse(scene) {
  const colliders = [], clickables = [], cards = [];

  const M = createMaterials();
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const { plaster, blue, terra, wood, brass } = M;
  const scaleUV = (geo, u, v) => { const a = geo.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return geo; };

  const add = (mesh, x, y, z, parent = scene) => { mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
  const box = (w, h, d, m, x, y, z, parent) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, parent);
  const collide = (x, z, w, d) => colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });

  const onWall = (x, y, z, rotY) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; scene.add(g); return g; };
  const D = createDecor({ scene, M, add, box, collide, onWall });

  // ---------- floor & ceiling ----------
  for (const s of STATIONS) {
    const [cx, cz] = s.c;
    add(new THREE.Mesh(scaleUV(new THREE.PlaneGeometry(ROOM, ROOM), 4, 4), M.floor), cx, 0, cz).rotation.x = -Math.PI / 2;
    add(new THREE.Mesh(new THREE.PlaneGeometry(ROOM, ROOM), M.planks), cx, HEIGHT, cz).rotation.x = Math.PI / 2;
    for (let i = -3; i <= 3; i += 1.5) box(ROOM, 0.18, 0.18, wood, cx, HEIGHT - 0.09, cz + i);
    for (const i of [-2, 2]) box(0.12, 0.1, ROOM, wood, cx + i, HEIGHT - 0.05, cz);
  }

  // ---------- walls (length along local x), optionally with an arched doorway ----------
  const springY = 1.95, R = DOOR_W / 2;
  function wall(x, z, rotY, door) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
    const L = ROOM / 2;
    const s = new THREE.Shape();
    s.moveTo(-L, 0);
    if (door) { s.lineTo(-R, 0); s.lineTo(-R, springY); s.absarc(0, springY, R, Math.PI, 0, true); s.lineTo(R, 0); }
    s.lineTo(L, 0); s.lineTo(L, HEIGHT); s.lineTo(-L, HEIGHT); s.closePath();
    add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 24 }), plaster), 0, 0, -T / 2, g);

    // tiled dado on both faces
    const segs = door ? [[-L, -R - 0.18], [R + 0.18, L]] : [[-L, L]];
    for (const [a, b] of segs) {
      const len = b - a, m = (a + b) / 2;
      for (const side of [1, -1]) {
        const face = new THREE.Group(); face.position.set(m, 0, side * T / 2); face.rotation.y = side < 0 ? Math.PI : 0; g.add(face);
        add(new THREE.Mesh(scaleUV(new THREE.PlaneGeometry(len, 0.9), len / 0.3, 3), M.tile), 0, 0.51, 0.006, face);
        box(len, 0.06, 0.05, blue, 0, 0.99, 0.02, face);
        box(len, 0.07, 0.03, M.stone, 0, 0.035, 0.015, face);                   // skirting
        box(len, 0.09, 0.09, M.white, 0, HEIGHT - 0.22, 0.04, face);            // cornice
        box(len, 0.035, 0.05, blue, 0, HEIGHT - 0.285, 0.022, face);
        add(D.strip(len, 0.45), 0, 0.225, 0.028, face);
        add(D.strip(len, 0.7), 0, HEIGHT - 0.35, 0.095, face).rotation.z = Math.PI;
        const f = D.strip(len, 0.55); add(f, 0, 0.012, 0.27, face).rotation.x = -Math.PI / 2;
      }
    }
    // shaded corners
    for (const [u, turn] of [[-L + 0.25, -Math.PI / 2], [L - 0.25, Math.PI / 2]]) for (const side of [1, -1]) {
      const face = new THREE.Group(); face.position.set(u, HEIGHT / 2, side * (T / 2 + 0.03)); face.rotation.y = side < 0 ? Math.PI : 0; g.add(face);
      add(D.strip(HEIGHT, 0.5), 0, 0, 0, face).rotation.z = side < 0 ? -turn : turn;
    }
    if (door) {
      for (const side of [1, -1]) for (const sx of [-1, 1]) D.column(sx * (R + 0.14), 0, side * (T / 2 + 0.11), g, springY);
      // alternating terracotta / stone voussoirs, on both faces
      const n = 13;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI;
        const v = new THREE.Shape();
        v.absarc(0, 0, R + 0.24, a0, a1, false); v.absarc(0, 0, R, a1, a0, true);
        add(new THREE.Mesh(new THREE.ExtrudeGeometry(v, { depth: T + 0.06, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }), i % 2 ? M.stone : terra), 0, springY, -T / 2 - 0.03, g);
      }
      for (const sx of [-1, 1]) {
        box(0.2, springY, T + 0.07, M.stone, sx * (R + 0.1), springY / 2, 0, g);
        box(0.3, 0.12, T + 0.12, blue, sx * (R + 0.12), springY, 0, g);
      }
    }
    // colliders (walls are axis-aligned)
    const flat = Math.abs(Math.sin(rotY)) < 0.5;
    for (const [a, b] of door ? [[-L, -R], [R, L]] : [[-L, L]]) {
      const m = (a + b) / 2, len = b - a;
      if (flat) collide(x + m, z, len, T); else collide(x, z - m * Math.sin(rotY), T, len);
    }
    return g;
  }
  const H = Math.PI / 2;
  for (const x of [0, 8, 16]) { wall(x, -4, 0); wall(x, 12, 0); }
  wall(0, 4, 0); wall(8, 4, 0); wall(16, 4, 0, true);
  wall(4, 0, H, true); wall(12, 0, H, true); wall(12, 8, H, true); wall(4, 8, H, true);
  wall(-4, 0, H); wall(-4, 8, H); wall(20, 0, H); wall(20, 8, H);

  // ---------- decoration (no GLB exists for these) ----------
  const inset = T / 2 + 0.02;

  function window_(x, z, rotY) {
    const g = onWall(x, 2.05, z, rotY);
    const view = (arch) => tex(256, arch ? 128 : 320, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, arch ? '#4f97d4' : '#8cc4ea'); gr.addColorStop(1, arch ? '#8cc4ea' : '#ffe6c0'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      if (arch) return;
      c.fillStyle = '#2a7aa8'; c.fillRect(0, 170, w, 60);                      // sea
      c.fillStyle = '#8fa6b8'; c.beginPath(); c.moveTo(0, 172); c.quadraticCurveTo(90, 118, 200, 172); c.fill();
      for (let i = 0; i < 16; i++) {                                             // white houses with blue doors
        const hx = rand() * w - 20, hy = 205 + rand() * 70, hw = 34 + rand() * 40;
        c.fillStyle = '#f8f5ee'; c.fillRect(hx, hy, hw, 90); c.beginPath(); c.arc(hx + hw / 2, hy, hw / 4, Math.PI, 0); c.fill();
        c.fillStyle = '#1d5c99'; c.fillRect(hx + hw / 2 - 5, hy + 14, 10, 18);
      }
      for (let i = 0; i < 140; i++) { c.fillStyle = i % 3 ? '#3f6b32' : '#c2367a'; c.beginPath(); c.arc(rand() * 90, 250 + rand() * 70, 6, 0, 7); c.fill(); }
    });
    add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1.2), new THREE.MeshBasicMaterial({ map: view(false) })), 0, 0, 0.005, g);
    add(new THREE.Mesh(new THREE.CircleGeometry(0.5, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ map: view(true) })), 0, 0.6, 0.005, g);
    D.glow(x + Math.sin(rotY) * 0.25, 2.2, z + Math.cos(rotY) * 0.25, 1.9);
    D.sunPatch(x + Math.sin(rotY) * 1.55, z + Math.cos(rotY) * 1.55, rotY);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.05, 8, 24, Math.PI), blue), 0, 0.6, 0.03, g);
    for (let i = -2; i <= 2; i++) box(0.03, 1.2, 0.04, blue, i * 0.2, 0, 0.03, g);
    for (let j = -2; j <= 3; j++) box(1, 0.03, 0.04, blue, 0, j * 0.22 - 0.06, 0.03, g);
    for (const sx of [-1, 1]) {                       // open blue shutters
      const sh = box(0.48, 1.2, 0.05, blue, sx * 0.79, 0, 0.05, g);
      for (let k = 0; k < 9; k++) box(0.36, 0.035, 0.02, M.blueLight, 0, -0.48 + k * 0.12, 0.035, sh).rotation.x = 0.5;
    }
    box(1.25, 0.08, 0.18, M.stone, 0, -0.66, 0.08, g);
  }
  function plate(x, y, z, rotY, r = 0.22) {
    const t = tex(128, 128, (g) => {
      g.fillStyle = '#f4efe2'; g.fillRect(0, 0, 128, 128);
      for (const [rr, col] of [[60, '#1d5c99'], [50, '#f4efe2'], [40, '#e3b23c'], [30, '#f4efe2']]) { g.fillStyle = col; g.beginPath(); g.arc(64, 64, rr, 0, 7); g.fill(); }
      g.fillStyle = '#2e7d6b';
      for (let i = 0; i < 8; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.beginPath(); g.ellipse(0, -17, 7, 15, 0, 0, 7); g.fill(); g.restore(); }
    });
    const p = add(new THREE.Mesh(new THREE.CircleGeometry(r, 32), std('#ffffff', { map: t, roughness: 0.3 })), 0, 0, 0, onWall(x, y, z, rotY));
    add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 8, 32), terra), 0, 0, 0, p);
  }
  const jar = D.jar;
  function rug(x, z, w, d, rotY = 0) {
    const t = tex(256, 384, (g) => {
      g.fillStyle = '#8c2f24'; g.fillRect(0, 0, 256, 384);
      [['#e3b23c', 14], ['#f1e6cf', 26], ['#1d4f80', 36]].forEach(([c, m]) => { g.strokeStyle = c; g.lineWidth = 8; g.strokeRect(m, m, 256 - 2 * m, 384 - 2 * m); });
      for (let i = 0; i < 3; i++) for (const [s, c] of [[52, '#f1e6cf'], [36, '#1d4f80'], [18, '#e3b23c']]) {
        const y = 100 + i * 92; g.fillStyle = c; g.beginPath(); g.moveTo(128, y - s); g.lineTo(128 + s, y); g.lineTo(128, y + s); g.lineTo(128 - s, y); g.fill();
      }
    });
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, d), std('#ffffff', { map: t, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 })), x, 0.022, z);
    m.rotation.set(-H, 0, rotY);
  }
  function lantern(x, z) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6), wood), x, HEIGHT - 0.3, z);
    add(new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: '#ffd28a' })), x, HEIGHT - 0.75, z);
    add(new THREE.Mesh(new THREE.OctahedronGeometry(0.19), new THREE.MeshBasicMaterial({ color: '#7a5520', wireframe: true })), x, HEIGHT - 0.75, z);
    add(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.14, 8), brass), x, HEIGHT - 0.55, z);
    add(new THREE.PointLight('#ffc48a', 11, 11, 1.6), x, HEIGHT - 0.9, z);
    D.glow(x, HEIGHT - 0.75, z, 1.5);
  }

  // ---------- signs, panel frames, placeholders ----------
  function textPlane(w, h, lines, { bg = '#f7f1e3', fg = '#25303f', edge = '#1d5c99' } = {}) {
    const px = 360;
    const t = tex(Math.round(w * px), Math.round(h * px), (g, W, Hh) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
      g.strokeStyle = edge; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, Hh - 14);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lh = Hh / (lines.length + 1);
      lines.forEach((l, i) => {
        let size = Math.min(lh * (i ? 0.55 : 0.7), 90);
        g.font = `${size}px Georgia, serif`;
        const wide = g.measureText(l).width;
        if (wide > W - 60) g.font = `${size * (W - 60) / wide}px Georgia, serif`;
        g.fillText(l, W / 2, lh * (i + 1));
      });
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  }
  const sign = (i, x, z, rotY) => add(textPlane(2.4, 0.55, [`0${i + 1}`, STATIONS[i].name], { bg: '#1d4f80', fg: '#fbf6ec', edge: '#e3b23c' }), 0, 0, 0, onWall(x, 3.05, z, rotY));
  function panel(title, x, z, rotY, w = 1.3, h = 0.95) {
    if (title !== 'QR code') { w = Math.max(w, 1.75); h = Math.max(h, 1.3); } else { w = h = 1.1; }
    const g = onWall(x, 1.76, z, rotY);
    box(w + 0.1, h + 0.1, 0.04, wood, 0, 0, 0, g);
    const p = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: panelArt(title, w, h), toneMapped: false })), 0, 0, 0.025, g);
    p.userData.info = { title, text: PANELS[title] };
    if (title === 'Take the quiz' || title === 'QR code') p.userData.action = 'quiz';
    clickables.push(p);
    const normal = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY));
    const station = STATIONS.findIndex((s) => Math.abs(x - s.c[0]) < ROOM / 2 && Math.abs(z - s.c[1]) < ROOM / 2);
    cards.push({ station, title, w, h, normal, centre: new THREE.Vector3(x, 1.76, z).addScaledVector(normal, 0.03) });
  }
  // Title, then body text wrapped and sized to fit.
  function panelArt(title, w, h) {
    const px = 440;
    const t = tex(Math.round(w * px), Math.round(h * px), (g, W, H) => {
      g.fillStyle = '#f8f3e6'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#1d5c99'; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14);
      g.textAlign = 'center'; g.textBaseline = 'top';
      if (title === 'QR code') { drawQR(g, W, H, () => { t.needsUpdate = true; }); return; }
      let top = 34, body = PANELS[title];
      if (title === '1.815 million abroad') {
        g.fillStyle = '#a4431f'; g.font = `bold ${W * 0.135}px Georgia, serif`; g.fillText('1.815 million', W / 2, top);
        top += W * 0.17;
      } else {
        g.fillStyle = '#9b4a28'; g.font = 'bold 52px Georgia, serif'; g.fillText(title, W / 2, top, W - 70);
        top += 84;
      }
      g.fillStyle = '#25303f';
      for (let size = 44; size > 20; size -= 2) {
        g.font = `${size}px Georgia, serif`;
        const lines = [''];
        for (const word of body.split(' ')) {
          const tryLine = `${lines[lines.length - 1]} ${word}`.trim();
          if (g.measureText(tryLine).width > W - 80) lines.push(word); else lines[lines.length - 1] = tryLine;
        }
        if (top + lines.length * size * 1.32 <= H - 24) {
          lines.forEach((l, i) => g.fillText(l, W / 2, top + i * size * 1.32));
          break;
        }
      }
    });
    return t;
  }
  // QR code for the quiz; a labelled empty frame until a real link is set.
  function drawQR(g, W, H, done) {
    g.fillStyle = '#25303f';
    if (!/^https?:\/\//.test(KAHOOT_LINK)) {
      g.setLineDash([18, 14]); g.strokeRect(70, 70, W - 140, H - 140); g.setLineDash([]);
      g.font = '40px Georgia, serif';
      ['QR code', 'appears when', '[KAHOOT_LINK]', 'is added'].forEach((l, i) => g.fillText(l, W / 2, H * 0.28 + i * 58));
      return;
    }
    import('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm').then(({ default: qrcode }) => {
      const qr = qrcode(0, 'M'); qr.addData(KAHOOT_LINK); qr.make();
      const n = qr.getModuleCount(), cell = Math.floor((W - 80) / n), off = (W - cell * n) / 2;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) g.fillRect(off + c * cell, off + r * cell, cell, cell);
      done();
    });
  }

  // Where each GLB goes (models.js loads them). w and d size the floor shadow and collider.
  const slots = [];
  function slot(file, label, text, x, y, z, { w = 0, d = 0, rot = 0, scale, seated = false, holo = false, solid = true } = {}) {
    slots.push({ file, label, text, x, y, z, rot, scale, seated, holo });
    if (y === 0 && w) { D.blob(x, z, w, d, 0.03); if (solid) collide(x, z, w, d); }
  }

  const family = [
    ['daughter', 'The daughter', 'She lives abroad. In 2050 her hologram takes her own chair at the family table.'],
    ['grand_mere', 'The grandmother', 'Tonight is her birthday. She wants everyone around one table.'],
    ['father', 'The father', 'He misses the everyday moments as much as the big celebrations.'],
    ['mother', 'The mother', 'Video calls let her see her daughter, but not sit beside her.'],
    ['son', 'The younger brother', 'He wants to show his sister what he did today.'],
  ];
  function diningSet(cx, cz, withFamily) {
    slot('table', 'The family table', 'A round wooden table: everyone can see everyone.', cx, 0, cz, { w: 1.4, d: 1.4 });
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + i * (Math.PI * 2 / 5), x = cx + Math.sin(a) * 1.0, z = cz + Math.cos(a) * 1.0, rot = a + Math.PI;
      slot('chair', 'Carved chair', 'A wooden chair with a lattice back.', x, 0, z, { w: 0.42, d: 0.46, rot });
      if (withFamily) slot(...family[i], x, 0, z, { rot, seated: true });
    }
  }

  // The couscous has no GLB, so it is modelled here.
  function couscous(cx, y, cz) {
    const mesh = (g, m, x, h, z) => add(new THREE.Mesh(g, m), cx + x, y + h, cz + z);
    const lathe = (pts, m, x, z) => mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 40), m, x, 0, z);
    const clay = std('#a9512f', { roughness: 0.35, side: THREE.DoubleSide });
    const grain = std('#e8bf5e', { bumpMap: M.stone.bumpMap, bumpScale: 4 });
    lathe([[0, 0], [0.17, 0], [0.29, 0.06], [0.31, 0.075], [0.285, 0.075], [0.16, 0.02], [0, 0.02]], clay, 0, 0);
    const heap = mesh(new THREE.SphereGeometry(0.24, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), grain, 0, 0.035, 0);
    heap.scale.y = 0.45;
    heap.userData.info = { title: "Grandma's couscous", text: 'Semolina steamed over the stew, then shared from one large dish.' };
    clickables.push(heap);
    const top = (r) => 0.035 + 0.108 * Math.sqrt(Math.max(0, 1 - (r / 0.24) ** 2));
    const veg = (g, color, count, r0, r1) => {
      const m = std(color, { roughness: 0.5 });
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rand(), r = r0 + rand() * (r1 - r0);
        mesh(g, m, Math.sin(a) * r, top(r) + 0.008, Math.cos(a) * r).rotation.set(Math.PI / 2 - 0.3, 0, a);
      }
    };
    veg(new THREE.CylinderGeometry(0.014, 0.02, 0.11, 8), '#d96a1c', 6, 0.07, 0.15);     // carrots
    veg(new THREE.CapsuleGeometry(0.017, 0.07, 4, 8), '#4f7a2c', 4, 0.06, 0.14);          // green peppers
    veg(new THREE.SphereGeometry(0.014, 8, 6), '#d9a85a', 34, 0.02, 0.2);                 // chickpeas
    veg(new THREE.SphereGeometry(0.042, 10, 8), '#7a3b22', 3, 0.01, 0.07);                // meat
    for (let i = 0; i < 5; i++) {                                                        // one bowl and spoon each
      const a = Math.PI + i * (Math.PI * 2 / 5), x = Math.sin(a) * 0.52, z = Math.cos(a) * 0.52;
      lathe([[0, 0], [0.045, 0], [0.085, 0.05], [0.074, 0.05], [0.04, 0.012], [0, 0.012]], M.white, x, z);
      mesh(new THREE.TorusGeometry(0.084, 0.004, 6, 32), M.blue, x, 0.05, z).rotation.x = H;
      const s = a + 0.26;
      mesh(new THREE.CapsuleGeometry(0.007, 0.12, 4, 8), M.wood, Math.sin(s) * 0.52, 0.008, Math.cos(s) * 0.52).rotation.set(H, 0, -s, 'YXZ');
    }
  }

  // 01 — entrance
  sign(0, -0.3, -4 + inset, 0);
  panel('Living far from home', -1.85, -4 + inset, 0);
  panel('1.815 million abroad', 0.45, -4 + inset, 0, 1.9, 1.15);
  panel('A personal testimony', 4 - inset, -2.55, -H);
  slot('suitcase', 'The suitcase', 'Packed for a new life abroad. Behind every departure, a family stays home.', 1.7, 0, -2.6, { w: 0.34, d: 0.25, rot: 0.5 });
  rug(-0.6, 0, 2.2, 3.4, H);
  jar(-3.3, -3.3); jar(3.3, 3.3, 0.8);
  // blue studded front door, closed behind the visitor
  {
    const g = onWall(-4 + inset, 0, 2.3, H);
    for (const sx of [-0.47, 0.47]) {
      box(0.9, 2.2, 0.07, blue, sx, 1.1, 0.02, g);
      for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++)
        add(new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), M.iron), sx - 0.3 + c * 0.2, 0.25 + r * 0.22, 0.06, g);
      add(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 8, 20), M.iron), sx * 0.3, 1.15, 0.09, g);
    }
    add(new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.09, 8, 32, Math.PI), M.white), 0, 2.2, 0.03, g);
    add(new THREE.Mesh(new THREE.CircleGeometry(0.93, 32, 0, Math.PI), blue), 0, 2.2, 0.02, g);
  }

  // 02 — family room
  sign(1, 8, 4 - inset, Math.PI);
  rug(8, 0, 3.6, 3.6);
  diningSet(8, 0, true);
  slot('holographic_projector', 'Holographic projector', 'It would project the daughter into her empty chair. Fictional technology, set in 2050.', 8, 0.75, -0.3);
  slot('teapot_and_glasses', 'Teapot and tea glasses', 'Tea brings everyone back to the table after a meal.', 8.05, 0.75, 0.14, { rot: 0.4 });
  window_(6.4, -4 + inset, 0); window_(9.6, -4 + inset, 0);
  panel('Together again', 8, 4 - inset, Math.PI);
  plate(8, 2.6, -4 + inset, 0, 0.3); jar(11.2, -3.3);

  // 03 — how it works
  sign(2, 16, -4 + inset, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.85, 40), plaster), 16.6, 0.425, -0.8);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.025, 8, 48), blue), 16.6, 0.85, -0.8).rotation.x = H;
  collide(16.6, -0.8, 1.6, 1.6);
  slot('holographic_projector', 'Projector, enlarged 3×', 'A closer look at the fictional projector: cameras, microphones, speakers and light.', 16.6, 0.85, -0.8, { scale: 3 });
  ['Cameras', 'Microphones'].forEach((n, i) => panel(n, 15 + i * 2.4, -4 + inset, 0));
  ['Speakers', 'Projection system'].forEach((n, i) => panel(n, 20 - inset, -1.4 + i * 2.6, -H));

  // 04 — couscous
  sign(3, 20 - inset, 8, -H);
  rug(16, 8.4, 3.6, 3.6, H);
  diningSet(16, 8.4, false);
  couscous(16, 0.75, 8.4);
  slot('daughter', 'Cooking along from abroad', 'Her hologram joins an ordinary meal, not only the big celebrations.', 14.75, 0, 9.45, { rot: 2.2, holo: true });
  slot('holographic_projector', 'Holographic projector', 'It draws the visiting relative in light. Fictional technology, set in 2050.', 15.68, 0.75, 8.73, { scale: 0.6 });
  slot('grand_mere', 'The grandmother', 'Her couscous recipe is what everyone asks about, even from far away.', 17.5, 0, 10.0, { w: 0.6, d: 0.45, rot: -2.4 });
  window_(14.4, 12 - inset, Math.PI); window_(17.6, 12 - inset, Math.PI);
  panel("Grandma's table", 20 - inset, 8, -H, 1.6, 1.1);
  [6.6, 9.4].forEach((z) => plate(20 - inset, 2.4, z, -H));
  jar(19.3, 11.3); jar(18.6, 11.4, 0.7);

  // 05 — benefits, risks and limitations
  sign(4, 8, 4 + inset, 0);
  ['Privacy', 'Identity verification', 'Cost'].forEach((n, i) => panel(n, 5.8 + i * 2.2, 12 - inset, Math.PI, 1.5, 1.1));
  ['Internet dependency', 'No touch, no taste', 'Technical limits'].forEach((n, i) => panel(n, 5.8 + i * 2.2, 4 + inset, 0, 1.5, 1.1));
  rug(8, 8, 2.2, 4.4, H);

  // 06 — quiz
  sign(5, 0, 4 + inset, 0);
  panel('Take the quiz', -4 + inset, 7.2, H, 1.7, 1.2);
  panel('QR code', -4 + inset, 9.4, H, 0.8, 0.8);
  rug(-0.8, 8.6, 2.4, 3.2, H);
  plate(-1.4, 2.4, 12 - inset, Math.PI); plate(0, 2.55, 12 - inset, Math.PI, 0.3); plate(1.4, 2.4, 12 - inset, Math.PI);
  jar(-3.3, 11.3); jar(3.3, 11.3);

  // ---------- furnishings ----------
  const W = -4 + inset - 0.02, far = (x) => x - inset + 0.02;
  // 01 entrance
  D.banquette(1.2, 4 - inset, Math.PI, 2.6); D.plant(-3.2, -2.2, 1.1, true); D.plant(3.2, -3.2, 0.9);
  D.sconce(-2.9, 2.2, W, 0); D.sconce(2.9, 2.2, W, 0); D.picture(-2.4, 2.1, 4 - inset, Math.PI, 0);
  D.cage(-2.8, 2.5, -2.6); D.hanging(0.4, 2.2, 4 - inset + 0.02, Math.PI, 1.4, 1.1);
  // 02 family salon
  D.banquette(8, 4 - inset, Math.PI, 3.6); D.trayTable(10.9, 2.7); D.plant(4.8, -3.2, 1.15); D.plant(11.2, 3.3, 0.9, true);
  D.picture(5.6, 2.1, 4 - inset, Math.PI, 0); D.picture(10.4, 2.1, 4 - inset, Math.PI, 1);
  D.hanging(4.13, 2.2, -2.55, H, 0.8, 1.3); D.sconce(5.1, 2.2, W, 0); D.sconce(10.9, 2.2, W, 0);
  // 03 how it works
  D.plant(12.8, -3.2); D.plant(19.2, -3.2); D.shelf(19.87, 2.6, -1.4 + 4.0, -H, 1.6);
  D.sconce(16, 2.2, W, 0); D.sconce(12.13, 2.2, 2.4, H); jar(19.3, 3.2, 0.8);
  // 04 couscous and hearth
  D.banquette(16, 12 - inset, Math.PI, 4.6); D.shelf(12.13, 1.7, 10.4, H, 2); D.shelf(12.13, 2.3, 10.4, H, 2);
  D.peppers(19.4, 3.2, 4.6); D.peppers(19.0, 3.0, 4.45); D.trayTable(13.1, 5.2); D.plant(19.2, 4.9, 0.9, true);
  D.sconce(13.6, 2.2, 4 + inset, 0); D.sconce(18.4, 2.2, 4 + inset, 0); D.sconce(12.13, 2.2, 5.4, H);
  // 05 benefits and risks: kept calm so the six panels read clearly
  D.plant(4.7, 4.8); D.plant(11.3, 4.8); D.plant(4.7, 11.2, 0.9, true); D.plant(11.3, 11.2, 0.9);
  for (const x of [6.9, 9.1]) { D.sconce(x, 2.5, 4 + inset, 0); D.sconce(x, 2.5, 12 - inset, Math.PI); }
  // 06 quiz
  D.banquette(0, 12 - inset, Math.PI, 4.4); D.trayTable(1.9, 9.9); D.plant(3.2, 4.8, 1, true); D.plant(-3.2, 4.8);
  D.picture(-2.6, 2.3, 12 - inset, Math.PI, 1); D.picture(2.6, 2.3, 12 - inset, Math.PI, 0);
  D.sconce(-3.87, 2.2, 5.6, H); D.sconce(-3.87, 2.2, 11, H); D.hanging(3.87, 2.2, 10.8, -H, 0.8, 1.3);

  for (const s of STATIONS) lantern(...s.c);
  scene.add(new THREE.HemisphereLight('#fff1dc', '#7a4a30', 0.75));
  const sun = new THREE.DirectionalLight('#ffdfb5', 0.9); sun.position.set(3, 5, 2); scene.add(sun);

  mergeStatic(scene, clickables);
  return { colliders, clickables, slots, cards };
}

function mergeStatic(scene, keep) {
  scene.updateMatrixWorld(true);
  const groups = new Map(), at = new THREE.Vector3();
  scene.traverse((o) => {
    if (!o.isMesh || o.material.transparent || keep.includes(o) || Array.isArray(o.material)) return;
    o.geometry.computeBoundingBox();
    o.geometry.boundingBox.getCenter(at).applyMatrix4(o.matrixWorld);
    const key = `${o.material.uuid}:${Math.round(at.x / ROOM)}:${Math.round(at.z / ROOM)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(o);
  });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map((o) => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld));
    const merged = mergeGeometries(geos);
    if (!merged) continue;
    scene.add(new THREE.Mesh(merged, list[0].material));
    for (const o of list) o.removeFromParent();
  }
}
