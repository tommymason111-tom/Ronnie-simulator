// TROLLEY RACING: a pile of tubes, boxes and cards made into one shape (docs/modes/trolley.md): what the trolley, the barriers and the things you go through are built from. One draw however
// much is in it. Colours are the points' own, over one sheet of pictures (props.js sheet); w: what the shader's told about a point (paint, shine), p: what it turns about
import * as THREE from 'three';
const { sin, cos, PI, hypot } = Math, C = new THREE.Color();
export const light = (h) => { C.set(h); return [C.r, C.g, C.b]; };
export class Shape {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.W = []; this.K = []; this.I = []; this.c = [1, 1, 1]; this.w = [0, 0]; this.k = [0, 0, 0, 0]; this.uv = null; this.m = null; }
  // the colour from here on, its paint (0 to 1: how much of it is the racer's own colour) and shine; what part of it moves; where on the sheet its picture is [u0, v0, u1, v1]
  paint(h, own = 0, shine = 0) { this.c = light(h); this.w = [own, shine]; this.uv = null; return this; }
  part(k = 0, x = 0, y = 0, z = 0) { this.k = [x, y, z, k]; return this; }
  pic(r, h = 0xffffff) { this.c = light(h); this.w = [0, 0]; this.uv = r; return this; }
  // everything from here on turned and moved. (x, y, z, round, tip, roll)
  at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { this.m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z); this.q = new THREE.Matrix3().setFromMatrix4(this.m); return this; }
  here() { this.m = null; return this; }
  v(p, n, u = 0, t = 0) { if (this.m) { p = new THREE.Vector3(...p).applyMatrix4(this.m).toArray(); n = new THREE.Vector3(...n).applyMatrix3(this.q).toArray(); } const r = this.uv; this.P.push(...p); this.N.push(...n); this.C.push(...this.c); this.U.push(...(r ? [r[0] + (r[2] - r[0]) * u, r[1] + (r[3] - r[1]) * t] : [0.004, 0.004])); this.W.push(...this.w); this.K.push(...this.k); return this.P.length / 3 - 1; }
  // four corners, round the way they're seen; u across, v down
  quad(a, b, c, d, n) { if (!n) { const e = b.map((v, i) => v - a[i]), f = d.map((v, i) => v - a[i]); n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = hypot(...n) || 1; n = n.map(v => v / l); } const i = this.v(a, n, 0, 1); this.v(b, n, 1, 1); this.v(c, n, 1, 0); this.v(d, n, 0, 0); this.I.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  // a box: its middle, its size. faces: which ('x X y Y z Z': the low side and the high side); f: another picture for the front and the back
  box(x, y, z, w, h, d, faces = 'xXyYzZ') { const a = x - w / 2, b = x + w / 2, c = y - h / 2, e = y + h / 2, f = z - d / 2, g = z + d / 2; for (const s of faces) { if (s === 'Z') this.quad([a, c, g], [b, c, g], [b, e, g], [a, e, g]); if (s === 'z') this.quad([b, c, f], [a, c, f], [a, e, f], [b, e, f]); if (s === 'X') this.quad([b, c, g], [b, c, f], [b, e, f], [b, e, g]); if (s === 'x') this.quad([a, c, f], [a, c, g], [a, e, g], [a, e, f]); if (s === 'Y') this.quad([a, e, g], [b, e, g], [b, e, f], [a, e, f]); if (s === 'y') this.quad([a, c, f], [b, c, f], [b, c, g], [a, c, g]); } return this; }
  // a tube from a to b; r2: its other end; caps: its ends shut
  tube(a, b, r, n = 6, caps = false, r2 = r) { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(); D.normalize(); const X = new THREE.Vector3(Math.abs(D.y) > 0.9 ? 1 : 0, Math.abs(D.y) > 0.9 ? 0 : 1, 0).cross(D).normalize(), Y = new THREE.Vector3().crossVectors(D, X), i0 = this.P.length / 3, sl = (r - r2) / l;
    for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI, c = cos(t), s = sin(t), nx = X.x * c + Y.x * s, ny = X.y * c + Y.y * s, nz = X.z * c + Y.z * s, N = [nx + D.x * sl, ny + D.y * sl, nz + D.z * sl]; this.v([a[0] + nx * r, a[1] + ny * r, a[2] + nz * r], N, i / n, 1); this.v([b[0] + nx * r2, b[1] + ny * r2, b[2] + nz * r2], N, i / n, 0); if (i) { const q = i0 + i * 2; this.I.push(q - 2, q, q - 1, q, q + 1, q - 1); } }
    if (caps) for (const [e, R, s] of [[a, r, -1], [b, r2, 1]]) { const N = [D.x * s, D.y * s, D.z * s], c = this.v(e, N, 0.5, 0.5); for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI; this.v([e[0] + (X.x * cos(t) + Y.x * sin(t)) * R, e[1] + (X.y * cos(t) + Y.y * sin(t)) * R, e[2] + (X.z * cos(t) + Y.z * sin(t)) * R], N, 0.5 + cos(t) / 2, 0.5 + sin(t) / 2); if (i) this.I.push(c, s > 0 ? c + i : c + i + 1, s > 0 ? c + i + 1 : c + i); } } return this; }
  // (a line of tubes, end to end)
  run(pts, r, n = 6) { for (let i = 1; i < pts.length; i++) this.tube(pts[i - 1], pts[i], r, n); return this; }
  geometry(extra = true) { const g = new THREE.BufferGeometry(), n = this.P.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.N, v => Math.round(Math.max(-1, Math.min(1, v)) * 127)), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.C), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.U), 2)); if (extra) { g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(this.W), 2)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(this.K), 4)); } g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); g.computeBoundingSphere(); return g; }
}
