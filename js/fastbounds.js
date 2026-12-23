// THREE.JS'S OWN BOX AND SPHERE ROUND A SHAPE, the same sums on the numbers themselves (it goes through a call or three a
// point, and a level asks for them all the time: a fifth of a second in one go for the pub's floor). Bit for bit the same
// answer; anything out of the ordinary (morphs, packed or shared-out points) goes to three.js as before. tests/loadsums.test.mjs
import * as THREE from 'three';
const P = THREE.BufferGeometry.prototype;
if (!P.__fastBounds) { P.__fastBounds = true; const box0 = P.computeBoundingBox, sphere0 = P.computeBoundingSphere;
  const plain = (g) => { const p = g.attributes.position; return p && p.isBufferAttribute && !p.isInterleavedBufferAttribute && p.itemSize === 3 && !p.normalized && p.array instanceof Float32Array && p.array.length >= p.count * 3 && !(g.morphAttributes && g.morphAttributes.position) ? p : null; };
  P.computeBoundingBox = function () { const p = plain(this); if (!p) return box0.call(this);
    const A = p.array, n = p.count * 3; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2]; if (x !== x || y !== y || z !== z) return box0.call(this);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (this.boundingBox === null) this.boundingBox = new THREE.Box3(); this.boundingBox.min.set(x0, y0, z0); this.boundingBox.max.set(x1, y1, z1); };
  P.computeBoundingSphere = function () { const p = plain(this); if (!p || !p.count) return sphere0.call(this);
    const A = p.array, n = p.count * 3; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2]; if (x !== x || y !== y || z !== z) return sphere0.call(this);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5, cz = (z0 + z1) * 0.5; let m = 0;
    for (let i = 0; i < n; i += 3) { const dx = cx - A[i], dy = cy - A[i + 1], dz = cz - A[i + 2], d = dx * dx + dy * dy + dz * dz; if (d > m) m = d; }
    if (this.boundingSphere === null) this.boundingSphere = new THREE.Sphere(); this.boundingSphere.center.set(cx, cy, cz); this.boundingSphere.radius = Math.sqrt(m); };
}
