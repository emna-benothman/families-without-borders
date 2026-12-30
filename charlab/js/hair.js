// Procedural hair: scalp shell (hairline taken from the photos' own hair pixels), strand cards flowing
// to the bun, a looped messy bun, and loose curly tendrils. One alpha-tested strand texture, head-skinned.
import * as THREE from 'three';
import { groupVerts } from './mh.js';
import { boneIndex } from './rig.js';
import { MH_LANDMARKS } from './fit.js';
import { bakeSkin } from './skin.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Strand texture: columns of fine strands (alpha gaps between clumps), tips fading at v = 0.
export function strandTexture(color, seed = 4) {
  const W = 256, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = `rgb(${color.map((x) => x * 255).join(',')})`; g.fillRect(0, 0, W, H);
  const img = g.getImageData(0, 0, W, H), d = img.data;
  const col = new Float32Array(W), alpha = new Float32Array(W);
  for (let x = 0; x < W; x++) { col[x] = 0.75 + 0.5 * r(); alpha[x] = 1; }
  for (let k = 0; k < 90; k++) { const x0 = Math.floor(r() * W), w = 1 + Math.floor(r() * 2); for (let x = x0; x < x0 + w; x++) alpha[x % W] = 0.15 + 0.3 * r(); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, wave = Math.sin(y * 0.02 + x * 0.7) * 0.06;
    const bright = col[x] + wave + (r() - 0.5) * 0.08 + 0.25 * Math.exp(-(((y % 300) - 150) ** 2) / 900) * (0.5 + 0.5 * Math.sin(x));
    d[i] = Math.min(255, d[i] * bright); d[i + 1] = Math.min(255, d[i + 1] * bright); d[i + 2] = Math.min(255, d[i + 2] * bright);
    const tip = Math.min(1, (H - y) / 140);                    // v = 0 is the bottom row: strand tips thin out there
    const edge = Math.min(1, x / 14, (W - x) / 14);
    d[i + 3] = 255 * Math.min(1, alpha[x] * Math.min(1, tip * (0.6 + 0.4 * r())) * (0.4 + 0.6 * edge) * 1.3);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// Ribbon along points; normals point away from `centre` (or along `out`). u across [u0,u1], v along [0,1] (1 = root).
function ribbon(points, widths, centre, u0, u1, out) {
  const P = [], U = [], idx = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i], t = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
    const o = out ? out.clone() : p.clone().sub(centre).normalize();
    const side = new THREE.Vector3().crossVectors(t, o).normalize().multiplyScalar(widths[i] / 2);
    P.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z);
    const v = 1 - i / (points.length - 1); U.push(u0, v, u1, v);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  return { P, U, idx };
}
function merge(list) {
  const P = [], U = [], idx = []; let off = 0;
  for (const r of list) { P.push(...r.P); U.push(...r.U); for (const i of r.idx) idx.push(i + off); off += r.P.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function headSkin(geo) {
  const n = geo.attributes.position.count, h = boneIndex('head');
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4).map((_, i) => (i % 4 ? 0 : h)), 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
  return geo;
}

// Is this sheet pixel hair? (dark, low-saturation brown)
function hairMask(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, img.width, img.height).data;
  return (px, py, lim = 0.25) => {
    const x = Math.round(px), y = Math.round(py); if (x < 0 || y < 0 || x >= img.width || y >= img.height) return false;
    const i = (y * img.width + x) * 4, l = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
    return l < lim;
  };
}

// Is this sheet pixel part of her (anything but the flat grey backdrop)? The mask is opened (eroded, then
// dilated) by `open` px, so thin loose curls do not inflate the hair volume built from it.
function foreground(img, open = 0) {
  const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, W, H).data;
  let m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = Math.max(Math.abs(d[i * 4] - 169), Math.abs(d[i * 4 + 1] - 168), Math.abs(d[i * 4 + 2] - 169)) > 16 ? 1 : 0;
  const pass = (src, horiz, keep) => {               // separable min (keep=0) / max (keep=1) filter
    const out = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v = keep ? 0 : 1;
      for (let k = -open; k <= open; k++) { const xx = horiz ? x + k : x, yy = horiz ? y : y + k; const s = xx < 0 || yy < 0 || xx >= W || yy >= H ? 0 : src[yy * W + xx]; if (keep ? s : !s) { v = keep ? 1 : 0; break; } }
      out[y * W + x] = v;
    }
    return out;
  };
  if (open > 0) m = pass(pass(pass(pass(m, true, 0), false, 0), true, 1), false, 1);
  return (px, py) => { const x = Math.round(px), y = Math.round(py); return x >= 0 && y >= 0 && x < W && y < H && m[y * W + x] === 1; };
}

export function buildHair(ctx, img, recipe, renderer) {
  const { base, pos, fit, skeleton } = ctx, hr = recipe.hair, face = recipe.face;
  const r = rng(hr.seed || 7);
  const isHair = hairMask(img);
  const P = (v) => new THREE.Vector3(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
  const trL = P(MH_LANDMARKS.tragus), trR = trL.clone().setX(-trL.x);
  const C = trL.clone().add(trR).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.025, 0.005));   // head centre
  const toW = (px, py) => { const [z, y] = [fit.U.s * px + fit.U.tu, -fit.U.s * py + fit.U.tv]; return new THREE.Vector3(0, y, z); };
  const bun = toW(...hr.bunCentre); bun.x = 0;
  const bunR = hr.bunRadius;

  // ---------- scalp: head vertices the photos show as hair, plus everything behind the ears above the nape ----------
  const body = groupVerts(base, 'body'), headW = fit.headW, browY = fit.toFront ? null : null;
  const nTmp = new THREE.Vector3(), scalp = new Set();
  const nape = P(MH_LANDMARKS.earLobe).y + hr.napeAbove;
  for (const v of body) {
    const p = P(v); nTmp.copy(p).sub(C).normalize();
    if (headW[v] < (nTmp.z < -0.2 ? 0.45 : 0.95)) continue;      // the back of the skull shares weight with the neck
    if (p.y < nape) continue;
    let hair;
    const [fx, fy] = fit.toFront(p.x, p.y), [ecx, ecy, erx, ery] = face.faceEllipse;
    const inFace = Math.hypot((fx - ecx) / erx, (fy - ecy) / ery) < 1.0 && nTmp.z > -0.1;   // brows, lashes, nostrils are not hair
    if (inFace) continue;
    if (nTmp.z > 0.1 && p.y < P(MH_LANDMARKS.glabella).y + 0.01) continue;   // nothing in front below the brow line
    if (nTmp.z > 0.35) hair = isHair(fx, fy) && p.y > hr.minFrontY;      // forehead hairline from the front photo
    else if (nTmp.z > -0.25) { const [sx, sy] = fit.toSide(p.z, p.y); hair = isHair(sx, sy, hr.sideHairLum ?? 0.25) || p.y > C.y + 0.055; }   // sides from the profile
    else hair = true;                                                                        // back of the head
    if (hair && Math.abs(p.x) > Math.abs(trL.x) - 0.012 && Math.abs(p.y - trL.y) < 0.02 && p.z < trL.z + 0.02 && p.z > trL.z - 0.03) hair = false;   // ears
    if (hair) scalp.add(v);
  }
  // shell faces: body quads with all four vertices on the scalp
  const quads = [];
  const gi = base.groups.indexOf('body');
  for (let f = 0; f < base.fg.length; f++) if (base.fg[f] === gi) { const vs = [0, 1, 2, 3].map((k) => base.fv[f * 4 + k]); if (vs.every((v) => scalp.has(v))) { vs.f = f; quads.push(vs); } }
  // distance (in edges) from the hairline, for a soft, thin edge
  const nb = new Map(); for (const q of quads) for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; if (!nb.has(a)) nb.set(a, new Set()); if (!nb.has(b)) nb.set(b, new Set()); nb.get(a).add(b); nb.get(b).add(a); }
  const edgeCount = new Map(); for (const q of quads) for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4], key = a < b ? `${a},${b}` : `${b},${a}`; edgeCount.set(key, (edgeCount.get(key) || 0) + 1); }
  const dist = new Map(); let frontier = [];
  for (const [key, c] of edgeCount) if (c === 1) for (const v of key.split(',').map(Number)) if (!dist.has(v)) { dist.set(v, 0); frontier.push(v); }
  for (let d = 1; frontier.length; d++) { const next = []; for (const v of frontier) for (const u of nb.get(v) || []) if (!dist.has(u)) { dist.set(u, d); next.push(u); } frontier = next; }
  // Shell = visual hull of the two portraits over the scalp. Each scalp quad is split into an N x N grid
  // (the MakeHuman scalp is coarse); every grid point marches outward from the head centre until it leaves
  // her silhouette in the front or the profile photo, so the shell carries the real volume of her hair.
  const N = hr.subdiv || 3, isFg = foreground(img, hr.maskOpen ?? 4), cap = hr.maxThick || 0.075;
  const gKey = new Map(), G = [];                     // grid vertices: { p, d (hairline distance), nb:Set }
  const gVert = (p, d) => { const k = `${Math.round(p.x * 2e5)},${Math.round(p.y * 2e5)},${Math.round(p.z * 2e5)}`; let i = gKey.get(k); if (i === undefined) { i = G.length; gKey.set(k, i); G.push({ p, d, nb: new Set() }); } else G[i].d = Math.min(G[i].d, d); return i; };
  const gFaces = [];                                  // [i00, i10, i11, i01, uv00, uv10, uv11, uv01]
  const bil = (a, b, c, d, u, v) => a.clone().multiplyScalar((1 - u) * (1 - v)).addScaledVector(b, u * (1 - v)).addScaledVector(c, u * v).addScaledVector(d, (1 - u) * v);
  for (const q of quads) {
    const cp = q.map((v) => P(v)), cd = q.map((v) => dist.get(v) ?? 9), cuv = q.map((v, k) => { const t = base.ft[q.f * 4 + k]; return new THREE.Vector3(base.uv[t * 2], base.uv[t * 2 + 1], 0); });
    const id = [], uv = [];
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) {
      const u = x / N, v = y / N, dd = cd[0] * (1 - u) * (1 - v) + cd[1] * u * (1 - v) + cd[2] * u * v + cd[3] * (1 - u) * v;
      id.push(gVert(bil(...cp, u, v), dd)); uv.push(bil(...cuv, u, v));
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = y * (N + 1) + x, b = a + 1, c = a + N + 2, d = a + N + 1;
      gFaces.push([id[a], id[b], id[c], id[d], uv[a], uv[b], uv[c], uv[d]]);
      for (const [m, n] of [[a, b], [b, c], [c, d], [d, a]]) { G[id[m]].nb.add(id[n]); G[id[n]].nb.add(id[m]); }
    }
  }
  const gEdge = new Map(); for (const f of gFaces) for (let k = 0; k < 4; k++) { const a = f[k], b = f[(k + 1) % 4], key = a < b ? `${a},${b}` : `${b},${a}`; gEdge.set(key, (gEdge.get(key) || 0) + 1); }
  const border = new Set(); for (const [key, c] of gEdge) if (c === 1) for (const v of key.split(',')) border.add(+v);
  const inside = (q) => { const [fx, fy] = fit.toFront(q.x, q.y), [sx, sy] = fit.toSide(q.z, q.y); return isFg(fx, fy) && isFg(sx, sy); };
  let T = G.map(({ p }) => { const o = p.clone().sub(C).normalize(), q = new THREE.Vector3(); let t = 0; while (t < cap) { q.copy(p).addScaledVector(o, t + 0.001); if (!inside(q)) break; t += 0.001; } return t; });
  { const a = [...T].sort((x, y) => x - y); fetch('/log', { method: 'POST', body: `hull n=${a.length} p10=${a[a.length * 0.1 | 0]} med=${a[a.length / 2 | 0]} p90=${a[a.length * 0.9 | 0]}` }); }
  for (let it = 0; it < (hr.depthSmooth ?? 8); it++) T = T.map((t, i) => { let a = 0; for (const u of G[i].nb) a += T[u]; return 0.5 * t + 0.5 * a / G[i].nb.size; });
  let S = G.map(({ p, d }, i) => p.clone().addScaledVector(p.clone().sub(C).normalize(),
    Math.max(hr.thickMin ?? 0.004, T[i] * (hr.hullScale ?? 0.95)) * THREE.MathUtils.smoothstep(d, 0, hr.edgeTaper ?? 2) + 0.0012));
  for (let it = 0; it < (hr.shellSmooth ?? 6); it++) for (const f of [0.5, -0.53]) {    // Taubin: smooth without shrinking
    S = S.map((p, i) => { if (border.has(i)) return p; const q = new THREE.Vector3(); for (const u of G[i].nb) q.add(S[u]); return p.clone().lerp(q.divideScalar(G[i].nb.size), f); });
  }
  const shellPos = new Map(); for (const v of nb.keys()) { const i = gKey.get(`${Math.round(P(v).x * 2e5)},${Math.round(P(v).y * 2e5)},${Math.round(P(v).z * 2e5)}`); if (i !== undefined) shellPos.set(v, S[i]); }
  const vn = S.map(() => new THREE.Vector3());
  for (const f of gFaces) { const n = new THREE.Vector3().crossVectors(S[f[2]].clone().sub(S[f[0]]), S[f[3]].clone().sub(S[f[1]])); for (let k = 0; k < 4; k++) vn[f[k]].add(n); }
  let sign = 0; vn.forEach((n, i) => { sign += n.dot(S[i].clone().sub(C)); });
  vn.forEach((n) => n.normalize().multiplyScalar(sign < 0 ? -1 : 1));
  const SP = [], SU = [], SI = [], SN = [], SC = [];
  for (const f of gFaces) {
    const b0 = SP.length / 3;
    for (let k = 0; k < 4; k++) { const p = S[f[k]], n = vn[f[k]], t = f[4 + k]; SP.push(p.x, p.y, p.z); SN.push(n.x, n.y, n.z); SU.push(t.x, t.y); SC.push(1, 1, 1, THREE.MathUtils.smoothstep(G[f[k]].d, 0, hr.edgeFade ?? 1.2)); }
    if (sign < 0) SI.push(b0, b0 + 2, b0 + 1, b0, b0 + 3, b0 + 2); else SI.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
  }
  const shellGeo = new THREE.BufferGeometry(); shellGeo.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); shellGeo.setAttribute('uv', new THREE.Float32BufferAttribute(SU, 2)); shellGeo.setIndex(SI);
  shellGeo.setAttribute('normal', new THREE.Float32BufferAttribute(SN, 3));
  shellGeo.setAttribute('color', new THREE.Float32BufferAttribute(SC, 4));   // alpha fades the hairline edge into the photo hairline painted on the skin

  const hairColor = hr.color;
  const tex = strandTexture(hairColor, 4);
  // the photos' own hair, projected onto the shell (front + profile), dark hair colour elsewhere
  const baked = bakeSkin(renderer, shellGeo, img, fit, face, 1024, { mode: 'hair', fill: hairColor.map((c) => c * 0.9), sideBox: hr.sideBox, frontBox: hr.frontBox, back: hr.back });
  const shellMat = new THREE.MeshStandardMaterial({ name: 'M_HairBase', map: baked.texture, roughness: 0.88, envMapIntensity: 0.35, vertexColors: true, transparent: true });
  const bunMat = new THREE.MeshStandardMaterial({ name: 'M_HairBun', map: tex, roughness: 0.65, color: '#8f8580' });
  const cardMat = new THREE.MeshStandardMaterial({ name: 'M_Hair', map: tex, roughness: 0.62, alphaTest: 0.42, side: THREE.DoubleSide, color: '#968b85' });

  // ---------- strand cards: from the hairline back over the shell into the bun ----------
  const shellVerts = [...shellPos.values()];
  const radiusAt = (d) => { let best = 0, br = 0; for (const p of shellVerts) { const q = p.clone().sub(C), l = q.length(), c = q.dot(d) / l; if (c > best) { best = c; br = l; } } return br; };
  const starts = [...dist.entries()].filter(([, d]) => d >= 3 && d <= 6).map(([v]) => v);
  const cards = [];
  for (let k = 0; k < hr.cards; k++) {
    const v = starts[Math.floor(r() * starts.length)] ?? [...shellPos.keys()][Math.floor(r() * shellPos.size)];
    const d0 = shellPos.get(v).clone().sub(C).normalize(), pts = [], widths = [];
    const lift = 0.0004 + r() * 0.0014, w = 0.004 + r() * 0.005;
    const target = bun.clone().add(new THREE.Vector3((r() - 0.5) * bunR, (r() - 0.5) * bunR, (r() - 0.5) * bunR * 0.6)).sub(C).normalize();
    for (let i = 0; i <= 20; i++) {
      const t = i / 20, d = d0.clone().lerp(target, t * 0.92).normalize();
      const rad = radiusAt(d) + lift + Math.sin(t * Math.PI) * 0.0015;
      pts.push(C.clone().addScaledVector(d, rad)); widths.push(w * (1 - 0.5 * t));
    }
    pts.reverse(); widths.reverse();                 // root (v = 1) at the bun, tips at the hairline
    const u0 = Math.floor(r() * 12) / 12; cards.push(ribbon(pts, widths, C, u0, u0 + 1 / 12));
  }

  // ---------- bun: a core plus looped strands ----------
  const bunAxis = bun.clone().sub(C).normalize();
  const core = new THREE.SphereGeometry(bunR * 0.8, 24, 18); core.scale(1.15, 1.0, 0.85);
  const coreUv = core.attributes.uv; for (let i = 0; i < coreUv.count; i++) coreUv.setXY(i, coreUv.getX(i) * 5, coreUv.getY(i));
  core.lookAt(bunAxis); core.translate(bun.x, bun.y, bun.z);
  const loops = [];
  for (let k = 0; k < hr.bunLoops; k++) {
    const axis = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), rho = bunR * (0.4 + 0.5 * r());
    const centre = bun.clone().add(new THREE.Vector3((r() - 0.5) * 1.2, r() - 0.5, (r() - 0.3) * 0.7).multiplyScalar(bunR * 0.75));
    const a1 = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 1, 0.2)).normalize(), a2 = new THREE.Vector3().crossVectors(axis, a1);
    const pts = [], widths = [], turns = 1.2 + r() * 0.6, start = r() * 6.28;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, ang = start + t * turns * Math.PI * 2, rr = rho * (1 - 0.25 * t);
      const p = centre.clone().addScaledVector(a1, Math.cos(ang) * rr).addScaledVector(a2, Math.sin(ang) * rr);
      // keep loops on/above the bun surface
      const q = p.clone().sub(bun); if (q.length() < bunR * 0.75) p.copy(bun).addScaledVector(q.normalize(), bunR * 0.75 + 0.002);
      pts.push(p); widths.push((0.008 + 0.007 * r()) * (1 - 0.6 * t));
    }
    const u0 = Math.floor(r() * 6) / 6; loops.push(ribbon(pts, widths, bun, u0, u0 + 1 / 6));
  }

  // ---------- loose tendrils: temples and nape ----------
  const tendrils = [];
  for (const t of hr.tendrils) {
    // from/to are sheet pixels: [front x, front y, profile x]
    const W3 = ([fx, fy, sx]) => new THREE.Vector3(fit.T.s * (fx - face.frontMid) + fit.T.tu, -fit.T.s * fy + fit.T.tv, fit.U.s * sx + fit.U.tu);
    const s = W3(t.from), e = W3(t.to), pts = [], widths = [];
    const dir = e.clone().sub(s), L = dir.length(); dir.normalize();
    const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1)).normalize(), fwd = new THREE.Vector3().crossVectors(side, dir);
    for (let i = 0; i <= 30; i++) {
      const u = i / 30, a = u * t.turns * Math.PI * 2, rr = t.curl * (0.4 + 0.6 * u);
      pts.push(s.clone().addScaledVector(dir, L * u).addScaledVector(side, Math.cos(a) * rr).addScaledVector(fwd, Math.sin(a) * rr * 0.7));
      widths.push(t.width * (1 - 0.7 * u));
    }
    for (const mirror of t.mirror ? [1, -1] : [1]) {
      const m = pts.map((p) => p.clone().setX(p.x * mirror));
      const u0 = Math.floor(r() * 6) / 6; tendrils.push(ribbon(m, widths, null, u0, u0 + 1 / 6, new THREE.Vector3(0, 0, 1)));
    }
  }

  const coreMesh = new THREE.SkinnedMesh(headSkin(core), bunMat); coreMesh.name = 'HairBun';
  const shell = new THREE.SkinnedMesh(headSkin(shellGeo), shellMat); shell.name = 'HairShell';
  const strands = new THREE.SkinnedMesh(headSkin(merge([...cards, ...loops, ...tendrils])), cardMat); strands.name = 'HairStrands';
  for (const m of [shell, coreMesh, strands]) m.bind(skeleton, new THREE.Matrix4());
  return { parts: [shell, coreMesh, strands], C, bun };
}
