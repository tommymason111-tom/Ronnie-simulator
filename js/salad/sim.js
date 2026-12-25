// ROCKET SALAD: THE MATCH (docs/salad.md has the contract). The bowl, the tomato, ten cars, boost, goals, the clock. Plain JavaScript: no three.js, no
// page, no clock of its own, its own random numbers: it runs in Node (tests/saladsim.test.mjs). Metres and seconds, y up; x across, z along. Side 0
// attacks -z, side 1 +z. A car's own axes: +z its nose, +y its roof, -x its right. The bots are js/salad/bots.js
import { PADS, STARTS, BACKS, LEVELS, OPTS, POINTS } from './data.js';
import { drive } from './bots.js';
// W, L: half the width and length; H: how high; K: where the corners are cut off; R, RT: how round it is where the wall meets the floor, and the roof; RV: round the
// corners. GW, GH, GD: half a goal's width, its height, its depth. BR: the tomato's radius
export const BOWL = { W: 32, L: 41, H: 16, K: 63, R: 3, RT: 3, RV: 4, GW: 7.4, GH: 5.4, GD: 4.8, BR: 1.05, DT: 1 / 60 };
const { W, L, H, K, R, RT, RV, GW, GH, GD, BR, DT } = BOWL, h = DT / 2, { abs, min, max, sqrt, sin, cos, PI, exp, sign } = Math, SQ = Math.SQRT1_2;
// a car: how long, wide and high it is (halves, m), and how high its middle rides
export const CAR = { LX: 0.44, LY: 0.2, LZ: 0.62, UP: 0.2, FWD: 0.12, RIDE: 0.19 };
// how it drives (m/s, m/s²): TOP flat out on boost, GO without it; SUP from here it's flat out enough to write somebody off
export const DRIVE = { TOP: 20.5, GO: 13, SUP: 19, PUSH: 15, COAST: 4.5, BRAKE: 32, BOOST: 9.6, AIR: 10, G: 6.5, BURN: 33.3, JUMP: 3.1, HOLD: 14.5, HELD: 0.2, SPIN: 5.5, FLIP: 0.62 };
const { TOP, GO, SUP, PUSH, COAST, BRAKE, BOOST, AIR, G, BURN, JUMP, HOLD, HELD, SPIN, FLIP } = DRIVE;
export const SEATS = 5, PHASES = ['count', 'play', 'goal', 'full'];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = (a, b, c = 0) => sqrt(a * a + b * b + c * c), num = (v) => (typeof v === 'number' && v === v ? v : 0);

// ---------------------------------------------------------------- the bowl
// two walls met in a curve (r): under 0 inside both
const met = (a, b, r) => { const p = a + r, q = b + r; return (p > 0 && q > 0 ? sqrt(p * p + q * q) : max(p, q)) - r; };
// how far a spot is from the nearest bit of the bowl: positive in it. The goals are holes in the end walls, and the curve along the bottom flattens out by them, so
// the ball rolls straight in
export function room(x, y, z) {
  const ax = abs(x), az = abs(z), w = az - L, f = max(ax - GW, y - GH), end = w <= 0 && f <= 0 ? -sqrt(w * w + f * f) : min(w, f);      // (the end wall, with a hole in it: its edge is the posts and the bar)
  const o = met(met(ax - W, (ax + az - K) * SQ, RV), max(end, w - GD), RV), t = met(o, y - H, RT);
  let r = R; if (az > L - 7) { const k = clamp((az - L + 7) / 3.5, 0, 1), s = clamp((ax - GW - 0.2) / 3.2, 0, 1); r = R * (1 - k * (1 - s * s * (3 - 2 * s))); }
  return -met(t, -y, r);
}
// the way in from there
const E = 0.02;
export function out(x, y, z, n) { const a = room(x + E, y, z) - room(x - E, y, z), b = room(x, y + E, z) - room(x, y - E, z), c = room(x, y, z + E) - room(x, y, z - E), l = sqrt(a * a + b * b + c * c) || 1; n[0] = a / l; n[1] = b / l; n[2] = c / l; return n; }

// ---------------------------------------------------------------- turning things (quaternions: x, y, z, w)
const spin = (o, x, y, z, dt) => { const q = o.q, a = x * dt / 2, b = y * dt / 2, c = z * dt / 2, [i, j, k, w] = q; q[0] = i + a * w + b * k - c * j; q[1] = j + b * w + c * i - a * k; q[2] = k + c * w + a * j - b * i; q[3] = w - a * i - b * j - c * k; const l = 1 / sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; };
// a car's nose, roof and left, from its quaternion: c.f, c.u, c.r
export const axes = (c) => { const [x, y, z, w] = c.q, f = c.f, u = c.u, r = c.r; r[0] = 1 - 2 * (y * y + z * z); r[1] = 2 * (x * y + z * w); r[2] = 2 * (x * z - y * w); u[0] = 2 * (x * y - z * w); u[1] = 1 - 2 * (x * x + z * z); u[2] = 2 * (y * z + x * w); f[0] = 2 * (x * z + y * w); f[1] = 2 * (y * z - x * w); f[2] = 1 - 2 * (x * x + y * y); };
const yaw = (q, a) => { q[0] = 0; q[1] = sin(a / 2); q[2] = 0; q[3] = cos(a / 2); };

// how tight it turns, one over the radius (m): tight when it's slow, wide when it's quick
const bend = (v) => { v /= 0.88; return v < 5 ? 0.69 - 0.0584 * v : v < 10 ? 0.561 - 0.0326 * v : v < 15 ? 0.43 - 0.0195 * v : v < 17.5 ? 0.3025 - 0.011 * v : 0.18 - 0.004 * v; };
// how much harder a hit sends it than two lumps meeting would: more for a tap than a wallop
const kick = (v) => (v < 5 ? 0.65 : v < 23 ? 0.65 - 0.1 * (v - 5) / 18 : v < 46 ? 0.55 - 0.25 * (v - 23) / 23 : 0.3);

export const SNAP = 24 + 4 + 40 + 10 * 38;      // (the most a match is, bytes)
const N = [0, 0, 0];

export class Match {
  constructor({ seed = 1, sides = [['ronnie'], ['tommy']], opts = {} } = {}) {
    this.opts = { ...OPTS, ...opts }; this.s = (seed >>> 0) || 1; this.t = 0; this.n = 0; this.events = []; this.score = [0, 0]; this.clock = this.opts.mins * 60; this.gold = false; this.phase = 'count'; this.pt = 0; this.ghost = false;      // (ghost: a joiner's own copy: it never decides a goal)
    this.level = [0, 1].map(s => LEVELS[(opts.levels || [])[s] ?? this.opts.level] || LEVELS[1]);
    this.ball = { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, q: [0, 0, 0, 1], last: -1, was: -1, lt: 9, shot: -1 };
    this.cars = []; for (let i = 0; i < SEATS * 2; i++) { const s = i < SEATS ? 0 : 1, id = (sides[s] || [])[i % SEATS]; this.cars.push(id ? this.make(id, s, i) : null); }
    this.pads = PADS.map(([x, z, big]) => ({ x, z, big, t: 0 })); this.path = new Float32Array(81 * 3); this.pn = 0; this.by = -1; this.mate = -1; this.line(); this.plot();
  }
  make(id, side, slot) { return { id, side, slot, x: 0, y: CAR.RIDE, z: 0, vx: 0, vy: 0, vz: 0, q: [0, 0, 0, 1], wx: 0, wy: 0, wz: 0, f: [0, 0, 1], u: [0, 1, 0], r: [1, 0, 0], boost: 33, on: true, jt: 9, dj: 1, hj: false, flip: -1, fx: 0, fy: 0, sup: false, out: 0, burn: false, slip: 0, steer: 0, air: 0, hit: 9, human: false, n: [0, 1, 0], bot: null, st: { goals: 0, assists: 0, saves: 0, shots: 0, touches: 0, demos: 0, points: 0 } }; }
  rnd() { let t = this.s = (this.s + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  say(k, o) { this.events.push(o ? { k, ...o } : { k }); }
  way(side) { return side ? 1 : -1; }      // (which way they're going, along z)
  // somebody sits in, or gets out: the seat's a bot's, or empty
  seat(slot, id) { const c = this.cars[slot]; if (!id) { this.cars[slot] = null; return; } if (c) { c.id = id; return; } this.cars[slot] = this.make(id, slot < SEATS ? 0 : 1, slot); this.place(this.cars[slot], 4); }

  // ---- a kick-off: everybody in their places, the same ones for both sides, picked by the match's own dice
  place(c, i, back) { const [x, z] = back ? BACKS[i % BACKS.length] : STARTS[i % STARTS.length], s = c.side ? -1 : 1, X = x * s, Z = z * s; c.x = X; c.z = Z; c.y = CAR.RIDE; c.vx = c.vy = c.vz = c.wx = c.wy = c.wz = 0; yaw(c.q, back ? (s > 0 ? PI : 0) : Math.atan2(-X, -Z)); axes(c); c.on = true; c.jt = 9; c.dj = 1; c.flip = -1; c.out = 0; c.burn = false; c.slip = 0; c.sup = false; c.boost = 33; c.air = 0; c.hit = 9; c.n[0] = 0; c.n[1] = 1; c.n[2] = 0; c.bot = null; }
  line() {
    const b = this.ball; b.x = b.z = b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; b.y = BR; b.last = b.was = b.shot = -1; b.lt = 9; for (const p of this.pads) p.t = 0;
    const k = Math.floor(this.rnd() * 5), at = [0, 1, 2, 3, 4].map(i => (i + k) % 5).sort((p, q) => (p < 2 ? 0 : 1) - (q < 2 ? 0 : 1)); for (let s = 0; s < 2; s++) { let i = 0; for (let j = 0; j < SEATS; j++) { const c = this.cars[s * SEATS + j]; if (c) this.place(c, at[i++]); } }
    this.phase = 'count'; this.pt = 0; this.say('count');
  }

  step(inputs) {
    this.events.length = 0; this.t += DT; this.pt += DT; this.n++; const play = this.phase === 'play';
    if (this.phase === 'count') { if (this.pt >= 3) { this.phase = 'play'; this.pt = 0; this.say('go'); } } else if (this.phase === 'goal') { if (this.pt >= this.opts.goalT) this.line(); } else if (play && this.clock > 0 && !this.gold) this.clock = max(0, this.clock - DT);
    for (const c of this.cars) if (c) { c.human = !!(inputs && inputs.has(c.slot)); }
    if (play || this.phase === 'goal') { for (const p of this.pads) if (p.t > 0) p.t = max(0, p.t - DT); if (this.n % 3 === 0 || this.fresh) { this.plot(); this.fresh = false; } for (const c of this.cars) if (c) { if (c.out > 0) { c.out -= DT; if (c.out <= 0) { this.place(c, this.n, true); this.say('back', { slot: c.slot }); } continue; } this.feet(c, c.human ? inputs.get(c.slot) : drive(this, c)); } for (let i = 0; i < 2; i++) this.go(); }
    if (this.phase === 'play') this.end(); return this.events;
  }
  // the time's up: it ends when the tomato next touches the floor, unless it's level
  end() { if (this.clock > 0 || this.gold || this.ghost) return; if (this.ball.y > BR + 0.12) return; if (this.score[0] === this.score[1] && this.opts.gold) { this.gold = true; this.say('gold'); } else { this.phase = 'full'; this.pt = 0; this.say('full'); } }

  // ---- what somebody's pressing, put into the car: jumps and flips are decided here, the pushing in go()
  feet(c, I) {
    const i = c.I || (c.I = { x: 0, y: 0, gas: 0, boost: 0, jump: 0, slide: 0 }); i.x = clamp(num(I && I.x), -1, 1); i.y = clamp(num(I && I.y), -1, 1); i.gas = clamp(num(I && I.gas), -1, 1); i.boost = I && I.boost ? 1 : 0; i.slide = I && I.slide ? 1 : 0; i.jump = I && I.jump ? 1 : 0;
    const now = i.jump && !c.hj; c.hj = !!i.jump; c.jt += DT; c.hit += DT; c.steer += (i.x - c.steer) * 0.25; if (c.flip >= 0) { c.flip += DT / FLIP; if (c.flip >= 1) { c.flip = -1; c.wx *= 0.2; c.wy *= 0.2; c.wz *= 0.2; } }
    if (!now) return; const u = c.u;
    if (c.on) { c.on = false; c.jt = 0; c.dj = 1; c.vx += c.n[0] * JUMP; c.vy += c.n[1] * JUMP; c.vz += c.n[2] * JUMP; const k = 0.06; c.x += c.n[0] * k; c.y += c.n[1] * k; c.z += c.n[2] * k; c.air = 0.02; this.say('jump', { slot: c.slot }); return; }
    if (!c.dj || c.flip >= 0) return; c.dj = 0; const m = hyp(i.x, i.y);
    if (m < 0.4) { c.vx += u[0] * JUMP; c.vy += u[1] * JUMP; c.vz += u[2] * JUMP; c.jt = 9; this.say('jump', { slot: c.slot, two: 1 }); return; }
    // a flip: that way along the ground from where its nose is, whatever way up it is
    const l = hyp(c.f[0], c.f[2]) || 1, fx = c.f[0] / l, fz = c.f[2] / l, a = i.y / m, s = i.x / m, v = hyp(c.vx, c.vz), q = min(1, v / TOP), F = a >= 0 ? a * 5.2 : a * 5.4 * (1 + 0.9 * q), S = s * 5 * (1 + 0.5 * q);
    c.vx += fx * F - fz * S; c.vz += fz * F + fx * S; c.flip = 0; c.fx = s; c.fy = a; c.jt = 9; this.fast(c); this.say('flip', { slot: c.slot });
  }
  fast(c) { const v = hyp(c.vx, c.vy, c.vz); if (v > TOP) { const k = TOP / v; c.vx *= k; c.vy *= k; c.vz *= k; } }

  // ---- half a step: 120 a second
  go() {
    const b = this.ball; for (const c of this.cars) if (c && c.out <= 0) this.wheels(c);
    this.roll(b, h); for (let i = 0; i < 10; i++) { const c = this.cars[i]; if (!c || c.out > 0) continue; if (this.phase !== 'full') this.hit(c); for (let j = i + 1; j < 10; j++) { const d = this.cars[j]; if (d && d.out <= 0) this.bump(c, d); } }
    if (this.phase === 'play' && !this.ghost && abs(b.z) > L + BR) this.goal(b.z < 0 ? 0 : 1);
  }
  wheels(c) {
    const i = c.I, f = c.f, u = c.u, r = c.r; axes(c); let d = room(c.x, c.y, c.z); out(c.x, c.y, c.z, N); const nx = N[0], ny = N[1], nz = N[2], up = u[0] * nx + u[1] * ny + u[2] * nz, was = c.on, sp = hyp(c.vx, c.vy, c.vz);
    // its wheels are on something: near enough, and the right way up for it. (Just after a jump they're not, whatever's near)
    c.on = (c.jt > 0.12) && d < CAR.RIDE + (was ? 0.16 : 0.05) && up > (was ? 0.4 : 0.55) && !(ny < 0.2 && sp < (ny < -0.3 ? 9 : 2.4));
    if (c.on) {
      let v = c.vx * nx + c.vy * ny + c.vz * nz; if (!was) { if (c.air > 0.25) this.say('land', { slot: c.slot, v: -v }); c.flip = -1; c.dj = 1; }
      // held to it: in to where it rides, and going along it, not into it. (Up a curve it keeps its speed)
      const e = (CAR.RIDE - d) * (d < CAR.RIDE ? 0.5 : 0.25); c.x += nx * e; c.y += ny * e; c.z += nz * e; const tx = c.vx - nx * v, ty = c.vy - ny * v, tz = c.vz - nz * v, t = hyp(tx, ty, tz), k = was && v < 0 && t > 1 && -v < t * 0.5 ? min(1.02, sp / t) : 1; c.vx = tx * k; c.vy = ty * k; c.vz = tz * k;
      this.lean(c, nx, ny, nz, 1 - exp(-h * 22)); c.n[0] = nx; c.n[1] = ny; c.n[2] = nz; c.air = 0;
      // the engine, the brakes, the boost
      const vf = c.vx * f[0] + c.vy * f[1] + c.vz * f[2], vl = c.vx * r[0] + c.vy * r[1] + c.vz * r[2], burn = i.boost && c.boost > 0; let a = 0; const gas = burn ? 1 : i.gas;
      if (gas && vf * gas < -0.3) a = BRAKE * sign(gas); else if (gas) { const s = abs(vf); if (s < GO) a = gas * (s < GO * 0.98 ? PUSH * (1 - 0.9 * s / GO) : 1); } else a = -clamp(vf / h, -COAST, COAST); if (burn) { a += BOOST; c.boost = max(0, c.boost - BURN * h); } c.burn = burn; if (abs(vf) > GO && !burn && gas) a -= sign(vf) * 0.4;
      const g = i.slide ? 1.7 : 15 - 5 * min(1, abs(vf) / TOP), sl = vl * (1 - exp(-h * g)); c.vx += f[0] * a * h - r[0] * sl; c.vy += f[1] * a * h - r[1] * sl; c.vz += f[2] * a * h - r[2] * sl; c.slip = abs(vl);
      // steering, and gravity along whatever it's on
      const w = -i.x * bend(abs(vf)) * vf * (i.slide ? 1.55 : 1), now = c.wx * u[0] + c.wy * u[1] + c.wz * u[2], y = now + (w - now) * (1 - exp(-h * (i.slide ? 9 : 16))); c.wx = u[0] * y; c.wy = u[1] * y; c.wz = u[2] * y;
      if (ny < 0.95) { const g = G * 0.8 * h; c.vx += g * ny * nx; c.vy -= g * (1 - ny * ny); c.vz += g * ny * nz; }
    } else {
      c.air += h; const burn = i.boost && c.boost > 0; c.burn = burn; if (burn) { c.boost = max(0, c.boost - BURN * h); c.vx += f[0] * AIR * h; c.vy += f[1] * AIR * h; c.vz += f[2] * AIR * h; } else if (i.gas) { c.vx += f[0] * i.gas * 0.7 * h; c.vz += f[2] * i.gas * 0.7 * h; }
      if (i.jump && c.jt < HELD) { c.vx += u[0] * HOLD * h; c.vy += u[1] * HOLD * h; c.vz += u[2] * HOLD * h; } if (c.jt > 1.45 && c.jt < 8) c.dj = 0;      // (a second jump's good for a bit over a second after the first; driven off something, for as long as you're up)
      c.vy -= G * h; c.slip = 0;
      if (c.flip >= 0) { const w = 2 * PI / FLIP; c.wx = (r[0] * c.fy + f[0] * c.fx) * w; c.wy = (r[1] * c.fy + f[1] * c.fx) * w; c.wz = (r[2] * c.fy + f[2] * c.fx) * w; if (c.flip > 0.2 && c.flip < 0.42) c.vy *= 0.9; else if (c.flip <= 0.2 && c.vy < 0) c.vy *= 0.9; }
      else {      // in the air: the stick up and its nose goes down, sideways and it turns (or rolls, sliding). Nothing pressed, it puts itself the right way up for what's under it
        const near = d < 1.1 ? clamp((d - 0.35) / 0.75, 0, 1) : 1, p = i.y * near, y = i.slide ? 0 : -i.x * near, o = i.slide ? i.x * near : 0;      // (about to land, the stick lets go: it comes down on its wheels)
        const wp = c.wx * r[0] + c.wy * r[1] + c.wz * r[2], wy = c.wx * u[0] + c.wy * u[1] + c.wz * u[2], wr = c.wx * f[0] + c.wy * f[1] + c.wz * f[2]; let P = wp + (p * 12.5 - wp * 2.8 * (1 - abs(p) * 0.8)) * h, Y = wy + (y * 9.1 - wy * 1.9 * (1 - abs(y) * 0.8)) * h, O = wr + (o * 38 - wr * 4.5) * h; c.wx = r[0] * P + u[0] * Y + f[0] * O; c.wy = r[1] * P + u[1] * Y + f[1] * O; c.wz = r[2] * P + u[2] * Y + f[2] * O; const w = hyp(c.wx, c.wy, c.wz); if (w > SPIN) { const k = SPIN / w; c.wx *= k; c.wy *= k; c.wz *= k; }
        if ((near < 1 && c.vx * nx + c.vy * ny + c.vz * nz < 1 || !p && !y && !o && !burn) && c.air > 0.15) { let ax = 0, ay = 1, az = 0; if (d < 4) { const k = 1 - d / 4; ax = nx * k; ay = 1 - k + ny * k; az = nz * k; const l = hyp(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; } const e = exp(-h * 5); c.wx *= e; c.wy *= e; c.wz *= e; this.lean(c, ax, ay, az, 1 - exp(-h * (d < 1.6 ? 9 : 3.5))); }
      }
      // it's come down on its nose, its side or its roof: off it goes again, and over onto its wheels
      const lo = min(0.34, CAR.LY + 0.3 * (1 - up)); d = room(c.x, c.y, c.z); if (d < lo) { const v = c.vx * nx + c.vy * ny + c.vz * nz; c.x += nx * (lo - d); c.y += ny * (lo - d); c.z += nz * (lo - d); if (v < 0) { c.vx -= nx * v * 1.12; c.vy -= ny * v * 1.12; c.vz -= nz * v * 1.12; const k = exp(-h * 1.4); c.vx *= k; c.vy *= k; c.vz *= k; } if (c.jt > 0.12) { this.lean(c, nx, ny, nz, 1 - exp(-h * 16)); const e = exp(-h * 10); c.wx *= e; c.wy *= e; c.wz *= e; if (c.flip > 0.35) c.flip = -1; } }
    }
    this.fast(c); c.x += c.vx * h; c.y += c.vy * h; c.z += c.vz * h; spin(c, c.wx, c.wy, c.wz, h); const v = hyp(c.vx, c.vy, c.vz); c.sup = c.sup ? v > SUP - 0.8 : v >= SUP; axes(c);
    if (this.phase !== 'full') { let i = 0; for (const p of this.pads) { if (p.t <= 0) { const x = c.x - p.x, z = c.z - p.z, q = p.big ? 2 : 1.45; if (c.boost < 100 && c.y < 1.65 && x * x + z * z < q * q) { c.boost = p.big ? 100 : min(100, c.boost + 12); p.t = p.big ? 10 : 4; this.say('pad', { slot: c.slot, i, big: p.big }); } } i++; } }
  }
  // tip it so its roof's this way, by k of the way there (its nose stays as near as it can to where it was)
  lean(c, nx, ny, nz, k) { const u = c.u; let ax = u[1] * nz - u[2] * ny, ay = u[2] * nx - u[0] * nz, az = u[0] * ny - u[1] * nx; const s = hyp(ax, ay, az), d = u[0] * nx + u[1] * ny + u[2] * nz; if (s < 1e-4) { if (d > 0) return; ax = c.f[0]; ay = c.f[1]; az = c.f[2]; } else { ax /= s; ay /= s; az /= s; } const a = Math.atan2(s, d) * k; spin(c, ax * a, ay * a, az * a, 1); axes(c); }

  // the tomato: it falls, it bounces, it rolls. o: anything with x, y, z, vx, vy, vz, wx, wy, wz
  roll(o, dt, quiet) {
    o.vy -= G * dt; const k = 1 - 0.0305 * dt; o.vx *= k; o.vy *= k; o.vz *= k; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const d = room(o.x, o.y, o.z);
    if (d < BR) { out(o.x, o.y, o.z, N); const nx = N[0], ny = N[1], nz = N[2]; o.x += nx * (BR - d); o.y += ny * (BR - d); o.z += nz * (BR - d); const v = o.vx * nx + o.vy * ny + o.vz * nz; if (v < 0) { const px = o.vx - nx * v, py = o.vy - ny * v, pz = o.vz - nz * v, sx = px + (ny * o.wz - nz * o.wy) * -BR * -1, sy = py + (nz * o.wx - nx * o.wz) * BR, sz = pz + (nx * o.wy - ny * o.wx) * BR; const sl = hyp(sx, sy, sz), m = sl > 1e-5 ? -min(1, 2 * -v / sl) * 0.285 : 0, back = v < -0.45 ? -v * 0.6 : 0; const ix = sx * m, iy = sy * m, iz = sz * m; o.vx = px + nx * back + ix; o.vy = py + ny * back + iy; o.vz = pz + nz * back + iz; const g = 2.5 / BR; o.wx += (iy * nz - iz * ny) * g; o.wy += (iz * nx - ix * nz) * g; o.wz += (ix * ny - iy * nx) * g; if (!quiet && v < -1.2) this.say(ny < 0.3 && abs(o.z) > L - 2.4 && abs(abs(o.x) - GW) < 1.4 ? 'post' : 'bounce', { v: -v }); } }
    const w = hyp(o.wx, o.wy, o.wz); if (w > 9) { const q = 9 / w; o.wx *= q; o.wy *= q; o.wz *= q; } if (o.q) { spin(o, o.wx, o.wy, o.wz, dt); o.lt += dt; }
  }
  // where it's going, for four seconds, if nobody gets to it: the bots go by it, and so does the ring on the floor
  plot() { const b = this.ball, o = this.po || (this.po = {}), P = this.path; o.x = b.x; o.y = b.y; o.z = b.z; o.vx = b.vx; o.vy = b.vy; o.vz = b.vz; o.wx = b.wx; o.wy = b.wy; o.wz = b.wz; P[0] = o.x; P[1] = o.y; P[2] = o.z; this.pn = 81; this.in = 0; this.inT = 9; for (let i = 1; i < 81; i++) { this.roll(o, 1 / 40, true); this.roll(o, 1 / 40, true); P[i * 3] = o.x; P[i * 3 + 1] = o.y; P[i * 3 + 2] = o.z; if (abs(o.z) > L + BR * 0.5) { this.in = o.z < 0 ? -1 : 1; this.inT = i / 20; this.pn = i + 1; for (let j = i + 1; j < 81; j++) { P[j * 3] = o.x; P[j * 3 + 1] = o.y; P[j * 3 + 2] = o.z; } break; } } }

  // a car on the tomato: the nearest bit of the car to it, and it goes the way from the car's middle through it, flatter than it was and a bit less the way the car's pointing
  hit(c) {
    const b = this.ball, f = c.f, u = c.u, r = c.r, dx = b.x - c.x, dy = b.y - c.y, dz = b.z - c.z; if (dx * dx + dy * dy + dz * dz > 4.5) return; const X = clamp(dx * r[0] + dy * r[1] + dz * r[2], -CAR.LX, CAR.LX), Y = clamp(dx * u[0] + dy * u[1] + dz * u[2], CAR.UP - CAR.LY - 0.1, CAR.UP + CAR.LY), Z = clamp(dx * f[0] + dy * f[1] + dz * f[2], CAR.FWD - CAR.LZ, CAR.FWD + CAR.LZ);
    let nx = dx - r[0] * X - u[0] * Y - f[0] * Z, ny = dy - r[1] * X - u[1] * Y - f[1] * Z, nz = dz - r[2] * X - u[2] * Y - f[2] * Z; const d = hyp(nx, ny, nz); if (d >= BR) return; if (d < 1e-4) { nx = u[0]; ny = u[1]; nz = u[2]; } else { nx /= d; ny /= d; nz /= d; }
    b.x += nx * (BR - d); b.y += ny * (BR - d); b.z += nz * (BR - d); if (b.y < BR && abs(b.z) < L) b.y = BR; const rx = c.vx - b.vx, ry = c.vy - b.vy, rz = c.vz - b.vz, vn = rx * nx + ry * ny + rz * nz; if (vn <= 0) return;
    if (c.on && c.n[1] > 0.7 && ny > 0 && b.y < 1.6) { ny *= 0.5; const l = hyp(nx, ny, nz); nx /= l; ny /= l; nz /= l; }      // (off the bonnet, along the floor: it was up in the air off every touch)
    const j = vn * 0.857; b.vx += nx * j; b.vy += ny * j; b.vz += nz * j; const q = j / 6; c.vx -= nx * q; c.vy -= ny * q * (c.on ? 0 : 1); c.vz -= nz * q;      // (it weighs a sixth of a car)
    const bx = -(ny * rz - nz * ry), by = -(nz * rx - nx * rz), bz = -(nx * ry - ny * rx); b.wx += bx * 0.25; b.wy += by * 0.25; b.wz += bz * 0.25;
    if (c.hit > 0.09) { const v = min(46, hyp(rx, ry, rz)); let kx = b.x - c.x, ky = (b.y - c.y) * (c.on ? 0.24 : 0.35), kz = b.z - c.z; const k = (kx * f[0] + ky * f[1] + kz * f[2]) * 0.35; kx -= f[0] * k; ky -= f[1] * k; kz -= f[2] * k; const l = hyp(kx, ky, kz) || 1, m = v * kick(v) / l; b.vx += kx * m; b.vy += ky * m; b.vz += kz * m; this.touched(c, v); } c.hit = 0;
    const s = hyp(b.vx, b.vy, b.vz); if (s > 46) { const k = 46 / s; b.vx *= k; b.vy *= k; b.vz *= k; } this.fresh = true;
  }
  // who's had it, and what they've done with it: a shot's one that would go in, a save's stopping one that would
  touched(c, v) {
    const b = this.ball, in0 = this.in, near = this.inT; if (b.last !== c.slot) { b.was = b.last; b.wt = b.lt; } const saved = in0 && in0 === -this.way(c.side) && near < 2.2 && this.phase === 'play'; b.last = c.slot; b.lt = 0; c.st.touches++; this.say('touch', { slot: c.slot, v }); this.plot(); if (this.phase !== 'play') return;
    if (saved && this.in !== in0) { if (b.shot >= 0 || near < 1.5) { c.st.saves++; c.st.points += POINTS.save; this.say('save', { slot: c.slot }); } b.shot = -1; }
    if (this.in && this.in === this.way(c.side) && b.shot !== c.slot) { b.shot = c.slot; c.st.shots++; c.st.points += POINTS.shot; this.say('shot', { slot: c.slot, v }); } else if (!this.in) b.shot = -1;
  }
  goal(side) {
    const b = this.ball, mine = (s) => s >= 0 && this.cars[s] && this.cars[s].side === side; let by = mine(b.last) ? b.last : mine(b.was) ? b.was : -1; const mate = by === b.last && mine(b.was) && b.was !== by && b.wt < 5 ? b.was : -1; this.score[side]++; if (by >= 0) { const s = this.cars[by].st; s.goals++; s.points += POINTS.goal; } if (mate >= 0) { const s = this.cars[mate].st; s.assists++; s.points += POINTS.assist; }
    this.by = by; this.mate = mate; this.phase = 'goal'; this.pt = 0; this.say('goal', { side, slot: by, mate, v: hyp(b.vx, b.vy, b.vz), own: b.last >= 0 && !mine(b.last) ? b.last : -1, x: b.x, y: b.y, z: b.z });
    for (const c of this.cars) if (c && c.out <= 0) { const dx = c.x - b.x, dy = c.y - b.y + 1, dz = c.z - b.z, d = hyp(dx, dy, dz) || 1, k = max(0, 1 - d / 26) * 19; if (k > 0) { c.vx += dx / d * k; c.vy += dy / d * k + k * 0.35; c.vz += dz / d * k; c.on = false; c.jt = 0; c.wx += (this.rnd() - 0.5) * 6; c.wz += (this.rnd() - 0.5) * 6; } }
    if (this.gold || (this.clock <= 0 && this.score[0] !== this.score[1])) { this.phase = 'full'; this.say('full'); } b.x = 0; b.y = -40; b.z = 0; b.vx = b.vy = b.vz = 0;      // (it's all over the net: gone till the next kick-off)
  }

  // two cars: shoved apart; and flat out into one of theirs, that one's a write-off
  bump(c, d) {
    const dx = d.x - c.x, dy = d.y - c.y, dz = d.z - c.z, e = dx * dx + dy * dy + dz * dz; if (e > 3) return;
    let nx = 0, ny = 0, nz = 0, over = 0; for (let i = -1; i < 2; i += 2) for (let j = -1; j < 2; j += 2) { const x = dx + d.f[0] * (0.12 + j * 0.3) - c.f[0] * (0.12 + i * 0.3), y = dy + d.f[1] * (0.12 + j * 0.3) - c.f[1] * (0.12 + i * 0.3), z = dz + d.f[2] * (0.12 + j * 0.3) - c.f[2] * (0.12 + i * 0.3), l = hyp(x, y, z) || 1e-3, o = 0.84 - l; if (o > over) { over = o; nx = x / l; ny = y / l; nz = z / l; } } if (over <= 0) return;
    const v = (c.vx - d.vx) * nx + (c.vy - d.vy) * ny + (c.vz - d.vz) * nz, m = over / 2; c.x -= nx * m; c.y = max(CAR.RIDE * 0.6, c.y - ny * m); c.z -= nz * m; d.x += nx * m; d.y = max(CAR.RIDE * 0.6, d.y + ny * m); d.z += nz * m; if (v <= 0) return;
    for (const [a, o, s] of [[c, d, 1], [d, c, -1]]) if (a.sup && a.side !== o.side && !this.ghost && this.phase === 'play' && (a.vx * nx + a.vy * ny + a.vz * nz) * s > SUP * 0.55 && (a.f[0] * nx + a.f[1] * ny + a.f[2] * nz) * s > 0.6) { o.out = 3; a.st.demos++; a.st.points += POINTS.demo; this.say('demo', { slot: o.slot, by: a.slot, x: o.x, y: o.y, z: o.z }); return; }
    const j = v * 0.62; c.vx -= nx * j; c.vy -= ny * j; c.vz -= nz * j; d.vx += nx * j; d.vy += ny * j; d.vz += nz * j; if (v > 5) { d.vy += v * 0.12; if (!c.bt || this.t - c.bt > 0.4) { c.bt = this.t; this.say('bump', { slot: c.slot, on: d.slot, v }); } }
  }

  // ---- all of it as bytes, and back: what a room's host tells everybody
  snap() {
    const A = this.buf || (this.buf = new DataView(new ArrayBuffer(SNAP))); let p = 0; const i8 = (v) => { A.setInt8(p, clamp(Math.round(v), -127, 127)); p++; }, u8 = (v) => { A.setUint8(p, clamp(Math.round(v), 0, 255)); p++; }, i16 = (v, k) => { A.setInt16(p, clamp(Math.round(v * k), -32767, 32767)); p += 2; }, u32 = (v) => { A.setUint32(p, v >>> 0); p += 4; }, q4 = (q) => { for (const v of q) i16(v, 32000); };
    u32(this.s); u32(this.n); u8(PHASES.indexOf(this.phase)); i16(min(this.pt, 300), 100); i16(this.clock, 50); u8(this.score[0]); u8(this.score[1]); u8((this.gold ? 1 : 0)); i8(this.by); i8(this.mate); const b = this.ball; i8(b.last); i8(b.was); i8(b.shot);
    i16(b.x, 500); i16(b.y, 500); i16(b.z, 500); i16(b.vx, 500); i16(b.vy, 500); i16(b.vz, 500); i16(b.wx, 1000); i16(b.wy, 1000); i16(b.wz, 1000); q4(b.q); for (const d of this.pads) u8(d.t * 25);
    for (const c of this.cars) { if (!c) { u8(255); continue; } u8((c.on ? 1 : 0) | (c.dj ? 2 : 0) | (c.hj ? 4 : 0) | (c.sup ? 8 : 0) | (c.burn ? 16 : 0) | (c.flip >= 0 ? 32 : 0)); u8(c.out * 80); u8(c.boost * 2.5); u8(min(c.jt, 5) * 50); u8(min(c.air, 5) * 50); u8(max(0, c.flip) * 250); i8(c.fx * 120); i8(c.fy * 120); i16(c.x, 700); i16(c.y, 700); i16(c.z, 700); i16(c.vx, 1000); i16(c.vy, 1000); i16(c.vz, 1000); q4(c.q); i16(c.wx, 2500); i16(c.wy, 2500); i16(c.wz, 2500); }
    return new Uint8Array(A.buffer, 0, p);
  }
  load(u) {
    if (!u || u.length < 60) return false; const A = new DataView(u.buffer, u.byteOffset, u.length); let p = 0; const i8 = () => A.getInt8(p++), u8 = () => A.getUint8(p++), i16 = (k) => { const v = A.getInt16(p) / k; p += 2; return v; }, u32 = () => { const v = A.getUint32(p); p += 4; return v; }, q4 = (q) => { for (let i = 0; i < 4; i++) q[i] = i16(32000); const l = hyp(hyp(q[0], q[1], q[2]), q[3]) || 1; for (let i = 0; i < 4; i++) q[i] /= l; if (l < 0.5) { q[0] = q[1] = q[2] = 0; q[3] = 1; } };
    try {
      this.s = u32(); this.n = u32(); this.phase = PHASES[u8()] || 'play'; this.pt = i16(100); this.clock = i16(50); this.score[0] = u8(); this.score[1] = u8(); this.gold = !!(u8() & 1); this.by = i8(); this.mate = i8(); const b = this.ball; b.last = i8(); b.was = i8(); b.shot = i8();
      b.x = i16(500); b.y = i16(500); b.z = i16(500); b.vx = i16(500); b.vy = i16(500); b.vz = i16(500); b.wx = i16(1000); b.wy = i16(1000); b.wz = i16(1000); q4(b.q); for (const d of this.pads) d.t = u8() / 25;
      for (let s = 0; s < 10; s++) { const k = u8(); let c = this.cars[s]; if (k === 255) { continue; } if (!c) c = this.cars[s] = this.make('ronnie', s < SEATS ? 0 : 1, s); c.on = !!(k & 1); c.dj = k & 2 ? 1 : 0; c.hj = !!(k & 4); c.sup = !!(k & 8); c.burn = !!(k & 16); c.out = u8() / 80; c.boost = u8() / 2.5; c.jt = u8() / 50; c.air = u8() / 50; const fl = u8() / 250; c.flip = k & 32 ? fl : -1; c.fx = i8() / 120; c.fy = i8() / 120; c.x = i16(700); c.y = i16(700); c.z = i16(700); c.vx = i16(1000); c.vy = i16(1000); c.vz = i16(1000); q4(c.q); c.wx = i16(2500); c.wy = i16(2500); c.wz = i16(2500); axes(c); }
    } catch (e) { return false; } this.fresh = true; return true;
  }
}
