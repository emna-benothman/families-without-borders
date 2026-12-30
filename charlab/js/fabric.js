// Procedural fabric atlases: base cloth (her sampled colour, mottling, twill weave) plus embroidery
// bands cut from the reference sheet, and a matching normal map. Canvas only, no image files.
import * as THREE from 'three';
import { sheetMean } from './skin.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// value noise on a canvas-sized grid (tileable in x)
function noiseField(w, h, cell, seed) {
  const r = rng(seed), gw = Math.ceil(w / cell) + 1, gh = Math.ceil(h / cell) + 2, g = new Float32Array(gw * gh).map(r);
  return (x, y) => {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const s = (a, b) => g[(b % gh) * gw + (a % (gw - 1))];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return (s(x0, y0) * (1 - sx) + s(x0 + 1, y0) * sx) * (1 - sy) + (s(x0, y0 + 1) * (1 - sx) + s(x0 + 1, y0 + 1) * sx) * sy;
  };
}

// opts: { w, h, color:[r,g,b] 0..1, mottle, weave (px per thread), plaid, seed }
export function paintCloth(opts) {
  const { w, h, color, mottle = 0.12, weave = 3, plaid = 0, seed = 1 } = opts;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const hc = document.createElement('canvas'); hc.width = w; hc.height = h;
  const g = c.getContext('2d'), gh = hc.getContext('2d');
  const img = g.createImageData(w, h), him = gh.createImageData(w, h);
  const n1 = noiseField(w, h, 64, seed), n2 = noiseField(w, h, 13, seed + 7), n3 = noiseField(w, h, 3, seed + 11);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const twill = 0.5 + 0.5 * Math.sin(((x + y) / weave) * Math.PI);          // diagonal twill
    const thread = 0.5 + 0.5 * Math.sin((x / weave) * Math.PI * 2) * Math.sin((y / weave) * Math.PI * 2);
    const check = plaid ? (Math.abs(Math.sin(x / 47)) < 0.08 || Math.abs(Math.sin(y / 47)) < 0.08 ? 1 : 0) : 0;
    const m = 1 + mottle * (n1(x, y) - 0.5) * 2 + 0.06 * (n2(x, y) - 0.5) + 0.05 * (twill - 0.5) + 0.04 * (n3(x, y) - 0.5) - plaid * check;
    img.data[i] = Math.min(255, color[0] * m * 255); img.data[i + 1] = Math.min(255, color[1] * m * 255); img.data[i + 2] = Math.min(255, color[2] * m * 255); img.data[i + 3] = 255;
    const hv = 0.55 * twill + 0.3 * thread + 0.15 * n3(x, y);
    him.data[i] = him.data[i + 1] = him.data[i + 2] = hv * 255; him.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); gh.putImageData(him, 0, 0);
  return { color: c, height: hc };
}

// Draw a sheet crop tiled along a strip of the atlas. dir 'v' tiles downwards, 'h' tiles across.
export function stripe(g, sheet, crop, x, y, w, h, dir) {
  const [cx0, cy0, cx1, cy1] = crop, cw = cx1 - cx0, ch = cy1 - cy0;
  if (dir === 'v') { const th = (ch * w) / cw; for (let yy = y; yy < y + h; yy += th) g.drawImage(sheet, cx0, cy0, cw, ch, x, yy, w, Math.min(th, y + h - yy) + 0.5); }
  else { const tw = (cw * h) / ch; for (let xx = x; xx < x + w; xx += tw) g.drawImage(sheet, cx0, cy0, cw, ch, xx, y, Math.min(tw, x + w - xx) + 0.5, h); }
}

// Height canvas -> tangent-space normal map canvas.
export function normalFromHeight(hc, strength = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), out = g.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    out.data[i] = (-dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0); return c;
}

export function clothMaterial(name, colorCanvas, heightCanvas, { roughness = 0.88, sheen = 0.6, sheenColor = '#ffffff', normal = 0.6 } = {}) {
  const map = new THREE.CanvasTexture(colorCanvas); map.colorSpace = THREE.SRGBColorSpace; map.userData.mimeType = 'image/jpeg'; map.anisotropy = 4;
  const nm = new THREE.CanvasTexture(normalFromHeight(heightCanvas)); nm.userData.mimeType = 'image/jpeg';
  return new THREE.MeshPhysicalMaterial({ name, map, normalMap: nm, normalScale: new THREE.Vector2(normal, normal), roughness, sheen, sheenRoughness: 0.7, sheenColor: new THREE.Color(sheenColor), side: THREE.DoubleSide });
}
export { sheetMean };
