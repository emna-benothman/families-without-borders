// Garments as their own geometry: shells sampled from the body's cross-sections, smoothed so cloth
// bridges hollows instead of shrink-wrapping, hung from the shoulders/bust/hips, with folds and flare.
// Every vertex gets skin weights from the nearest body vertices, so garments follow the rig when seated.
import * as THREE from 'three';
import { BONES, boneIndex } from './rig.js';
import { groupVerts } from './mh.js';

const TAU = Math.PI * 2;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Body data shared by all garments: rest positions, dominant bone per vertex, spatial grid for weights.
export function bodyData(ctx) {
  const { base, pos, skin } = ctx;
  const verts = groupVerts(base, 'body');
  const dom = new Int16Array(pos.length / 3).fill(-1);
  for (const v of verts) { let best = 0; for (let k = 1; k < 4; k++) if (skin.wt[v * 4 + k] > skin.wt[v * 4 + best]) best = k; dom[v] = skin.idx[v * 4 + best]; }
  const cell = 0.03, grid = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (const v of verts) { const k = key(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(v); }
  const names = BONES.map((b) => b[0]);
  return { verts, dom, grid, cell, key, pos, skin, is: (v, list) => list.includes(names[dom[v]]) };
}

// Skin weights for a garment point: inverse-distance blend of the nearest body vertices.
function weightsAt(bd, p, filter) {
  const { pos, skin, grid, cell } = bd, cx = Math.floor(p[0] / cell), cy = Math.floor(p[1] / cell), cz = Math.floor(p[2] / cell);
  let found = [];
  for (let r = 1; r <= 4 && found.length < 6; r++) {
    found = [];
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) for (const v of grid.get(`${cx + a},${cy + b},${cz + c}`) || []) {
      if (filter && !filter(v)) continue;
      found.push([v, (pos[v * 3] - p[0]) ** 2 + (pos[v * 3 + 1] - p[1]) ** 2 + (pos[v * 3 + 2] - p[2]) ** 2]);
    }
  }
  found.sort((a, b) => a[1] - b[1]); found = found.slice(0, 6);
  const acc = new Map();
  for (const [v, d] of found) { const w = 1 / (Math.sqrt(d) + 0.01); for (let k = 0; k < 4; k++) { const b = skin.idx[v * 4 + k]; acc.set(b, (acc.get(b) || 0) + w * skin.wt[v * 4 + k]); } }
  const top = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, e) => s + e[1], 0) || 1;
  const idx = [0, 0, 0, 0], wt = [0, 0, 0, 0]; top.forEach(([b, w], k) => { idx[k] = b; wt[k] = w / sum; });
  if (!top.length) { idx[0] = boneIndex('hips'); wt[0] = 1; }
  return { idx, wt };
}

// Max body radius per angle in a slab around a ring: centre c, axis frame (ax = along, e1, e2), angle 0 = e1.
function sampleRing(bd, c, ax, e1, e2, half, filter, N) {
  const r = new Float32Array(N).fill(-1), { pos } = bd;
  for (const v of bd.verts) {
    if (filter && !filter(v)) continue;
    const dx = pos[v * 3] - c.x, dy = pos[v * 3 + 1] - c.y, dz = pos[v * 3 + 2] - c.z;
    if (Math.abs(dx * ax.x + dy * ax.y + dz * ax.z) > half) continue;
    const a = dx * e1.x + dy * e1.y + dz * e1.z, b = dx * e2.x + dy * e2.y + dz * e2.z;
    const k = Math.round(((Math.atan2(b, a) + TAU) % TAU) / TAU * N) % N, d = Math.hypot(a, b);
    if (d > r[k]) r[k] = d;
  }
  return r;
}
// Fill empty bins, then a convex "support" smoothing so cloth spans hollows (between breasts, spine).
function hull(r, spread = 0.9) {
  const N = r.length, out = new Float32Array(N);
  const valid = [...r].map((x, i) => [x, i]).filter((e) => e[0] > 0);
  if (!valid.length) return out.fill(0.05);
  for (let i = 0; i < N; i++) if (r[i] < 0) {               // nearest valid neighbours, linear
    let a = i, b = i; while (r[(a + N) % N] < 0) a--; while (r[b % N] < 0) b++;
    const ra = r[(a + N) % N], rb = r[b % N], t = (i - a) / (b - a); r[i] = ra * (1 - t) + rb * t;
  }
  const w = Math.round(N * 0.12);
  for (let i = 0; i < N; i++) {
    let m = 0;
    for (let j = -w; j <= w; j++) { const th = (j / N) * TAU; const c = Math.cos(th); if (c > 0) m = Math.max(m, r[(i + j + N) % N] * Math.pow(c, spread)); }
    out[i] = m;
  }
  return out;
}
const lerpArr = (a, b, t) => a.map((x, i) => x * (1 - t) + b[i] * t);

// Torso-like garment (coat body, tunic): horizontal rings from yTop down to yHem.
// spec: { yTop, yHem, rings, N, ease(y)->m, gap(y)->half width of front opening (0 = closed), flare(t), folds(t,θ) }
export function torsoGarment(bd, spec) {
  const N = spec.N || 72, R = spec.rings || 60;
  const torso = ['hips', 'spine', 'chest', 'neck', 'shoulder.L', 'shoulder.R'];
  const legs = [...torso, 'thigh.L', 'thigh.R', 'shin.L', 'shin.R'];
  const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(0, 0, 1), Zp = new THREE.Vector3(1, 0, 0);   // angle 0 = front (+z)
  const ys = [], filters = [];
  for (let i = 0; i <= R; i++) {
    const y = spec.yTop + (spec.yHem - spec.yTop) * (i / R);
    const below = y < (spec.armpit ?? -1), xl = spec.xLimit ?? 9;     // below the armpits: no arms or shoulder caps
    filters.push((v) => bd.is(v, y > spec.crotch ? (below ? ['hips', 'spine', 'chest'] : torso) : legs) && (!below || Math.abs(bd.pos[v * 3]) < xl));
    ys.push(y);
  }
  // 1. smooth centre line from slab centroids
  let cz = ys.map((y, i) => { let s = 0, n = 0; for (const v of bd.verts) if (Math.abs(bd.pos[v * 3 + 1] - y) < 0.01 && filters[i](v)) { s += bd.pos[v * 3 + 2]; n++; } return n ? s / n : NaN; });
  cz = cz.map((z, i) => (Number.isNaN(z) ? cz.find((q) => !Number.isNaN(q)) : z));
  cz = movingAvg(cz, 6);
  // 2. radii around it, convex-smoothed per ring, then smoothed between rings
  let rows = ys.map((y, i) => ({ c: new THREE.Vector3(0, y, cz[i]), r: hull(sampleRing(bd, new THREE.Vector3(0, y, cz[i]), Y, X, Zp, 0.012, filters[i], N), spec.spread ?? 0.9), y, t: i / R }));
  for (let k = 0; k < N; k++) { const col = movingAvg(rows.map((r) => r.r[k]), 3); rows.forEach((r, i) => { r.r[k] = col[i]; }); }
  // 3. cloth hangs from bust and shoulder blades (front/back sectors only)
  const step = (spec.hang ?? 0.3) * (spec.yTop - spec.yHem) / R;
  for (let i = 1; i <= R; i++) for (let k = 0; k < N; k++) {
    const side = Math.abs(Math.cos((k / N) * TAU)) <= 0.55;
    if (!side) rows[i].r[k] = Math.max(rows[i].r[k], rows[i - 1].r[k] - step);
    else if (ys[i] < (spec.armpit ?? 9) - 0.02) rows[i].r[k] = Math.max(rows[i].r[k], rows[i - 1].r[k] - step * 0.6);   // side seams fall straight
  }
  // 4. layering: stay clear of garments worn underneath
  for (const { geo, margin } of spec.under || []) {
    const p = geo.attributes.position;
    rows.forEach((row) => {
      const m = row.minR || (row.minR = new Float32Array(N));
      for (let i = 0; i < p.count; i++) {
        const dy = p.getY(i) - row.y; if (Math.abs(dy) > 0.015) continue;
        const dx = p.getX(i) - row.c.x, dz = p.getZ(i) - row.c.z;
        const k = Math.round(((Math.atan2(dx, dz) + TAU) % TAU) / TAU * N) % N, d = Math.hypot(dx, dz) + margin;
        for (const kk of [k - 1, k, k + 1]) { const q = (kk + N) % N; if (d > m[q]) m[q] = d; }
      }
    });
  }
  return buildShell(bd, rows, N, spec, (row, th) => new THREE.Vector3(Math.sin(th), 0, Math.cos(th)));
}
function movingAvg(a, w) { return a.map((_, i) => { let s = 0, n = 0; for (let j = -w; j <= w; j++) { const q = a[i + j]; if (q !== undefined) { s += q; n++; } } return s / n; }); }

// Tube along a bone chain (sleeve, trouser leg). path: [{p: Vector3, filter}] sampled at R rings.
export function tubeGarment(bd, spec) {
  const N = spec.N || 40, R = spec.rings || 30, rows = [];
  const pts = spec.path;                                     // array of Vector3 joints
  const len = []; let total = 0; for (let i = 1; i < pts.length; i++) { total += pts[i].distanceTo(pts[i - 1]); len.push(total); }
  const at = (s) => { let i = 0; while (i < len.length - 1 && len[i] < s) i++; const s0 = i ? len[i - 1] : 0; return { p: pts[i].clone().lerp(pts[i + 1], (s - s0) / (len[i] - s0)), d: pts[i + 1].clone().sub(pts[i]).normalize() }; };
  let prevD = null;
  for (let i = 0; i <= R; i++) {
    const t = i / R, s = (spec.from ?? 0) * total + t * ((spec.to ?? 1) - (spec.from ?? 0)) * total, { p, d } = at(s);
    const dir = prevD ? prevD.clone().lerp(d, 0.3).normalize() : d; prevD = dir;
    const e1 = spec.front.clone().sub(dir.clone().multiplyScalar(spec.front.dot(dir))).normalize(), e2 = new THREE.Vector3().crossVectors(dir, e1);
    let r = spec.radius ? new Float32Array(N).fill(spec.radius(t)) : hull(sampleRing(bd, p, dir, e1, e2, 0.012, spec.filter, N), 0.8);
    rows.push({ c: p, r: Float32Array.from(r), t, e1, e2 });
  }
  if (spec.minRadius) for (const row of rows) row.r = row.r.map((x) => Math.max(x, spec.minRadius(row.t)));
  return buildShell(bd, rows, N, spec, (row, th) => row.e1.clone().multiplyScalar(Math.cos(th)).add(row.e2.clone().multiplyScalar(Math.sin(th))));
}

// Rows of radii -> mesh. Angle span may leave a front opening (spec.gap). UV: u around, v along (0 top).
function buildShell(bd, rows, N, spec, dirAt) {
  const cols = spec.cols || N, P = [], U = [], SI = [], SW = [], index = [];
  const sample = (r, th) => { const f = (((th / TAU) % 1) + 1) % 1 * N, i = Math.floor(f), t = f - i; return r[i % N] * (1 - t) + r[(i + 1) % N] * t; };
  const lengths = [0]; for (let i = 1; i < rows.length; i++) lengths.push(lengths[i - 1] + rows[i].c.distanceTo(rows[i - 1].c));
  const total = lengths[lengths.length - 1] || 1;
  rows.forEach((row, i) => {
    const r0 = sample(row.r, 0) + (spec.ease?.(row.t, 0) ?? 0.01);
    const g = spec.gap ? spec.gap(row.t) : 0;
    const th0 = g > 0 ? Math.asin(Math.min(0.95, g / r0)) : 0;
    for (let j = 0; j <= cols; j++) {
      const u = j / cols, th = g > 0 ? th0 + u * (TAU - 2 * th0) : (spec.thOffset ?? 0) + u * TAU;
      let rad = sample(row.r, th) + (spec.ease?.(row.t, th) ?? 0.01);
      rad += spec.flare?.(row.t, th) ?? 0;
      rad += spec.folds?.(row.t, th, u) ?? 0;
      if (row.minR) rad = Math.max(rad, sample(row.minR, th));
      const p = row.c.clone().add(dirAt(row, th).multiplyScalar(rad));
      if (spec.shape) spec.shape(p, row.t, th, u);
      P.push(p.x, p.y, p.z); U.push(u * (spec.uScale ?? 1), 1 - lengths[i] / total);
      const w = weightsAt(bd, [p.x, p.y, p.z], spec.weightFilter?.(row.t, th));
      SI.push(...w.idx); SW.push(...w.wt);
    }
  });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1;
    index.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  geo.setIndex(index);
  if (spec.flip) geo.index.array.reverse();
  geo.computeVertexNormals();
  geo.userData = { rows, cols, gap: !!spec.gap, length: total };
  return geo;
}

export function skinned(geo, mat, skeleton, name) {
  const m = new THREE.SkinnedMesh(geo, mat); m.name = name; m.bind(skeleton, new THREE.Matrix4()); return m;
}
export { smooth };
