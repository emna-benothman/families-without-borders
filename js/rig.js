// The capture-and-playback kit, the same in both homes: microphones and speakers.
import * as THREE from 'three';

const shell = new THREE.MeshStandardMaterial({ color: '#e8ebf0', roughness: 0.35, metalness: 0.3 });
const dark = new THREE.MeshStandardMaterial({ color: '#161a22', roughness: 0.25, metalness: 0.6 });
const glow = new THREE.MeshBasicMaterial({ color: '#5fd4ff', toneMapped: false });

const part = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
const disc = (g, r, d, mat, x, y, z) => { const m = part(g, new THREE.CylinderGeometry(r, r, d, 32), mat, x, y, z); m.rotation.x = Math.PI / 2; return m; };
const rim = (g, r, x, y, z) => part(g, new THREE.TorusGeometry(r, 0.006, 8, 40), glow, x, y, z);

// Each device is built facing +z.
const BUILD = {
  mic(g) {
    part(g, new THREE.CylinderGeometry(0.09, 0.11, 0.05, 32), shell);
    for (let i = 0; i < 6; i++) part(g, new THREE.SphereGeometry(0.016, 12, 8), dark, Math.sin(i * 1.047) * 0.06, 0.03, Math.cos(i * 1.047) * 0.06);
    rim(g, 0.1, 0, 0.012, 0).rotation.x = Math.PI / 2;
  },
  speaker(g) {
    part(g, new THREE.CylinderGeometry(0.1, 0.1, 0.36, 32), dark);
    for (const y of [-0.182, 0.182]) part(g, new THREE.CylinderGeometry(0.104, 0.104, 0.015, 32), shell, 0, y, 0);
    rim(g, 0.102, 0, 0.14, 0).rotation.x = Math.PI / 2;
  },
};

// Microphones and speakers around a room; the table device itself does the scanning.
// Returns, per device, where it is and where a close-up camera should stand.
export function addRig(parent, c, hx, hz) {
  const at = { mic: [hx - 0.75, 1.5, -hz + 0.7], speaker: [-hx + 0.3, 1.25, -hz + 1.4] };
  const spots = {};
  const put = (kind, [x, y, z]) => {
    const g = new THREE.Group(); BUILD[kind](g); g.position.set(c.x + x, c.y + y, c.z + z); parent.add(g);
    part(g, new THREE.CylinderGeometry(0.018, 0.018, y - 0.03, 12), dark, 0, -(y + 0.03) / 2, 0);
    return g;
  };
  for (const kind of Object.keys(at)) {
    const g = put(kind, at[kind]);
    const inward = new THREE.Vector3(c.x - g.position.x, 0, c.z - g.position.z).normalize();
    spots[kind] = { look: g.position.clone(), eye: g.position.clone().addScaledVector(inward, 0.8).add(new THREE.Vector3(0, 0.08, 0)) };
  }
  return spots;
}
