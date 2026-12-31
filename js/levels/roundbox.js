// A BOX WITH ROUNDED EDGES, made as three.js's own RoundedBoxGeometry makes it, number for number (tests/loadsums.test.mjs), without the
// waste: it cut a plain box up into lists afresh for every one (a pub has thousands: 400MB thrown away as it loads). Which way
// each corner of the cut-up box faces, and how far round its bend it is for the picture, only go with how finely it's cut, so
// they're worked out once for each and only sized here.
import * as THREE from 'three';
import { maker } from './standin.js';
const CUT = new Map();      // (how finely it's cut -> its corners: which side of the middle each is (sx, sy, sz), the way it faces (nx.., and N as it's stored), its picture place (U))
// (for each of the six sides, its picture's across and up: the axis, the one left out, which length, and whether it runs backwards)
const SIDES = [[2, 1, 2, 0, 1, 2, 1, 1], [2, 1, 2, 1, 1, 2, 1, 1], [0, 2, 0, 1, 2, 0, 2, 0], [0, 2, 0, 1, 2, 0, 2, 1], [0, 1, 0, 1, 1, 0, 1, 1], [0, 1, 0, 0, 1, 0, 1, 1]];
function cut(s) {
  let c = CUT.get(s); if (c) return c; const box = new THREE.BoxGeometry(1, 1, 1, s, s, s), g = box.toNonIndexed(), P = g.attributes.position.array, n = P.length / 3, half = 0.5 / s;
  c = { n, S: new Float64Array(n * 3), D: new Float64Array(n * 3), N: new Float32Array(n * 3), U: [], groups: box.groups }; const v = new THREE.Vector3(), t = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let i = 0; i < n; i++) { v.fromArray(P, i * 3); for (let a = 0; a < 3; a++) c.S[i * 3 + a] = Math.sign(P[i * 3 + a]);
    v.x -= Math.sign(v.x) * half; v.y -= Math.sign(v.y) * half; v.z -= Math.sign(v.z) * half; v.normalize(); v.toArray(c.D, i * 3); v.toArray(c.N, i * 3);
    const side = Math.floor(i * 3 / (P.length / 6)), F = SIDES[side]; dir.set(0, 0, 0).setComponent(side >> 1, side & 1 ? -1 : 1);
    for (let q = 0; q < 8; q += 4) { t.copy(v).setComponent(F[q + 1], 0).normalize(); c.U.push(1.0 - (t.angleTo(dir) / (Math.PI / 4)), Math.sign(t.getComponent(F[q])) === 1 ? 1 : 0, F[q + 2], F[q + 3]); } }
  c.U = Float64Array.from(c.U); CUT.set(s, c); return c;
}
class Rounded extends THREE.BufferGeometry {
  constructor(width = 1, height = 1, depth = 1, segments = 2, radius = 0.1) {
    super(); this.type = 'BoxGeometry'; const s = segments * 2 + 1, c = cut(s), n = c.n, { S, D, U } = c, P = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    radius = Math.min(width / 2, height / 2, depth / 2, radius); const bx = width * (1 / 2) - radius, by = height * (1 / 2) - radius, bz = depth * (1 / 2) - radius;
    for (let i = 0; i < n * 3; i += 3) { P[i] = bx * S[i] + D[i] * radius; P[i + 1] = by * S[i + 1] + D[i + 1] * radius; P[i + 2] = bz * S[i + 2] + D[i + 2] * radius; }
    // (the picture: how much of it goes to a side's rounded edges (arc) and to the flat between them (flat))
    const round = 2 * Math.PI * radius / 4, arc = [0, 0, 0], flat = [0, 0, 0]; for (let a = 0; a < 3; a++) { const m = Math.max((a === 0 ? width : a === 1 ? height : depth) - 2 * radius, 0); arc[a] = 0.5 * round / (round + m); flat[a] = m / (round + m); }
    for (let i = 0, j = 0; i < n * 2; i++, j += 4) { const k = arc[U[j + 2]], u = U[j + 1] ? U[j] * k : flat[U[j + 2]] + k + k * (1.0 - U[j]); uv[i] = U[j + 3] ? 1.0 - u : u; }
    this.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.setAttribute('normal', new THREE.BufferAttribute(c.N.slice(), 3)); this.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    for (const q of c.groups) this.addGroup(q.start, q.count, q.materialIndex);
  }
}
export const RoundedBoxGeometry = maker(Rounded, 'RoundedBoxGeometry');      // (or a stand-in, in a place that's saved ready made: standin.js)
