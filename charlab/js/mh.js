// MakeHuman CC0 asset reader: base mesh (keeping original vertex indices), targets, joints, skin weights.
// Positions are kept in one Float32Array over all 19158 base vertices (body + helpers), in metres.
const MH = new URL('../makehuman/data/', import.meta.url).href;
const text = async (p) => { const r = await fetch(MH + p); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.text(); };

export async function loadBase() {
  const src = await text('3dobjs/base.obj');
  const pos = [], uv = [], fv = [], ft = [], fg = [], groups = [];
  let g = -1;
  for (const line of src.split('\n')) {
    const c = line.charCodeAt(0);
    if (c === 118) {                                   // v / vt
      const p = line.trim().split(/\s+/);
      if (p[0] === 'v') pos.push(+p[1] * 0.1, +p[2] * 0.1, +p[3] * 0.1);   // decimetres -> metres
      else if (p[0] === 'vt') uv.push(+p[1], +p[2]);
    } else if (c === 103) {                         // a group may be reopened later in the file
      const name = line.trim().split(/\s+/)[1]; g = groups.indexOf(name); if (g < 0) { groups.push(name); g = groups.length - 1; }
    }
    else if (c === 102) {
      const p = line.trim().split(/\s+/).slice(1);
      if (p.length !== 4) throw new Error('expected quads');
      for (const t of p) { const [a, b] = t.split('/'); fv.push(+a - 1); ft.push(+b - 1); }
      fg.push(g);
    }
  }
  return { pos: new Float32Array(pos), uv: new Float32Array(uv), fv: Int32Array.from(fv), ft: Int32Array.from(ft), fg: Int32Array.from(fg), groups };
}

export async function loadTarget(path) {
  const src = await text(`targets/${path}.target`), idx = [], d = [];
  for (const line of src.split('\n')) {
    if (!line || line[0] === '#') continue;
    const p = line.trim().split(/\s+/);
    if (p.length < 4) continue;
    idx.push(+p[0]); d.push(+p[1] * 0.1, +p[2] * 0.1, +p[3] * 0.1);
  }
  return { idx: Int32Array.from(idx), d: new Float32Array(d) };
}

export function applyTarget(pos, t, w) {
  for (let k = 0; k < t.idx.length; k++) {
    const i = t.idx[k] * 3;
    pos[i] += t.d[k * 3] * w; pos[i + 1] += t.d[k * 3 + 1] * w; pos[i + 2] += t.d[k * 3 + 2] * w;
  }
}

export async function loadSkeleton() {
  const skel = JSON.parse(await text('rigs/default.mhskel'));
  const weights = JSON.parse(await text('rigs/default_weights.mhw')).weights;
  return { bones: skel.bones, joints: skel.joints, weights };
}

// Position of a named MakeHuman joint (mean of its helper vertices), from the current positions.
export function joint(pos, skel, name) {
  const vs = skel.joints[name]; let x = 0, y = 0, z = 0;
  for (const v of vs) { x += pos[v * 3]; y += pos[v * 3 + 1]; z += pos[v * 3 + 2]; }
  return [x / vs.length, y / vs.length, z / vs.length];
}
export const boneHead = (pos, skel, b) => joint(pos, skel, skel.bones[b].head);
export const boneTail = (pos, skel, b) => joint(pos, skel, skel.bones[b].tail);

// Vertices of a face group (e.g. 'helper-l-eye').
export function groupVerts(base, name) {
  const g = base.groups.indexOf(name), s = new Set();
  for (let f = 0; f < base.fg.length; f++) if (base.fg[f] === g) for (let k = 0; k < 4; k++) s.add(base.fv[f * 4 + k]);
  return [...s];
}
