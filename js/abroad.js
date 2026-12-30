// Between the two homes: the flight over the Earth and the daughter's side of the dinner in Paris.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { canvasTex } from './materials.js';
import { makeCake, makeHologram } from './holo.js';
import { addRig } from './rig.js';
import { decorate, skylineTexture } from './paris.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const G = v(0, -100, 0), P = v(0, -200, 0), HOME = v(8, 0, 0), R = 1.5;
const smooth = (x) => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const onGlobe = ([lon, lat], r = R) => {
  const a = THREE.MathUtils.degToRad(lon + 180), t = THREE.MathUtils.degToRad(90 - lat);
  return v(-Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)).multiplyScalar(r);
};
const asset = (f) => new URL(`../assets/earth/${f}`, import.meta.url).href;

// Satellite images, shrunk if the device cannot hold them at full size.
async function image(file, max) {
  const img = await new THREE.ImageLoader().loadAsync(asset(file));
  const w = Math.min(img.width, max);
  const t = canvasTex(w, w / 2, (c) => c.drawImage(img, 0, 0, w, w / 2));
  return t;
}

// Clouds, drawn from layered noise that wraps around the planet.
function cloudTexture() {
  return canvasTex(1024, 512, (c, w, h) => {
    const img = c.createImageData(w, h);
    const rnd = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
    const noise = (x, y, wrap) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), t = fy * fy * (3 - 2 * fy);
      const at = (i, j) => rnd(i % wrap, j);
      return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - t) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * t;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 0, amp = 0.5, f = 8;
      const swirl = noise(x / w * 6, y / h * 6, 6) * 1.6;
      for (let o = 0; o < 6; o++, amp *= 0.55, f *= 2) v += amp * noise(x / w * f + swirl, y / h * f / 2 + swirl * 0.5, f);
      const g = 255 * THREE.MathUtils.smoothstep(v, 0.52, 0.85), i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = g; img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }, { data: true });
}

// Natural Earth borders (TopoJSON): unpack the shared arcs into [lon, lat] lists.
function unpack(topo) {
  const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
  const arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
  const rings = (id) => {
    const g = topo.objects.countries.geometries.find((q) => q.id === id);
    return (g.type === 'Polygon' ? [g.arcs] : g.arcs).map((poly) => poly[0].flatMap((i) => (i < 0 ? [...arcs[~i]].reverse() : arcs[i])));
  };
  return { arcs, rings };
}

async function buildGlobe(globe, maxTexture) {
  const [day, clouds, topo] = await Promise.all([image('earth.jpg', maxTexture), cloudTexture(), fetch(asset('borders.json')).then((r) => r.json())]);
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); globe.add(m); return m; };
  const sun = v(0.5, 0.55, 0.85).normalize();
  const vertexShader = 'varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const shader = (fragment, extra) => new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, sun: { value: sun } }, vertexShader, ...extra,
    fragmentShader: `uniform sampler2D map; uniform vec3 sun; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main() { vec3 n = normalize(vN), eye = normalize(cameraPosition - vP); float light = smoothstep(-0.25, 0.9, dot(n, sun)); ${fragment}
      #include <colorspace_fragment>
      }`,
  });
  const ground = shader(`vec3 c = texture2D(map, vUv).rgb; float sea = smoothstep(0.02, 0.12, c.b - c.r);
    float glint = pow(max(dot(reflect(-sun, n), eye), 0.0), 40.0) * sea * 0.5;
    gl_FragColor = vec4(c * (0.25 + 1.25 * light) + glint + vec3(0.25, 0.55, 1.0) * pow(1.0 - max(dot(n, eye), 0.0), 3.0) * 0.7, 1.0);`);
  ground.uniforms.map.value = day;
  mesh(new THREE.SphereGeometry(R, 160, 100), ground);
  const sky = shader(`float a = texture2D(map, vUv).r; gl_FragColor = vec4(vec3(0.25 + light), a * fade);`, { transparent: true, depthWrite: false });
  sky.fragmentShader = 'uniform float fade;\n' + sky.fragmentShader;
  sky.uniforms.map.value = clouds; sky.uniforms.fade = { value: 0.8 };
  const cloudBall = mesh(new THREE.SphereGeometry(R * 1.012, 128, 80), sky); cloudBall.renderOrder = 2;
  mesh(new THREE.SphereGeometry(R * 1.09, 96, 64), shader(`float rimLight = pow(clamp(dot(n, eye) * -2.6, 0.0, 1.0), 2.0);
    gl_FragColor = vec4(0.25, 0.6, 1.0, rimLight * (0.35 + 0.65 * light));`, { side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));

  // borders, then Tunisia and France picked out
  const { arcs, rings } = unpack(topo);
  const points = [];
  for (const arc of arcs) for (let i = 1; i < arc.length; i++) points.push(onGlobe(arc[i - 1], R * 1.001), onGlobe(arc[i], R * 1.001));
  globe.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4 })));
  const lineMats = [];
  const fill = canvasTex(4096, 2048, (c, w, h) => {
    for (const [id, color] of [['788', '#ff5a4d'], ['250', '#4d96ff']]) for (const ring of rings(id)) {
      c.beginPath(); ring.forEach(([lo, la], i) => c[i ? 'lineTo' : 'moveTo']((lo + 180) / 360 * w, (90 - la) / 180 * h)); c.closePath();
      c.fillStyle = color; c.globalAlpha = 0.45; c.fill();
      const geo = new LineGeometry().setPositions(ring.flatMap((q) => onGlobe(q, R * 1.0025).toArray()));
      const mat = new LineMaterial({ color, linewidth: 3, toneMapped: false }); lineMats.push(mat);
      globe.add(new Line2(geo, mat));
    }
  });
  mesh(new THREE.SphereGeometry(R * 1.0007, 160, 100), new THREE.MeshBasicMaterial({ map: fill, transparent: true, depthWrite: false, toneMapped: false }));

  const stars = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 1500 }, (_, i) => new THREE.Vector3().setFromSphericalCoords(12 + (i % 9), Math.acos(1 - 2 * ((i * 0.618) % 1)), i * 2.4)));
  globe.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: '#cfe2ff', size: 0.045 })));
  return { lineMats, cloudBall, cloudFade: sky.uniforms.fade };
}

export async function buildAbroad(scene, placed, models, renderer) {
  const flat = new THREE.Group(), globe = new THREE.Group(); globe.position.copy(G); scene.add(flat, globe);
  const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const std = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
  const lit = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const box = (w, h, d, mat, x, y, z) => mesh(flat, new THREE.BoxGeometry(w, h, d), mat, P.x + x, P.y + y, P.z + z);

  // ---- the Earth ----
  const earth = await buildGlobe(globe, Math.min(4096, renderer.capabilities.maxTextureSize));
  const tunis = [10.18, 36.8], paris = [2.35, 48.86];
  const a = onGlobe(tunis).normalize(), b = onGlobe(paris).normalize();
  const along = (s) => a.clone().lerp(b, s).normalize();
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => along(i / 32).multiplyScalar(R + 0.02 + 0.09 * Math.sin(Math.PI * i / 32))));
  const arc = mesh(globe, new THREE.TubeGeometry(curve, 128, 0.004, 8), lit('#8fe3ff'));
  for (const d of [a, b]) mesh(globe, new THREE.SphereGeometry(0.009, 16, 12), lit('#ffffff')).position.copy(d).multiplyScalar(R + 0.02);
  const pulse = mesh(globe, new THREE.SphereGeometry(0.014, 16, 12), lit('#ffffff'));

  // Low over one country, up to see the planet, across, and down into the other.
  const flight = (back) => (k) => {
    const s = smooth((k - 0.22) / 0.56), t = back ? 1 - s : s, lift = Math.sin(Math.PI * THREE.MathUtils.clamp(k, 0, 1)) ** 2;
    const drawn = Math.floor(128 * smooth((k - 0.15) / 0.55)) * 48;
    arc.geometry.setDrawRange(back ? arc.geometry.index.count - drawn : 0, drawn);
    earth.cloudFade.value = 0.12 + 0.7 * lift;                     // thin the clouds when close, so the map reads
    return { eye: along(t).multiplyScalar(R + 0.42 + 2.2 * lift).add(G), look: G };
  };

  // ---- her apartment: the other half of the same dinner ----
  const wall = std('#aeb6c4'), dark = std('#232936', 0.5), wood = std('#8d6f55', 0.55), sofa = std('#3d5a75', 0.95);
  box(7, 0.1, 7, wood, 0, -0.05, 0.4);
  box(7, 0.5, 0.1, wall, 0, 0.25, -3.1); box(7, 0.5, 0.1, wall, 0, 3.05, -3.1);
  for (const x of [-3.2, 3.2]) box(0.6, 2.4, 0.1, wall, x, 1.65, -3.1);
  for (const x of [-3.55, 3.55]) box(0.1, 3.3, 7, wall, x, 1.65, 0.4);
  mesh(flat, new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: skylineTexture(), toneMapped: false }), P.x, P.y + 2.2, P.z - 7);
  for (const x of [-0.75, 0.75]) box(0.035, 2.4, 0.05, dark, x, 1.65, -3.07);
  box(5.8, 0.035, 0.05, dark, 0, 2.45, -3.07);
  box(1.9, 0.4, 0.8, sofa, -2.2, 0.25, -2.5); box(1.9, 0.55, 0.22, sofa, -2.2, 0.6, -2.82);
  const tower = decorate(flat, P);
  for (const [x, y, z, color, i] of [[2.2, 2.2, -1.8, '#ffc98a', 9], [-2, 2.6, 1.6, '#a9c8ff', 9]]) {
    const l = new THREE.PointLight(color, i, 8, 2); l.position.set(P.x + x, P.y + y, P.z + z); scene.add(l);
  }

  // Copy the posed family dinner, seat for seat. She and her chair stay real; the rest arrives as hologram.
  const table = placed.filter((p) => Math.hypot(p.object.position.x - HOME.x, p.object.position.z) < 1.6);
  const girl = table.find((p) => p.slot.file === 'daughter' && p.slot.seated);
  const near = (p) => Math.hypot(p.object.position.x - girl.object.position.x, p.object.position.z - girl.object.position.z) < 0.4;
  let girlCopy;
  for (const p of table) {
    const copy = clone(p.object);
    copy.position.add(P).sub(HOME); copy.traverse((o) => { o.raycast = () => {}; });
    flat.add(copy);
    if (p === girl) girlCopy = copy;
    const real = p === girl || (p.slot.file === 'chair' && near(p)) || p.slot.file === 'holographic_projector';
    if (!real) makeHologram(copy);
  }
  // the device is real, so it needs something real to stand on inside the holographic table
  const steel = new THREE.MeshStandardMaterial({ color: '#2a2e38', roughness: 0.3, metalness: 0.75 });
  for (const [top, bottom, h, y] of [[0.23, 0.23, 0.03, 0.732], [0.04, 0.04, 0.7, 0.37], [0.2, 0.22, 0.03, 0.015]]) {
    mesh(flat, new THREE.CylinderGeometry(top, bottom, h, 32), steel, P.x, P.y + y, P.z - 0.3);
  }
  const cake = makeCake(flat, P.x - 0.38, P.y + 0.75, P.z + 0.14);
  makeHologram(cake.object);
  const spots = addRig(flat, P, 3.3, 2.85);
  addRig(scene, HOME, 3.75, 3.75);

  // the scan ring that reads her, and the points of light that leave for home
  const her = girlCopy.position;
  const ring = mesh(flat, new THREE.TorusGeometry(0.46, 0.008, 8, 64), lit('#8fe3ff'), her.x, P.y, her.z); ring.rotation.x = Math.PI / 2;
  const n = 140, bits = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const stream = new THREE.Points(bits, new THREE.PointsMaterial({ color: '#8fe3ff', size: 0.03, toneMapped: false })); stream.frustumCulled = false; flat.add(stream);
  const path = new THREE.QuadraticBezierCurve3(v(her.x, P.y + 1.15, her.z), v(P.x + 0.2, P.y + 0.7, P.z), v(P.x + 2.4, P.y + 2.6, P.z - 3));

  const show = (r, s) => () => { ring.visible = r; stream.visible = s; };
  const chapter = 'From one home to the other';
  const shot = (o) => ({ station: 1, chapter, girl: false, enter: show(false, false), ...o });
  const move = (eye, to, look) => ({ eye, to, look });
  const at = (x, y, z) => v(x, y, z).add(P);
  // close-up of a device: start a step back, ease in
  const closeUp = (s) => move(s.eye.clone().lerp(s.look, -0.7), s.eye, s.look);
  const trip = (back, o) => shot({ frame: flight(back), seconds: 9, auto: true, zoom: 0.5, ...flight(back)(0), ...o });
  const table0 = v(HOME.x, 0.95, 0);

  const shots = [
    shot({ place: 'Leaving Tunisia', girl: true, auto: true, seconds: 3.5, title: 'Far from home', text: 'Let’s follow her. Where is she tonight?',
      eye: v(8, 1.7, 2.4), look: table0, frame: (k) => ({ eye: v(8, 1.7, 2.4).lerp(v(8, 3.45, 3.5), smooth(k)), look: table0 }) }),
    trip(false, { place: 'Tunisia → France', title: 'Tunisia → France', text: 'She lives in Paris now, on the other side of the sea.' }),
    shot({ place: 'Her apartment, Paris', zoom: 1.9, ...move(at(-0.3, 2.3, 3.9), at(-0.2, 1.85, 3.0), at(0.15, 1.2, -1)),
      title: 'One dinner, two homes', text: 'In 2050 she does not have to miss it. In Paris, she is real, and her family is around her in light.' }),
    shot({ place: 'How it works · 1 of 4', enter: show(true, false), ...move(at(1.2, 1.6, 0.9), at(0.9, 1.4, 0.45), at(0, 0.95, -0.55)),
      title: '1 · Scan', text: 'The small device sees how she moves.' }),
    shot({ place: 'How it works · 2 of 4', enter: show(false, false), ...closeUp(spots.mic),
      title: '2 · Listen', text: 'Microphones hear her voice clearly.' }),
    shot({ place: 'How it works · 3 of 4', enter: show(false, true), ...move(at(-2.2, 2.0, 1.6), at(-1.6, 1.9, 1.1), at(0.6, 1.3, -1.1)),
      title: '3 · Send', text: 'Her picture and voice go safely to Tunisia, live.' }),
    trip(true, { place: 'How it works · 4 of 4', title: '4 · Appear', text: 'At home, it is the other way round: her family is real, and she comes in light.' }),
  ];

  const size = new THREE.Vector2();
  return {
    shots,
    update(t, camera) {
      // only draw the place the visitor is in
      const y = camera.position.y;
      flat.visible = y < P.y + 20; globe.visible = !flat.visible && y < G.y + 20;
      if (globe.visible) {
        renderer.getSize(size);
        for (const m of earth.lineMats) m.resolution.copy(size);
        pulse.position.copy(curve.getPoint((t * 0.45) % 1));
        earth.cloudBall.rotation.y = t * 0.004;
      }
      if (!flat.visible) return;
      tower(t);
      ring.position.y = P.y + 0.75 + 0.7 * Math.sin(t * 1.5);
      for (let i = 0; i < n; i++) {
        const p = path.getPoint((i / n + t * 0.3) % 1);
        bits.attributes.position.setXYZ(i, p.x + Math.sin(i * 12.9) * 0.05, p.y + Math.sin(i * 7.7) * 0.05, p.z + Math.cos(i * 5.3) * 0.05);
      }
      bits.attributes.position.needsUpdate = true;
    },
  };
}
