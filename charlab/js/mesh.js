// Base-mesh faces -> THREE.BufferGeometry, with normals computed on the welded mesh (smooth across UV seams).
import * as THREE from 'three';

// Area-weighted vertex normals over the given quads, on base vertex indices.
export function baseNormals(base, pos, faces) {
  const n = new Float32Array(pos.length), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const f of faces) {
    const v = [0, 1, 2, 3].map((k) => base.fv[f * 4 + k]);
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) {
      a.fromArray(pos, v[i] * 3); b.fromArray(pos, v[j] * 3).sub(a); c.fromArray(pos, v[k] * 3).sub(a);
      b.cross(c);
      for (const q of [v[i], v[j], v[k]]) { n[q * 3] += b.x; n[q * 3 + 1] += b.y; n[q * 3 + 2] += b.z; }
    }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}

export function facesOf(base, group) {
  const g = base.groups.indexOf(group), out = [];
  for (let f = 0; f < base.fg.length; f++) if (base.fg[f] === g) out.push(f);
  return out;
}

// Build a geometry from a list of quads. `normals` are base-vertex normals; `skin` from rig.mergeWeights.
export function buildGeometry(base, pos, faces, normals, skin) {
  const key = new Map(), P = [], N = [], U = [], SI = [], SW = [], src = [], index = [];
  const vert = (v, t) => {
    const k = v * 65536 + t;
    let i = key.get(k);
    if (i === undefined) {
      i = src.length; key.set(k, i); src.push(v);
      P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); N.push(normals[v * 3], normals[v * 3 + 1], normals[v * 3 + 2]);
      U.push(base.uv[t * 2], base.uv[t * 2 + 1]);
      if (skin) for (let q = 0; q < 4; q++) { SI.push(skin.idx[v * 4 + q]); SW.push(skin.wt[v * 4 + q]); }
    }
    return i;
  };
  for (const f of faces) {
    const q = [0, 1, 2, 3].map((k) => vert(base.fv[f * 4 + k], base.ft[f * 4 + k]));
    index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); }
  g.setIndex(index);
  g.userData.src = Int32Array.from(src);
  return g;
}
