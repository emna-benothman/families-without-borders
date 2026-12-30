// Guided Tour (six viewpoints) and first-person Free Exploration.
import * as THREE from 'three';
import { STATIONS } from './house.js';
import { openQuiz } from './story.js';

const EYE = 1.65, RADIUS = 0.25, SPEED = 2.6;
const DOORS = [[4, 0], [12, 0], [16, 4], [12, 8], [4, 8]];     // DOORS[i] joins station i and i+1
const $ = (s) => document.querySelector(s);

export function createNav(camera, canvas, scene, { colliders, cards, shots = [], interlude = [] }) {
  const KITCHEN = 3;                                   // not part of the guided tour
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const keys = new Set();
  let mode = 'tour', index = 0, move = null, yaw = 0, pitch = 0, drag = null;
  const events = { arrive: () => {}, leave: () => {}, dissolve: () => {} };

  const eyeOf = (i) => new THREE.Vector3(STATIONS[i].c[0] + STATIONS[i].eye[0], EYE, STATIONS[i].c[1] + STATIONS[i].eye[1]);
  const lookOf = (i) => new THREE.Vector3(STATIONS[i].c[0] + STATIONS[i].look[0], STATIONS[i].lookY ?? 1.25, STATIONS[i].c[1] + STATIONS[i].look[1]);
  const facing = (from, to) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from, to, camera.up));
  const smooth = (x) => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  // Before a card, the tour stops a moment on the family scene that acts it out: [eye, look].
  const PEEKS = {
    'Living far from home': [[-0.7, 1.6, 0.1], [-2.8, 0.95, -1.4]], 'A personal story': [[1.3, 1.8, 0.4], [3.2, 0.95, -1.5]],
    'How it works': [[18.3, 1.6, -0.5], [18.3, 0.9, -2.5]], Benefits: [[5.9, 1.7, 8], [5.8, 0.85, 5.9]],
    Risks: [[6, 1.7, 8], [6.05, 1, 10.3]], 'Our answers': [[9.7, 1.6, 8.3], [9.8, 1, 10.3]], 'Take the quiz': [[0.7, 1.8, 7.4], [-1.3, 0.95, 9.6]],
  };
  const withPeek = (station, card) => {
    const p = PEEKS[card.title];
    return [...(p ? [{ station, peek: { title: card.title, eye: new THREE.Vector3(...p[0]), look: new THREE.Vector3(...p[1]) } }] : []), { station, card }];
  };
  // The tour is one list of stops: each station's overview, then each of its wall cards in turn.
  const stops = [...shots.map((shot) => ({ station: 0, shot })), ...STATIONS.flatMap((_, station) => (station === KITCHEN ? [] : [...interlude.filter((shot) => shot.station === station).map((shot) => ({ station, shot })), { station }, ...cards.filter((c) => c.station === station).flatMap((card) => (card.title === 'Together again'
    ? [{ station, card }, { station, table: true }]      // then back to the table, to see her sitting with them
    : withPeek(station, card)))]))];
  let stop = 0, inShot = false, shotTime = 0, glide = null, autoNext = false;
  // Where to stand so the card fills the screen, whatever its shape.
  function view({ station, card, shot, table, peek }) {
    if (shot) return shot;
    if (peek) return peek;
    if (table) return { eye: new THREE.Vector3(STATIONS[station].c[0], 1.8, 2.15), look: new THREE.Vector3(STATIONS[station].c[0], 0.95, -0.8) };
    if (!card) return { eye: eyeOf(station), look: lookOf(station) };
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(card.h / 0.68, card.w / (0.9 * camera.aspect)) / (2 * t);
    return { eye: card.centre.clone().addScaledVector(card.normal, Math.min(d, 5)), look: card.centre.clone() };
  }
  const roomAt = (p) => STATIONS.reduce((best, s, i) => Math.hypot(p.x - s.c[0], p.z - s.c[1]) < Math.hypot(p.x - STATIONS[best].c[0], p.z - STATIONS[best].c[1]) ? i : best, 0);

  // Path through the doorways, never through walls, with rounded corners.
  function route(from, to, target) {
    const key = [camera.position.clone().setY(EYE)];
    const step = Math.sign(to - from);
    for (let i = from; i !== to; i += step) {
      const d = DOORS[Math.min(i, i + step)];
      const a = STATIONS[i].c, b = STATIONS[i + step].c;
      const dir = new THREE.Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize();
      for (const k of [-1.3, 1.3]) key.push(new THREE.Vector3(d[0], EYE, d[1]).addScaledVector(dir, k));
    }
    key.push(target);
    // resample every 10 cm, then smooth; the window shrinks at both ends so they stay put
    let pts = [key[0]];
    for (let i = 1; i < key.length; i++) {
      const n = Math.max(1, Math.ceil(key[i].distanceTo(key[i - 1]) / 0.1));
      for (let k = 1; k <= n; k++) pts.push(key[i - 1].clone().lerp(key[i], k / n));
    }
    for (let pass = 0; pass < 3; pass++) {
      pts = pts.map((p, i) => {
        const w = Math.min(8, i, pts.length - 1 - i), sum = new THREE.Vector3();
        for (let k = i - w; k <= i + w; k++) sum.add(pts[k]);
        return sum.divideScalar(2 * w + 1);
      });
    }
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    return { pts, len, total: len[len.length - 1] };
  }
  function pointAt({ pts, len, total }, s, out) {
    s = THREE.MathUtils.clamp(s, 0, total);
    let i = 1; while (i < len.length - 1 && len[i] < s) i++;
    const span = len[i] - len[i - 1] || 1;
    return out.copy(pts[i - 1]).lerp(pts[i], (s - len[i - 1]) / span);
  }

  // Gentle start, steady walking pace, gentle stop.
  const RAMP = 0.4;
  const ease = (x) => {
    if (x > 1 - RAMP) return 1 - ease(1 - x);
    if (x < RAMP) { const t = x / RAMP; return RAMP * (t ** 3 - t ** 4 / 2) / (1 - RAMP); }
    return (x - RAMP / 2) / (1 - RAMP);
  };
  const anglesTo = (from, to) => {
    const d = to.clone().sub(from);
    return [Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))];
  };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  function goto(i, instant = false) {
    const from = roomAt(camera.position), prev = stop;
    stop = THREE.MathUtils.clamp(i, 0, stops.length - 1);
    index = stops[stop].station;
    const { eye, look } = view(stops[stop]);
    const shot = stops[stop].shot, wasShot = inShot;
    const mood = () => { document.body.classList.toggle('memory', !!shot?.memory); document.body.classList.toggle('cinema', !!shot); };
    inShot = !!shot; shotTime = 0; glide = null;
    autoNext = !!(shot?.auto || stops[stop].peek) && stop > prev && !reduced;            // Back never gets pushed forward again
    if (shot || wasShot) {                                         // one flowing move, or a soft dissolve between places
      const near = !instant && !reduced && camera.position.distanceTo(eye) < 8 && from === roomAt(eye);
      if (!near && !instant) events.dissolve(reduced ? 1 : shot?.zoom ?? 1.06);
      move = null; events.leave(); shot?.enter?.(); shot?.frame?.(reduced ? 1 : 0); mood(); hideInfo(); hud();
      const q = facing(eye, look);
      if (near) glide = { p: camera.position.clone(), q: camera.quaternion.clone(), eye, q1: q, t: 0 };
      else { camera.position.copy(eye); camera.quaternion.copy(q); }
      events.arrive(stops[stop]);
      return;
    }
    mood();
    if (instant || reduced || camera.position.distanceTo(eye) < 0.05) {
      camera.position.copy(eye); camera.quaternion.copy(facing(eye, look)); move = null;
    } else {
      const path = route(from, index, eye);
      const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
      move = {
        path, look, inRoom: from === index, t: 0, dur: THREE.MathUtils.clamp(path.total / 2.1, 1.9, 11),
        yaw: e.y, pitch: e.x, vy: move?.vy ?? 0, vp: move?.vp ?? 0,
        end: anglesTo(eye, look),
      };
    }
    hideInfo(); hud();
    events.leave(); if (!move) events.arrive(stops[stop]);
  }

  // Walk the path while the head turns on a damped spring, so the view never snaps.
  const ahead = new THREE.Vector3();
  function travel(dt) {
    const m = move;
    m.t = Math.min(m.t + dt / m.dur, 1);
    const s = ease(m.t) * m.path.total;
    pointAt(m.path, s, camera.position);
    pointAt(m.path, s + 2.6, ahead);
    const w = smooth((s - (m.path.total - 4)) / 4);
    let [yw, pw] = ahead.distanceTo(camera.position) > 0.3 ? anglesTo(camera.position, ahead) : m.end;
    let ty = yw + wrap(m.end[0] - yw) * w, tp = THREE.MathUtils.lerp(pw - 0.04, m.end[1], w);
    if (m.inRoom) [ty, tp] = anglesTo(camera.position, m.look);       // short move: keep eyes on the target
    const K = 11, C = 2 * Math.sqrt(K);
    m.vy += (wrap(ty - m.yaw) * K - m.vy * C) * dt; m.yaw += m.vy * dt;
    m.vp += ((tp - m.pitch) * K - m.vp * C) * dt; m.pitch += m.vp * dt;
    camera.quaternion.setFromEuler(new THREE.Euler(m.pitch, m.yaw, 0, 'YXZ'));
    if (m.t === 1 && Math.abs(wrap(ty - m.yaw)) < 0.002 && Math.abs(m.vy) < 0.004) { move = null; events.arrive(stops[stop]); }
  }

  function setMode(m) {
    mode = m; keys.clear(); move = null;
    if (m === 'free' && inShot) {
      inShot = false; glide = null; autoNext = false; document.body.classList.remove('memory', 'cinema', 'fading');
      camera.position.copy(eyeOf(0)); camera.quaternion.copy(facing(eyeOf(0), lookOf(0))); index = 0; events.leave(); events.arrive({ station: 0 });
    }
    if (m === 'tour') { const room = roomAt(camera.position); goto(stops.findIndex((s) => !s.shot && s.station === (room === KITCHEN ? KITCHEN + 1 : room))); }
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
    const here = stops.filter((s) => s.station === index && s.card), at = here.indexOf(stops[stop]);
    $('#station-count').textContent = `Station ${index > KITCHEN ? index : index + 1} of ${STATIONS.length - 1}${!free && at >= 0 ? ` · Card ${at + 1} of ${here.length}` : ''}`;
    $('#station-name').textContent = STATIONS[index].name;
    const ch = stops[stop].shot;
    if (!free && ch?.chapter) { $('#station-count').textContent = ch.chapter; $('#station-name').textContent = ch.place; }
    else if (!free && ch) { $('#station-count').textContent = `Prologue · ${stop + 1} of ${shots.length}`; $('#station-name').textContent = 'Before the story begins'; }
    $('#dots').replaceChildren(...[...STATIONS.keys()].filter((i) => i !== KITCHEN).map((i) => Object.assign(document.createElement('li'), { className: i <= index ? 'done' : '' })));
    $('#back').disabled = stop === 0;
    $('#next').disabled = stop === stops.length - 1;
  }

  const hideInfo = () => { $('#info').hidden = true; };
  const ray = new THREE.Raycaster();
  function pick(ndc) {
    camera.updateMatrixWorld();
    ray.setFromCamera(ndc, camera); ray.far = 7;
    const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.isMesh);
    const info = hit?.object.userData.info;
    if (!info) return hideInfo();
    if (hit.object.userData.action === 'quiz') openQuiz();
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
      if (e.code === 'ArrowRight') goto(stop + 1);
      if (e.code === 'ArrowLeft') goto(stop - 1);
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  for (const b of document.querySelectorAll('#pad button')) {
    b.addEventListener('pointerdown', () => keys.add(b.dataset.key));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => keys.delete(b.dataset.key));
  }
  $('#next').onclick = () => goto(stop + 1);
  $('#back').onclick = () => goto(stop - 1);
  // keep the card framed when the window changes shape
  addEventListener('resize', () => { if (mode === 'tour' && stops[stop].card && !$('#top').hidden) goto(stop, true); });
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
      if (now !== index) { index = now; hud(); events.leave(); events.arrive({ station: index }); }
    } else if (move) travel(dt);
    else if (glide) {
      glide.t = Math.min(1, glide.t + dt / 2.4);
      const k = smooth(glide.t);
      camera.position.lerpVectors(glide.p, glide.eye, k); camera.quaternion.slerpQuaternions(glide.q, glide.q1, k);
      if (glide.t === 1) glide = null;
    } else if (stops[stop].peek && autoNext) {                  // look at the scene, then on to its card
      shotTime += dt;
      if (shotTime > 5) goto(stop + 1);
    } else if (inShot && !reduced) {                               // slow push-in, or a scripted flight
      const shot = stops[stop].shot;
      shotTime += dt;
      if (shot.frame) {
        const k = Math.min(1, shotTime / shot.seconds), f = shot.frame(k);
        camera.position.copy(f.eye); camera.quaternion.copy(facing(f.eye, f.look));
        if (k === 1 && autoNext) goto(stop + 1);
      } else {
        camera.position.lerpVectors(shot.eye, shot.to, smooth(shotTime / 12));
        camera.quaternion.copy(facing(camera.position, shot.look));
      }
    }
  }

  camera.position.copy(eyeOf(0));
  camera.quaternion.copy(facing(eyeOf(0), lookOf(0)));
  return { update, goto, setMode, colliders, events, stops, current: () => stops[stop], start: (m) => { if (m === 'tour') { mode = m; goto(0, true); } else { setMode(m); events.arrive({ station: 0 }); } } };
}
