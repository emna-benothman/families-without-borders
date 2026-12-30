// Skin texture: the reference portraits projected into the body's UV map (GPU bake), using the same
// photo->model transforms as the face fit, so the painted features sit exactly on the warped geometry.
// Hair, background and clothing pixels are rejected and filled with her own measured skin tone.
import * as THREE from 'three';

const vert = /* glsl */`
  varying vec3 vPos; varying vec3 vN;
  void main() { vPos = position; vN = normal; gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0); }`;

const frag = /* glsl */`
  uniform sampler2D sheet; uniform vec2 sheetSize;
  uniform vec4 T; uniform vec3 U;            // T: s, tu, tv, frontMid ; U: s, tu, tv
  uniform vec4 frontBox; uniform vec4 sideBox; uniform vec4 faceEllipse;   // cx, cy, rx, ry (px)
  uniform vec3 fillColor; uniform vec3 fillDark; uniform vec3 sideGain; uniform int mode;   // 0 skin, 1 hair
  uniform float browY; uniform float earTopY; uniform int dbg; uniform vec4 B; uniform vec4 backBox;   // back view: ppm, mid, floor, on
  uniform vec4 sideKeep[3]; uniform float faceZ;                  // profile regions free of hair: face front, ear
  varying vec3 vPos; varying vec3 vN;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  vec4 look(vec2 px) { return texture2D(sheet, vec2(px.x / sheetSize.x, 1.0 - px.y / sheetSize.y)); }
  float inBox(vec2 p, vec4 b) { return step(b.x, p.x) * step(p.x, b.z) * step(b.y, p.y) * step(p.y, b.w); }
  float softBox(vec2 p, vec4 b, float f) { return smoothstep(b.x, b.x + f, p.x) * smoothstep(b.z, b.z - f, p.x) * smoothstep(b.y, b.y + f, p.y) * smoothstep(b.w, b.w - f, p.y); }
  float skinness(vec3 c) {                    // 1 for skin, lips, brows-free skin; 0 for hair, grey, green, cream
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, 1e-3);
    float warm = smoothstep(0.04, 0.10, c.r - c.b) * smoothstep(-0.02, 0.03, c.r - c.g);
    return warm * smoothstep(0.24, 0.34, mx) * smoothstep(0.12, 0.2, sat);
  }
  float hairness(vec3 c) {
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
    return (1.0 - smoothstep(0.26, 0.36, mx)) * step(0.012, mx - mn + 0.02 * step(mx, 0.18));
  }
  vec4 sampleValid(vec2 px, vec4 box, bool interior) {
    if (inBox(px, box) < 0.5) return vec4(0.0);
    vec3 c = look(px).rgb;
    if (mode == 1) return vec4(c, hairness(c) * min(min(hairness(look(px + vec2(2.0, 0.0)).rgb), hairness(look(px - vec2(2.0, 0.0)).rgb)), min(hairness(look(px + vec2(0.0, 2.0)).rgb), hairness(look(px - vec2(0.0, 2.0)).rgb))));
    float v = skinness(c);
    // soften: neighbours must agree, so single stray hair pixels do not punch holes
    v = min(v, max(skinness(look(px + vec2(1.5, 0.0)).rgb), skinness(look(px - vec2(1.5, 0.0)).rgb)));
    if (interior) v = 1.0;
    return vec4(c, v);
  }
  void main() {
    vec3 n = normalize(vN);
    vec2 f = vec2((vPos.x - T.y) / T.x + T.w, (T.z - vPos.y) / T.x);
    vec2 s = vec2((vPos.z - U.y) / U.x, (U.z - vPos.y) / U.x);
    vec2 e = (f - faceEllipse.xy) / faceEllipse.zw;
    vec2 e2 = e * e; float se = sqrt(sqrt(e2.x * e2.x + e2.y * e2.y));   // squarer than an ellipse: brows and brow tails count as face
    float interior = (1.0 - smoothstep(0.86, 1.02, se)) * step(faceZ, vPos.z);
    vec4 cf = sampleValid(f, frontBox, interior > 0.5);
    // forehead and temples: paint the photo as it is (skin or hairline), so the hair shell's edge blends in
    if (mode == 0 && vPos.y > browY && n.z > 0.15 && inBox(f, frontBox) > 0.5) cf = vec4(look(f).rgb, max(cf.a, smoothstep(browY, browY + 0.012, vPos.y)));
    vec4 cs = sampleValid(s, sideBox, false); cs.rgb = min(cs.rgb * sideGain, vec3(1.0));
    float keep = 0.0; for (int i = 0; i < 3; i++) keep = max(keep, softBox(s, sideKeep[i], 10.0));
    if (mode == 1) { keep = 1.0; cs = sampleValid(s, sideBox, false); interior = 0.0; }
    float lum = dot(cs.rgb, vec3(0.3, 0.59, 0.11)), fl = dot(fillColor, vec3(0.3, 0.59, 0.11));
    if (mode == 0) cs.a *= keep * smoothstep(0.62, 0.78, lum / fl);        // curls are darker than skin
    if (mode == 0 && vPos.y > earTopY && vPos.z < faceZ + 0.045 && inBox(s, sideBox) > 0.5) cs = vec4(look(s).rgb * sideGain, smoothstep(earTopY, earTopY + 0.015, vPos.y));
    float wf = max(smoothstep(0.15, 0.6, n.z), interior * 0.95) * cf.a;   // inside the face: photo even in creases
    float ws = smoothstep(0.25, 0.75, abs(n.x)) * (1.0 - smoothstep(0.35, 0.8, n.z)) * cs.a * (1.0 - 0.9 * interior);
    float wb = 0.0; vec3 cbc = vec3(0.0);
    if (mode == 1 && B.w > 0.5) { vec2 bp = vec2(B.y - vPos.x * B.x, B.z - vPos.y * B.x); vec4 cb = sampleValid(bp, backBox, false); cbc = cb.rgb; wb = smoothstep(0.1, 0.6, -n.z) * cb.a; }
    float tot = wf + ws + wb;
    float k = noise(vPos * 180.0) * 0.6 + noise(vPos * 45.0) * 0.4;
    vec3 fill = mix(fillDark, fillColor, 0.55 + 0.45 * k);
    vec3 photo = tot > 0.0 ? (cf.rgb * wf + cs.rgb * ws + cbc * wb) / tot : fill;
    if (mode == 0) photo *= mix(1.0, 0.84 + 0.16 * smoothstep(-0.5, 0.05, n.z), interior);   // creases inside the face: baked occlusion
    // rgb: photo colour, alpha: confidence (0 = fill by inpainting); background stays alpha 0
    gl_FragColor = vec4(photo, 0.004 + 0.996 * clamp(tot, 0.0, 1.0));
    if (dbg == 1) gl_FragColor = vec4(wf, ws, interior, 1.0);
  }`;

// Mean colour of a sheet rectangle (sRGB 0..1).
export function sheetMean(img, [x0, y0, x1, y1]) {
  const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0;
  const g = c.getContext('2d'); g.drawImage(img, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data; let r = 0, gg = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4; return [r / n / 255, gg / n / 255, b / n / 255];
}

export function bakeSkin(renderer, geometry, img, fit, face, size = 2048, opts = {}) {
  const sheet = new THREE.Texture(img); sheet.needsUpdate = true; sheet.colorSpace = THREE.NoColorSpace;
  sheet.minFilter = THREE.LinearFilter; sheet.generateMipmaps = false;
  const fillColor = opts.fill || sheetMean(img, face.skinSample), fillDark = fillColor.map((c) => c * 0.86);
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
    uniforms: {
      sheet: { value: sheet }, sheetSize: { value: new THREE.Vector2(img.width, img.height) },
      T: { value: new THREE.Vector4(fit.T.s, fit.T.tu, fit.T.tv, face.frontMid) }, U: { value: new THREE.Vector3(fit.U.s, fit.U.tu, fit.U.tv) },
      frontBox: { value: new THREE.Vector4(...(opts.frontBox || face.frontBox)) }, sideBox: { value: new THREE.Vector4(...(opts.sideBox || face.sideBox)) }, 
      faceEllipse: { value: new THREE.Vector4(...face.faceEllipse) },
      browY: { value: fit.browY ?? 9 }, earTopY: { value: fit.earTopY ?? 9 },
      faceZ: { value: fit.faceZ }, dbg: { value: new URLSearchParams(location.search).get('skindbg') ? 1 : 0 }, mode: { value: opts.mode === 'hair' ? 1 : 0 },
      sideGain: { value: new THREE.Vector3(...sheetMean(img, face.skinSample).map((c, i) => c / sheetMean(img, face.sideSkinSample)[i])) },
      sideKeep: { value: [0, 1, 2].map((i) => new THREE.Vector4(...(face.sideKeep[i] || [0, 0, 0, 0]))) },
      B: { value: new THREE.Vector4(opts.back?.ppm || 0, opts.back?.mid || 0, opts.back?.floor || 0, opts.back ? 1 : 0) },
      backBox: { value: new THREE.Vector4(...(opts.back?.box || [0, 0, 0, 0])) },
      fillColor: { value: new THREE.Vector3(...fillColor) }, fillDark: { value: new THREE.Vector3(...fillDark) },
    },
  });
  const rt = new THREE.WebGLRenderTarget(size, size);   // no MSAA: blended edge pixels would draw seam lines
  const scene = new THREE.Scene(), mesh = new THREE.Mesh(geometry, mat); mesh.frustumCulled = false; scene.add(mesh);
  const cam = new THREE.Camera();
  const prevTarget = renderer.getRenderTarget(), prevClear = renderer.getClearAlpha(), prevColor = renderer.getClearColor(new THREE.Color());
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
  // resolve MSAA into a plain target to read
  const plain = new THREE.WebGLRenderTarget(size, size);
  renderer.setRenderTarget(plain); renderer.clear();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }' }));
  const qs = new THREE.Scene(); qs.add(quad); renderer.render(qs, cam);
  const px = new Uint8Array(size * size * 4); renderer.readRenderTargetPixels(plain, 0, 0, size, size, px);
  renderer.setRenderTarget(prevTarget); renderer.setClearColor(prevColor, prevClear);
  rt.dispose(); plain.dispose(); sheet.dispose(); mat.dispose();
  inpaint(px, size, fillColor, opts.mode === 'hair');
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const g = canvas.getContext('2d'), out = g.createImageData(size, size);
  for (let y = 0; y < size; y++) out.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);   // GL rows are bottom-up
  g.putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.userData.mimeType = 'image/jpeg';
  tex.anisotropy = 4;
  return { texture: tex, canvas, fillColor };
}

// Push-pull inpainting: low-confidence texels take the smoothly spread colour of confident ones,
// so photo regions fade naturally into her skin tone with no visible patch edges.
function inpaint(px, size, fill, hairMode) {
  const levels = [], own = new Float32Array(size * size), orig = px.slice();
  let w = size, cur = new Float32Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const a = px[i * 4 + 3] / 255; let c = a < 0.003 ? 0 : Math.max(0, (a - 0.004) / 0.996);
    // dark (hair) texels keep their own colour but do not spread into the inpainted skin
    const lum = (0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2]) / 255;
    own[i] = c; if (!hairMode && lum < 0.3) c = 0;
    cur[i * 4] = px[i * 4] / 255 * c; cur[i * 4 + 1] = px[i * 4 + 1] / 255 * c; cur[i * 4 + 2] = px[i * 4 + 2] / 255 * c; cur[i * 4 + 3] = c;
  }
  levels.push(cur);
  while (w > 1) {                                   // push: weighted downsample
    const h = w >> 1, nxt = new Float32Array(h * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let k = 0; k < 4; k++) {
      const s = (yy, xx) => cur[((y * 2 + yy) * w + x * 2 + xx) * 4 + k];
      nxt[(y * h + x) * 4 + k] = s(0, 0) + s(0, 1) + s(1, 0) + s(1, 1);
    }
    for (let i = 0; i < h * h; i++) { const a = nxt[i * 4 + 3]; if (a > 1) { for (let k = 0; k < 4; k++) nxt[i * 4 + k] /= a; } }
    levels.push(nxt); cur = nxt; w = h;
  }
  const top = levels[levels.length - 1];
  if (top[3] > 0) for (let k = 0; k < 3; k++) top[k] /= top[3]; else top.set([...fill, 1]);
  top[3] = 1;
  for (let l = levels.length - 2; l >= 0; l--) {    // pull: fill gaps from the coarser level (bilinear)
    const a = levels[l], b = levels[l + 1], W = Math.sqrt(a.length / 4), H = W >> 1;
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, c = Math.min(1, a[i + 3]);
      const fx = Math.min(H - 1, Math.max(0, (x - 0.5) / 2)), fy = Math.min(H - 1, Math.max(0, (y - 0.5) / 2));
      const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(H - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
      for (let k = 0; k < 3; k++) {
        const v = (b[(y0 * H + x0) * 4 + k] * (1 - tx) + b[(y0 * H + x1) * 4 + k] * tx) * (1 - ty) + (b[(y1 * H + x0) * 4 + k] * (1 - tx) + b[(y1 * H + x1) * 4 + k] * tx) * ty;
        const own = a[i + 3] > 0 ? a[i + k] / a[i + 3] : 0;
        a[i + k] = own * c + v * (1 - c);
      }
      a[i + 3] = 1;
    }
  }
  const base = levels[0];
  for (let i = 0; i < size * size; i++) {
    const c = own[i];
    for (let k = 0; k < 3; k++) px[i * 4 + k] = Math.round(Math.min(1, orig[i * 4 + k] / 255 * c + base[i * 4 + k] * (1 - c)) * 255);
    px[i * 4 + 3] = 255;
  }
}

// Grow UV islands outward so mip-mapping and seams never show the empty background.
function dilate(px, size, steps) {
  for (let s = 0; s < steps; s++) {
    const src = px.slice();
    for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) {
      const i = (y * size + x) * 4; if (src[i + 3] > 127) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (const o of [-4, 4, -size * 4, size * 4]) if (src[i + o + 3] > 127) { r += src[i + o]; g += src[i + o + 1]; b += src[i + o + 2]; n++; }
      if (n) { px[i] = r / n; px[i + 1] = g / n; px[i + 2] = b / n; px[i + 3] = 255; }
    }
  }
}
