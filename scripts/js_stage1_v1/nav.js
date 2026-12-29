// Guided Tour (six viewpoints) and first-person Free Exploration.
import * as THREE from 'three';
import { STATIONS } from './house.js';

const EYE = 1.65, RADIUS = 0.25, SPEED = 2.6;
const DOORS = [[4, 0], [12, 0], [16, 4], [12, 8], [4, 8]];     // DOORS[i] joins station i and i+1
const $ = (s) => document.querySelector(s);

export function createNav(camera, canvas, scene, { colliders }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const keys = new Set();
  let mode = 'tour', index = 0, move = null, yaw = 0, pitch = 0, drag = null;

  const eyeOf = (i) => new THREE.Vector3(STATIONS[i].c[0] + STATIONS[i].eye[0], EYE, STATIONS[i].c[1] + STATIONS[i].eye[1]);
  const lookOf = (i) => new THREE.Vector3(STATIONS[i].c[0] + STATIONS[i].look[0], 1.25, STATIONS[i].c[1] + STATIONS[i].look[1]);
  const facing = (from, to) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from, to, camera.up));
  const smooth = (x) => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const roomAt = (p) => STATIONS.reduce((best, s, i) => Math.hypot(p.x - s.c[0], p.z - s.c[1]) < Math.hypot(p.x - STATIONS[best].c[0], p.z - STATIONS[best].c[1]) ? i : best, 0);

  // Path through the doorways, never through walls.
  function route(from, to) {
    const pts = [camera.position.clone()];
    const step = Math.sign(to - from);
    for (let i = from; i !== to; i += step) {
      const d = DOORS[Math.min(i, i + step)];
      const a = STATIONS[i].c, b = STATIONS[i + step].c;
      const dir = new THREE.Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize();
      for (const k of [-1, -0.35, 0.35, 1]) pts.push(new THREE.Vector3(d[0], EYE, d[1]).addScaledVector(dir, k));
    }
    pts.push(eyeOf(to));
    return pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 0.05);
  }

  function goto(i, instant = false) {
    const from = roomAt(camera.position);
    index = THREE.MathUtils.clamp(i, 0, STATIONS.length - 1);
    const end = facing(eyeOf(index), lookOf(index));
    if (instant || reduced || camera.position.distanceTo(eyeOf(index)) < 0.05) {
      camera.position.copy(eyeOf(index)); camera.quaternion.copy(end); move = null;
    } else {
      const curve = new THREE.CatmullRomCurve3(route(from, index), false, 'centripetal');
      move = { curve, t: 0, dur: THREE.MathUtils.clamp(curve.getLength() / 3.2, 1.4, 6), start: camera.quaternion.clone(), end };
    }
    hideInfo(); hud();
  }

  function setMode(m) {
    mode = m; keys.clear(); move = null;
    if (m === 'tour') goto(roomAt(camera.position));
    else {
      document.activeElement?.blur();
      const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
      yaw = e.y; pitch = e.x; camera.position.y = EYE;
    }
    if (m === 'tour' && document.pointerLockElement) document.exitPointerLock();
    hud();
  }

  function hud() {
    const free = mode === 'free';
    $('#top').hidden = false;
    $('#tour').hidden = free;
    $('#help').hidden = !free;
    $('#cross').hidden = !free;
    $('#pad').hidden = !(free && matchMedia('(pointer: coarse)').matches);
    $('#mode').textContent = free ? 'Guided Tour' : 'Free Exploration';
    $('#station-count').textContent = `Station ${index + 1} of ${STATIONS.length}`;
    $('#station-name').textContent = STATIONS[index].name;
    $('#dots').replaceChildren(...STATIONS.map((_, i) => Object.assign(document.createElement('li'), { className: i <= index ? 'done' : '' })));
    $('#back').disabled = index === 0;
    $('#next').disabled = index === STATIONS.length - 1;
  }

  const hideInfo = () => { $('#info').hidden = true; };
  const ray = new THREE.Raycaster();
  function pick(ndc) {
    camera.updateMatrixWorld();
    ray.setFromCamera(ndc, camera); ray.far = 7;
    const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.isMesh);
    const info = hit?.object.userData.info;
    if (!info) return hideInfo();
    $('#info-title').textContent = info.title;
    $('#info-text').textContent = info.text;
    $('#info').hidden = false;
  }

  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const clicked = drag.moved < 6;
    drag = null;
    if (!clicked) return;
    const locked = document.pointerLockElement === canvas;
    pick(locked ? new THREE.Vector2() : new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
    if (mode === 'free' && !locked && e.pointerType === 'mouse' && $('#info').hidden) canvas.requestPointerLock?.()?.catch?.(() => {});
  });
  addEventListener('pointermove', (e) => {
    const locked = document.pointerLockElement === canvas;
    if (mode !== 'free' || (!locked && !drag)) return;
    const dx = locked ? e.movementX : e.clientX - drag.x, dy = locked ? e.movementY : e.clientY - drag.y;
    if (drag) { drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; }
    yaw -= dx * 0.0025;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.0025, -1.2, 1.2);
  });

  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') hideInfo();
    if (mode === 'free') { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); }
    else if (!$('#top').hidden) {
      if (e.code === 'ArrowRight' && index < STATIONS.length - 1) goto(index + 1);
      if (e.code === 'ArrowLeft' && index > 0) goto(index - 1);
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  for (const b of document.querySelectorAll('#pad button')) {
    b.addEventListener('pointerdown', () => keys.add(b.dataset.key));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => keys.delete(b.dataset.key));
  }
  $('#next').onclick = () => goto(index + 1);
  $('#back').onclick = () => goto(index - 1);
  $('#mode').onclick = () => setMode(mode === 'tour' ? 'free' : 'tour');
  $('#info-close').onclick = hideInfo;

  const blocked = (x, z) => colliders.some((c) => x > c.x0 - RADIUS && x < c.x1 + RADIUS && z > c.z0 - RADIUS && z < c.z1 + RADIUS);

  function update(dt) {
    if (mode === 'free') {
      camera.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
      const has = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
      const f = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'), r = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft');
      if (!f && !r) return;
      const n = SPEED * dt / Math.hypot(f, r);
      const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * r) * n, dz = (-Math.cos(yaw) * f - Math.sin(yaw) * r) * n;
      const p = camera.position;
      // one axis at a time, so the visitor slides along walls
      if (!blocked(p.x + dx, p.z)) p.x += dx;
      if (!blocked(p.x, p.z + dz)) p.z += dz;
      const now = roomAt(p);
      if (now !== index) { index = now; hud(); }
    } else if (move) {
      move.t = Math.min(move.t + dt / move.dur, 1);
      const u = move.t < 0.5 ? 4 * move.t ** 3 : 1 - (-2 * move.t + 2) ** 3 / 2;
      camera.position.copy(move.curve.getPointAt(u));
      const tan = move.curve.getTangentAt(u).setY(0).normalize();
      const travel = facing(camera.position, camera.position.clone().add(tan));
      camera.quaternion.copy(move.start).slerp(travel, smooth(u / 0.25)).slerp(move.end, smooth((u - 0.6) / 0.4));
      if (move.t === 1) move = null;
    }
  }

  camera.position.copy(eyeOf(0));
  camera.quaternion.copy(facing(eyeOf(0), lookOf(0)));
  return { update, goto, setMode, colliders, start: (m) => { hud(); setMode(m); } };
}
