// Eyeballs fitted to MakeHuman's eye helpers, textured by projecting the portrait's own eyes onto them.
import * as THREE from 'three';
import { groupVerts } from './mh.js';
import { facesOf } from './mesh.js';
import { boneIndex } from './rig.js';

export function buildEyes(ctx, img, face) {
  const { base, pos, fit, skeleton } = ctx;
  const [x0, y0, x1, y1] = face.eyeCrop, k = 10;
  const canvas = document.createElement('canvas'); canvas.width = (x1 - x0) * k; canvas.height = (y1 - y0) * k;
  paintEyes(canvas.getContext('2d'), img, face, k);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.userData.mimeType = 'image/jpeg';
  const mat = new THREE.MeshPhysicalMaterial({ name: 'M_Eyes', map, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.3 });

  const head = boneIndex('head'), parts = [];
  for (const side of ['l', 'r']) {
    const vs = groupVerts(base, `helper-${side}-eye`), c = new THREE.Vector3();
    for (const v of vs) c.add(new THREE.Vector3().fromArray(pos, v * 3));
    c.divideScalar(vs.length);
    let r = 0; for (const v of vs) r += c.distanceTo(new THREE.Vector3().fromArray(pos, v * 3)); r /= vs.length;
    const geo = new THREE.SphereGeometry(r * 0.97, 40, 28);
    geo.rotateX(Math.PI / 2);                      // poles front/back, so the iris gets even resolution
    geo.translate(c.x, c.y, c.z);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const [fx, fy] = fit.toFront(p.getX(i), p.getY(i));
      uv.setXY(i, (fx - x0) / (x1 - x0), 1 - (fy - y0) / (y1 - y0));
    }
    const n = p.count;
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4).map((_, i) => (i % 4 ? 0 : head)), 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
    const mesh = new THREE.SkinnedMesh(geo, mat); mesh.name = `Eye_${side.toUpperCase()}`;
    mesh.bind(skeleton, new THREE.Matrix4());
    parts.push(mesh);
  }
  parts.push(buildLashes(ctx));
  return parts;
}

// Painted eyes in the portrait's eye-crop space: clean sclera, an iris coloured from her own iris pixels,
// a crisp pupil and limbal ring, and the soft shadow the upper lid and lashes cast on the eyeball.
function paintEyes(g, img, face, k) {
  const [x0, y0] = face.eyeCrop, W = g.canvas.width, H = g.canvas.height;
  const src = document.createElement('canvas'); src.width = img.width; src.height = img.height;
  const sg = src.getContext('2d', { willReadFrequently: true }); sg.drawImage(img, 0, 0);
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  g.fillStyle = '#c2b0a4'; g.fillRect(0, 0, W, H);
  const R = face.irisRadius || 6.2;
  face.front.pupil.forEach(([px, py], e) => {
    // her iris colour: lower half of the iris ring (the upper half sits in lid shadow)
    const d = sg.getImageData(Math.round(px - R), Math.round(py), Math.round(2 * R), Math.round(R)).data; let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { const y = Math.floor(i / 4 / Math.round(2 * R)), x = (i / 4) % Math.round(2 * R) - R, rr = Math.hypot(x, y);
      if (rr > 2.8 && rr < R - 0.8) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } }
    const ic = [r / n, gg / n, b / n].map((c, i) => Math.min(255, c * [1.05, 0.88, 0.7][i]));
    const cx = (px - x0) * k, cy = (py - y0) * k, rad = R * k;
    // corners of the eye a little pinker, sclera slightly shaded toward the corners
    const sc = g.createRadialGradient(cx, cy, rad * 0.8, cx, cy, rad * 3.2);
    sc.addColorStop(0, 'rgba(0,0,0,0)'); sc.addColorStop(1, 'rgba(150,70,60,0.35)');
    g.fillStyle = sc; g.fillRect(cx - rad * 4, cy - rad * 4, rad * 8, rad * 8);
    const ir = g.createRadialGradient(cx, cy, rad * 0.3, cx, cy, rad);
    const col = (m, a = 1) => `rgba(${ic.map((c) => Math.round(c * m)).join(',')},${a})`;
    ir.addColorStop(0, col(1.35)); ir.addColorStop(0.5, col(1.0)); ir.addColorStop(0.86, col(0.62)); ir.addColorStop(1, col(0.2));
    g.fillStyle = ir; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 260; i++) {                     // radial fibres
      const a = rnd() * Math.PI * 2, r0 = rad * (0.32 + rnd() * 0.15), r1 = rad * (0.6 + rnd() * 0.38);
      g.strokeStyle = rnd() < 0.5 ? col(1.5, 0.25) : col(0.45, 0.3); g.lineWidth = k * (0.15 + rnd() * 0.2);
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
    }
    const lim = g.createRadialGradient(cx, cy, rad * 0.82, cx, cy, rad * 1.08);
    lim.addColorStop(0, 'rgba(20,10,6,0)'); lim.addColorStop(0.7, 'rgba(20,10,6,0.75)'); lim.addColorStop(1, 'rgba(20,10,6,0)');
    g.fillStyle = lim; g.beginPath(); g.arc(cx, cy, rad * 1.1, 0, Math.PI * 2); g.fill();
    const pu = g.createRadialGradient(cx, cy, rad * 0.3, cx, cy, rad * 0.42);
    pu.addColorStop(0, '#060403'); pu.addColorStop(1, 'rgba(6,4,3,0)');
    g.fillStyle = pu; g.beginPath(); g.arc(cx, cy, rad * 0.45, 0, Math.PI * 2); g.fill();
    // upper-lid and lash shadow
    const top = ((face.front.lidTop?.[e]?.[1] ?? py - 7) - y0) * k;
    const sh = g.createLinearGradient(0, top - k, 0, cy + rad * 0.1);
    sh.addColorStop(0, 'rgba(25,14,10,0.92)'); sh.addColorStop(0.5, 'rgba(25,14,10,0.5)'); sh.addColorStop(1, 'rgba(25,14,10,0)');
    g.fillStyle = sh; g.fillRect(cx - rad * 4, 0, rad * 8, cy + rad * 0.1);
    const bot = ((face.front.lidBot?.[e]?.[1] ?? py + 7) - y0) * k;      // lower lid: waterline tint and soft occlusion
    const sb = g.createLinearGradient(0, bot + k, 0, cy + rad * 0.3);
    sb.addColorStop(0, 'rgba(120,60,50,0.75)'); sb.addColorStop(0.35, 'rgba(60,30,24,0.35)'); sb.addColorStop(1, 'rgba(60,30,24,0)');
    g.fillStyle = sb; g.fillRect(cx - rad * 4, cy + rad * 0.3, rad * 8, H);
  });
}

// Eyelashes on MakeHuman's lash helper strips (which the face warp has carried along with the lids).
// Own UVs: u along the lid, v from root (nearest the eyeball centre) to tip; a painted strand texture.
function buildLashes(ctx) {
  const { base, pos, skeleton } = ctx, head = boneIndex('head');
  const P = [], U = [], I = [];
  for (const side of ['l', 'r']) {
    const eye = groupVerts(base, `helper-${side}-eye`), c = [0, 0, 0];
    for (const v of eye) for (let k = 0; k < 3; k++) c[k] += pos[v * 3 + k] / eye.length;
    for (const [grp, upper] of [[`helper-${side}-eyelashes-2`, 1], [`helper-${side}-eyelashes-1`, 0]]) {
      const faces = facesOf(base, grp), vs = [...new Set(faces.flatMap((f) => [0, 1, 2, 3].map((k) => base.fv[f * 4 + k])))];
      const d = (v) => Math.hypot(pos[v * 3] - c[0], pos[v * 3 + 1] - c[1], pos[v * 3 + 2] - c[2]);
      let dmin = 1, dmax = 0, xmin = 1, xmax = -1;
      for (const v of vs) { dmin = Math.min(dmin, d(v)); dmax = Math.max(dmax, d(v)); xmin = Math.min(xmin, pos[v * 3]); xmax = Math.max(xmax, pos[v * 3]); }
      const map = new Map();
      for (const v of vs) {
        map.set(v, P.length / 3); P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
        const u = (pos[v * 3] - xmin) / (xmax - xmin), t = (d(v) - dmin) / (dmax - dmin);
        U.push(upper ? u * 0.5 : 0.5 + u * 0.5, t);      // upper lashes: left half of the texture, lower: right half
      }
      for (const f of faces) { const q = [0, 1, 2, 3].map((k) => map.get(base.fv[f * 4 + k])); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(I); geo.computeVertexNormals();
  const n = P.length / 3;
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4).map((_, i) => (i % 4 ? 0 : head)), 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
  const W = 1024, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  g.lineCap = 'round';
  for (const [x0, x1, count, len, w] of [[0, W / 2, 260, 0.95, 3.6], [W / 2, W, 70, 0.55, 2.0]]) {
    for (let i = 0; i < count; i++) {
      const u = rnd(), x = x0 + (0.03 + u * 0.94) * (x1 - x0), l = H * len * (0.55 + 0.45 * Math.sin(Math.PI * (0.15 + u * 0.8))) * (0.75 + rnd() * 0.25);
      const bend = (rnd() - 0.5) * 10 + (u - 0.5) * 14;
      const grd = g.createLinearGradient(0, H, 0, H - l); grd.addColorStop(0, 'rgba(8,5,4,1)'); grd.addColorStop(0.7, 'rgba(8,5,4,0.85)'); grd.addColorStop(1, 'rgba(8,5,4,0)');
      g.strokeStyle = grd; g.lineWidth = w * (0.7 + rnd() * 0.5);
      g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + bend * 0.3, H - l * 0.5, x + bend, H - l); g.stroke();
    }
  }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;   // flipY: v=0 is the root, the canvas bottom row
  const mat = new THREE.MeshStandardMaterial({ name: 'M_Lashes', map, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide, roughness: 0.75, color: 0x777777, depthWrite: false });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.name = 'Lashes'; mesh.renderOrder = 2;
  mesh.bind(skeleton, new THREE.Matrix4());
  return mesh;
}
