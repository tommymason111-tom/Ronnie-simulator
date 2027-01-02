// THE SQUAD PAGE'S WALK-UPS (the owner, 2 January 2027: "each person to have their own turn around walk up when you select them ... like a football line up
// thing when they are facing backwards and then they turn round and face the camera to do something and then go back to idle stance"). docs/walkups.md.
// js/lobby3d.js plays them (S.walkup): each is an emote as far as the body's concerned (js/emotes.js, `whole`: all of the body is its own from the first picture),
// silent, on nobody's wheel.
//   THE TURN is a real person's (js/walkups/moves.js, made by tools/studio/walkups): where the hips go, how hips, chest and arms turn and swing, when and where
//     each foot comes down. Put on a body here: its first and last steps are where this person stands, the ones between moved to suit (plan), so a foot on the floor
//     is on one spot, turned on the ball of it. The head's its own: the eyes go first, over the shoulder, and then stay on you.
//   WHAT THEY DO is js/walkups/acts.js, made with the idles' kit (js/idles/kit.js) on top of how they stand, and back to it.
// Everything's measured from how they stand just now (js/character.js setIdlePose) and ends with nothing added to it: the last picture is their stand.
import * as THREE from 'three';
import * as I from './idles/kit.js';
import { face } from './emotekit/kitb.js';
import { addIdles } from './emotes.js';
import { MOVES } from './walkups/moves.js';
import { ACTS } from './walkups/acts.js';

const D = Math.PI / 180, { sin, cos, min, max, abs, sqrt, PI } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = (x) => { x = clamp(x, 0, 1); return x * x * x * (10 + x * (6 * x - 15)); }, ramp = (t, a, b) => ease((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), _a = { x: 0, y: 0, z: 0 }, _b = { x: 0, y: 0, z: 0 };
const turnBy = (q, p, y, r) => q.premultiply(_q.setFromEuler(_e.set(p * D, y * D, r * D, 'YXZ')));
const ARM4 = ['uArmL', 'lArmL', 'uArmR', 'lArmR'], _arm = {};
const HZ = 15, ROUND = 0.42, STILL = 0.07, EASE = 0.16, FACE = 0.6;      // (stood with their back to you before anything moves; how long the recording takes to get going; and how long till they're facing you)
// a channel of a move at a moment (pictures, HZ a second), smooth through its numbers
function read(c, f) { const n = c.length, i = clamp(Math.floor(f), 0, n - 1), u = clamp(f - i, 0, 1), a = c[max(0, i - 1)], b = c[i], d = c[min(n - 1, i + 1)], e = c[min(n - 1, i + 2)]; return b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a))); }

// Only the turn itself of a recording, from just before they start round to both feet down, and as quick as has them facing you in `turn` seconds (made once)
const cuts = new Map();
function trim(act) {
  const k = act.move + (act.cut || '') + (act.turn || ''); if (cuts.has(k)) return cuts.get(k); const m = MOVES[act.move], y0 = abs(m.py[0]), when = (q) => m.py.findIndex(v => abs(v) < y0 * q) / HZ, a = act.cut ? act.cut[0] : max(0, when(0.95) - 0.1), faced = when(0.08);
  const land = max(...['L', 'R'].map(o => (m.feet[o].find(p => p[0] > faced - 0.45 || p[1] > faced + 0.45) || m.feet[o].at(-1))[0]), faced), v = act.speed || (faced - a) / (act.turn || FACE), b = act.cut ? act.cut[1] : min((m.n - 1) / HZ, land + 0.2 * v), n = Math.floor((b - a) * HZ) + 1, o = { n, feet: {}, v };
  for (const c in m) if (Array.isArray(m[c])) o[c] = Array.from({ length: n }, (_, i) => read(m[c], a * HZ + i)); for (const q of 'LR') o.feet[q] = m.feet[q].filter(p => p[1] > a + 0.04 && p[0] < b - 0.02).map(p => [max(0, p[0] - a), p[1] - a, ...p.slice(2)]); cuts.set(k, o); return o;
}

// where this person's feet and hips go: worked out once, as it starts. act: move, flip (the other way round), z and x (how far back and to the side they start, metres), speed
class Plan {
  constructor(c, act, yaw) {
    const g = this.g = c.gait, m = this.m = trim(act), f = act.flip ? -1 : 1, L = g.Lg, v = m.v, k0 = m.py[0] / 10; this.f = f; this.L = L; this.v = v; this.round = 180 / abs(k0); this.dir = Math.sign(k0) * f; this.at0 = act.still ?? STILL;
    const Bk = this.brake = act.brake || 0, N1 = this.len = (m.n - 1) / HZ / v; this.T = this.at0 + EASE / 2 + N1 + Bk;
    const q0 = this.q = clamp(this.T / 2.2, 0.42, 1);      // (a quick one's everything-else is quicker alike)
    const tOf = (s) => this.at0 + (s / v < EASE / 2 ? sqrt(2 * EASE * s / v) : s / v > N1 - Bk ? N1 + Bk + EASE / 2 - 2 * sqrt(Bk * max(0, N1 - s / v)) : s / v + EASE / 2), X0 = act.x || 0, Z0 = -(act.z ?? 0.55), S = Math.sin(-yaw), C = cos(-yaw);
    // how they stand: each foot's ankle and the ball of it, in their own frame, faced front; and the same stood back there with their back to us
    const ball = (ax, az, y, b) => [ax + b * sin(y), az + b * cos(y)]; this.feet = [0, 1].map((i) => {
      const ft = g.feet[i], lg = g.leg[i], bz = lg.ball.z, lx = ft.px * C + ft.pz * S, lz = -ft.px * S + ft.pz * C, y = Math.atan2(sin(ft.pyaw - yaw), cos(ft.pyaw - yaw)), end = ball(lx, lz, y, bz), beg = [X0 - end[0], Z0 - end[1]], o = (i === 0) === (f > 0) ? 'L' : 'R', A = m.feet[o].map(p => ({ on: tOf(p[0]), off: tOf(p[1]), x: p[2] * L * f, z: p[3] * L, y: [p[4], p[5], p[6]].map(a => a * f * this.round * D) })), B = this.dir * PI;
      if (A[0].on > this.at0 + 0.3 * q0) A.unshift({ x: A[0].x, z: A[0].z, y: [B, B, B], off: max(this.at0 + 0.1, A[0].on - 0.3 / v), made: true }); 
      // (walking when the recording stops: one foot's still a step behind, and is brought up beside the other)
      { const l = A[A.length - 1], z = m.feet[o === 'L' ? 'R' : 'L'].at(-1)[3] * L; if (l.z < z - 0.4 * L) { const on = min(this.T - 0.12 * q0, max(l.off, this.at0) + 0.36 / v); A.push({ x: l.x, z: 0, y: [0, 0, 0], on, off: 99 }); } }
      const a = A[0], e = A[A.length - 1]; if (A.length < 2) throw new Error('walkups: a foot that never lifts: ' + act.move);
      a.on = -9; e.off = 99; a.rec = [a.x, a.z]; e.rec = [e.x, e.z]; [a.x, a.z] = beg; [e.x, e.z] = end; const r0 = a.y[2]; a.y = [B + y, B + y, B + y + clamp(r0 - B, -65 * D, 65 * D)]; e.y = [e.y[0], lerp(e.y[0], y, 0.6), y]; e.settle = true; return { A, bz, lg, py: ft.py, y }; });
    // (what's between is moved by what the first and the last are, more and more of the last's as it goes)
    const mid = (k) => this.feet.reduce((s, q) => { const p = q.A[k ? q.A.length - 1 : 0]; return [s[0] + (p.x - p.rec[0]) / 2, s[1] + (p.z - p.rec[1]) / 2]; }, [0, 0]); this.d0 = mid(0); this.d1 = mid(1); this.g0 = min(...this.feet.map(q => q.A[0].off)); this.g1 = max(...this.feet.map(q => q.A[q.A.length - 1].on)); this.late = act.late ?? 1;
    // (walked a good way in the recording: every step's shortened alike, not just the last)
    const from = this.feet.reduce((s, q) => s + q.A[0].rec[1] / 2, 0), far = this.feet.reduce((s, q) => s + q.A[q.A.length - 1].rec[1] / 2, 0) - from;
    for (const q of this.feet) for (const p of q.A.slice(1, -1)) { const k = abs(far) > 0.8 * L ? clamp((p.z - from) / far, 0, 1) : this.gone((p.on + p.off) / 2); p.was = [p.x, p.z]; p.x += lerp(this.d0[0], this.d1[0], k); p.z += lerp(this.d0[1], this.d1[1], k); const q = Math.hypot(p.x, p.z), most = ROUND * g.kH; if (q > most) { p.x *= most / q; p.z *= most / q; } }      // (and never off the round thing they're stood on)
    for (const q of this.feet) for (let i = 1; i < q.A.length; i++) { const p = q.A[i], o = q.A[i - 1]; if (p.on - o.off < 0.17) { const h = (0.17 - p.on + o.off) / 2; o.off = max(o.off - h, (o.on < 0 ? this.at0 : o.on) + 0.06); p.on += h; } p.far = Math.hypot(p.x - o.x, p.z - o.z); p.fw = ((p.x - o.x) * sin(p.y[0]) + (p.z - o.z) * cos(p.y[0])); o.next = p; }
    // (the hips moved by what the feet under them are, as the weight goes from one to the other: 60 a second, smoothed over a sixth of one)
    const N = Math.ceil(this.T * 60) + 2, raw = [0, 1].map(j => Array.from({ length: N }, (_, i) => { const t = i / 60; return this.feet.reduce((s, q) => { let p = q.A[0]; for (const a of q.A) if (t >= a.on) p = a; const a = p.rec || p.was, v = (j ? p.z : p.x) - a[j]; if (t <= p.off || !p.next) return s + v / 2; const n = p.next, b = n.rec || n.was; return s + lerp(v, (j ? n.z : n.x) - b[j], ease((t - p.off) / (n.on - p.off))) / 2; }, 0); }));
    const SM = Math.round(9 * max(0.6, q0)); this.dh = raw.map(c => c.map((_, i) => { let v = 0, w = 0; for (let j = -SM; j <= SM; j++) { const k = 1 + cos(PI * j / (SM + 1)); v += k * c[clamp(i + j, 0, N - 1)]; w += k; } return v / w; }));
    const h = [read(m.x, 0) / 1000 * L * f, read(m.z, 0) / 1000 * L], h1 = [m.x[m.n - 1] / 1000 * L * f, m.z[m.n - 1] / 1000 * L]; this.h0 = [X0 - h[0] - this.d0[0], Z0 - h[1] - this.d0[1]]; this.h1 = [-h1[0] - this.d1[0], -h1[1] - this.d1[1]];
  }
  gone(t) { return Math.pow(ramp(t, this.g0, this.g1), this.late); }
  // (brake: somebody still walking as the recording ends slows to a stop over the last of it)
  pic(t) { const s = t - this.at0, B = this.brake, l = this.T - t; return (s <= 0 ? 0 : s < EASE ? s * s / (2 * EASE) : B && l < 2 * B ? this.len - max(0, l) ** 2 / (4 * B) : s - EASE / 2) * this.v * HZ; }
  // the middle of the hips (x, z), how high (y, off how they stand) and how far round they still are (radians)
  hips(t, o) { const m = this.m, f = this.pic(t), q = this.q, a = 1 - ramp(t, this.at0, this.at0 + 0.55 * q), b = ramp(t, this.T - 0.55 * q, this.T - 0.05 * q), w = this.on(t);
    o.x = read(m.x, f) / 1000 * this.L * this.f + read(this.dh[0], t * 60) + this.h0[0] * a + this.h1[0] * b; o.z = read(m.z, f) / 1000 * this.L + read(this.dh[1], t * 60) + this.h0[1] * a + this.h1[1] * b; o.y = read(m.y, f) / 1000 * this.L * 0.8 * w;
    o.yaw = read(m.py, f) / 10 * this.f * this.round * D * (1 - ramp(t, this.T - 0.3 * q, this.T)); if (t >= this.T) o.x = o.z = o.y = o.yaw = 0; return o; }
  // how much of the recorded person's leaning and swinging there is: none stood at either end
  on(t) { return ramp(t, this.at0, this.at0 + 0.35 * this.q) * (1 - ramp(t, this.T - 0.6 * this.q, this.T + 0.12)); }
  // a foot on the floor: turned about the ball of it. pitch: its toes down (+)
  down(q, p, t, o) { const len = p.off - p.on, u = p.on < 0 ? ramp(t, max(this.at0, p.off - 0.3 * this.q), p.off) * 2 : p.settle ? ramp(t, p.on + 0.02, max(p.on + 0.22, this.T)) * 2 : (t - p.on) / len * 2, y = u < 1 ? lerp(p.y[0], p.y[1], ease(u)) : lerp(p.y[1], p.y[2], ease(u - 1)); o.yaw = y; o.px = p.x - q.bz * sin(y); o.pz = p.z - q.bz * cos(y);
    const far = p.next ? p.next.far : 0, big = p.next ? 10 + 20 * min(1, far / 0.5) : 0, tw = abs(p.y[2] - p.y[0]) > 20 * D ? 7 * sin(PI * clamp(u / 2, 0, 1)) : 0, off = p.next ? ramp(t, p.off - 0.16 * this.q, p.off + 0.02) : 0, hit = p.on < 0 ? 0 : this.hit(p) * (1 - ramp(t, p.on - 0.01, p.on + 0.08)); o.pitch = (max(big * off, tw) + hit) * D; return o; }
  // (how it's tipped as it lands: a real step forward on its heel, one round or to the side on the ball)
  hit(p) { return p.fw > 0.22 ? -9 * min(1, p.fw / 0.5) : 7; }
  foot(i, yaw, x0, z0, ft) { const q = this.feet[i], t = this.t, A = q.A, g = this.g; let p = A[0], o = _f; for (const a of A) if (t >= a.on) p = a;
    const put = (o) => { if (o.pitch > 0) g.roller(ft, q.lg, o.px, q.py, o.pz, o.yaw, o.pitch, _a); else { ft.tip = 0; g.rocker(ft, q.lg, o.px, q.py, o.pz, o.yaw, o.pitch, _a); } return _a; };
    let tx = 0, ty = 0, tz = 0; if (t <= p.off || !p.next) { this.down(q, p, t, o); put(o); tx = _a.x; ty = _a.y; tz = _a.z; ft.stance = true; ft.w = 0; ft.toe = o.pitch > 0 ? ft.tip : o.pitch; o.x = _a.x; o.y = _a.y; o.z = _a.z; }
    else { const n = p.next, w = (t - p.off) / (n.on - p.off), s = ease(w), e = clamp(w * 0.5 + 0.5 * (1 - cos(PI * w)) / 2 + 0.25 * s, 0, 1), k = lerp(s, e, 0); this.down(q, p, p.off, o); put(o); const x = _a.x, y = _a.y, z = _a.z, t0 = ft.tip, p0 = o.pitch, y0 = o.yaw; this.down(q, n, n.on, o); put(o); const up = (0.035 + 0.05 * min(1, n.far / 0.45)) * g.kH; 
      tx = _a.x; ty = _a.y; tz = _a.z; o.x = lerp(x, _a.x, k); o.z = lerp(z, _a.z, k); o.pitch = lerp(p0, o.pitch, ramp(w, 0.1, 0.95)) + 9 * D * sin(PI * w) * (1 - w); o.y = lerp(y, _a.y, k) + up * Math.pow(sin(PI * w), 1.3); o.yaw = y0 + (o.yaw - y0) * k; ft.stance = false; ft.w = w; ft.toe = lerp(t0, max(0, ft.tip), w);
      // (never through the floor: whichever of its heel and ball is lower is clear of it)
      const cp = cos(o.pitch), sp = sin(o.pitch), lo = o.y - q.py + q.lg.ank.y + min(q.lg.ball.y * cp - q.lg.ball.z * sp, q.lg.heel.y * cp - q.lg.heel.z * sp), want = 0.012 * sin(PI * w); if (lo < want) o.y += want - lo; }
    // (and where it's coming down: the walk's sums bring the hips down to what they'll need to be for it. Left where the lobby's own stand is, half a metre off, they dropped him 24 cm in the middle of his turn)
    const S = sin(yaw), C = cos(yaw); ft.tx = x0 + tx * C + tz * S; ft.tz = z0 - tx * S + tz * C; ft.ty = ty; ft.ax = x0 + o.x * C + o.z * S; ft.az = z0 - o.x * S + o.z * C; ft.ay = o.y; ft.pitch = o.pitch; ft.fyaw = o.yaw + yaw; ft.up = 0; ft.free = 0; }
}
const _f = { x: 0, y: 0, z: 0, px: 0, pz: 0, yaw: 0, pitch: 0 }, _h = { x: 0, y: 0, z: 0, yaw: 0 };
// the legs put where the feet are, by the walk's own sums (js/gait.js solve): put(feet) in place of its own planting, for this picture
// (on feet of its own: the walk's are left stood where they were, or it steps about the moment it has them back)
function legs(c, bob, put) { const g = c.gait, r = c.rag, mine = c.wuF || (c.wuF = g.feet.map(f => ({ ...f }))), own = g.feet; r.bob = bob; g.feet = mine; g.place = () => put(mine); try { g.solve(); } finally { delete g.place; g.feet = own; } }

// ---------------------------------------------------------------- playing one
function play(em, t, act) {
  const c = em.c, r = c.rag, P = r.pose, g = c.gait, M = em.marks; if (em.warm || !g) return {}; const yaw = r.yaw; let pl = M.plan;
  if (!pl || !t) { pl = M.plan = new Plan(c, act, yaw); if (!M.cutting) M.cutting = em.onStop(() => { if (em.t < em.dur) c.cut = now(c, M); }) || 1; }
  const bob = g.bob0, H = I.v3 && { hand: {}, along: {}, back: {} }, h = pl.hips(t, _h), w = pl.on(t), f = pl.pic(t), m = pl.m, fl = pl.f, A = act.arms ?? 0.9; pl.t = t;
  const ch = (k) => read(m[k], f) / 10 * w;
  // the eyes first: over the shoulder they're turning by, then on you while the rest of them comes round under it
  const ld = act.lead || {}, go = ramp(t, ld.at ?? 0.01, (ld.at ?? 0.01) + (ld.s ?? 0.26)), cy = ch('cy') * fl, body = h.yaw / D + cy, most = ld.deg ?? 62, want = -clamp(body, -999, 999), held = most * Math.tanh(want / most), hy = held * go * (act.look ? act.look(t) : 1);
  turnBy(P.pelvis, ch('pp'), 0, ch('pr') * fl); turnBy(P.chest, ch('cp') * 0.9 * (act.lean ?? 1), cy + hy * 0.12, ch('cr') * fl * (act.lean ?? 1)); turnBy(P.head, ch('hp') * 0.5, cy + hy, ch('hr') * fl * 0.5 - hy * 0.05);
  // (round a bit too far, and back: over, degrees)
  if (act.over) { const k = pl.dir * act.over * ramp(t, pl.T - 0.45, pl.T - 0.15) * (1 - ramp(t, pl.T - 0.12, pl.T + 0.35)) * -1; turnBy(P.pelvis, 0, k * 0.5, 0); turnBy(P.chest, 0, k, k * 0.12); turnBy(P.head, 0, k * 0.6, 0); }
  for (const [S, q] of I.SIDES) { const k = 'a' + (fl > 0 ? S : S === 'L' ? 'R' : 'L'), fw = ch(k + 'f') * A, ou = max(-4, ch(k + 'o') * A), el = max(-6, ch(k + 'e') * A), cr = ch(k + 'c') * A * 0.6; _q2.setFromEuler(_e.set(-fw * D, cy * D, q * ou * D, 'YXZ')); P['uArm' + S].premultiply(_q2); P['lArm' + S].premultiply(_q.setFromEuler(_e.set(-el * D, 0, -q * cr * D, 'XYZ'))).premultiply(_q2); }
  // where they are, and which way round: the body's own place and turn (js/lobby3d.js puts them back to the middle, faced as your finger has them, every picture)
  const C = cos(yaw), S = sin(yaw), x0 = r.root.x, z0 = r.root.z; r.root.x = x0 + h.x * C + h.z * S; r.root.z = z0 - h.x * S + h.z * C; r.yaw = yaw + h.yaw;
  const o = { whole: 1, hw: 0, bob: h.y, hand: H.hand, along: H.along, back: H.back }; for (const s of 'LR') { const d = r.parts['lArm' + s].def.dir, q = s === 'L' ? 1 : -1; H.hand[s] = I.LOOSE; H.along[s] = _v.copy(d).applyQuaternion(P['lArm' + s]).toArray(); H.back[s] = [q, 0, 0.3]; }
  // (Tommy's arms are kept off his own sides by his own sums: let go of a bit at a time, all the way through, or they jump as his hand goes up)
  const wh = I.span(t, 0, 0.3, act.dur - 0.45, act.dur - 0.02); r.emoW = wh;      // (how much of an emote this is to the arms' own sums (js/tommyanim.js, js/armpath.js): none as it starts and ends, when they just hang)
  if (r.anim2) { const w0 = em.w; em.w = wh; I.pin(em); em.w = w0; }
  const s = t - act.at; if (s > 0 && act.f) { const n = act.dur - act.at; for (const k of ARM4) (_arm[k] || (_arm[k] = new THREE.Quaternion())).copy(P[k]); Object.assign(o, act.f(em, H, s, n, t) || {}); const k = I.span(s, 0, 0.2, n - 0.35, n); if (k < 1) for (const a of ARM4) P[a].copy(_arm[a].slerp(P[a], k)); }      // (an arm that's sent somewhere loses how it was rolled: in and out of that a bit at a time)
     legs(c, bob + o.bob, (F) => { pl.foot(0, yaw, x0, z0, F[0]); pl.foot(1, yaw, x0, z0, F[1]); });
  if (act.face) face(em, act.face(s, t) || {}); M.st = { x: h.x, z: h.z, yaw: h.yaw, bob: o.bob }; return o;
}
// ---------------------------------------------------------------- cut short: from wherever they'd got to, to how they stand, in a quarter of a second or so
function now(c, M) { const s = M.st; if (!s) return null; const r = c.rag, y = r.yaw - s.yaw, S = sin(-y), C = cos(-y), pose = {}; for (const k in r.pose) pose[k] = r.pose[k].clone(); const x0 = r.root.x - (s.x * cos(y) + s.z * sin(y)), z0 = r.root.z - (-s.x * sin(y) + s.z * cos(y));
  return { ...s, yaw: Math.atan2(sin(s.yaw), cos(s.yaw)), t: 0, s: 0.2 + 0.1 * min(1, abs(s.yaw) / 2), pose, feet: c.wuF.map(f => { const x = f.ax - x0, z = f.az - z0; return { x: x * C + z * S, z: -x * S + z * C, y: f.ay, pitch: f.pitch, toe: f.toe || 0, yaw: f.fyaw - y }; }) }; }
// (every picture, after how they stand and before anything else they're asked for)
export function easeOut(c, dt) {
  const q = c.cut; if (!q) return; q.t += dt; const k = ease(q.t / q.s), r = c.rag, P = r.pose, g = c.gait, yaw = r.yaw, x0 = r.root.x, z0 = r.root.z, C = cos(yaw), S = sin(yaw); if (k >= 1 || !g) { c.cut = null; return; }
  const bob = g.bob0, F0 = g.feet.map(f => [f.ax, f.ay, f.az, f.pitch, f.toe, f.fyaw]); for (const n in P) if (!/Leg/.test(n)) P[n].slerp(q.pose[n], 1 - k); const x = q.x * (1 - k), z = q.z * (1 - k); r.root.x = x0 + x * C + z * S; r.root.z = z0 - x * S + z * C; r.yaw = yaw + q.yaw * (1 - k);
  legs(c, bob + q.bob * (1 - k), (F) => F.forEach((f, i) => { const a = q.feet[i], b = F0[i], wx = x0 + a.x * C + a.z * S, wz = z0 - a.x * S + a.z * C, far = Math.hypot(wx - b[0], wz - b[2]), dy = Math.atan2(sin(a.yaw + yaw - b[5]), cos(a.yaw + yaw - b[5])); f.ax = lerp(wx, b[0], k); f.az = lerp(wz, b[2], k); f.ay = lerp(a.y, b[1], k) + min(0.06, far * 0.3) * sin(PI * k); f.pitch = lerp(a.pitch, b[3], k); f.toe = lerp(a.toe, b[4], k); f.fyaw = b[5] + dy * (1 - k); f.stance = far < 0.02; f.w = k; }));
}
export const walkupOf = (ch) => (ACTS[ch] ? 'w_' + ch : null), isWalkup = (id) => !!id && id.startsWith('w_');
for (const [ch, a] of Object.entries(ACTS)) addIdles([{ id: 'w_' + ch, dur: a.dur, whole: true, f: (em, t) => play(em, t, a) }]);
