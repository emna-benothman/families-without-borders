import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildHouse } from './house.js';
import { createNav } from './nav.js';
import { loadModels, placeModels } from './models.js';
import { makeBeam, makeCake, makeHologram, tickHolograms } from './holo.js';
import { createStory } from './story.js';
import { sfx } from './sfx.js';
import { addEffects } from './effects.js';
import { openRemote, follow } from './remote.js';
import { ICONS } from './icons.js';
import { addScenes } from './scenes.js';
import { addExplodedDevice } from './explode.js';
import { SHOTS, buildAirport, festoons } from './prologue.js';
import { buildAbroad } from './abroad.js';

const canvas = document.querySelector('#view');
const bar = document.querySelector('#load-bar'), label = document.querySelector('#load-text');
const progress = async (p, text) => { bar.style.width = `${p}%`; label.textContent = text; await new Promise((r) => setTimeout(r, 30)); };

try {
  await progress(15, 'Opening the house…');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a161e');
  const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 60);

  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3;
  await progress(25, 'Building six rooms…');
  // the wall cards are drawn once, so wait for their fonts (but never for long)
  await Promise.race([Promise.all(['600 40px "Plus Jakarta Sans"', 'italic 500 40px "Plus Jakarta Sans"', '40px "Plus Jakarta Sans"', '700 40px "Plus Jakarta Sans"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 4000))]).catch(() => {});
  const house = buildHouse(scene);
  await progress(35, 'Bringing the family home…');
  const models = await loadModels((f) => { bar.style.width = `${35 + f * 40}%`; });
  buildAirport(scene, models);
  festoons(scene);
  addScenes(scene, models, house.colliders, renderer);
  house.shots = SHOTS;
  const exhibits = placeModels(scene, models, house.slots, house.clickables);
  const abroad = await buildAbroad(scene, exhibits.placed, models, renderer);
  house.interlude = abroad.shots;
  const exploded = addExplodedDevice(scene, exhibits.placed);
  const nav = createNav(camera, canvas, scene, house);

  // holograms, beams and the birthday cake
  const at = (x, y, z) => new THREE.Vector3(x, y, z);
  const [seated, cooking] = ['seated', 'holo'].map((k) => exhibits.placed.find((p) => p.slot.file === 'daughter' && p.slot[k]).object);
  const reveal = makeHologram(seated, true);
  makeHologram(cooking);
  const beam = makeBeam(scene, at(8, 0.832, -0.3), at(8, 1.02, -0.98), 0.4);
  const beam2 = makeBeam(scene, at(15.68, 0.8, 8.73), at(14.8, 1.15, 9.42), 0.38);
  const glow = new THREE.PointLight('#5fc4ff', 0, 3, 2); glow.position.set(8, 1.15, -0.6); scene.add(glow);
  const cake = makeCake(scene, 7.62, 0.75, 0.14);
  cake.object.traverse((o) => { o.userData.info = { title: 'Birthday cake', text: 'Grandma’s birthday: the evening this whole story is about.' }; });
  // the icon and title that appear while the camera rests on a scene
  const badge = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'peek', hidden: true }));
  const peekBadge = (title) => {
    badge.hidden = !title;
    if (title) badge.innerHTML = `<svg viewBox="0 0 24 24"><path pathLength="1" d="${ICONS[title]}"/></svg><span>${title}</span>`;
  };
  const story = createStory({ reveal, beam, glow, renderer });
  const effects = addEffects(scene, glow);
  nav.events.arrive = (s) => (effects.chapter(s.shot || s.card || s.peek || s.table ? -1 : s.station), peekBadge(s.peek?.title), s.peek ? null : s.table ? story.table() : s.shot ? story.shot(s.shot) : s.card ? story.read(s.card.title) : story.enter(s.station));
  nav.events.leave = () => { peekBadge(); story.leave(); };
  follow(nav);

  document.querySelector('#phone').onclick = document.querySelector('#phone-start').onclick = openRemote;
  // full screen and sound
  const full = document.querySelector('#full'), root = document.documentElement;
  full.hidden = !root.requestFullscreen;                    // iPhones have no full screen for web pages
  full.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {});
  document.querySelector('#sound').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊'; };
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyF' && !full.hidden) full.click();
    if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { if (!document.querySelector('#top').hidden) sfx.whoosh(); }
  });
  addEventListener('click', (e) => {
    const b = e.target.closest?.('button');
    if (!b || b.closest('#quiz, #pad')) return;             // the quiz and walking pad have their own feel
    if (b.matches('#next, #back, [data-start]')) sfx.whoosh(); else sfx.click();
  });
  // Cross-dissolve: freeze the last frame on top and let it melt into the new place, zooming with the journey.
  const ghost = document.createElement('canvas');
  ghost.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:0';
  canvas.after(ghost);
  nav.events.dissolve = (zoom) => {
    renderer.render(scene, camera);
    ghost.width = canvas.width; ghost.height = canvas.height;
    ghost.getContext('2d').drawImage(canvas, 0, 0);
    ghost.style.filter = getComputedStyle(canvas).filter;
    ghost.style.transition = 'none'; ghost.style.opacity = 1; ghost.style.transform = 'none'; void ghost.offsetWidth;
    ghost.style.transition = 'opacity 1.4s ease-in-out, transform 1.4s cubic-bezier(.45,0,.25,1)';
    ghost.style.opacity = 0; ghost.style.transform = `scale(${zoom})`;
  };

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 80 : 65;          // keep rooms readable on tall screens
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();

  await progress(80, 'Lighting the lanterns…');
  await renderer.compileAsync(scene, camera);
  // upload every texture now, so entering a new room does not stutter
  scene.traverse((o) => { for (const m of [o.material].flat()) for (const k of ['map', 'bumpMap']) if (m?.[k]) renderer.initTexture(m[k]); });
  scene.traverse((o) => { o.userData.culled = o.frustumCulled; o.frustumCulled = false; });
  renderer.render(scene, camera);
  scene.traverse((o) => { o.frustumCulled = o.userData.culled; });
  await progress(100, 'Welcome.');
  document.querySelector('#enter').hidden = false;
  document.querySelector('.bar').hidden = true;

  for (const b of document.querySelectorAll('[data-start]')) b.onclick = () => {
    document.querySelector('#loading').hidden = true;
    nav.start(b.dataset.start);
  };

  const clock = new THREE.Clock();
  let time = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    tickHolograms(time); beam.update(time); beam2.update(time); cake.update(time); abroad.update(time, camera);
    story.update(dt); nav.update(dt); exploded.update(dt, camera); effects.update(dt);
    renderer.render(scene, camera);
  });
  window.expo = { nav, camera, renderer, scene, exhibits, story, exploded };      // for testing from the console
} catch (err) {
  console.error(err);
  label.textContent = 'The exhibition could not start. Please use a browser with WebGL 2 enabled.';
}
