// Character lab: builds a character and shows it beside its reference sheet from matching angles.
// URL params: ?char=mother  &view=compare|overlay  &export=1 (save GLB)  &scale=1
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCharacter } from './character.js';
import { mother, SHEET } from './mother.js';

const params = new URLSearchParams(location.search);
const view = params.get('view') || 'compare';
const zoom = +(params.get('scale') || 1);
const recipes = { mother };
const recipe = recipes[params.get('char') || 'mother'];
const status = document.getElementById('status');
const log = (...a) => { const s = a.join(' '); console.log(s); fetch('/log', { method: 'POST', body: s }).catch(() => {}); };
window.addEventListener('error', (e) => log('ERROR', e.message, e.filename, e.lineno));
window.addEventListener('unhandledrejection', (e) => log('REJECT', e.reason?.stack || e.reason));

const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

async function main() {
  const t0 = performance.now();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const sheet = await loadImage(new URL(SHEET, import.meta.url).href);
  const built = await buildCharacter(recipe, sheet, renderer, log);
  const { group } = built;
  log(`built in ${((performance.now() - t0) / 1000).toFixed(1)} s`);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight('#fff4e8', 2.2); key.position.set(-1.5, 3, 4); scene.add(key);
  const fill = new THREE.DirectionalLight('#e8f0ff', 0.8); fill.position.set(3, 1.5, 2); scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffffff', 1.2); rim.position.set(0, 3, -4); scene.add(rim);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a8580', 0.6));
  scene.add(group);
  if (params.get('show')) { const re = new RegExp(params.get('show')); group.traverse((o) => { if (o.isMesh && !re.test(o.name)) o.visible = false; }); }
  group.updateMatrixWorld(true);
  if (params.get('skincheck')) {
    const THREEv = new THREE.Vector3(); let n = 0, mx = 0, ex = [];
    group.traverse((o) => { if (!o.isSkinnedMesh || o.name !== 'Body') return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { THREEv.fromBufferAttribute(p, i); const a = THREEv.clone(); o.applyBoneTransform(i, THREEv); const d = a.distanceTo(THREEv); if (d > 0.0005) { n++; if (ex.length < 12) ex.push(o.geometry.userData.src[i] + ':' + d.toFixed(4) + ':' + [...o.geometry.attributes.skinIndex.array.slice(i * 4, i * 4 + 4)] + '/' + [...o.geometry.attributes.skinWeight.array.slice(i * 4, i * 4 + 4)].map((w) => w.toFixed(2))); } mx = Math.max(mx, d); } });
    log(`skincheck moved ${n} max ${mx.toFixed(4)} ${ex.join(' | ')}`);
  }
  if (params.get('vcheck')) {
    const ctx = built.ctx, f = ctx.fit;
    for (const v of params.get('vcheck').split(',').map(Number)) { const x = ctx.pos[v*3], y = ctx.pos[v*3+1], z = ctx.pos[v*3+2];
      const i = [...ctx.base.ft].findIndex((t, k) => ctx.base.fv[k] === v);
      log(`v${v} pos ${[x,y,z].map(a=>a.toFixed(4))} photo ${f.toFront(x,y).map(a=>a.toFixed(1))} side ${f.toSide(z,y).map(a=>a.toFixed(1))} uv ${[ctx.base.uv[ctx.base.ft[i]*2], ctx.base.uv[ctx.base.ft[i]*2+1]].map(a=>(a*2048).toFixed(0))}`); }
  }
  const info = built.info || {};

  const ppmFull = (recipe.full.floor - recipe.full.top) / recipe.height;   // sheet px per metre
  const panels = [];
  if (!params.get('only')) for (const [cam, cfg] of Object.entries({ front: recipe.full.front, right: recipe.full.side, back: recipe.full.back })) {
    panels.push({ label: cam, box: cfg.box, cam, map: (px, py) => [(px - cfg.mid) / ppmFull, (recipe.full.floor - py) / ppmFull] });
  }
  if (info.portrait && !params.get('only')) for (const [cam, p] of Object.entries(info.portrait)) panels.push({ label: `portrait ${cam}`, box: recipe.portrait[cam === 'front' ? 'front' : 'side'].box, near: true, cam, map: p });
  for (const extra of info.extraPanels || []) panels.push(extra);
  for (const spec of params.getAll('panel')) {         // panel=front:x0,y0,x1,y1:zoom  (full-view sheet pixels)
    const [cam, box, z] = spec.split(':'), cfg = recipe.full[cam === 'right' ? 'side' : cam];
    panels.push({ label: `${cam} zoom`, box: box.split(',').map(Number), cam, zoom: +z || 3, map: (px, py) => [(px - cfg.mid) / ppmFull, (recipe.full.floor - py) / ppmFull] });
  }

  const out = document.getElementById('out');
  for (const p of panels) {
    const [x0, y0, x1, y1] = p.box, z = (p.zoom || 1) * zoom, w = Math.round((x1 - x0) * z), h = Math.round((y1 - y0) * z);
    const fig = (label, draw) => {
      const f = document.createElement('figure'), c = document.createElement('canvas'); c.width = w; c.height = h;
      f.append(c); const cap = document.createElement('figcaption'); cap.textContent = label; f.append(cap); out.append(f);
      draw(c.getContext('2d'));
    };
    // world rectangle seen by this panel
    const [ax, ay] = p.map(x0, y0), [bx, by] = p.map(x1, y1);
    renderer.setSize(w, h, false);
    const camera = new THREE.OrthographicCamera(Math.min(ax, bx), Math.max(ax, bx), Math.max(ay, by), Math.min(ay, by), 0.01, 20);
    camera.updateProjectionMatrix();                   // map() returns screen-space metres, so no flips
    const D = 5;
    if (p.cam === 'front') camera.position.set(0, 0, D);
    if (p.cam === 'back') camera.position.set(0, 0, -D);
    if (p.cam === 'right') camera.position.set(-D, 0, 0);
    if (p.cam === 'left') camera.position.set(D, 0, 0);
    camera.lookAt(0, 0, 0);
    if (p.lights) p.lights(key, fill, rim);
    renderer.setClearColor(0xa9a9aa, view === 'overlay' ? 0 : 1);
    renderer.render(scene, camera);
    const crop = (g) => g.drawImage(sheet, x0, y0, x1 - x0, y1 - y0, 0, 0, w, h);
    if (view === 'overlay') {
      fig(`${p.label} overlay`, (g) => { crop(g); g.globalAlpha = 0.55; g.drawImage(renderer.domElement, 0, 0); });
    } else {
      fig(`${p.label} sheet`, crop);
      fig(`${p.label} 3D`, (g) => g.drawImage(renderer.domElement, 0, 0));
    }
  }
  let tris = 0;
  group.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  status.textContent = `${recipe.name}: ${Math.round(tris)} triangles`;
  log(`render done, ${Math.round(tris)} tris`);
  if (params.get('dumptex')) {
    const seen = new Set();
    for (const o of group.children) for (const k of ['map', 'normalMap']) {
      const t = o.material?.[k]; if (!t?.image || seen.has(t)) continue; seen.add(t);
      const blob = await new Promise((ok) => t.image.toBlob(ok, 'image/png'));
      await fetch(`/save?path=charlab/work/tex_${o.material.name}_${k}.png`, { method: 'POST', body: blob });
    }
    log('textures dumped');
  }
  if (params.get('export')) await (await import('./export.js')).exportGLB(built, recipe, log);
  document.title = 'done';
}
main().catch((e) => { log('FAIL', e.stack || e); status.textContent = 'error: ' + e.message; });
