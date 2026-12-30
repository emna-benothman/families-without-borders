// The mother's clothes, built from her sheet measurements (sheet px -> metres: (637 - y) / 411.3).
// Olive open coat with embroidered front/hem bands and bell sleeves, cream tunic with neck embroidery,
// wide cream trousers, cream loafers.
import * as THREE from 'three';
import { bodyData, torsoGarment, tubeGarment, skinned, smooth } from './garments.js';
import { paintCloth, stripe, clothMaterial, sheetMean } from './fabric.js';
import { buildGeometry, baseNormals, facesOf } from './mesh.js';
import { boneIndex } from './rig.js';

const PPM = 582 / 1.415, H = (py) => (637 - py) / PPM;
const TAU = Math.PI * 2;

export function buildOutfit(ctx, sheet) {
  const bd = bodyData(ctx);
  const J = (n) => ctx.skeleton.bones[boneIndex(n)].getWorldPosition(new THREE.Vector3());
  const neckY = J('neck').y, hipY = J('hips').y, crotch = J('thigh.L').y - 0.07;
  const armpit = J('upper_arm.L').y - 0.05, xLimit = J('upper_arm.L').x - 0.025;
  const parts = [], hideTests = [];

  // ---------- trousers ----------
  const trousersColor = sheetMean(sheet, [848, 520, 880, 590]).map((c, i) => c * [0.93, 0.9, 0.86][i]);
  const tro = paintCloth({ w: 512, h: 1024, color: trousersColor, mottle: 0.08, weave: 2.5, seed: 5 });
  const trouserGeos = [], trouserMat = clothMaterial('M_Trousers', tro.color, tro.height, { sheen: 0.25, sheenColor: '#d8c8b0', roughness: 0.9 });
  for (const s of ['L', 'R']) {
    const sx = s === 'L' ? 1 : -1, foot = J(`foot.${s}`);
    const geo = tubeGarment(bd, {
      path: [J(`thigh.${s}`).add(new THREE.Vector3(0, 0.06, 0)), J(`shin.${s}`), foot, new THREE.Vector3(foot.x, 0.025, foot.z + 0.02)],
      front: new THREE.Vector3(0, 0, 1), rings: 40, N: 40,
      filter: (v) => bd.is(v, [`thigh.${s}`, `shin.${s}`, 'hips']) && sx * bd.pos[v * 3] > 0,
      ease: (t) => 0.012, minRadius: (t) => 0.052 + 0.022 * t,
      folds: (t, th) => (0.002 + 0.004 * t) * Math.sin(th * 7 + t * 3 * sx) + 0.003 * smooth(0.9, 1, t) * Math.sin(th * 3),
      shape: (p) => { if (sx * p.x < 0.004) p.x = sx * 0.004; },
    });
    trouserGeos.push(geo);
    parts.push(skinned(geo, trouserMat, ctx.skeleton, `Trousers_${s}`));
  }

  // ---------- tunic ----------
  const tunicColor = sheetMean(sheet, [882, 285, 925, 318]).map((c, i) => c * [0.93, 0.9, 0.86][i]);
  const tun = paintCloth({ w: 1024, h: 1024, color: tunicColor, mottle: 0.07, weave: 2.5, seed: 3 });
  {
    const g = tun.color.getContext('2d');
    // neck embroidery panel (front centre is u = 0.5): only the stitches, lifted off the sheet by darkness
    const len = neckY - 0.004 - H(322), wPx = (0.126 / 0.95) * 1024, hPx = (105 / PPM / len) * 1024;
    const e = document.createElement('canvas'); e.width = 52; e.height = 105;
    const eg = e.getContext('2d'); eg.drawImage(sheet, 878, 158, 52, 105, 0, 0, 52, 105);
    const d = eg.getImageData(0, 0, 52, 105), baseLum = 0.3 * tunicColor[0] + 0.59 * tunicColor[1] + 0.11 * tunicColor[2];
    for (let i = 0; i < d.data.length; i += 4) {
      const lum = (0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2]) / 255;
      d.data[i + 3] = 255 * Math.min(1, Math.max(0, (baseLum - lum - 0.06) / 0.22));
    }
    eg.putImageData(d, 0, 0);
    g.drawImage(e, 512 - wPx / 2, 0, wPx, hPx);
    g.fillStyle = 'rgba(70,52,40,0.85)'; g.fillRect(511, 0, 2.5, hPx * 0.42);          // the neckline slit
  }
  const tunicGeo = torsoGarment(bd, {
    yTop: neckY - 0.004, yHem: H(322), crotch, armpit, xLimit, rings: 46, N: 72, thOffset: Math.PI, hang: 0.25,
    ease: (t) => 0.005 + 0.006 * smooth(0.55, 1, t), flare: (t) => 0.006 * smooth(0.6, 1, t),
    folds: (t, th) => 0.0025 * smooth(0.5, 1, t) * Math.sin(th * 9 + 1.3),
    shape: (p, t, th, u) => {
      const k = Math.max(0, Math.abs(p.x) - 0.045); p.y -= k * 0.62 * (1 - smooth(0, 0.22, t));
      p.y -= 0.018 * Math.max(0, 1 - t / 0.08) * Math.exp(-(((u - 0.5) / 0.11) ** 2));   // rounded front neckline
    },
    under: trouserGeos.map((geo) => ({ geo, margin: 0.006 })),
  });
  parts.push(skinned(tunicGeo, clothMaterial('M_Tunic', tun.color, tun.height, { sheen: 0.25, sheenColor: '#d8c8b0', roughness: 0.9 }), ctx.skeleton, 'Tunic'));

  // ---------- coat ----------
  const coatColor = sheetMean(sheet, [836, 330, 856, 420]);
  const coat = paintCloth({ w: 1024, h: 1024, color: coatColor, mottle: 0.16, weave: 1.6, seed: 9 });
  const coatLen = neckY + 0.002 - H(462);
  {
    const g = coat.color.getContext('2d'), band = (0.032 / 0.95) * 1024, hem = (0.034 / coatLen) * 1024;
    stripe(g, sheet, [857, 372, 869, 440], 0, 0, band, 1024, 'v');           // front edges
    stripe(g, sheet, [857, 372, 869, 440], 1024 - band, 0, band, 1024, 'v');
    stripe(g, sheet, [832, 449, 868, 462], 0, 1024 - hem, 1024, hem, 'h');    // hem
  }
  const coatGeo = torsoGarment(bd, {
    yTop: neckY + 0.002, yHem: H(462), crotch, armpit, xLimit, rings: 60, N: 80, hang: 0.3,
    gap: (t) => 0.034 + 0.036 * smooth(0, 0.3, t) + 0.005 * t,
    ease: (t) => 0.02 + 0.012 * smooth(0.3, 0.6, t), flare: (t) => 0.03 * smooth(0.45, 1, t) ** 1.2,
    folds: (t, th) => (0.002 + 0.007 * smooth(0.4, 1, t)) * Math.sin(th * 8 + 0.7) + 0.002 * Math.sin(th * 19),
    weightFilter: () => null,
    under: [tunicGeo, ...trouserGeos].map((geo) => ({ geo, margin: 0.009 })),
    // follow the shoulder slope instead of a flat shelf at neck height
    shape: (p, t) => { const k = Math.max(0, Math.abs(p.x) - 0.055); p.y -= k * 0.42 * (1 - smooth(0, 0.16, t)); },
  });
  const coatMat = clothMaterial('M_Coat', coat.color, coat.height, { roughness: 0.92, sheen: 0.3, sheenColor: '#8a9070', normal: 0.35 });
  parts.push(skinned(coatGeo, coatMat, ctx.skeleton, 'Coat'));

  // sleeves: bell-shaped, ending mid-forearm with the woven cuff band
  const sl = paintCloth({ w: 512, h: 512, color: coatColor, mottle: 0.16, weave: 1.6, seed: 13 });
  { const g = sl.color.getContext('2d'); stripe(g, sheet, [962, 273, 1000, 296], 0, 512 - 74, 512, 66, 'h'); }
  const sleeveMat = clothMaterial('M_CoatSleeve', sl.color, sl.height, { roughness: 0.92, sheen: 0.3, sheenColor: '#8a9070', normal: 0.35 });
  for (const s of ['L', 'R']) {
    const sh = J(`upper_arm.${s}`), el = J(`forearm.${s}`), wr = J(`hand.${s}`);
    const start = sh.clone().lerp(J('chest'), 0.12).add(new THREE.Vector3(0, 0.012, 0));
    const total = start.distanceTo(el) + el.distanceTo(wr);
    const geo = tubeGarment(bd, {
      path: [start, el, wr], front: new THREE.Vector3(0, 0, 1), rings: 30, N: 36,
      to: (start.distanceTo(el) + 0.5 * el.distanceTo(wr)) / total,
      radius: (t) => 0.05 - 0.006 * smooth(0, 0.35, t) + 0.024 * smooth(0.35, 1, t) ** 1.3,   // shoulder, slimmer upper arm, bell
      ease: () => 0, folds: (t, th) => 0.0025 * Math.sin(th * 5 + t * 9) * (0.4 + t) + 0.002 * Math.sin(t * 40 + th) * smooth(0.2, 0.6, t),
      weightFilter: () => (v) => bd.is(v, [`upper_arm.${s}`, `forearm.${s}`, `shoulder.${s}`]),
    });
    parts.push(skinned(geo, sleeveMat, ctx.skeleton, `Sleeve_${s}`));
  }

  // ---------- loafers: her own feet, thickened, with a flat sole ----------
  const shoeColor = sheetMean(sheet, [846, 620, 872, 630]);
  const footFaces = facesOf(ctx.base, 'body').filter((f) => [0, 1, 2, 3].every((k) => { const v = ctx.base.fv[f * 4 + k]; return ctx.pos[v * 3 + 1] < 0.085; }));
  const normals = baseNormals(ctx.base, ctx.pos, facesOf(ctx.base, 'body'));
  const shoePos = ctx.pos.slice();
  for (let v = 0; v < shoePos.length / 3; v++) {
    for (let k = 0; k < 3; k++) shoePos[v * 3 + k] += normals[v * 3 + k] * 0.004;
    shoePos[v * 3 + 1] = Math.max(0.002, shoePos[v * 3 + 1]);
  }
  {                                             // smooth away toes: a closed loafer shape
    const nb = new Map();
    for (const f of footFaces) for (let k = 0; k < 4; k++) {
      const a = ctx.base.fv[f * 4 + k], b = ctx.base.fv[f * 4 + (k + 1) % 4];
      if (!nb.has(a)) nb.set(a, new Set()); if (!nb.has(b)) nb.set(b, new Set()); nb.get(a).add(b); nb.get(b).add(a);
    }
    for (let it = 0; it < 14; it++) {
      const next = new Map();
      for (const [v, ns] of nb) { const q = [0, 0, 0]; for (const u of ns) for (let k = 0; k < 3; k++) q[k] += shoePos[u * 3 + k] / ns.size; next.set(v, q); }
      for (const [v, q] of next) for (let k = 0; k < 3; k++) shoePos[v * 3 + k] = shoePos[v * 3 + k] * 0.5 + q[k] * 0.5;
    }
    for (const v of nb.keys()) shoePos[v * 3 + 1] = Math.max(0.002, shoePos[v * 3 + 1]);
  }
  const shoeGeo = buildGeometry(ctx.base, shoePos, footFaces, normals, ctx.skin);
  shoeGeo.computeVertexNormals();
  {                                             // brown sole band, slightly darker leather toward the toe
    const sp = shoeGeo.attributes.position, col = new Float32Array(sp.count * 3);
    for (let i = 0; i < sp.count; i++) {
      const y = sp.getY(i), sole = 1 - THREE.MathUtils.smoothstep(y, 0.011, 0.016);
      const c = [0.78, 0.74, 0.68].map((u, k) => u * (1 - sole) + [0.42, 0.3, 0.22][k] * sole);
      col.set(c, i * 3);
    }
    shoeGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const shoes = new THREE.SkinnedMesh(shoeGeo, new THREE.MeshPhysicalMaterial({ name: 'M_Shoes', color: new THREE.Color().setRGB(...shoeColor, THREE.SRGBColorSpace), vertexColors: true, roughness: 0.6, clearcoat: 0.2 }));
  shoes.name = 'Shoes'; shoes.bind(ctx.skeleton, new THREE.Matrix4());
  parts.push(shoes);

  // body skin kept: head, neck, upper chest inside the necklines, forearms and hands
  const keepBone = ['head', 'neck', 'forearm.L', 'forearm.R', 'hand.L', 'hand.R'];
  const keep = (v) => (bd.is(v, keepBone) || (ctx.pos[v * 3 + 1] > neckY - 0.045 && Math.abs(ctx.pos[v * 3]) < 0.075 && bd.is(v, ['chest', 'shoulder.L', 'shoulder.R']))) && ctx.pos[v * 3 + 1] > 0.09;
  return { parts, keep };
}
