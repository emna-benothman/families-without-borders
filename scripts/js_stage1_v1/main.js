import * as THREE from 'three';
import { buildHouse } from './house.js';
import { createNav } from './nav.js';

const canvas = document.querySelector('#view');
const bar = document.querySelector('#load-bar'), label = document.querySelector('#load-text');
const progress = async (p, text) => { bar.style.width = `${p}%`; label.textContent = text; await new Promise((r) => setTimeout(r, 30)); };

try {
  await progress(15, 'Opening the house…');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#14233a');
  const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 60);

  await progress(40, 'Building six rooms…');
  const house = buildHouse(scene);
  const nav = createNav(camera, canvas, scene, house);

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 80 : 65;          // keep rooms readable on tall screens
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();

  await progress(75, 'Lighting the lanterns…');
  await renderer.compileAsync(scene, camera);
  await progress(100, 'Welcome.');
  document.querySelector('#enter').hidden = false;
  document.querySelector('.bar').hidden = true;

  for (const b of document.querySelectorAll('[data-start]')) b.onclick = () => {
    document.querySelector('#loading').hidden = true;
    nav.start(b.dataset.start);
  };

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => { nav.update(Math.min(clock.getDelta(), 0.05)); renderer.render(scene, camera); });
  window.expo = { nav, camera, renderer, scene };      // for testing from the console
} catch (err) {
  console.error(err);
  label.textContent = 'The exhibition could not start. Please use a browser with WebGL 2 enabled.';
}
