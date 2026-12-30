// The hologram: a blue, see-through, gently flickering figure, and the beam that draws it.
import * as THREE from 'three';

const clock = { value: 0 };

// Adds hologram colouring (or, for the depth pass, just the same cut-off) to a built-in material.
function patch(material, reveal, paint) {
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock; s.uniforms.uReveal = reveal;
    s.vertexShader = 'varying float vH;\nvarying vec3 vN;\nvarying vec3 vV;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vH = (modelMatrix * vec4(transformed, 1.0)).y;
      vec3 n = normal;
      #ifdef USE_SKINNING
        n = vec4(skinMatrix * vec4(n, 0.0)).xyz;
      #endif
      vN = normalize(normalMatrix * n); vV = -mvPosition.xyz;`);
    s.fragmentShader = 'uniform float uTime;\nuniform float uReveal;\nvarying float vH;\nvarying vec3 vN;\nvarying vec3 vV;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      if (vH > uReveal) discard;
      ${paint ? `
      float lum = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11));
      float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
      float lines = 0.5 + 0.5 * sin(vH * 260.0 - uTime * 5.0);
      float sweep = smoothstep(0.06, 0.0, abs(fract(vH * 0.55 - uTime * 0.22) - 0.5));
      float flicker = 0.93 + 0.05 * sin(uTime * 23.0) * sin(uTime * 7.3) - 0.12 * step(0.985, fract(sin(floor(uTime * 9.0) * 91.7) * 437.5));
      vec3 blue = mix(vec3(0.0, 0.16, 0.6), vec3(0.55, 0.95, 1.0), clamp(pow(lum, 0.8) * 1.9, 0.0, 1.0));
      float edge = smoothstep(0.07, 0.0, uReveal - vH) * step(uReveal, 1.9);
      gl_FragColor = vec4(blue + rim * vec3(0.3, 0.8, 1.0) + sweep * 0.35 + edge, clamp((0.6 + 0.18 * lines + rim * 0.4 + sweep * 0.2 + edge) * flicker, 0.0, 0.92));
      ` : ''}`);
  };
  material.customProgramCacheKey = () => (paint ? 'holo-paint' : 'holo-depth');
  return material;
}

// Converts a placed model into a hologram. `reveal` is the height (m) up to which she is drawn.
export function makeHologram(object, startHidden = false) {
  const reveal = { value: startHidden ? -1 : 3 };
  const meshes = [];
  object.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const mesh of meshes) {
    const old = mesh.material;
    const common = { map: old.map, color: old.color, alphaTest: old.alphaTest, side: old.side, transparent: true };
    // depth first, so she reads as one see-through body instead of overlapping parts
    const depth = mesh.clone(false);
    depth.material = patch(new THREE.MeshBasicMaterial({ ...common, colorWrite: false }), reveal, false);
    if (mesh.isSkinnedMesh) depth.bind(mesh.skeleton, mesh.bindMatrix);
    depth.renderOrder = 1; depth.raycast = () => {};
    mesh.parent.add(depth);
    mesh.material = patch(new THREE.MeshBasicMaterial({ ...common, depthWrite: false, toneMapped: false }), reveal, true);
    mesh.renderOrder = 2; depth.frustumCulled = mesh.frustumCulled = false;
  }
  return reveal;
}

// A cone of light from the projector lens to the figure, with drifting motes and a ring at the source.
export function makeBeam(scene, from, to, endRadius = 0.36) {
  const group = new THREE.Group(); scene.add(group);
  const power = { value: 1 };
  const dir = to.clone().sub(from), length = dir.length();
  const uniforms = { uTime: clock, uPower: power };
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(endRadius, 0.11, length, 40, 1, true), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform float uPower; varying vec2 vUv;
      void main() {
        float rays = 0.65 + 0.35 * sin(vUv.x * 150.0 + sin(uTime * 1.3) * 3.0) * sin(vUv.x * 63.0 - uTime);
        float pulse = 0.85 + 0.15 * sin(vUv.y * 40.0 - uTime * 8.0);
        float a = mix(0.55, 0.0, smoothstep(0.0, 1.0, vUv.y)) * rays * pulse * uPower;
        gl_FragColor = vec4(0.25, 0.7, 1.0, a);
      }`,
  }));
  cone.position.copy(from).addScaledVector(dir, 0.5);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  cone.raycast = () => {}; cone.renderOrder = 3;
  group.add(cone);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 8, 40), new THREE.MeshBasicMaterial({ color: '#8fe0ff', toneMapped: false }));
  ring.position.copy(from); ring.rotation.x = Math.PI / 2; ring.raycast = () => {};
  group.add(ring);

  const N = 70, pos = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [Math.random(), Math.random() * 6.28, Math.sqrt(Math.random())]);
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)),
    new THREE.PointsMaterial({ color: '#bfeaff', size: 0.014, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  motes.frustumCulled = false; motes.raycast = () => {};
  group.add(motes);
  const side = new THREE.Vector3(1, 0, 0).applyQuaternion(cone.quaternion), up = new THREE.Vector3(0, 0, 1).applyQuaternion(cone.quaternion);
  const p = new THREE.Vector3();

  return {
    set(v) { power.value = v; group.visible = v > 0.001; ring.scale.setScalar(0.6 + 0.4 * v); },
    update(t) {
      if (!group.visible) return;
      seed.forEach(([offset, angle, radius], i) => {
        const u = (offset + t * 0.09) % 1, r = (0.11 + (endRadius - 0.11) * u) * radius;
        p.copy(from).addScaledVector(dir, u).addScaledVector(side, Math.cos(angle + t * 0.4) * r).addScaledVector(up, Math.sin(angle + t * 0.4) * r);
        p.toArray(pos, i * 3);
      });
      motes.geometry.attributes.position.needsUpdate = true;
    },
  };
}

export const tickHolograms = (t) => { clock.value = t; };

// Birthday cake with flickering candles (there is no GLB for it).
export function makeCake(scene, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const std = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
  const add = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 40), std('#e9e2d2', 0.3), 0, 0.006, 0);
  add(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 40), std('#f6ead2'), 0, 0.058, 0);
  const icing = std('#2b74ba', 0.35);
  add(new THREE.TorusGeometry(0.13, 0.011, 8, 40), icing, 0, 0.102, 0).rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(0.13, 0.009, 8, 40), icing, 0, 0.022, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) add(new THREE.SphereGeometry(0.012, 8, 6), std('#c9a04a', 0.4), Math.sin(i * 0.524) * 0.095, 0.108, Math.cos(i * 0.524) * 0.095);
  const flames = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566, px = Math.sin(a) * 0.055, pz = Math.cos(a) * 0.055;
    add(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 8), std('#c23b4f'), px, 0.138, pz);
    const f = add(new THREE.SphereGeometry(0.009, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffc14d', toneMapped: false }), px, 0.188, pz);
    f.scale.y = 1.9; flames.push(f);
  }
  return {
    object: g,
    update(t) { flames.forEach((f, i) => f.scale.set(1, 1.8 + 0.35 * Math.sin(t * 11 + i * 2) * Math.sin(t * 5 + i), 1)); },
  };
}
