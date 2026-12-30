// Stage effects that read well in a dark room: chapter title screens, drifting light and the arrival swirl.
import * as THREE from 'three';

const CHAPTERS = { 0: ['Chapter one', 'Distance'], 1: ['Chapter two', 'Together again'], 2: ['Chapter three', 'How it works'], 4: ['Chapter four', 'Good and bad'], 5: ['Chapter five', 'Your turn'] };

// a soft round dot, so the particles look like light and not squares
function dot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(0.35, '#ffffffaa'); r.addColorStop(1, '#ffffff00');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function addEffects(scene, glow) {
  // darker edges, drawn just above the 3D view and below every button
  document.querySelector('canvas').after(Object.assign(document.createElement('div'), { id: 'vignette' }));
  const map = dot();
  const cloud = (count, color, size) => {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ map, color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    p.frustumCulled = false; p.raycast = () => {};                 // never gets in the way of a click
    scene.add(p);
    return p;
  };
  const rnd = (i, k) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1;

  // warm motes hanging in the air of every room
  const motes = cloud(900, '#ffd58a', 0.035);
  motes.material.opacity = 0.75;
  // blue light winding up around her chair when she arrives
  const swirl = cloud(500, '#7fe3ff', 0.06);

  // a ring of light that runs across the floor as she arrives
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96),
    new THREE.MeshBasicMaterial({ color: '#7fe3ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(8, 0.03, -0.98); ring.visible = false; ring.raycast = () => {};
  scene.add(ring);
  let wave = 1;

  const card = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'chapter', hidden: true }));
  let timer = 0, t = 0, burst = 0, was = 0;

  return {
    chapter(station) {
      clearTimeout(timer); card.hidden = true;
      const c = CHAPTERS[station];
      if (!c) return;
      card.innerHTML = `<small>${c[0]}</small><b>${c[1]}</b>`;
      void card.offsetWidth; card.hidden = false;
      timer = setTimeout(() => { card.hidden = true; }, 2600);
    },
    update(dt) {
      t += dt;
      const m = motes.geometry.attributes.position;
      for (let i = 0; i < m.count; i++) {
        m.setXYZ(i, -4 + rnd(i, 1) * 24 + Math.sin(t * 0.3 + i) * 0.15, 0.2 + (rnd(i, 2) * 2.6 + t * 0.04) % 2.6, -4 + rnd(i, 3) * 16 + Math.cos(t * 0.25 + i) * 0.15);
      }
      m.needsUpdate = true;
      const power = Math.min(1, glow.intensity);
      if (power > 0.05 && was <= 0.05) { burst = 1; wave = 0; }    // the moment she starts to appear
      was = power; burst = Math.max(0, burst - dt / 3);
      wave = Math.min(1, wave + dt / 2.2);
      ring.visible = wave < 1 && power > 0.05;
      ring.scale.setScalar(0.3 + wave * 4.2); ring.material.opacity = (1 - wave) * 0.9;
      swirl.visible = power > 0.05;
      if (!swirl.visible) return;
      swirl.material.opacity = power * (0.45 + burst * 0.55);
      const s = swirl.geometry.attributes.position;
      for (let i = 0; i < s.count; i++) {
        const up = (rnd(i, 4) + t * (0.12 + burst * 0.25)) % 1, a = rnd(i, 5) * Math.PI * 2 + t * (1.2 + burst * 2) + up * 6;
        const r = 0.34 + rnd(i, 6) * 0.12 + burst * burst * rnd(i, 7) * 0.9;
        s.setXYZ(i, 8 + Math.cos(a) * r, 0.1 + up * 1.9, -0.98 + Math.sin(a) * r);
      }
      s.needsUpdate = true;
    },
  };
}
