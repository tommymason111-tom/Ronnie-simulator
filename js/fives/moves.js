// KICK ABOUT: REAL PEOPLE'S MOVEMENT (docs/kickabout/moves.md). assets/fives/moves.bin is a few minutes of real people running, stopping, cutting,
// side-stepping, backing off and kicking a ball (the CMU motion capture set, free to use; tools/fives/moves.py makes it), all in leg lengths and turns.
//   - the pick (motion matching): several times a second each player's feet, hips and next 0.7 s of path are held against every moment there is, both ways
//     round, and they carry on from whichever fits best. What it leaves behind dies away over a tenth of a second or so, so nothing pops
//   - planted feet (foot locking): a boot that comes down stays on that spot of the pitch till it's picked up. The legs are worked out from the hips to it
//   - a kick, a pass, a touch (motion warping): the swing's bent so the boot is AT the ball the moment it goes
//   - everybody's own: arms, belly, lean and bounce over the top (OWN)
// It stands in for js/gait.js while they're on this pitch (the same feet, the same names), so what's laid over a run goes on as it did.
// Nothing's made each frame, and it's all worked out from the match's own numbers: no dice.
import * as THREE from 'three';
import { Gait } from '../gait.js';
import { legFront, limb } from '../jointrules.js';

const { sin, cos, abs, min, max, hypot, atan2, sqrt, exp, PI, sign } = Math, TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), I = new THREE.Quaternion();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _F = new THREE.Quaternion(), _H = new THREE.Vector3(), _T = new THREE.Vector3(), _n = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _K = new THREE.Vector3(), _u = new THREE.Vector3(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _v = new THREE.Vector3(), _rk = { x: 0, y: 0, z: 0 };
const LEG = ['uLegL', 'lLegL', 'uLegR', 'lLegR'], SHIN = ['lLegL', 'lLegR'];
// where each number is in a frame (tools/fives/moves.py): the hips', chest's and head's turns, which way the arms point, where the hips are; then each
// foot: across, along, how high, how it's tipped, which way it points, which way its knee goes; then how fast they're going (across, along, turning)
const W = 42, PEL = 0, CHE = 4, HEA = 8, ARM = 12, HIP = 24, FT = [27, 33], VEL = 39, OFF = 39, ND = 21;
const AH = [0.2, 0.4, 0.7];      // (how far ahead the path's looked at, seconds)
// how much each thing counts: where the feet are, how they're going, the hips; the path ahead, and which way they'll face
const WT = [3.2, 3.2, 3.2, 3.2, 0.32, 0.32, 0.32, 0.32, 0.62, 0.62, 1.5, 1.5, 1.7, 1.7, 1.5, 1.5, 0.7, 0.9, 0.9, 0.6, 0.35];

const STEADY = 0.75, BEND = 0.38;
// ---- everybody's own way of going (over the recordings): sw: how much their arms swing, el: how bent, out: how far off their sides, lean: forward (degrees),
// up: how much they bounce, st: how long their stride is (under 1: short and quick), wide: feet apart, roll: shoulders from side to side
const OWN = {
  ronnie: { sw: 0.72, el: -0.1, out: 0.2, lean: -3, up: 0.85, st: 0.86, wide: 0.05, roll: 0.09 }, tommy: { sw: 1, el: 0.05, lean: 2 }, chloe: { sw: 0.9, el: 0.25, out: 0.05, up: 1.1, st: 0.97, wide: -0.02 }, lewis: { sw: 1.22, el: 0.12, lean: 1, up: 1.15, st: 1.06 },
  harry: { sw: 1.05, lean: -2, roll: 0.03 }, aidan: { sw: 0.82, el: -0.12, lean: 3, up: 0.9, st: 0.94, roll: 0.05 }, noah: { sw: 1.1, el: 0.15, out: 0.12, lean: 5, up: 0.9, wide: 0.03 }, oliver: { sw: 0.85, el: 0.2, lean: -1 },
  dylan: { sw: 0.95, el: -0.15, out: 0.06, lean: -2, roll: 0.05 }, connor: { sw: 0.9, el: 0.1, up: 1.2, st: 0.92 }, ethan: { sw: 0.9, lean: 4, st: 0.95 }, ian: { sw: 0.7, el: -0.15, out: 0.1, lean: 1, up: 0.8, st: 0.86, wide: 0.03, roll: 0.06 },
  alfie: { sw: 1.1, el: 0.1, up: 1.1, st: 0.95 }, aidanw: { sw: 0.88, lean: 2, up: 0.85, st: 0.9, roll: 0.03 }, ben: { sw: 1.05, el: 0.05, lean: -1, up: 1.05 }, joe: { sw: 0.95, el: -0.05, out: 0.04, lean: 2, st: 0.97 },
};
// (never picked: a second or less each, the arms all over the place, and at a sprint everybody ended up on them)
const SKIP = new Set(['143_03', '78_12']);
const own = (id) => { const o = OWN[id] || {}; return { sw: o.sw ?? 1, el: o.el || 0, out: o.out || 0, lean: (o.lean || 0) * PI / 180, up: o.up ?? 1, st: o.st ?? 1, wide: o.wide || 0, roll: o.roll || 0 }; };

// ---- the recordings, read once
let LIB = null, asked = null;
export const lib = () => LIB;
export const loadMoves = (url = './assets/fives/moves.bin') => asked || (asked = fetch(url).then(r => { if (!r.ok) throw new Error('moves ' + r.status); return r.arrayBuffer(); }).then(readMoves).catch(e => { asked = null; console.warn('moves', e); return null; }));
export function readMoves(buf) {
  const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x564d414b) throw new Error('not the moves'); const hl = dv.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), n = h.n; if (h.w !== W) throw new Error('moves: ' + h.w);
  const raw = new Int16Array(buf, 8 + hl, n * W), C = new Uint8Array(buf, 8 + hl + n * W * 2, n), D = new Float32Array(n * W); for (let i = 0; i < n; i++) for (let j = 0; j < W; j++) D[i * W + j] = raw[i * W + j] * h.sc[j] / 32767;
  // each moment's own numbers to be found by, this way round and then the other; where it can be joined (not in a kick, nor just before a take ends); what sort it is
  const F = new Float32Array(n * 2 * ND), ok = new Uint8Array(n), low = new Uint8Array(n), clip = new Uint8Array(n);
  h.clips.forEach((c, ci) => { const e = c.at + c.len, dt = 1 / c.fps;
    for (let i = c.at; i < e; i++) { clip[i] = ci; const o = i * ND, a = i * W, g = min(i + 1, e - 1), b = max(i - 1, c.at), q = 1 / ((g - b) * dt); ok[i] = c.tag !== 'k' && c.tag !== 'w' && !SKIP.has(c.n) && i < e - 0.24 * c.fps ? 1 : 0; low[i] = c.tag === 'd' ? 1 : 0;
      for (let f = 0; f < 2; f++) { const p = FT[f]; F[o + f * 2] = D[a + p]; F[o + f * 2 + 1] = D[a + p + 1]; F[o + 4 + f * 2] = (D[g * W + p] - D[b * W + p]) * q; F[o + 5 + f * 2] = (D[g * W + p + 1] - D[b * W + p + 1]) * q; }
      F[o + 8] = D[a + VEL]; F[o + 9] = D[a + VEL + 1];
      let x = 0, z = 0, y = 0, k = 0, j = i; for (let t = dt; k < 3 && t < 0.75; t += dt) { const r = j * W + VEL, s = sin(y), cc = cos(y); x += (D[r] * cc + D[r + 1] * s) * dt; z += (-D[r] * s + D[r + 1] * cc) * dt; y += D[r + 2] * dt; if (j < e - 1) j++; if (t >= AH[k] - 1e-4) { F[o + 10 + k * 2] = x; F[o + 11 + k * 2] = z; F[o + 17 + k] = y; k++; } }
      F[o + 16] = D[a + HIP + 1]; F[o + 20] = D[a + VEL + 2];
      const m = (i + n) * ND; for (let f = 0; f < 2; f++) { F[m + f * 2] = -F[o + 2 - f * 2]; F[m + f * 2 + 1] = F[o + 3 - f * 2]; F[m + 4 + f * 2] = -F[o + 6 - f * 2]; F[m + 5 + f * 2] = F[o + 7 - f * 2]; } for (let u = 8; u < 16; u += 2) { F[m + u] = -F[o + u]; F[m + u + 1] = F[o + u + 1]; } F[m + 16] = F[o + 16]; for (let u = 17; u < 21; u++) F[m + u] = -F[o + u]; } });
  for (let i = 0; i < n * 2; i++) for (let j = 0; j < ND; j++) F[i * ND + j] *= WT[j];
  const kicks = h.clips.map((c, i) => (c.tag === 'k' ? i : -1)).filter(i => i >= 0);
  return (LIB = { n, D, C, F, ok, low, clip, clips: h.clips, kicks });
}
// one moment of one take (f can be between two), this way round or the other, into out
function sample(ci, f, mir, out) {
  const L = LIB, c = L.clips[ci], g = clamp(f, 0, c.len - 1.001), i = g | 0, k = g - i, a = (c.at + i) * W, b = a + W, D = L.D; if (!mir) { for (let j = 0; j < W; j++) out[j] = D[a + j] + (D[b + j] - D[a + j]) * k; return; }
  const at = (j) => D[a + j] + (D[b + j] - D[a + j]) * k; for (let q = 0; q < 12; q += 4) { out[q] = at(q); out[q + 1] = -at(q + 1); out[q + 2] = -at(q + 2); out[q + 3] = at(q + 3); } for (let q = 0; q < 6; q++) { const u = ARM + q, w = u + 6, s = q % 3 ? 1 : -1; out[u] = s * at(w); out[w] = s * at(u); }
  out[HIP] = -at(HIP); out[HIP + 1] = at(HIP + 1); out[HIP + 2] = at(HIP + 2); for (let q = 0; q < 6; q++) { const u = FT[0] + q, w = FT[1] + q, s = q === 0 || q > 3 ? -1 : 1; out[u] = s * at(w); out[w] = s * at(u); } out[VEL] = -at(VEL); out[VEL + 1] = at(VEL + 1); out[VEL + 2] = -at(VEL + 2);
}
const contact = (ci, f, mir) => { const c = LIB.clips[ci], b = LIB.C[c.at + clamp(Math.round(f), 0, c.len - 1)]; return mir ? ((b & 1) << 1) | (b >> 1) : b; };
const S0 = new Float32Array(W), S1 = new Float32Array(W), Q = new Float32Array(ND);

const HL = 0.075, FHL = 0.06;      // (how long what's left of the last movement takes to halve: the body, a foot let go of)
export class Moves extends Gait {
  constructor(c, id) {
    super(c); this.o = own(id); this.ci = -1; this.fr = 0; this.mir = 0; this.age = 0; this.next = 0; this.cost = 0; this.picks = 0;
    this.y = new Float32Array(W); this.off = new Float32Array(OFF); this.offv = new Float32Array(OFF); this.prev = new Float32Array(W); this.pv = new Float32Array(OFF); this.has = false; this.rate = 1; this.stride = 1; this.dir = 0; this.accx = 0; this.accz = 0; this.pvx = 0; this.pvz = 0; this.want = null; this.wantYaw = null; this.low = 0; this.lowW = 0; this.wasLow = 0; this.seen = false;
    // each foot: held (hx, hz: the spot), how far off its recorded place it is since it was let go of (ox, oz and how fast that's changing), a step put in to catch up (st: how long it's got)
    this.lk = [0, 1].map(() => ({ on: false, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, vx: 0, vz: 0, oy: 0, st: 0, sd: 0, up: 0, wx: 0, wz: 0, h: 0, p: 0, k: 0, wy: 0 }));
    // the ball to be met: which foot, when, where (see meet)
    this.hit = { on: 0, i: 0, t: 0, x: 0, y: 0, z: 0, how: 0, len: 0, w: 0, off: 9, dx: 0, dz: 1, out: 0.16, cx: 0, cy: 0, cz: 0, miss: 0 }; this.force = 0; this.tk = false; this.tkW = 0; this.co = { on: false, bob: 0, q: new Float32Array(9) }; this.dropBase = 0;
  }
  // the run's going again from however they are (the feet as f.x, f.y, f.z say, the hips at bob): the next frame's from there
  from(bob, F, was, sw = 0, sh = 0, vb = 0) { const co = this.co; co.on = true; co.bob = bob; co.sw = sw; co.sh = sh; co.vb = vb; for (let j = 0; j < 8; j++) co.q[j] = was ? was[j] : 0; co.q[8] = was ? 1 : 0; for (let i = 0; i < 2; i++) { const l = this.lk[i], f = F[i]; l.cx = f.x; l.cy = f.y; l.cz = f.z; l.cp = clamp(f.pitch || 0, -0.5, 1.2); l.cyaw = f.yaw; } this.seen = false; }
  lift(ft) { const l = this.lk[ft.side > 0 ? 0 : 1]; if (l.on) this.let(l); ft.stance = false; }
  let(l) { l.on = false; l.st = 0; }

  // ---- which moment to carry on from
  query(yaw) {
    const len = this.L, s = sin(yaw), c = cos(yaw), k = 1 / len, y = this.y; for (let f = 0; f < 2; f++) { const l = this.lk[f], x = (l.wx - this.r.root.x) * k, z = (l.wz - this.r.root.z) * k; Q[f * 2] = x * c - z * s - (f ? -1 : 1) * this.hipx * k; Q[f * 2 + 1] = x * s + z * c; Q[4 + f * 2] = this.pv[FT[f]]; Q[5 + f * 2] = this.pv[FT[f] + 1]; }
    // (past a good run they're found by a slower one: the long clean takes are there, and the stride's stretched to the speed)
    const v0 = hypot(this.vx, this.vz) * k, k1 = v0 > 4.5 ? k * (4.5 + (v0 - 4.5) * 0.3) / v0 : k, vx = this.vx * k1, vz = this.vz * k1; Q[8] = vx * c - vz * s; Q[9] = vx * s + vz * c; const T = 0.26, ax = this.accx * k, az = this.accz * k, to = this.wantYaw == null ? 0 : wrap(this.wantYaw - yaw);
    for (let j = 0; j < 3; j++) { const t = AH[j], e = 1 - exp(-t / T), g = T * (t - T * e), x = vx * t + ax * g, z = vz * t + az * g; let px = x, pz = z; { const v = hypot(vx, vz), al = (ax * vx + az * vz) / max(0.05, v); if (al < 0 && v > 0.1) { const stop = v / -al; if (stop < t && abs(ax * vz - az * vx) < -al * v * 0.5) { px = vx * stop * 0.5; pz = vz * stop * 0.5; } } } Q[10 + j * 2] = px * c - pz * s; Q[11 + j * 2] = px * s + pz * c; Q[17 + j] = to * (j ? 1 : 0.65) + (j ? 0 : 0); }
    Q[16] = this.low > 0 ? 0.8 : hypot(vx, vz) < 0.3 ? 0.97 : y[HIP + 1]; Q[20] = clamp(this.yawRate, -5, 5); for (let j = 0; j < ND; j++) Q[j] *= WT[j];
  }
  costOf(i, m, top) { const L = LIB, F = L.F, o = (m ? i + L.n : i) * ND; let s = (L.low[i] ? (this.low > 0 ? 0 : 2.4) : this.low > 0 ? 4 : 0) + (L.low[i] !== this.wasLow && !this.low === !this.wasLow ? 0.9 : 0); for (let j = 8; j < ND; j++) { const d = F[o + j] - Q[j]; s += d * d; } if (s > top) return s; for (let j = 0; j < 8; j++) { const d = F[o + j] - Q[j]; s += d * d; } return s; }
  pick() {
    const L = LIB, n = L.n, cur = this.ci >= 0 ? L.clips[this.ci].at + (this.fr | 0) : -1, end = this.ci >= 0 && this.fr > L.clips[this.ci].len - 3; let best = -1, bm = 0, bd = 1e9, cc = 1e9; if (cur >= 0 && !end && L.clips[this.ci].tag !== 'k') cc = this.costOf(cur, this.mir, 1e9);
    // (a take that's run out at a steady pace goes round again from a stride back in it, either way round, if it's anywhere near as good)
    if (end && this.steady && this.ci >= 0 && L.clips[this.ci].tag === 'r') { const c = L.clips[this.ci]; let b = -1, d0 = 1e9, bm0 = 0; for (let m = 0; m < 2; m++) for (let i = c.at, e = c.at + this.fr - 0.45 * c.fps; i < e; i++) { if (!L.ok[i]) continue; const late = 1.6 * (i - c.at) / c.len, d = this.costOf(i, m, d0 - late) + late; if (d < d0) { d0 = d; b = i; bm0 = m; } } if (b >= 0 && d0 < this.cost * 1.6 + 2.2) { this.cost = this.cost * 0.7 + d0 * 0.3; this.jump(this.ci, b - c.at, bm0); return; } }
    for (let m = 0; m < 2; m++) for (let i = m; i < n; i += 4) { if (!L.ok[i]) continue; const d = this.costOf(i, m, bd * 1.25); if (d < bd) { bd = d; best = i; bm = m; } }
    if (best < 0) return; for (let i = max(0, best - 2), e = min(n - 1, best + 2), c0 = L.clip[best]; i <= e; i++) if (L.ok[i] && L.clip[i] === c0) { const d = this.costOf(i, bm, bd); if (d < bd) { bd = d; best = i; } }
    this.cost = min(cc, bd); if (bd > (cur >= 0 && !L.low[cur] === this.low > 0 ? cc * 0.95 : cc * (this.steady ? 0.22 : this.age < 0.18 ? 0.45 : 0.72) - 0.12)) return; const c = L.clip[best], f = best - L.clips[c].at; if (c === this.ci && bm === this.mir && abs(f - this.fr) < 5) return; this.jump(c, f, bm);
  }
  // on to another moment: how it differs from how they're going now is kept, and dies away
  jump(ci, f, mir) {
    if (this.ci >= 0 || this.has) { const o = this.off, v = this.offv, dt = 1 / 60, r = LIB.clips[ci].fps * dt; sample(ci, f, mir, S0); sample(ci, f + r, mir, S1); for (let q = 0; q < 12; q += 4) if (S0[q] * this.y[q] + S0[q + 1] * this.y[q + 1] + S0[q + 2] * this.y[q + 2] + S0[q + 3] * this.y[q + 3] < 0) for (let j = q; j < q + 4; j++) { this.y[j] = -this.y[j]; this.pv[j] = -this.pv[j]; }
      for (let j = 0; j < OFF; j++) { o[j] = this.y[j] - S0[j]; v[j] = clamp(this.pv[j] - (S1[j] - S0[j]) / dt, -12, 12); } }
    this.ci = ci; this.fr = f; this.mir = mir ? 1 : 0; this.age = 0; this.picks++; this.wasLow = LIB.low[LIB.clips[ci].at];
  }

  // ---- once a frame
  update(dt) {
    const r = this.r; if (r.footAxes !== this.gk) { this.geom(); this.reset = true; } dt = clamp(dt || 0, 0, 0.1); this.lastT = this.c.t; if (!LIB) return super.update(dt, true, 1); this.blend = 1; if (this.frame !== r.frameNo) { this.frame = r.frameNo; this.go(dt); } this.put(dt);
  }
  go(dt) {
    this.dropBase = this.dropPrev || 0; const r = this.r, root = r.root, yaw = r.yaw; this._s = this.scales(); this.L = this.leg[0].L1 + this.leg[0].L2; this.hipx = abs(this.leg[0].ank.x); this.dtLast = dt; const g = (r.group && r.group.scale.x) || 1; this.heavy = clamp(max(r.fat || 0, this.c.heavy || 0, (g - 1.1) * 1.8), 0, 1);
    const mv = r.moveVel, fresh = this.reset || !this.seen || this.ci < 0; if (fresh) { this.vx = mv.x; this.vz = mv.z; this.accx = this.accz = 0; this.yawRate = 0; this.lastYaw = yaw; }
    if (dt > 0) { const ax = (mv.x - this.vx) / dt, az = (mv.z - this.vz) / dt, k = 1 - exp(-dt / 0.06); this.accx += (clamp(ax, -16, 16) - this.accx) * k; this.accz += (clamp(az, -16, 16) - this.accz) * k; this.yawRate += (clamp(wrap(yaw - this.lastYaw) / dt, -9, 9) - this.yawRate) * (1 - exp(-dt / 0.08)); } this.vx = mv.x; this.vz = mv.z; this.lastYaw = yaw;
    const v = this.vb = hypot(this.vx, this.vz); if (v > 3) this.low = 0; this.moveW = sm((v - 0.05) / 0.5); this.idleW = 1 - this.moveW; this.run = sm((v - 1.9) / 0.9); this.spr = sm((v - 4) / 2);
    if (fresh) { const co = this.co.on ? this.co : null; this.reset = this.hard = false; for (let i = 0; i < 2; i++) { const l = this.lk[i]; l.on = false; l.st = l.ox = l.oz = l.vx = l.vz = l.oy = 0; if (!co) { const sd = i ? -1 : 1; l.wx = root.x + cos(yaw) * sd * this.hipx; l.wz = root.z - sin(yaw) * sd * this.hipx; } else { l.wx = l.cx; l.wz = l.cz; } } if (!co) { this.has = false; this.ci = -1; this.hit.on = 0; this.force = 0; } this.pv.fill(0); this.pick2(yaw, co); this.co.on = false; this.seen = true; }
    this.age += dt; this.next -= dt; { const go = v < 1.2 && hypot(this.accx, this.accz) > 3; if (go && !this.woke && this.force <= 0) this.next = 0; this.woke = go; }      // (off from a standstill: they step now, not when they'd next have looked)
    const c = LIB.clips[this.ci], y = this.y;
    // how fast it's played and how long the strides are, so the feet go over the ground at just the speed they're going
    const vd = hypot(S1[VEL], S1[VEL + 1]) * this.L, q = v > 0.35 && vd > 0.35 ? clamp(v / vd, 0.45, 2) : 1, st = this.o.st * (1 - 0.12 * this.heavy), k = dt > 0 ? 1 - exp(-dt / 0.09) : 1; if (this.force <= 0) { const rt = clamp(q ** 0.45 / (v > 1 ? st : 1), 0.75, 1.35); this.rate += (rt - this.rate) * k; }
    this.stride += (clamp(q / max(0.4, this.rate), 0.5, 1.5) - this.stride) * k; { const a = v > 0.8 && vd > 0.8 ? clamp(wrap(atan2(this.vx, this.vz) - yaw - atan2(S1[VEL], S1[VEL + 1])), -0.7, 0.7) : 0; this.dir += (a - this.dir) * k; }
    // (stood still: once they've come to rest they stay as they are, no going round and round a second of somebody fidgeting. And at a steady pace they stay on the one they're on)
    const calm = hypot(this.accx, this.accz) < 2.5 && abs(this.yawRate) < 0.6 && (this.wantYaw == null || abs(wrap(this.wantYaw - yaw)) < 0.3); this.steady = calm && v > 0.8; const rest = calm && v < 0.12 && this.force <= 0 && this.age > 0.12 && vd < 0.3 && !this.wasLow === !(this.low > 0); this.hold = clamp((this.hold || 0) + (rest ? dt / 0.2 : -dt / 0.08), 0, 1); if (rest && this.hold > 0.5) this.next = max(this.next, 0.05);
    this.fr += dt * c.fps * this.rate * (1 - sm(this.hold)); if (this.force > 0) { this.force -= dt; if (this.force <= 0) this.next = 0; } const done = this.fr >= c.len - 2; if (done || (this.force <= 0 && this.next <= 0)) { this.query(yaw); this.pick(); this.next = v < 0.2 ? 0.24 : 0.12; if (done && this.fr >= LIB.clips[this.ci].len - 2) this.fr = LIB.clips[this.ci].len - 2; }
    sample(this.ci, this.fr, this.mir, S1);
    // (what's left of how they were: critically damped, halved every HL seconds)
    const o = this.off, ov = this.offv, d = 1.3863 / HL, e = exp(-d * dt); for (let j = 0; j < OFF; j++) { const j0 = o[j], j1 = ov[j] + d * j0; o[j] = (j0 + j1 * dt) * e; ov[j] = (ov[j] - j1 * dt * d) * e; const was = y[j]; y[j] = S1[j] + o[j]; if (dt > 0) this.pv[j] = this.has ? (y[j] - was) / dt : 0; }
    for (let j = OFF; j < W; j++) y[j] = S1[j]; this.has = true; this.feetOn(dt, yaw);
  }
  pick2(yaw, co) { for (let j = 0; j < 8; j++) Q[j] = 0; this.has = false; if (this.next > 0) this.next = 0; const y = this.y; if (!co) { y[HIP + 1] = 0.97; } this.query(yaw); this.ci = -1; this.pick(); sample(this.ci, this.fr, this.mir, this.y); sample(this.ci, this.fr, this.mir, S1); this.off.fill(0); this.offv.fill(0); this.next = 0.12; this.has = true;
    if (co) { const len = this.L, s = sin(yaw), c = cos(yaw), H = this.leg[0].hip.y, an = this.leg[0].ank.y; this.off[HIP + 1] = (co.bob + H - an) / len - this.y[HIP + 1]; this.off[HIP] = co.sw / len / (1 + this.heavy) - this.y[HIP]; this.off[HIP + 2] = co.sh / len - this.y[HIP + 2]; this.offv[HIP + 1] = clamp(co.vb / len, -2.5, 1.5); for (let i = 0; i < 2; i++) { const l = this.lk[i], p = FT[i], sd = i ? -1 : 1, x = (l.cx - this.r.root.x) / len, z = (l.cz - this.r.root.z) / len; this.off[p] = x * c - z * s - sd * this.hipx / len - this.y[p]; this.off[p + 1] = x * s + z * c - this.y[p + 1]; this.off[p + 2] = max(0, (l.cy - 0.02 - an) / len) - this.y[p + 2]; this.off[p + 3] = l.cp - this.y[p + 3]; this.off[p + 4] = clamp(wrap(l.cyaw - yaw), -1, 1) - this.y[p + 4]; } if (co.q[8]) for (let q = 0; q < 8; q += 4) { let d = 0; for (let j = q; j < q + 4; j++) d += co.q[j] * this.y[j]; for (let j = q; j < q + 4; j++) this.off[j] = (d < 0 ? -1 : 1) * co.q[j] - this.y[j]; } for (let j = 0; j < OFF; j++) this.y[j] += this.off[j]; } }

  // ---- the feet: where each would be flat on the pitch (wx, wz), how far off it (h) and how it's tipped (p). Down: held to the spot it came down on
  feetOn(dt, yaw) {
    const r = this.r, y = this.y, len = this.L, s = sin(yaw), c = cos(yaw), v = this.vb, bits = contact(this.ci, this.fr, this.mir), cd = cos(this.dir), sd_ = sin(this.dir), mx = v > 0.3 ? (this.vx * c - this.vz * s) / v : 0, mz = v > 0.3 ? (this.vx * s + this.vz * c) / v : 1, H = this.hit;
    for (let i = 0; i < 2; i++) {
      const l = this.lk[i], p = FT[i], sd = i ? -1 : 1, ft = this.feet[i]; let x = y[p], z = y[p + 1], a = x * mx + z * mz, b = -x * mz + z * mx; a *= this.stride; x = a * mx - b * mz; z = a * mz + b * mx; { const t = x * cd + z * sd_; z = -x * sd_ + z * cd; x = t; }
      x = x * len + sd * (this.hipx + (this.o.wide + 0.07 * this.heavy) * this.kH); z = z * len; const X0 = r.root.x + x * c + z * s, Z0 = r.root.z - x * s + z * c, fy = wrap(y[p + 4]); let down = !!(bits & (1 << i)); if (H.on && H.i === i && H.w > 0) down = false; const px = l.wx, pz = l.wz;
      const dx = l.x - X0, dz = l.z - Z0; l.ex = dx; l.ez = dz; const far = hypot(dx, dz), busy = H.on && H.t > -0.01 && H.off === 0 && H.how !== 'touch' && H.i !== i, other = this.lk[1 - i];
      if (l.on) { const lim = busy ? 0.8 : v < 0.5 ? 0.1 : 0.42, tw = abs(wrap(l.yaw - yaw - fy)); if (!down) { this.let(l); this.keep(l, dx, dz, yaw + fy); l.hl = clamp(this.till(i) * 0.24, 0.045, 0.1); } else if (((l.again && !busy) || far > lim * len || tw > (v < 0.5 ? 0.45 : 0.9)) && !other.st && (v > 0.5 || other.on)) { this.let(l); this.keep(l, dx, dz, yaw + fy); l.st = l.sd = v < 0.5 ? 0.26 : 0.2; l.up = v < 0.5 ? 0.035 : 0.05; l.again = 0; } }
      if (l.st > 0) { l.st -= dt; if (l.st <= 0) { l.st = 0; } }
      if (!l.on) { // (what's left of where it was held dies away as it swings; put in a step, over the length of it)
        const d = 1.3863 / (l.sd > 0 && l.st > 0 ? l.sd * 0.28 : l.hl || FHL), e = exp(-d * dt), kx = l.vx + d * l.ox, kz = l.vz + d * l.oz; l.ox = (l.ox + kx * dt) * e; l.vx = (l.vx - kx * dt * d) * e; l.oz = (l.oz + kz * dt) * e; l.vz = (l.vz - kz * dt * d) * e; l.oy *= e;
        l.wx = X0 + l.ox; l.wz = Z0 + l.oz; l.wy = yaw + fy + l.oy; l.h = max(0, y[p + 2]) * len; if (l.st > 0) l.h = max(l.h, l.up * this.kH * sin(PI * (1 - l.st / l.sd)));
        if (down && !l.st && l.h < 0.03 * len) { l.on = true; l.x = l.wx; l.z = l.wz; l.yaw = l.wy; }
      }
      // (going over the grass, it's clear of it: by as much as it's quick)
      if (!l.on && dt > 0) { const sp = hypot(l.wx - px, l.wz - pz) / dt, m = clamp((sp - 0.4) * 0.014, 0, 0.03) * this.kH; l.cl = (l.cl || 0) + (m - (l.cl || 0)) * (1 - exp(-dt * 40)); l.h = max(l.h, l.cl); } else l.cl = 0;
      if (l.on) { l.wx = l.x; l.wz = l.z; l.wy = l.yaw; l.h = max(0, y[p + 2]) * len; }
      l.p = y[p + 3]; l.k = y[p + 5]; ft.stance = l.on; ft.px = l.wx; ft.pz = l.wz; ft.py = 0.02 + this.leg[i].ank.y; ft.pyaw = ft.tyaw = l.wy; l.air = l.on ? 0 : (l.air || 0) + dt; ft.w = l.on ? 0 : min(1, l.air / 0.34); ft.ph = l.on ? 0.2 : 0.7;
    }
  }
  // (how long till this foot's down again, in what they're playing)
  till(i) { const c = LIB.clips[this.ci]; for (let k = 1; k < 24; k++) { const f = this.fr + k * c.fps / 30; if (f > c.len - 1) break; if (k > 2 && contact(this.ci, f, this.mir) & (1 << i)) return k / 30 / this.rate; } return 0.35; }
  keep(l, dx, dz, yw) { l.ox = dx; l.oz = dz; l.oy = wrap(l.yaw - yw); l.vx = l.vz = 0; }

  // ---- and on to the body: the hips, chest and arms, everybody's own way of holding them, then the legs from the hips to the feet
  put(dt) {
    const r = this.r, P = r.pose, y = this.y, o = this.o, len = this.L, h = this.heavy, mw = this.moveW, kH = this.kH, ck = clamp(this.c.crouchK || 0, 0, 1) * (1 - this.lowW);
    P.pelvis.set(y[0], y[1], y[2], y[3]).normalize(); P.chest.set(y[4], y[5], y[6], y[7]).normalize(); P.head.set(y[8], y[9], y[10], y[11]).normalize(); const lean = o.lean * mw - 0.05 * h, rl = (o.roll + 0.05 * h) * mw * clamp((this.lk[1].wx - this.lk[0].wx) * sin(r.yaw) + (this.lk[1].wz - this.lk[0].wz) * cos(r.yaw), -0.6, 0.6) / 0.6;
    if (lean || rl) P.chest.premultiply(_q.setFromAxisAngle(X, lean)).premultiply(_q.setFromAxisAngle(Z, rl)); if (ck) { P.pelvis.multiply(_q.setFromAxisAngle(X, 0.35 * ck)); }
    // (STEADY: their back stays over their hips. What's left of a lean to one side is the slow part, into a turn; the quick part, over and back with every step, is most of it taken out, or their head swung 5 to 7 cm each way at a run)
    { const q = P.chest, u = 2 * (q.x * q.y - q.w * q.z), e = 1 - exp(-dt * 3.2); if (this.slow === undefined || abs(u - this.slow) > 0.5) this.slow = u; this.slow += (u - this.slow) * e; const k = (u - this.slow) * STEADY * mw; if (abs(k) > 1e-4) q.premultiply(_q.setFromAxisAngle(Z, k)); }
    // (and nobody goes about bent double: some of those recorded were down at 40 to 55 degrees to guard somebody, which from up here looked like looking for a contact lens. Past BEND most of it's taken off; their head and their arms are as they were, and a tackle's left alone)
    { const w = 1 - this.tkW; for (let i = 0; i < 2; i++) { const q = i ? P.pelvis : P.chest, a = atan2(2 * (q.y * q.z + q.w * q.x), 1 - 2 * (q.x * q.x + q.y * q.y)), c = BEND * (i ? 0.8 : 1); if (a > c && a < 1.5) q.premultiply(_q.setFromAxisAngle(X, -(a - c) * 0.75 * w)); } }
    r.swayX = y[HIP] * len * (1 + h); r.shiftZ = y[HIP + 2] * len - 0.1 * kH * ck; let top = 0.93 + (y[HIP + 1] - 0.93) * (mw > 0.5 ? o.up : 1); top += max(0, 0.86 - top) * 0.7 * this.lowW; top += max(0, 0.985 - top) * (this.rise || 0); r.bob = this.leg[0].ank.y + top * len - this.leg[0].hip.y - 0.3 * kH * ck; r.jiggle = 0;
    // (their arms: the recorded ones, swung and bent as much as theirs are, held off a belly; stood still, as they hang)
    const out = o.out + 0.42 * h + (r.clips && r.clips.out ? r.clips.out * 0.8 : 0), rest = r.rest, wi = rest ? this.idleW * (1 - this.lowW) * (1 - this.tkW) : 0;
    for (let i = 0; i < 2; i++) { const S = i ? 'R' : 'L', sx = i ? -1 : 1, a = ARM + i * 6, U = P['uArm' + S], L = P['lArm' + S]; let x = y[a] + sx * out, z = y[a + 2] * (1 + (o.sw - 1) * mw); _v.set(max(x * sx, 0.12) * sx, min(y[a + 1], 0.75), z).normalize(); U.setFromUnitVectors(r.parts['uArm' + S].def.dir, _v); const ey = y[a + 4] + o.el * mw; _v.set(y[a + 3] + sx * out * 0.6, ey, y[a + 5] * (1 + (o.sw - 1) * 0.6 * mw)).normalize(); L.setFromUnitVectors(r.parts['lArm' + S].def.dir, _v); if (wi > 0 && rest.q['uArm' + S]) { U.slerp(rest.q['uArm' + S], wi * 0.85); L.slerp(rest.q['lArm' + S], wi * 0.85); } }
    this.curlTo(0.3 + 0.25 * this.run); if (r.holds || this.cw) this.carry(dt); this.lowW += ((this.low > 0 ? 1 : 0) - this.lowW) * (1 - exp(-dt * 8)); this.tkW += ((this.tk && this.force > 0 ? 1 : 0) - this.tkW) * (1 - exp(-dt * 7));
    for (let i = 0; i < 2; i++) { const l = this.lk[i], ft = this.feet[i], leg = this.leg[i]; let p = l.p; ft.free = 0; ft.upx = 0; if (l.on && leg.foot) p = max(p, min(1.1, this.heelUp(ft, leg, p))); if (l.xf !== this.frame) { l.xf = this.frame; l.x0 = l.xp || 0; } p = min(max(p, 1.25), max(p, l.p + l.x0 - 4 * dt));      // (a heel that's had to come up goes back down in its own time)
      this.rocker(ft, leg, l.wx, 0.02 + leg.ank.y, l.wz, l.wy, p, ft.rk || (ft.rk = { x: 0, y: 0, z: 0 })); ft.ax = ft.rk.x; ft.ay = ft.rk.y + l.h; ft.az = ft.rk.z; ft.pitch = p; ft.fyaw = l.wy; }
    if (this.told || this.poW > 0) this.posed(dt); this.warp(dt); this.bob0 = r.bob; this.solveLegs(true); this.bob1 = r.bob; this.note();
  }
  // ---- TOLD WHERE THEY STAND (a stretch before a match, js/fives/warmup.js): told = { top, back, side, tilt, sink, f: [left, right] } or null, and they go back to their own. In their own
  // heights and as they face: how high their hips are (of a leg's length; or how far down they sink), how far back and to their left, tipped forward (radians). Each foot: x, z, yaw where it's
  // stood, p how it's tipped (under 0: on its heel), up: 0 to 1 off the floor and to hx, hy, hz (the ankle), toe: how far pointed, k: which way the knee goes. A foot that's to be somewhere else
  // steps there, one at a time, and then it's stood still. No f: the recording's own feet
  posed(dt) {
    const r = this.r, kH = this.kH, O = this.told || this.toldWas, s = sin(r.yaw), c = cos(r.yaw), po = this.po || (this.po = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, t: -1, len: 0.3, h: 0, fx: 0, fz: 0, fy: 0 }))); this.toldWas = O; const was = this.poW || 0; this.poW = clamp(was + (this.told ? dt : -dt) / 0.35, 0, 1); const w = sm(this.poW); if (!O) return;
    if (O.top !== undefined) r.bob += (this.leg[0].ank.y + O.top * this.L - this.leg[0].hip.y - r.bob) * w; if (O.sink) r.bob -= O.sink * kH * w; if (O.f) { r.swayX = (r.swayX || 0) * (1 - w) + (O.side || 0) * kH * w; r.shiftZ = (r.shiftZ || 0) * (1 - w) + (O.back || 0) * kH * w; } if (O.tilt) r.pose.pelvis.multiply(_q.setFromAxisAngle(X, O.tilt * w));
    if (!O.f || !this.told) { this.poIn = false; return; }
    for (let i = 0; i < 2; i++) {
      const F = O.f[i], l = this.lk[i], ft = this.feet[i], leg = this.leg[i], q = po[i], o = po[1 - i], up = clamp(F.up || 0, 0, 1); if (!this.poIn) { q.x = l.wx; q.z = l.wz; q.yaw = l.wy; q.t = -1; } const X1 = r.root.x + (F.x * c + F.z * s) * kH, Z1 = r.root.z + (-F.x * s + F.z * c) * kH, y1 = r.yaw + (F.yaw || 0), d = hypot(X1 - q.x, Z1 - q.z), tw = abs(wrap(y1 - q.yaw));
      if (up > 0.02) { q.x = X1; q.z = Z1; q.yaw = y1; q.t = -1; } else if (q.t < 0 && (d > 0.025 || tw > 0.12) && o.t < 0 && !(O.f[1 - i].up > 0.02)) { q.t = 0; q.len = clamp(0.24 + d * 0.4, 0.26, 0.44); q.h = clamp(0.03 + d * 0.12, 0.03, 0.08) * kH; q.fx = q.x; q.fz = q.z; q.fy = q.yaw; }
      let h = 0; if (q.t >= 0) { q.t += dt; const u = min(1, q.t / q.len), e = sm(u); q.x = q.fx + (X1 - q.fx) * e; q.z = q.fz + (Z1 - q.fz) * e; q.yaw = q.fy + wrap(y1 - q.fy) * e; h = sin(PI * u) * q.h; if (u >= 1) q.t = -1; }
      const p = F.p || 0, e = sm(up); this.rocker(ft, leg, q.x, 0.02 + leg.ank.y, q.z, q.yaw, p, _rk); ft.ax = _rk.x; ft.ay = _rk.y + h; ft.az = _rk.z; ft.pitch = p; ft.fyaw = q.yaw; l.x = l.wx = q.x; l.z = l.wz = q.z; l.yaw = l.wy = q.yaw; l.h = h; l.ox = l.oz = l.vx = l.vz = l.oy = 0; l.st = 0; l.again = 0; l.on = ft.stance = q.t < 0 && !up; l.k = F.k || 0; l.p = p; ft.px = l.wx; ft.pz = l.wz; ft.pyaw = l.wy; if (!l.on) ft.free = 0.01;
      if (up) { ft.ax += (r.root.x + (F.hx * c + F.hz * s) * kH - ft.ax) * e; ft.az += (r.root.z + (-F.hx * s + F.hz * c) * kH - ft.az) * e; ft.ay += (F.hy * kH - ft.ay) * e; ft.toe = F.toe || 0; ft.toeW = e; ft.free = 0.01; }
    } this.poIn = true;
  }
  note() { const r = this.r, P = r.pose; this.sx0 = r.root.x; this.sz0 = r.root.z; this.sy0 = r.yaw; this.sw0 = r.swayX || 0; this.sh0 = r.shiftZ || 0; (this.pq0 || (this.pq0 = new THREE.Quaternion())).copy(P.pelvis); for (let i = 0; i < 4; i++) this.wq[i].copy(P[LEG[i]]); this.written = true; }
  late() { if (this.frame !== this.r.frameNo || !this.written) this.relax(); }

  // ---- THE BALL MET. t: seconds till it goes. (x, y, z): the ball's middle then. (dx, dz): which way it'll go. how: 'kick' | 'pass' | 'touch'. foot: 0 their left, 1 their right
  meet(how, foot, t, x, y, z, dx, dz, hard = 0.7) {
    const H = this.hit; if (!LIB) return; H.on = 1; H.i = foot; H.t = H.len = max(0.001, t); H.x = x; H.y = y; H.z = z; const l = hypot(dx, dz) || 1; H.dx = dx / l; H.dz = dz / l; H.how = how; H.off = 0; H.out = how === 'touch' ? 0.12 : how === 'up' ? 0.24 : how === 'kick' ? 0.4 : 0.36; H.hard = hard; H.th = 9; H.w = 0; H.miss = 9; this.tk = false; if (how === 'touch' || how === 'up') return;
    // (a real kick, the one whose feet and hips are nearest to how they are now that long before the ball goes)
    const L = LIB; let best = -1, bd = 1e9, bf = 0; this.query(this.r.yaw); const other = H.y < 0.35 ? 2 : 1; for (let u = 0; u < other; u++) for (const ci of L.kicks) { const c = L.clips[ci], ff = u ? 1 - foot : foot, mir = c.foot === ff ? 0 : 1; for (let rt = 0.9; rt < 1.75; rt += 0.2) { const f = c.hit - t * c.fps * rt; if (f < 1) continue; const o = (c.at + (f | 0) + (mir ? L.n : 0)) * ND, F = L.F; let s = abs(rt - 1.1) * 0.6 + u * 0.9; for (let j = 0; j < 10; j++) { const d = F[o + j] - Q[j]; s += d * d; } if (s < bd) { bd = s; best = ci; bf = f; this.kr = rt; H.i = ff; } } }
    if (best < 0) return; const c = L.clips[best]; this.jump(best, bf, c.foot === H.i ? 0 : 1); this.rate = this.kr; this.force = t + (how === 'kick' ? 0.36 : 0.12);
  }
  // one named take, from start to finish, in place of the search (the warm-up before a match: takes tagged 'w' are never picked in one). from, to: seconds into it; end(): back to the match's own. True while it's on
  take(name, o = {}) { if (!LIB) return false; const ci = LIB.clips.findIndex(c => c.n === name); if (ci < 0) return false; const c = LIB.clips[ci], f = clamp((o.from || 0) * c.fps, 0, c.len - 3), len = (o.to ? min(o.to * c.fps, c.len - 3) : c.len - 3) - f; if (len < 1) return false; this.hit.on = 0; this.jump(ci, f, o.mir ? 1 : 0); this.rate = o.rate || 1; this.force = len / c.fps / this.rate; this.tk = true; return true; }
  // (how fast whoever it was moved about in it just now: across, along, m/s)
  pace(out) { const k = this.L * this.rate; out.x = out.z = 0; if (this.ci >= 0 && LIB) { const c = LIB.clips[this.ci], a = (c.at + clamp(this.fr | 0, 0, c.len - 1)) * W + VEL; out.x = LIB.D[a] * k * (this.mir ? -1 : 1); out.z = LIB.D[a + 1] * k; } return out; }
  taking() { return this.force > 0 && !this.hit.on; }
  end() { this.force = 0; this.next = 0; }
  drop() { const H = this.hit; H.on = 0; H.w = 0; this.force = 0; this.next = 0; }
  // a touch on the run: whichever foot's coming through by then, if one is
  touch(t, x, z) { const c = LIB.clips[this.ci], f = this.fr + t * c.fps * this.rate; if (f > c.len - 2) return; const b = contact(this.ci, f, this.mir), i = b === 1 ? 1 : b === 2 ? 0 : -1; if (i < 0 || this.lk[i].on && this.lk[i].st) return; const s = sin(this.r.yaw), k = cos(this.r.yaw); this.meet('touch', i, t, x, 0.11, z, s, k); }
  // where the boot meets it, from the ankle with the foot flat: the laces for a shot, the inside for a pass, the toe end for a touch
  warp(dt) {
    const H = this.hit; if (!H.on) return; const ft = this.feet[H.i], leg = this.leg[H.i], sd = H.i ? -1 : 1, bz = leg.ball.z, low = leg.ball.y; H.t -= H.off < 0.5 ? dt : 0; const now = H.t <= 0 && H.off === 0; if (H.t <= 0) H.off = H.off === 0 ? clamp(-H.t, 1e-4, dt) : H.off + dt;      // (only as far on as it's gone past it)
    if (H.how === 'up') { this.flick(ft, leg, sd); return; }
    const kick = H.how === 'kick', pass = H.how === 'pass';
    const a = H.t > 0 ? sm(1 - H.t / H.len) : 1 - sm(kick ? (H.off - 0.16) / (H.out - 0.16) : pass ? (H.off - 0.14) / (H.out - 0.14) : H.off / H.out); H.w = a; if (H.t <= 0 && H.off > H.out) { H.on = 0; H.w = 0; const l = this.lk[H.i]; l.on = false; return; }
    // (a shot: the hips come round and back with it, the chest stays over it)
    if (kick) { const w = H.hard * (H.t > 0 ? a * 0.5 : 0.5 + 0.5 * sm(H.off / 0.1)) * (H.t > 0 ? 1 : a), P = this.r.pose; P.pelvis.premultiply(_q.setFromAxisAngle(Y, -sd * 0.3 * w)).multiply(_q.setFromAxisAngle(X, -0.16 * w)); P.chest.premultiply(_q.setFromAxisAngle(Y, sd * 0.2 * w)); }
    // (the boot's own angle at it: toes down and the foot round to the ball for a shot, side on for a pass)
    const way = atan2(H.dx, H.dz), yw = kick ? way - sd * -0.22 : pass ? way + sd * 1.05 : ft.fyaw, pt = kick ? clamp(0.75 - (H.y - 0.11) * 0.8, 0.1, 0.8) : pass ? -0.12 : 0.15; ft.fyaw += wrap(this.r.yaw + clamp(wrap(yw - this.r.yaw), -1.2, 1.2) - ft.fyaw) * a; ft.pitch += (pt - ft.pitch) * a;
    // (...and through it: the leg straightens and swings on up from the hip, as far as it was hit hard)
    let hx = 0, hy = 0, hz = 0; if (kick || pass) { const r = this.r, sn = sin(r.yaw), cs = cos(r.yaw), sz = r.shiftZ || 0, sw = r.swayX || 0; _H.copy(leg.hip).sub(this.pelA).applyQuaternion(r.pose.pelvis).add(this.pelA); hx = r.root.x + sn * (sz + _H.z) + cs * (sw + _H.x); hz = r.root.z + cs * (sz + _H.z) - sn * (sw + _H.x); hy = 0.02 + r.bob - (this.dropPrev || 0) + _H.y; }
    if ((kick || pass) && H.t <= 0 && !now && H.th !== 9) {      // (from the frame after: as it's struck the boot's on the ball, however fast they're running)
      const L = this.L, u = H.off, th = H.th + (kick ? 0.35 + 0.85 * H.hard : 0.3) * (1 - exp(-u / 0.075)), ln = H.ln + ((kick ? 0.975 : 0.95) * L - H.ln) * sm(u / 0.09), b = H.ab - sd * 0.1 * L * sm(u / 0.2), f = sin(th) * ln, X1 = hx + H.dx * f + H.dz * b, Z1 = hz + H.dz * f - H.dx * b, Y1 = hy - cos(th) * ln; ft.pitch += ((kick ? 0.55 : -0.05) - (th - H.th) * (kick ? 1 : 0.5) - ft.pitch) * a; ft.ax += (X1 - ft.ax) * a; ft.ay += (max(Y1, 0.02 + leg.ank.y * 0.9) - ft.ay) * a; ft.az += (Z1 - ft.az) * a; ft.stance = false; ft.free = 0.6 * a; return; }
    const cx = pass ? -sd * 0.045 * this.kH : 0, cy = kick ? low * 0.45 : low * 0.55, cz = kick ? bz * 0.62 : pass ? bz * 0.4 : bz * 1.25, cp = cos(ft.pitch), sp = sin(ft.pitch), y1 = cy * cp - cz * sp, z1 = cy * sp + cz * cp, s = sin(ft.fyaw), c = cos(ft.fyaw), ox = cx * c + z1 * s, oz = -cx * s + z1 * c, R = 0.11;
    // (the ball's still where it's going to be when it goes; after, the foot goes on through where it was)
    const go = H.t > 0 ? 0 : H.off, tx = H.x - H.dx * R - ox + H.dx * go * 2.2, ty = H.y - y1 + (kick ? go * 1.6 : 0), tz = H.z - H.dz * R - oz + H.dz * go * 2.2; const lo = 0.02 + leg.ank.y;
    // (the backswing: the heel comes up behind first, higher the harder it'll be hit)
    if (H.t > 0 && (kick || pass)) { const w = sin(PI * clamp((1 - H.t / H.len) / 0.85, 0, 1)) * (kick ? 0.35 + 0.65 * H.hard : 0.3) * sm(H.len / 0.16) * this.L; ft.ax -= H.dx * 0.34 * w; ft.az -= H.dz * 0.34 * w; ft.ay += 0.32 * w; ft.pitch += 0.7 * w / this.L; }
    // (a man still running on to it: where the boot is in the recording is carried on to the ball by what it'll be out by)
    ft.ax += (tx - ft.ax) * a; ft.ay += (max(ty, lo * 0.7) - ft.ay) * a; ft.az += (tz - ft.az) * a; ft.stance = false; ft.free = a * (kick ? 0.6 : 0); H.cx = ft.ax + ox; H.cy = ft.ay + y1; H.cz = ft.az + oz; if (kick || pass) { const x = ft.ax - hx, y = ft.ay - hy, z = ft.az - hz, f = x * H.dx + z * H.dz; H.th = atan2(f, -y); H.ln = hypot(f, y); H.ab = x * H.dz - z * H.dx; }
  }
  // keeping it up: the laces go up under it, toes a touch up, and are back down on the grass before the other one's wanted; their weight's over on the other foot for it
  flick(ft, leg, sd) {
    const H = this.hit, r = this.r, a = H.t > 0 ? sm(1 - H.t / H.len) : 1 - sm(H.off / H.out), go = H.t > 0 ? 0 : min(H.off, 0.09); H.w = a; if (H.t <= 0 && H.off > H.out) { H.on = 0; H.w = 0; const l = this.lk[H.i]; l.on = false; l.st = 0; return; }
    ft.pitch += (-0.12 - ft.pitch) * a; const cp = cos(ft.pitch), sp = sin(ft.pitch), cz = leg.ball.z * 0.72, cy = leg.ball.y + 0.06 * this.kH, y1 = cy * cp - cz * sp, z1 = cy * sp + cz * cp, s = sin(ft.fyaw), c = cos(ft.fyaw), lo = 0.02 + leg.ank.y; ft.ax += (H.x - z1 * s - ft.ax) * a; ft.az += (H.z - z1 * c - ft.az) * a; ft.ay += (max(lo, H.y - 0.115 - y1 + go * 0.7) - ft.ay) * a; ft.stance = false; ft.free = 0.3 * a; r.swayX = (r.swayX || 0) - sd * 0.045 * this.kH * a; H.cx = ft.ax + z1 * s; H.cy = ft.ay + y1 + 0.115; H.cz = ft.az + z1 * c;
  }
  // two bones to each foot; the hips down as far as they have to be for both to reach, no quicker than people drop
  solveLegs(dropOk) {
    if (!LIB || this.plain) return super.solveLegs(dropOk); const r = this.r, P = r.pose, root = r.root, sx = this._s[0], yaw = r.yaw, sn = sin(yaw), cs = cos(yaw), sz = r.shiftZ || 0, sw = r.swayX || 0, bx = root.x + sn * sz + cs * sw, bz = root.z + cs * sz - sn * sw; let by = 0.02 + r.bob, drop = 0;
    for (let i = 0; i < 2; i++) { const ft = this.feet[i], leg = this.leg[i]; _H.copy(leg.hip).sub(this.pelA).applyQuaternion(P.pelvis).add(this.pelA); const wx = root.x + (ft.ax - root.x) / sx - bx, wz = root.z + (ft.az - root.z) / sx - bz; ft.lx = wx * cs - wz * sn; ft.lz = wx * sn + wz * cs; ft.hx = _H.x; ft.hy = _H.y; ft.hz = _H.z;
      const L = (leg.L1 + leg.L2) * 0.994, d2 = (ft.lx - _H.x) ** 2 + (ft.lz - _H.z) ** 2, w = ft.stance ? 1 : ft.free || (this.hit.on && this.hit.i === i) ? this.hit.w : 0; if (w > 0) { const need = d2 < L * L ? _H.y + by - ft.ay - sqrt(L * L - d2) : 0.12; drop = max(drop, min(need, 0.16 * this.kH) * w); } }
    // (through a shot they come up on to the leg they're stood on: it doesn't stay folded under them)
    { const H = this.hit, i = 1 - H.i; if (H.on && H.how === 'kick' && H.off > 0 && this.feet[i].ay < 0.3 * this.kH) { const ft = this.feet[i], leg = this.leg[i], L = (leg.L1 + leg.L2) * 0.96, d2 = (ft.lx - ft.hx) ** 2 + (ft.lz - ft.hz) ** 2; if (d2 < L * L) { const up = clamp(sqrt(L * L - d2) - (ft.hy + by - ft.ay), 0, 0.2 * this.kH) * sm(H.off / 0.16) * H.w; r.bob += up; by += up; drop = max(0, drop - up); } } }
    if (dropOk) { const dp = this.dropBase, st = this.dtLast || 0.016, d = max(0, drop > dp ? min(drop, dp + 2.6 * st) : max(drop, dp - 0.9 * st)); this.dropPrev = this.dropNow = d; r.bob -= d; by -= d; }
    for (let i = 0; i < 2; i++) { const ft = this.feet[i], leg = this.leg[i], L1 = leg.L1, L2 = leg.L2, S = SHIN[i], fp = r.footPose && r.footPose[S]; _H.set(ft.hx, ft.hy, ft.hz); _T.set(ft.lx, ft.ay - by, ft.lz); _n.subVectors(_T, _H); let d = _n.length() || 1e-6; _n.multiplyScalar(1 / d);
      // (just out of reach and down: up on its toes, sooner than off its spot)
      if (ft.stance && d > (L1 + L2) * 0.998 && leg.foot) { for (let k = 0; k < 4 && d > (L1 + L2) * 0.998 && ft.pitch < 1.2; k++) { ft.pitch += 0.12 + (d - (L1 + L2)) * 3; const l = this.lk[i]; this.rocker(ft, leg, l.wx, 0.02 + leg.ank.y, l.wz, l.wy, ft.pitch, _rk); ft.ax = _rk.x; ft.ay = _rk.y; ft.az = _rk.z; const wx = ft.ax - bx, wz = ft.az - bz; ft.lx = wx * cs - wz * sn; ft.lz = wx * sn + wz * cs; _T.set(ft.lx, ft.ay - by, ft.lz); _n.subVectors(_T, _H); d = _n.length(); _n.multiplyScalar(1 / d); } if (d > (L1 + L2) * 1.004) ft.stretch = true; } else ft.stretch = false;
      const fy = clamp(wrap(ft.fyaw - yaw), -1.25, 1.25), k = clamp(this.lk[i].k * 0.8 + fy * 0.2 + (this.heavy ? (i ? -1 : 1) * 0.2 * this.heavy : 0), -0.75, 0.75);
      for (let go = 0; go < 2; go++) {
        d = clamp(d, abs(L1 - L2) + 1e-3, (L1 + L2) * 0.9992); const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = sqrt(max(0, L1 * L1 - a * a)); legFront(I, _n, _f, _r); _f.multiplyScalar(cos(k)).addScaledVector(_r, sin(k));
        _K.copy(_H).addScaledVector(_n, a).addScaledVector(_f, hh); _u.subVectors(_K, _H).normalize(); _s.copy(_H).addScaledVector(_n, d).sub(_K).normalize(); limb(P[LEG[i * 2]], leg.vT, _u, _p.copy(_f).multiplyScalar(a / L1).addScaledVector(_n, -hh / L1), 0); limb(P[LEG[i * 2 + 1]], leg.vS, _s, _p.copy(_f).multiplyScalar((d - a) / L2).addScaledVector(_n, hh / L2), 0);
        _v.copy(Z).applyQuaternion(P[S]); ft.rigid = atan2(-_v.y, hypot(_v.x, _v.z)); if (ft.stance || go || !leg.foot) break;
        // (in the air an ankle still only goes so far either way of its shin, and what's left of the boot's kept off the grass)
        ft.pitch = clamp(ft.pitch, ft.rigid - 0.42, ft.rigid + 0.8); const cp = cos(ft.pitch), sp = sin(ft.pitch), lo = min(leg.ball.y * cp - leg.ball.z * sp, leg.heel.y * cp - leg.heel.z * sp) + ft.ay - 0.022 - (this.lk[i].cl || 0) * 0.8; if (lo >= 0 || ft.free) break; ft.ay -= lo; _T.y -= lo; _n.subVectors(_T, _H); d = _n.length() || 1e-6; _n.multiplyScalar(1 / d);
      }
      ft.ankRel = ft.pitch - ft.rigid; if (fp) { _F.setFromAxisAngle(Y, fy).multiply(_q2.setFromAxisAngle(X, ft.pitch)); fp.q.copy(P[S]).invert().multiply(_F); if (ft.toeW > 0) { fp.q.slerp(_F.setFromAxisAngle(X, ft.toe), ft.toeW); ft.toeW = 0; } } }
    for (let i = 0; i < 2; i++) { const l = this.lk[i], ft = this.feet[i]; l.again = ft.stretch && l.on && hypot(l.ex, l.ez) > 0.1 * this.L ? 1 : 0; l.xp = this.hit.on && this.hit.i === i ? 0 : clamp(ft.pitch - l.p, 0, 1); }      // (it can't be reached any more: a step, next frame)
  }
}
