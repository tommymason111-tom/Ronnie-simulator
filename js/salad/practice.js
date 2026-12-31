// ROCKET LEAGUE: PRACTICE (docs/salad.md PRACTICE). The owner, 2026-12-28: "have a go at flips, wall driving and hitting the ball in the air with nobody in the way". You, the ball and the bowl:
// no clock, nobody else, boost that never runs out (or does, if you'd rather), and a ball wherever it's asked for. Then a few challenges that teach it a bit at a time.
// No page and no three.js in here, so tests/saladpractice.test.mjs plays every one of them in Node. What's on the screen is practicepage.js; index.js (`drill`) puts the two together.
//   DRILLS                      the challenges, in the order they teach it: what each says (words()), what counts, what's bronze, silver and gold
//   new Practice(match, o)      runs one match as practice. before(what's pressed) then match.step() then after(its events, what's pressed), every 60th of a second
//     feed('here' 'roll' 'air' 'wall' 'start'), begin(id), again(), stop(), endless(on)
//     .show { t, line, pips, time, cls }   what the strip at the top says; .out: what's happened since it was last emptied: { k: 'cut' 'glide' 'tick' 'yes' 'no' 'done' ... }
//   best(id), keepBest(id, n), medal(id, n), golds()   the best at each, kept on the device (localStorage rs_salad_practice)
import { axes, BOWL } from './sim.js';
const { abs, min, max, sin, cos, hypot, atan2, PI, sqrt, random, floor } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), BR = BOWL.BR, NET = -BOWL.L, HOME = BOWL.L, G = 6.5;
const kmh = (v) => `${Math.round(v * 3.6)} km/h`, any = (I) => !!I && (abs(I.x) > 0.3 || abs(I.y) > 0.3 || abs(I.gas) > 0.1 || !!I.boost || !!I.jump || !!I.slide);

// ---- what a button's called, whatever's in their hands. how: 'tch' a phone, 'key', 'pad'; g: a controller's own signs (pad.js glyph)
export function words(line, how = 'tch', g = (k) => k.toUpperCase()) {
  const W = how === 'key' ? { JUMP: 'SPACE', BOOST: 'SHIFT', GO: 'Hold W', push: 'hold W', TURN: 'W with A or D' } : how === 'pad' ? { JUMP: g('a'), BOOST: g('b'), GO: `Hold ${g('r2')}`, push: 'push the stick up', TURN: `${g('r2')} and the stick to one side,` } : { JUMP: 'JUMP', BOOST: 'BOOST', GO: 'Push the stick', push: 'push the stick up', TURN: 'Push the stick to one side' };
  return line.replace(/\{(\w+)\}/g, (_, k) => W[k] || k); }

// ---- THE BASICS: one thing after another, each till it's done. ok(P, c, E, I): it's done
const STEPS = [
  { line: '{GO} to drive', ok: (P, c) => speed(c) > 8 },
  { line: 'Now let go. It stops', ok: (P, c, E, I) => speed(c) < 0.7 && !I.gas && !I.boost },
  { line: '{TURN} to turn', ok: (P, c) => { P.turned += abs(c.wy) / 60 * (speed(c) > 2 ? 1 : 0); return P.turned > 1.3; } },
  { line: 'Hold {BOOST} to go like the clappers', ok: (P, c) => c.burn && speed(c) > 15 },
  { line: 'Tap {JUMP}', ok: (P, c, E) => E.some(e => e.k === 'jump') },
  { line: '{JUMP}, {push}, {JUMP} again. That\'s a flip', ok: (P, c, E) => E.some(e => e.k === 'flip') },
  { line: 'Now drive into the ball', set: (P) => P.feed('here', 14), ok: (P, c, E) => E.some(e => e.k === 'touch') },
  { line: 'And knock it in the BLUE net', set: (P) => { P.car(3, -20, PI); P.ball(0, -35); P.say('cut'); }, ok: (P, c, E) => E.some(e => e.k === 'in' && e.side === 0) },
];
const speed = (c) => hypot(c.vx, c.vy, c.vz), at = (L, i) => L[i % L.length];
// ---- the rest are five goes each. set(P, i): go i of them put out; secs: how long you've got once you've touched something; on(P, E, c): 'yes' or 'no' and what to say about it, or nothing yet
const hitIt = (E) => E.find(e => e.k === 'touch'), scored = (E) => E.find(e => e.k === 'in');
export const DRILLS = [
  { id: 'basics', name: 'THE BASICS', line: 'Drive, stop, jump, flip, score', steps: STEPS, of: [1e9, 75, 35] },
  { id: 'tap', name: 'TAP IT IN', line: 'It rolls across, you put it in', say: 'It\'s rolling across. Put it in the BLUE net', secs: 9,
    set(P, i) { const s = i % 2 ? 1 : -1, v = [4.5, 5.5, 6.5, 7.5, 9][i]; P.car(s * -2, [-14, -12, -10, -12, -8][i], PI); P.ball(s * [9, 11, 13, 15, 18][i], -31, { vx: -s * v, wait: true }); },
    on(P, E) { const e = scored(E); return e ? e.side === 0 ? ['yes', kmh(e.v)] : ['no', 'The other one'] : null; } },
  { id: 'flip', name: 'FLIP INTO IT', line: 'A flip hits it twice as hard', say: '{JUMP}, {push}, {JUMP} again: hit it mid-flip', secs: 12,
    set(P, i) { const [x, z, a] = at([[0, 14, 0], [-12, 8, 0], [12, 12, 0.12], [-6, 20, -0.15], [8, 24, 0.2]], i), d = 11 + i; P.car(x, z, PI + a); P.ball(x - sin(a) * d, z - cos(a) * d); },
    on(P, E, c) { const e = hitIt(E); return e ? c.flip >= 0 || (c.flipped && c.ft < 0.95) ? ['yes', kmh(hypot(P.m.ball.vx, P.m.ball.vy, P.m.ball.vz))] : ['no', 'That wasn\'t a flip'] : null; } },
  { id: 'keep', name: 'IN GOAL', line: 'Five shots. Stop them', say: 'Get in the way. Keep it out of the net', secs: 0,
    set(P, i) { P.car(0, 46.5, PI); P.ball([0, -9, 10, -13, 12][i], [10, 9, 8, 8, 6][i], { wait: true }); P.shotAt = P.go ? 1.4 : 3.5; },
    on(P, E) { const g = scored(E), b = P.m.ball; if (g) return ['no', 'That\'s in']; if (hitIt(E) && P.hitAt < 0) P.hitAt = P.t; return P.shotT > 0 && (P.t - P.shotT > 5.5 || P.hitAt >= 0 && P.t - P.hitAt > 0.7 && (b.vz < -1 || P.t - P.hitAt > 2.6)) ? ['yes', at(['Kept out', 'Get out of it', 'Not today', 'Big hands', 'Nothing gets past you'], P.go)] : null; } },
  { id: 'half', name: 'FROM HALF WAY', line: 'One big hit, from your own half', say: 'Hit it in from half way. {BOOST} helps', secs: 10,
    set(P, i) { const [x, d, o] = at([[0, 17, 0], [-9, 18, 0], [9, 18, 0], [-17, 20, 3], [17, 20, -3]], i), a = atan2(x, HOME); P.car(x + sin(a) * d + o, cos(a) * d, PI + a); P.ball(x, 0); },
    on(P, E) { const g = scored(E), b = P.m.ball; if (g) return g.side !== 0 ? ['no', 'The other one'] : g.far ? ['yes', kmh(g.v)] : ['no', 'Too close in, that one']; if (hitIt(E)) P.hitAt = P.t; return P.hitAt >= 0 && (P.t - P.hitAt > 6 || (b.z < NET + 9 && b.vz > 0.5)) ? ['no', 'Just wide'] : null; } },
  { id: 'wall', name: 'UP THE WALL', line: 'Drive up the side and touch it', say: 'Drive at the wall and don\'t stop. Touch the ball', secs: 11,
    set(P, i) { const s = i % 2 ? -1 : 1, z = [0, 6, -8, 14, -16][i]; P.car(s * 25, z, s * PI / 2); P.ball(s * (BOWL.W - BR - 0.03), z + s * [0, 0, 1.5, 3, 4][i], { y: [4.4, 6, 8, 10, 12.5][i], hold: true }); },
    on(P, E) { return hitIt(E) ? ['yes', at(['Up the wall', 'Sticks like gum', 'Mind the paint', 'Higher', 'Nosebleed'], P.go)] : null; } },
  { id: 'air', name: 'IN THE AIR', line: 'Off the ground, and hit it up there', say: 'Get under it, {JUMP}, and {JUMP} again. {BOOST} for the high ones', secs: 11,
    set(P, i) { const x = [0, -10, 10, -5, 5][i]; P.car(x, 13, PI); P.ball(x, -1, { y: [2.7, 3.2, 3.8, 4.8, 6][i], hold: true }); },
    on(P, E, c) { return hitIt(E) ? c.on ? ['no', 'Wheels off the floor for this one'] : ['yes', `${Math.max(1, c.y).toFixed(1)} m up`] : null; } },
];
for (const d of DRILLS) if (!d.of) d.of = [2, 4, 5];      // (out of five; for THE BASICS it's seconds, and fewer's better)
export const drill = (id) => DRILLS.find(d => d.id === id) || null;

// ---- medals: 0 none, 1 bronze, 2 silver, 3 gold. n: how many of the five, or how many seconds
export const MEDALS = ['', 'BRONZE', 'SILVER', 'GOLD'];
export function medal(id, n) { const d = drill(id); if (!d || !(n > 0)) return 0; const [b, s, g] = d.of; return d.steps ? n <= g ? 3 : n <= s ? 2 : n <= b ? 1 : 0 : n >= g ? 3 : n >= s ? 2 : n >= b ? 1 : 0; }
// what it'd take to do better
export function nudge(id, n) { const d = drill(id), m = medal(id, n); if (!d || m === 3) return ''; const w = d.of[m], q = MEDALS[m + 1].toLowerCase(); return d.steps ? `${w} seconds or under for ${q}` : `${w} for ${q}`; }
export const score = (id, n) => { const d = drill(id); return !(n > 0) ? '' : d && d.steps ? `${n.toFixed(1)} s` : `${n} of 5`; };
// the best at each. Anything in there that couldn't be one's thrown away
const KEY = 'rs_salad_practice'; let B = null;
export function clean(x) { const o = {}; if (x && typeof x === 'object') for (const d of DRILLS) { const n = x[d.id]; if (typeof n === 'number' && (d.steps ? n >= 3 && n < 3600 : Number.isInteger(n) && n > 0 && n <= 5)) o[d.id] = d.steps ? Math.round(n * 10) / 10 : n; } if (x && x.boost === 0) o.boost = 0; return o; }
const kept = () => { if (!B) { let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} B = clean(j); } return B; }, keep = () => { try { localStorage.setItem(KEY, JSON.stringify(B)); } catch (e) {} };
export const again = () => { B = null; }, best = (id) => kept()[id] || 0, golds = () => DRILLS.filter(d => medal(d.id, best(d.id)) === 3).length;
// (true: it's better than it was)
export function keepBest(id, n) { const d = drill(id), was = best(id); if (!d || !(n > 0)) return false; const c = clean({ [id]: n })[id]; if (!c || (was && (d.steps ? c >= was : c <= was))) return false; kept()[id] = c; keep(); return true; }
export const boostKept = () => kept().boost !== 0;

export class Practice {
  constructor(m) {
    this.m = m; m.free = true; m.phase = 'play'; m.pt = 0; m.events.length = 0; this.out = []; this.t = 0; this.id = ''; this.d = null; this.go = 0; this.pips = []; this.hold = null; this.wait = false; this.next = 0; this.live = false; this.back = 0; this.hitAt = this.shotT = -1; this.shotAt = 0; this.turned = 0; this.note = null; this.last = 'here'; this.goals = 0;
    this.show = { t: '', line: '', pips: [], time: -1, cls: '' }; this.endless(boostKept()); this.feed('start');
  }
  get c() { return this.m.cars[0]; }
  say(k, o) { this.out.push(o ? { k, ...o } : { k }); }
  // boost that never runs out, or the match's own. (The challenges are always the first)
  endless(on, store) { this.full = !!on; if (store) { if (on) delete kept().boost; else kept().boost = 0; keep(); } this.tank(); }
  tank() { this.m.R.boost = this.full || this.id ? 2 : 1; if (this.c && this.m.R.boost === 2) this.c.boost = 100; }

  // ---- putting things out. The car: where, and which way its nose is (a: PI is at the BLUE net). The ball: still, going (v...), held up there till it's touched (hold), or waiting till you've started (wait)
  car(x, z, a) { const c = this.c, m = this.m; m.place(c, 0); c.x = x; c.z = z; c.q[0] = c.q[2] = 0; c.q[1] = sin(a / 2); c.q[3] = cos(a / 2); axes(c); c.ht = -9; this.tank(); }
  ball(x, z, { y = BR, vx = 0, vy = 0, vz = 0, hold = false, wait = false } = {}) {
    const b = this.m.ball; Object.assign(b, { x, y, z, vx, vy, vz, wx: 0, wy: 0, wz: 0, last: -1, was: -1, lt: 9, shot: -1, heat: 0, ice: 0, st: -1, far: false }); if (vy === 0 && y <= BR) { b.wx = vz / BR; b.wz = -vx / BR; }      // (rolling, if it's on the floor)
    this.m.fresh = true; this.m.netted = false; this.m.in = 0; this.back = 0; this.hold = hold || wait ? { x, y, z, vx, vy, vz, wx: b.wx, wz: b.wz } : null; this.wait = wait && !hold; this.pin();
  }
  pin() { const h = this.hold, b = this.m.ball; if (!h) return; b.x = h.x; b.y = h.y; b.z = h.z; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; }
  loose() { const h = this.hold, b = this.m.ball; this.hold = null; this.wait = false; if (h) { b.vx = h.vx; b.vy = h.vy; b.vz = h.vz; b.wx = h.wx; b.wz = h.wz; this.m.fresh = true; } }

  // ---- having a go: a ball where it's asked for, from wherever you are
  feed(k, far = 10) {
    const c = this.c; if (k === 'start') { this.car(0, 22, PI); this.ball(0, 0); this.last = 'here'; this.say('cut'); return; }
    this.last = k; this.say('glide'); let x, z, fx = c.f[0], fz = c.f[2]; const l = hypot(fx, fz); if (l < 0.3) { fx = c.vx; fz = c.vz; } { const q = hypot(fx, fz); if (q < 0.3) { fx = 0; fz = -1; } else { fx /= q; fz /= q; } }
    if (k === 'here') {      // (in front of your nose; if that's in a wall, on the pitch side of you)
      const inside = (X, Z) => abs(X) < 33 && abs(Z) < 42; x = c.x + fx * far + c.vx * 0.35; z = c.z + fz * far + c.vz * 0.35; if (!inside(x, z)) { const q = hypot(c.x, c.z) || 1; x = clamp(c.x, -33, 33) - c.x / q * far; z = clamp(c.z, -42, 42) - c.z / q * far; } this.ball(clamp(x, -33, 33), clamp(z, -42, 42)); return; }
    // the rest are to be met: a spot on the way to the BLUE net (or up the pitch, if you're on top of it)
    let gx = -c.x, gz = NET - c.z, d = hypot(gx, gz); if (d < 24) { gx = -c.x; gz = -c.z || 1; d = hypot(gx, gz) || 1; } gx /= d; gz /= d; const m = clamp(d * 0.45, 9, 15), s = random() < 0.5 ? -1 : 1; x = clamp(c.x + gx * m, -24, 24); z = clamp(c.z + gz * m, -36, 40);
    if (k === 'roll') { const T = 2, X = clamp(x - gz * s * 13, -35, 35), Z = clamp(z + gx * s * 13, -42, 42); this.ball(X, Z, { vx: (x - X) / T, vz: (z - Z) / T }); return; }
    if (k === 'air') { const T = 2.7, X = clamp(x - gz * s * 15, -35, 35), Z = clamp(z + gx * s * 15, -42, 42), Y = BR + 0.2; this.ball(X, Z, { y: Y, vx: (x - X) / T * 1.04, vz: (z - Z) / T * 1.04, vy: (2.4 - Y) / T + G * T / 2 }); return; }
    // off the wall: at the side that's nearer, up it, and back to you. (It keeps 0.6 of what it hits the wall with)
    const w = x < 0 ? -1 : 1, W = BOWL.W - BR, px = w * clamp(abs(x), 8, 24), back = (W - abs(px)) / 1.75, v = clamp(back / 0.6, 12, 32), X = w * (W - v * 0.6), t1 = 0.6, vz = clamp(-(z - c.z) * 0.1, -3, 3); this.ball(X, clamp(z - vz * (t1 + 1.75), -40, 40), { y: BR + 0.2, vx: w * v, vz, vy: (4.6 - BR) / t1 + G * t1 / 2 });
  }

  // ---- a challenge
  begin(id) { const d = drill(id); if (!d) return false; this.id = id; this.d = d; this.go = 0; this.over = false; this.pips = d.steps ? d.steps.map(() => 0) : [0, 0, 0, 0, 0]; this.note = null; this.t0 = -1; this.took = 0; this.tank(); if (d.steps) { this.car(0, 24, PI); this.ball(-16, -14); this.turned = 0; this.live = false; this.next = 0; this.say('cut'); if (d.steps[0].set) d.steps[0].set(this); } else this.put(); return true; }
  again() { if (this.id) this.begin(this.id); else this.feed('start'); }
  stop() { this.id = ''; this.d = null; this.note = null; this.next = 0; this.pips = []; this.endless(this.full); this.feed('start'); }
  put() { this.live = false; this.next = 0; this.note = null; this.t = 0; this.left = this.d.secs; this.hitAt = this.shotT = -1; this.d.set(this, this.go); this.say('cut'); }
  // a shot at your own net: two along the floor, then off it, quicker each time
  shoot() { const b = this.m.ball, i = this.go, tx = [0.4, -3.2, 3.8, 4.8, -4.6][i] + (random() - 0.5) * 1.2, ty = [0, 0, 1.4, 1.2, 1.2][i], v = [13, 15, 17.5, 19, 20][i], dx = tx - b.x, dz = HOME - b.z, T = hypot(dx, dz) / v; this.loose(); Object.assign(b, { vx: dx / T * 1.02, vz: dz / T * 1.02, vy: ty ? (ty - b.y) / T + G * T / 2 : 0 }); this.m.fresh = true; this.shotT = this.t; this.say('shot'); }
  told(ok, text) { this.pips[this.go] = ok ? 1 : -1; this.note = { cls: ok ? 'yes' : 'no', text }; this.say(ok ? 'yes' : 'no', { text }); this.next = ok ? 1.5 : 1.3; }

  // ---- a 60th of a second: before the match's step, and after it. I: what's pressed; E: what it said
  before(I) { if (this.hold) { if (this.wait && this.live && this.id !== 'keep') this.loose(); else this.pin(); } }
  after(E, I) {
    const c = this.c, D = this.d, dt = 1 / 60; if (!c) return; if (this.hold) { if (!this.wait && hitIt(E)) this.hold = null; else this.pin(); } if (this.note && this.note.for && (this.note.for -= dt) <= 0) this.note = null; const g = scored(E); if (g) this.goals++;
    if (!D) {      // having a go: a goal puts the ball back
      if (g) { this.note = { cls: 'yes', text: `GOAL! ${kmh(g.v)}`, for: 2.4 }; this.back = 1.15; } else if (this.back > 0 && (this.back -= dt) <= 0) { this.back = 0; this.feed('here'); } return; }
    if (this.over) return; if (!this.live && any(I)) { this.live = true; if (this.t0 < 0) this.t0 = 0; } this.t += dt;
    if (D.steps) {
      if (this.live) this.took += dt; if (this.next > 0) { if ((this.next -= dt) <= 0) { this.next = 0; this.note = null; if (this.go >= D.steps.length) this.finish(max(3, this.t0)); else if (D.steps[this.go].set) D.steps[this.go].set(this); } return; }
      const s = D.steps[this.go]; if (this.live && s.ok(this, c, E, I)) { this.pips[this.go++] = 1; this.turned = 0; this.say('tick'); const end = this.go >= D.steps.length; if (end) this.t0 = this.took; this.note = { cls: 'yes', text: end ? 'And that\'s all there is to it' : at(['That\'s it', 'Lovely', 'Got it', 'Easy'], this.go) }; this.next = end ? 1.6 : 0.65; } return; }
    if (this.next > 0) { if ((this.next -= dt) <= 0) { this.next = 0; if (++this.go >= 5) this.finish(this.pips.filter(p => p > 0).length); else this.put(); } return; }
    if (this.id === 'keep' && this.shotT < 0 && (this.t > this.shotAt || (this.live && this.t > 1.4))) this.shoot();
    const r = D.on(this, E, c); if (r) { this.told(r[0] === 'yes', r[1]); return; } if (D.secs && this.live && (this.left -= dt) <= 0 && this.hitAt < 0) { this.left = 0; this.told(false, 'Out of time'); } }
  finish(n) { this.over = true; const id = this.id, was = best(id), first = !was, up = keepBest(id, n), md = medal(id, n); this.say('done', { id, n, was, up, first, medal: md, more: up && md > medal(id, was) }); }

  // ---- what the strip at the top says: how: what they're playing with (words)
  look(how, g) {
    const S = this.show, D = this.d, N = this.note; S.cls = N ? N.cls : ''; S.pips = this.pips; if (!D) { S.t = 'PRACTICE'; S.line = N ? N.text : best('basics') ? 'Nobody\'s watching. Have a go at anything' : 'New to this? CHALLENGES, down the side'; S.time = -1; return S; }
    S.t = D.name; S.line = N ? N.text : words(D.steps ? D.steps[min(this.go, D.steps.length - 1)].line : D.say, how, g); S.time = D.steps ? floor(this.took) : D.secs && this.live && !this.next ? max(0, Math.ceil(this.left)) : -1; return S; }
}
