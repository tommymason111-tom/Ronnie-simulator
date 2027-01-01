// ROCKET LEAGUE: what everybody's 2nd, 3rd and 4th cars share (tools/salad/cars/<who>2.mjs ..4): a kit of quick shapes, and the kinds of body more than one's made from. Every one of them's still its own outline
import { Car, pic, paint, matt, chrome, steel, gold, dark, black, tint, white, red, amber, side, alloy, PART, FLOOR, heart, onto, lamp } from './garage.mjs';
import { box, egg, sphere, rod, drum, ring, lathe, drawn, curve, join, cut, both, mirror, moved, grow, outline, slope } from './solid.mjs';
export { pic, paint, matt, chrome, steel, gold, dark, black, tint, white, red, amber, side, alloy, PART, FLOOR, heart, onto, lamp, box, egg, sphere, rod, drum, ring, lathe, drawn, curve, join, cut, both, mirror, moved, grow, outline, slope };
const { PI, sin, cos, abs, min, max, hypot, sqrt, atan2 } = Math; export const lerp = (a, b, t) => a + (b - a) * t;
export const wood = (c, g = 0.45) => matt(c, g), glassy = { c: [0.75, 0.86, 0.92], gloss: 1, metal: 0.15 };

// ---- outlines from above, and what stands on them: plan(x, z) is how far outside it you are
export const oval = (rx, rz, z0 = 0.12) => (x, z) => (hypot(x / rx, (z - z0) / rz) - 1) * min(rx, rz);
export const frilly = (rx, rz, n, amp, z0 = 0.12, ph = 0) => (x, z) => { const a = atan2(z - z0, x) * n + ph; return (hypot(x / rx, (z - z0) / rz) - 1 - amp * sin(a)) * min(rx, rz) * 0.8; };
export const slab = (plan, y0, y1, e = 0.015) => (x, y, z) => { const a = plan(x, z) + e, b = abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + e; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - e; };
// (a tub: an oval that gets wider or narrower on its way up. at(y): how much)
export const tub = (rx, rz, y0, y1, at, e = 0.02, z0 = 0.12) => (x, y, z) => { const k = at(max(y0, min(y1, y))), a = (hypot(x / (rx * k), (z - z0) / (rz * k)) - 1) * min(rx, rz) * 0.92 + e, b = abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + e; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - e; };
export const pit = (z = -0.06, w = 0.58, d = 0.46, y = 0.47, h = 0.66, r = 0.1) => box(0, y, z, w, h, d, r);      // (where a driver goes)

// ---- a car to be: C the car, and quick ways to put things on it. Boxes with sharp edges, drums, balls and pictures are made straight from triangles, so they cost what they should
export function start(who) {
  const C = new Car(who), P = C.P; C.info.sheet = 2;
  const K = { C, P,
    // x y z its middle, w h d how big. o: rx ry rz, r (rounded: a sum, dearer), and part, w, ghost
    brick(x, y, z, w, h, d, mat, o = {}) { const { rx = 0, ry = 0, rz = 0, r = 0, tris = 60, ...q } = o; if (r) { P.put(x, y, z, rx, ry, rz, 1, () => P.solid(box(0, 0, 0, w, h, d, r), [-w / 2 - 0.02, -h / 2 - 0.02, -d / 2 - 0.02], [w / 2 + 0.02, h / 2 + 0.02, d / 2 + 0.02], { cell: max(0.011, min(0.02, r * 0.9)), tris, mat, ...q })); return K; }
      const a = w / 2, b = h / 2, c = d / 2, F = (f) => P.sheet(f, 1, 1, { mat, ...q }); P.put(x, y, z, rx, ry, rz, 1, () => { const l = (u, v) => [u * 2 - 1, v * 2 - 1]; F((u, v) => { const [s, t] = l(u, v); return [s * a, t * b, c]; }); F((u, v) => { const [s, t] = l(u, v); return [-s * a, t * b, -c]; }); F((u, v) => { const [s, t] = l(u, v); return [a, t * b, -s * c]; }); F((u, v) => { const [s, t] = l(u, v); return [-a, t * b, s * c]; }); F((u, v) => { const [s, t] = l(u, v); return [s * a, b, -t * c]; }); F((u, v) => { const [s, t] = l(u, v); return [s * a, -b, t * c]; }); }); return K; },
    // a drum along axis ax, h half its length; r1: a different size at its far end
    cyl(x, y, z, ax, r, h, mat, o = {}) { const { r1 = r, seg = 12, e = min(r, h) * 0.18, rx = 0, ry = 0, rz = 0, mats, open, ...q } = o; P.put(x, y, z, rx, ry, rz, 1, () => P.turned([...(open ? [] : [[0, -h]]), [r - e, -h], [r, -h + e], [r1, h - e], [r1 - e * min(1, r1 / r), h], ...(open ? [] : [[0, h]])], 0, 0, 0, ax, seg, { mat, mats, ...q })); return K; },
    ball(x, y, z, a, b, c, mat, o = {}) { const { seg = 9, n = 6, rx = 0, ry = 0, rz = 0, from = 0, to = 1, ...q } = o, L = []; for (let i = 0; i <= n; i++) { const t = -PI / 2 + PI * lerp(from, to, i / n); L.push([max(0, cos(t)), sin(t)]); } P.put(x, y, z, rx, ry, rz, 1, () => P.put(0, 0, 0, 0, 0, 0, [a, b, c], () => P.turned(L, 0, 0, 0, 1, seg, { mat, ...q }))); return K; },
    // a sum, with the box it's in: at [x y z], half as big each way as [a b c]
    sum(f, at, h, mat, tris = 200, o = {}) { P.solid(f, at.map((v, i) => v - h[i]), at.map((v, i) => v + h[i]), { cell: 0.014, tris, mat, ...o }); return K; },
    // a flat picture stood up, facing forwards till it's turned. back: a board behind it
    sign(name, x, y, z, w, h, o = {}) { const { rx = 0, ry = 0, rz = 0, mat = matt('#ffffff', 0.4), nu = 1, bend = 0, thick = 0, board = mat, ...q } = o; P.put(x, y, z, rx, ry, rz, 1, () => { P.sheet((u, v) => { const s = u * 2 - 1; return [s * w / 2, (v - 0.5) * h, -bend * s * s]; }, nu, 1, { mat, t: 1, uv: pic(name, 2), ...q }); if (thick) K.brick(0, 0, -thick / 2 - 0.002, w * 1.03, h * 1.06, thick, board, q); }); return K; },
    // the same sign on both sides, right way round on each
    sides(name, x, y, z, w, h, o = {}) { for (const s of [1, -1]) K.sign(name, s * x, y, z, w, h, { ry: s * PI / 2, ...o }); return K; },
    // a candle: its foot, how tall
    candle(x, y, z, h, mat, r = 0.014) { K.cyl(x, y + h / 2, z, 1, r, h / 2, mat, { seg: 8 }); K.flick(x, y + h + 0.028, z, 0.020); return K; },
    flick(x, y, z, r = 0.02, c = 0xffb040) { P.turned([[0, -r * 1.2], [r * 0.7, -r * 0.7], [r * 0.8, 0], [r * 0.35, r * 1.1], [0, r * 2.1]], x, y, z, 1, 7, { mat: lamp('#ffb52e', 0.95), ghost: 1 }); C.glow([x, y, z], r * 3.6, c, 0.4); return K; },
    tube(L, r, mat, o = {}) { P.tube(L, r, o.seg || 7, { mat, ...o }); return K; },
    // the same on both sides
    two(f) { P.twice(() => f()); return K; },
    pipes(x, y, z, c = 0xffb040, r = 0.036, mat = chrome) { for (const s of x ? [1, -1] : [0]) { P.turned([[r * 0.62, 0.04], [r, 0.04], [r, -0.05], [r * 0.7, -0.05]], s * x, y, z, 2, 10, { mat, flip: 0 }); P.turned([[r, -0.03], [r, 0.05], [r * 0.7, 0.05], [r * 0.68, -0.02], [0, -0.02]].map(([a, h]) => [a, h]), s * x, y, z, 2, 10, { mat }); C.flame(s * x, y, z - 0.055, r * 1.25, c); } return K; },
    wheels(o = {}) { C.wheels({ x: 0.36, z: 0.45, r: 0.15, w: o.w || 0.14 }, { x: 0.36, z: -0.27, r: 0.17, w: o.wb || 0.155 }, { style: 'disc', rim: alloy, hub: chrome, seg: 14, ...o }); return K; },
    // the bodywork: a hull, with a hole for whoever's in it and room for the wheels
    hull(f, main, o = {}) { K.f = C.body(f, { arch: [0, 0], main, tris: 2300, ...o }); return K.f; },
    // sat in it
    in(o = {}) { K.at = C.seat({ x: 0, y: 0.05, z: -0.08, ...o }); return K; },
    // two rails and a floor: what things that aren't cars stand on
    frame(mat = dark, o = {}) { const { y = 0.02, w = 0.80, z0 = -0.48, z1 = 0.72, h = 0.09 } = o; return K.hull(both(0.02, box(0, y, (z0 + z1) / 2, w, h, z1 - z0, 0.03), (x, yy, z) => (hypot(max(0, abs(x) - w / 2 + 0.14), max(0, abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + 0.14)) - 0.14)), mat, { hole: null, sill: [y - h / 2 + 0.008, y - h / 2 + 0.048], tris: o.tris || 700 }); } };
  return K; }
// a cloth hung round an edge, a rope of bunting: flags along a line
export function bunting(K, L, cols, s = 0.05) { const { C } = K; K.tube(L, 0.004, matt('#f4f0e4', 0.3), { seg: 4, ghost: 1 }); const n = L.length - 1; for (let i = 0; i < n; i++) { const a = L[i], b = L[i + 1], m = [0, 1, 2].map(k => (a[k] + b[k]) / 2), d = [0, 1, 2].map(k => (b[k] - a[k]) * 0.42); C.cloth((u, v) => { const q = (u * 2 - 1) * (1 - v); return [m[0] + d[0] * q, m[1] + d[1] * q - v * s, m[2] + d[2] * q]; }, 1, 1, paint(cols[i % cols.length], 0.4), { ghost: 1 }); } }
export const smooth = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// a van: short nose, big windscreen, tall behind. o: top, back (where it ends), low(p) paint, hatch
export function vanBody(K, main, o = {}) { const { top = 0.42, back = -0.5, nose = 0.70, low = null, cuts = [], w = 0.42, open = true } = o;
  const side = [[back, -0.09], [back - 0.005, top - 0.03], [back + 0.04, top], [0.10, top], [0.22, top - 0.03], [0.42, 0.20], [0.60, 0.17], [nose, 0.09], [nose + 0.01, -0.09]], f = both(0.02, drawn(side, [[back - 0.01, w], [0.5, w], [0.64, w * 0.88], [nose + 0.02, w * 0.66]], null, 0.055), (x, y) => -0.10 - y);
  const hole = open ? box(0, top + 0.08, 0.17, w * 2 - 0.16, 0.6, 0.30, 0.06) : null, W = (x, y, z) => max(abs(y - (top - 0.105)) - 0.065, -(z - (0.03)), z - (0.52 - (y - 0.2) * 0.75));
  K.hull(f, main, { hole, paint: (p, n) => { const q = o.glass === 0 ? 1 : W(...p); if (q < 0 && abs(n[0]) > 0.5 && abs(p[0]) > w * 0.7) return tint; return low && low(p, n); }, cuts: [...cuts, ...(o.glass === 0 ? [] : [W])], tris: o.tris || 2400 });
  K.C.screen({ w0: w - 0.05, w1: w - 0.08, y0: 0.205, y1: top - 0.01, z0: 0.425, z1: 0.265, wrap: 0.02, frame: chrome, r: 0.008, sides: false });
  K.brick(0, 0.03, nose - 0.01, w * 0.9, 0.05, 0.05, dark); return f; }
// a crate off a market stall, a head of broccoli
export function crate(K, x, y, z, w, h, d, mat, o = {}) { const t = 0.012; for (const s of [1, -1]) { for (const q of [-0.25, 0.25]) { K.brick(x + s * w / 2, y + q * h, z, t, h * 0.42, d, mat, o); K.brick(x, y + q * h, z + s * d / 2, w, h * 0.42, t, mat, o); } } K.brick(x, y - h / 2, z, w, t, d, mat, o); }
export function floret(K, x, y, z, r, a = 0) { const D = matt('#2f8a2c', 0.35), E = matt('#3fa336', 0.35), st = matt('#a8cf78', 0.45); K.cyl(x, y - r * 0.55, z, 1, r * 0.30, r * 0.5, st, { r1: r * 0.42, seg: 8 }); const n = 8; for (let i = 0; i < n; i++) { const b = i * 2.39996 + a, t = i ? sqrt(i / n) : 0, q = r * (0.46 - 0.06 * t); K.ball(x + cos(b) * t * r * 0.72, y + r * (0.34 - 0.42 * t * t), z + sin(b) * t * r * 0.72, q, q * 0.86, q, i % 2 ? D : E, { seg: 7, n: 5, ry: i }); } }
// flowers in paper, standing up its own y: how long, what the paper is, their colours
export function bouquet(K, x, y, z, l, paper, cols) { const { P } = K; P.put(x, y, z, 0, 0, 0, l / 0.42, () => { P.turned([[0.022, 0], [0.028, 0.10], [0.085, 0.27], [0.098, 0.30]], 0, 0, 0, 1, 12, { mat: paper }); P.turned([[0.098, 0.30], [0.08, 0.27], [0.03, 0.2]], 0, 0, 0, 1, 12, { mat: matt('#3f7d38', 0.3) }); K.cyl(0, 0.105, 0, 1, 0.034, 0.012, paint('#d81b60', 0.6)); for (let i = 0; i < 12; i++) { const a = i * 2.39996, t = sqrt((i + 0.3) / 12), r = 0.088 * t; K.ball(cos(a) * r, 0.345 - 0.05 * t * t, sin(a) * r, 0.034, 0.030, 0.034, matt(cols[i % cols.length], 0.45), { seg: 7, n: 6 }); } }); }
