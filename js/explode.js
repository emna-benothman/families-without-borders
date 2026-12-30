// How It Works room: the enlarged device opens into labelled layers in front of a tech screen.
import * as THREE from 'three';

const CENTRE = new THREE.Vector3(16.6, 0.86, -0.8);
const EYE = new THREE.Vector2(13.6, 1.6);                 // where the tour stands in this room

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const flat = (map, w, h) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  return m;
};

export function addExplodedDevice(scene, placed) {
  const device = placed.find((p) => p.slot.label === 'Projector, enlarged 3×').object;
  const metal = (color, roughness = 0.35) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.7 });
  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const root = new THREE.Group(); root.position.copy(CENTRE); root.visible = false;
  root.rotation.y = Math.atan2(EYE.x - CENTRE.x, EYE.y - CENTRE.z);
  scene.add(root);

  const part = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const disc = (g, r, h, mat, x, y, z) => part(g, new THREE.CylinderGeometry(r, r, h, 40), mat, x, y, z);
  const ring = (g, r, tube, mat, y, x = 0, z = 0) => { const m = part(g, new THREE.TorusGeometry(r, tube, 10, 48), mat, x, y, z); m.rotation.x = Math.PI / 2; return m; };
  const around = (n, r, fn, turn = 0) => { for (let i = 0; i < n; i++) { const a = turn + (i / n) * Math.PI * 2; fn(Math.sin(a) * r, Math.cos(a) * r, i); } };

  // bottom to top
  const layers = [
    ['Battery', 'Keeps it on', (g) => {
      disc(g, 0.38, 0.07, metal('#20242c'));
      around(4, 0.19, (x, z) => part(g, new THREE.BoxGeometry(0.13, 0.05, 0.13), metal('#3fae6a'), x, 0.055, z), Math.PI / 4);
    }],
    ['Processor', 'Locks and sends', (g) => {
      disc(g, 0.34, 0.025, metal('#146b4a', 0.6));
      part(g, new THREE.BoxGeometry(0.16, 0.05, 0.16), metal('#111318'), 0, 0.035, 0);
      part(g, new THREE.BoxGeometry(0.07, 0.012, 0.07), glow('#7fe3ff'), 0, 0.066, 0);
      around(10, 0.25, (x, z) => part(g, new THREE.BoxGeometry(0.035, 0.025, 0.035), metal('#d9b45a'), x, 0.025, z));
    }],
    ['Speakers', 'You hear them', (g) => {
      disc(g, 0.35, 0.03, metal('#2b303a'));
      around(3, 0.2, (x, z) => { disc(g, 0.095, 0.05, metal('#0d0e12', 0.8), x, 0.04, z); ring(g, 0.09, 0.012, metal('#c9ccd4'), 0.07, x, z); });
    }],
    ['Microphones', 'It hears you', (g) => {
      ring(g, 0.31, 0.022, metal('#2b303a'), 0);
      around(8, 0.31, (x, z) => { disc(g, 0.032, 0.075, metal('#c9ccd4'), x, 0.02, z); part(g, new THREE.SphereGeometry(0.032, 16, 10), metal('#8d93a0', 0.7), x, 0.06, z); });
    }],
    ['Motion cameras', 'They see how you move', (g) => {
      ring(g, 0.29, 0.038, metal('#171a21'), 0);
      around(4, 0.29, (x, z) => { part(g, new THREE.SphereGeometry(0.058, 24, 16), metal('#0b0d12', 0.15), x, 0.02, z); part(g, new THREE.SphereGeometry(0.02, 12, 8), glow('#ff5a5a'), x * 1.17, 0.03, z * 1.17); });
    }],
    ['Hologram light', 'Draws you, life size', (g) => {
      disc(g, 0.33, 0.035, metal('#d9c38a'));
      ring(g, 0.22, 0.018, glow('#7fe3ff'), 0.03);
      part(g, new THREE.SphereGeometry(0.12, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#8fe6ff', emissive: '#2a9fd0', roughness: 0.1, transparent: true, opacity: 0.85 }), 0, 0.02, 0);
    }],
  ].map(([name, what, build], i) => {
    const g = new THREE.Group(); root.add(g);
    build(g);
    g.traverse((o) => { o.userData.info = { title: name, text: `${what}.` }; });
    const side = i % 2 ? 1 : -1;
    const label = flat(canvasTexture(512, 144, (c) => {
      c.fillStyle = '#06182bee'; c.beginPath(); c.roundRect(3, 3, 506, 138, 22); c.fill();
      c.strokeStyle = '#6fdcff'; c.lineWidth = 4; c.stroke();
      c.textAlign = 'center';
      c.fillStyle = '#8fe6ff'; c.font = '700 52px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText(name, 256, 66);
      c.fillStyle = '#eaf7ff'; c.font = '36px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText(what, 256, 118);
    }), 0.86, 0.242);
    label.position.set(side * 0.91, 0.02, 0);
    const line = part(g, new THREE.BoxGeometry(0.11, 0.008, 0.008), glow('#6fdcff'), side * 0.43, 0.02, 0);
    g.add(label);
    return { g, extras: [label, line], y: 0.08 + i * 0.235 };
  });

  // the screen behind the parts
  const screen = flat(canvasTexture(1024, 700, (c) => {
    c.fillStyle = '#04111fdd'; c.beginPath(); c.roundRect(4, 4, 1016, 692, 34); c.fill();
    c.strokeStyle = '#6fdcff22'; c.lineWidth = 2;
    for (let x = 40; x < 1024; x += 48) { c.beginPath(); c.moveTo(x, 90); c.lineTo(x, 680); c.stroke(); }
    for (let y = 120; y < 690; y += 48) { c.beginPath(); c.moveTo(20, y); c.lineTo(1004, y); c.stroke(); }
    c.strokeStyle = '#6fdcff'; c.lineWidth = 6; c.beginPath(); c.roundRect(4, 4, 1016, 692, 34); c.stroke();
    c.fillStyle = '#8fe6ff'; c.textAlign = 'center'; c.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
    c.fillText('INSIDE THE DEVICE', 512, 62);
  }), 2.7, 1.85);
  screen.position.set(0, 0.73, -0.55); screen.renderOrder = -1;
  root.add(screen);

  let open = 0;
  return {
    update(dt, camera) {
      const d = Math.hypot(camera.position.x - CENTRE.x, camera.position.z - CENTRE.z);
      // open when a visitor stands back and looks; close up (reading the card) it stays shut
      const wanted = d > 2.3 && d < 4.8 && camera.position.z < 4 && camera.position.x > 12 ? 1 : 0;
      open = THREE.MathUtils.clamp(open + (wanted ? dt / 2.2 : -dt * 2.5), 0, 1);
      root.visible = open > 0.01;
      device.visible = !root.visible;
      if (!root.visible) return;
      const ease = open * open * (3 - 2 * open);
      screen.material.opacity = ease;
      for (const [i, l] of layers.entries()) {
        l.g.position.y = 0.08 + (l.y - 0.08) * ease;
        l.g.rotation.y = (1 - ease) * (i % 2 ? 1 : -1) * 0.5;
        for (const e of l.extras) e.visible = ease > 0.85;
      }
    },
  };
}
