// What ROCKET LEAGUE's two other arenas are built out of (tools/salad/oyster.mjs, waterside.mjs; docs/salad.md ARENAS): walls and roofs that know what they're made of,
// parked cars, trees, folk, the sky. An arena's `dress()` gives bowl.mjs { world, sky, glow }. Metres; the ground outside's at G, so there's something to see over the
// boards; twice life size, near enough, as the salad's croutons are: a car's as long as a crouton stand's wide. A thing's own front is +z
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { Pile, drawn, join, sphere, egg, col, clamp, lerp, sub, cross, norm } from './solid.mjs'; import { Rays, frame } from '../cage/shapes.mjs'; import { BOWL } from '../../js/salad/sim.js'; import { folks, putter, face, rnd, loop, M } from './dress.mjs';
const { PI, sin, cos, abs, min, max, hypot, ceil, floor, round, sqrt } = Math, HERE = path.dirname(fileURLToPath(import.meta.url)), W = BOWL.W, L = BOWL.L + 7.5;
export { rnd, loop, M, face, col, W, L }; export const G = 2;
// what things are made of: js/levels/arenas.js draws each of these on whatever's got it
export const KIND = { plain: 0, brick: 1, boards: 2, tiles: 3, tin: 4, window: 5, leaves: 6, ground: 7, grass: 8, water: 9, mesh: 10, solar: 11 };
export const of = (kind, c, gloss = 0.1, o = {}) => ({ c: col(c), gloss, t: 10 + KIND[kind], ...o });
const PLAIN = { c: [0.5, 0.5, 0.5] }, vert = (p, n, mt, uv) => ({ p, n, c: mt.c, m: [mt.gloss ?? 0.3, mt.metal ?? 0, mt.em ?? 0], t: mt.t || 0, uv: uv || [0, 0], part: 0, w: 1 });

export class Place {
  constructor(name) { this.sheet = JSON.parse(fs.readFileSync(`${HERE}/${name}.json`, 'utf8')); this.world = new Pile(); this.crowd = new Pile(); this.glow = []; this.put = putter(this.world); this.seen = 0; this.folk = folks(); }
  // how much of it that was, for keeping an eye on (TALLY=1)
  tally(name) { const t = this.world.i.length / 3, c = this.world.v.length, q = this.crowd.i.length / 3, l = this.last || [0, 0, 0]; if (process.env.TALLY) console.log(`   ${name.padEnd(16)} ${t - l[0]} triangles ${c - l[1]} corners, crowd ${q - l[2]}`); this.last = [t, c, q]; }
  // where a picture is on the arena's sheet
  at(n, e = 1.5) { const r = this.sheet[n], [w, h] = this.sheet.size; return [(r[0] + e) / w, (r[1] + e) / h, (r[0] + r[2] - e) / w, (r[1] + r[3] - e) / h]; }
  // built where it stands, then moved and turned: f(this)
  set(x, y, z, ry, f, k = 1) { this.world.put(x, y, z, 0, ry, 0, k, f); return this; }
  // four corners, anticlockwise from the bottom left as you look at it. pic: a picture on it; panes: so many windows across; otherwise in metres, for its bricks. step: cut up this small, for the light
  quad(a, b, c, d, mt, { pic, panes, u0 = 0, v0 = 0, step = 7, pile = this.world } = {}) {
    const w = hypot(...sub(b, a)), h = hypot(...sub(d, a)), n = norm(cross(sub(b, a), sub(d, a))), nu = max(1, ceil(w / step - 0.01)), nv = max(1, ceil(h / step - 0.01)), k = pile.v.length;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = [0, 1, 2].map(q => lerp(lerp(a[q], b[q], u), lerp(d[q], c[q], u), v)); pile.v.push(vert(p, n, pic ? { ...mt, t: 1 } : mt, pic ? [lerp(pic[0], pic[2], u), lerp(pic[3], pic[1], v)] : panes ? [u * panes / 64, v / 64] : [(u0 + u * w) / 64, (v0 + v * h) / 64])); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = k + j * (nu + 1) + i; pile.i.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); } return this;
  }
  tri(a, b, c, mt) { const w = this.world, k = w.v.length, n = norm(cross(sub(b, a), sub(c, a))), e = norm(sub(b, a)); for (const p of [a, b, c]) { const d = sub(p, a), u = d[0] * e[0] + d[1] * e[1] + d[2] * e[2]; w.v.push(vert(p, n, mt, [max(0, u) / 64, max(0, p[1] - min(a[1], b[1], c[1])) / 64])); } w.i.push(k, k + 1, k + 2); return this; }
  // a box from one corner to the other. sides: which of front, right, back, left, top to do ('frblt'); top: what's on it
  box(x0, y0, z0, x1, y1, z1, mt, { top = mt, sides = 'frblt', step = 7, v0 = 0 } = {}) {
    const o = { step, v0 }; if (sides.includes('f')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], mt, o); if (sides.includes('r')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], mt, o); if (sides.includes('b')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], mt, o);
    if (sides.includes('l')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], mt, o); if (sides.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top, { step }); if (sides.includes('u')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], mt, { step }); return this;
  }
  // a pitched roof over that box, its ridge along x (or z), `over` the walls all round; the ends filled in with `end` and edged in `edge`
  roof(x0, z0, x1, z1, y0, y1, ax, tiles, end, edge, over = 0.9) {
    if (ax === 'z') { const k = this.world.v.length, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = (x1 - x0) / 2, d = (z1 - z0) / 2; this.world.put(cx, 0, cz, 0, PI / 2, 0, 1, () => this.roof(-d, -w, d, w, y0, y1, 'x', tiles, end, edge, over)); void k; return this; }
    const zm = (z0 + z1) / 2, s = (y1 - y0) / ((z1 - z0) / 2), yo = y0 - over * s, X0 = x0 - over, X1 = x1 + over, t = 0.42;
    this.quad([X0, yo, z1 + over], [X1, yo, z1 + over], [X1, y1, zm], [X0, y1, zm], tiles, { step: 9 }); this.quad([X1, yo, z0 - over], [X0, yo, z0 - over], [X0, y1, zm], [X1, y1, zm], tiles, { step: 9 });
    this.tri([x1, y0, z1], [x1, y0, z0], [x1, y1, zm], end); this.tri([x0, y0, z0], [x0, y0, z1], [x0, y1, zm], end);
    // (white boards up the ends and along the gutters, a ridge)
    for (const [X, q] of [[X1, 1], [X0, -1]]) for (const e of [1, -1]) { const a = [X, yo, zm + e * (zm - z0 + over)], b = [X, y1, zm], A = [X, yo - t, a[2]], B = [X, y1 - t * 1.6, zm]; (q > 0) === (e > 0) ? this.quad(A, B, b, a, edge, { step: 99 }) : this.quad(B, A, a, b, edge, { step: 99 }); }
    this.quad([X0, yo - t, z1 + over], [X1, yo - t, z1 + over], [X1, yo, z1 + over], [X0, yo, z1 + over], edge, { step: 99 }); this.quad([X1, yo - t, z0 - over], [X0, yo - t, z0 - over], [X0, yo, z0 - over], [X1, yo, z0 - over], edge, { step: 99 }); this.world.tube([[X0, y1 + 0.05, zm], [X1, y1 + 0.05, zm]], 0.3, 5, { mat: { ...tiles, t: 0 }, caps: false }); return this;
  }
  // a window in a wall that faces +z at z, `n` panes; lit: 0 to 1
  win(x, y, z, w, h, n = 2, lit = 0, sill = true) { this.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], of('window', '#ffffff', 0.6, { em: lit }), { panes: n, step: 99 }); if (sill) this.box(x - w / 2 - 0.15, y - 0.28, z, x + w / 2 + 0.15, y, z + 0.4, M('#d9d6cd'), { sides: 'frlt', step: 99 }); return this; }
  lamp(p, c, s, kind = 0) { for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.glow.push({ p, c, q, s: Array.isArray(s) ? s : [s, s], kind }); }
  // where something at (x, y, z) in whatever was `set` there ends up
  static from(x, y, z, ry, k = 1) { const c = cos(ry), s = sin(ry); return (a, b, d) => [x + (c * a + s * d) * k, y + b * k, z + (c * d - s * a) * k]; }

  // the ground right up to the back of the boards, all the way round but for the goals: from the bowl's own lip out to the square hole left for it
  apron(S, mt) {
    const C = S.cols, X = W + 0.6, Z = L + 0.4, y = G - 0.02, up = (...q) => { const n = cross(sub(q[1], q[0]), sub(q[2], q[0]))[1]; return n < 0 ? q.reverse() : q; }, at = C.map(c => { const x = c.p[0] - c.n[0] * 0.5, z = c.p[2] - c.n[2] * 0.5, end = abs(z) > BOWL.L - 0.6 && abs(x) < W - 1; return { end, a: [x, y, z], b: end ? [x, y, Math.sign(z) * Z] : [Math.sign(x) * X, y, z] }; });
    for (let i = 0; i + 1 < at.length; i++) { const p = at[i], q = at[i + 1]; if (p.end && q.end && min(abs(p.a[0]), abs(q.a[0])) < 9.4) continue; this.quad(...up(p.a, q.a, q.b, p.b), mt, { step: 12 }); if (p.end !== q.end) this.tri(...up(p.b, q.b, [Math.sign(p.a[0]) * X, y, Math.sign(p.a[2]) * Z]), mt); } return this;
  }

  // somebody watching. i: who (their own number); gear: what they might have with them
  one(x, y, z, nx, nz, { gear = [], k = 1, hop = true } = {}) {
    const i = ++this.seen + 300, s = (0.95 + 0.3 * rnd(i, 41)) * k, ry = face(nx, nz) + (rnd(i, 43) - 0.5) * 0.5, rz = (rnd(i, 44) - 0.5) * 0.2, beat = hop ? 0.12 + 0.86 * rnd(i, 45) : 0, put = putter(this.crowd), p = this.folk[floor(rnd(i, 42) * this.folk.length)], g = gear[floor(rnd(i, 46) * gear.length)]; put(p, x, y + 0.9 * s, z, 0, ry, rz, s, 1, beat); if (!g) return;
    const q = new Pile(), team = (z > 0) !== (rnd(i, 47) < 0.25) ? [1, 0.20, 0.004] : [0.006, 0.376, 1];
    if (g === 'flag') { q.sheet((u, v) => [1.05 + 0.10 * (u - 0.5), v * 2.6 - 0.6, 0.55], 1, 1, { mat: M([0.8, 0.75, 0.6]), n: () => [0, 0, 1] }); q.sheet((u, v) => [1.1 + u * 1.5, 1.45 + (v - 0.5) * 1.05 * (1 - u) + 0.28, 0.55 + 0.16 * sin(u * 5)], 3, 1, { mat: M(team, 0.2, { em: 0.12 }) }); }
    else if (g === 'pint') { q.turned([[0.16, 0], [0.24, 0.52]], 1.12, 0.05, 0.62, 1, 7, { mat: M([0.95, 0.42, 0.03], 0.8, { em: 0.12 }) }); q.turned([[0.25, 0.52], [0.25, 0.66], [0, 0.68]], 1.12, 0.05, 0.62, 1, 7, { mat: M([0.95, 0.92, 0.84]) }); }
    else if (g === 'tea') { q.turned([[0.15, 0], [0.22, 0.4], [0, 0.4]], 1.12, 0.0, 0.62, 1, 7, { mat: M([0.93, 0.93, 0.92], 0.3) }); }
    else if (g === 'scarf') { const P = []; for (let j = 0; j <= 9; j++) { const a = j / 9 * 2 * PI; P.push([cos(a) * 1.02, -0.36 + 0.05 * sin(a * 2), sin(a) * 1.02]); } let n = 0; q.tube(P, 0.19, 4, { caps: false, mat: () => M(floor(n++ / 5) % 2 ? team : [0.95, 0.95, 0.92], 0.2) }); }
    else if (g === 'hat') { q.turned([[0.86, 0.55], [0.80, 0.82], [0.44, 1.22], [0, 1.36]], 0, 0, 0, 1, 8, { mats: [M([0.95, 0.95, 0.92]), M(team), M(team)] }); q.turned([[0, 1.3], [0.2, 1.45], [0, 1.62]], 0, 0, 0, 1, 6, { mat: M([0.95, 0.95, 0.92]) }); }
    put(q, x, y + 0.9 * s, z, 0, ry, rz, s, 1, beat);
  }
  // round the pitch, d metres off the glass, one every `gap`, some of them missing
  row(d, y, gap, miss, gear, skip = () => false) { const o = loop(d), n = round(o.T / gap); for (let i = 0; i < n; i++) { if (rnd(i, d * 3 + 7) < miss) continue; const [x, z, nx, nz] = o.at((i + (rnd(i, d + 1) - 0.5) * 0.7) / n); if (!skip(x, z)) this.one(x, y, z, nx, nz, { gear }); } }

  // a tree: h high, r round; and one that weeps
  tree(x, y, z, h, r, c, i = 0) {
    const f = [sphere(0, h - r, 0, r)]; for (let k = 0; k < 7; k++) { const a = k * 2.4 + i, q = r * (0.52 + 0.2 * rnd(i, k)); f.push(sphere(cos(a) * r * 0.72, h - r * (0.55 + 1.0 * rnd(i, k + 9)), sin(a) * r * 0.72, q)); } const e = r * 1.75;
    this.set(x, y, z, 0, () => { this.world.solid(join(r * 0.16, ...f), [-e, h - r * 2.6, -e], [e, h + r * 0.4, e], { cell: r / 5, tris: 270, err: r * 0.04, mat: of('leaves', c, 0) }); this.world.tube([[0, -0.4, 0], [0.1, h * 0.4, 0.1], [0, h - r, 0]], (t) => r * lerp(0.15, 0.08, t), 6, { mat: M('#4a3526', 0.05), caps: false }); });
  }
  willow(x, y, z, h, r, c, i = 0) {
    this.set(x, y, z, i, () => { const w = this.world, mt = of('leaves', c, 0); w.tube([[0, -0.6, 0], [0.4, h * 0.4, 0], [0, h * 0.8, 0]], (t) => r * lerp(0.13, 0.07, t), 6, { mat: M('#4a3a28', 0.05), caps: false });
      for (let k = 0; k < 3; k++) { const R = r * (1 - k * 0.24), y0 = 0.5 + k * h * 0.14, H = h * (0.92 + k * 0.04); w.sheet((u, v) => { const a = u * 2 * PI, q = R * (0.90 + 0.13 * sin(a * 5 + k * 2) + 0.05 * sin(a * 11 + i)), t = 1 - v; return [sin(a) * q * sin(min(1, t * 1.25) * PI / 2), lerp(y0 + 0.9 * sin(a * 7 + k), H, 1 - t ** 2.2), cos(a) * q * sin(min(1, t * 1.25) * PI / 2)]; }, 18, 5, { mat: mt }); } });
  }

  // the sun on it all, and how much of the sky each corner sees
  light(sun, { far = 14, reach = 90 } = {}) {
    const all = { v: [...this.world.v, ...this.crowd.v], i: [...this.world.i, ...this.crowd.i.map(i => i + this.world.v.length)] }, R = new Rays([all]), [x, y] = frame(sun), D = [[0, 0], [0.03, 0], [-0.015, 0.026], [-0.015, -0.026]].map(([a, b]) => norm([0, 1, 2].map(k => sun[k] + x[k] * a + y[k] * b))), S = new Map();
    for (const P of [this.world, this.crowd]) P.shade({ floor: G - 0.2, n: 28, far, solid: P === this.crowd ? all : null, under: 0.45 }); for (const v of all.v) { const n = v.n; if (n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2] <= 0.02) { v.sun = 1; continue; } const k = v.p.map(q => round(q * 50)).join() + n.map(q => round(q * 9)).join(); let s = S.get(k); if (s === undefined) { s = 0; const o = v.p.map((q, j) => q + n[j] * 0.06); for (const d of D) if (!R.hit(o, d, reach)) s += 0.25; S.set(k, s); } v.sun = s; }
  }
  // (one mesh, everybody and everything: they hop by a number of their own, aM's second)
  done(extra = {}) { const n = this.world.v.length; for (const v of this.crowd.v) this.world.v.push(v); for (const i of this.crowd.i) this.world.i.push(n + i); return { world: this.world, glow: this.glow, ...extra }; }
}

// ---------------------------------------------------------------- parked cars: life size, their paint white till they're put somewhere (car())
const GLASS = M([0.022, 0.030, 0.045], 0.95), PAINT = { c: [1, 1, 1], gloss: 0.75 }, TYRE = M([0.012, 0.012, 0.014], 0.2), HUB = M([0.55, 0.57, 0.60], 0.8), BUMP = M([0.030, 0.031, 0.036], 0.35);
function shape(P, side, wide, roofs, tris, wheels, { r = 0.33, tall = 0.02, nose, tail, glass }) {
  const p = new Pile(), sum = drawn(side, wide, roofs, 0.10), zs = side.map(s => s[0]), z0 = min(...zs), z1 = max(...zs), y1 = max(...side.map(s => s[1])), w = max(...wide.map(s => s[1])); void tall;
  p.solid(sum, [-w - 0.08, 0.05, z0 - 0.08], [w + 0.08, y1 + 0.08, z1 + 0.08], { cell: 0.085, tris, err: 0.05, cuts: [glass, (x, y) => y - 0.36], mat: (q) => (q[1] < 0.36 ? BUMP : glass(...q) < 0 ? GLASS : PAINT) });
  for (const z of wheels) { p.turned([[r, -0.1], [r, 0.1], [r * 0.6, 0.11], [0, 0.11]], w - 0.10, r, z, 0, 8, { mats: [TYRE, TYRE, HUB] }); p.turned([[0, -0.11], [r * 0.6, -0.11], [r, -0.1], [r, 0.1]], -(w - 0.10), r, z, 0, 8, { mats: [HUB, TYRE, TYRE] }); }
  if (process.env.TALLY) console.log('   a car', p.i.length / 3); const lay = (pic, z, y, W2, h, dir) => { const k = p.v.length, u = P.at(pic, 2); for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) p.v.push({ ...vert([a * W2 / 2 * dir, y + b * h, z], [0, 0, dir], { c: [1.02, 1.02, 1.02], gloss: 0.5, t: 1 }, [lerp(u[0], u[2], (a + 1) / 2), lerp(u[3], u[1], b)]) }); p.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  lay('face', z1 + 0.035, nose[0], w * 1.78, nose[1], 1); lay('rear', z0 - 0.035, tail[0], w * 1.78, tail[1], -1); return { p, roof: y1, long: z1 - z0, w, z0, z1 };
}
export function cars(P) {
  const between = (y0, y1, f) => (x, y, z) => max(y0 - y, y - y1, f(x, y, z));      // (glass: a band of it, bar the pillars)
  return {
    hatch: shape(P, [[1.92, 0.16], [1.96, 0.62], [1.72, 0.86], [0.98, 0.98], [0.30, 1.46], [-1.30, 1.50], [-1.80, 1.02], [-1.88, 0.60], [-1.84, 0.16]], [[1.96, 0.62], [1.5, 0.82], [0, 0.86], [-1.5, 0.84], [-1.88, 0.72]], [[0.86, 0], [0.87, 0.85], [0.80, 1.02], [0.62, 1.52], [0, 1.56]], 260, [1.22, -1.18], { nose: [0.42, 0.34], tail: [0.55, 0.36], glass: between(1.0, 1.38, (x, y, z) => max(0.035 - abs(z + 0.35), 0.045 - abs(z + 1.12) * (abs(x) > 0.5 ? 1 : 9))) }),
    estate: shape(P, [[2.28, 0.16], [2.32, 0.60], [2.05, 0.84], [1.02, 0.96], [0.36, 1.40], [-1.70, 1.44], [-2.16, 0.98], [-2.24, 0.58], [-2.2, 0.16]], [[2.32, 0.66], [1.8, 0.86], [0, 0.90], [-1.7, 0.88], [-2.24, 0.78]], [[0.90, 0], [0.91, 0.84], [0.83, 1.0], [0.66, 1.46], [0, 1.50]], 270, [1.42, -1.38], { nose: [0.40, 0.34], tail: [0.52, 0.36], glass: between(0.98, 1.33, (x, y, z) => max(0.035 - abs(z + 0.32), 0.045 - abs(z + 1.18) * (abs(x) > 0.5 ? 1 : 9))) }),
    tiny: shape(P, [[1.42, 0.16], [1.48, 0.64], [1.32, 0.90], [0.92, 1.04], [0.42, 1.56], [-0.98, 1.60], [-1.36, 1.08], [-1.42, 0.60], [-1.38, 0.16]], [[1.48, 0.60], [1.1, 0.76], [0, 0.80], [-1.1, 0.78], [-1.42, 0.68]], [[0.80, 0], [0.81, 0.92], [0.76, 1.08], [0.60, 1.62], [0, 1.66]], 250, [0.92, -0.90], { nose: [0.44, 0.34], tail: [0.58, 0.36], glass: between(1.06, 1.47, (x, y, z) => max(0.04 - abs(z + 0.28), 0.05 - abs(z + 1.0) * (abs(x) > 0.45 ? 1 : 9))) }),
    van: shape(P, [[2.62, 0.18], [2.66, 0.80], [2.40, 1.14], [1.86, 1.28], [1.20, 2.10], [-2.42, 2.16], [-2.56, 1.90], [-2.58, 0.18]], [[2.66, 0.74], [2.1, 0.94], [0, 0.97], [-2.58, 0.95]], [[0.97, 0], [0.98, 1.2], [0.92, 2.04], [0.80, 2.18], [0, 2.22]], 270, [1.70, -1.62], { r: 0.38, nose: [0.46, 0.40], tail: [0.62, 0.40], glass: between(1.28, 1.86, (x, y, z) => max(0.62 - z, 0.045 - abs(z - 1.22) * (abs(x) > 0.7 ? 1 : 9))) }),
  };
}
const COLOURS = ['#c8202c', '#1f5fc4', '#e8e8e4', '#2b2e36', '#e0a81c', '#2f8a4a', '#8fb4cc', '#d8602a', '#6a4aa8', '#b8bcc2', '#d87aa8', '#1c7a86'];
// one put down: where, which way its nose is, which sort (or whatever comes up); on: how many are stood on its roof. K: how much bigger than life
export function car(P, C, x, y, z, ry, i, { kind, on = 0, gear = [], K = 2.05, look = null } = {}) {
  const k = kind || ['hatch', 'estate', 'tiny', 'hatch', 'van', 'estate'][floor(rnd(i, 60) * 6)], c = C[k], paint = k === 'van' && rnd(i, 61) < 0.75 ? col('#ecece8') : col(COLOURS[floor(rnd(i, 62) * COLOURS.length)]), n = P.world.v.length, turn = ry + (rnd(i, 63) - 0.5) * 0.10;
  P.world.put(x, y, z, 0, turn, 0, K, () => { for (const v of c.p.v) P.world.v.push({ ...v, c: v.c[0] === 1 ? paint : v.c }); }); for (const q of c.p.i) P.world.i.push(n + q); const f = Place.from(x, y, z, turn, K);
  if (k === 'van') for (const s of [1, -1]) { const u = P.at(P.sheet.van ? 'van' : 'stripes', 3), a = (z2, y2) => f(s * 0.99, y2, z2); P.quad(...(s > 0 ? [a(0.4, 0.95), a(-2.2, 0.95), a(-2.2, 1.98), a(0.4, 1.98)] : [a(-2.2, 0.95), a(0.4, 0.95), a(0.4, 1.98), a(-2.2, 1.98)]), M([1, 1, 1], 0.5), { pic: u, step: 99 }); }
  for (let j = 0; j < on; j++) { const t = (j + 0.5) / on - 0.5, back = k === 'van' ? -0.6 : -0.5, p = f((rnd(i * 9 + j, 64) - 0.5) * 0.3, c.roof - 0.02, back + t * (k === 'van' ? 3.0 : 1.75)), d = look || [Math.sign(p[0]) * (abs(p[0]) - W > abs(p[2]) - L ? 1 : 0), Math.sign(p[2]) * (abs(p[0]) - W > abs(p[2]) - L ? 0 : 1)]; P.one(p[0], p[1], p[2], d[0], d[1], { gear }); }
}

// ---------------------------------------------------------------- the sky, and what's a long way off (a mesh of its own, always behind everything)
export class Far {
  constructor() { this.v = []; this.i = []; }
  dot(p, c, k = 0) { this.v.push({ p, c, k }); return this.v.length - 1; }
  dome(R = 320) { const A = 28, E = [-0.10, 0.0, 0.08, 0.2, 0.4, 0.65, 1.0, 1.5708], k = this.v.length; for (const e of E) for (let i = 0; i <= A; i++) { const a = i / A * 2 * PI; this.dot([sin(a) * cos(e) * R, sin(e) * R, cos(a) * cos(e) * R], [0, 0, 0], 0.35); } for (let j = 0; j + 1 < E.length; j++) for (let i = 0; i < A; i++) { const q = k + j * (A + 1) + i; this.i.push(q, q + 1, q + A + 2, q, q + A + 2, q + A + 1); } return this; }
  // a ring of ground (or water, k 1) from r0 out to r1, between two bearings (0: +z, a quarter turn: +x); c(bearing, how far out 0 to 1)
  ring(r0, r1, y0, y1, a0, a1, c, k = 0, n = 48, m = 3) { const b = this.v.length; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, a = lerp(a0, a1, i / n), r = lerp(r0, r1, t); this.dot([sin(a) * r, lerp(y0, y1, t), cos(a) * r], c(a, t), k); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = b + j * (n + 1) + i; this.i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); } return this; }
  // a hill's edge, or a line of trees: y(bearing) up from y0
  edge(r, y0, y, a0, a1, c0, c1, n = 90) { const b = this.v.length; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); this.dot([sin(a) * r, y0, cos(a) * r], c0(a)); this.dot([sin(a) * r, y(a, i), cos(a) * r], c1(a)); } for (let i = 0; i < n; i++) { const q = b + i * 2; this.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } return this; }
  // a flat shape facing the middle: points (metres along, up)
  flat(a, r, pts, c) { const b = this.v.length, o = [sin(a) * r, 0, cos(a) * r], t = [-cos(a), 0, sin(a)]; for (const [u, y] of pts) this.dot([o[0] + t[0] * u, y, o[2] + t[2] * u], typeof c === 'function' ? c(u, y) : c); for (let i = 1; i + 1 < pts.length; i++) this.i.push(b, b + i, b + i + 1); return this; }
  rect(a, r, u0, y0, u1, y1, c) { return this.flat(a, r, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], c); }
  // a tree or a bush: three lumps of it on a trunk, s across
  bush(a, r, y, s, i, c, trunk) { for (const [u, v, q, k] of [[-0.55, 0.62, 0.66, 0.90], [0.58, 0.70, 0.62, 0.95], [0.02, 1.05, 0.88, 1.06]]) { const pts = []; for (let j = 0; j < 13; j++) { const e = j / 13 * 2 * PI, w = s * q * (0.90 + 0.20 * rnd(i * 3 + j, 30 + u * 9)); pts.push([u * s + cos(e) * w, y + v * s + sin(e) * w * 0.92]); } this.flat(a, r - q, pts, c.map(x => x * k)); } return this.rect(a, r, -s * 0.09, 0, s * 0.09, y + s * 0.6, trunk); }
  spot(a, r, u, y) { return [sin(a) * r - cos(a) * u, y, cos(a) * r + sin(a) * u]; }
}
export const both = (f) => { f(1); f(-1); }; void PLAIN; void egg; void clamp; void sqrt;
