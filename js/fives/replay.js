// KICK ABOUT: REPLAYS. The last few seconds of a match's state, twenty times a second, in arrays made once; a goal's played back from them in slow
// motion from two places, by the same bodies, through the same drawing (js/fives/view.js): a replay is just a match that's already happened.
import { ACTS, PITCH } from './sim.js';
import { MEN } from './data.js';

const { W, L } = PITCH, { sin, cos, abs, min, max, hypot, atan2, PI, floor } = Math, HZ = 20, SECS = 6, N = HZ * SECS, F = 12, G = 9, C = 9, ENDS = ['miss', 'parry', 'catch'], FEET = ['R', 'L', 'H'], clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => a - PI * 2 * Math.round(a / (PI * 2));
export class Tape {
  constructor(men = MEN) { this.n = men; this.a = new Float32Array(N * men * F); this.k = new Uint8Array(N * men * 2); this.b = new Float32Array(N * G); this.q = new Float32Array(N * men * C); this.o = new Int8Array(N); this.t = new Float32Array(N); this.ghost = null; this.clear(); }
  clear() { this.i = 0; this.c = 0; this.at = 0; this.next = 0; this.shotAt = this.goalAt = -1; this.stop = 1e9; this.by = -1; this.vx = this.vy = this.vz = 0; this.own = -1; }
  bytes() { return this.a.byteLength + this.k.byteLength + this.b.byteLength + this.q.byteLength + this.o.byteLength + this.t.byteLength; }
  // every frame of play: a picture of the match each twentieth of a second, and one the moment the ball's hit (or a save's corner is cut: it turned short of his hands)
  rec(dt, m) {
    this.at += dt; if (this.goalAt >= 0 && m.phase !== 'goal') { if (m.phase !== 'play') return; this.clear(); } const v = m.ball, hit = abs(v.vx - this.vx) + abs(v.vy - this.vy) + abs(v.vz - this.vz) > 3 || v.owner !== this.own; this.vx = v.vx; this.vy = v.vy; this.vz = v.vz; this.own = v.owner; if ((this.at < this.next && !hit) || this.at > this.stop) return; this.next = this.at + 1 / HZ - 1e-3; const i = this.i; this.i = (i + 1) % N; if (this.c < N) this.c++; this.t[i] = this.at; const b = m.ball, B = this.b, q = i * G; B[q] = b.x + (b.ox || 0); B[q + 1] = b.y + (b.oy || 0); B[q + 2] = b.z + (b.oz || 0); B[q + 3] = b.vx; B[q + 4] = b.vy; B[q + 5] = b.vz; this.o[i] = b.owner;
    for (let s = 0; s < this.n; s++) { const w = m.men[s], o = (i * this.n + s) * F, A = this.a, K = (i * this.n + s) * 2; A[o] = w.x + (w.ox || 0); A[o + 1] = w.z + (w.oz || 0); A[o + 2] = w.vx; A[o + 3] = w.vz; A[o + 4] = w.face; A[o + 5] = w.t; A[o + 6] = w.sig; A[o + 7] = w.stun; A[o + 8] = w.out; A[o + 9] = w.hs || 0; A[o + 10] = w.dx || 0; A[o + 11] = w.dt || 0; this.k[K] = max(0, ACTS.indexOf(w.act)); this.k[K + 1] = w.sc ? 1 : 0; this.cue(w, (i * this.n + s) * C); }
  }
  // ...and what they're about to do to the ball, or their boot and their hands miss it: a kick, a save or a touch on the run (sim.js man.strike, save, touch: never two at once)
  cue(w, o) {
    const Q = this.q, S = w.strike || w.save || w.touch; if (!S) { Q[o] = 0; return; } Q[o] = w.strike ? 1 : w.save ? 2 : 3; Q[o + 1] = S.in; Q[o + 2] = S.x; Q[o + 3] = S.y || 0; Q[o + 4] = S.z; Q[o + 5] = S.dx || 0; Q[o + 6] = S.dz || 0;
    Q[o + 7] = w.strike ? (S.hard ?? 0.6) : w.save ? S.hands : 0; Q[o + 8] = w.save ? max(0, ENDS.indexOf(S.end)) : max(0, FEET.indexOf(S.foot));
  }
  uncue(w, i, j, s, t) {
    const Q = this.q, S = w.cue_, e = (j * this.n + s) * C, dt = this.t[j] - this.t[i]; let o = (i * this.n + s) * C, left = Q[o + 1] - (t - this.t[i]); w.strike = w.save = w.touch = null;
    if (j !== i && (Q[e] === 1 || Q[e] === 2) && Q[e] !== Q[o]) { o = e; left = Q[e + 1] + this.t[j] - t; }      // (made up their mind between two pictures: it's on its way already)
    const k = Q[o]; if (!k || (left <= 0 && k !== 2)) return; const p = Q[e] === k && abs(Q[e + 1] + dt - Q[o + 1]) < 0.03 ? e : o;      // (where it'll be, as it was last worked out)
    S.in = left; S.x = Q[p + 2]; S.y = Q[p + 3]; S.z = Q[p + 4]; S.dx = Q[p + 5]; S.dz = Q[p + 6]; S.hard = S.hands = Q[p + 7]; S.end = ENDS[Q[p + 8]]; S.foot = FEET[Q[p + 8]]; if (k === 1) w.strike = S; else if (k === 2) w.save = S; else w.touch = S;
  }
  shot(slot) { if (this.goalAt < 0) { this.shotAt = this.at; this.by = slot; } }
  goal(slot) { this.goalAt = this.at; this.stop = this.at + 0.75; if (slot >= 0 && this.goalAt - this.shotAt > 2.6) { this.shotAt = this.goalAt - 0.9; this.by = slot; } }
  // is there a goal on it worth showing? -> its two cuts: from, to (on the tape's own clock), and where from
  cuts() { if (this.goalAt < 0 || this.c < 12) return null; const g = this.goalAt, first = this.t[(this.i - this.c + N) % N], s = max(first + 0.2, this.shotAt), e = min(this.at, g + 0.55); if (g - s < 0.05 || e <= s) return null; return [{ from: max(first, s - 1.15), to: e, kind: 'side', s, g }, { from: max(first, s - 0.3), to: min(e, g + 0.45), kind: floor(g * 7) % 2 ? 'net' : 'behind', s, g }]; }      // (the second one's from behind them, or from behind the net with it coming at us: turn and turn about, near enough)
  // the match as it was at t: a stand-in for it, the same one every time
  see(t, m) {
    let H = this.ghost; if (!H) H = this.ghost = { phase: 'play', pt: 0, goalBy: -1, scorer: -1, ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: -1 }, men: m.men.map(w => ({ slot: w.slot, id: w.id, side: w.side, keeper: w.keeper, sk: w.sk, sl: w.sl, rad: w.rad, x: 0, z: 0, vx: 0, vz: 0, face: 0, act: 'run', t: 0, sig: 0, stun: 0, out: 0, hs: 0, dx: 0, dt: 0, sc: '', down: 0, strike: null, save: null, touch: null, cue_: { in: 0, x: 0, y: 0, z: 0, dx: 0, dz: 0, hard: 0, hands: 2, end: '', foot: 'R' } })), scr: null, pen: null, mate: null };
    let i = (this.i - 1 + N) % N; for (let k = 1; k < this.c && this.t[i] > t; k++) i = (i - 1 + N) % N; const j = (i + 1) % N, end = j === this.i, dt = end ? 0 : this.t[j] - this.t[i], u = dt > 0 ? clamp((t - this.t[i]) / dt, 0, 1) : 0, B = this.b, p = i * G, q = (end ? i : j) * G, b = H.ball, mix = (a, c) => a + (c - a) * u;
    b.x = mix(B[p], B[q]); b.y = mix(B[p + 1], B[q + 1]); b.z = mix(B[p + 2], B[q + 2]); b.vx = mix(B[p + 3], B[q + 3]); b.vy = mix(B[p + 4], B[q + 4]); b.vz = mix(B[p + 5], B[q + 5]); b.owner = this.o[u > 0.5 && !end ? j : i];
    // (it went out and was put down somewhere else: it carries on the way it was going and then it's there, it doesn't slide across)
    if (dt > 0 && this.o[j] < 0 && !B[q + 3] && !B[q + 5] && abs(B[q] - B[p]) + abs(B[q + 1] - B[p + 1]) + abs(B[q + 2] - B[p + 2]) > 0.15) { const s = u < 1 ? t - this.t[i] : 0, k = u < 1 ? p : q; b.x = B[k] + B[k + 3] * s; b.y = max(0.1, B[k + 1] + B[k + 4] * s); b.z = B[k + 2] + B[k + 5] * s; b.vx = B[k + 3]; b.vy = B[k + 4]; b.vz = B[k + 5]; b.owner = this.o[u < 1 ? i : j]; }
    for (let s = 0; s < this.n; s++) { const w = H.men[s], A = this.a, o = (i * this.n + s) * F, e = ((end ? i : j) * this.n + s) * F, k0 = this.k[(i * this.n + s) * 2], k1 = this.k[((end ? i : j) * this.n + s) * 2]; w.fetch = m.men[s].fetch; w.x = mix(A[o], A[e]); w.z = mix(A[o + 1], A[e + 1]); w.vx = mix(A[o + 2], A[e + 2]); w.vz = mix(A[o + 3], A[e + 3]); w.face = A[o + 4] + wrap(A[e + 4] - A[o + 4]) * u;
      const late = !end && (k1 !== k0 || A[e + 5] < A[o + 5]) && t >= this.t[j] - A[e + 5]; w.act = ACTS[late ? k1 : k0]; w.t = late ? A[e + 5] - (this.t[j] - t) : A[o + 5] + (t - this.t[i]); for (const [n, f] of FIELDS) w[n] = A[(u > 0.5 ? e : o) + f]; w.sc = this.k[(i * this.n + s) * 2 + 1] ? m.men[s].sc || 'burger' : ''; this.uncue(w, i, end ? i : j, s, t); }
    const past = t - this.goalAt; H.phase = past < 0 ? 'play' : 'goal'; H.pt = max(0, past); H.goalBy = m.goalBy === undefined ? -1 : m.goalBy; H.scorer = m.scorer === undefined ? -1 : m.scorer; return H;
  }
}
const FIELDS = [['sig', 6], ['stun', 7], ['out', 8], ['hs', 9], ['dx', 10], ['dt', 11]];
// how fast it runs at t: near enough as it was to the shot, then slow
export const speed = (c, t) => (t < c.s - 0.18 ? (c.kind === 'side' ? 0.8 : 0.5) : t < c.g + 0.1 ? 0.38 : 0.5);
export const lasts = (cuts) => { let s = 0; for (const c of cuts) for (let t = c.from; t < c.to; t += 0.01) s += 0.01 / speed(c, t); return s; };
// where it's seen from: want / look (vectors), the ball and who shot it (bodies). -> the lens
export function eye(c, want, look, B, by, at) {
  const e = at.gz > 0 ? 1 : -1; if (c.kind === 'side') { want.set(at.side * min(W - 1, 13), 1.75, e * (L - 6.4)); look.set(B.x * 0.94, 0.7 + B.y * 0.4, B.z * 0.95 + e * L * 0.05); return 43; }
  // over the back of the net, the ball and whoever hit it coming at us
  if (c.kind === 'net') { const s = at.gx > 0 ? -1 : 1; want.set(s * 1.5, 2.75, e * (L + 2.9)); look.set(at.x * 0.35 + B.x * 0.35, 0.6 + B.y * 0.25, e * L - e * 3.2 + (B.z - e * L) * 0.35); return 56; }
  // behind whoever hit it, going after the ball
  const dx = at.gx - at.x, dz = e * L - at.z, l = hypot(dx, dz) || 1, f = clamp(((B.x - at.x) * dx + (B.z - at.z) * dz) / l, 0, l) * 0.42; want.set(clamp(at.x + dx / l * (f - 3) + dz / l * 0.7 * at.side, -W + 0.5, W - 0.5), 2.0 + f * 0.05, clamp(at.z + dz / l * (f - 3) - dx / l * 0.7 * at.side, -L + 0.5, L - 0.5)); look.set(at.x + dx * 0.8 + (B.x - at.x - dx * 0.8) * 0.45, 0.8 + B.y * 0.3, at.z + dz * 0.8 + (B.z - at.z - dz * 0.8) * 0.45); return 50;
}
