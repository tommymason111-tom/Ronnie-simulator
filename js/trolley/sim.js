// RACE A MATE: THE RACE (docs/modes/trolley.md). Cars (ROCKET LEAGUE's: cars.js), bumps, food and who's where, in steps of a sixtieth of a second. No three.js, no page: it runs in
// plain Node (tests/trolley.test.mjs). The same race runs on every phone in a room: the host's is the word (net.js), everybody else's fills in between.
//   const r = new Race({ racers: [{ id, level }], laps, seed })    racers: up to 20, level null: a person. Where they are in the list is where they start
//   r.step(inputs) -> what happened (events)                       inputs: Map of slot -> { x: -1 left to 1 right, y: -1 to 1 go, slide, use, boost }
//   r.snap() / r.load(bytes)                                       the lot of it, for the line
import { MAIN, LAP, N, PADS, SOFT, WET, AT, HIT, along, near, into, grid, pointAt, groundY, under as footing, KIND, out } from './track.js';
import { think } from './bots.js';
import { bend } from '../salad/data.js';

const { sin, cos, abs, min, max, hypot, floor, round, exp, atan2, PI, sign } = Math, TAU = PI * 2;
export const DT = 1 / 60, SEATS = 20, FILL = 8, LAPS = 3, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
// how it goes: metres and seconds. It turns as ROCKET LEAGUE's cars do (bend: tight when it's slow, wide when it's quick). top: on a shop floor (a road's nearly twice it: KIND). acc: from a standstill, acc1: nearly flat
// out. The boost: burn: how much of the tank a second, over: how much quicker it takes you, kick: how hard; start: what's in it on the grid; pay: what a second's drift puts in it, eat: what a bit of food does.
// r, long: two round ends, so it's as wide and as long as the cars are
export const GO = { top: 8.2, acc: 12, acc1: 2.4, coast: 9.5, brake: 22, back: 4.5, grip: 10, r: 0.42, long: 0.2, burn: 30, over: 0.36, kick: 11, start: 33, pay: 17, eat: 14 };
const COUNT = 3.6, LATE = 60, PAD_BACK = 3.2, SOFT_BACK = 15, BODY = GO.r + GO.long;
// ---------------------------------------------------------------- the food: what each does. n: how it's said, line: what it does
export const FOOD = [null,
  { id: 'pepper', n: 'HOT PEPPER', line: 'Off you go' }, { id: 'ketchup', n: 'KETCHUP', line: 'Squirt it behind you' }, { id: 'orange', n: 'BIG ORANGE', line: 'Bowl it at somebody' }, { id: 'fizz', n: 'SHAKEN FIZZ', line: 'Soak whoever\'s behind' },
  { id: 'baguette', n: 'BAGUETTE', line: 'Out of my way' }, { id: 'sprouts', n: 'SPROUTS', line: 'All over the floor' }, { id: 'doughnut', n: 'DOUGHNUT', line: 'Bounces the next one off' }, { id: 'energy', n: 'ENERGY DRINK', line: 'Nothing stops you' }];
export const F = { pepper: 1, ketchup: 2, orange: 3, fizz: 4, baguette: 5, sprouts: 6, doughnut: 7, energy: 8 };
// how likely each is, for somebody at the front (0) to the back (1)
const ODDS = [0, (u) => 0.9 + 0.9 * u, (u) => 1.3 - 1.1 * u, (u) => 0.8 + 0.4 * u, (u) => 1 - 0.4 * u, (u) => 0.5 + 0.7 * u, (u) => 1.1 - 0.9 * u, (u) => 1.1 - 0.5 * u, (u) => max(0, u - 0.55) * 2.8];
// where each row of food is round the lap
const PAD_S = PADS.map(([x, z]) => { let b = 0, d = 1e9; MAIN.pts.forEach((p, i) => { const e = hypot(p.x - x, p.z - z); if (e < d) { d = e; b = i; } }); return b * LAP / N; });
const dice = (seed) => { let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return f; };
const IDLE = { x: 0, y: 0, slide: 0, use: 0, boost: 0 };

export class Race {
  constructor({ racers = [], laps = LAPS, seed = 1 } = {}) {
    this.laps = laps; this.seed = seed >>> 0; this.rnd = dice(seed); this.phase = 'count'; this.t = -COUNT; this.events = []; this.ghost = false; this.n = 0; this.over = 0; this.first = 0; this.done = 0;
    this.cars = racers.slice(0, SEATS).map((r, i) => (r ? this.car(i, r) : null)); this.pads = PADS.map(() => ({ k: 0, t: 0 })); this.pads.forEach(p => { p.k = this.pick(0.5); }); this.soft = SOFT.map(() => 0); this.things = []; this.tn = 0; this.rank();
  }
  car(i, r) { const g = grid(i); return { slot: i, id: r.id, look: r.look || null, level: r.level === undefined ? null : r.level, x: g.x, z: g.z, a: g.a, vx: 0, vz: 0, w: 0, st: 0, gas: 0, sl: 0, ch: 0, pt: 0, pv: 0, sp: 0, spn: 0, wet: 0, food: 0, fk: 0, ft: 0, bo: GO.start, bn: 0, gh: 0, y: 0, vy: 0, air: 0, at: 0, on: 0, p: along(g.x, g.z, LAP - 5).s - LAP, lap: 0, lapAt: 0, best: 0, place: i + 1, fin: 0, end: 0, stuck: 0, was: 0, wrong: 0, off: 0, which: 0, bump: 0, m: null, gone: false }; }
  ev(k, o) { if (this.events.length < 80) this.events.push({ k, ...o }); }
  // how far back somebody is: 0 the front, 1 the back
  far(c) { const n = this.cars.filter(q => q && !q.fin).length; return n < 2 ? 0.5 : clamp((c.place - 1 - this.done) / (n - 1), 0, 1); }
  pick(u) { let t = 0; for (let i = 1; i < ODDS.length; i++) t += ODDS[i](u); t *= this.rnd(); for (let i = 1; i < ODDS.length; i++) if ((t -= ODDS[i](u)) <= 0) return i; return 1; }

  step(inputs) {
    const E = this.events; E.length = 0; this.n++; const t0 = this.t; this.t += DT;
    if (this.phase === 'count') { for (const s of [3, 2, 1]) if (t0 < -s && this.t >= -s) this.ev('count', { n: s }); if (this.t >= 0) { this.phase = 'run'; this.ev('go', {}); } }
    for (const c of this.cars) if (c) { let I = (inputs && inputs.get(c.slot)) || null; if (!I && (c.level !== null || c.fin || c.gone) && !this.ghost) I = think(this, c); this.drive(c, I || (this.ghost ? c.last || IDLE : IDLE)); c.last = I || c.last; }
    this.bumps(); for (const c of this.cars) if (c) this.walls(c); this.roll();
    if (this.phase !== 'count') { this.food(); for (const c of this.cars) if (c) this.track(c); }
    if (this.n % 6 === 0) this.rank(); this.ends(); return E;
  }

  // ---------------------------------------------------------------- one car, one step
  drive(c, I) {
    const s = sin(c.a), k = cos(c.a), run = this.phase !== 'count'; let f = c.vx * s + c.vz * k, l = c.vz * s - c.vx * k; const v0 = hypot(f, l), x = clamp(I.x || 0, -1, 1); let y = run ? clamp(I.y || 0, -1, 1) : 0; if (c.fin && this.ghost) y = min(y, 0.5);
    for (const q of ['pt', 'wet', 'gh', 'bump']) if (c[q] > 0) c[q] = max(0, c[q] - DT); if (c.ft > 0 && (c.ft -= DT) <= 0) { c.ft = 0; c.fk = 0; }
    c.st += clamp(x - c.st, -8 * DT, 8 * DT); c.gas = y; c.bn = 0;
    if (c.sp > 0) { c.sp = max(0, c.sp - DT); c.sl = 0; c.ch = 0; c.vx *= 1 - 1.3 * DT; c.vz *= 1 - 1.3 * DT; c.w *= 0.9; c.x += c.vx * DT; c.z += c.vz * DT; if (!c.sp) c.spn = 0; return; }
    let grip = c.wet > 0 ? 3 : GO.grip, turn = 1, keep = 0.4, top = GO.top * (c.level === null ? 1 : c.m ? c.m.k : 1) * (c.wet > 0 ? 0.8 : 1);
    // (what it's on, and up or down: grass and mud slow it, a good road and a hill down don't. In the air there's nothing to push on. A shove or an energy drink takes you through the worst of it)
    let up = 0; if (out(c.x, c.z)) { const K = KIND[c.on = c.air ? c.on : footing(c.x, c.z)], bad = K.top < 1.3; up = c.air ? 0 : clamp((groundY(c.x + s * 0.45, c.z + k * 0.45) - groundY(c.x - s * 0.45, c.z - k * 0.45)) / 0.9, -0.3, 0.3); top *= (bad && (c.pt > 0 || c.fk === F.energy) ? 1.3 : K.top) * (1 + clamp(-up * 2.6, -0.1, 0.42)); if (K.grip && c.fk !== F.energy) grip = min(grip, K.grip); } else c.on = 0;
    if (run) for (const w of this.under(c)) { grip = min(grip, w.g); turn = min(turn, w.t); keep = 0.9; }
    // (let go of everything and it stops, whatever shove was on: a slide let go of along with the stick ran you on for a second and more)
    const burn = c.bn = run && I.boost && c.bo > 0 && !c.air ? 1 : 0; if (burn) { c.bo = max(0, c.bo - GO.burn * DT); y = 1; } const off = run && !x && !y && c.level === null; if (off) c.pt = 0;
    if (c.air) { grip = 0.6; turn = min(turn, 0.45); }
    // the slide: the handbrake, held down round a bend. The back steps out and it turns tighter than it could, the tank fills as it goes, and there's a bit of a shove when it's let go of
    if (run && I.slide && !c.sl && abs(x) > 0.25 && f > 3) { c.sl = sign(x); c.ch = 0; this.ev('slide', { slot: c.slot }); }
    let w; if (c.sl) { if (!I.slide || f < 2 || y < -0.1) { if (c.ch > 0.45 && y >= 0 && !off) this.shove(c, 0.25 + 0.4 * min(1.4, c.ch), 0.2, 'push'); c.sl = 0; c.ch = 0; } else { c.ch = min(1.6, c.ch + DT * (0.8 + 0.35 * x * c.sl)); if (abs(l) > 0.5) c.bo = min(100, c.bo + GO.pay * DT); grip = min(grip, 3.6); keep = 0.93; } }
    if (c.sl) w = -c.sl * (2.15 + 1.2 * x * c.sl) * turn; else { const g = abs(f) < 1.2 && abs(y) > 0.2 ? 1.2 * (f < -0.1 ? -1 : 1) : f; w = -x * g * bend(abs(g)) * 1.06 * turn; }
    c.w += (w - c.w) * (1 - exp(-13 * DT)); c.a = wrap(c.a + c.w * DT);
    // along: up to its top speed, faster with a shove on; let go and it stops
    if (c.air) f -= f * 0.12 * DT; else if (c.pt > 0) { const t = top * (1 + c.pv); f += (f < t ? 15 : -4) * DT; if (f > t) f = max(t, f - 4 * DT); } else if (y > 0.05) { const t = top * (burn ? 1 + GO.over : 0.35 + 0.65 * min(1, y)), u = clamp(f / top, 0, 1); if (f < t) f = min(t, f + ((f < 0 ? GO.brake : GO.acc + (GO.acc1 - GO.acc) * u) + (burn ? GO.kick : 0)) * DT); else f = max(t, f - 3.6 * DT); }
    else if (y < -0.05) f = f > 0.2 ? max(0, f - GO.brake * DT) : max(-GO.back, f - 8 * DT); else f = f > 0 ? max(0, f - GO.coast * DT) : min(0, f + GO.coast * DT);
    const l1 = l * exp(-grip * DT); { const v1 = hypot(f, l1), v2 = hypot(f, l); if (keep && v1 > 0.5 && f > 0) f += (v2 - v1) * keep; } l = l1;
    if (!run) f = l = 0; const s1 = sin(c.a), k1 = cos(c.a); c.vx = f * s1 - l * k1; c.vz = f * k1 + l * s1; { const v = hypot(c.vx, c.vz), m = max(v0, top * 1.5); if (v > m) { c.vx *= m / v; c.vz *= m / v; } }
    c.x += c.vx * DT; c.z += c.vz * DT; this.rise(c);
    if (run && I.use && c.food && !c.used) this.use(c); c.used = !!I.use;
  }
  // up and down: on the ground it's as high as the ground is, till that drops away from under it quicker than it'd fall (off the end of the planks, over the top of something)
  rise(c) {
    const g = groundY(c.x, c.z); if (!out(c.x, c.z)) { c.y = g; c.vy = c.air = c.at = 0; return; }
    if (c.air) { c.vy -= 9.8 * DT; c.y += c.vy * DT; c.at += DT; if (c.y <= g) { const v = -c.vy; c.y = g; c.air = 0; c.vy = 0; if (c.at > 0.22) this.ev('land', { slot: c.slot, v: max(0, v), x: c.x, z: c.z }); c.at = 0; } return; }
    const y = c.y + c.vy * DT - 4.9 * DT * DT; if (c.y - g < 1.5 && y > g + 0.03 && c.vx * c.vx + c.vz * c.vz > 9 && !c.gh) { c.air = 1; c.at = 0; c.y = y; c.vy = min(c.vy, 3.4) - 9.8 * DT; if (c.vy > 1) this.ev('air', { slot: c.slot, v: c.vy }); return; } c.vy += (clamp((g - c.y) / DT, -6, 6) - c.vy) * 0.4; c.y = g;
    if (c.on === 7 && !c.wa && c.vx * c.vx + c.vz * c.vz > 4) this.ev('splash', { slot: c.slot, v: hypot(c.vx, c.vz), x: c.x, z: c.z }); c.wa = c.on === 7;
  }
  shove(c, t, v, k) { c.pt = max(c.pt, t); c.pv = max(c.pt > t ? c.pv : 0, v); this.ev(k, { slot: c.slot, v: t }); }
  // what's on the floor under it: mopped, ketchup, sprouts
  under(c) { const L = UNDER; L.length = 0; if (c.fk === F.energy) return L; for (const [x, z, r] of WET) if ((c.x - x) * (c.x - x) + (c.z - z) * (c.z - z) < r * r) L.push(MOP); for (const q of this.things) if (q.k === F.sprouts && !(q.by === c.slot && q.t > q.t0 - 1.2) && (c.x - q.x) * (c.x - q.x) + (c.z - q.z) * (c.z - q.z) < 3.2) L.push(SPROUT_); return L; }

  // ---------------------------------------------------------------- what it runs into. Two round ends each
  walls(c) {
    for (let e = -1; e <= 1; e += 2) for (let n = 0; n < 2; n++) { const ox = sin(c.a) * GO.long * e, oz = cos(c.a) * GO.long * e; for (const o of near(c.x + ox, c.z + oz)) { if (!into(o, c.x + ox, c.z + oz, GO.r)) continue; const nx = HIT.x, nz = HIT.z; c.x += nx * HIT.d; c.z += nz * HIT.d; const vn = c.vx * nx + c.vz * nz; if (vn >= 0) continue;
        // (what's left of it goes along the wall, and a glancing one turns you to go along it)
        const tx = c.vx - vn * nx, tz = c.vz - vn * nz, slow = max(0.55, 1 - 0.035 * -vn); c.vx = tx * slow - vn * nx * 0.12; c.vz = tz * slow - vn * nz * 0.12; const fn = sin(c.a) * nx + cos(c.a) * nz; if (fn < -0.03 && c.gas >= 0 && !c.sp) { const cr = sin(c.a) * nz - cos(c.a) * nx, turn = min(Math.asin(min(1, -fn)), 3.2 * DT), way = fn < -0.75 && abs(c.st) > 0.3 ? -sign(c.st) : cr > 0 ? -1 : 1; c.a = wrap(c.a + way * turn * (e > 0 ? 1 : 0.4)); }
        if (-vn > 1.6 && !c.bump) { c.bump = 0.22; this.ev('wall', { slot: c.slot, v: -vn, x: c.x + ox - nx * GO.r, z: c.z + oz - nz * GO.r }); } } }
  }
  bumps() {
    const L = this.cars; for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a || a.gh > 0) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (!b || b.gh > 0) continue; const X = b.x - a.x, Z = b.z - a.z; if (X * X + Z * Z > 4 * BODY * BODY) continue;
      let D = 0, nx = 0, nz = 0, ea = 0; for (let e = -1; e <= 1; e += 2) for (let g = -1; g <= 1; g += 2) { const dx = X + sin(b.a) * GO.long * g - sin(a.a) * GO.long * e, dz = Z + cos(b.a) * GO.long * g - cos(a.a) * GO.long * e, d = hypot(dx, dz) || 1e-6, q = 2 * GO.r - d; if (q > D) { D = q; nx = dx / d; nz = dz / d; ea = e; } } if (D <= 0) continue;
      a.x -= nx * D / 2; a.z -= nz * D / 2; b.x += nx * D / 2; b.z += nz * D / 2; const v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (v >= 0) continue; const j2 = -v * 0.78; a.vx -= nx * j2; a.vz -= nz * j2; b.vx += nx * j2; b.vz += nz * j2;
      if (this.phase === 'run') { const ra = a.fk === F.energy || (a.fk === F.baguette && ea > 0), rb = b.fk === F.energy || (b.fk === F.baguette && (sin(b.a) * nx + cos(b.a) * nz) < 0.2); if (ra && !rb && !b.sp && b.gh <= 0) this.hit(b, a, a.fk, nx, nz); else if (rb && !ra && !a.sp && a.gh <= 0) this.hit(a, b, b.fk, -nx, -nz); }
      if (-v > 0.7 && !(a.bump && b.bump)) { a.bump = b.bump = 0.2; this.ev('bump', { slot: a.slot, on: b.slot, v: -v, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); } } }
  }
  // somebody's been had: round they go. (A doughnut takes it for you, and an energy drink doesn't notice)
  hit(c, by, k, nx = 0, nz = 0) { if (c.fk === F.energy || c.fin || c.gh > 0 || c.sp > 0) return false; if (c.fk === F.doughnut) { c.fk = 0; c.ft = 0; c.gh = 0.35; this.ev('saved', { slot: c.slot, by: by ? by.slot : -1, food: k }); return false; }
    c.sp = k === F.baguette || k === F.energy ? 0.75 : 1.05; c.spn = c.slot % 2 ? 1 : -1; c.pt = 0; c.vx = c.vx * 0.7 + nx * 2.2; c.vz = c.vz * 0.7 + nz * 2.2; this.ev('had', { slot: c.slot, by: by ? by.slot : -1, food: k, x: c.x, z: c.z }); return true; }

  // ---------------------------------------------------------------- food: rolled over, and used
  food() {
    for (let i = 0; i < PADS.length; i++) { const p = this.pads[i], [x, z] = PADS[i]; if (p.t > 0) { p.t = max(0, p.t - DT); if (!p.t && !this.ghost) p.k = this.pick(this.next(i)); continue; }
      if (!p.k) continue; for (const c of this.cars) if (c && !c.food && !c.fin && !c.gone && (c.x - x) * (c.x - x) + (c.z - z) * (c.z - z) < 0.8) { c.food = p.k; c.bo = min(100, c.bo + GO.eat); p.k = 0; p.t = PAD_BACK; this.ev('got', { slot: c.slot, food: c.food, x, z }); break; } }
    for (let i = 0; i < SOFT.length; i++) { if (this.soft[i] > 0) { this.soft[i] = max(0, this.soft[i] - DT); if (!this.soft[i] && this.cars.some(c => c && hypot(c.x - SOFT[i][1], c.z - SOFT[i][2]) < 1.6)) this.soft[i] = 0.5; continue; } const [k, x, z] = SOFT[i];
      for (const c of this.cars) if (c && abs(c.x - x) < 0.8 && abs(c.z - z) < 0.8 && hypot(c.x - x, c.z - z) < 0.74) { const v = hypot(c.vx, c.vz); if (v < 0.6) continue; this.soft[i] = SOFT_BACK; if (c.fk !== F.energy && c.fk !== F.baguette) { const q = k === 'cone' || k === 'sign' ? 0.9 : 0.78; c.vx *= q; c.vz *= q; } this.ev('soft', { slot: c.slot, i, x, z, v, vx: c.vx, vz: c.vz }); break; } }
  }
  // who's coming up to a row of food next: how far back they are is what's put there for them
  next(i) { let best = null, d = 1e9; for (const c of this.cars) { if (!c || c.fin || c.gone) continue; const q = ((PAD_S[i] - c.p) % LAP + LAP) % LAP; if (q < d) { d = q; best = c; } } return best ? this.far(best) : 0.5; }
  use(c) {
    const k = c.food, u = this.far(c), s = sin(c.a), q = cos(c.a); c.food = 0; this.ev('use', { slot: c.slot, food: k, x: c.x, z: c.z });
    if (k === F.pepper) this.shove(c, 1.1 + 0.8 * u, 0.46, 'pepper'); else if (k === F.energy) { c.fk = k; c.ft = 2.6 + 1.2 * u; this.shove(c, c.ft, 0.34, 'energy'); } else if (k === F.fizz) { c.fk = k; c.ft = 1.25; this.shove(c, 0.9, 0.2, 'fizz'); } else if (k === F.baguette) { c.fk = k; c.ft = 7; } else if (k === F.doughnut) { c.fk = k; c.ft = 14; }
    else if (!this.ghost) { const o = { n: this.tn = (this.tn + 1) & 255, k, by: c.slot, x: c.x - s * 1.25, z: c.z - q * 1.25, vx: 0, vz: 0, t: k === F.ketchup ? 18 : 10, t0: k === F.ketchup ? 18 : 10, s: c.p }; if (k === F.orange) { const v = max(2, c.vx * s + c.vz * q) + 5.2; Object.assign(o, { x: c.x + s * 0.95, z: c.z + q * 0.95, vx: s * v, vz: q * v, t: 6, t0: 6 }); } else while (HARD(o.x, o.z)) { o.x += s * 0.3; o.z += q * 0.3; if (hypot(o.x - c.x, o.z - c.z) < 0.4) break; } this.things.push(o); if (this.things.length > 16) this.things.shift(); }
  }
  // what's been dropped, and what's rolling
  roll() {
    const L = this.things; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t -= DT; if (q.t <= 0) { L.splice(i, 1); continue; }
      if (q.k === F.orange) { const v = hypot(q.vx, q.vz) || 1; { const A = along(q.x, q.z, ((q.s % LAP) + LAP) % LAP), P = pointAt(A.s + 2.4), dx = P.x - q.x, dz = P.z - q.z, d = hypot(dx, dz) || 1, g = 2.6 * DT; let e = A.s - (((q.s % LAP) + LAP) % LAP); if (e > LAP / 2) e -= LAP; if (e < -LAP / 2) e += LAP; q.s += e; q.vx += (dx / d * v - q.vx) * g; q.vz += (dz / d * v - q.vz) * g; const m = hypot(q.vx, q.vz) || 1, w = max(6, v - 0.35 * DT); q.vx *= w / m; q.vz *= w / m; }
        q.x += q.vx * DT; q.z += q.vz * DT; for (const o of near(q.x, q.z)) if (into(o, q.x, q.z, 0.17)) { q.x += HIT.x * HIT.d; q.z += HIT.z * HIT.d; const n = q.vx * HIT.x + q.vz * HIT.z; if (n < 0) { q.vx -= 1.7 * n * HIT.x; q.vz -= 1.7 * n * HIT.z; if (-n > 2) this.ev('bonk', { x: q.x, z: q.z, v: -n }); } } }
      if (this.ghost || q.k === F.sprouts) continue; const r = q.k === F.orange ? 0.72 : 0.62; for (const c of this.cars) if (c && !(c.slot === q.by && q.t > q.t0 - (q.k === F.orange ? 1.2 : 0.8)) && c.gh <= 0 && (c.x - q.x) * (c.x - q.x) + (c.z - q.z) * (c.z - q.z) < r * r) { if (c.sp > 0) continue; this.hit(c, this.cars[q.by], q.k); this.ev('spent', { n: q.n, food: q.k, x: q.x, z: q.z }); L.splice(i, 1); break; } }
    // (a shaken bottle: whoever's close behind it is soaked)
    for (const c of this.cars) if (c && c.fk === F.fizz && !this.ghost) for (const o of this.cars) if (o && o !== c && !o.fin && !(o.wet > 0.3)) { const dx = o.x - c.x, dz = o.z - c.z, d = hypot(dx, dz), b = -(dx * sin(c.a) + dz * cos(c.a)); if (d < 5.5 && b > d * 0.8) { if (o.fk === F.doughnut) { this.hit(o, c, F.fizz); continue; } if (o.fk === F.energy) continue; o.wet = 1.7; this.ev('soaked', { slot: o.slot, by: c.slot }); } }
  }

  // ---------------------------------------------------------------- how far round they are. It only ever goes by what's near where they last were, so there's no way to skip any of it
  track(c) {
    const s0 = ((c.p % LAP) + LAP) % LAP, A = along(c.x, c.z, s0); let d = A.s - s0; if (d > LAP / 2) d -= LAP; if (d < -LAP / 2) d += LAP; const p0 = c.p; c.p += clamp(d, -0.6, 0.6); c.off = A.off; c.which = A.which;
    if (!c.fin && c.p >= (c.lap + 1) * LAP) { const u = clamp(((c.lap + 1) * LAP - p0) / max(1e-6, c.p - p0), 0, 1), at = this.t - DT + u * DT, q = round((at - c.lapAt) * 100) / 100; c.lapAt = at; c.lap++; if (!c.best || q < c.best) c.best = q; if (c.lap >= this.laps) this.finish(c, at); else this.ev('lap', { slot: c.slot, lap: c.lap, v: q }); }
    const P = A.which ? null : MAIN.pts[A.i], f = P ? sin(c.a) * P.tx + cos(c.a) * P.tz : 1; c.wrong = f < -0.35 && c.vx * (P ? P.tx : 0) + c.vz * (P ? P.tz : 0) < -1 ? c.wrong + DT : 0;
    // (going nowhere with the pedal down: put back on the line, facing the right way)
    if (!c.fin && this.phase === 'run' && abs(c.gas) > 0.3 && !c.sp && !this.ghost) { c.stuck += DT; if (abs(c.p - c.was) > 1) { c.stuck = 0; c.was = c.p; } else if (c.stuck > (c.level === null ? 4.5 : 3.5)) this.help(c); } else if (c.stuck) { c.stuck = max(0, c.stuck - DT); }
  }
  help(c) { const q = pointAt(((c.p % LAP) + LAP) % LAP + 0.5); c.x = q.x; c.z = q.z; c.y = groundY(q.x, q.z); c.vy = c.air = c.at = 0; c.a = atan2(q.tx, q.tz); c.vx = c.vz = c.w = 0; c.sl = 0; c.gh = 1.6; c.stuck = 0; c.was = c.p; if (c.m) c.m.path = null; this.ev('help', { slot: c.slot }); }
  finish(c, at) { if (this.ghost) return; at = c.end = round(at * 100) / 100; const L = this.cars.filter(q => q && q.fin); c.fin = L.length + 1; for (const q of L) if (q.end > at) { c.fin = min(c.fin, q.fin); q.fin++; } this.done = L.length + 1; if (!this.first) this.first = this.t; c.place = c.fin; this.ev('finish', { slot: c.slot, place: c.fin, v: at }); }
  rank() { const L = this.cars.filter(Boolean).sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.p - a.p)); L.forEach((c, i) => { if (c.place !== i + 1) { const was = c.place; c.place = i + 1; if (this.phase === 'run' && !c.fin) this.ev('place', { slot: c.slot, place: i + 1, was }); } }); }
  // it's over once everybody who's really playing is home (or it's gone on long enough): whoever's still out is given the time they were on for
  ends() {
    if (this.phase !== 'run' || this.ghost) return; const folk = this.cars.filter(c => c && c.level === null && !c.gone), out = folk.filter(c => !c.fin), all = this.cars.filter(Boolean).every(c => c.fin || c.gone);
    if (!all && (out.length || !folk.length) && !(this.first && this.t - this.first > LATE)) { this.over = 0; return; } this.over += DT; if (this.over < 1.6 && !all) return;
    this.rank(); for (const c of this.cars.filter(q => q && !q.fin).sort((a, b) => b.p - a.p)) { const v = max(3.2, c.p / max(1, this.t)); c.dnf = c.level === null; this.finish(c, max(this.t, this.t + (this.laps * LAP - c.p) / v)); }
    this.rank(); this.phase = 'done'; this.ev('done', {});
  }

  // ---------------------------------------------------------------- the lot of it as bytes, and back. Everybody's 31, then what's on the floor
  snap() {
    const T = this.things.slice(0, 16), C = this.cars, n = C.length, u = new Uint8Array(12 + n * SIZE + ceil2(PADS.length) + ceil8(SOFT.length) + 1 + T.length * 11), d = new DataView(u.buffer); let o = 0; const i16 = (v, k) => { d.setInt16(o, clamp(round(v * k), -32767, 32767)); o += 2; }, u8 = (v) => { u[o++] = clamp(round(v), 0, 255); }, u16 = (v) => { d.setUint16(o, clamp(round(v), 0, 65535)); o += 2; };
    u8(VER); u8(PHASES.indexOf(this.phase)); d.setInt32(o, round(this.t * 1000)); o += 4; u8(this.laps); u8(n); u16(this.first * 100); u16(this.over * 100);
    for (const c of C) { if (!c) { o += SIZE; continue; } u8(1 | (c.gone ? 2 : 0) | (c.sl > 0 ? 4 : c.sl < 0 ? 8 : 0) | (c.spn > 0 ? 16 : 0) | (c.level === null ? 32 : 0) | (c.dnf ? 64 : 0) | (c.air ? 128 : 0)); i16(c.x, 150); i16(c.z, 150); i16(c.y, 1000); d.setInt8(o++, clamp(round(c.vy * 12), -127, 127)); i16(c.a, 10000); i16(c.vx, 1000); i16(c.vz, 1000); d.setInt8(o++, clamp(round(c.w * 25), -127, 127)); d.setInt8(o++, round(c.st * 100)); d.setInt8(o++, round(c.gas * 100)); u8(c.food | (c.fk << 4)); u8(c.ft * 15); u8(c.pt * 50); u8(c.pv * 200); u8(max(c.sp * 100, 0)); u8(c.ch * 100); u8(c.wet * 100); d.setInt16(o, clamp(round(c.p * 10), -32767, 32767)); o += 2; u8(c.bo * 2.5); u8(c.bn ? 1 : 0); u8(c.fin); d.setUint16(o, clamp(round(c.end * 100), 0, 65535)); o += 2; }
    for (let i = 0; i < PADS.length; i += 2) u[o++] = this.pads[i].k | ((this.pads[i + 1] ? this.pads[i + 1].k : 0) << 4); for (let i = 0; i < SOFT.length; i += 8) { let b = 0; for (let j = 0; j < 8 && i + j < SOFT.length; j++) if (this.soft[i + j] > 0) b |= 1 << j; u[o++] = b; }
    u8(T.length); for (const q of T) { u8(q.n); u8(q.k | (q.by << 4 & 0)); u8(q.by); i16(q.x, 150); i16(q.z, 150); d.setInt8(o++, clamp(round(q.vx * 9), -127, 127)); d.setInt8(o++, clamp(round(q.vz * 9), -127, 127)); u8(q.t * 10); u8(q.t0 * 10); } return u;
  }
  // (nothing's taken from one that isn't exactly the right length and in the right places: it's from somebody else's version, or somebody's having a laugh)
  load(u) {
    if (!(u instanceof Uint8Array) || u.length < 13 || u[0] !== VER || u[1] >= PHASES.length || u[7] !== this.cars.length) return false; const n = u[7], d = new DataView(u.buffer, u.byteOffset, u.length), end = 12 + n * SIZE + ceil2(PADS.length) + ceil8(SOFT.length); if (u.length < end + 1 || u[end] > 16 || u.length !== end + 1 + u[end] * 11 || u[6] < 1 || u[6] > 4) return false;
    let o = 0; const i16 = (k) => { const v = d.getInt16(o) / k; o += 2; return v; }; this.phase = PHASES[u[1]]; this.t = clamp(d.getInt32(2) / 1000, -COUNT, 1800); this.laps = u[6]; this.first = d.getUint16(8) / 100; this.over = d.getUint16(10) / 100; o = 12; this.done = 0;
    for (let i = 0; i < n; i++) { const c = this.cars[i], f = u[o]; if (!(f & 1) || !c) { o += SIZE; continue; } o++; c.gone = !!(f & 2); c.sl = f & 4 ? 1 : f & 8 ? -1 : 0; c.spn = f & 16 ? 1 : -1; c.dnf = !!(f & 64); c.x = i16(150); c.z = i16(150); c.y = i16(1000); c.vy = d.getInt8(o++) / 12; c.air = f & 128 ? 1 : 0; if (!c.air) c.at = 0; c.a = wrap(i16(10000)); c.vx = i16(1000); c.vz = i16(1000); c.w = d.getInt8(o++) / 25; c.st = clamp(d.getInt8(o++) / 100, -1, 1); c.gas = clamp(d.getInt8(o++) / 100, -1, 1); c.food = u[o] & 15; c.fk = u[o++] >> 4; if (c.food > 8) c.food = 0; if (c.fk > 8) c.fk = 0; c.ft = u[o++] / 15; c.pt = u[o++] / 50; c.pv = min(0.5, u[o++] / 200); c.sp = u[o++] / 100; c.ch = u[o++] / 100; c.wet = u[o++] / 100; c.p = clamp(i16(10), -LAP, LAP * 4.3); c.bo = min(100, u[o++] / 2.5); c.bn = u[o++] & 1; c.fin = u[o++]; if (c.fin > n) c.fin = 0; c.end = d.getUint16(o) / 100; o += 2; if (c.fin) this.done++; c.last = { x: c.st, y: c.gas, slide: c.sl ? 1 : 0, use: 0, boost: c.bn }; c.lap = max(c.lap, clamp(floor(c.p / LAP), 0, this.laps)); }
    for (let i = 0; i < PADS.length; i += 2) { const b = u[o++]; for (const [j, k] of [[i, b & 15], [i + 1, b >> 4]]) if (this.pads[j]) { this.pads[j].k = k > 8 ? 0 : k; this.pads[j].t = k ? 0 : max(0.4, this.pads[j].t); } } for (let i = 0; i < SOFT.length; i += 8) { const b = u[o++]; for (let j = 0; j < 8 && i + j < SOFT.length; j++) { const on = !!(b & (1 << j)); if (on && !(this.soft[i + j] > 0)) this.soft[i + j] = SOFT_BACK; else if (!on) this.soft[i + j] = 0; else this.soft[i + j] = max(0.5, this.soft[i + j]); } }
    const m = u[o++], was = this.things; this.things = []; for (let i = 0; i < m; i++) { const q = { n: u[o++], k: u[o++] & 15, by: u[o++] }; q.x = i16(150); q.z = i16(150); q.vx = d.getInt8(o++) / 9; q.vz = d.getInt8(o++) / 9; q.t = u[o++] / 10; q.t0 = u[o++] / 10; if ((q.k !== F.ketchup && q.k !== F.orange && q.k !== F.sprouts) || q.by >= n || !(abs(q.x) < 130 && abs(q.z) < 220)) continue; const w = was.find(z => z.n === q.n && z.k === q.k); q.s = w ? w.s : near_(q.x, q.z); this.things.push(q); }
    return true;
  }
}
const VER = 3, SIZE = 31, PHASES = ['count', 'run', 'done'], ceil2 = (n) => (n + 1) >> 1, ceil8 = (n) => (n + 7) >> 3, UNDER = [], MOP = { g: 1.1, t: 0.5 }, SPROUT_ = { g: 1.6, t: 0.65 }, HARD = (x, z) => { for (const s of near(x, z)) if (into(s, x, z, 0.2)) return true; return false; };
const near_ = (x, z) => { let b = 0, d = 1e9; MAIN.pts.forEach((p, i) => { const e = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (e < d) { d = e; b = i; } }); return b * LAP / N; };
// the time as it's said: 1:42.35
export const clock = (t) => { t = max(0, t || 0); const h = floor(t * 100 + 1e-4), m = floor(h / 6000), s = (h - m * 6000) / 100; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };
export const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] || 'TH');
