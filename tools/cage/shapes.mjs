// THE CAGE's build tools (tools/cage/build.mjs): a pile of flat pieces with a place in the atlas, a colour, and where they stand; and rays through it
// all for the baked light. Node only, nothing the game loads
const { sin, cos, PI, hypot, max, min, ceil, abs, floor, sqrt } = Math;
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, len = (a) => hypot(...a), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hex = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return typeof c === 'number' ? [f(c >> 16), f((c >> 8) & 255), f(c & 255)] : c; };
export { hex };

export class Pile {
  constructor(atlas) { this.v = []; this.i = []; this.A = atlas; this.M = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]; this.st = []; this.d = {}; }      // v: { p, n, uv, c, em, gl, side, k }
  // stand things somewhere: at(x, y, z, turn, () => { ... })
  at(x, y, z, ry, f) { this.st.push(this.M); const c = cos(ry), s = sin(ry), T = [[c, 0, s, x], [0, 1, 0, y], [-s, 0, c, z]], M = this.M; this.M = M.map(r => [0, 1, 2, 3].map(j => r[0] * T[0][j] + r[1] * T[1][j] + r[2] * T[2][j] + (j === 3 ? r[3] : 0))); f(); this.M = this.st.pop(); }
  tilt(x, y, z, rx, rz, f) { this.st.push(this.M); const a = cos(rx), b = sin(rx), c = cos(rz), d = sin(rz), T = [[c, -d, 0, x], [a * d, a * c, -b, y], [b * d, b * c, a, z]], M = this.M; this.M = M.map(r => [0, 1, 2, 3].map(j => r[0] * T[0][j] + r[1] * T[1][j] + r[2] * T[2][j] + (j === 3 ? r[3] : 0))); f(); this.M = this.st.pop(); }
  P(p) { return this.M.map(r => r[0] * p[0] + r[1] * p[1] + r[2] * p[2] + r[3]); }
  with(d, f) { const was = this.d; this.d = { ...was, ...d }; f(); this.d = was; }
  // a flat piece: four corners, anticlockwise as you look at it. o: uv (a name in the atlas), m (metres one picture covers: it repeats; without it, it fits once),
  // c (colour), em (lights itself), gl (shiny when wet), side (which side of the cage it's on: cut away when the camera's outside it), cell (how big its squares are)
  quad(a, b, c, d, o = {}) {
    o = { ...this.d, ...o }; const [A, B, C, D] = [a, b, c, d].map(p => this.P(p)), n = norm(cross(sub(B, A), sub(D, A))), W = len(sub(B, A)), H = max(len(sub(D, A)), len(sub(C, B))), R = this.A[o.uv || 'plain'], cell = o.cell || 0.7, col = hex(o.c ?? 0xffffff), top = o.ct ? hex(o.ct) : col;
    let U = [0, 1], V = [0, 1]; const cut = (L, m, c0) => { const st = m / max(1, ceil(m / c0)), l = [0]; for (let x = st; x < L - 1e-3; x += st) l.push(x / L); l.push(1); return l; };
    const even = (L) => { const k = max(1, ceil(L / cell)); return Array.from({ length: k + 1 }, (_, i) => i / k); };
    U = o.m ? cut(W, o.m, cell) : even(W); V = o.m ? cut(H, o.m, cell) : even(H); if (o.one) { U = [0, 1]; V = [0, 1]; }
    const at = (u, v) => mix(mix(A, B, u), mix(D, C, u), v), e = 0.6;      // (half a pixel in from the edge of its picture)
    for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i + 1 < U.length; i++) {
      let u0 = U[i], u1 = U[i + 1], v0 = V[j], v1 = V[j + 1], s; if (o.m) { const f = (x, L) => { const q = x * L / o.m; return q; }; const bu = floor(f(u0, W) + 1e-4), bv = floor(f(v0, H) + 1e-4); s = [f(u0, W) - bu, f(u1, W) - bu, f(v0, H) - bv, f(v1, H) - bv]; if (bu & 1) { s[0] = 1 - s[0]; s[1] = 1 - s[1]; } } else s = [u0, u1, v0, v1];
      if (o.flip) { s[0] = 1 - s[0]; s[1] = 1 - s[1]; } const X = (t) => R[0] + e + (R[2] - 2 * e) * min(1, max(0, t)), Y = (t) => R[1] + e + (R[3] - 2 * e) * (1 - min(1, max(0, t)));
      const k = this.v.length; for (const [u, v, su, sv] of [[u0, v0, s[0], s[2]], [u1, v0, s[1], s[2]], [u1, v1, s[1], s[3]], [u0, v1, s[0], s[3]]]) this.v.push({ p: at(u, v), n, uv: o.rot ? [X(sv), Y(su)] : [X(su), Y(sv)], c: mix(col, top, v), em: o.em || 0, gl: o.gl || 0, side: o.side || 0, tw: o.tw, noshade: o.ns });
      this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  }
  // a box, its middle at x, y, z. f: per face { px, nx, py, ny, pz, nz }: options of its own, or false for not there
  box(w, h, d, x, y, z, o = {}, f = {}) {
    const X0 = x - w / 2, X1 = x + w / 2, Y0 = y - h / 2, Y1 = y + h / 2, Z0 = z - d / 2, Z1 = z + d / 2, q = (k, ...p) => { if (f[k] !== false) this.quad(...p, { ...o, ...(f[k] || {}) }); };
    q('pz', [X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]); q('nz', [X1, Y0, Z0], [X0, Y0, Z0], [X0, Y1, Z0], [X1, Y1, Z0]); q('px', [X1, Y0, Z1], [X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1]);
    q('nx', [X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0]); q('py', [X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0]); q('ny', [X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1]);
  }
  // a round pole from a to b
  pole(a, b, r0, r1 = r0, seg = 8, o = {}) {
    const ax = norm(sub(b, a)), up = abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = norm(cross(up, ax)), y = cross(ax, x), L = len(sub(b, a)), n = o.one ? 1 : max(1, ceil(L / (o.cell || 1.2)));
    o = { ...this.d, ...o }; const R = this.A[o.uv || 'plain'], col = hex(o.c ?? 0xffffff), rot = (v) => this.M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
    const k0 = this.v.length; for (let j = 0; j <= n; j++) for (let i = 0; i <= seg; i++) { const t = i / seg * 2 * PI, r = r0 + (r1 - r0) * j / n, d = add([x[0] * cos(t), x[1] * cos(t), x[2] * cos(t)], y, sin(t)), c = add(a, ax, L * j / n); this.v.push({ p: this.P(add(c, d, r)), n: norm(rot(d)), uv: [R[0] + 1 + (R[2] - 2) * i / seg, R[1] + 1 + (R[3] - 2) * (j / n)], c: col, em: o.em || 0, gl: o.gl || 0, side: o.side || 0, tw: o.tw, noshade: o.ns }); }
    for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const q = k0 + j * (seg + 1) + i; this.i.push(q, q + 1, q + seg + 2, q, q + seg + 2, q + seg + 1); }
    if (o.cap) { const c = this.v.length; this.v.push({ ...this.v[k0], p: this.P(b), n: norm(rot(ax)) }); for (let i = 0; i < seg; i++) { const v = this.v[k0 + n * (seg + 1) + i], w = this.v[k0 + n * (seg + 1) + i + 1], q = this.v.length; this.v.push({ ...v, n: norm(rot(ax)) }, { ...w, n: norm(rot(ax)) }); this.i.push(c, q, q + 1); } }
  }
  get tris() { return this.i.length / 3; }
}

// ---- rays: is anything between here and there?
export class Rays {
  constructor(piles) {
    const T = []; for (const P of piles) for (let i = 0; i < P.i.length; i += 3) { const a = P.v[P.i[i]].p, b = P.v[P.i[i + 1]].p, c = P.v[P.i[i + 2]].p; if (!P.v[P.i[i]].noshade) T.push([a, sub(b, a), sub(c, a), [0, 1, 2].map(k => min(a[k], b[k], c[k])), [0, 1, 2].map(k => max(a[k], b[k], c[k]))]); }
    this.T = T; const build = (l) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of l) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], T[i][3][k]); hi[k] = max(hi[k], T[i][4][k]); }
      if (l.length <= 6) return { lo, hi, l }; const s = sub(hi, lo), k = s[0] > s[1] ? (s[0] > s[2] ? 0 : 2) : s[1] > s[2] ? 1 : 2; l.sort((p, q) => T[p][3][k] + T[p][4][k] - T[q][3][k] - T[q][4][k]); const m = l.length >> 1; return { lo, hi, a: build(l.slice(0, m)), b: build(l.slice(m)) }; };
    this.root = build(T.map((_, i) => i));
  }
  hit(o, d, far) {      // (d: one metre long)
    const st = [this.root], iv = [1 / d[0], 1 / d[1], 1 / d[2]], T = this.T;
    while (st.length) { const n = st.pop(); let t0 = 0.004, t1 = far; for (let k = 0; k < 3; k++) { let a = (n.lo[k] - 1e-5 - o[k]) * iv[k], b = (n.hi[k] + 1e-5 - o[k]) * iv[k]; if (a > b) [a, b] = [b, a]; if (a > t0) t0 = a; if (b < t1) t1 = b; } if (!(t0 <= t1)) continue;
      if (n.a) { st.push(n.a, n.b); continue; }
      for (const i of n.l) { const [a, e1, e2] = T[i], p = cross(d, e2), det = dot(e1, p); if (abs(det) < 1e-10) continue; const s = sub(o, a), u = dot(s, p) / det; if (u < -1e-6 || u > 1 + 1e-6) continue; const q = cross(s, e1), v = dot(d, q) / det; if (v < -1e-6 || u + v > 1 + 1e-6) continue; const t = dot(e2, q) / det; if (t > 0.004 && t < far - 0.004) return t; } }
    return 0;
  }
}
// the same, in plain lists of numbers: ten times as quick, for the Astro's (build.mjs)
export class Beams {
  constructor(piles) {
    const T = []; for (const P of piles) for (let i = 0; i < P.i.length; i += 3) { const a = P.v[P.i[i]].p, b = P.v[P.i[i + 1]].p, c = P.v[P.i[i + 2]].p; if (!P.v[P.i[i]].noshade) T.push([a, b, c, [0, 1, 2].map(k => min(a[k], b[k], c[k])), [0, 1, 2].map(k => max(a[k], b[k], c[k]))]); }
    const box = [], kid = [], out = [], build = (l) => { const n = kid.length / 2, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of l) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], T[i][3][k]); hi[k] = max(hi[k], T[i][4][k]); } box.push(...lo.map(v => v - 1e-5), ...hi.map(v => v + 1e-5)); kid.push(0, 0);
      if (l.length <= 6) { kid[n * 2] = -1 - out.length; kid[n * 2 + 1] = l.length; out.push(...l); return n; } const s = sub(hi, lo), k = s[0] > s[1] ? (s[0] > s[2] ? 0 : 2) : s[1] > s[2] ? 1 : 2; l.sort((p, q) => T[p][3][k] + T[p][4][k] - T[q][3][k] - T[q][4][k]); const m = l.length >> 1, x = build(l.slice(0, m)), y = build(l.slice(m)); kid[n * 2] = x; kid[n * 2 + 1] = y; return n; };
    if (T.length) build(T.map((_, i) => i)); this.none = !T.length; this.box = Float64Array.from(box); this.kid = Int32Array.from(kid); this.tri = new Float64Array(out.length * 9); out.forEach((t, j) => { const [a, b, c] = T[t]; this.tri.set([...a, ...sub(b, a), ...sub(c, a)], j * 9); }); this.st = new Int32Array(128);
  }
  // is anything in the way, going d (one metre long) from o, up to far? -> how far along something is (not always the nearest), or 0. thin: count them all instead, each letting `thin` of the light through -> what's left of it
  hit(o, d, far, thin = 0) {
    if (this.none) return thin ? 1 : 0; const { box, kid, tri, st } = this, ox = o[0], oy = o[1], oz = o[2], dx = d[0], dy = d[1], dz = d[2], ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let n = 1, left = 1; st[0] = 0;
    while (n) { const q = st[--n], k = q * 6; let t0 = 0.004, t1 = far, a = (box[k] - ox) * ix, b = (box[k + 3] - ox) * ix, c; if (a > b) { c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; a = (box[k + 1] - oy) * iy; b = (box[k + 4] - oy) * iy; if (a > b) { c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; a = (box[k + 2] - oz) * iz; b = (box[k + 5] - oz) * iz; if (a > b) { c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (!(t0 <= t1)) continue;
      const x = kid[q * 2], y = kid[q * 2 + 1]; if (x >= 0) { st[n++] = x; st[n++] = y; continue; }
      for (let j = (-1 - x) * 9, e = j + y * 9; j < e; j += 9) { const ax = tri[j + 3], ay = tri[j + 4], az = tri[j + 5], bx = tri[j + 6], by = tri[j + 7], bz = tri[j + 8], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det < 1e-10 && det > -1e-10) continue; const f = 1 / det, sx = ox - tri[j], sy = oy - tri[j + 1], sz = oz - tri[j + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < -1e-6 || u > 1 + 1e-6) continue; const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) * f; if (v < -1e-6 || u + v > 1 + 1e-6) continue; const t = (bx * qx + by * qy + bz * qz) * f; if (t > 0.004 && t < far - 0.004) { if (!thin) return t; left *= thin; if (left < 0.03) return 0; } } }
    return thin ? left : 0;
  }
}
// the same scatter of directions for everybody: over the half ball a surface faces, more of them straight out
export const hemi = (n) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, a = i * 2.399963, r = sqrt(u); return [r * cos(a), r * sin(a), sqrt(1 - u)]; });
export const frame = (n) => { const x = norm(cross(abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)); return [x, cross(n, x), n]; };
export let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; export const reseed = (s) => { seed = s; };
