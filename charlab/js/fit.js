// Face likeness: warp the MakeHuman head so its landmarks land on the reference portraits' landmarks.
// Front portrait gives x,y; profile portrait (her right side, facing image right) gives z,y.
// The two photo->model similarity transforms are kept: the skin texture is later projected with them.
import { boneIndex } from './rig.js';

// MakeHuman base-mesh vertices for each landmark, on her LEFT (+x) side or on the midline.
export const MH_LANDMARKS = {
  eyeInner: 11486, eyeOuter: 6800, lidTop: 6929, lidBot: 6824, mouthCorner: 7129, ala: 11926,
  glabella: 227, nasion: 136, noseTip: 297, subnasale: 343, ulTop: 362, stomion: 520, llFront: 496, llBottom: 5337,
  pogonion: 733, menton: 732, earTop: 7671, tragus: 12333, earLobe: 12005, gonion: 7535,
};
const MIDLINE = new Set(['glabella', 'nasion', 'noseTip', 'subnasale', 'ulTop', 'stomion', 'llFront', 'llBottom', 'pogonion', 'menton']);

// Mirror vertex (same position with -x) for every vertex: nearest neighbour on a coarse grid.
export function mirrorMap(pos) {
  const n = pos.length / 3, cell = 0.004, grid = new Map(), key = (x, y, z) => `${Math.round(x / cell)},${Math.round(y / cell)},${Math.round(z / cell)}`;
  for (let i = 0; i < n; i++) { const k = key(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  const out = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const x = -pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], cx = Math.round(x / cell), cy = Math.round(y / cell), cz = Math.round(z / cell);
    let best = i, bd = Infinity;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const j of grid.get(`${cx + a},${cy + b},${cz + c}`) || []) {
      const d = (pos[j * 3] - x) ** 2 + (pos[j * 3 + 1] - y) ** 2 + (pos[j * 3 + 2] - z) ** 2; if (d < bd) { bd = d; best = j; }
    }
    out[i] = best;
  }
  return out;
}

// Least squares: model = s * photo + t (same s on both axes; photo y points down).
function similarity(pairs) {   // pairs: [[pu, pv, mu, mv]] with pv already negated
  const n = pairs.length; let su = 0, sv = 0, smu = 0, smv = 0;
  for (const [pu, pv, mu, mv] of pairs) { su += pu; sv += pv; smu += mu; smv += mv; }
  su /= n; sv /= n; smu /= n; smv /= n;
  let num = 0, den = 0;
  for (const [pu, pv, mu, mv] of pairs) { num += (pu - su) * (mu - smu) + (pv - sv) * (mv - smv); den += (pu - su) ** 2 + (pv - sv) ** 2; }
  const s = num / den;
  return { s, tu: smu - s * su, tv: smv - s * sv };
}

// Polyharmonic (phi = r) RBF with a linear term, one scalar field per call.
function solve(A, b) {           // Gaussian elimination with partial pivoting, in place
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (!f) continue; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  const x = new Float64Array(n);
  for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
  return x;
}
function rbf(pts, vals) {
  // drop near-duplicate control points (keep the first), then a light regularisation
  const points = [], values = [];
  pts.forEach((p, i) => { if (!points.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.0015)) { points.push(p); values.push(vals[i]); } });
  const n = points.length, N = n + 4, A = Array.from({ length: N }, () => new Float64Array(N)), b = new Float64Array(N);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) A[i][j] = Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1], points[i][2] - points[j][2]);
    A[i][n] = A[n][i] = 1; for (let k = 0; k < 3; k++) A[i][n + 1 + k] = A[n + 1 + k][i] = points[i][k];
    A[i][i] += 1e-5; b[i] = values[i];
  }
  const w = solve(A, b);
  return (x, y, z) => {
    let s = w[n] + w[n + 1] * x + w[n + 2] * y + w[n + 3] * z;
    for (let i = 0; i < n; i++) s += w[i] * Math.hypot(x - points[i][0], y - points[i][1], z - points[i][2]);
    return s;
  };
}

// For each eye: inner/outer corner and top/bottom of the lid opening, from the ring of body vertices
// that lie on the eyeball's front surface (within 6% of its radius).
import { groupVerts } from './mh.js';
function eyeMargins(ctx, P) {
  const { base, pos } = ctx, out = {};
  const body = groupVerts(base, 'body');
  for (const [side, tag] of [['l', 'L'], ['r', 'R']]) {
    const vs = groupVerts(base, `helper-${side}-eye`); const c = [0, 0, 0];
    for (const v of vs) for (let k = 0; k < 3; k++) c[k] += pos[v * 3 + k] / vs.length;
    let r = 0; for (const v of vs) r += Math.hypot(pos[v * 3] - c[0], pos[v * 3 + 1] - c[1], pos[v * 3 + 2] - c[2]) / vs.length;
    const ring = body.filter((v) => { const p = P(v), d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]); return d < r * 1.08 && p[2] > c[2] + 0.2 * r; });
    const pick = (f) => ring.reduce((a, b) => (f(P(b)) > f(P(a)) ? b : a));
    const sx = tag === 'L' ? 1 : -1;
    out[`eyeInner.${tag}`] = pick((p) => -sx * p[0]); out[`eyeOuter.${tag}`] = pick((p) => sx * p[0]);
    // the visible lid edge is the front-most vertex of each lid near the eye's vertical centre line
    const lid = (up) => ring.filter((v) => { const p = P(v); return Math.abs(p[0] - c[0]) < 0.3 * r && (up ? p[1] > c[1] : p[1] < c[1]); })
      .reduce((a, b) => (P(b)[2] > P(a)[2] ? b : a));
    out[`lidTop.${tag}`] = lid(true); out[`lidBot.${tag}`] = lid(false);
  }
  return out;
}

// After warping, push any skin that cuts into an eyeball back out to just outside its surface.
function eyeClearance(ctx, headW) {
  const { base, pos } = ctx, body = groupVerts(base, 'body');
  for (const side of ['l', 'r']) {
    const vs = groupVerts(base, `helper-${side}-eye`); const c = [0, 0, 0];
    for (const v of vs) for (let k = 0; k < 3; k++) c[k] += pos[v * 3 + k] / vs.length;
    let r = 0; for (const v of vs) r += Math.hypot(pos[v * 3] - c[0], pos[v * 3 + 1] - c[1], pos[v * 3 + 2] - c[2]) / vs.length;
    const min = r * 0.97 * 1.025;                     // eyeball is drawn at 0.97 r
    for (const v of body) {
      if (headW[v] < 0.5 || pos[v * 3 + 2] < c[2]) continue;
      const d = [pos[v * 3] - c[0], pos[v * 3 + 1] - c[1], pos[v * 3 + 2] - c[2]], l = Math.hypot(...d);
      if (l < min && l > 1e-6) for (let k = 0; k < 3; k++) pos[v * 3 + k] = c[k] + d[k] / l * min;
    }
  }
}

// Rightmost non-background pixel per row of the profile portrait (her face line), in sheet pixels.
export function traceProfile(img, box) {
  const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(img, x0, y0, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, out = new Map();
  for (let y = 0; y < h; y++) for (let x = w - 1; x >= 0; x--) {
    const i = (y * w + x) * 4;
    if (Math.max(Math.abs(d[i] - 169), Math.abs(d[i + 1] - 168), Math.abs(d[i + 2] - 169)) > 18) { out.set(y + y0, x + x0); break; }
  }
  return out;
}

// ctx: { base, pos, skin } ; face: recipe.face ; img: sheet image. Mutates ctx.pos, returns the projections.
export function fitFace(ctx, face, img, log) {
  const { pos, skin } = ctx, n = pos.length / 3;
  const mirror = mirrorMap(pos);
  const P = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
  const head = boneIndex('head'), neck = boneIndex('neck');
  const headW = new Float32Array(n);
  for (let v = 0; v < n; v++) for (let k = 0; k < 4; k++) {
    const b = skin.idx[v * 4 + k], w = skin.wt[v * 4 + k];
    if (b === head) headW[v] += w; else if (b === neck) headW[v] += 0.35 * w;
  }

  // eyelid margins: body vertices hugging the front of the eyeball (MakeHuman ids vary by eye shape)
  const lids = eyeMargins(ctx, P);
  // model landmarks, both sides
  const L = {};
  for (const [name, v] of Object.entries(MH_LANDMARKS)) { L[name + (MIDLINE.has(name) ? '' : '.L')] = v; if (!MIDLINE.has(name)) L[name + '.R'] = mirror[v]; }
  Object.assign(L, lids);
  const F = face.front, S = face.side;
  const frontPt = (name) => { const base = name.replace(/\.[LR]$/, ''), side = name.endsWith('.R') ? 'R' : 'L'; const p = F[base]; if (!p) return null; return Array.isArray(p[0]) ? p[side === 'L' ? 0 : 1] : p; };

  // 1. similarity transforms photo -> model
  const fp = [], sp = [];
  for (const [name, v] of Object.entries(L)) {
    const f = frontPt(name); const m = P(v);
    if (f && f[0] !== null) fp.push([f[0] - face.frontMid, -f[1], m[0], m[1]]);
    const s = S[name.replace(/\.[LR]$/, '')];
    if (s && !name.endsWith('.L')) sp.push([s[0], -s[1], m[2], m[1]]);
  }
  const T = similarity(fp), U = similarity(sp);
  log(`face fit: front ${T.s.toFixed(5)} m/px, profile ${U.s.toFixed(5)} m/px (${fp.length}/${sp.length} landmarks)`);
  const fromFront = (px, py) => [T.s * (px - face.frontMid) + T.tu, -T.s * py + T.tv];
  const fromSide = (px, py) => [U.s * px + U.tu, -U.s * py + U.tv];

  // 2. overall face width: photo face contour vs model silhouette, as one x scale for the head
  const earZ = pos[MH_LANDMARKS.tragus * 3 + 2] + 0.006;   // in front of the ears
  const silhouette = (y) => {      // widest front-half vertex near height y
    let best = -1, bx = 0;
    for (let v = 0; v < n; v++) if (headW[v] > 0.5 && Math.abs(pos[v * 3 + 1] - y) < 0.0025 && pos[v * 3 + 2] > earZ && pos[v * 3] > bx && pos[v * 3] < 0.09) { bx = pos[v * 3]; best = v; }
    return best;
  };
  let ratio = 0, cnt = 0;
  for (const [py, half] of face.contour) {
    if (py > (face.widthBelow ?? 890)) continue;       // overall width from the cheeks/jaw; the chin is left to the warp
    const [, y] = fromFront(face.frontMid, py), v = silhouette(y);
    if (v >= 0) { ratio += (half * T.s) / pos[v * 3]; cnt++; }
  }
  ratio /= cnt;
  const cx = 0;
  for (let v = 0; v < n; v++) if (headW[v] > 0) pos[v * 3] = cx + (pos[v * 3] - cx) * (1 + (ratio - 1) * Math.min(1, headW[v]));
  log(`face fit: head width x${ratio.toFixed(3)}`);

  // 3. control points: landmarks (+ face contour + dense profile) with displacements; anchors at the back
  const cx_ = [], cy_ = [], cz_ = [];  // [point, displacement]
  for (const [name, v] of Object.entries(L)) {
    const m = P(v), f = frontPt(name), s = S[name.replace(/\.[LR]$/, '')];
    if (f) { const [x, y] = fromFront(...f); if (f[0] !== null) cx_.push([m, x - m[0]]); cy_.push([m, y - m[1]]); }
    if (s) { const [z, y] = fromSide(...s); cz_.push([m, z - m[2]]); if (!f) cy_.push([m, y - m[1]]); }
    const d = (a) => (a.length && a[a.length - 1][0] === m ? a[a.length - 1][1] : NaN).toFixed(4);
    log(`  ${name}: dx ${d(cx_)} dy ${d(cy_)} dz ${d(cz_)}`);
  }
  for (const [py, half] of face.contour) {
    const [, y] = fromFront(face.frontMid, py), v = silhouette(y);
    if (v < 0) continue;
    for (const vv of [v, mirror[v]]) { const m = P(vv); cx_.push([m, Math.sign(m[0]) * half * T.s - m[0]]); }
  }
  const trace = traceProfile(img, face.sideBox);
  const midFront = [];             // front-surface midline vertices
  for (let v = 0; v < n; v++) if (Math.abs(pos[v * 3]) < 1e-5 && headW[v] > 0.9) midFront.push(v);
  for (const [a, b] of face.denseProfile) {
    const [, ya] = fromSide(0, a), [, yb] = fromSide(0, b);
    // per height band keep the most forward midline vertex
    const bands = new Map();
    for (const v of midFront) { const y = pos[v * 3 + 1]; if (y > ya || y < yb) continue; const k = Math.round(y / 0.003); if (!bands.has(k) || pos[v * 3 + 2] > pos[bands.get(k) * 3 + 2]) bands.set(k, v); }
    for (const v of bands.values()) {
      const m = P(v), py = Math.round((U.tv - m[1]) / U.s), px = trace.get(py);
      const dz = px ? fromSide(px, py)[0] - m[2] : NaN;
      if (Math.abs(dz) < 0.008) cz_.push([m, dz]);         // skip tracing glitches
    }
  }
  // anchors: back of skull, crown and lower neck stay put
  const anchors = [];
  for (let v = 0; v < n; v += 7) {
    if (headW[v] < 0.02) continue;
    const z = pos[v * 3 + 2], y = pos[v * 3 + 1];
    if (z < -0.01 || headW[v] < 0.3) anchors.push(P(v));
  }
  const chosen = anchors.filter((_, i) => i % Math.ceil(anchors.length / 60) === 0);
  for (const a of chosen) { cx_.push([a, 0]); cy_.push([a, 0]); cz_.push([a, 0]); }
  const fx = rbf(cx_.map((c) => c[0]), cx_.map((c) => c[1]));
  const fy = rbf(cy_.map((c) => c[0]), cy_.map((c) => c[1]));
  const fz = rbf(cz_.map((c) => c[0]), cz_.map((c) => c[1]));
  log(`face fit: ${cx_.length}/${cy_.length}/${cz_.length} controls`);
  const mx = (c) => Math.max(...c.map((e) => Math.abs(e[1]))).toFixed(4);
  log(`face fit: max displacement x ${mx(cx_)} y ${mx(cy_)} z ${mx(cz_)}`);

  // 4. warp every vertex carrying head weight (body, eyes, lashes, joints helpers)
  for (let v = 0; v < n; v++) {
    const w = Math.min(1, headW[v]); if (w <= 0) continue;
    const [x, y, z] = P(v);
    pos[v * 3] += w * fx(x, y, z); pos[v * 3 + 1] += w * fy(x, y, z); pos[v * 3 + 2] += w * fz(x, y, z);
  }
  let big = 0; for (let v = 0; v < n; v++) if (headW[v] > 0) big = Math.max(big, Math.abs(fx(pos[v*3],pos[v*3+1],pos[v*3+2])));
  log(`face fit: residual field max ${big.toFixed(4)}`);
  // keep the head exactly symmetric
  for (let v = 0; v < n; v++) {
    const m = mirror[v]; if (m <= v) continue;
    const ax = (pos[v * 3] - pos[m * 3]) / 2, ay = (pos[v * 3 + 1] + pos[m * 3 + 1]) / 2, az = (pos[v * 3 + 2] + pos[m * 3 + 2]) / 2;
    pos[v * 3] = ax; pos[m * 3] = -ax; pos[v * 3 + 1] = pos[m * 3 + 1] = ay; pos[v * 3 + 2] = pos[m * 3 + 2] = az;
  }
  // centre each eyeball on the photo's pupil (x, y), keeping its depth
  for (const [side, k] of [['l', 0], ['r', 1]]) {
    const vs = groupVerts(ctx.base, `helper-${side}-eye`); const c = [0, 0];
    for (const v of vs) { c[0] += pos[v * 3] / vs.length; c[1] += pos[v * 3 + 1] / vs.length; }
    const [tx, ty] = fromFront(...face.front.pupil[k]);
    for (const v of vs) { pos[v * 3] += tx - c[0]; pos[v * 3 + 1] += ty - c[1]; pos[v * 3 + 2] -= face.eyeBack ?? 0.0015; }
  }
  eyeClearance(ctx, headW);
  const toF = (x, y) => [(x - T.tu) / T.s + face.frontMid, (T.tv - y) / T.s];
  for (const [k, v] of Object.entries(lids)) { const p = P(v); log(`  lid ${k} v${v} -> photo ${toF(p[0], p[1]).map((a) => a.toFixed(1))} z ${p[2].toFixed(4)}`); }
  const after = eyeMargins(ctx, P);
  for (const [k, v] of Object.entries(after)) { const p = P(v); log(`  after ${k} v${v} -> photo ${toF(p[0], p[1]).map((a) => a.toFixed(1))}`); }
  return {
    mirror, headW, faceZ: pos[MH_LANDMARKS.tragus * 3 + 2],
    browY: pos[MH_LANDMARKS.glabella * 3 + 1] + 0.012, earTopY: pos[MH_LANDMARKS.tragus * 3 + 1] + 0.02,
    // model point -> sheet pixel, for texture projection
    toFront: (x, y) => [(x - T.tu) / T.s + face.frontMid, (T.tv - y) / T.s],
    toSide: (z, y) => [(z - U.tu) / U.s, (U.tv - y) / U.s],
    T, U,
  };
}
