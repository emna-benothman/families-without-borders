// Assembles a full character (body, face, eyes, hair, garments) from a recipe.
import * as THREE from 'three';
import { buildBody, skinnedPart } from './build.js';
import { facesOf } from './mesh.js';
import { fitFace } from './fit.js';
import { jointPositions, makeSkeleton } from './rig.js';
import { bakeSkin } from './skin.js';
import { buildEyes } from './eyes.js';
import { buildOutfit } from './outfit_mother.js';
import { buildHair } from './hair.js';

export async function buildCharacter(recipe, sheet, renderer, log = console.log) {
  const ctx = await buildBody(recipe, log);
  const fit = fitFace(ctx, recipe.face, sheet, log);
  ctx.fit = fit;
  ctx.skeleton = makeSkeleton(jointPositions(ctx.pos, ctx.skel)); ctx.skeleton.calculateInverses();

  const group = new THREE.Group(); group.name = recipe.name;
  const skinMat = new THREE.MeshPhysicalMaterial({ name: 'M_Skin', roughness: 0.62, sheen: 0.12, sheenRoughness: 0.8, sheenColor: new THREE.Color('#c98f78') });
  const outfit = buildOutfit(ctx, sheet);
  const visible = facesOf(ctx.base, 'body').filter((f) => [0, 1, 2, 3].some((k) => outfit.keep(ctx.base.fv[f * 4 + k])));
  const body = skinnedPart(ctx, visible, skinMat, 'Body');
  const skin = bakeSkin(renderer, body.geometry, sheet, fit, recipe.face);
  skinMat.map = skin.texture; ctx.skinTone = skin.fillColor;
  if (new URLSearchParams(location.search).get('debug') === 'geo') { skinMat.map = null; skinMat.color.set('#d8b49c'); }
  if (new URLSearchParams(location.search).get('debug') === 'normal') body.material = new THREE.MeshNormalMaterial({ flatShading: true });
  if (new URLSearchParams(location.search).get('debug') === 'unlit') body.material = new THREE.MeshBasicMaterial({ map: skin.texture });
  if (new URLSearchParams(location.search).get('debug') === 'uv') { const d = new Uint8Array(256 * 256 * 4); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) d.set([x, y, 0, 255], (y * 256 + x) * 4); const t = new THREE.DataTexture(d, 256, 256); t.needsUpdate = true; body.material = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); }
  const hair = buildHair(ctx, sheet, recipe, renderer);
  group.add(body, ...buildEyes(ctx, sheet, recipe.face), ...outfit.parts, ...hair.parts);
  log('skin baked');

  const info = {
    portrait: {
      front: (px, py) => [fit.T.s * (px - recipe.face.frontMid) + fit.T.tu, -fit.T.s * py + fit.T.tv],
      right: (px, py) => [fit.U.s * px + fit.U.tu, -fit.U.s * py + fit.U.tv],
    },
    extraPanels: [
      { label: 'face close-up', box: [872, 772, 990, 920], cam: 'front', zoom: 3, map: (px, py) => [fit.T.s * (px - recipe.face.frontMid) + fit.T.tu, -fit.T.s * py + fit.T.tv] },
      { label: 'profile close-up', box: [1150, 772, 1312, 920], cam: 'right', zoom: 2.2, map: (px, py) => [fit.U.s * px + fit.U.tu, -fit.U.s * py + fit.U.tv] },
    ],
  };
  return { group, ctx, info };
}
