// Her side of the window and the room: dusk sky, a lit Eiffel Tower and a few warm furnishings.
import * as THREE from 'three';
import { canvasTex } from './materials.js';

export function skylineTexture() {
  return canvasTex(2048, 1152, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0a1438'); sky.addColorStop(0.45, '#3f3f7c'); sky.addColorStop(0.68, '#c46f86'); sky.addColorStop(0.82, '#ffb277');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff';
    for (let i = 0; i < 220; i++) { c.globalAlpha = 0.2 + (i % 7) / 10; c.fillRect((i * 977) % w, (i * 431) % (h * 0.38), 2, 2); }
    c.globalAlpha = 1;
    // two rows of Paris roofs, the far one hazier
    for (const [base, color, seed] of [[0.76, '#4a3a5e', 3], [0.82, '#12162c', 11]]) {
      for (let i = 0, x = -30; x < w; i++) {
        const bw = 90 + (i * 37 + seed) % 80, top = h * base + (i * 53 + seed) % 60;
        c.fillStyle = color;
        c.beginPath(); c.moveTo(x, h); c.lineTo(x, top); c.lineTo(x + 14, top - 30); c.lineTo(x + bw - 14, top - 30); c.lineTo(x + bw, top); c.lineTo(x + bw, h); c.fill();
        c.fillRect(x + 20, top - 46, 10, 18); c.fillRect(x + bw - 34, top - 42, 10, 14);
        c.fillStyle = '#ffd48a';
        for (let wx = x + 12; wx < x + bw - 14; wx += 24) for (let wy = top + 12; wy < h - 14; wy += 34) if ((wx * 7 + wy * 3 + seed) % 5 < 2) c.fillRect(wx, wy, 8, 15);
        x += bw + 3;
      }
    }
  });
}

// The tower to its real proportions: four lattice legs, the great arches, three decks and the antenna.
function eiffel(height) {
  const g = new THREE.Group();
  const lit = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const iron = lit('#d98f3e'), bright = lit('#ffd48a'), shade = lit('#7a4a2c');
  const V = (x, y, z) => new THREE.Vector3(x * height, y * height, z * height);
  // [height, half width to the outer edge, width of one leg], as fractions of the total height
  const PROFILE = [[0, 0.193, 0.08], [0.085, 0.147, 0.062], [0.176, 0.108, 0.048], [0.27, 0.08, 0.037], [0.355, 0.062, 0.031],
    [0.46, 0.045, 0.045], [0.6, 0.031, 0.031], [0.72, 0.023, 0.023], [0.852, 0.017, 0.017]];
  const at = (u, n) => {
    const k = Math.max(1, PROFILE.findIndex((p) => p[0] >= u)), [a, b] = [PROFILE[k - 1], PROFILE[k]];
    return THREE.MathUtils.lerp(a[n], b[n], (u - a[0]) / (b[0] - a[0]));
  };
  const lines = [], dim = [];
  const tube = (points, radius, mat) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 3, radius * height, 5), mat));
  const levels = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
  // one square lattice column: its corners at each level, braced on all four faces
  function lattice(corners, us, radius) {
    for (let c = 0; c < 4; c++) tube(us.map((u) => corners(u)[c]), radius, iron);
    for (let i = 0; i < us.length - 1; i++) {
      const low = corners(us[i]), high = corners(us[i + 1]), mid = corners((us[i] + us[i + 1]) / 2);
      for (let c = 0; c < 4; c++) {
        const d = (c + 1) % 4;
        lines.push(low[c], high[d], low[d], high[c], high[c], high[d]);
        dim.push(mid[c], mid[d]);
      }
    }
  }
  // below the second deck the four legs stand apart
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const leg = (u) => {
      const o = at(u, 1), n = o - at(u, 2);
      return [V(sx * o, u, sz * o), V(sx * n, u, sz * o), V(sx * n, u, sz * n), V(sx * o, u, sz * n)];
    };
    lattice(leg, levels(0, 0.176, 7), 0.0042);
    lattice(leg, levels(0.176, 0.355, 7), 0.0034);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.095 * height, 0.016 * height, 0.095 * height), shade);
    foot.position.copy(V(sx * 0.153, 0.004, sz * 0.153)); g.add(foot);
  }
  // above it they are one tapering shaft
  lattice((u) => { const o = at(u, 1); return [V(o, u, o), V(-o, u, o), V(-o, u, -o), V(o, u, -o)]; },
    [0.355, 0.4, 0.445, 0.49, 0.533, 0.575, 0.615, 0.652, 0.687, 0.72, 0.751, 0.78, 0.806, 0.83, 0.852], 0.0028);
  // the arches under the first deck, with the little struts that hang it all together
  for (let side = 0; side < 4; side++) {
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), side * Math.PI / 2);
    const face = (x, y, z) => V(x, y, z).applyQuaternion(turn);
    const arch = (lift) => levels(0, Math.PI, 20).map((a) => face(-Math.cos(a) * 0.108, 0.035 + Math.sin(a) * (0.1 + lift), 0.14 - Math.sin(a) * 0.028));
    const inner = arch(0), outer = arch(0.018);
    tube(inner, 0.003, bright); tube(outer, 0.0022, iron);
    for (let i = 1; i < 20; i++) lines.push(inner[i], outer[i], outer[i], face(-Math.cos(i * Math.PI / 20) * 0.108, 0.17, 0.112));
  }
  // decks: a slab, a lit rim, and a railing
  for (const [u, half, thick] of [[0.176, 0.125, 0.02], [0.355, 0.072, 0.016], [0.852, 0.027, 0.014]]) {
    const deck = (h, w, y, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * 2 * height, h * height, w * 2 * height), mat); m.position.y = y * height; g.add(m); };
    deck(thick, half, u, shade); deck(0.005, half * 1.04, u + thick / 2, bright); deck(0.003, half * 1.02, u - thick / 2, iron);
    for (let c = 0; c < 4; c++) {
      const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), c * Math.PI / 2);
      const p = (x, y) => V(x, y, half).applyQuaternion(turn);
      for (const x of levels(-half, half, 14)) lines.push(p(x, u + thick / 2), p(x, u + thick / 2 + 0.012));
      lines.push(p(-half, u + thick / 2 + 0.012), p(half, u + thick / 2 + 0.012));
    }
  }
  // the top: cabin, lantern, dome and antenna
  const top = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y * height; g.add(m); };
  top(new THREE.BoxGeometry(0.036 * height, 0.028 * height, 0.036 * height), iron, 0.875);
  top(new THREE.CylinderGeometry(0.012 * height, 0.015 * height, 0.022 * height, 12), bright, 0.9);
  top(new THREE.SphereGeometry(0.012 * height, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), iron, 0.911);
  top(new THREE.CylinderGeometry(0.002 * height, 0.005 * height, 0.085 * height, 8), iron, 0.962);
  for (const y of [0.945, 0.975]) top(new THREE.BoxGeometry(0.018 * height, 0.004 * height, 0.004 * height), bright, y);
  top(new THREE.SphereGeometry(0.005 * height, 8, 6), bright, 1.008);

  const net = (points, color, opacity) => g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, toneMapped: false })));
  net(lines, '#f0a84c', 0.95); net(dim, '#b8702f', 0.7);
  const spots = Array.from({ length: 120 }, (_, i) => {
    const u = (i * 0.618) % 0.85, o = at(u, 1);
    return V((i % 2 ? 1 : -1) * o, u, (i % 4 < 2 ? 1 : -1) * o);
  });
  const sparkle = new THREE.Points(new THREE.BufferGeometry().setFromPoints(spots), new THREE.PointsMaterial({ color: '#ffffff', size: 0.035, transparent: true, toneMapped: false }));
  g.add(sparkle);
  return { group: g, update: (t) => { sparkle.geometry.setDrawRange(Math.floor(t * 14) % 80, 36); } };
}

export function decorate(parent, P) {
  const std = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(P.x + x, P.y + y, P.z + z); parent.add(m); return m; };
  const tower = eiffel(3.7); tower.group.position.set(P.x + 1.55, P.y - 0.35, P.z - 5); tower.group.rotation.y = 0.35; parent.add(tower.group);
  // rug, curtains, plant, pendant lamp and two framed memories of home
  add(new THREE.CircleGeometry(1.95, 64), std('#c9b79c', 0.95), 0, 0.006, 0).rotation.x = -Math.PI / 2;
  add(new THREE.RingGeometry(1.62, 1.72, 64), std('#2f6690', 0.95), 0, 0.008, 0).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.075, 0.09, 2.95, 12), std('#e7ded0', 0.95), s * (2.85 + i * 0.13), 1.5, -2.93 + (i % 2) * 0.05);
  add(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 24), std('#b5653f'), 2.75, 0.18, -1.9);
  const leaf = std('#3f7a4c', 0.7);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, l = add(new THREE.SphereGeometry(0.15, 12, 8), leaf, 2.75 + Math.sin(a) * 0.17, 0.55 + i * 0.045, -1.9 + Math.cos(a) * 0.17);
    l.scale.set(1, 0.28, 0.55); l.rotation.set(0.5, a, 0.3);
  }
  const dark = std('#20242e', 0.4);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.9, 8), dark, 0, 3, 0);
  add(new THREE.ConeGeometry(0.3, 0.2, 32, 1, true), std('#2f3646', 0.4), 0, 2.55, 0).material.side = THREE.DoubleSide;
  add(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe6b8', toneMapped: false }), 0, 2.48, 0);
  [['#2b74ba', -1.2], ['#d9a441', -0.3]].forEach(([color, z]) => {
    add(new THREE.BoxGeometry(0.04, 0.62, 0.62), dark, -3.48, 1.75, z);
    add(new THREE.BoxGeometry(0.02, 0.52, 0.52), std('#f3ead8'), -3.45, 1.75, z);
    add(new THREE.TorusGeometry(0.14, 0.035, 12, 32), std(color), -3.43, 1.75, z).rotation.y = Math.PI / 2;
  });
  return tower.update;
}
