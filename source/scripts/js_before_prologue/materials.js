// Procedural surfaces (painted on canvas, so the project needs no image files).
import * as THREE from 'three';

export const rand = (() => {
  let a = 2050;
  return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
})();

export function canvasTex(w, h, draw, { rx = 1, ry = 1, data = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

// soft blotches and fine grain over whatever is already painted
function weather(g, w, h, blots, grain, strength = 0.05) {
  for (let i = 0; i < blots; i++) {
    const x = rand() * w, y = rand() * h, r = 8 + rand() * w * 0.12;
    const gr = g.createRadialGradient(x, y, 0, x, y, r), tone = rand() > 0.5 ? '255,250,235' : '90,65,40';
    gr.addColorStop(0, `rgba(${tone},${rand() * strength})`); gr.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < grain; i++) {
    g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,.09)' : 'rgba(60,40,20,.09)';
    g.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
  }
}
const bumps = (rx, ry) => canvasTex(256, 256, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); weather(g, 256, 256, 260, 5000, 0.5); }, { rx, ry, data: true });

const floorPaint = (bump) => (g, w) => {
  g.fillStyle = bump ? '#303030' : '#cdb695'; g.fillRect(0, 0, w, w);
  const n = 4, s = w / n;
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
    g.fillStyle = bump ? '#b0b0b0' : `hsl(${15 + rand() * 9} ${42 + rand() * 14}% ${42 + rand() * 12}%)`;
    g.beginPath(); g.roundRect(x * s + 4, y * s + 4, s - 8, s - 8, 6); g.fill();
    g.save(); g.clip(); g.translate(x * s, y * s); weather(g, s, s, 14, 500, bump ? 0.25 : 0.16); g.restore();
  }
};

// blue-and-white zellige with an eight-point star
function zellige(g) {
  g.scale(2, 2);
  g.fillStyle = '#f1e9d8'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#1d5c99';
  for (const a of [0, Math.PI / 4]) { g.save(); g.translate(64, 64); g.rotate(a); g.fillRect(-34, -34, 68, 68); g.restore(); }
  g.fillStyle = '#f1e9d8'; g.beginPath(); g.arc(64, 64, 27, 0, 7); g.fill();
  g.fillStyle = '#e3b23c';
  for (let i = 0; i < 8; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.beginPath(); g.ellipse(0, -14, 6, 13, 0, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = '#2e7d6b';
  for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128]]) { g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); }
  g.strokeStyle = '#b9a78c'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128);
  weather(g, 128, 128, 10, 200);
}

const woodPaint = (base) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = rand() > 0.5 ? 'rgba(255,220,170,.12)' : 'rgba(20,8,0,.22)'; g.lineWidth = 1 + rand() * 3;
    const y = rand() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w / 3, y + rand() * 10 - 5, 2 * w / 3, y + rand() * 10 - 5, w, y); g.stroke();
  }
};

export function createMaterials() {
  const plasterBump = bumps(0.6, 0.6);
  return {
    plaster: std('#ffffff', { map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#efe7d6'; g.fillRect(0, 0, w, h); weather(g, w, h, 160, 3000); }, { rx: 0.4, ry: 0.4 }), bumpMap: plasterBump, bumpScale: 1.2 }),
    floor: std('#ffffff', { map: canvasTex(1024, 1024, floorPaint(false)), bumpMap: canvasTex(512, 512, floorPaint(true), { data: true }), bumpScale: 1.5, roughness: 0.55 }),
    tile: std('#ffffff', { map: canvasTex(256, 256, zellige), roughness: 0.25 }),
    wood: std('#ffffff', { map: canvasTex(512, 128, woodPaint('#5c3b22')), roughness: 0.6 }),
    planks: std('#ffffff', { map: canvasTex(512, 512, (g, w, h) => {
      woodPaint('#a9784a')(g, w, h);
      g.fillStyle = 'rgba(30,14,4,.55)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 3, h);
    }, { rx: 4, ry: 4 }), emissive: '#1c120a' }),
    stone: std('#ffffff', { map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ddd0b8'; g.fillRect(0, 0, w, h); weather(g, w, h, 90, 2500, 0.12); }), bumpMap: plasterBump, bumpScale: 1, roughness: 0.6 }),
    white: std('#f4efe4'),
    blue: std('#1d5c99', { roughness: 0.45 }),
    blueLight: std('#2b74ba', { roughness: 0.45 }),
    terra: std('#b0593a', { bumpMap: plasterBump, bumpScale: 1, roughness: 0.65 }),
    brass: std('#c99b45', { metalness: 0.85, roughness: 0.3 }),
    iron: std('#161616', { metalness: 0.6, roughness: 0.45 }),
    leaf: std('#ffffff', { map: canvasTex(64, 256, (g) => {
      g.fillStyle = '#3f6b32'; g.beginPath(); g.moveTo(32, 0); g.quadraticCurveTo(66, 130, 32, 256); g.quadraticCurveTo(-2, 130, 32, 0); g.fill();
      g.strokeStyle = '#8fae62'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 8); g.lineTo(32, 250); g.stroke();
    }), alphaTest: 0.5, side: THREE.DoubleSide }),
    flower: std('#c2367a', { side: THREE.DoubleSide }),
    pepper: std('#a4231c', { roughness: 0.4 }),
    weave: std('#ffffff', { map: canvasTex(512, 128, (g, w, h) => {
      const cols = ['#8c2f24', '#f1e6cf', '#1d4f80', '#e3b23c', '#8c2f24', '#2e7d6b'];
      for (let x = 0, i = 0; x < w; x += 22, i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(x, 0, 22, h); }
      g.fillStyle = '#f1e6cf'; for (let x = 0; x < w; x += 44) for (let y = 10; y < h; y += 40) { g.beginPath(); g.moveTo(x + 11, y); g.lineTo(x + 20, y + 12); g.lineTo(x + 11, y + 24); g.lineTo(x + 2, y + 12); g.fill(); }
      weather(g, w, h, 40, 2500, 0.1);
    }), roughness: 1 }),
  };
}
