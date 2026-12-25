// ROCKET SALAD's garage (tools/salad/cars.mjs): what a car's made from. Metres, on the match's own axes: +z its nose, +y its roof, +x its LEFT; 0 is the car's place, 0.19 off the
// floor. What gets hit is |x| under 0.44, y 0 to 0.4, z -0.5 to 0.74 (js/salad/sim.js CAR): bodywork keeps to it all round the bottom
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { Pile, File, weld, col, clamp, lerp, mix, add, sub, norm } from './solid.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), { PI, sin, cos, round, sqrt, abs, max, min } = Math;
export const FLOOR = -0.19, PART = { body: 0, turn: 7, flap: 8, blow: 9, head: 10, bob: 11, flash: 12 };
// ---- what things are made of
export const paint = (c, gloss = 0.86) => ({ c: col(c), gloss, metal: 0 }), matt = (c, gloss = 0.25) => ({ c: col(c), gloss, metal: 0 }), chrome = { c: [0.86, 0.87, 0.9], gloss: 0.95, metal: 1 }, steel = { c: [0.42, 0.44, 0.47], gloss: 0.6, metal: 0.9 }, gold = { c: [0.95, 0.62, 0.16], gloss: 0.9, metal: 1 }, rubber = { c: [0.018, 0.018, 0.02], gloss: 0.32, metal: 0 }, black = { c: [0.012, 0.012, 0.014], gloss: 0.6, metal: 0 }, dark = { c: [0.03, 0.031, 0.036], gloss: 0.4, metal: 0 }, tint = { c: [0.012, 0.018, 0.026], gloss: 1, metal: 0 };
export const lamp = (c, em = 0.92) => ({ c: col(c), gloss: 0.9, metal: 0, em }), white = lamp(0xfff4da), red = lamp(0xff1a10, 0.8), amber = lamp(0xff9a10, 0.8), side = { c: [1, 1, 1], gloss: 0.7, em: 0.62, t: 3 };
const SHEET = JSON.parse(fs.readFileSync(HERE + '/decals.json', 'utf8')), at = (n) => { const r = SHEET[n], [W, H] = SHEET.size; if (!r) throw new Error('no picture ' + n); const e = 0.75; return [(r[0] + e) / W, (r[1] + e) / H, (r[0] + r[2] - e) / W, (r[1] + r[3] - e) / H]; };
export const pic = at;

export class Car {
  constructor(id) { this.id = id; this.P = new Pile(); this.X = new Pile(); this.W = []; this.info = {}; this.shine(0, [0, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, 0], 0); }
  // a sum as bodywork. o as Pile.solid, and part, w
  solid(f, mat, o = {}) { const B = o.box || [[-0.62, -0.3, -0.75], [0.62, 1.05, 0.95]]; this.P.solid(f, B[0], B[1], { cell: 0.014, tris: 900, err: 0.006, ...o, mat }); return f; }
  // four corners that shine. k: the kind (cars.js SHINE)
  shine(k, p, uv, c, a, size = 0) { const n = this.X.v.length; for (const u of uv) this.X.v.push({ p, n: [0, 0, 1], w: size / 0.5, c, a, m: [0, 0, 0], t: 0, uv: u, part: k }); this.X.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  // a soft round glow, r metres across the half; bright: 0 to 1
  glow(p, r, c, bright = 0.6, flash = false) { this.shine(flash ? 4 : 3, p, [[0, 0], [1, 0], [1, 1], [0, 1]], col(c), bright, min(0.5, r)); }
  // where the boost comes out: a flame, backwards
  flame(x, y, z, r, c) { const n = this.X.v.length, S = 10; for (let j = 0; j < 2; j++) for (let i = 0; i <= S; i++) { const a = i / S * 2 * PI; this.X.v.push({ p: [x, y, z], n: [cos(a) * (j ? 0.12 : 1), sin(a) * (j ? 0.12 : 1), 0], raw: r / 0.16, w: 0, c: col(c), a: 1, m: [0, 0, 0], t: 0, uv: [i / S, j], part: 1 }); } for (let i = 0; i < S; i++) this.X.i.push(n + i, n + i + 1, n + S + 2 + i, n + i, n + S + 2 + i, n + S + 1 + i); }
  // a pane: a sheet (u, v) => a spot
  glass(f, nu, nv, c = 0xbfe0ff, a = 0.16) { const p = new Pile(); p.sheet(f, nu, nv, {}); const n = this.X.v.length; for (const v of p.v) this.X.v.push({ ...v, c: col(c), a, part: 2, t: 0, uv: [0, 0], w: 0 }); for (const i of p.i) this.X.i.push(n + i); }
  // a bent windscreen: how wide at the bottom and top (halves), where, how far it leans back, how far it wraps round; with its frame
  screen({ w0 = 0.34, w1 = 0.29, y0 = 0.36, y1 = 0.56, z0 = 0.36, z1 = 0.26, wrap = 0.1, frame = chrome, r = 0.009, c, a, sides = true }) {
    const f = (u, v) => { const s = u * 2 - 1; return [s * lerp(w0, w1, v), lerp(y0, y1, v), lerp(z0, z1, v) - wrap * s * s]; }; this.glass(f, 10, 2, c, a); const L = []; if (sides) for (let i = 0; i <= 3; i++) L.push(f(0, i / 3)); for (let i = sides ? 1 : 0; i <= 12; i++) L.push(f(i / 12, 1)); if (sides) for (let i = 2; i >= 0; i--) L.push(f(1, i / 3)); this.P.tube(L, r, 6, { mat: frame }); return f; }
  // a wheel: which (0 to 5), where its middle is, how big, how wide. o: steer, rim (a material), style: 'spokes' 'disc' 'steel', n (how many spokes), hub, tyre, wall (a white wall)
  wheel(k, x, y, z, r, w, o = {}) {
    this.W[k] = [x, y, z, o.steer ? -r : r]; const s = Math.sign(x) || 1, one = (s2) => { const q = new Pile(), ty = o.tyre || rubber, rim = o.rim || chrome, h = w / 2, R = o.ri || 0.64, seg = o.seg || 18, wl = o.wall ? { c: [0.8, 0.8, 0.77], gloss: 0.3 } : ty;
      const pr = [[r * R, h * 0.62], [r * (R + 0.04), h * 0.9], [r * 0.86, h * 0.98], [r * 0.95, h * 0.86], [r, h * 0.55], [r, -h * 0.55], [r * 0.95, -h * 0.86], [r * 0.8, -h * 0.98], [r * R, -h * 0.8]]; q.turned(pr.slice().reverse(), 0, 0, 0, 0, seg, { mats: [ty, ty, ty, ty, ty, ty, wl, ty] });
      const d = o.deep ?? 0.35, D = h * (1 - d) - h * 0.2; q.turned([[r * R * 0.97, h * 0.3 - h * d], [r * R, h * 0.62]], 0, 0, 0, 0, seg, { mat: rim, flip: 1 });      // (the dish)
      if (o.style === 'disc') { q.turned([[r * R, h * 0.4], [r * R * 0.75, h * 0.62], [r * R * 0.3, h * 0.72], [0, h * 0.74]], 0, 0, 0, 0, seg, { mat: rim }); if (o.hub) q.turned([[r * 0.17, h * 0.7], [r * 0.15, h * 0.92], [0, h * 0.95]], 0, 0, 0, 0, 10, { mat: o.hub }); }
      else { q.turned([[r * R * 0.99, h * 0.12 - h * d], [0, h * 0.12 - h * d]], 0, 0, 0, 0, seg, { mat: o.back || dark }); const n = o.n || 5, bw = o.bw || 0.13; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = cos(a), e = sin(a), U = (l, b, x) => [x, c * l - e * b, e * l + c * b], a0 = r * 0.1, a1 = r * R * 0.99, w0 = r * bw * 1.15, w1 = r * bw * (o.flare || 0.9), y0 = D + h * 0.24, y1 = D + h * 0.02, lo = D - h * 0.18; const Q = (...p) => { const u = sub(p[1], p[0]), v = sub(p[3], p[0]), nn = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]), k0 = q.v.length; for (const z of p) q.v.push({ p: z, n: nn, c: rim.c, m: [rim.gloss, rim.metal || 0, rim.em || 0], t: rim.t || 0, uv: [0, 0], part: 0, w: 1 }); q.i.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3); };
          Q(U(a0, -w0, y0), U(a1, -w1, y1), U(a1, w1, y1), U(a0, w0, y0)); Q(U(a0, w0, y0), U(a1, w1, y1), U(a1, w1, lo), U(a0, w0, lo)); Q(U(a0, -w0, lo), U(a1, -w1, lo), U(a1, -w1, y1), U(a0, -w0, y0)); }
        q.turned([[r * 0.2, D + h * 0.05], [r * 0.19, D + h * 0.34], [r * 0.12, D + h * 0.42], [0, D + h * 0.42]], 0, 0, 0, 0, 10, { mat: o.hub || rim }); }
      for (const v of q.v) { const l = Math.hypot(v.p[1], v.p[2]) / r; v.a = l > 0.97 ? 0.62 : l > R ? 0.78 : lerp(0.72, 0.95, clamp((v.p[0] / h + 0.4) / 1.2)); }
      if (s2 < 0) for (const v of q.v) { v.p = [-v.p[0], v.p[1], -v.p[2]]; v.n = [-v.n[0], v.n[1], -v.n[2]]; } return q; }, q = one(s), n0 = this.P.v.length; for (const v of q.v) this.P.v.push({ ...v, p: add(v.p, [x, y, z]), part: k + 1 }); for (const i of q.i) this.P.i.push(n0 + i); return this;
  }
  // four of them. f, b: { x, z, r, w } front and back; o as wheel()
  wheels(f, b, o = {}) { let k = 0; for (const [q, st] of [[f, true], [b, false]]) for (const s of [1, -1]) if (q.x) this.wheel(k++, s * q.x, q.r + FLOOR, q.z, q.r, q.w, { ...o, ...q.o, steer: st }); return this; }
  // a round lamp facing forwards (or back, dir -1) with a bright bezel
  light(x, y, z, r, dir = 1, mat = white, o = {}) { for (const s of o.one ? [1] : [1, -1]) { const p = new Pile(); p.turned([[r * 1.2, -r * 0.5], [r * 1.22, r * 0.12], [r * 1.05, r * 0.24], [r, r * 0.12]], 0, 0, 0, 2, 14, { mat: o.rim || chrome }); p.turned([[r, r * 0.1], [r * 0.7, r * 0.26], [0, r * 0.34]], 0, 0, 0, 2, 14, { mat }); this.add(p, s * x, y, z, o.rx || 0, (dir < 0 ? PI : 0) + s * (o.ry || 0), 0, 1); if (o.glow !== 0) this.glow([s * x, y, z + dir * r * 0.9], r * (o.glow || 2.6), mat.c, 0.5); } return this; }
  // another pile, put somewhere
  add(p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, k = 1, d = {}) { const n = this.P.v.length; this.P.put(x, y, z, rx, ry, rz, k, () => { for (const v of p.v) this.P.v.push({ ...v, ...d }); }); for (const i of p.i) this.P.i.push(n + i); return this; }
  // a picture on the bodywork (Pile.decal)
  sticker(f, name, o0, du, dv, dir, nu = 8, nv = 4, mat = {}, o = {}) { this.P.decal(f, o0, du, dv, dir, nu, nv, at(name), { mat: { gloss: 0.5, metal: 0, c: [1, 1, 1], ...mat }, ...o }); return this; }
  // both sides of it, the right way round on each
  stickers(f, name, x, y, z, w, h, o = {}) { this.sticker(f, name, [x, y, z], [0, 0, -w], [0, h, 0], [-1, 0, 0], o.nu || 10, o.nv || 4, o.mat, o); this.sticker(f, name, [-x, y, z], [0, 0, w], [0, h, 0], [1, 0, 0], o.nu || 10, o.nv || 4, o.mat, o); return this; }
  // the steering wheel, and where the hands go on it (tools/salad/drivers.mjs sat them at one just like it)
  steering(o = {}) { const { x = 0, y = 0.34, z = 0.2, r = 0.088, tilt = 0.5, mat = black } = o, L = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 2 * PI; L.push([x + cos(a) * r, y + sin(a) * r * cos(tilt), z + sin(a) * r * sin(tilt)]); } this.P.tube(L, 0.0125, 6, { mat, caps: false }); this.P.tube([[x, y, z], [x, y - 0.06, z + 0.16]], 0.011, 6, { mat: dark }); for (const a of [0, PI, -PI / 2]) this.P.tube([[x, y - 0.004, z + 0.006], [x + cos(a) * r, y + sin(a) * r * cos(tilt), z + sin(a) * r * sin(tilt)]], 0.007, 5, { mat: o.spokes || steel, caps: false }); return this; }
}
// the mesh and what it's like, written: assets/salad/<id>.car
const q8 = (x) => 255 * sqrt(clamp(x)), S = 8192;
export function write(car, { pic: p = null, dir = [0, 0, 0] } = {}) {
  const F = new File(), key = (v) => [...v.p.map(x => round(x * 6000)), ...v.n.map(x => round(x * 40)), ...v.c.map(x => round(q8(x) / 3)), ...v.m.map(x => round(x * 40)), v.t, ...(v.t && v.t < 3 ? v.uv.map(x => round(x * 3000)) : []), round(v.a * 40), v.part, round((v.w || 0) * 60)].join();
  const A = { position: ['i16', 4, v => [...v.p.map(x => x * S), 0], 1], aN: ['i8', 4, v => [...v.n.map(x => x * 127 * (v.raw || 1)), clamp(v.w ?? 1, -1, 1) * 127]], aC: ['u8', 4, v => [...v.c.map(q8), v.a * 255]], aM: ['u8', 4, v => [v.m[0] * 255, v.m[1] * 255, v.m[2] * 255, v.part * 4 + v.t]], aU: ['u16', 2, v => v.uv.map(x => clamp(x) * 65535)] };
  const [V, I] = weld(car.P, key), a = F.mesh('body', V, I, A, S); let b = { tris: 0 }; if (car.X && car.X.i.length) b = F.mesh('shine', car.X.v, car.X.i, { ...A, aN: ['i8', 4, v => [...v.n.map(x => x * 127 * (v.raw ? v.raw : 1)), (v.w || 0) * 127]] }, S);
  F.head.info = { ...car.info, wheels: car.W.map(w => w.map(x => +x.toFixed(4))) }; if (p) F.head.pic = F.put(p); void dir; return { out: F.done(0x44524143), tris: a.tris + b.tris, corners: a.n };
}
export { Pile, col, clamp, lerp, mix, add, sub, norm, abs, max, min };
