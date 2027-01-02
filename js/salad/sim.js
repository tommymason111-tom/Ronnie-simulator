// ROCKET LEAGUE: THE MATCH (docs/salad.md has the contract). The bowl, the ball, ten cars, boost, goals, the clock. Plain JavaScript: no three.js, no
// page, no clock of its own, its own random numbers: it runs in Node (tests/saladsim.test.mjs). Metres and seconds, y up; x across, z along. Side 0
// attacks -z, side 1 +z. A car's own axes: +z its nose, +y its roof, -x its right. The bots are js/salad/bots.js
//
// THE SIZES AND THE DRIVING are the real thing's, measured (the owner, 2026-12-25: 1:1): the arena, its curves and its nets, the car's box, its four sprung
// wheels, the engine, the grip, the boost, jumps, flips, what a hit does to the ball. docs/salad.md lists every number and where it was published. Don't round them
import { PADS, STARTS, BACKS, ROW, LEVELS, OPTS, POINTS } from './data.js';
import { drive } from './bots.js';
import { play } from './rules.js';
import { tick as powers, does as DOES } from './power.js';
// W, L: half the width and length; H: how high; K: where the corners are cut off (x + z); R: how round it is where the side walls meet the floor (RB, RP: the end wall, and by
// the posts), RT: the roof, RV: round the corners, RN: in the nets. GW, GH, GD: half a goal's width, its height, its depth; LINE: past it (all of the ball) it's in. BR: the ball's radius
export const BOWL = { W: 40.96, L: 51.2, H: 20.48, K: 80.64, R: 2.56, RB: 1.6, RP: 0.96, RT: 5.12, RV: 8.74, RN: 0.96, GW: 8.96, GH: 6.4, GD: 8.8, LINE: 51.2425, BR: 0.9275, DT: 1 / 60 };
const { W, L, H, K, R, RB, RP, RT, RV, RN, GW, GH, LINE, BR, DT } = BOWL, h = DT / 2, { abs, min, max, sqrt, sin, cos, PI, exp, sign } = Math, SQ = Math.SQRT1_2;
// a car: its box (halves, m) and where the box's middle is from the point it turns round, which rides RIDE off the floor
export const CAR = { LX: 0.433497, LY: 0.1932955, LZ: 0.602535, UP: 0.20755, FWD: 0.138757, RIDE: 0.17 };
// how it drives (m/s, m/s²): TOP flat out on boost, GO without it; SUP from here it's flat out enough to write somebody off
export const DRIVE = { TOP: 23, GO: 14.1, SUP: 22, KEEP: 21, G: 6.5, BOOST: 9.91667, AIR: 10.58333, BURN: 100 / 3, JUMP: 2.91667, HOLD: 14.58333, HELD: 0.2, SPIN: 5.5, FLIP: 0.8, HANG: 0.65, DODGE: 7.5, ROLL: 12 };
const { TOP, SUP, KEEP, G, BOOST, AIR, BURN, JUMP, HOLD, HELD, SPIN, FLIP, HANG, DODGE, ROLL } = DRIVE, WHIRL = 2 * PI / (FLIP - 1 / 30 - 0.075), BC = 0.9125, BSPIN = 6;      // (BC: the ball's radius to a car)
export const WHIZ = 16;      // (rad/s, the most a spin on SLIDE in the air goes (index.js spin): 10.5 as a rule, quicker when there's not long till it lands. Ours: the real one's 5.5 doesn't get round in a jump)
export const SEATS = 5, PHASES = ['count', 'play', 'goal', 'full'];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = (a, b, c = 0) => sqrt(a * a + b * b + c * c), num = (v) => (typeof v === 'number' && v === v ? v : 0);
// a curve: x, y, x, y ... straight lines between
const on = (T, v) => { if (v <= T[0]) return T[1]; for (let i = 2; i < T.length; i += 2) if (v < T[i]) return T[i - 1] + (T[i + 1] - T[i - 1]) * (v - T[i - 2]) / (T[i] - T[i - 2]); return T[T.length - 1]; };

// ---------------------------------------------------------------- the bowl
// how far a spot is from the nearest bit of the bowl (positive in it), and the way in from there (n, if it's wanted). Worked out as the wall you'd meet going along the floor
// (t, and the way out to it), then the roof, then the floor, each met in its curve. The goals are holes in the end walls with a net behind
const q1 = 1.63 / 5.25, q2 = 0.95054, b1 = 0.03996, b2 = -0.9992, ND = 6.4, NY = 2.56, NR = 2.4;      // (the net: its back's an arc NR round, ND deep and NY up; its roof comes down to it in a straight line (q), and its floor's nearly flat (b))
export function feel(x, y, z, n) {
  const ax = abs(x), az = abs(z); if (y < 5 && ax < 32 && az < 42 && ax + az < 69) { if (n) { n[0] = 0; n[1] = 1; n[2] = 0; } return y; }      // (out on the grass, most of the time)
  const w = az - L; let t, tx = 0, ty = 0, tz = 0, r = R;
  if (w > 0) {      // in a net, or in the wall beside it
    const dx = w - ND, dy = y - NY, s = ax - GW; let p, pz, py;
    if (q1 * dy - q2 * dx < 0 && b1 * dy - b2 * dx > 0) { const l = hyp(dx, dy) || 1e-9; p = l - NR; pz = dx / l; py = dy / l; } else { p = q1 * dx + q2 * dy - NR; pz = q1; py = q2; const e = b1 * dx + b2 * dy - NR; if (e > p) { p = e; pz = b1; py = b2; } if (y - GH > p) { p = y - GH; pz = 0; py = 1; } if (-y > p) { p = -y; pz = 0; py = -1; } }
    const a = s + RN, b = p + RN; if (a > 0 && b > 0) { const l = hyp(a, b); t = l - RN; tx = a / l; tz = pz * b / l; ty = py * b / l; } else if (s > p) { t = s; tx = 1; } else { t = p; tz = pz; ty = py; }
    if (t > w) { t = w; tx = ty = 0; tz = 1; } r = 0;      // (its floor's in there already: rounded into this one it'd be a kerb on the line)
  } else {
    const s = ax - W, c = (ax + az - K) * SQ, p1 = s + RV, q = c + RV, p2 = w + RV, a = p1 - SQ * q, b = q - SQ * p1, d = q - SQ * p2, e = p2 - SQ * q;
    if (a > 0 && b > 0) { const l = sqrt(2 * (p1 * p1 + q * q - 2 * SQ * p1 * q)) || 1e-9; t = l - RV; tx = 2 * (a + b * SQ) / l; tz = 2 * b * SQ / l; }
    else if (d > 0 && e > 0) { const l = sqrt(2 * (p2 * p2 + q * q - 2 * SQ * p2 * q)) || 1e-9; t = l - RV; tx = 2 * d * SQ / l; tz = 2 * (e + d * SQ) / l; r = RB + (R - RB) * clamp((1 - p2 / l) / (1 - SQ), 0, 1); }
    else {
      // the end wall, with a hole in it: its edge is the posts and the bar
      const g = ax - GW, k = y - GH, u = g + RN, v = k + RN; let f, fx = 0, fy = 0; if (u > 0 && v > 0) { const l = hyp(u, v); f = l - RN; fx = u / l; fy = v / l; } else if (g > k) { f = g; fx = 1; } else { f = k; fy = 1; }
      if (f <= 0) { const l = hyp(w, f) || 1e-9; t = -l; tz = -w / l; tx = -f / l * fx; ty = -f / l * fy; } else { t = w; tz = 1; } const m = clamp((ax - 9.6) / 3.8, 0, 1); r = RP + (RB - RP) * m * m * (3 - 2 * m);
      if (s > t) { t = s; tx = 1; ty = tz = 0; r = R; } if (c > t) { t = c; tx = tz = SQ; ty = 0; r = R; }
    }
    const a2 = t + RT, b3 = y - H + RT; if (a2 > 0 && b3 > 0) { const l = hyp(a2, b3); t = l - RT; tx *= a2 / l; tz *= a2 / l; ty = ty * a2 / l + b3 / l; } else if (y - H > t) { t = y - H; tx = tz = 0; ty = 1; }
  }
  const a = t + r, b = r - y; if (a > 0 && b > 0) { const l = hyp(a, b); t = l - r; tx *= a / l; tz *= a / l; ty = ty * a / l - b / l; } else if (-y > t) { t = -y; tx = tz = 0; ty = -1; }
  if (n) { n[0] = x < 0 ? tx : -tx; n[1] = -ty; n[2] = z < 0 ? tz : -tz; } return -t;
}
export const room = (x, y, z) => feel(x, y, z, null), out = (x, y, z, n) => { feel(x, y, z, n); return n; };

// ---------------------------------------------------------------- turning things (quaternions: x, y, z, w)
const spin = (o, x, y, z, dt) => { const q = o.q, a = x * dt / 2, b = y * dt / 2, c = z * dt / 2, [i, j, k, w] = q; q[0] = i + a * w + b * k - c * j; q[1] = j + b * w + c * i - a * k; q[2] = k + c * w + a * j - b * i; q[3] = w - a * i - b * j - c * k; const l = 1 / sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; };
// a car's nose, roof and left, from its quaternion: c.f, c.u, c.r
export const axes = (c) => { const [x, y, z, w] = c.q, f = c.f, u = c.u, r = c.r; r[0] = 1 - 2 * (y * y + z * z); r[1] = 2 * (x * y + z * w); r[2] = 2 * (x * z - y * w); u[0] = 2 * (x * y - z * w); u[1] = 1 - 2 * (x * x + z * z); u[2] = 2 * (y * z + x * w); f[0] = 2 * (x * z + y * w); f[1] = 2 * (y * z - x * w); f[2] = 1 - 2 * (x * x + y * y); };
const yaw = (q, a) => { q[0] = 0; q[1] = sin(a / 2); q[2] = 0; q[3] = cos(a / 2); };

// ---------------------------------------------------------------- a car as a lump (everything per kilo of car; a ball's a sixth of one)
const IR = 3 / (CAR.LZ ** 2 + CAR.LY ** 2), IU = 3 / (CAR.LZ ** 2 + CAR.LX ** 2), IF = 3 / (CAR.LX ** 2 + CAR.LY ** 2);      // (one over how hard it is to turn: nose up and down, round, over)
// a shove j, a from its middle: how it goes, and how it turns
const shove = (c, jx, jy, jz, ax, ay, az) => { c.vx += jx; c.vy += jy; c.vz += jz; const x = ay * jz - az * jy, y = az * jx - ax * jz, z = ax * jy - ay * jx, r = c.r, u = c.u, f = c.f, p = (x * r[0] + y * r[1] + z * r[2]) * IR, q = (x * u[0] + y * u[1] + z * u[2]) * IU, o = (x * f[0] + y * f[1] + z * f[2]) * IF; c.wx += r[0] * p + u[0] * q + f[0] * o; c.wy += r[1] * p + u[1] * q + f[1] * o; c.wz += r[2] * p + u[2] * q + f[2] * o; };
// how much it gives, shoved along n there
const give = (c, ax, ay, az, nx, ny, nz) => { const x = ay * nz - az * ny, y = az * nx - ax * nz, z = ax * ny - ay * nx, r = c.r, u = c.u, f = c.f, p = x * r[0] + y * r[1] + z * r[2], q = x * u[0] + y * u[1] + z * u[2], o = x * f[0] + y * f[1] + z * f[2]; return 1 + p * p * IR + q * q * IU + o * o * IF; };
const turn = (c, p, y, o) => { const r = c.r, u = c.u, f = c.f; c.wx += r[0] * p + u[0] * y + f[0] * o; c.wy += r[1] * p + u[1] * y + f[1] * o; c.wz += r[2] * p + u[2] * y + f[2] * o; };

// the wheels: where each is held (left, ahead; all UP), its radius, how long its spring is, how hard it pushes
const WH = [[1, 0.5125, 0.259, 0.125, 0.26755, 35.75], [-1, 0.5125, 0.259, 0.125, 0.26755, 35.75], [1, -0.3375, 0.295, 0.15, 0.25055, 54.265], [-1, -0.3375, 0.295, 0.15, 0.25055, 54.265]].map(([s, z, x, rad, rest, k], i) => ({ x: s * x, z, rad, rest, k: k / 180, ray: rest + 0.12 + rad - 0.025, low: rest + rad - 0.025, front: i < 2, hit: false, t: 0, n: [0, 1, 0], ax: 0, ay: 0, az: 0, hx: 0, hy: 0, hz: 0, sus: 0, jx: 0, jy: 0, jz: 0 }));
// by speed: how far the front wheels turn (and with the slide on), what the engine gives; by how much it's going sideways: the grip; by how steep it is: the grip with no pedal down
export const STEER = [0, 0.53356, 5, 0.3193, 10, 0.18203, 15, 0.1057, 17.5, 0.08507, 30, 0.03454], SKID = [0, 0.39235, 25, 0.1261], PULL = [0, 1, 14, 0.1, 14.1, 0], IDLE = [0, 0.1, 0.7075, 0.5, 1, 1];
// what a hit adds, by how fast; what a shunt does to who's shunted (on the floor, in the air, and up)
const KICK = [5, 0.65, 23, 0.55, 46, 0.3], SHUNT = [0, 0.0083, 14, 11, 22, 15.3], LOOSE = [0, 0.0083, 14, 13.9, 22, 19.45], HOIST = [0, 0.0033, 14, 2.78, 22, 4.17];
// the box's corners; and more round its edges, for the posts and the bar, which can get between them
const BOX = [], EDGE = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) BOX.push([x * CAR.LX, CAR.UP + y * CAR.LY, CAR.FWD + z * CAR.LZ]);
for (const y of [-1, 1]) { for (const z of [-1, 1]) for (const x of [-0.6, -0.2, 0.2, 0.6]) EDGE.push([x * CAR.LX, CAR.UP + y * CAR.LY, CAR.FWD + z * CAR.LZ]); for (const x of [-1, 1]) for (const z of [-0.7, -0.35, 0, 0.35, 0.7]) EDGE.push([x * CAR.LX, CAR.UP + y * CAR.LY, CAR.FWD + z * CAR.LZ]); }
const TC = Array.from({ length: 30 }, () => ({ x: 0, y: 0, z: 0, n: [0, 0, 0], d: 0, j: 0, b: 0, g: 1 }));

export const SNAP = 24 + 4 + 40 + 10 * 46 + 8 + 40;      // (the most a match is, bytes)
const N = [0, 0, 0];

export class Match {
  constructor({ seed = 1, sides = [['ronnie'], ['tommy']], opts = {} } = {}) {
    this.opts = { ...OPTS, ...opts }; this.s = (seed >>> 0) || 1; this.t = 0; this.n = 0; this.events = []; this.score = [0, 0]; this.clock = this.opts.mins * 60; this.gold = false; this.phase = 'count'; this.pt = 0; this.ghost = false;      // (ghost: a joiner's own copy: it never decides a goal)
    this.R = play(this.opts); this.g = G * this.R.grav; this.bg = this.g * this.R.air; this.br = BR * this.R.ball; this.bc = this.br - (BR - BC); this.topS = TOP * this.R.speed; this.supS = SUP * this.R.speed; this.keepS = KEEP * this.R.speed;      // (the silly rules, js/salad/rules.js; as normal they're all one)
    this.level = [0, 1].map(s => LEVELS[(opts.levels || [])[s] ?? this.opts.level] || LEVELS[1]);
    this.ball = { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, q: [0, 0, 0, 1], last: -1, was: -1, lt: 9, shot: -1, heat: 0, hv: 0, hx: 0, hy: 0, ice: 0, st: -1, far: false };
    this.cars = []; for (let i = 0; i < SEATS * 2; i++) { const s = i < SEATS ? 0 : 1, id = (sides[s] || [])[i % SEATS]; this.cars.push(id ? this.make(id, s, i) : null); }
    this.pads = PADS.map(([x, z, big]) => ({ x, z, big, t: 0 })); this.path = new Float32Array(81 * 3); this.pn = 0; this.by = -1; this.mate = -1; this.line(); this.plot();
  }
  // (up: a jump's on; hop: it's left the ground by one; jt: how long since; dj: there's another left; aj: how long it's had to use it; flip: how far through one, 0 to 1, or -1; ft: how long since; lj: jump was down; hb: how far the slide's on; rt, rs: being tipped back over; tk: the tick it last kicked the ball; kx: a shunt, for the end of the tick)
  make(id, side, slot) { return { id, side, slot, x: 0, y: CAR.RIDE, z: 0, vx: 0, vy: 0, vz: 0, q: [0, 0, 0, 1], wx: 0, wy: 0, wz: 0, f: [0, 0, 1], u: [0, 1, 0], r: [1, 0, 0], boost: 100 / 3, on: true, up: false, hop: false, jt: 0, aj: 0, dj: 1, lj: false, flip: -1, flipped: false, ft: 0, fx: 0, fy: 0, hb: 0, rt: 0, rs: 1, bt: 0, sup: false, st1: 0, out: 0, burn: false, slip: 0, steer: 0, air: 0, near: 0, ht: -9, tk: -9, kx: 0, ky: 0, kz: 0, touch: 0, tn: [0, 1, 0], who: -1, wt: -9, human: false, pw: 0, nx: 0, ef: 0, et: 0, lu: false, n: [0, 1, 0], n0: [0, 1, 0], bot: null, st: { goals: 0, assists: 0, saves: 0, shots: 0, touches: 0, demos: 0, points: 0 } }; }
  rnd() { let t = this.s = (this.s + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  say(k, o) { this.events.push(o ? { k, ...o } : { k }); }
  way(side) { return side ? 1 : -1; }      // (which way they're going, along z)
  // somebody sits in, or gets out: the seat's a bot's, or empty
  seat(slot, id) { const c = this.cars[slot]; if (!id) { this.cars[slot] = null; return; } if (c) { c.id = id; return; } this.cars[slot] = this.make(id, slot < SEATS ? 0 : 1, slot); this.place(this.cars[slot], 4); }

  // ---- a kick-off: everybody in their places, the same ones for both sides, picked by the match's own dice
  place(c, i, back, at) { const [x, z] = at || (back ? BACKS[i % BACKS.length] : STARTS[i % STARTS.length]), s = c.side ? -1 : 1, X = x * s, Z = z * s; c.x = X; c.z = Z; c.y = CAR.RIDE; c.vx = c.vy = c.vz = c.wx = c.wy = c.wz = c.kx = c.ky = c.kz = 0; yaw(c.q, back || at ? (s > 0 ? PI : 0) : Math.atan2(-X, -Z)); axes(c); c.on = true; c.up = c.hop = c.flipped = false; c.jt = c.aj = c.ft = c.hb = c.rt = c.bt = c.st1 = 0; c.dj = 1; c.flip = -1; c.out = 0; c.burn = false; c.slip = 0; c.sup = false; c.boost = 100 / 3; c.air = 0; c.touch = 0; c.ht = c.tk = c.wt = -9; c.n[0] = 0; c.n[1] = 1; c.n[2] = 0; c.bot = null; if (this.R.boost === 2) c.boost = 100; else if (!this.R.boost) c.boost = 0; c.ef = 0; c.et = 0; if (!back) { c.pw = 0; c.nx = 3 + (i % 5) * 1.1; } }
  line() {
    const b = this.ball; b.x = b.z = b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; b.y = this.size(0); b.last = b.was = b.shot = b.st = -1; b.lt = 9; b.heat = b.hv = b.ice = 0; b.far = false; for (const p of this.pads) p.t = 0;
    if (this.R.heat) {      // (a row each, in any order; the ball's one side's or the other's, by the dice)
      for (let s = 0; s < 2; s++) { const L = this.cars.slice(s * SEATS, s * SEATS + SEATS).filter(Boolean), n = L.length, k = Math.floor(this.rnd() * n); L.forEach((c, i) => { const j = (i + k) % n, x = n === 4 ? [-2, -1, 1, 2][j] : j - (n - 1) / 2; this.place(c, i, false, [x * (n === 2 ? 2 : 1) * ROW.gap, ROW.z]); }); }
      b.x = this.rnd() < 0.5 ? -ROW.ball[0] : ROW.ball[0]; b.z = this.rnd() < 0.5 ? -ROW.ball[1] : ROW.ball[1]; this.phase = 'count'; this.pt = 0; this.say('count'); return;
    }
    const k = Math.floor(this.rnd() * 5), at = [0, 1, 2, 3, 4].map(i => (i + k) % 5).sort((p, q) => (p < 2 ? 0 : 1) - (q < 2 ? 0 : 1)); for (let s = 0; s < 2; s++) { let i = 0; for (let j = 0; j < SEATS; j++) { const c = this.cars[s * SEATS + j]; if (c) this.place(c, at[i++]); } }
    this.phase = 'count'; this.pt = 0; this.say('count');
  }

  // how big the ball is: as it's been set, and more of it the longer it's been going, if it grows. (t: how long they've been playing since the kick-off)
  size(t) { if (this.R.grow) { this.br = min(4.6, BR * this.R.ball * (1 + t * 0.045)); this.bc = this.br - (BR - BC); } return this.br; }

  step(inputs) {
    this.events.length = 0; this.t += DT; this.pt += DT; this.n++; const play = this.phase === 'play';
    if (this.phase === 'count') { if (this.pt >= 3) { this.phase = 'play'; this.pt = 0; if (this.R.heat && !this.free) { const o = this.ball; o.vy = ROW.pop[0]; o.vz = sign(o.z) * ROW.pop[1]; this.fresh = true; } this.say('go'); } } else if (this.phase === 'goal') { if (this.pt >= this.opts.goalT) this.line(); } else if (play && this.clock > 0 && !this.gold && !this.free) this.clock = max(0, this.clock - DT);
    for (const c of this.cars) if (c) { c.human = !!(inputs && inputs.has(c.slot)); }
    if (play && this.R.grow) this.size(this.pt); if (play && this.R.quake && this.n % 720 === 0) this.quake(); if (this.R.power && play) powers(this, inputs);
    if (play || this.phase === 'goal') { for (const p of this.pads) if (p.t > 0) p.t = max(0, p.t - DT); if (this.n % 3 === 0 || this.fresh) { this.plot(); this.fresh = false; } for (const c of this.cars) if (c) { if (c.out > 0) { c.out -= DT; if (c.out <= 0) { this.place(c, this.n, true); this.say('back', { slot: c.slot }); } continue; } this.feet(c, c.human ? inputs.get(c.slot) : drive(this, c)); } for (let i = 0; i < 2; i++) this.go(); }
    if (this.phase === 'play') this.end(); return this.events;
  }
  quake() { for (const c of this.cars) if (c && c.out <= 0 && c.on) { c.vy += 4.2; c.wx += (this.rnd() - 0.5) * 3; c.wz += (this.rnd() - 0.5) * 3; } const b = this.ball; if (b.y > -5) { b.vy += 7; b.vx += (this.rnd() - 0.5) * 8; b.vz += (this.rnd() - 0.5) * 8; } this.fresh = true; this.say('quake'); }
  // the time's up: it ends when the ball next touches the floor, unless it's level
  end() { if (this.clock > 0 || this.gold || this.ghost) return; if (this.ball.y > this.br + 0.12) return; if (this.score[0] === this.score[1] && this.opts.gold) { this.gold = true; this.say('gold'); } else { this.phase = 'full'; this.pt = 0; this.say('full'); } }

  // ---- what somebody's pressing, made safe
  feet(c, I) { const i = c.I || (c.I = { x: 0, y: 0, gas: 0, boost: 0, jump: 0, slide: 0 }); i.x = clamp(num(I && I.x), -1, 1); i.y = clamp(num(I && I.y), -1, 1); i.gas = clamp(num(I && I.gas), -1, 1); i.boost = I && I.boost ? 1 : 0; i.slide = I && I.slide ? 1 : 0; i.jump = I && I.jump ? 1 : 0; i.spin = I && I.spin ? 1 : 0; if (this.R.steer < 0 && c.human && !i.spin) i.x = -i.x; if (!this.R.jump) i.jump = 0; if (!this.R.boost) i.boost = 0; }

  // ---- one tick: 120 a second
  go() {
    this.tick = (this.tick | 0) + 1; const b = this.ball, C = this.cars; for (const c of C) if (c && c.out <= 0) this.car(c);
    const there = b.y > -5, ix = b.x, iy = b.y, iz = b.z;      // (not once it's all over the net)
    for (let i = 0; i < 10; i++) { const c = C[i]; if (!c || c.out > 0) continue; if (there && this.phase !== 'full' && b.st !== i) this.hit(c); for (let j = i + 1; j < 10; j++) { const d = C[j]; if (d && d.out <= 0 && c.out <= 0) this.bump(c, d); } }
    for (const c of C) if (c && c.out <= 0) this.move(c); if (there) { if (this.R.power || this.R.magnet) DOES(this, h); this.roll(b, h); if (b.ice > 0) { b.x = ix; b.y = iy; b.z = iz; } }
    if (this.phase === 'play' && !this.ghost && abs(b.z) > LINE + this.br) { if (this.free) this.net(b.z < 0 ? 0 : 1); else this.goal(b.z < 0 ? 0 : 1); }
  }
  // everything that pushes a car: its springs, its tyres, its engine; jumps, flips and turning in the air; the boost; its weight
  car(c) {
    const i = c.I, f = c.f, u = c.u, r = c.r, was = c.on; axes(c); const near = feel(c.x, c.y, c.z, c.n0), vf = c.vx * f[0] + c.vy * f[1] + c.vz * f[2], av = abs(vf), jump = i.jump && !c.lj; c.lj = !!i.jump; c.near = near;
    // where its wheels touch
    let on4 = 0, nx = 0, ny = 0, nz = 0; if (near < 0.66) for (const w of WH) {
      const hx = r[0] * w.x + u[0] * CAR.UP + f[0] * w.z, hy = r[1] * w.x + u[1] * CAR.UP + f[1] * w.z, hz = r[2] * w.x + u[2] * CAR.UP + f[2] * w.z, n = w.n; w.hit = false; let t = 0, k = 0, d = feel(c.x + hx, c.y + hy, c.z + hz, n); if (d > w.ray) continue;
      for (let q = 0; q < 5; q++) { k = n[0] * u[0] + n[1] * u[1] + n[2] * u[2]; if (k < 0.1) break; t += d / k; if (t > w.ray + 0.4) { k = 0; break; } if (abs(d) < 2e-4 && q) break; d = feel(c.x + hx - u[0] * t, c.y + hy - u[1] * t, c.z + hz - u[2] * t, n); }
      if (k < 0.1 || t > w.ray) continue; if (t < 0) t = 0; w.hit = true; on4++; nx += n[0]; ny += n[1]; nz += n[2]; w.hx = hx; w.hy = hy; w.hz = hz; w.ax = hx - u[0] * t; w.ay = hy - u[1] * t; w.az = hz - u[2] * t;
      const vx = c.vx + c.wy * w.az - c.wz * w.ay, vy = c.vy + c.wz * w.ax - c.wx * w.az, vz = c.vz + c.wx * w.ay - c.wy * w.ax, v = vx * n[0] + vy * n[1] + vz * n[2], s = v / k, len = clamp(t - w.rad, w.rest - 0.12, w.rest + 0.12);
      w.sus = max(0, ((w.rest - len) * 500 / k - (s < 0 ? 25 : 40) * s) * w.k) * h; if (w.sus > 0 && t < w.low) w.sus += max(0, (0.2 * (w.low - t) / h - v) / give(c, w.ax, w.ay, w.az, n[0], n[1], n[2])) / 4;
    } else for (const w of WH) w.hit = false;
    c.on = on4 >= 3; if (on4) { const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; c.n[0] = nx; c.n[1] = ny; c.n[2] = nz; } if (c.on && !was && c.air > 0.25) this.say('land', { slot: c.slot, v: -(c.vx * nx + c.vy * ny + c.vz * nz) });

    // the pedals, the wheel and the grip
    const burning = i.boost && c.boost > 0, gas = burning ? 1 : i.gas; c.hb = clamp(c.hb + (i.slide ? 5 : -2) * h, 0, 1); let pull = gas, brake = 0;
    if (!i.slide) { if (abs(gas) >= 0.001) { if (av > 0.25 && sign(gas) !== sign(vf)) { brake = 1; pull = 0; } } else { pull = 0; brake = av < 0.25 ? 1 : ROLL / 35; } }      // (let go and it stops in a second and a bit: not the real one's 0.15, the owner: "your car should not keep going if you let go")
    if (on4) {
      const eng = pull * 4 * this.R.speed * on(PULL, av / this.R.speed) * (on4 < 3 ? 0.25 : 1) * h, B = brake * 8.75 * h; let sa = on(STEER, av); if (c.hb) sa += (on(SKID, av) - sa) * c.hb; sa *= i.x; const cs = cos(sa), sn = sin(sa);
      for (const w of WH) if (w.hit) {
        const n = w.n; let lx = r[0], ly = r[1], lz = r[2]; if (w.front) { lx = lx * cs + f[0] * sn; ly = ly * cs + f[1] * sn; lz = lz * cs + f[2] * sn; }
        // (how much it's going sideways, measured where it's held)
        let ux = c.vx + c.wy * w.hz - c.wz * w.hy, uy = c.vy + c.wz * w.hx - c.wx * w.hz, uz = c.vz + c.wx * w.hy - c.wy * w.hx; const side = abs(ux * lx + uy * ly + uz * lz), gx = ly * n[2] - lz * n[1], gy = lz * n[0] - lx * n[2], gz = lx * n[1] - ly * n[0], q = side > 0.05 ? side / (abs(ux * gx + uy * gy + uz * gz) + side) : 0; let grip = (1 - 0.8 * q) * (c.ef === 9 ? 0.08 : this.R.grip), long = 1; if (c.hb) { grip *= 1 - 0.9 * c.hb; long = 1 - (0.5 - 0.4 * q) * c.hb; } if (!gas) { const e = on(IDLE, n[1]); grip *= e; long *= e; }
        // along the floor: its axle, and which way it rolls
        const p = lx * n[0] + ly * n[1] + lz * n[2]; lx -= n[0] * p; ly -= n[1] * p; lz -= n[2] * p; const l = hyp(lx, ly, lz) || 1; lx /= l; ly /= l; lz /= l; const kx = ly * n[2] - lz * n[1], ky = lz * n[0] - lx * n[2], kz = lx * n[1] - ly * n[0];
        ux = c.vx + c.wy * w.az - c.wz * w.ay; uy = c.vy + c.wz * w.ax - c.wx * w.az; uz = c.vz + c.wx * w.ay - c.wy * w.ax; const S = -(ux * lx + uy * ly + uz * lz) * 12 * h / give(c, w.ax, w.ay, w.az, lx, ly, lz) * grip, F = (eng || (B ? clamp(-(ux * kx + uy * ky + uz * kz) * 37.91 * h, -B, B) : 0)) * long;
        w.jx = kx * F + lx * S; w.jy = ky * F + ly * S; w.jz = kz * F + lz * S;
      }
      // held down to it: half its weight again, and all of it up a wall while it's moving
      const s = (0.5 + (gas || av > 0.25 ? 1 - abs(ny) : 0)) * G * h; c.vx -= nx * s; c.vy -= ny * s; c.vz -= nz * s;
    }
    if (on4 < 3) this.fly(c, i, on4 === 0); else c.flip = -1;

    // a jump: up at once, and more while it's held
    if (c.on && !c.up && !(c.hop && c.jt < 0.05)) { c.hop = false; c.jt = 0; }
    if (c.up) { if (!(c.jt < 0.025 || (i.jump && c.jt < HELD))) c.up = false; } else if (c.on && jump) { c.up = true; c.jt = 0; c.vx += u[0] * JUMP; c.vy += u[1] * JUMP; c.vz += u[2] * JUMP; this.say('jump', { slot: c.slot }); }
    if (c.up) { c.hop = true; const a = HOLD * (c.jt < 0.025 ? 0.62 : 1) * h; c.vx += u[0] * a; c.vy += u[1] * a; c.vz += u[2] * a; } if (c.up || c.hop) c.jt += h;
    // on its roof, and jump: over it goes
    const T = c.touch; if (jump && T && c.tn[1] > SQ) { const over = Math.atan2(r[1], u[1]); if (abs(over) > 2.8) { c.rt = 0.4 * abs(over) / PI; c.rs = over > 0 ? -1 : 1; c.vx -= u[0] * 2; c.vy -= u[1] * 2; c.vz -= u[2] * 2; this.say('jump', { slot: c.slot }); } } if (c.rt > 0) { const a = 50 * c.rs * h; c.wx += f[0] * a; c.wy += f[1] * a; c.wz += f[2] * a; c.rt -= h; }
    // another, or a flip: for a second and a quarter after the first (driven off something, for as long as it's up)
    if (c.on || this.R.jump === 2) { if (!c.on && jump && !c.up) c.jt = 9; }
    if (c.on) { c.dj = 1; c.ft = 0; c.flipped = false; c.air = 0; c.aj = 0; } else {
      c.air += h; c.aj = c.hop && !c.up ? c.aj + h : 0; if (this.R.jump === 2 && c.flip < 0) { c.dj = 1; c.aj = 0; }
      if (jump && c.dj && c.aj < 1.25 && !(c.rt > 0) && !(T && c.air < 0.05 && !c.hop)) { c.dj = 0; const a0 = i.y, s0 = i.x;
        if (abs(a0) + abs(s0) >= 0.5) {      // that way along the ground from where its nose is, whatever way up it is
          const m = hyp(a0, s0), l = hyp(f[0], f[2]) || 1, fx = f[0] / l, fz = f[2] / l, a = a0 / m, s = s0 / m, q = av / TOP; c.flipped = true; c.ft = 0; c.flip = 0; c.fx = s; c.fy = a; let F = abs(a) < 0.1 ? 0 : a * DODGE, S = abs(s) < 0.1 ? 0 : s * DODGE; const back = av < 1 ? a < 0 : (a >= 0) !== (vf >= 0); if (back) F *= (1 + 1.5 * q) * 16 / 15; S *= 1 + 0.9 * q; c.vx += fx * F - fz * S; c.vz += fz * F + fx * S; if (u[1] > 0.7 && c.near < 1.4 && c.vy < 3.6) c.vy = 3.6; this.say('flip', { slot: c.slot });      // (and high enough that its nose clears the grass on the way round: it caught, and lost half of what the flip gave it)
        } else { c.vx += u[0] * JUMP; c.vy += u[1] * JUMP; c.vz += u[2] * JUMP; this.say('jump', { slot: c.slot, two: 1 }); }
      }
    }
    if (c.flip >= 0) { c.ft += h; c.flip = min(1, c.ft / FLIP); if (c.ft <= HANG && c.ft >= 0.15 && (c.vy < 0 || c.ft < 0.21)) c.vy *= 0.65; } else if (c.flipped) c.ft += h;
    // half on its wheels, or on its side, with the pedal down: it's pulled over the right way up
    if (i.gas && ((on4 > 0 && on4 < 4) || T)) {
      const [gx, gy, gz] = on4 ? [nx, ny, nz] : c.tn, x = gy * f[2] - gz * f[1], y = gz * f[0] - gx * f[2], z = gx * f[1] - gy * f[0], a = clamp(r[0] * x + r[1] * y + r[2] * z, 0, 1), X = y * gz - z * gy, Y = z * gx - x * gz, Z = x * gy - y * gx, b = clamp(f[0] * X + f[1] * Y + f[2] * Z, 0, 1);
      c.vx -= gx * h; c.vy -= gy * h; c.vz -= gz * h; turn(c, (f[0] * gx + f[1] * gy + f[2] * gz >= 0 ? 1 : -1) * (1 - b) * 80 * h, 0, (r[0] * gx + r[1] * gy + r[2] * gz >= 0 ? -1 : 1) * (1 - a) * 80 * h);
    }
    c.touch = 0;
    for (const w of WH) if (w.hit) { const n = w.n; if (w.sus > 0) shove(c, n[0] * w.sus, n[1] * w.sus, n[2] * w.sus, w.ax, w.ay, w.az); } if (on4) for (const w of WH) if (w.hit) { const d = w.ax * u[0] + w.ay * u[1] + w.az * u[2]; shove(c, w.jx, w.jy, w.jz, w.ax - u[0] * d, w.ay - u[1] * d, w.az - u[2] * d); }
    // the boost, and its weight
    c.burn = c.boost > 0 && (!!i.boost || (c.burn && c.bt < 0.1)); c.bt = c.burn ? c.bt + h : 0; if (c.burn) { if (this.R.boost < 2 && c.ef !== 7) c.boost = max(0, c.boost - BURN * h); const a = (c.on ? BOOST : AIR) * this.R.push * (c.ef === 7 ? 1.6 : 1) * h; c.vx += f[0] * a; c.vy += f[1] * a; c.vz += f[2] * a; } c.vy -= this.g * h;
    c.steer += (i.x - c.steer) * 0.13; c.slip = c.on ? abs(c.vx * r[0] + c.vy * r[1] + c.vz * r[2]) : 0;
  }
  // in the air: the stick up and its nose goes down, sideways and it turns (or rolls, with the slide held)
  fly(c, i, free) {
    const f = c.f, u = c.u, r = c.r; if (c.flip >= 0 && c.ft >= FLIP) c.flip = -1; const going = c.flip >= 0; let mine = !going;
    if (going) { let a = c.fy; if (a && i.y && sign(a) !== sign(i.y)) { a *= 1 - min(1, abs(i.y)); mine = true; } const w = WHIRL * clamp(min(c.ft * 15, (FLIP - c.ft) / 0.15), 0, 1), k = c.touch ? 0.15 : 1, p = (a * w - (c.wx * r[0] + c.wy * r[1] + c.wz * r[2])) * k, o = (c.fx * w - (c.wx * f[0] + c.wy * f[1] + c.wz * f[2])) * k; turn(c, p, 0, o); }      // (the stick pulled the other way stops the tumble, and it keeps the speed)
    if (mine && free && !(c.rt > 0)) { const k = going || (c.flipped && c.ft < FLIP + 0.15) ? 0 : 1, p = i.y * k, y = i.slide || i.spin ? 0 : -i.x, o = i.slide ? i.x : 0, wp = c.wx * r[0] + c.wy * r[1] + c.wz * r[2], wy = c.wx * u[0] + c.wy * u[1] + c.wz * u[2], wo = c.wx * f[0] + c.wy * f[1] + c.wz * f[2], s = 0.0958738 * h; turn(c, (p * 130 - wp * 30 * (1 - abs(p))) * s, (y * 95 - wy * 20 * (1 - abs(y))) * s, i.spin ? clamp(i.x * WHIZ - wo, -150 * h, 150 * h) : (o * 400 - wo * 50) * s); }
    if (i.gas) { const a = i.gas * 0.66667 * h; c.vx += f[0] * a; c.vy += f[1] * a; c.vz += f[2] * a; }
  }
  // its bodywork against the bowl; then no faster than it goes, and on
  move(c) {
    if (c.near < 0.95) {
      const f = c.f, u = c.u, r = c.r, tight = abs(abs(c.z) - L) < 1.3 && (abs(abs(c.x) - GW) < 1.3 || (c.y > GH - 1.3 && abs(c.x) < GW + 1)); let k = 0, deep = 0, dn = null; for (let s = tight ? 1 : 0; s >= 0; s--) for (const p of s ? EDGE : BOX) { if (k >= TC.length) break; const T = TC[k], x = r[0] * p[0] + u[0] * p[1] + f[0] * p[2], y = r[1] * p[0] + u[1] * p[1] + f[1] * p[2], z = r[2] * p[0] + u[2] * p[1] + f[2] * p[2], d = feel(c.x + x, c.y + y, c.z + z, T.n); if (d >= 0) { if (d < 0.02 && !c.touch) { c.touch = 1; c.tn[0] = T.n[0]; c.tn[1] = T.n[1]; c.tn[2] = T.n[2]; } continue; } T.x = x; T.y = y; T.z = z; T.d = -d; T.j = 0; const n = T.n, v = (c.vx + c.wy * z - c.wz * y) * n[0] + (c.vy + c.wz * x - c.wx * z) * n[1] + (c.vz + c.wx * y - c.wy * x) * n[2]; T.b = v < -0.2 ? -v * 0.3 : 0; T.g = give(c, x, y, z, n[0], n[1], n[2]); if (-d > deep) { deep = -d; dn = n; } k++; }
      if (k) { const rub = c.flip >= 0 ? 0.03 : 0.3;      // (mid-flip it skims whatever it clips: it used to dig in)
        for (let it = 0; it < 6; it++) for (let q = 0; q < k; q++) { const T = TC[q], n = T.n, x = T.x, y = T.y, z = T.z; let X = c.vx + c.wy * z - c.wz * y, Y = c.vy + c.wz * x - c.wx * z, Z = c.vz + c.wx * y - c.wy * x; const v = X * n[0] + Y * n[1] + Z * n[2], j = max(0, T.j + (T.b - v) / T.g) - T.j; T.j += j; if (j) shove(c, n[0] * j, n[1] * j, n[2] * j, x, y, z); X -= n[0] * v; Y -= n[1] * v; Z -= n[2] * v; const s = hyp(X, Y, Z); if (s > 1e-4 && T.j > 0) { X /= s; Y /= s; Z /= s; const e = min(s / give(c, x, y, z, X, Y, Z), rub * T.j) / (it + 1); shove(c, -X * e, -Y * e, -Z * e, x, y, z); } }
        const e = max(0, deep - 0.002) * 0.8; c.x += dn[0] * e; c.y += dn[1] * e; c.z += dn[2] * e; c.touch = 1; c.tn[0] = dn[0]; c.tn[1] = dn[1]; c.tn[2] = dn[2];
      }
    }
    if (c.kx || c.ky || c.kz) { c.vx += c.kx; c.vy += c.ky; c.vz += c.kz; c.kx = c.ky = c.kz = 0; }
    const v2 = c.vx * c.vx + c.vy * c.vy + c.vz * c.vz; const TS = this.topS; if (v2 > TS * TS) { const k = TS / sqrt(v2); c.vx *= k; c.vy *= k; c.vz *= k; } const w = hyp(c.wx, c.wy, c.wz), W = c.I && c.I.spin && !c.on ? WHIZ + 1 : c.flip >= 0 ? 12 : SPIN; if (w > W) { const k = W / w; c.wx *= k; c.wy *= k; c.wz *= k; }
    c.x += c.vx * h; c.y += c.vy * h; c.z += c.vz * h; spin(c, c.wx, c.wy, c.wz, h); axes(c); const v = min(TS, sqrt(v2)); c.sup = c.sup && c.st1 < 1 ? v >= this.keepS : v >= this.supS; c.st1 = c.sup ? c.st1 + h : 0;
    if (this.phase !== 'full' && c.boost < 100 && this.R.boost === 1 && c.y < 1.65) { let i = 0; for (const p of this.pads) { if (p.t <= 0) { const x = c.x - p.x, z = c.z - p.z, q = p.big ? 2.08 : 1.44; if (x * x + z * z < q * q) { c.boost = p.big ? 100 : min(100, c.boost + 12); p.t = p.big ? 10 : 4; this.say('pad', { slot: c.slot, i, big: p.big }); if (c.boost >= 100) break; } } i++; } }
  }

  // the ball: it falls, it bounces, it rolls. o: anything with x, y, z, vx, vy, vz, wx, wy, wz
  roll(o, dt, quiet) {
    const BR = this.br, R = this.R; if (o.ice > 0) { o.vx = o.vy = o.vz = o.wx = o.wy = o.wz = 0; if (!quiet) { o.ice -= dt; if (o.ice <= 0) { o.ice = 0; this.fresh = true; } } return; }
    if (o.heat) this.seek(o, dt); else o.vy -= this.bg * dt; if (R.wind) { const t = this.n / 60; o.vx += sin(t * 0.37) * 6 * dt; o.vz += cos(t * 0.23) * 3.5 * dt; }
    const k = 1 - 0.0305 * dt; o.vx *= k; o.vy *= k; o.vz *= k; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const d = room(o.x, o.y, o.z);
    if (d < BR) { out(o.x, o.y, o.z, N); const nx = N[0], ny = N[1], nz = N[2]; o.x += nx * (BR - d); o.y += ny * (BR - d); o.z += nz * (BR - d); const v = o.vx * nx + o.vy * ny + o.vz * nz; if (v < 0) { const px = o.vx - nx * v, py = o.vy - ny * v, pz = o.vz - nz * v, sx = px + (ny * o.wz - nz * o.wy) * -BR * -1, sy = py + (nz * o.wx - nx * o.wz) * BR, sz = pz + (nx * o.wy - ny * o.wx) * BR; const sl = hyp(sx, sy, sz), m = sl > 1e-5 ? -min(1, 2 * -v / sl) * 0.285 : 0, back = v < -0.2 ? -v * R.bounce : 0; if (o.heat && nz * o.heat < -0.6 && abs(o.z) > L - 3 && v < -3) o.heat = -o.heat; const ix = sx * m, iy = sy * m, iz = sz * m; o.vx = px + nx * back + ix; o.vy = py + ny * back + iy; o.vz = pz + nz * back + iz; const g = 2.5 / BR; o.wx += (iy * nz - iz * ny) * g; o.wy += (iz * nx - ix * nz) * g; o.wz += (ix * ny - iy * nx) * g; if (!quiet && v < -1.2) this.say(ny < 0.3 && abs(o.z) > L - 2 && (abs(abs(o.x) - GW) < 1.2 || (abs(o.y - GH) < 1.2 && abs(o.x) < GW)) ? 'post' : 'bounce', { v: -v }); } }
    const w = hyp(o.wx, o.wy, o.wz); if (w > BSPIN) { const q = BSPIN / w; o.wx *= q; o.wy *= q; o.wz *= q; } if (o.q) { spin(o, o.wx, o.wy, o.wz, dt); o.lt += dt; }
  }
  // HEAT SEEKER: it bends itself round to the goal it's after, as fast as it's been made to go. Off the end wall, it's after the other one
  seek(o, dt) { const x = o.hx - o.x, y = o.hy - o.y, z = o.heat * (L + 3) - o.z, l = hyp(x, y, z) || 1, k = 1 - exp(-dt * (abs(o.z) > L - 9 && o.heat * o.z > 0 ? 4.2 : 1.7)), v = o.hv; o.vx += (x / l * v - o.vx) * k; o.vy += (y / l * v - o.vy) * k; o.vz += (z / l * v - o.vz) * k; }
  // where it's going, for four seconds, if nobody gets to it: the bots go by it, and so does the ring on the floor
  plot() { const b = this.ball, o = this.po || (this.po = {}), P = this.path; o.x = b.x; o.y = b.y; o.z = b.z; o.vx = b.vx; o.vy = b.vy; o.vz = b.vz; o.wx = b.wx; o.wy = b.wy; o.wz = b.wz; o.heat = b.heat; o.hv = b.hv; o.hx = b.hx; o.hy = b.hy; o.ice = b.ice; const BR = this.br; P[0] = o.x; P[1] = o.y; P[2] = o.z; this.pn = 81; this.in = 0; this.inT = 9; for (let i = 1; i < 81; i++) { this.roll(o, 1 / 40, true); this.roll(o, 1 / 40, true); P[i * 3] = o.x; P[i * 3 + 1] = o.y; P[i * 3 + 2] = o.z; if (abs(o.z) > LINE + BR * 0.5) { this.in = o.z < 0 ? -1 : 1; this.inT = i / 20; this.pn = i + 1; for (let j = i + 1; j < 81; j++) { P[j * 3] = o.x; P[j * 3 + 1] = o.y; P[j * 3 + 2] = o.z; } break; } } }

  // a car on the ball: two lumps meeting (it's a sixth of the weight, and it grips), and the kick that's added: from the car's middle through the ball's, flatter than it
  // was and a bit less the way the car's pointing. Not on two ticks running
  hit(c) {
    const b = this.ball, f = c.f, u = c.u, r = c.r, dx = b.x - c.x, dy = b.y - c.y, dz = b.z - c.z; const BC = this.bc, far = BC + 0.985; if (dx * dx + dy * dy + dz * dz > far * far) return; const X = clamp(dx * r[0] + dy * r[1] + dz * r[2], -CAR.LX, CAR.LX), Y = clamp(dx * u[0] + dy * u[1] + dz * u[2], CAR.UP - CAR.LY, CAR.UP + CAR.LY), Z = clamp(dx * f[0] + dy * f[1] + dz * f[2], CAR.FWD - CAR.LZ, CAR.FWD + CAR.LZ);
    const ax = r[0] * X + u[0] * Y + f[0] * Z, ay = r[1] * X + u[1] * Y + f[1] * Z, az = r[2] * X + u[2] * Y + f[2] * Z; let nx = dx - ax, ny = dy - ay, nz = dz - az; const d = hyp(nx, ny, nz); if (d >= BC) return; if (d < 1e-4) { nx = u[0]; ny = u[1]; nz = u[2]; } else { nx /= d; ny /= d; nz /= d; }
    const sx = b.vx - c.vx, sy = b.vy - c.vy, sz = b.vz - c.vz, v = min(46, hyp(sx, sy, sz)); let ex = 0, ey = 0, ez = 0; if (v > 0 && !(this.tick <= c.tk + 1 && this.tick >= c.tk)) { c.tk = this.tick; let l = hyp(dx, dy * 0.35, dz) || 1, kx = dx / l, ky = dy * 0.35 / l, kz = dz / l; const k = (kx * f[0] + ky * f[1] + kz * f[2]) * 0.35; kx -= f[0] * k; ky -= f[1] * k; kz -= f[2] * k; l = hyp(kx, ky, kz) || 1; const m = v * on(KICK, v) * this.R.kick / l; ex = kx * m; ey = ky * m; ez = kz * m; }
    // the two of them meeting: along the way between, then the grip across it
    let vx = b.vx - (b.wy * nz - b.wz * ny) * BC - c.vx - c.wy * az + c.wz * ay, vy = b.vy - (b.wz * nx - b.wx * nz) * BC - c.vy - c.wz * ax + c.wx * az, vz = b.vz - (b.wx * ny - b.wy * nx) * BC - c.vz - c.wx * ay + c.wy * ax; const vn = vx * nx + vy * ny + vz * nz;
    if (vn < 0) { const j = -vn / (give(c, ax, ay, az, nx, ny, nz) + 6); vx -= nx * vn; vy -= ny * vn; vz -= nz * vn; const s = hyp(vx, vy, vz); let jx = nx * j, jy = ny * j, jz = nz * j; if (s > 1e-4) { vx /= s; vy /= s; vz /= s; const g = min(2 * j, s / (give(c, ax, ay, az, vx, vy, vz) + 21)); jx -= vx * g; jy -= vy * g; jz -= vz * g; const q = 15 / BC * g; b.wx += (ny * vz - nz * vy) * q; b.wy += (nz * vx - nx * vz) * q; b.wz += (nx * vy - ny * vx) * q; } b.vx += jx * 6; b.vy += jy * 6; b.vz += jz * 6; shove(c, -jx, -jy, -jz, ax, ay, az); }
    const p = (BC - d) * 0.8, q = p / 7; b.x += nx * (p - q); b.y += ny * (p - q); b.z += nz * (p - q); if (!c.on) { c.x -= nx * q; c.y -= ny * q; c.z -= nz * q; } b.vx += ex; b.vy += ey; b.vz += ez; const s = hyp(b.vx, b.vy, b.vz), BTOP = this.R.top; if (s > BTOP) { const k = BTOP / s; b.vx *= k; b.vy *= k; b.vz *= k; }
    if (b.st >= 0) b.st = -1; if (this.t - c.ht > 0.09) this.touched(c, v); c.ht = this.t; this.fresh = true;
  }
  // who's had it, and what they've done with it: a shot's one that would go in, a save's stopping one that would (on its way a moment, and in their own half: two of them going for a kick-off isn't one)
  touched(c, v) {
    const b = this.ball, in0 = this.in, near = this.inT; const had = b.lt; if (b.last !== c.slot) { b.was = b.last; b.wt = b.lt; } const saved = in0 && in0 === -this.way(c.side) && near < 2.2 && this.phase === 'play'; b.last = c.slot; b.lt = 0; c.st.touches++; b.far = c.z * this.way(c.side) < 0; if (this.R.heat && !this.ghost) { b.heat = this.way(c.side); b.hv = min(44, max(17, b.hv + 1.6)); b.hx = (this.rnd() * 2 - 1) * (GW - 2.6); b.hy = 1.4 + this.rnd() * 3.4; } if (c.ef === 4 && b.st < 0 && !this.ghost) b.st = c.slot; this.say('touch', { slot: c.slot, v }); this.plot(); if (this.phase !== 'play') return;
    if (saved && had > 0.3 && b.z * this.way(c.side) < -8 && this.in !== in0) { if (b.shot >= 0 || near < 1.5) { c.st.saves++; c.st.points += POINTS.save; this.say('save', { slot: c.slot }); } b.shot = -1; }
    if (this.in && this.in === this.way(c.side) && b.shot !== c.slot) { b.shot = c.slot; c.st.shots++; c.st.points += POINTS.shot; this.say('shot', { slot: c.slot, v }); } else if (!this.in) b.shot = -1;
  }
  // PRACTICE (`free`, practice.js): no clock, and a goal's only said: nothing stops, and the ball stays in the net till it's put somewhere
  net(side) { if (this.netted) return; this.netted = true; const b = this.ball; this.score[side] = min(99, this.score[side] + 1); this.say('in', { side, slot: b.last, v: hyp(b.vx, b.vy, b.vz), far: b.far, x: b.x, y: b.y, z: b.z }); }
  goal(side) {
    const b = this.ball, mine = (s) => s >= 0 && this.cars[s] && this.cars[s].side === side; let by = mine(b.last) ? b.last : mine(b.was) ? b.was : -1; const mate = by === b.last && mine(b.was) && b.was !== by && b.wt < 5 ? b.was : -1; const worth = this.R.far > 1 && by >= 0 && b.far ? this.R.far : 1; this.score[side] = min(99, this.score[side] + worth); if (by >= 0) { const s = this.cars[by].st; s.goals++; s.points += POINTS.goal; } if (mate >= 0) { const s = this.cars[mate].st; s.assists++; s.points += POINTS.assist; }
    this.by = by; this.mate = mate; this.phase = 'goal'; this.pt = 0; this.say('goal', { side, slot: by, mate, v: hyp(b.vx, b.vy, b.vz), own: !this.R.heat && b.last >= 0 && !mine(b.last) ? b.last : -1, worth, x: b.x, y: b.y, z: b.z });
    for (const c of this.cars) if (c && c.out <= 0) { const dx = c.x - b.x, dy = c.y - b.y + 1, dz = c.z - b.z, d = hyp(dx, dy, dz) || 1, k = max(0, 1 - d / 32) * 19; if (k > 0) { c.vx += dx / d * k; c.vy += dy / d * k + k * 0.35; c.vz += dz / d * k; c.on = false; c.wx += (this.rnd() - 0.5) * 6; c.wz += (this.rnd() - 0.5) * 6; } }
    b.st = -1; b.heat = 0; b.ice = 0; if (this.gold || (this.R.first && this.score[side] >= this.R.first) || (this.clock <= 0 && this.score[0] !== this.score[1])) { this.phase = 'full'; this.say('full'); } b.x = 0; b.y = -40; b.z = 0; b.vx = b.vy = b.vz = 0;      // (it's all over the net: gone till the next kick-off)
  }

  // two cars: box on box. They meet as two lumps, and whoever's nose it was gives the other a shunt; flat out into one of theirs, that one's a write-off
  bump(c, d) {
    const dx = d.x - c.x, dy = d.y - c.y, dz = d.z - c.z; if (dx * dx + dy * dy + dz * dz > 3.7) return; const A = [c.r, c.u, c.f], B = [d.r, d.u, d.f], H3 = [CAR.LX, CAR.LY, CAR.LZ], ox = dx + (d.u[0] - c.u[0]) * CAR.UP + (d.f[0] - c.f[0]) * CAR.FWD, oy = dy + (d.u[1] - c.u[1]) * CAR.UP + (d.f[1] - c.f[1]) * CAR.FWD, oz = dz + (d.u[2] - c.u[2]) * CAR.UP + (d.f[2] - c.f[2]) * CAR.FWD;
    // the way they're least into each other
    let deep = 9, nx = 0, ny = 1, nz = 0, face = -1; for (let i = 0; i < 15; i++) {
      let x, y, z; if (i < 3) [x, y, z] = A[i]; else if (i < 6) [x, y, z] = B[i - 3]; else { const p = A[((i - 6) / 3) | 0], q = B[(i - 6) % 3]; x = p[1] * q[2] - p[2] * q[1]; y = p[2] * q[0] - p[0] * q[2]; z = p[0] * q[1] - p[1] * q[0]; const l = hyp(x, y, z); if (l < 0.05) continue; x /= l; y /= l; z /= l; }
      let s = 0; for (let k = 0; k < 3; k++) s += (abs(A[k][0] * x + A[k][1] * y + A[k][2] * z) + abs(B[k][0] * x + B[k][1] * y + B[k][2] * z)) * H3[k]; const g = ox * x + oy * y + oz * z, e = s - abs(g); if (e <= 0) return; if (e < deep - (i > 5 ? 0.01 : 0)) { deep = e; const w = g < 0 ? -1 : 1; nx = x * w; ny = y * w; nz = z * w; face = i; }
    }
    // where: the bits of each that reach furthest into the other, half way between, and inside both
    const far = (o, w) => { let bx = 0, by = 0, bz = 0, k = 0, top = -9; for (const p of BOX) { const x = o.r[0] * p[0] + o.u[0] * p[1] + o.f[0] * p[2], y = o.r[1] * p[0] + o.u[1] * p[1] + o.f[1] * p[2], z = o.r[2] * p[0] + o.u[2] * p[1] + o.f[2] * p[2], e = (x * nx + y * ny + z * nz) * w; if (e > top + 0.02) { top = e; bx = x; by = y; bz = z; k = 1; } else if (e > top - 0.02) { bx += x; by += y; bz += z; k++; } } return [o.x + bx / k, o.y + by / k, o.z + bz / k]; };
    const keep = (o, p) => { const x = p[0] - o.x, y = p[1] - o.y, z = p[2] - o.z, X = clamp(x * o.r[0] + y * o.r[1] + z * o.r[2], -CAR.LX, CAR.LX), Y = clamp(x * o.u[0] + y * o.u[1] + z * o.u[2], CAR.UP - CAR.LY, CAR.UP + CAR.LY), Z = clamp(x * o.f[0] + y * o.f[1] + z * o.f[2], CAR.FWD - CAR.LZ, CAR.FWD + CAR.LZ); return [o.x + o.r[0] * X + o.u[0] * Y + o.f[0] * Z, o.y + o.r[1] * X + o.u[1] * Y + o.f[1] * Z, o.z + o.r[2] * X + o.u[2] * Y + o.f[2] * Z]; };
    const pc = keep(d, far(c, 1)), pd = keep(c, far(d, -1)), P = face < 3 && face >= 0 ? pd : face < 6 ? pc : [(pc[0] + pd[0]) / 2, (pc[1] + pd[1]) / 2, (pc[2] + pd[2]) / 2], ax = P[0] - c.x, ay = P[1] - c.y, az = P[2] - c.z, bx = P[0] - d.x, by = P[1] - d.y, bz = P[2] - d.z;
    // the shunt first: it goes by how fast they were going
    if (this.phase === 'play' || this.phase === 'goal') for (const [a, o, x, y, z] of [[c, d, ax, ay, az], [d, c, bx, by, bz]]) {
      if (a.who === o.slot && this.t - a.wt < 0.25) continue; const X = o.x - a.x, Y = o.y - a.y, Z = o.z - a.z, l = hyp(X, Y, Z) || 1, v = hyp(a.vx, a.vy, a.vz), to = (a.vx * X + a.vy * Y + a.vz * Z) / l; if (to <= 0 || v < 0.01 || x * a.f[0] + y * a.f[1] + z * a.f[2] < 0.645) continue; const ux = a.vx / v, uy = a.vy / v, uz = a.vz / v; if (to <= o.vx * ux + o.vy * uy + o.vz * uz) continue; a.who = o.slot; a.wt = this.t;
      const W = a.ef === 7 ? 2 : this.R.wreck, foe = a.side !== o.side; if (this.phase === 'play' && (foe || W === 3) && o.ef !== 7 && (W === 1 ? a.sup : W > 1 && v > 3 && (W === 2 || a.sup || foe))) { if (this.ghost) continue; o.out = this.R.back; if (this.ball.st === o.slot) this.ball.st = -1; if (foe) { a.st.demos++; a.st.points += POINTS.demo; } this.say('demo', { slot: o.slot, by: a.slot, x: o.x, y: o.y, z: o.z }); return; }
      const k = on(o.on ? SHUNT : LOOSE, to) * this.R.shunt, up = on(HOIST, to) * this.R.shunt, g = o.on ? o.u : [0, 1, 0]; o.kx += ux * k + g[0] * up; o.ky += uy * k + g[1] * up; o.kz += uz * k + g[2] * up; if (to > 5) this.say('bump', { slot: a.slot, on: o.slot, v: to });
    }
    let vx = d.vx + d.wy * bz - d.wz * by - c.vx - c.wy * az + c.wz * ay, vy = d.vy + d.wz * bx - d.wx * bz - c.vy - c.wz * ax + c.wx * az, vz = d.vz + d.wx * by - d.wy * bx - c.vz - c.wx * ay + c.wy * ax; const v = vx * nx + vy * ny + vz * nz;
    if (v < 0) { const j = -v * (v < -0.2 ? 1.1 : 1) / (give(c, ax, ay, az, nx, ny, nz) + give(d, bx, by, bz, nx, ny, nz)); vx -= nx * v; vy -= ny * v; vz -= nz * v; const s = hyp(vx, vy, vz) || 1, g = min(0.09 * j, s / 4) / s, jx = nx * j - vx * g, jy = ny * j - vy * g, jz = nz * j - vz * g; shove(c, -jx, -jy, -jz, ax, ay, az); shove(d, jx, jy, jz, bx, by, bz); }
    const m = max(0, deep - 0.005) * 0.4; c.x -= nx * m; c.y -= ny * m; c.z -= nz * m; d.x += nx * m; d.y += ny * m; d.z += nz * m;
  }

  // ---- all of it as bytes, and back: what a room's host tells everybody
  snap() {
    const A = this.buf || (this.buf = new DataView(new ArrayBuffer(SNAP))); let p = 0; const i8 = (v) => { A.setInt8(p, clamp(Math.round(v), -127, 127)); p++; }, u8 = (v) => { A.setUint8(p, clamp(Math.round(v), 0, 255)); p++; }, i16 = (v, k) => { A.setInt16(p, clamp(Math.round(v * k), -32767, 32767)); p += 2; }, u32 = (v) => { A.setUint32(p, v >>> 0); p += 4; }, q4 = (q) => { for (const v of q) i16(v, 32000); };
    u32(this.s); u32(this.n); u8(PHASES.indexOf(this.phase)); i16(min(this.pt, 300), 100); i16(this.clock, 50); u8(this.score[0]); u8(this.score[1]); u8((this.gold ? 1 : 0)); i8(this.by); i8(this.mate); const b = this.ball; i8(b.last); i8(b.was); i8(b.shot);
    i16(b.x, 500); i16(b.y, 500); i16(b.z, 500); i16(b.vx, 500); i16(b.vy, 500); i16(b.vz, 500); i16(b.wx, 1000); i16(b.wy, 1000); i16(b.wz, 1000); q4(b.q); for (const d of this.pads) u8(d.t * 25);
    for (const c of this.cars) { if (!c) { u8(255); continue; } u8((c.on ? 1 : 0) | (c.dj ? 2 : 0) | (c.lj ? 4 : 0) | (c.sup ? 8 : 0) | (c.burn ? 16 : 0) | (c.flip >= 0 ? 32 : 0) | (c.hop ? 64 : 0)); u8((c.up ? 1 : 0) | (c.flipped ? 2 : 0) | (c.rs > 0 ? 4 : 0) | (c.touch ? 8 : 0)); u8(c.out * 30); i16(c.boost, 300); u8(min(c.jt, 5) * 50); u8(min(c.air, 5) * 50); u8(min(c.aj, 2.5) * 100); u8(min(c.ft, 2.5) * 100); u8(c.hb * 250); u8(c.rt * 500); u8(min(c.st1, 1) * 250); i8(c.fx * 120); i8(c.fy * 120); i8(c.steer * 120); i16(c.x, 520); i16(c.y, 700); i16(c.z, 520); i16(c.vx, 1000); i16(c.vy, 1000); i16(c.vz, 1000); q4(c.q); i16(c.wx, 2500); i16(c.wy, 2500); i16(c.wz, 2500); }
    if (this.R.heat || this.R.power) { i8(b.heat); u8(b.hv * 5); i8(b.hx * 12); u8(b.hy * 40); u8(b.ice * 40); i8(b.st); for (const c of this.cars) if (c) { u8(c.pw); u8(c.nx * 20); u8(c.ef); u8(c.et * 25); } }      // (only where there's any of it)
    return new Uint8Array(A.buffer, 0, p);
  }
  load(u) {
    if (!u || u.length < 60) return false; const A = new DataView(u.buffer, u.byteOffset, u.length); let p = 0; const i8 = () => A.getInt8(p++), u8 = () => A.getUint8(p++), i16 = (k) => { const v = A.getInt16(p) / k; p += 2; return v; }, u32 = () => { const v = A.getUint32(p); p += 4; return v; }, q4 = (q) => { for (let i = 0; i < 4; i++) q[i] = i16(32000); const l = hyp(hyp(q[0], q[1], q[2]), q[3]) || 1; for (let i = 0; i < 4; i++) q[i] /= l; if (l < 0.5) { q[0] = q[1] = q[2] = 0; q[3] = 1; } };
    try {
      this.s = u32(); this.n = u32(); this.phase = PHASES[u8()] || 'play'; this.pt = i16(100); this.clock = i16(50); this.score[0] = u8(); this.score[1] = u8(); this.gold = !!(u8() & 1); this.by = i8(); this.mate = i8(); const b = this.ball; b.last = i8(); b.was = i8(); b.shot = i8();
      b.x = i16(500); b.y = i16(500); b.z = i16(500); b.vx = i16(500); b.vy = i16(500); b.vz = i16(500); b.wx = i16(1000); b.wy = i16(1000); b.wz = i16(1000); q4(b.q); for (const d of this.pads) d.t = u8() / 25;
      for (let s = 0; s < 10; s++) { const k = u8(); let c = this.cars[s]; if (k === 255) { continue; } if (!c) c = this.cars[s] = this.make('ronnie', s < SEATS ? 0 : 1, s); const g = u8(); c.on = !!(k & 1); c.dj = k & 2 ? 1 : 0; c.lj = !!(k & 4); c.sup = !!(k & 8); c.burn = !!(k & 16); c.hop = !!(k & 64); c.up = !!(g & 1); c.flipped = !!(g & 2); c.rs = g & 4 ? 1 : -1; c.touch = g & 8 ? 1 : 0; c.out = u8() / 30; c.boost = i16(300); c.jt = u8() / 50; c.air = u8() / 50; c.aj = u8() / 100; c.ft = u8() / 100; c.flip = k & 32 ? min(1, c.ft / FLIP) : -1; c.hb = u8() / 250; c.rt = u8() / 500; c.st1 = u8() / 250; c.fx = i8() / 120; c.fy = i8() / 120; c.steer = i8() / 120; c.kx = c.ky = c.kz = 0; c.x = i16(520); c.y = i16(700); c.z = i16(520); c.vx = i16(1000); c.vy = i16(1000); c.vz = i16(1000); q4(c.q); c.wx = i16(2500); c.wy = i16(2500); c.wz = i16(2500); axes(c); }
      if ((this.R.heat || this.R.power) && p < u.length) { b.heat = sign(i8()); b.hv = u8() / 5; b.hx = i8() / 12; b.hy = u8() / 40; b.ice = u8() / 40; b.st = i8(); for (const c of this.cars) if (c && p < u.length) { c.pw = u8(); c.nx = u8() / 20; c.ef = u8(); c.et = u8() / 25; } }
    } catch (e) { return false; } this.fresh = true; return true;
  }
}
