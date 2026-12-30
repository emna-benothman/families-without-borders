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

// The tower: four curving legs, cross-bracing, three decks and a sparkle.
function eiffel(height) {
  const g = new THREE.Group();
  const gold = new THREE.MeshBasicMaterial({ color: '#ffc46a', toneMapped: false });
  const half = (u) => height * (0.23 * Math.pow(1 - u, 2.4) + 0.012);
  const corner = (u, i) => new THREE.Vector3((i === 1 || i === 2 ? 1 : -1) * half(u), u * height, (i > 1 ? 1 : -1) * half(u));
  const braces = [];
  for (let i = 0; i < 4; i++) {
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, k) => corner(k / 23, i)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, height * 0.008, 6), gold));
    for (let k = 0; k < 22; k++) {
      const u = k / 24, n = (k + 1) / 24, j = (i + 1) % 4;
      if (u > 0.04 && u < 0.16) continue;                       // the open arches at the foot
      braces.push(corner(u, i), corner(n, j), corner(u, j), corner(n, i), corner(n, i), corner(n, j));
    }
    const a = corner(0, i), b = corner(0, (i + 1) % 4), top = corner(0.15, i).add(corner(0.15, (i + 1) % 4)).multiplyScalar(0.5);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, top.setY(height * 0.22), b), 24, height * 0.005, 6), gold));
  }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(braces), new THREE.LineBasicMaterial({ color: '#e59a45', toneMapped: false })));
  for (const u of [0.18, 0.37, 0.88]) { const d = new THREE.Mesh(new THREE.BoxGeometry(half(u) * 2.3, height * 0.014, half(u) * 2.3), gold); d.position.y = u * height; g.add(d); }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.003, height * 0.008, height * 0.12, 8), gold); mast.position.y = height * 1.05; g.add(mast);
  const spots = Array.from({ length: 90 }, (_, i) => corner((i * 0.618) % 1, i % 4));
  const sparkle = new THREE.Points(new THREE.BufferGeometry().setFromPoints(spots), new THREE.PointsMaterial({ color: '#ffffff', size: 0.045, transparent: true, toneMapped: false }));
  g.add(sparkle);
  return { group: g, update: (t) => { sparkle.geometry.setDrawRange(Math.floor(t * 14) % 60, 30); } };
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
