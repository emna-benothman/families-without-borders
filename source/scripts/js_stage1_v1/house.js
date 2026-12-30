// Architecture only. Exhibit objects are temporary placeholders until Stage 2 loads the GLB files.
import * as THREE from 'three';

export const ROOM = 8, HEIGHT = 3.6, DOOR_W = 2.2;
const T = 0.26;                                   // wall thickness

// Serpentine route: 01 → 02 → 03 along the top, then 04 → 05 → 06 back along the bottom.
export const STATIONS = [
  { name: 'The Entrance: Families Apart',     c: [0, 0],  eye: [-2.9, 1.3],   look: [1.2, -1.2] },
  { name: 'The Family Room: Together Again',  c: [8, 0],  eye: [-2.6, 2.6],   look: [0.3, -0.4] },
  { name: 'How It Works',                     c: [16, 0], eye: [-2.4, 1.6],   look: [0.8, -1.0] },
  { name: "Grandma's Couscous",               c: [16, 8], eye: [-2.7, -2.0],  look: [1.0, 0.5] },
  { name: 'Benefits, Risks & Limitations',    c: [8, 8],  eye: [3.4, 0],      look: [-1.0, 0] },
  { name: 'Interactive Quiz',                 c: [0, 8],  eye: [2.4, -1.6],   look: [-1.6, 0.8] },
];

export function buildHouse(scene) {
  const colliders = [], clickables = [];
  const rand = mulberry(2050);

  // ---------- textures ----------
  const tex = (w, h, draw, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry); t.anisotropy = 8;
    return t;
  };
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

  const floorTex = tex(512, 512, (g) => {
    g.fillStyle = '#d8c3a4'; g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
      g.fillStyle = `hsl(${17 + rand() * 6} ${48 + rand() * 8}% ${48 + rand() * 7}%)`;
      g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
    }
  }, 4, 4);
  // blue-and-white dado tile with an eight-point star
  const tileDraw = (g) => {
    g.fillStyle = '#f3ecdc'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#1d5c99';
    for (const a of [0, Math.PI / 4]) { g.save(); g.translate(64, 64); g.rotate(a); g.fillRect(-34, -34, 68, 68); g.restore(); }
    g.fillStyle = '#e3b23c'; g.beginPath(); g.arc(64, 64, 20, 0, 7); g.fill();
    g.fillStyle = '#2e7d6b';
    for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128]]) { g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); }
    g.strokeStyle = '#b5603a'; g.lineWidth = 3; g.strokeRect(1, 1, 126, 126);
  };
  const plaster = std('#f2ebdd');
  const blue = std('#1d5c99', { roughness: 0.6 });
  const terra = std('#b5603a');
  const wood = std('#5a3a22', { roughness: 0.7 });
  const brass = std('#c99b45', { metalness: 0.6, roughness: 0.4 });

  const add = (mesh, x, y, z, parent = scene) => { mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
  const box = (w, h, d, m, x, y, z, parent) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, parent);
  const collide = (x, z, w, d) => colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });

  // ---------- floor & ceiling ----------
  for (const s of STATIONS) {
    const [cx, cz] = s.c;
    add(new THREE.Mesh(new THREE.PlaneGeometry(ROOM, ROOM), std('#ffffff', { map: floorTex })), cx, 0, cz).rotation.x = -Math.PI / 2;
    add(new THREE.Mesh(new THREE.PlaneGeometry(ROOM, ROOM), std('#efe6d4', { emissive: '#3a3025' })), cx, HEIGHT, cz).rotation.x = Math.PI / 2;
    for (let i = -3; i <= 3; i += 1.5) box(ROOM, 0.14, 0.16, wood, cx, HEIGHT - 0.07, cz + i);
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
      const t = tex(128, 128, tileDraw, (b - a) / 0.3, 3);
      for (const side of [1, -1]) {
        const p = add(new THREE.Mesh(new THREE.PlaneGeometry(b - a, 0.9), std('#ffffff', { map: t, roughness: 0.5 })),
          (a + b) / 2, 0.45, side * (T / 2 + 0.004), g);
        if (side < 0) p.rotation.y = Math.PI;
        box(b - a, 0.06, 0.04, blue, (a + b) / 2, 0.93, side * (T / 2 + 0.02), g);
      }
    }
    if (door) {
      // alternating terracotta / stone voussoirs, on both faces
      const n = 13;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI;
        const v = new THREE.Shape();
        v.absarc(0, 0, R + 0.24, a0, a1, false); v.absarc(0, 0, R, a1, a0, true);
        add(new THREE.Mesh(new THREE.ExtrudeGeometry(v, { depth: T + 0.06, bevelEnabled: false }), i % 2 ? plaster : terra), 0, springY, -T / 2 - 0.03, g);
      }
      for (const sx of [-1, 1]) {
        box(0.2, springY, T + 0.07, std('#d9ccb4'), sx * (R + 0.1), springY / 2, 0, g);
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
  // A group on a wall: local +z points into the room.
  const onWall = (x, y, z, rotY) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; scene.add(g); return g; };
  const inset = T / 2 + 0.02;

  function window_(x, z, rotY) {
    const g = onWall(x, 2.05, z, rotY);
    const sky = tex(8, 64, (c) => { const gr = c.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#5fa8de'); gr.addColorStop(1, '#ffe3b8'); c.fillStyle = gr; c.fillRect(0, 0, 8, 64); });
    add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1.2), new THREE.MeshBasicMaterial({ map: sky })), 0, 0, 0, g);
    add(new THREE.Mesh(new THREE.CircleGeometry(0.5, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#5fa8de' })), 0, 0.6, 0, g);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.05, 8, 24, Math.PI), blue), 0, 0.6, 0.03, g);
    for (let i = -2; i <= 2; i++) box(0.03, 1.2, 0.04, blue, i * 0.2, 0, 0.03, g);
    for (let j = -2; j <= 3; j++) box(1, 0.03, 0.04, blue, 0, j * 0.22 - 0.06, 0.03, g);
    for (const sx of [-1, 1]) {                       // open blue shutters
      const sh = box(0.48, 1.2, 0.05, blue, sx * 0.79, 0, 0.05, g);
      for (let k = 0; k < 5; k++) box(0.36, 0.03, 0.02, std('#2b74ba'), 0, -0.4 + k * 0.2, 0.035, sh);
    }
    box(1.25, 0.08, 0.18, std('#d9ccb4'), 0, -0.66, 0.08, g);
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
  function jar(x, z, s = 1) {
    const pts = [[0, 0], [0.14, 0], [0.24, 0.18], [0.27, 0.4], [0.2, 0.6], [0.1, 0.68], [0.1, 0.76], [0.14, 0.8]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
    add(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), std('#b5603a', { side: THREE.DoubleSide, roughness: 0.6 })), x, 0, z);
    collide(x, z, 0.55 * s, 0.55 * s);
  }
  function rug(x, z, w, d, rotY = 0) {
    const t = tex(256, 384, (g) => {
      g.fillStyle = '#8c2f24'; g.fillRect(0, 0, 256, 384);
      [['#e3b23c', 14], ['#f1e6cf', 26], ['#1d4f80', 36]].forEach(([c, m]) => { g.strokeStyle = c; g.lineWidth = 8; g.strokeRect(m, m, 256 - 2 * m, 384 - 2 * m); });
      for (let i = 0; i < 3; i++) for (const [s, c] of [[52, '#f1e6cf'], [36, '#1d4f80'], [18, '#e3b23c']]) {
        const y = 100 + i * 92; g.fillStyle = c; g.beginPath(); g.moveTo(128, y - s); g.lineTo(128 + s, y); g.lineTo(128, y + s); g.lineTo(128 - s, y); g.fill();
      }
    });
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, d), std('#ffffff', { map: t, roughness: 1 })), x, 0.008, z);
    m.rotation.set(-H, 0, rotY);
  }
  function lantern(x, z) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6), wood), x, HEIGHT - 0.3, z);
    add(new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: '#ffd28a' })), x, HEIGHT - 0.75, z);
    add(new THREE.Mesh(new THREE.OctahedronGeometry(0.19), new THREE.MeshBasicMaterial({ color: '#7a5520', wireframe: true })), x, HEIGHT - 0.75, z);
    add(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.14, 8), brass), x, HEIGHT - 0.55, z);
    add(new THREE.PointLight('#ffc98a', 9, 10, 1.6), x, HEIGHT - 0.9, z);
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
    const g = onWall(x, 1.75, z, rotY);
    box(w + 0.1, h + 0.1, 0.04, wood, 0, 0, 0, g);
    const p = add(textPlane(w, h, [title, 'Text arrives in Stage 3']), 0, 0, 0.025, g);
    p.userData.info = { title, text: 'This panel is reserved. Its story text will be added in Stage 3.' };
    clickables.push(p);
  }
  // Wireframe box at the model's true size, so scale and spacing can be reviewed now.
  function placeholder(file, label, x, y, z, w, h, d, solid = true) {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const m = box(w, h, d, new THREE.MeshBasicMaterial({ color: '#2f9fe0', transparent: true, opacity: 0.16, depthWrite: false }), 0, h / 2, 0, g);
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#0d6fb3' })).translateY(h / 2));
    m.userData.info = { title: label, text: `Temporary placeholder, ${w} × ${h} × ${d} m. Stage 2 places ${file} here.` };
    clickables.push(m);
    if (solid && y === 0) collide(x, z, w, d);
  }

  const family = [['grand_mere.glb', 'Grandmother', 0.82, 1.3], ['father.glb', 'Father', 0.6, 1.35], ['mother.glb', 'Mother', 0.55, 1.3], ['son.glb', 'Son', 0.5, 1.15]];
  function diningSet(cx, cz, withFamily) {
    placeholder('table.glb', 'Family table', cx, 0, cz, 1.4, 0.75, 1.4);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + i * (Math.PI * 2 / 5), x = cx + Math.sin(a) * 1.0, z = cz + Math.cos(a) * 1.0;
      placeholder('chair.glb', 'Chair', x, 0, z, 0.41, 0.92, 0.46);
      if (withFamily && i > 0) { const f = family[i - 1]; placeholder(f[0], `${f[1]} (seated)`, x, 0, z, f[2], f[3], 0.5, false); }
    }
  }

  // 01 — entrance
  sign(0, -0.3, -4 + inset, 0);
  panel('Living far from home', -1.6, -4 + inset, 0);
  panel('1.815 million abroad', 0.6, -4 + inset, 0, 1.9, 1.15);
  panel('A personal testimony', 0.4, 4 - inset, Math.PI);
  placeholder('suitcase.glb', 'Suitcase', 1.7, 0, -2.6, 0.32, 0.7, 0.23);
  rug(-0.6, 0, 2.2, 3.4, H);
  jar(-3.3, -3.3); jar(3.3, 3.3, 0.8);
  // blue studded front door, closed behind the visitor
  {
    const g = onWall(-4 + inset, 0, 2.3, H);
    for (const sx of [-0.47, 0.47]) {
      box(0.9, 2.2, 0.07, blue, sx, 1.1, 0.02, g);
      for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++)
        add(new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), std('#1b1b1b', { metalness: 0.5 })), sx - 0.3 + c * 0.2, 0.25 + r * 0.22, 0.06, g);
      add(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 8, 20), std('#111111')), sx * 0.3, 1.15, 0.09, g);
    }
    add(new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.09, 8, 32, Math.PI), std('#f2ebdd')), 0, 2.2, 0.03, g);
    add(new THREE.Mesh(new THREE.CircleGeometry(0.93, 32, 0, Math.PI), blue), 0, 2.2, 0.02, g);
  }

  // 02 — family room
  sign(1, 8, 4 - inset, Math.PI);
  rug(8, 0, 3.6, 3.6);
  diningSet(8, 0, true);
  placeholder('holographic_projector.glb', 'Holographic projector', 8, 0.75, 0.18, 0.36, 0.08, 0.36);
  placeholder('teapot_and_glasses.glb', 'Teapot and tea glasses', 8, 0.75, -0.28, 0.26, 0.28, 0.23);
  placeholder('daughter.glb', 'Daughter (hologram)', 8, 0, -1.3, 0.6, 1.69, 0.37, false);
  window_(6.4, -4 + inset, 0); window_(9.6, -4 + inset, 0);
  panel('Together again', 8, 4 - inset, Math.PI);
  plate(8, 2.6, -4 + inset, 0, 0.3); jar(11.2, -3.3);

  // 03 — how it works
  sign(2, 16, -4 + inset, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.85, 40), plaster), 16.6, 0.425, -0.8);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.025, 8, 48), blue), 16.6, 0.85, -0.8).rotation.x = H;
  collide(16.6, -0.8, 1.6, 1.6);
  placeholder('holographic_projector.glb', 'Projector, enlarged 3×', 16.6, 0.85, -0.8, 1.08, 0.23, 1.07);
  ['Cameras', 'Microphones'].forEach((n, i) => panel(n, 15 + i * 2.4, -4 + inset, 0));
  ['Speakers', 'Projection system'].forEach((n, i) => panel(n, 20 - inset, -1.4 + i * 2.6, -H));

  // 04 — couscous
  sign(3, 20 - inset, 8, -H);
  rug(16, 8.4, 3.6, 3.6, H);
  diningSet(16, 8.4, false);
  placeholder('no model yet', 'Couscous dish', 16, 0.75, 8.4, 0.5, 0.18, 0.5);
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

  for (const s of STATIONS) lantern(...s.c);
  scene.add(new THREE.HemisphereLight('#fff3df', '#8a5a3c', 1.35));
  const sun = new THREE.DirectionalLight('#ffe2bd', 0.7); sun.position.set(3, 5, 2); scene.add(sun);

  return { colliders, clickables };
}

function mulberry(a) {
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
