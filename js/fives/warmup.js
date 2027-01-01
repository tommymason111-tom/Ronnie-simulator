// KICK ABOUT: THE WARM-UP (docs/kickabout-opening.md). What all twelve are doing out there before the match, for js/fives/opening.js's cameras. It's a match of its own
// that's never played: the same people, in the same slots, told where to be and what to do, so js/fives/view.js draws them just as it does in play: real recorded movement,
// boots and hands on the ball (man.strike, man.save: docs/kickabout.md). Everything's worked out from how far into the opening it is, so it's the same on every phone, and each of
// them gets to the best of it as the picture cuts to them (the shots: who, doing what, from when, for how long).
//   const W = new Warmup(F, t0);   W.step(dt, t);   W.draw(shade)  the balls, once everybody's been drawn;   W.look(i, u, tall, out)   the camera for shot i, u through it (0 to 1)
// ROLES: two keepers being shot at, a pair pinging it first time, one keeping it up, one touching his toes, two at headers, one waving at the stand, and one finishing a pie.
import * as THREE from 'three';
import { Match, PITCH } from './sim.js';
import { SIDE, MEN } from './data.js';

const { L, R, GW } = PITCH, { sin, cos, min, max, abs, atan2, hypot, PI, floor, sqrt, tan, atan } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), mod = (a, n) => ((a % n) + n) % n, FY = 0.02, G = 9.8;
// how long each of these goes round for, and how far into it the picture's best taken from
const PASS = 0.86, SHOT = 2.55, FLY = 0.5, HEAD = 2.9, TOE = 7.4, WAVE = 5.2, PIE = 3.3, BALLS = 5;
// where a shot goes (across, as the keeper sees it: + his left; how high), what with, what comes of it, whether he has to go down for it
const SAVES = [[0.5, 1.15, 2, 'parry', 0], [-1.45, 0.45, 1, 'parry', 1], [1.3, 0.95, 1, 'parry', 1], [-0.35, 1.75, 2, 'parry', 0], [1.5, 0.3, 1, 'parry', 1]], CORNER = [1.72, 1.62, 1, 'miss', 1];
const UPS = [[0.52, 'R', 0.05], [0.5, 'L', -0.05], [0.56, 'R', 0.1], [0.5, 'R', 0.02], [0.66, 'L', -0.08], [0.5, 'R', 0.04]], UPT = UPS.reduce((a, u) => a + u[0], 0);      // (keeping it up: how long till the next touch, which foot, how far across)
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);

export class Warmup {
  // t0: when the first cut comes
  constructor(F, t0 = 7.1) {
    const i = F.info_; this.F = F; this.m = new Match({ seed: i.seed, sides: i.sides, opts: { ...i.opts } }); const m = this.m; m.phase = 'warm'; m.set = null; m.ball.owner = -1; m.ghost = true; this.t = 0; this.pace = { x: 0, z: 0 };
    // ---- who does what. The one with the pie's whoever likes one best of that lot
    const B = [7, 8, 9, 10, 11].sort((a, b) => m.men[b].eat - m.men[a].eat), rest = B.slice(1).sort((a, b) => a - b); this.role = {}; this.does = new Array(MEN).fill(''); const give = (s, r) => { this.role[r] = s; this.does[s] = r; };
    give(0, 'keep0'); give(5, 'shoot0'); give(1, 'passA'); give(2, 'passB'); give(3, 'ups'); give(4, 'toes'); give(6, 'keep1'); give(B[0], 'pie'); give(rest[3], 'shoot1'); give(rest[0], 'wave'); give(rest[1], 'throw'); give(rest[2], 'head');
    // ---- the shots: [what they're at, for how long]. Whoever's playing is always in one
    const S = [['keep1', 1.25], ['toes', 1.1], ['ups', 1.25], ['head', 1.1], ['pie', 1.15], ['corner', 1.15]], me = F.me >= 0 ? this.does[F.me] : ''; if (me && !S.some(s => s[0] === me) && !(me === 'keep0' || me === 'shoot0')) S[{ passA: 1, passB: 1, wave: 1, throw: 3, shoot1: 0 }[me] ?? 1] = [me, 1.2];
    this.shots = []; let t = t0; for (const [r, d] of S) { this.shots.push({ r, slot: this.role[r === 'corner' ? (F.me === 0 ? 'keep0' : 'shoot0') : r], at: t, d }); t += d; } this.end = t; const when = (r, into, other) => { const s = this.shots.find(q => q.r === r); return s ? s.at + into : other; };
    // (each round's own start, so the best of it's in the picture)
    this.o = { s1: when('keep1', 0.62, when('shoot1', 0.5, t0 + 0.3)), s0: when('corner', 0.5, t0 + 5), ps: when('passA', 0.45, when('passB', 0.45, t0 + 0.2)), up: when('ups', 0.1, t0), hd: when('head', 0.58 - 0.62, when('throw', 0.3, t0 + 2)), toe: when('toes', -1.05, t0 - 2), wv: when('wave', -0.5, t0 - 1.2), pie: when('pie', 0.12, t0 + 0.6) };
    this.N = 4 + BALLS * 2; this.b = Array.from({ length: this.N }, () => ({ x: 0, y: -9, z: 0, px: 0, pz: 0, py: 0, q: new THREE.Quaternion(), on: false })); this.eyes = m.men.map(() => ({ x: 0, y: 1, z: 0 })); this.k = {}; this.netAt = -1; this.make(); this.restart(0);
  }
  make() { const b = this.F.view.ball; this.mesh = new THREE.InstancedMesh(b.geometry, b.material, this.N); this.mesh.name = 'fives ball more'; this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0; this.mesh.visible = false; this.F.view.root.add(this.mesh); this.F.view.also = (dt, shade) => this.draw(dt, shade); }
  restart(t = 0) {
    this.t = t; this.k = {}; this.netAt = -1; const put = (r, x, z, f) => { const q = this.m.men[this.role[r]]; Object.assign(q, { x, z, face: f, vx: 0, vz: 0, act: 'run', t: 1, strike: null, save: null, low: undefined, clip: '', lay: null, eye: null, sc: '', dx: 0 }); return q; };
    for (const e of [0, 1]) { const z = e ? -1 : 1; put('keep' + e, 0, z * (L - 0.9), z > 0 ? PI : 0); const a = this.spot(e, this.nth(e, t)); put('shoot' + e, a.rx, a.rz, z > 0 ? 0 : PI); }
    put('passA', -6.4, 2.2, 0); put('passB', -1.4, -2.2, 0); put('ups', 3.4, 1.4, -2.3); put('toes', 6.2, -4.4, -2.2); put('throw', -8.4, -5.2, 0); put('head', -6.3, -8.4, 0); put('wave', 9.6, 2.5, PI / 2); put('pie', 12.7, -7.4, -PI / 2 + 0.25); this.step(1e-4, t); this.F.view.ball.visible = false;
  }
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
  act(q, a) { q.act = a; q.t = 0; }

  // ---- a keeper and whoever's shooting at him. e: which end (0: side 0's). Five balls in a row, one after another, each a few steps along from the last
  nth(e, t) { const o = e ? this.o.s1 : this.o.s0; return floor((t - o) / SHOT); }
  spot(e, n) { const z = e ? -1 : 1, j = clamp(n + 3, 0, BALLS - 1), x = (j - 2) * 0.95 * (e ? 1 : -1), bz = z * (L - 11.2), s = this.sp || (this.sp = {}); s.j = j; s.x = x; s.z = bz; const c = this.hit(e, n), tx = c[0] * (e ? 1 : -1), tz = z * (L - 0.5), dx = tx - x, dz = tz - bz, l = hypot(dx, dz); s.dx = dx / l; s.dz = dz / l; s.tx = tx; s.ty = c[1]; s.tz = tz; s.rx = x - s.dx * 2.5 - s.dz * 0.5 * -z; s.rz = bz - s.dz * 2.5; return s; }
  hit(e, n) { return !e && n === 0 ? CORNER : SAVES[mod(n, 5)]; }
  shooting(e, dt, t) {
    const o = e ? this.o.s1 : this.o.s0, k = floor((t - o) / SHOT), u = t - o - k * SHOT, K = this.man('keep' + e), S = this.man('shoot' + e), z = e ? -1 : 1, left = SHOT - u, base = e ? 4 : 4 + BALLS, key = 'n' + e;
    // the one he's hit, on its way, and what came of it
    { const s = this.spot(e, k), c = this.hit(e, k), sg = Math.sign(s.tx) || 1; if (k >= -3 && k < BALLS - 3) { let x, y, zz; if (u < FLY) { const w = u / FLY; x = s.x + (s.tx - s.x) * w; zz = s.z + (s.tz - s.z) * w; y = R + (s.ty - R) * w + 0.5 * G * 0.5 * u * (FLY - u); } else if (c[3] === 'miss') { const g = u - FLY, f = min(1, g / 0.07); x = s.tx - sg * 0.08 * f; zz = s.tz + z * (0.5 + 0.95 * f - 0.35 * sm((g - 0.12) / 0.5)); y = max(R, s.ty - 0.5 * G * max(0, g - 0.1) ** 2 * 0.8); if (this.netAt !== k) { this.netAt = k; const P = this.F.cage; if (P && P.net) P.net(e ? 1 : 0, s.tx, s.ty, 24); } }
      else { const g = u - FLY, v = c[4] ? 7.5 : 5.2, d = v * (1 - Math.exp(-g * 0.75)) / 0.75, up = c[1] > 0.8 ? 2.6 : 1.5; x = clamp(s.tx + sg * d * 0.86, -12.6, 12.6); zz = s.tz - z * d * (c[4] ? 0.28 : 0.75); const T = (up + sqrt(up * up + 2 * G * (c[1] - R))) / G; y = g < T ? c[1] + up * g - G * g * g / 2 : R + max(0, 0.9 * (g - T) - G * (g - T) ** 2 / 2); }
      this.ball(base + s.j, x, y, zz); } for (let j = 0; j < BALLS; j++) { const n = j - 3; if (n > k) { const q = this.spot(e, n); this.ball(base + j, q.x, R, q.z); } } }
    // him: on through it, back to the next, a look at the corner he wants, and in
    { const more = k + 1 < BALLS - 3, n = this.spot(e, k + 1), goal = atan2(n.dx, n.dz); let face = goal; if (u < 0.34) { this.go(S, S.x + S.vx, S.z + S.vz, 2.2, dt, 9); } else if (!more) { this.go(S, n.rx, n.rz, 1.2, dt, 4); } else if (left > 0.74) this.go(S, n.rx, n.rz, 2.5, dt, 6); else { const fx = n.x - n.dx * 0.44 + n.dz * 0.13 * 1, fz = n.z - n.dz * 0.44 - n.dx * 0.13 * 1, d = hypot(fx - S.x, fz - S.z), v = clamp(d / max(0.02, left) * 1.04, 0, 5.4), q = d > 1e-3 ? v / d : 0, ax = (fx - S.x) * q - S.vx, az = (fz - S.z) * q - S.vz, a = hypot(ax, az), w = a > 15 * dt ? 15 * dt / a : 1; S.vx += ax * w; S.vz += az * w; S.x += S.vx * dt; S.z += S.vz * dt; }
      this.face(S, face, dt, 8); if (more && left < 0.24) this.strike(S, left, n.x, R, n.z, 'R', 0.85, n.dx, n.dz); else S.strike = null; if (this.k[key] !== k) { if (this.k[key] !== undefined && k >= -3 && k < BALLS - 3) this.act(S, 'kick'); this.k[key] = k; } if (S.act === 'kick' && S.t > 0.45) this.act(S, 'run');
      const near = left < 1.1 || u < 0.1; if (near) this.eye('shoot' + e, n.x, R, n.z); else this.eye('shoot' + e, 0, 1, z * L); }
    // and him: along his line, down for it, up again and back to the middle
    { const c = this.hit(e, k), s = this.spot(e, k), going = k >= -3 && k < BALLS - 3, in_ = FLY - u, IN = 0.34, Z = z * (L - 0.9); K.low = K.act === 'run' && (u < 0.3 || left < 0.9); if (going && in_ < IN && in_ > -0.25) { const q = K.sv_ || (K.sv_ = {}); q.in = in_; q.x = s.tx; q.y = c[1]; q.z = s.tz - z * 0.3; q.hands = c[2]; q.end = c[3]; K.save = q; if (c[4] && this.k['d' + e] !== k) { this.k['d' + e] = k; this.act(K, 'dive'); K.dt = IN; K.dx = Math.sign(s.tx - K.x) || 1; K.vx = K.dx * min(5.4, abs(s.tx * 0.8 - K.x) / IN); K.vz = 0; } } else K.save = null;
      if (K.act === 'dive') { K.vx *= max(0, 1 - (K.t > K.dt ? 9 : 0.3) * dt); K.x += K.vx * dt; if (K.t > 1.0) { this.act(K, 'run'); K.vx = 0; } } else this.go(K, going && !c[4] && in_ > -0.1 && in_ < 0.4 ? s.tx * 0.8 : 0, Z, 2.2, dt, 7);
      this.face(K, z > 0 ? PI : 0, dt); const b = this.b[base + (going && u < 1.1 ? s.j : clamp(k + 4, 0, BALLS - 1))]; this.eye('keep' + e, b.x, b.y, b.z); }
  }
  // ---- two of them, first time, back and forth. Never quite where the last one was, so their feet never stop
  passing(dt, t) {
    const o = this.o.ps, k = floor((t - o) / PASS), u = t - o - k * PASS, A = this.man('passA'), B = this.man('passB'), ax = -6.4, az = 2.2, bx = -1.4, bz = -2.2, l = hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, off = (n) => 0.34 * sin(n * 2.4 + 0.7) + 0.12 * sin(n * 5.1), C = (n, v) => { const b = mod(n, 2), q = off(n), s = b ? -1 : 1; v.x = (b ? bx : ax) + dx * s * 0.5 + dz * q; v.z = (b ? bz : az) + dz * s * 0.5 - dx * q; return v; }; const from = C(k, V), to = C(k + 1, V2), w = u / PASS, e = w * (1.16 - 0.16 * w); this.ball(0, from.x + (to.x - from.x) * e, R + (mod(k, 5) === 3 ? 4 * w * (1 - w) * 0.35 : 0), from.z + (to.z - from.z) * e);
    for (let i = 0; i < 2; i++) { const q = i ? B : A, mine = mod(k + 1, 2) === i, n = mine ? k + 1 : k + 2, left = (n - k) * PASS - u, s = i ? -1 : 1, c = C(n, V), side = off(n) * s > 0 ? -1 : 1, px = (i ? bx : ax) + dz * off(n) * 0.9 + dz * 0.1 * side * 0, pz = (i ? bz : az) - dx * off(n) * 0.9; if (!(mod(k, 2) === i && u < 0.2)) this.go(q, px, pz, 1.7, dt, 7); else { q.vx *= 0.9; q.vz *= 0.9; q.x += q.vx * dt; q.z += q.vz * dt; } this.face(q, atan2(dx * s, dz * s), dt); const b = this.b[0];
      this.eye(i ? 'passB' : 'passA', b.x, b.y, b.z); if (mine && left < 0.3) { const c1 = C(n + 1, V2); this.strike(q, left, c.x, R, c.z, mod(n, 4) < 2 ? 'R' : 'L', 0.24, c1.x - c.x, c1.z - c.z); } else q.strike = null; if (this.k['p' + i] !== k) { if (this.k['p' + i] !== undefined && mod(k, 2) === i) this.act(q, 'pass'); this.k['p' + i] = k; } if (q.act === 'pass' && q.t > 0.4) this.act(q, 'run'); }
  }
  // ---- keeping it up: foot, foot, other foot, a bit too high, got it
  ups(dt, t) {
    const q = this.man('ups'), u = mod(t - this.o.up, UPT); let i = 0, a = 0; while (i < UPS.length - 1 && u >= a + UPS[i][0]) a += UPS[i++][0]; const T = UPS[i][0], w = u - a, n = UPS[(i + 1) % UPS.length], s = sin(q.face), c = cos(q.face), at = (p, v) => { const x = p[2] + (p[1] === 'R' ? -0.1 : 0.1), z = 0.4; v.x = q.x + x * c + z * s; v.z = q.z - x * s + z * c; return v; }, A = at(UPS[i], V), B = at(n, V2), y0 = 0.4, k = w / T; this.ball(1, A.x + (B.x - A.x) * k, y0 + G / 2 * w * (T - w), A.z + (B.z - A.z) * k);
    const b = this.b[1]; this.eye('ups', b.x, b.y, b.z); const left = T - w; if (left < 0.27) this.strike(q, left, B.x, y0, B.z, n[1], 0.1, s, c, 'up'); else q.strike = null; q.lay = UPARMS;
  }
  // ---- headers: a soft one up, back on to the hands that threw it
  heading(dt, t) {
    const T = this.man('throw'), H = this.man('head'), o = this.o.hd, k = floor((t - o) / HEAD), u = t - o - k * HEAD, dx = H.x - T.x, dz = H.z - T.z, l = hypot(dx, dz), ux = dx / l, uz = dz / l, hy = this.tall('head') * 0.945 + 0.05, UP = 0.62, DN = 0.6; this.face(T, atan2(dx, dz), dt); this.face(H, atan2(-dx, -dz), dt);
    const rx = T.x + ux * 0.5, rz = T.z + uz * 0.5, ry = 1.35, cx = H.x - ux * 0.24, cz = H.z - uz * 0.24, gx = T.x + ux * 0.42, gy = 1.12, gz = T.z + uz * 0.42; T.u = u; T.lay = THROW; const fl = (x0, y0, z0, x1, y1, z1, T_, w) => { const k_ = w / T_; this.ball(2, x0 + (x1 - x0) * k_, y0 + (y1 - y0) * k_ + G / 2 * w * (T_ - w), z0 + (z1 - z0) * k_); };
    if (u < UP) fl(rx, ry, rz, cx, hy, cz, UP, u); else if (u < UP + DN) fl(cx, hy, cz, gx, gy, gz, DN, u - UP); else { this.b[2].on = true; this.b[2].hand = T.slot; } if (u < UP + DN) this.b[2].hand = -1;
    const left = UP - u; if (left < 0.34 && left > 0) this.strike(H, left, cx, hy, cz, 'H', 0.3, -ux, -uz); else H.strike = null; if (this.k.h !== (u >= UP ? k : k - 1)) { if (this.k.h !== undefined && u >= UP) this.act(H, 'header'); this.k.h = u >= UP ? k : k - 1; } if (H.act === 'header' && H.t > 0.5) this.act(H, 'run');
    const in_ = UP + DN - u; if (in_ < 0.3 && in_ > -0.24) { const q = T.sv_ || (T.sv_ = {}); q.in = in_; q.x = gx; q.y = gy; q.z = gz; q.hands = 2; q.end = 'catch'; T.save = q; } else T.save = null; const b = this.b[2]; if (b.hand < 0 || b.hand === undefined) { this.eye('throw', b.x, b.y, b.z); this.eye('head', b.x, b.y, b.z); } else { this.eye('throw', H.x, 1.6, H.z); this.eye('head', T.x, 1.25, T.z); }
  }
  // ---- recorded: somebody really touching his toes, somebody really waving (js/fives/moves.js take). They go where he went
  taking(r, name, len, o, dt, t, from = 0) {
    const q = this.man(r), b = this.body(r); if (!b || !b.g.take) return; const k = floor((t - o) / len), u = t - o - k * len; if (this.k[r] !== k || this.k[r + 'b'] !== b.n0) { this.k[r] = k; if (b.first || !b.ready) { this.k[r] = NaN; return; } if (b.g.take(name, { from: from + u })) q.eye = false; } if (b.g.taking()) { q.eye = false; b.g.pace(this.pace); const s = sin(b.yaw), c = cos(b.yaw), x = this.pace.x, z = this.pace.z; q.vx = x * c + z * s; q.vz = -x * s + z * c; } else { q.eye = null; q.vx = q.vz = 0; } q.x += q.vx * dt; q.z += q.vz * dt; 
  }
  // ---- and him. A bite, a good look at what's left of it, another
  pie(dt, t) { const q = this.man('pie'), u = mod(t - this.o.pie, PIE); q.act = 'eat'; q.sc = 'pie'; q.t = -0.1; q.u = u; q.lay = EATING; if (u < 0.35 || u > PIE - 0.3) this.eye('pie', q.x - 3, 0.9, q.z); else if (u > 1.7 && u < 2.7) this.eye('pie', q.x - 0.5, 1.1, q.z + 0.1); else this.eye('pie', -2, 0.6, q.z + 1); }

  step(dt, t) {
    dt = max(1e-4, min(0.1, dt)); this.t = t; this.m.t = t; for (const q of this.m.men) q.t += dt; for (const b of this.b) b.on = false; this.shooting(0, dt, t); this.shooting(1, dt, t); this.passing(dt, t); this.ups(dt, t); this.heading(dt, t); this.taking('toes', '14_20', TOE, this.o.toe, dt, t); this.taking('wave', '13_26', WAVE, this.o.wv, dt, t); this.pie(dt, t); const b = this.b[0]; Object.assign(this.m.ball, { x: b.x, y: b.y, z: b.z, owner: -1 });
  }
  // the balls: each turning as far as it's gone
  draw(dt, shade) {
    let n = 0; for (const b of this.b) { if (!b.on) continue; if (b.hand >= 0) { const o = this.F.view.bodies[b.hand]; if (o && o.r.parts.lArmL) { o.r.grip('lArmL', V); o.r.grip('lArmR', V2); V.add(V2).multiplyScalar(0.5); b.x = V.x + sin(o.yaw) * 0.05; b.y = V.y - FY; b.z = V.z + cos(o.yaw) * 0.05; } }
      const dx = b.x - b.px, dy = b.y - b.py, dz = b.z - b.pz, l = hypot(dx, dz); if (l > 1e-5 && l < 2) { V.set(dz / l, 0, -dx / l); b.q.premultiply(Q.setFromAxisAngle(V, l / R * (b.y > R + 0.05 ? 0.35 : 1))).normalize(); } b.px = b.x; b.py = b.y; b.pz = b.z; M4.compose(V.set(b.x, b.y + FY + R * 0.2, b.z), b.q, ONE); this.mesh.setMatrixAt(n++, M4); const h = max(0, b.y - R); shade(b.x, b.z, 0.44 + 0.3 * min(1, h / 3), 0, 1.5 / (1 + 2.6 * h) + 0.12); }
    this.mesh.count = n; this.mesh.visible = n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.F.view.ball.visible = false;
  }
  // ---- the camera for a shot: p, l and how wide, each with a slow push or drift of its own. Nobody's size is taken for granted: it goes by how tall they are
  shotAt(t) { for (let i = 0; i < this.shots.length; i++) if (t < this.shots[i].at + this.shots[i].d) return i; return -1; }
  look(i, t, tall, out) {
    const s = this.shots[i], u = clamp((t - s.at) / s.d, 0, 1), q = this.m.men[s.slot], b = this.F.view.bodies[s.slot], h = b && b.r ? b.r.height : 1.75, k = h / 1.75; if (s.x === undefined) { s.x = q.x; s.z = q.z; s.f = q.face; } const { p, l } = out, from = (a, d, y, at, show, pan = 0, x = s.x, z = s.z) => { const f = s.f + a; p.set(x + sin(f) * d, y, z + cos(f) * d); l.set(x + cos(f) * pan, at, z - sin(f) * pan); out.fov = 2 * atan(show / 2 / d) * 180 / PI; };
    const e = u - 0.5; switch (s.r) {
      case 'keep1': case 'keep0': { const c = this.hit(s.r === 'keep1' ? 1 : 0, 0), z = s.r === 'keep1' ? -1 : 1; from(0.34 * (c[0] > 0 ? 1 : -1) + 0.05 * e, 7.4 - 0.5 * u, 0.62, 0.95, tall ? 3.9 : 2.7, c[0] * (tall ? 0.42 : 0.5), 0, z * (L - 0.9)); break; }
      case 'corner': { const c = CORNER[0] * -1; p.set(c * 0.35 + 0.12 * e, 1.25, L + 2.9 - 0.25 * u); l.set(c * 0.62, 1.3, L - 4); out.fov = tall ? 52 : 34; break; }
      case 'toes': from(0.5 + 0.1 * e, 4.9 - 0.3 * u, 0.85 * k, 0.88 * k, (tall ? 2.5 : 2.1) * k); break;
      case 'ups': from(0.34 - 0.1 * e, 5.4 - 0.35 * u, 0.5, 0.88 * k, (tall ? 2.45 : 2.15) * k); break;
      case 'head': from(0.55 + 0.08 * e, 5.6 - 0.3 * u, 1.35, 1.5 * k, (tall ? 2.5 : 1.9) * k, -0.1); break;
      case 'throw': from(-0.6 + 0.08 * e, 5.2 - 0.3 * u, 1.3, 1.25 * k, (tall ? 2.3 : 1.8) * k, 0.1); break;
      case 'pie': from(0.42 - 0.1 * e, 3.6 - 0.25 * u, 1.35 * k, 1.28 * k, (tall ? 1.5 : 1.15) * k); break;
      case 'wave': from(0.45 + 0.1 * e, 5.2 - 0.3 * u, 0.75, 1.15 * k, (tall ? 2.6 : 2.2) * k); break;
      case 'shoot1': case 'shoot0': { const n = this.spot(s.r === 'shoot1' ? 1 : 0, 0), x = n.x, z = n.z, f = atan2(n.dx, n.dz); p.set(x + sin(f + 0.3) * (6.4 - 0.4 * u), 0.5, z + cos(f + 0.3) * (6.4 - 0.4 * u)); l.set(x - n.dx * 0.5, 0.95, z - n.dz * 0.5); out.fov = 2 * atan((tall ? 2.9 : 2.3) / 2 / 6.6) * 180 / PI; break; }
      default: from(0.5 + 0.1 * e, 5.4 - 0.3 * u, 0.6, 0.9 * k, (tall ? 2.6 : 2.2) * k); }
    return s;
  }
  stop() { const v = this.F.view; if (v) { v.also = null; v.ball.visible = true; } if (this.mesh) { this.mesh.removeFromParent(); this.mesh.dispose(); this.mesh = null; } for (const q of this.m.men) { q.clip = ''; q.lay = null; } if (v) for (const b of v.bodies) if (b && b.g && b.g.end && b.g.taking && b.g.taking()) b.g.end(); }
  dispose() { this.stop(); }
}
// arms: out a bit for his balance, the one over the standing foot higher; the ball up and out off his chest; a pie held like it matters, and up to his mouth
const UPARMS = (b, dt, m) => { const S = m.strike, k = S ? sm(1 - S.in / 0.27) : 0, r = S && S.foot === 'R' ? 1 : 0; b.arm('L', 0.62, -0.72 + 0.22 * k * r, 0.12, 0.5, -0.35 + 0.2 * k * r, 0.62, 0.75); b.arm('R', -0.62, -0.72 + 0.22 * k * (1 - r), 0.12, -0.5, -0.35 + 0.2 * k * (1 - r), 0.62, 0.75); b.curl(0.25); };
const THROW = (b, dt, m) => { const u = m.u, kH = b.kH, hold = sm((u - 1.2) / 0.08), dip = sm((u - 2.35) / 0.3) - sm((u - 2.62) / 0.26), up = sm((u - 2.62) / 0.27) + (u < 0.5 ? 1 - sm(u / 0.5) : 0), y = (1.08 - 0.16 * dip + 0.3 * up) * kH, z = (0.34 + 0.17 * up) * kH, w = u > 1.2 ? hold : u < 0.5 ? 1 - sm((u - 0.06) / 0.42) : 0; if (w > 0) { b.reach('L', 0.115 * kH + 0.05 * (u < 0.5 ? sm(u / 0.2) : 0), y, z, w); b.reach('R', -0.115 * kH - 0.05 * (u < 0.5 ? sm(u / 0.2) : 0), y, z, w); b.curl(0.15); } };
const EATING = (b, dt, m) => { const u = m.u, kH = b.kH; b.reach('R', -0.13 * kH, 1.14 * kH, 0.3 * kH, 1, 0.5); b.arm('L', 0.3, -0.95, 0.06, 0.05, -0.55, 0.85, 0.55); const k = sm(u / 0.42) * (1 - sm((u - 0.85) / 0.5)); if (k > 0) b.mouth('R', k, 0); };
