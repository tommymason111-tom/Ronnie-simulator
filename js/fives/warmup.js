// KICK ABOUT: THE WARM-UP (docs/kickabout-opening.md). What all twelve are doing out there before the match, for js/fives/opening.js's cameras. It's a match of its own
// that's never played: the same people, in the same slots, told where to be and what to do, so js/fives/view.js draws them just as it does in play.
// Each side: a keeper being shot at; one lot two pinging it to each other, one doing keepy-ups, one finishing a pie; the other lot two stretching, two jogging. Who does which is
// whoever it suits, real people first (they all want to be seen), the same on everybody's phone. The stretches are real ones (assets/fives/warmup.bin, tools/fives/warmup.py).
// It goes in steps of a sixtieth, off nothing but the match's own numbers, so everybody's is the same. Nothing's made each frame.
import * as THREE from 'three';
import { Match, PITCH } from './sim.js';
import { cardOf, SIDE } from './data.js';
import { ballGeo } from './view.js';
import { addTakes } from './moves.js';

const { min, max, abs, sin, cos, PI, hypot, atan2, floor, sign } = Math, R = 0.11, G = 9.8, H = 1 / 60, sm = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
let asked = null; const file = () => asked || (asked = fetch('./assets/fives/warmup.bin?v=1').then(r => { if (!r.ok) throw new Error('warmup ' + r.status); return r.arrayBuffer(); }).catch(e => { asked = null; console.warn('warmup', e); return null; }));
export const aheadWarm = () => { file(); };

// a shot at the keeper every SHOT seconds: [across him, how high, hands, what comes of it, does he dive]. TO: how long it's on its way
const { W: WID, L: LEN } = PITCH, LINE = LEN - 1.1, SPOT = LEN - 10.8;      // (the keeper's line, where he's shot at from: off the pitch's own size, never typed)
const SHOT = 2.5, TO = 0.52, DIVE = 0.34, SAVES = [[1.25, 0.95, 1, 'parry', 1], [-1.35, 0.5, 1, 'parry', 1], [0.15, 1.15, 2, 'parry', 0], [1.35, 1.3, 1, 'parry', 1], [-1.3, 0.9, 1, 'parry', 1], [0.2, 1.3, 2, 'parry', 0]];
const PASS = 0.84, UPS = 0.62, FAR = 5.2;      // (between passes, between touches; how far apart the two passing it are)
const SUIT = { keepy: c => c.c[3], pass: c => c.c[2], pie: c => c.c[5] * 1.2 - 20, shoot: c => c.c[1] * 0.9, ham: c => 120 - c.c[0], foot: c => 100 - c.c[0], jog: c => c.c[0] };
// a side's jobs, the ones a camera's on first (people playing get those)
const JOBS = [['pass', 'keepy', 'pass', 'pie', 'shoot'], ['ham', 'jog', 'foot', 'jog', 'shoot']];
export class Warmup {
  constructor(F) {
    const i = F.info_, names = i.names || []; this.F = F; this.m = new Match({ seed: i.seed, sides: i.sides, opts: { ...i.opts } }); this.m.phase = 'warm'; this.m.set = null; this.m.ball.owner = -1; this.t = 0; this.acc = 0; this.on = true; this.lag = [0.9, 2.05]; this.jogLag = 2.1; this.passLag = 0; this.bendAt = 0; this.off = null; this.heard = null;
    const swap = (i.seed >>> 0) % 2, M = this.m.men; this.who = { keep: [0, SIDE], shoot: [], pass: [], keepy: [], pie: [], ham: [], foot: [], jog: [] };
    for (let s = 0; s < 2; s++) { const left = []; for (let k = 1; k < SIDE; k++) left.push(s * SIDE + k); const real = (q) => (names[q] || (!F.room && q === F.me) ? 1000 : 0); let seen = 0, n = left.filter(real).length; for (const job of JOBS[(s + swap) % 2]) { let b = 0, bs = -1e9; left.forEach((q, j) => { const v = (n > 0 && seen < 5 ? real(q) : 0) + SUIT[job](cardOf(M[q].id)); if (v > bs) { bs = v; b = j; } }); const q = left.splice(b, 1)[0]; if (real(q)) n--; seen++; this.who[job].push(q); } }
    if (this.who.ham[0] === F.me) [this.who.ham, this.who.foot] = [this.who.foot, this.who.ham];      // (the one whose face is seen)
    this.A = swap ? -1 : 1;      // (which end the ones with a ball are)
    this.was = this.old = null; this.balls = new THREE.InstancedMesh(ballGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), 16); this.balls.name = 'warm balls'; this.balls.frustumCulled = false; this.balls.castShadow = false; this.B = Array.from({ length: 16 }, () => ({ x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, on: 0 })); F.view.root.add(this.balls); this.mx = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.pv = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
    this.S = M.map(() => ({ take: -1, from: 0, rate: 1, mir: 0, gaze: { x: 0, y: 0, z: 0 }, strike: {}, save: {}, n: -1, hx: 0, hz: 0, hit: -1 }));
    file().then(b => { if (b && this.on) { this.off = addTakes(b); } }); this.restart(0);
  }
  // the camera's on this side's keeper (or who's shooting at him) then: a shot gets there at T. And on the two jogging from T on, coming the way the camera is
  cue(s, T) { this.lag[s] = (((0.95 + TO - T) % SHOT) + SHOT) % SHOT; }
  cuePass(T, k) { this.passLag = PASS * (60 + this.who.pass.indexOf(k)) - T; }
  cueBend(T) { const s = this.S[this.who.foot[0]]; this.bendAt = T; s.at = T; s.from = 1.15; }
  cueJog(T) { this.jogLag = 50 * 8.7 + 1.3 - T; }
  body(k) { return this.F.view.bodies[k]; }
  restart(t) {
    this.t = t || 0; this.acc = 0; const M = this.m.men, A = this.A, W = this.who; for (const q of M) { Object.assign(q, { vx: 0, vz: 0, act: 'run', t: 1, strike: null, save: null, touch: null, sc: '', gaze: null }); } for (const s of this.S) { s.n = -1; s.hit = -1; s.take = -1; } for (const b of this.B) Object.assign(b, { x: 0, y: -5, z: 0, vx: 0, vy: 0, vz: 0, on: 0 });
    const put = (k, x, z, face) => { const q = M[k]; if (!q) return; q.x = x; q.z = z; q.face = face; this.S[k].hx = x; this.S[k].hz = z; };
    for (const k of W.keep) put(k, 0, M[k].side ? -LINE : LINE, M[k].side ? 0 : PI);
    for (const k of W.shoot) { const s = M[k].side ? -1 : 1, e = s * SPOT; put(k, -0.5, e - s * 1.3, s > 0 ? 0 : PI); const o = M[k].side ? 5 : 0; for (let j = 0; j < 5; j++) Object.assign(this.B[o + j], { x: -0.9 + j * 0.42, y: R, z: e, on: 1 }); }
    const [p1, p2] = W.pass; put(p1, -4.6, A * 7.6, 0); put(p2, -4.6 + 1.6, A * 7.6 - FAR, 0); this.face2(p1, p2); put(W.keepy[0], 2.6, A * 4.6, A > 0 ? 2.4 : 0.7); put(W.pie[0], 5.4, A * 9.2, -PI / 2 - A * 0.5);
    put(W.ham[0], -3.5, -A * 4.4 - 0.25, 0.9); put(W.foot[0], -2.35, -A * 4.4, 0.15); const [j1, j2] = W.jog; put(j1, 4.2, -A * 13, 0); put(j2, 5.15, -A * 13 + 0.25, 0);
    Object.assign(this.B[10], { on: 1 }); Object.assign(this.B[11], { on: 1 }); Object.assign(this.m.ball, { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, owner: -1 });
    this.use(W.ham[0], 'ham', 0.3, 1, 0); this.use(W.foot[0], 'bend', 1.15, 1, 0); this.S[W.foot[0]].at = this.bendAt; this.use(W.pie[0], '', 0, 1, 0); for (let n = 0; n < 2; n++) this.tick(H);
  }
  face2(a, b) { const M = this.m.men, p = M[a], q = M[b]; p.face = atan2(q.x - p.x, q.z - p.z); q.face = atan2(p.x - q.x, p.z - q.z); }
  // somebody in one of the real stretches, from `from` seconds in
  use(k, name, from, rate, mir) { const s = this.S[k]; s.name = name; s.from = from; s.rate = rate; s.mir = mir; s.take = name ? 1 : -1; s.at = this.t; }
  // (one of them with his hands down to the boot he's leaning over)
  takes() {
    if (!this.off) return; for (let k = 0; k < this.S.length; k++) { const s = this.S[k], b = this.body(k); if (!b || !b.g || !b.ready) continue; const g = b.g; if (s.take < 0) { if (g.own) { g.own = 0; g.force = 0; } continue; } const ci = this.off.at[s.name], c = ci === undefined ? null : this.off.clip(ci); if (!c || g.ci < 0) continue;
      const len = c.len - 4, f = (((s.from + (this.t - s.at) * s.rate) * c.fps) % len + len) % len; if (s.name === 'ham' && !this.was) { this.was = b; const old = this.old = b.before; b.before = (o, m, c) => { if (b.g.own) b.grab(0, 1); if (old) old(o, m, c); }; } g.own = 1; g.force = 9; g.rate = s.rate; if (g.ci !== ci || abs(g.fr - f) > 4) g.jump(ci, f, s.mir); }
  }

  step(dt) { if (!this.on) return; this.acc = min(this.acc + dt, 0.2); while (this.acc >= H - 1e-6) { this.acc -= H; this.t += H; this.tick(H); } this.takes(); this.show(); }
  // go to (x, z) at up to v, easing in; then look `face`
  go(k, x, z, v, dt, face) { const q = this.m.men[k], dx = x - q.x, dz = z - q.z, d = hypot(dx, dz), w = d < 0.03 ? 0 : min(v, d * 3.2), tx = d > 1e-4 ? dx / d * w : 0, tz = d > 1e-4 ? dz / d * w : 0, ax = tx - q.vx, az = tz - q.vz, a = hypot(ax, az), l = min(1, 9 * dt / max(a, 1e-4)); q.vx += ax * l; q.vz += az * l; q.x += q.vx * dt; q.z += q.vz * dt; if (face !== undefined) q.face = face; else if (hypot(q.vx, q.vz) > 0.4) q.face = atan2(q.vx, q.vz); return d; }
  gaze(k, x, y, z) { const g = this.S[k].gaze; g.x = x; g.y = y; g.z = z; this.m.men[k].gaze = g; }
  // a ball struck: `left` seconds till it goes. Their boot's told where it'll be (js/fives/anim.js strike)
  hit(k, left, lead, act, x, z, foot, dx, dz, hard) { const q = this.m.men[k], s = this.S[k]; if (left > 0 && left <= lead) { const S = s.strike; S.in = left; S.x = x; S.y = R; S.z = z; S.foot = foot; S.hard = hard; S.dx = dx; S.dz = dz; q.strike = S; } else if (q.strike) { q.strike = null; q.act = act; q.t = 0; } else if (q.act === act && q.t > 0.42) { q.act = 'run'; q.t = 0; } }
  snd(k, x, y, z, v) { if (this.thud) this.thud(k, x, y, z, v); }
  tick(dt) {
    const M = this.m.men, W = this.who, t = this.t, A = this.A; for (const q of M) q.t += dt;
    // ---- shots at the keepers
    for (let s = 0; s < 2; s++) { const u = t + this.lag[s], n = floor(u / SHOT), a = u - n * SHOT, K = W.keep[s], P = W.shoot.find(k => M[k].side === s); if (P === undefined) continue; const sd = s ? -1 : 1, C = SAVES[(n + s * 2) % SAVES.length], o = s * 5, b = this.B[o + n % 5], q = M[K], S = this.S[K], bx = -0.9 + (n % 5) * 0.42, bz = sd * SPOT, go = 0.95, left = go + TO - a;
      // (its place in the row, till it's hit; the line's topped up once it's been round, a good while after)
      if (this.S[P].n !== n) { this.S[P].n = n; Object.assign(b, { x: bx, y: R, z: bz, vx: 0, vy: 0, vz: 0, on: 1, hit: 0 }); S.dv = 0; S.x0 = q.x; if (q.act !== 'run') { q.act = 'run'; q.t = 0; } q.save = null; }
      const tx = C[0] * -sd, hx = S.x0 || 0, X = S.hx = hx * 0.25 + tx, z1 = sd * (LINE - 0.15), dd = hypot(X - bx, z1 - bz);
      if (a < go) { this.go(P, bx + 0.02 - sd * -0.14, bz - sd * (a < 0.35 ? 1.25 : 0.42), 2.6, dt, sd > 0 ? 0 : PI); } else this.go(P, bx + 0.42, bz - sd * 1.25, a < go + 0.45 ? 0.6 : 1.5, dt, sd > 0 ? 0 : PI); this.hit(P, go - a, 0.2, 'kick', bx, bz, 'R', (X - bx) / dd, (z1 - bz) / dd, 0.55); this.gaze(P, b.x, b.y, b.z); this.gaze(K, b.x, b.y, b.z);
      if (a >= go && b.hit === 0) { b.hit = 1; b.vx = (X - bx) / TO; b.vz = (z1 - bz) / TO; b.vy = (C[1] - R + 0.5 * G * TO * TO) / TO; this.snd('kick', bx, 0.2, bz, 0.5); }
      if (left > 0 && left <= DIVE || left <= 0 && left > -0.24 && q.save) { const V = S.save; V.in = left; V.x = X; V.y = C[1]; V.z = z1; V.hands = C[2]; V.end = C[3]; q.save = V; if (C[4] && !S.dv) { S.dv = 1; q.act = 'dive'; q.t = 0; q.dt = DIVE; q.dx = sign(X - q.x) || 1; q.vx = q.dx * min(6, abs(X - q.x) / DIVE); q.vz = 0; q.face = sd > 0 ? PI : 0; } } else q.save = null;
      if (left <= 0 && b.hit === 1) { b.hit = 2; b.x = X; b.y = C[1]; b.z = z1; b.vx = (C[4] ? sign(X) * 4.5 : 1.2); b.vy = 2.2; b.vz = -sd * (C[4] ? 1.6 : 5); this.snd('touch', X, 1, z1, 0.6); }
      if (q.act === 'dive') { q.vx *= max(0, 1 - (q.t > q.dt ? 9 : 0.3) * dt); q.x += q.vx * dt; if (q.t > 0.95) { q.act = 'run'; q.t = 0; q.vx = 0; } } else if (!q.save || !C[4]) { if (q.t > 0.7 || q.act === 'run' && a < go) this.go(K, a > go ? q.x : 0, sd * LINE, 1.6, dt, sd > 0 ? PI : 0); } }
    // ---- two of them pinging it to each other, first time
    { const u = (t + this.passLag) / PASS, n = floor(u), a = (u - n) * PASS, me = W.pass[n % 2], to = W.pass[1 - n % 2], p = M[me], q = M[to], dx = q.x - p.x, dz = q.z - p.z, d = hypot(dx, dz), ux = dx / d, uz = dz / d, r = 0.13, fx = p.x + ux * 0.42 - uz * r, fz = p.z + uz * 0.42 + ux * r, gx = q.x - ux * 0.42 + uz * r, gz = q.z - uz * 0.42 - ux * r, b = this.B[10], k = a / PASS, e = k * (1.22 - 0.22 * k); b.x = fx + (gx - fx) * e; b.z = fz + (gz - fz) * e; b.y = R; b.vx = b.vz = 0; b.dx = (gx - fx) / PASS; b.dz = (gz - fz) / PASS;
      this.hit(to, PASS - a, 0.12, 'pass', gx, gz, 'R', -ux, -uz, 0.2); this.hit(me, -1, 0.12, 'pass', 0, 0, 'R', 0, 1, 0.2); this.gaze(me, b.x, b.y, b.z); this.gaze(to, b.x, b.y, b.z); p.vx = p.vz = q.vx = q.vz = 0; if (this.S[me].hit !== n) { this.S[me].hit = n; this.snd('touch', fx, 0.2, fz, 0.35); } }
    // ---- keepy-ups: one foot, then the other, the ball going straight up off the laces
    { const k = W.keepy[0], q = M[k], s = this.S[k], o = this.body(k), u = t / UPS, n = floor(u), a = (u - n) * UPS, b = this.B[11], sn = sin(q.face), cs = cos(q.face), F = (j) => (j % 3 === 2 ? -1 : 1), off = (j) => F(j) * -0.11, hi = 0.48, e = a / UPS, x = off(n) + (off(n + 1) - off(n)) * e, zf = 0.40; b.x = q.x + cs * x + sn * zf; b.z = q.z - sn * x + cs * zf; b.y = hi + 0.5 * G * a * (UPS - a); b.vx = b.vz = 0; b.dx = b.dz = 1.1; this.gaze(k, b.x, b.y, b.z);
      if (UPS - a < 0.25 && s.hit !== n && o && o.ready && o.g && o.g.meet && o.g.ci >= 0) { s.hit = n; const X = off(n + 1); o.g.meet('touch', F(n + 1) > 0 ? 1 : 0, UPS - a, q.x + cs * X + sn * (zf + R * 0.9), hi - R * 1.15, q.z - sn * X + cs * (zf + R * 0.9), sn, cs); this.snd('touch', b.x, b.y, b.z, 0.25); } }
    // ---- the last of a pie; two stretching, who've nothing to do but that; two jogging up and down, shoulder to shoulder
    { const q = M[W.pie[0]], u = t % 1.7; if (u < 0.72) { q.act = 'eat'; q.sc = 'pie'; q.t = u; } else if (q.act === 'eat') { q.act = 'run'; q.t = 0; } const b = this.B[10]; this.gaze(W.pie[0], b.x, 0.6, b.z); }
    { const V = 2.9, D = 4.1, E = 0.6, per = D * 2 + 0.5, u = (t + this.jogLag) % per, back = u > D + 0.25, w = back ? u - D - 0.25 : min(u, D), I = (x) => { x = min(1, max(0, x)); return E * (x * x * x - x * x * x * x / 2); }, at = (w) => V * (I(w / E) + max(0, min(w, D - E) - E) + (w > D - E ? E / 2 - I((D - w) / E) : 0)), v = V * sm(w / E) * sm((D - w) / E), full = V * (D - E), dir = back ? -1 : 1, p = back ? full - at(w) : at(w);
      W.jog.forEach((k, j) => { const q = M[k], z = A * (-15.5 + p) ; q.z = z + j * 0.22; q.x = this.S[k].hx; q.vz = A * dir * v; q.vx = 0; q.face = (A * dir > 0 ? 0 : PI); this.gaze(k, M[W.jog[1 - j]].x, 1.5, q.z + A * dir * 1.4); }); }
    // ---- balls on their own: up, down, along, and off the boards
    for (let i = 0; i < 10; i++) { const b = this.B[i]; if (!b.on || !b.hit) continue; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < R) { b.y = R; b.vy = b.vy < -0.8 ? -b.vy * 0.5 : 0; b.vx *= 0.86; b.vz *= 0.86; } if (b.y <= R) { b.vx *= 1 - 0.5 * dt; b.vz *= 1 - 0.5 * dt; } if (abs(b.x) > WID - 0.2) { b.x = sign(b.x) * (WID - 0.2); b.vx *= -0.5; } if (abs(b.z) > LEN - 0.2) { b.z = sign(b.z) * (LEN - 0.2); b.vz *= -0.4; } b.dx = b.vx; b.dz = b.vz; }
    for (const b of this.B) if (b.on) { b.rx += (b.dz || 0) * dt / R; b.rz -= (b.dx || 0) * dt / R; }
  }
  show() { let n = 0; for (const b of this.B) if (b.on) { this.q.setFromEuler(this.e.set(b.rx, 0, b.rz)); this.mx.compose(this.pv.set(b.x, b.y + 0.02, b.z), this.q, this.one); this.balls.setMatrixAt(n++, this.mx); } this.balls.count = n; this.balls.instanceMatrix.needsUpdate = true; const m = this.m.ball, p = this.B[10]; m.x = p.x; m.z = p.z; m.y = -3; }
  stop() { if (!this.on) return; this.on = false; this.balls.removeFromParent(); if (this.was) { this.was.before = this.old; this.was = null; } for (const b of this.F.view.bodies) if (b && b.g) { if (b.g.own) { b.g.own = 0; b.g.force = 0; } b.fresh(); } if (this.off) this.off.end(); this.off = null; }
  dispose() { this.stop(); this.balls.geometry.dispose(); this.balls.material.dispose(); this.balls.dispose(); asked = null; }
}
