// Character -> binary glTF for the exhibition: one skeleton shared by every skinned part, identity bone
// rotations, standing rest pose facing +z on y = 0 (what models.js seatRigged() expects).
// Opaque textures go out as JPEG (texture.userData.mimeType), alpha textures as PNG.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

export async function exportGLB(built, recipe, log = console.log) {
  const params = new URLSearchParams(location.search);
  const path = params.get('exportPath') || `charlab/out/${recipe.name}.glb`;
  const root = new THREE.Group(); root.name = recipe.name;
  for (const o of [...built.group.children]) if (o.visible) root.add(o);
  root.updateMatrixWorld(true);
  let tris = 0; root.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  const glb = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
  const res = await fetch(`/save?path=${encodeURIComponent(path)}`, { method: 'POST', body: new Blob([glb]) });
  log(`exported ${path}: ${(glb.byteLength / 1048576).toFixed(2)} MB, ${tris} tris, ${res.status}`);
}
