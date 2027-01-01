// KICK ABOUT: THE WARM-UP (docs/kickabout-opening.md). What all twelve are doing out there before the match, for js/fives/opening.js's cameras. It's a match of its own
// that's never played: the same people, in the same slots, told where to be and what to do, so js/fives/view.js draws them just as it does in play: real recorded movement,
// boots and hands on the ball (man.strike, man.save: docs/kickabout.md). Everything's worked out from how far into the opening it is, so it's the same on every phone, and each of
// them gets to the best of it as the picture cuts to them (the shots: who, doing what, from when, for how long).
//   const W = new Warmup(F, t0);   W.step(dt, t);   W.draw(shade)  the balls, once everybody's been drawn;   W.look(i, u, tall, out)   the camera for shot i, u through it (0 to 1)
// ROLES: two keepers being shot at, a pair pinging it first time, one keeping it up (till he doesn't), one with a hamstring stretched out in front of him, one holding a foot up behind him
// with a hand on his mate's shoulder, the mate (who's telling him something), one doing shuttles and touching the line, and one finishing a pie.
import * as THREE from 'three';
import { Match, PITCH } from './sim.js';
import { SIDE, MEN } from './data.js';

const { L, W, R, GW } = PITCH, { sin, cos, min, max, abs, atan2, hypot, PI, floor, sqrt, tan, atan } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), mod = (a, n) => ((a % n) + n) % n, FY = 0.02, G = 9.8;
// how long each of these goes round for, and how far into it the picture's best taken from
const PASS = 0.86, SHOT = 2.55, FLY = 0.5, HAM = 5.2, LAUGH = 7.5, RUN = 2.1, PIE = 3.3, BALLS = 5;
// (laid out for the floodlights' light, from over -x, +z: LIT. With the sun out it's from somewhere else (js/levels/cage.js MOOD), and the lot of them are turned about the centre spot, so it's still on their faces)
const LIT = atan2(-6, 8);
const PAIR = [-2.3, -1.4, -5.8, 1.7];      // (where the two passing it stand: across, along, twice. The first's the one the picture's on)
// where a shot goes (across, as the keeper sees it: + his left; how high), what with, what comes of it, whether he has to go down for it
const SAVES = [[1.35, 0.95, 1, 'parry', 1], [-0.45, 1.15, 2, 'parry', 0], [-1.45, 0.45, 1, 'parry', 1], [-0.35, 1.75, 2, 'parry', 0], [1.5, 0.3, 1, 'parry', 1]];
const UPS = [[0.52, 'R', 0.05], [0.5, 'L', -0.05], [0.56, 'R', 0.1], [0.5, 'R', 0.02], [0.66, 'L', -0.08], [0.5, 'R', 0.04]], UPT = UPS.reduce((a, u) => a + u[0], 0);      // (keeping it up: how long till the next touch, which foot, how far across)
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);

export class Warmup {
  // t0: when the first cut comes
  constructor(F, t0 = 7.1) {
    const i = F.info_; this.F = F; this.m = new Match({ seed: i.seed, sides: i.sides, opts: { ...i.opts } }); const m = this.m; m.phase = 'warm'; m.set = null; m.ball.owner = -1; m.ghost = true; this.t = 0; this.pace = { x: 0, z: 0 };
    { let b = 0, k = null; F.g.scene.traverse(o => { if (o.isDirectionalLight && o.intensity > b) { b = o.intensity; k = o.position; } }); const a = k ? wrap(atan2(k.x, k.z) - LIT) : 0; this.turn = abs(a) < 0.6 ? 0 : a; this.way = this.turn && k.x > 0 ? -1 : 1; }      // (way: the one on the half-way line and the one at the boards change sides, no more than that)
    // ---- who does what. The one with the pie's whoever likes one best of that lot
    const B = [7, 8, 9, 10, 11].sort((a, b) => m.men[b].eat - m.men[a].eat), rest = B.slice(1).sort((a, b) => a - b); this.role = {}; this.does = new Array(MEN).fill(''); const give = (s, r) => { this.role[r] = s; this.does[s] = r; };
    give(0, 'keep0'); give(5, 'shoot0'); give(1, 'passA'); give(2, 'passB'); give(3, 'ups'); give(4, 'ham'); give(6, 'keep1'); give(B[0], 'pie'); give(rest[3], 'shoot1'); give(rest[0], 'run'); give(rest[1], 'quad'); give(rest[2], 'mate');
    // ---- the shots: [what they're at, for how long]. Whoever's playing is always in one (by yourself: whoever you picked, not whoever has the ball first)
    const S = [['keep1', 1.2], ['passA', 1.15], ['ups', 1.5], ['ham', 1.05], ['run', 1.15], ['quad', 1.35]], own = F.room ? F.me : ((n) => (n >= 0 ? n : F.me))(m.men.findIndex(q => q.id === F.char)), me = own >= 0 ? this.does[own] : '', k = { shoot1: 0, keep0: 0, shoot0: 0, passB: 1, pie: 3 }[me]; if (k !== undefined) S[k] = [me, S[k][1]];
    this.shots = []; let t = t0; for (const [r, d] of S) { this.shots.push({ r, slot: this.role[r === 'quad' && me === 'mate' ? me : r], at: t, d }); t += d; } this.end = t; const when = (r, into, other) => { const s = this.shots.find(q => q.r === r); return s ? s.at + into : other; };
    // (each round's own start, so the best of it's in the picture)
    this.o = { s1: when('keep1', 0.2, when('shoot1', 0.5, t0 + 0.2)), s0: when('keep0', 0.2, when('shoot0', 0.5, t0 + 1.2)), ps: when('passA', 0.45, when('passB', 0.45, t0 + 0.2)), up: when('ups', 0.42, t0 + 3), ham: when('ham', -0.75, t0 - 1.4) - HAM * 2, la: when('quad', -2.3, t0 + 1) - LAUGH, run: when('run', 0.62 - RUN + 0.16, t0), pie: when('pie', 0.12, t0 + 0.6) };
    this.N = 4 + BALLS * 2; this.b = Array.from({ length: this.N }, () => ({ x: 0, y: -9, z: 0, px: 0, pz: 0, py: 0, q: new THREE.Quaternion(), on: false })); this.eyes = m.men.map(() => ({ x: 0, y: 1, z: 0 })); this.k = {}; this.netAt = -1; this.make(); this.restart(0);
  }
  make() { const b = this.one = this.F.view.root.getObjectByName('fives ball'); this.mesh = new THREE.InstancedMesh(b.geometry, b.material, this.N); this.mesh.name = 'fives ball more'; this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0; this.mesh.visible = false; this.F.view.root.add(this.mesh); this.F.view.also = (dt, shade) => this.draw(dt, shade); }
  restart(t = 0) {
    this.t = t; this.k = {}; this.netAt = -1; this.mf = this.ux = undefined; this.free(); const put = (r, x, z, f) => { const q = this.m.men[this.role[r]]; Object.assign(q, { x, z, face: f, vx: 0, vz: 0, act: 'run', t: 1, strike: null, save: null, low: undefined, clip: '', lay: null, eye: null, sc: '', dx: 0 }); return q; };
    for (const e of [0, 1]) { const z = e ? -1 : 1; put('keep' + e, 0, z * (L - 0.9), z > 0 ? PI : 0); const a = this.spot(e, this.nth(e, t)); put('shoot' + e, a.rx, a.rz, z > 0 ? 0 : PI); }
const c = cos(this.turn), d = sin(this.turn), w = this.way, at = (x, z) => [x * c + z * d, z * c - x * d], mid = (r, x, z, f) => put(r, ...at(x, z), f + this.turn); this.pair = [...at(PAIR[0], PAIR[1]), ...at(PAIR[2], PAIR[3])];
    mid('passA', PAIR[0], PAIR[1], 0); mid('passB', PAIR[2], PAIR[3], 0); mid('ups', 3.4, 1.4, -1.45); mid('ham', 6.2, -4.4, -2.2); mid('quad', -8.6, -6.2, 0.55); mid('mate', -8.6, -6.2, 0.55); put('run', 10.2 * w, 0, 0); put('pie', (W - 1.3) * w, -7.4 * w, -PI / 2 + 0.25 + (w < 0 ? PI : 0)); this.step(1e-4, t); this.one.visible = false;
  }
  free() { for (const b of this.F.view.bodies) if (b) { if (b.g) b.g.told = null; if (b.r) b.r.faceExpr = null; } }
  // ---- small things
  man(r) { return this.m.men[this.role[r]]; }
  body(r) { return this.F.view.bodies[this.role[r]]; }
  tall(r) { const b = this.body(r); return b && b.r ? b.r.height : 1.75; }
  eye(r, x, y, z) { const q = this.man(r), e = this.eyes[q.slot]; e.x = x; e.y = y; e.z = z; q.eye = e; }
  ball(i, x, y, z) { const b = this.b[i]; b.on = true; b.x = x; b.y = max(R, y); b.z = z; }
  face(q, to, dt, rate = 7) { q.face = wrap(q.face + clamp(wrap(to - q.face), -rate * dt, rate * dt)); }
  // off to (x, z), at v or to be there in `left` seconds, no quicker to get going or to stop than people are
  go(q, x, z, v, dt, acc = 7) { const dx = x - q.x, dz = z - q.z, d = hypot(dx, dz), w = d < 0.015 ? 0 : min(v, sqrt(2 * acc * 0.55 * d)), tx = d > 1e-4 ? dx / d * w : 0, tz = d > 1e-4 ? dz / d * w : 0, ax = tx - q.vx, az = tz - q.vz, a = hypot(ax, az), k = a > acc * dt ? acc * dt / a : 1; q.vx += ax * k; q.vz += az * k; q.x += q.vx * dt; q.z += q.vz * dt; return d; }
  strike(q, left, x, y, z, foot, hard, dx, dz, how) { const S = q.sk_ || (q.sk_ = {}), l = hypot(dx, dz) || 1; S.in = max(0, left); S.x = x; S.y = y; S.z = z; S.foot = foot; S.hard = hard; S.dx = dx / l; S.dz = dz / l; S.how = how; q.strike = S; }
  act(q, a) { q.act = a; q.t = 0; if (this.thud && (a === 'kick' || a === 'pass')) this.thud(a === 'kick' ? 'kick' : 'touch', q.x, 0.2, q.z, a === 'kick' ? 0.5 : 0.35); }      // (thud: opening.js hears it)

  // ---- a keeper and whoever's shooting at him. e: which end (0: side 0's). Five balls in a row, one after another, each a few steps along from the last
  nth(e, t) { const o = e ? this.o.s1 : this.o.s0; return floor((t - o) / SHOT); }
  spot(e, n) { const z = e ? -1 : 1, j = clamp(n + 3, 0, BALLS - 1), x = (j - 2) * 0.95 * (e ? 1 : -1), bz = z * (L - 11.2), s = this.sp || (this.sp = {}); s.j = j; s.x = x; s.z = bz; const c = this.hit(e, n), tx = c[0] * (e ? 1 : -1), tz = z * (L - 0.5), dx = tx - x, dz = tz - bz, l = hypot(dx, dz); s.dx = dx / l; s.dz = dz / l; s.tx = tx; s.ty = c[1]; s.tz = tz; s.rx = x - s.dx * 2.5 - s.dz * 0.5 * -z; s.rz = bz - s.dz * 2.5; return s; }
  hit(e, n) { return SAVES[mod(n + (e ? 0 : 5), 5)]; }
  shooting(e, dt, t) {
    const o = e ? this.o.s1 : this.o.s0, k = floor((t - o) / SHOT), u = t - o - k * SHOT, K = this.man('keep' + e), S = this.man('shoot' + e), z = e ? -1 : 1, left = SHOT - u, base = e ? 4 : 4 + BALLS, key = 'n' + e;
    // the one he's hit, on its way, and what came of it
    { const s = this.spot(e, k), c = this.hit(e, k), sg = Math.sign(s.tx) || 1; if (k >= -3 && k < BALLS - 3) { let x, y, zz; if (u < FLY) { const w = u / FLY; x = s.x + (s.tx - s.x) * w; zz = s.z + (s.tz - s.z) * w; y = R + (s.ty - R) * w + 0.5 * G * 0.5 * u * (FLY - u); } else if (c[3] === 'miss') { const g = u - FLY, f = min(1, g / 0.07); x = s.tx - sg * 0.08 * f; zz = s.tz + z * (0.5 + 0.95 * f - 0.35 * sm((g - 0.12) / 0.5)); y = max(R, s.ty - 0.5 * G * max(0, g - 0.1) ** 2 * 0.8); if (this.netAt !== k) { this.netAt = k; const P = this.F.cage; if (P && P.net) P.net(e ? 1 : 0, s.tx, s.ty, 24); } }
      else { const g = u - FLY, v = c[4] ? 7.5 : 5.2, d = v * (1 - Math.exp(-g * 0.75)) / 0.75, up = c[1] > 0.8 ? 2.6 : 1.5; x = clamp(s.tx + sg * d * 0.86, 1.4 - W, W - 1.4); zz = s.tz - z * d * (c[4] ? 0.28 : 0.75); const T = (up + sqrt(up * up + 2 * G * (c[1] - R))) / G; y = g < T ? c[1] + up * g - G * g * g / 2 : R + max(0, 0.9 * (g - T) - G * (g - T) ** 2 / 2); }
      this.ball(base + s.j, x, y, zz); } for (let j = 0; j < BALLS; j++) { const n = j - 3; if (n > k) { const q = this.spot(e, n); this.ball(base + j, q.x, R, q.z); } } }
    if (this.thud && u >= FLY && k >= -3 && k < BALLS - 3 && this.k['h' + e] !== k) { this.k['h' + e] = k; const s = this.spot(e, k); if (u < FLY + 0.15) this.thud('thump', s.tx, s.ty, s.tz, 0.5); }
    // him: on through it, back to the next, a look at the corner he wants, and in
    { const more = k + 1 < BALLS - 3, n = this.spot(e, k + 1), goal = atan2(n.dx, n.dz); let face = goal; if (u < 0.34) { this.go(S, S.x + S.vx, S.z + S.vz, 2.2, dt, 9); } else if (!more) { this.go(S, n.rx, n.rz, 1.2, dt, 4); } else if (left > 0.74) this.go(S, n.rx, n.rz, 2.5, dt, 6); else { const fx = n.x - n.dx * 0.44 + n.dz * 0.13 * 1, fz = n.z - n.dz * 0.44 - n.dx * 0.13 * 1, d = hypot(fx - S.x, fz - S.z), v = clamp(d / max(0.02, left) * 1.04, 0, 5.4), q = d > 1e-3 ? v / d : 0, ax = (fx - S.x) * q - S.vx, az = (fz - S.z) * q - S.vz, a = hypot(ax, az), w = a > 15 * dt ? 15 * dt / a : 1; S.vx += ax * w; S.vz += az * w; S.x += S.vx * dt; S.z += S.vz * dt; }
      this.face(S, face, dt, 8); if (more && left < 0.24) this.strike(S, left, n.x, R, n.z, 'R', 0.85, n.dx, n.dz); else S.strike = null; if (this.k[key] !== k) { if (this.k[key] !== undefined && k >= -3 && k < BALLS - 3) this.act(S, 'kick'); this.k[key] = k; } if (S.act === 'kick' && S.t > 0.45) this.act(S, 'run');
      const near = left < 1.1 || u < 0.1; if (near) this.eye('shoot' + e, n.x, R, n.z); else this.eye('shoot' + e, 0, 1, z * L); }
    // and him: along his line, down for it, up again and back to the middle
    { const c = this.hit(e, k), s = this.spot(e, k), going = k >= -3 && k < BALLS - 3, more_ = k + 1 >= -3 && k + 1 < BALLS - 3, in_ = FLY - u, IN = 0.34, Z = z * (L - 0.9); K.low = K.act === 'run' && (u < 0.3 || left < 0.9); if (going && in_ < IN && in_ > -0.25) { const q = K.sv_ || (K.sv_ = {}); q.in = in_; q.x = s.tx; q.y = c[1]; q.z = s.tz - z * 0.3; q.hands = c[2]; q.end = c[3]; K.save = q; if (c[4] && this.k['d' + e] !== k) { this.k['d' + e] = k; this.act(K, 'dive'); K.dt = IN; K.dx = Math.sign(s.tx - K.x) || 1; K.vx = K.dx * min(5.4, abs(s.tx * 0.8 - K.x) / IN); K.vz = 0; } } else K.save = null;
      if (K.act === 'dive') { K.vx *= max(0, 1 - (K.t > K.dt ? 9 : 0.3) * dt); K.x += K.vx * dt; if (K.t > 1.0) { this.act(K, 'run'); K.vx = 0; } } else this.go(K, going && !c[4] && in_ > -0.1 && in_ < 0.4 ? s.tx * 0.8 : 0, Z, 2.2, dt, 7);
      // (set for it: feet apart, sunk into his knees, hands out; lower still as it's hit)
      const kb = this.body('keep' + e), wait = K.act === 'run' && !K.save && !K.dived && abs(K.x) < 0.3 && hypot(K.vx, K.vz) < 0.12; K.dived = K.act === 'dive'; if (kb && kb.g) { const O = K.set_ || (K.set_ = { top: 0.9, back: -0.06, side: 0, tilt: 0.2, f: [{ x: 0.2, z: 0, yaw: 0.35, k: 0.2 }, { x: -0.2, z: 0, yaw: -0.35, k: -0.2 }] }), rd = going || more_ ? sm((0.9 - left) / 0.5) : 0, now = u < 0.3 ? 1 : rd; O.top = 0.945 - 0.085 * now; O.tilt = 0.1 + 0.16 * now; kb.g.told = wait ? O : null; K.u = wait ? now : 0; K.lay = KEEPS; }
      this.face(K, z > 0 ? PI : 0, dt); const b = this.b[base + (going && u < 1.1 ? s.j : clamp(k + 4, 0, BALLS - 1))]; this.eye('keep' + e, b.x, b.y, b.z); }
  }
  // ---- two of them, first time, back and forth. Never quite where the last one was, so their feet never stop
  passing(dt, t) {
    const o = this.o.ps, k = floor((t - o) / PASS), u = t - o - k * PASS, A = this.man('passA'), B = this.man('passB'), [ax, az, bx, bz] = this.pair, l = hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, off = (n) => 0.13 * sin(n * 2.4 + 0.7) + 0.05 * sin(n * 5.1), C = (n, v) => { const b = mod(n, 2), q = off(n), s = b ? -1 : 1; v.x = (b ? bx : ax) + dx * s * 0.5 + dz * q; v.z = (b ? bz : az) + dz * s * 0.5 - dx * q; return v; }; const from = C(k, V), to = C(k + 1, V2), w = u / PASS, e = w * (1.16 - 0.16 * w); this.ball(0, from.x + (to.x - from.x) * e, R + (mod(k, 5) === 3 ? 4 * w * (1 - w) * 0.35 : 0), from.z + (to.z - from.z) * e);
    for (let i = 0; i < 2; i++) { const q = i ? B : A, mine = mod(k + 1, 2) === i, n = mine ? k + 1 : k + 2, left = (n - k) * PASS - u, s = i ? -1 : 1, c = C(n, V), side = off(n) * s > 0 ? -1 : 1, px = (i ? bx : ax) + dz * off(n) * 0.9 + dz * 0.1 * side * 0, pz = (i ? bz : az) - dx * off(n) * 0.9; if (!(mod(k, 2) === i && u < 0.2)) this.go(q, px, pz, 1.7, dt, 7); else { q.vx *= 0.9; q.vz *= 0.9; q.x += q.vx * dt; q.z += q.vz * dt; } this.face(q, atan2(dx * s, dz * s), dt); const b = this.b[0];
      this.eye(i ? 'passB' : 'passA', b.x, b.y, b.z); if (mine && left < 0.3) { const c1 = C(n + 1, V2); this.strike(q, left, c.x, R, c.z, mod(n, 4) < 2 ? 'R' : 'L', 0.24, c1.x - c.x, c1.z - c.z); } else q.strike = null; if (this.k['p' + i] !== k) { if (this.k['p' + i] !== undefined && mod(k, 2) === i) this.act(q, 'pass'); this.k['p' + i] = k; } if (q.act === 'pass' && q.t > 0.4) this.act(q, 'run'); }
  }
  // ---- keeping it up: foot, foot, other foot, a bit too high, got it. Then, as the picture's on him, it comes off his shin and away: he watches it go, and points after it. He meant that
  ups(dt, t) {
    const q = this.man('ups'), lost = t - this.o.up, b = this.b[1]; q.u = lost; if (this.ux === undefined) { this.ux = q.x; this.uz = q.z; this.uf = q.face; } const s = sin(this.uf), c = cos(this.uf), at = (p, v) => { const x = p[2] + (p[1] === 'R' ? -0.1 : 0.1), z = 0.4; v.x = this.ux + x * c + z * s; v.z = this.uz - x * s + z * c; return v; }, y0 = 0.42; q.lay = UPARMS;
    if (lost < 0) {
      const u = mod(lost, UPT); let i = 0, a = 0; while (i < UPS.length - 1 && u >= a + UPS[i][0]) a += UPS[i++][0]; const T = UPS[i][0], w = u - a, n = UPS[(i + 1) % UPS.length], A = at(UPS[i], V), B = at(n, V2), k = w / T; this.ball(1, A.x + (B.x - A.x) * k, y0 + G / 2 * w * (T - w), A.z + (B.z - A.z) * k);
      const left = T - w; if (left < 0.3) this.strike(q, left, B.x, y0, B.z, n[1], 0.1, s, c, 'up'); else q.strike = null;
    } else {
      // (off his shin: forward and to his right, two bounces and a roll)
      q.strike = null; const A = at(UPS[0], V), dx = s * 0.86 - c * 0.5, dz = c * 0.86 + s * 0.5, e = 2.9 * (1 - Math.exp(-lost * 0.8)) / 0.8, x = A.x + dx * e, z = A.z + dz * e; this.ball(1, x, fall(y0, 1.3, lost), z);
      if (lost > 1.5) { const gx = x - dx * 0.55, gz = z - dz * 0.55; this.go(q, gx, gz, 1.4, dt, 2); this.face(q, atan2(dx, dz), dt, 3); } else q.vx = q.vz = 0;
    }
    if (lost > 0.78 && lost < 1.7) this.eye('ups', q.x + sin(this.uf - 0.15) * 6, 1.25, q.z + cos(this.uf - 0.15) * 6); else this.eye('ups', b.x, b.y, b.z); this.smile('ups', lost > 0.45 && lost < 2.6 ? 0.9 : 0, 0);
  }
  // ---- a hamstring: a heel out in front, down over it with the hands on that leg, and held there. Up, and the other one
  ham(dt, t) {
    const q = this.man('ham'), b = this.body('ham'), k = floor((t - this.o.ham) / HAM), u = t - this.o.ham - k * HAM, O = this.hamO || (this.hamO = { top: 1, back: 0, side: 0, tilt: 0, f: [{}, {}] }), i = mod(k, 2), sd = i ? -1 : 1, d = kf(DOWN, u), F = O.f[i], B = O.f[1 - i]; q.vx = q.vz = 0; if (!b || !b.g) return;
    const out_ = u > 0.12 && u < 4.55; F.x = sd * 0.1; F.z = out_ ? 0.5 : 0.03; F.yaw = sd * 0.06; F.p = -0.42 * sm((u - 0.5) / 0.35) * (1 - sm((u - 4.2) / 0.3)); F.k = 0; B.x = -sd * 0.12; B.z = -0.02; B.yaw = -sd * 0.3; B.p = 0; B.k = -sd * 0.25;
    O.top = 0.975 - 0.15 * d; O.back = -0.2 * d; O.side = -sd * 0.045 * d; O.tilt = 0.8 * d; b.g.told = O; q.u = d; q.w = sd; q.lay = HAMS; const up = u > 1.35 && u < 3.7, a = q.face + (up ? 0.6 : 0); this.eye('ham', q.x + sin(a) * (up ? 5 : 0.9), up ? 1.0 : 0.2, q.z + cos(a) * (up ? 5 : 0.9)); this.smile('ham', 0, 0);
  }
  // ---- a foot held up behind him, a hand on his mate's shoulder; and his mate's telling him something
  quad(dt, t) {
    const A = this.man('quad'), B = this.man('mate'), a = this.body('quad'), b = this.body('mate'), u = mod(t - this.o.la, LAUGH), s = sin(A.face), c = cos(A.face), kA = this.tall('quad') / 1.75; if (this.mf === undefined) { this.mf = A.face - 1.85; B.face = this.mf; B.x = A.x + (0.34 * c + 0.66 * s) * kA; B.z = A.z + (-0.34 * s + 0.66 * c) * kA; } A.vx = A.vz = B.vx = B.vz = 0; if (!a || !b || !a.g || !b.g) return;
    const O = this.quO || (this.quO = { top: 1, back: 0, side: 0, tilt: 0, f: [{ x: 0.07, z: 0, yaw: 0.1, k: 0 }, { x: -0.1, z: 0.0, yaw: -0.1, hx: -0.1, hy: 0.79, hz: -0.25, toe: 0.95, k: 0 }] }), M = this.maO || (this.maO = { top: 1, back: 0, side: 0, tilt: 0, f: [{ x: 0.15, z: 0.06, yaw: 0.28, k: 0.1 }, { x: -0.11, z: -0.03, yaw: -0.12, k: 0 }] });
    const up = kf(HOLD, u), h = kf(FUNNY, u), h2 = kf(FUNNY, u - 0.16); O.f[1].up = up; O.top = 0.985 - 0.012 * up; O.side = 0.085 * sm(up * 1.6); O.tilt = 0.06 * up; a.g.told = O; M.top = 0.975; M.side = -0.05; b.g.told = M; A.u = u; A.up = up; A.h = h2; A.mate = b; A.lay = QUAD; B.u = u; B.h = h; B.lay = MATE; B.mate = a;
    // (who's looking at who: him at his mate, his mate off at whoever it's about till he gets to the end of it)
    const hA = a.r.height, hB = b.r.height; if (u > 1.1) this.eye('quad', B.x, hB * 0.93, B.z); else this.eye('quad', A.x + s * 4, 1.1, A.z + c * 4); if (u > 1.9 && u < 4.9) this.eye('mate', A.x, hA * 0.93, A.z); else this.eye('mate', B.x + sin(this.mf + 0.5) * 6, 1.2, B.z + cos(this.mf + 0.5) * 6);
    this.smile('quad', clamp(h2 * 1.2, 0, 1), 0.75 * clamp(h2 * 1.4 - 0.5, 0, 1)); this.smile('mate', max(0.25, clamp(h * 1.2, 0, 1)), u > 1.0 && u < 2.35 ? 0.22 + 0.2 * sin(u * 17) * sin(u * 6.1) : 0.7 * clamp(h * 1.4 - 0.5, 0, 1));
  }
  // ---- shuttles: flat out, side on into the line, a hand down to it, and away again
  run(dt, t) {
    const q = this.man('run'), b = this.body('run'), k = floor((t - this.o.run) / RUN), u = t - this.o.run - k * RUN, d = mod(k, 2) ? -1 : 1, A = 7.5, D = RUNL, vm = 4.9, ta = vm / A, da = vm * ta / 2, tm = (D - 2 * da) / vm, T = 2 * ta + tm; let x, v; if (u < ta) { v = A * u; x = v * u / 2; } else if (u < ta + tm) { v = vm; x = da + vm * (u - ta); } else if (u < T) { const w = T - u; v = A * w; x = D - v * w / 2; } else { v = 0; x = D; }
    q.x = 10.2; q.z = d * (x - D / 2) - D / 2; q.vx = 0; q.vz = d * v; const in_ = sm((u - (T - 0.42)) / 0.4), off = sm(u / 0.34), to = d > 0 ? 0 : PI; q.face = wrap(to - d * PI / 2 * in_ - d * -PI / 2 * (off - 1)); q.u = sm((u - (T - 0.34)) / 0.34) + (1 - sm(u / 0.3)) * (u < 0.3 ? 1 : 0); if (u > 0.3 && u < T - 0.34) q.u = 0;
    q.w = (u < 0.5 ? -d : d) > 0 ? 1 : -1; const O = this.ruO || (this.ruO = { sink: 0, tilt: 0 }); O.sink = 0.36 * q.u; O.tilt = 0.4 * q.u; if (b && b.g) b.g.told = O; q.lay = TOUCH; const w = this.way; if (w < 0) { q.x = -q.x; q.z = -q.z; q.vz = -q.vz; q.face = wrap(q.face + PI); } const e = u > T - 0.5 || u < 0.15; this.eye('run', 10.2 * w, e ? 0 : 1.2, w * (e ? (u < 0.5 ? -d : d) * D / 2 - D / 2 : d * 14)); this.smile('run', 0, e ? 0.1 : 0.3);
  }
  smile(r, smile, jaw) { const b = this.body(r); if (!b || !b.r) return; const f = this.fc || (this.fc = {}), o = f[r] || (f[r] = { smile: 0, jaw: 0, left: 0 }); o.smile = smile; o.jaw = jaw; b.r.faceExpr = o; }
  // ---- and him. A bite, a good look at what's left of it, another
  pie(dt, t) { const q = this.man('pie'), u = mod(t - this.o.pie, PIE); q.act = 'eat'; q.sc = 'pie'; q.t = -0.1; q.u = u; q.lay = EATING; if (u < 0.35 || u > PIE - 0.3) this.eye('pie', q.x - 3 * this.way, 0.9, q.z); else if (u > 1.7 && u < 2.7) this.eye('pie', q.x - 0.5 * this.way, 1.1, q.z + 0.1); else this.eye('pie', -2 * this.way, 0.6, q.z + 1); }

  step(dt, t) {
    dt = max(1e-4, min(0.1, dt)); this.t = t; this.m.t = t; for (const q of this.m.men) q.t += dt; for (const b of this.b) b.on = false; this.shooting(0, dt, t); this.shooting(1, dt, t); this.passing(dt, t); this.ups(dt, t); this.ham(dt, t); this.quad(dt, t); this.run(dt, t); this.pie(dt, t); const b = this.b[0]; Object.assign(this.m.ball, { x: b.x, y: b.y, z: b.z, owner: -1 });
  }
  // the balls: each turning as far as it's gone
  draw(dt, shade) {
    let n = 0; for (const b of this.b) { if (!b.on) continue; if (b.hand >= 0) { const o = this.F.view.bodies[b.hand]; if (o && o.r.parts.lArmL) { o.r.grip('lArmL', V); o.r.grip('lArmR', V2); V.add(V2).multiplyScalar(0.5); b.x = V.x + sin(o.yaw) * 0.05; b.y = V.y - FY; b.z = V.z + cos(o.yaw) * 0.05; } }
      const dx = b.x - b.px, dy = b.y - b.py, dz = b.z - b.pz, l = hypot(dx, dz); if (l > 1e-5 && l < 2) { V.set(dz / l, 0, -dx / l); b.q.premultiply(Q.setFromAxisAngle(V, l / R * (b.y > R + 0.05 ? 0.35 : 1))).normalize(); } b.px = b.x; b.py = b.y; b.pz = b.z; M4.compose(V.set(b.x, b.y + FY + R * 0.2, b.z), b.q, ONE); this.mesh.setMatrixAt(n++, M4); const h = max(0, b.y - R); shade(b.x, b.z, 0.44 + 0.3 * min(1, h / 3), 0, 1.5 / (1 + 2.6 * h) + 0.12); }
    this.mesh.count = n; this.mesh.visible = n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.one.visible = false;
  }
  // ---- the camera for a shot: p, l and how wide, each with a slow push or drift of its own. Nobody's size is taken for granted: it goes by how tall they are
  shotAt(t) { for (let i = 0; i < this.shots.length; i++) if (t < this.shots[i].at + this.shots[i].d) return i; return -1; }
  look(i, t, tall, out) {
    const s = this.shots[i], u = clamp((t - s.at) / s.d, 0, 1), q = this.m.men[s.slot], b = this.F.view.bodies[s.slot], h = b && b.r ? b.r.height : 1.75, k = h / 1.75; if (s.x === undefined) { s.x = q.x; s.z = q.z; s.f = q.face; } const { p, l } = out, from = (a, d, y, at, show, pan = 0, x = s.x, z = s.z) => { const f = s.f + a; p.set(x + sin(f) * d, y, z + cos(f) * d); l.set(x + cos(f) * pan, at, z - sin(f) * pan); out.fov = 2 * atan(show / 2 / d) * 180 / PI; };
    const e = u - 0.5; switch (s.r) {
      case 'keep1': case 'keep0': { const c = this.hit(s.r === 'keep1' ? 1 : 0, 0), z = s.r === 'keep1' ? -1 : 1; from(0.22 * (c[0] > 0 ? 1 : -1) + 0.05 * e, 7.8 - 0.5 * u, 0.5, 0.95, tall ? 4.9 : 2.9, 0, c[0] * 0.5, z * (L - 0.9)); break; }
      case 'ham': from(0.98 - 0.12 * e, 4.9 - 0.3 * u, 0.62 * k, 0.74 * k, (tall ? 2.2 : 1.8) * k, 0, s.x + 0.15 * sin(s.f), s.z + 0.15 * cos(s.f)); break;
      case 'quad': { const B = this.man('mate'), x = (q.x + B.x) / 2, z = (q.z + B.z) / 2; s.f = this.man('quad').face; from(-1.08 + 0.1 * e, 5.2 - 0.3 * u, 1.0 * k, 0.95 * k, (tall ? 3.25 : 2.1) * k, 0, x - 0.1 * sin(s.f), z - 0.1 * cos(s.f)); break; }
      case 'run': { const w = this.way; p.set(w * (10.2 - 1.5 - 0.2 * e), 0.55, w * (3.7 - 0.2 * u)); l.set(w * 10.2, 0.72 * k, w * -0.3); out.fov = tall ? 42 : 30; break; }
      case 'ups': from(0.34 - 0.1 * e, 5.4 - 0.35 * u, 0.5, 0.88 * k, (tall ? 2.7 : 2.25) * k, -0.16); break;
      case 'pie': from(0.42 - 0.1 * e, 3.6 - 0.25 * u, 1.35 * k, 1.28 * k, (tall ? 1.5 : 1.15) * k); break;
      case 'shoot1': case 'shoot0': { const n = this.spot(s.r === 'shoot1' ? 1 : 0, 0), x = n.x, z = n.z, f = atan2(n.dx, n.dz); const a = f + 0.34 - 0.06 * e, D = 6.6 - 0.4 * u; p.set(x + sin(a) * D, 0.5, z + cos(a) * D); l.set(x - n.dx * 0.7, 0.9 * k, z - n.dz * 0.7); out.fov = 2 * atan((tall ? 2.95 : 2.3) / 2 / 6.6) * 180 / PI; break; }
      // (both of them: his mate near to, from behind, all of him; him past that, facing us, and the ball going from one to the other)
      case 'passA': case 'passB': { const o = this.man(s.r === 'passA' ? 'passB' : 'passA'); if (s.ox === undefined) { s.ox = o.x; s.oz = o.z; } const dx = s.ox - s.x, dz = s.oz - s.z, d = hypot(dx, dz), ux = dx / d, uz = dz / d, sd = tall ? 1.2 : 1.7, D = 4.3 - 0.25 * u, w = sd + 0.1 * e, q = tall ? 0.5 : 0.7; p.set(s.ox + ux * D + uz * w, 0.7, s.oz + uz * D - ux * w); l.set(s.x - uz * q, 0.84 * k, s.z + ux * q); out.fov = tall ? 29 : 24; break; }
      default: from(0.5 + 0.1 * e, 5.4 - 0.3 * u, 0.6, 0.9 * k, (tall ? 2.6 : 2.2) * k); }
    return s;
  }
  stop() { this.free(); const v = this.F.view; if (v) { v.also = null; if (this.one) this.one.visible = true; } if (this.mesh) { this.mesh.removeFromParent(); this.mesh.dispose(); this.mesh = null; } for (const q of this.m.men) { q.clip = ''; q.lay = null; } if (v) for (const b of v.bodies) if (b && b.g && b.g.end && b.g.taking && b.g.taking()) b.g.end(); }
  dispose() { this.stop(); }
}
// arms: out a bit for his balance, the one over the standing foot higher; the ball up and out off his chest; a pie held like it matters, and up to his mouth
const UPARMS = (b, dt, m) => { const gone = m.u; if (gone > 0) { const k = kf(MEANT, gone), a = 1 - sm(gone / 0.4); if (a > 0) b.both(0.62, -0.72, 0.12, 0.5, -0.35, 0.62, 0.75 * a); b.arm('R', -0.55, -0.28, 0.85, -0.5, -0.3, 0.9, k); b.lean(0.05 * k, -0.12 * k, 0); b.nod(-0.12 * kf(NODS, gone)); b.curl(0.3); return; } const S = m.strike, k = S ? sm(1 - S.in / 0.27) : 0, r = S && S.foot === 'R' ? 1 : 0; b.arm('L', 0.62, -0.72 + 0.22 * k * r, 0.12, 0.5, -0.35 + 0.2 * k * r, 0.62, 0.75); b.arm('R', -0.62, -0.72 + 0.22 * k * (1 - r), 0.12, -0.5, -0.35 + 0.2 * k * (1 - r), 0.62, 0.75); b.curl(0.25); };
const HAMS = (b, dt, m) => { const d = m.u, k = b.kH, w = sm(d * 1.3), x = m.w * 0.1 * k; if (w <= 0) return; b.lean(0.88 * d, 0, 0); b.nod(-0.55 * d); b.reach('L', x + 0.06 * k, 0.6 * k - 0.17 * k * d, 0.35 * k, w, 0.9); b.reach('R', x - 0.06 * k, 0.6 * k - 0.17 * k * d, 0.35 * k, w, 0.9); b.curl(0.35); };
// (the hand on his shoulder, the other on his own foot; and a good laugh)
const QUAD = (b, dt, m) => { const k = b.kH, h = m.h, M = m.mate, U = M.r.parts.uArmR, s = sin(b.yaw), c = cos(b.yaw), w = kf(LEAN, m.u); b.lean(0.15 * h - 0.02, 0.06 * w, 0); b.nod(0.16 * h); if (w > 0 && U) { const p = U.body.position, C = M.r.parts.chest.body.position, x = p.x * 0.72 + C.x * 0.28 - b.r.root.x, z = p.z * 0.72 + C.z * 0.28 - b.r.root.z; b.reach('L', x * c - z * s, p.y + 0.13 * M.kH, x * s + z * c, w, 0.5); }
  const g = m.up; if (g > 0) { const q = sm((g - 0.25) / 0.6); b.reach('R', -0.12 * k, 0.83 * k, -0.33 * k, q, 1.2); } b.curl(0.45); };
const MATE = (b, dt, m) => { const k = b.kH, u = m.u, h = m.h, t = kf(TELL, u); b.lean(-0.1 * kf(BACK, u) + 0.16 * kf(FORE, u), -0.06, 0); b.nod(-0.24 * kf(BACK, u) + 0.16 * kf(FORE, u)); b.arm('L', 0.42, -0.78, 0.38, -0.05, 0.2, 0.95, t * 0.9); const j = kf(BELLY, u); if (j > 0) b.reach('L', 0.03 * k, 1.03 * k, 0.24 * k, j, 0.9); b.curl(0.3); };
const TOUCH = (b, dt, m) => { const w = m.u, k = b.kH; if (w <= 0) return; b.lean(1.12 * w, m.w * 0.35 * w, -m.w * 0.3 * w); b.nod(-0.45 * w); b.reach(m.w > 0 ? 'L' : 'R', m.w * 0.36 * k, 0.05, 0.3 * k, w, 0.5); b.curl(0.2); };
// numbers by time, each eased into the next: [when, what, when, what ...]
const kf = (K, u) => { const n = K.length; if (u <= K[0]) return K[1]; for (let i = 2; i < n; i += 2) if (u < K[i]) return K[i - 1] + (K[i + 1] - K[i - 1]) * sm((u - K[i - 2]) / (K[i] - K[i - 2])); return K[n - 1]; };
const DOWN = [0.55, 0, 1.45, 1, 3.75, 1, 4.5, 0], HOLD = [0.5, 0, 1.15, 1, 5.9, 1, 6.5, 0], LEAN = [0.15, 0, 0.6, 1, 6.5, 1, 7, 0], FUNNY = [2.35, 0, 2.6, 1, 3.5, 0.85, 4.6, 0.15, 5.4, 0], BACK = [2.3, 0, 2.62, 1, 2.95, 0.7, 3.25, 0], FORE = [2.95, 0, 3.35, 1, 3.7, 0.8, 4.5, 0], TELL = [0.7, 0, 1.1, 1, 1.55, 0.7, 1.85, 1, 2.3, 1, 2.7, 0], BELLY = [2.75, 0, 3.2, 1, 3.9, 1, 4.6, 0], MEANT = [0.38, 0, 0.72, 1, 1.35, 1, 1.9, 0], NODS = [0.8, 0, 1, 1, 1.2, 0], RUNL = 6.4;
// how high something that's fallen from y0, going up at v, is after t: it bounces back a bit over half as fast
const fall = (y0, v, t) => { let y = y0, w = t; for (let n = 0; n < 6; n++) { const T = (v + sqrt(v * v + 2 * G * (y - R))) / G; if (w < T) return y + v * w - G * w * w / 2; w -= T; v = (G * T - v) * 0.55; y = R; if (v < 0.35) break; } return R; };
const KEEPS = (b, dt, m) => { const k = b.kH, w = b.g.poW || 0, h = (m.kw || 0) + (m.u - (m.kw || 0)) * min(1, dt * 7); m.kw = h; if (w * h < 0.01) return; b.lean(0.2 * h * w, 0, 0); b.nod(-0.26 * h * w); b.reach('L', 0.33 * k, 0.92 * k, 0.36 * k, h * w, 1); b.reach('R', -0.33 * k, 0.92 * k, 0.36 * k, h * w, 1); b.curl(0.12); };
const EATING = (b, dt, m) => { const u = m.u, kH = b.kH; b.reach('R', -0.13 * kH, 1.14 * kH, 0.3 * kH, 1, 0.5); b.arm('L', 0.3, -0.95, 0.06, 0.05, -0.55, 0.85, 0.55); const k = sm(u / 0.42) * (1 - sm((u - 0.85) / 0.5)); if (k > 0) b.mouth('R', k, 0); };
