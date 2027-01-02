// THREE.JS'S OWN BOX AND SPHERE ROUND A SHAPE, the same sums on the numbers themselves (it goes through a call or three a
// point, and a level asks for them all the time: a fifth of a second in one go for the pub's floor). Bit for bit the same
// answer; anything out of the ordinary (morphs, packed or shared-out points) goes to three.js as before. tests/loadsums.test.mjs
// And a shape moved, turned or sized (applyMatrix4), the same way: each number asked for on its own was a throwaway, 45,000 pieces a pub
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
  const A = THREE.BufferAttribute.prototype, move0 = A.applyMatrix4, turn0 = A.applyNormalMatrix, nm = new THREE.Matrix3(), threes = (a) => !a.isInterleavedBufferAttribute && a.itemSize === 3 && !a.normalized && a.array instanceof Float32Array;
  A.applyMatrix4 = function (m) { if (!threes(this)) return move0.call(this, m);
    const a = this.array, n = this.count * 3, [e0, e1, e2, e3, e4, e5, e6, e7, e8, e9, e10, e11, e12, e13, e14, e15] = m.elements;
    for (let i = 0; i < n; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2], w = 1 / (e3 * x + e7 * y + e11 * z + e15); a[i] = (e0 * x + e4 * y + e8 * z + e12) * w; a[i + 1] = (e1 * x + e5 * y + e9 * z + e13) * w; a[i + 2] = (e2 * x + e6 * y + e10 * z + e14) * w; }
    return this; };
  A.applyNormalMatrix = function (m) { if (!threes(this)) return turn0.call(this, m);
    const a = this.array, n = this.count * 3, [e0, e1, e2, e3, e4, e5, e6, e7, e8] = m.elements;
    for (let i = 0; i < n; i += 3) { const p = a[i], q = a[i + 1], r = a[i + 2], x = e0 * p + e3 * q + e6 * r, y = e1 * p + e4 * q + e7 * r, z = e2 * p + e5 * q + e8 * r, s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); a[i] = x * s; a[i + 1] = y * s; a[i + 2] = z * s; }
    return this; };
  const shape0 = P.applyMatrix4;
  P.applyMatrix4 = function (m) { const { position: p, normal: n, tangent } = this.attributes; if (tangent) return shape0.call(this, m);
    if (p) { p.applyMatrix4(m); p.needsUpdate = true; } if (n) { n.applyNormalMatrix(nm.getNormalMatrix(m)); n.needsUpdate = true; }
    if (this.boundingBox !== null) this.computeBoundingBox(); if (this.boundingSphere !== null) this.computeBoundingSphere(); return this; };
  // (and the way its skin faces at each point, from its triangles)
  const face0 = P.computeVertexNormals;
  P.computeVertexNormals = function () { const p = this.attributes.position, had = this.attributes.normal, ix = this.index; if (!p || !threes(p) || (had && !threes(had)) || (ix && (ix.isInterleavedBufferAttribute || ix.normalized))) return face0.call(this);
    if (!had) this.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.count * 3), 3)); const n = this.attributes.normal, A = p.array, N = n.array, I = ix ? ix.array : null, many = ix ? ix.count : p.count, end = n.count * 3; if (had) N.fill(0, 0, end);
    for (let t = 0; t < many; t += 3) { const a = (I ? I[t] : t) * 3, b = (I ? I[t + 1] : t + 1) * 3, c = (I ? I[t + 2] : t + 2) * 3, bx = A[b], by = A[b + 1], bz = A[b + 2], cx = A[c] - bx, cy = A[c + 1] - by, cz = A[c + 2] - bz, ax = A[a] - bx, ay = A[a + 1] - by, az = A[a + 2] - bz, x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax;
      if (I) { const a0 = N[a] + x, a1 = N[a + 1] + y, a2 = N[a + 2] + z, b0 = N[b] + x, b1 = N[b + 1] + y, b2 = N[b + 2] + z, c0 = N[c] + x, c1 = N[c + 1] + y, c2 = N[c + 2] + z; N[a] = a0; N[a + 1] = a1; N[a + 2] = a2; N[b] = b0; N[b + 1] = b1; N[b + 2] = b2; N[c] = c0; N[c + 1] = c1; N[c + 2] = c2; }
      else { N[a] = N[b] = N[c] = x; N[a + 1] = N[b + 1] = N[c + 1] = y; N[a + 2] = N[b + 2] = N[c + 2] = z; } }
    for (let i = 0; i < end; i += 3) { const x = N[i], y = N[i + 1], z = N[i + 2], s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[i] = x * s; N[i + 1] = y * s; N[i + 2] = z * s; }
    n.needsUpdate = true; };
}
