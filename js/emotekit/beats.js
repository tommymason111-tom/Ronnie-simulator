// AN EMOTE TOLD AS BEATS: for Connor's, Dylan's, Noah's, Alfie's and Ethan's own emotes, made again on 31 December 2026 to move as much as the four everybody has
// (tools/studio/emotes/README.md is the standard). On top of act.js and moves.js: an emote writes down when each part of him is where, and this moves him between them the way a body
// goes: sprung (a little past, then settling), the hips first, the chest, the head and the elbows a few hundredths after, his feet planted and stepping, the heel up on the leg he's not on.
// A list of beats is [[when, value, value..., how quick (or nothing)], ...], the first one how he starts. All of it is a function of the emote's clock: the same on every screen.
//   body(em, t, B, add) -> G   B: go [t, x, y, z] his weight (metres on a 1.68m body: to his left, up, ahead); hips, chest, head [t, forward, round to his left, over to his left] (degrees; the
//                       chest takes most of the hips' turn and the head some of the chest's, on top of its own); L, R his steps [t0, t1, dx, dz, how high, round to his left]; heels: 0 for none.
//                       far: 1 if he goes off further than a step or two
//                       add: more of the same for this picture ({ x, y, z, hf, hy, hs, cf, cy, cs, nf, ny, ns }: a sway, a bounce), foot(feet, G): the feet changed before they're planted
//   arm(em, G, S, A, more)     A: a [t, forward, out, elbow, in across] (act.js armAt, turned with his chest); b [t, out, up, ahead] which way the back of the hand faces; h [t, shape]
//   swing(em, G, S, k, fwd, bend, out, toes)  a leg off the floor by its own angles, from inside body's `foot`; on / onHead: a spot on his chest or head, in the world
//   touch(em, G, S, at, k, hint, along, back)  a hand put on something, turned the way it lies there; done(em, G, more)  what the emote returns: always its last line
//   near(em, G, x, y, z, out)  a world point in front of him that goes with his weight and his chest's turn (what a hand's reaching for, a prop held)
import * as THREE from 'three';
import { stood, plant } from './moves.js';
import { DEG, spring, ramp, feet, still, step, turnBy, shape, REST, put3 } from './act.js';
import * as K from './common.js';
import * as KC from './kitc.js';
import { floorAt } from './space.js';

const { sin, cos, max, min } = Math, Y = new THREE.Vector3(0, 1, 0), clamp = (x, a = 0, b = 1) => max(a, min(b, x)), HANG = [[0, 3, 8, 12, 0.1]], OUT = [[0, 1, 0, 0.12]], OPEN = [[0, REST]], NONE = [[0, 0, 0, 0]], NO = {};
const _a = [0, 0, 0, 0], _b = [0, 0, 0, 0], _c = [0, 0, 0, 0], _d = [0, 0, 0, 0], _u = new THREE.Vector3(), _l = new THREE.Vector3(), _p = new THREE.Vector3(), _f = new THREE.Vector3();
// where a list of beats has got to: n values, into out
export function track(t, K, n, out, w = 10, z = 0.74) {
  for (let c = 0; c < n; c++) out[c] = K[0][c + 1];
  for (let i = 1; i < K.length; i++) { const q = K[i], o = K[i - 1]; if (t <= q[0]) break; const g = spring(t, q[0], q[n + 1] || w, z); for (let c = 0; c < n; c++) out[c] += (q[c + 1] - o[c + 1]) * g; }
  return out;
}
const _one = [0]; export const val = (t, K, w, z) => track(t, K, 1, _one, w, z)[0];
// a sway from side to side on the beat: + over his left leg; `f` a second (there and back), from t0 to t1
export const sway = (t, f, t0, t1, d = 0) => sin(2 * Math.PI * f * (t - d - t0)) * ramp(t - d, t0 - 0.05, t0 + 0.25) * (1 - ramp(t - d, t1 - 0.25, t1 + 0.1));

export function body(em, t, B, add = NO, foot = null) {
  const r = em.c.rag, P = r.pose, k = em.kH, s = stood(em), G = em._beats || (em._beats = { feet: feet(), hand: { L: {}, R: {} }, along: { L: [0, 0, 0], R: [0, 0, 0] }, back: { L: [0, 0, 0], R: [0, 0, 0] } }), F = still(G.feet);
  const g = track(t, B.go || NONE, 3, _a, 9, 0.78), h = track(t, B.hips || NONE, 3, _b, 10, 0.74), c = track(t - 0.045, B.chest || NONE, 3, _c, 11, 0.7), n = track(t - 0.02, B.head || NONE, 3, _d, 12, 0.76), v = (q) => add[q] || 0;
  G.t = t; G.s = s; G.x = g[0] + v('x'); G.y = g[1] + v('y'); G.z = g[2] + v('z');
  const hf = h[0] + v('hf'), hy = h[1] + v('hy'), hs = h[2] + v('hs'), cf = 0.55 * hf + c[0] + v('cf'), cy = 0.75 * hy + c[1] + v('cy'), cs = -0.2 * hs + c[2] + v('cs');
  turnBy(P.pelvis, hf, hy, hs); turnBy(P.chest, cf, cy, cs); turnBy(P.head, 0.35 * cf + n[0] + v('nf'), 0.4 * cy + n[1] + v('ny'), 0.3 * cs + n[2] + v('ns'));
  G.yaw = cy * DEG; G.lean = cf; G.tip = cs; F.sway = G.x * k; F.bob = G.y * k - (B.far ? s.bob : 0); F.shift = G.z * k;      // (far: he goes a long way from where he stood. The walking's own legs, left behind there, had pulled his hips down by 30cm)
  for (const S of ['L', 'R']) { const f = F[S]; let yaw = 0; for (const q of B[S] || []) { step(f, t, q[0], q[1], q[2] * k, q[3] * k, (q[4] == null ? 0.05 : q[4]) * k); if (q[5]) yaw += q[5] * ramp(t, q[0], q[1]); } if (yaw) f.yaw = s[S].yaw - yaw * DEG; }
  // (the leg he's not on: its heel comes up and its knee gives; and the one left behind as he goes forward)
  const he = B.heels == null ? 1 : B.heels, over = (F.sway - (F.L.x + F.R.x) / 2) / (0.05 * k); if (he) for (const [S, sx] of [['L', 1], ['R', -1]]) { const f = F[S]; if (f.up > 0.004) continue; f.th += he * (0.34 * clamp(-sx * over - 0.12, 0, 1.2) + clamp((F.shift - f.z) / k - 0.045, 0, 0.3) * 2.4); }
  if (foot) foot(F, G);
  // (which way each knee points: square to the leg, so it's up when he's sat with his legs out and never swaps sides. moves.js's own is straight ahead: along the leg itself, there)
  _p.set(0, 0, 1).applyQuaternion(P.pelvis); const py0 = -Math.atan2(_p.x, _p.z), pa = r.parts.pelvis.def.a;
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const f = F[S]; if (f.knee) continue; const L = s.G.leg[S], fy = f.yaw == null ? s[S].yaw : f.yaw, py = py0 + 2 * Math.PI * Math.round((fy - py0) / (2 * Math.PI)), a = fy * 0.6 + py * 0.4 - sx * 0.05, ux = -sin(a), uz = cos(a); _p.copy(L.hip).sub(pa).applyQuaternion(P.pelvis).add(pa);
    const dx = s[S].x + f.x - _p.x - s.sway - F.sway, dy = L.sole + L.foot.A0 + f.up - _p.y - s.bob - F.bob, dz = s[S].z + f.z - _p.z - s.shift - F.shift, n = f.kp || (f.kp = new THREE.Vector3()), l = Math.hypot(dx, dy, dz) || 1, q = max(0.05, -dy / l); f.knee = n.set(ux * q, (dx * ux + dz * uz) / l, uz * q); }
  G.bob = plant(em, s, F); G.sway = r.swayX; if (r.legIK && !em.warm) r.swayX /= 1.25;      // (moves.js hands the walking a quarter more, which it takes back before he's drawn: what's reached for from here on is reached from where he will be. done() puts it back)
  return G;
}
// what an emote hands back: always end with this (its hands, his hips' drop, and anything of its own)
export function done(em, G, o) { if (!em.warm) em.c.rag.swayX = G.sway; const O = G.out || (G.out = {}); O.hand = G.hand; O.along = G.along; O.back = G.back; O.bob = G.bob; return o ? Object.assign(O, o) : O; }
// where his feet are as he stands (his own frame, metres: act as if nothing's begun)
export const feetOf = (em) => stood(em);
// body() more than once in a picture (to find where something of his comes to, and put him right by it): how he was before it, and back to that before the next go
const TRY = new WeakMap(), PARTS = ['pelvis', 'chest', 'head', 'uLegL', 'uLegR', 'lLegL', 'lLegR'];
export function before(em) { const r = em.c.rag; let b = TRY.get(r); if (!b) TRY.set(r, b = { q: PARTS.map(() => new THREE.Quaternion()), f: [new THREE.Quaternion(), new THREE.Quaternion()] });
  PARTS.forEach((k, i) => b.q[i].copy(r.pose[k])); ['lLegL', 'lLegR'].forEach((k, i) => { const f = r.footPose && r.footPose[k]; if (f) b.f[i].copy(f.q); }); b.x = r.swayX; b.z = r.shiftZ; const s = b.s = stood(em); b.mx = s.mySway; b.mz = s.myShift; return b; }
export function again(em, b) { const r = em.c.rag; PARTS.forEach((k, i) => r.pose[k].copy(b.q[i])); ['lLegL', 'lLegR'].forEach((k, i) => { const f = r.footPose && r.footPose[k]; if (f) f.q.copy(b.f[i]); }); if (!em.warm) { r.swayX = b.x; r.shiftZ = b.z; b.s.mySway = b.mx; b.s.myShift = b.mz; } }
// a hand put on something of his own or in the world: the middle of his palm at `at`, k of the way there from where his arm had it, the elbow going towards hint (out, down, ahead), his
// fingers along (x out, y, z) and the back of the hand to (x out, y, z), in his own frame. (It goes there in a line, elbow and all: turning each half of the arm part way flipped it over)
const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _t3 = new THREE.Vector3(), _t4 = new THREE.Vector3(), _t5 = new THREE.Vector3(), _t6 = new THREE.Vector3(), _tq = new THREE.Quaternion();
export function touch(em, G, S, at, k, hint, al, bk, lift = 0.022) { if (k > 0 && !em.warm) { const hl = em.c.rag.handLen || 0.165 * em.kH; _t6.set(0, -lift * em.kH, -0.46 * hl); go(em, G, S, at, _t6, k, hint, al, bk, null); } }
// the same with something held: the spot `own` of his hand (x, y, z in the hand's own frame, metres on a 1.68m body: what kitb.js calls `at`) on the point `at`. q: along, back and hint turned by this first (his own frame)
export function take(em, G, S, at, own, k, hint, al, bk, q = null) { if (k > 0) go(em, G, S, at, _t6.set(own[0], own[1], own[2]).multiplyScalar(1.02 * em.kH), k, hint, al, bk, q); }
function go(em, G, S, at, own, k, hint, al, bk, q) {
  const r = em.c.rag, L = r.parts['lArm' + S].def, sx = S === 'L' ? 1 : -1, h = ramp(k, 0.2, 0.85), hl = r.handLen || 0.165 * em.kH, W = _t1, wr = _t2, pole = _t3, tq = (v) => (q ? v.applyQuaternion(q) : v);
  tq(_t4.set(sx * al[0], al[1], al[2])); tq(_t5.set(sx * bk[0], bk[1], bk[2])); mix(G.along[S], _t4.x, _t4.y, _t4.z, h); mix(G.back[S], _t5.x, _t5.y, _t5.z, h);
  KC.handQ(_t4.set(...G.along[S]).applyAxisAngle(Y, r.yaw), _t5.set(...G.back[S]).applyAxisAngle(Y, r.yaw), _tq); W.copy(own).applyQuaternion(_tq).negate().add(at);
  KC.fk(em, 'lArm' + S, _t4.copy(L.b).sub(L.a).setLength(L.a.distanceTo(L.b) - hl).add(L.a), 0, G.bob, wr); KC.fk(em, 'lArm' + S, L.a, 0, G.bob, pole); KC.fk(em, 'uArm' + S, r.parts['uArm' + S].def.a, 0, G.bob, _t4);
  pole.sub(_t5.copy(wr).add(_t4).multiplyScalar(0.5)); if (pole.lengthSq() > 1e-5) pole.normalize(); else pole.set(0, -1, 0); tq(_t5.set(sx * hint[0], -hint[1], hint[2] || 0)).normalize().applyAxisAngle(Y, r.yaw); pole.lerp(_t5, k);
  KC.armTo(em, S, wr.lerp(W, k), pole, 0, G.bob);
}
const mix = (a, x, y, z, k) => { const l = Math.hypot(a[0], a[1], a[2]) || 1, m = Math.hypot(x, y, z) || 1; a[0] += (x / m - a[0] / l) * k + a[0] / l - a[0]; a[1] += (y / m - a[1] / l) * k + a[1] / l - a[1]; a[2] += (z / m - a[2] / l) * k + a[2] / l - a[2]; };
// a hand turned: its fingers along (x out, y, z), the back of it to (x out, y, z), k of the way from how his arm had it
export const hand = (G, S, al, bk, k) => { if (k > 0) { const sx = S === 'L' ? 1 : -1; mix(G.along[S], sx * al[0], al[1], al[2], k); mix(G.back[S], sx * bk[0], bk[1], bk[2], k); } };
// ---- an arm (act.js armAt, turned round with his chest): the elbow a little behind the shoulder, the hand trailing after the forearm
function dirs(S, f, o, e, inn, yaw) { const sx = S === 'L' ? 1 : -1; f *= DEG; o *= DEG; e = max(4, e) * DEG; _u.set(sx * sin(o), -cos(o) * cos(f), cos(o) * sin(f)); _p.set(-sx * inn, 0.25, 1); _p.addScaledVector(_u, -_p.dot(_u)).normalize(); _l.copy(_u).multiplyScalar(cos(e)).addScaledVector(_p, sin(e)); if (yaw) { _u.applyAxisAngle(Y, yaw); _l.applyAxisAngle(Y, yaw); } return _l; }
export function arm(em, G, S, A = NO, more = NO) {
  const t = G.t, r = em.c.rag, Q = A.a || HANG, sx = S === 'L' ? 1 : -1, lag = A.lag == null ? 0.05 : A.lag, m = (q) => more[q] || 0, yaw = G.yaw * (A.turn == null ? 0.85 : A.turn);
  track(t - 0.03, Q, 4, _a, 13, 0.68); track(t - 0.03 - lag, Q, 4, _b, 14, 0.64); track(t - 0.1 - lag, Q, 4, _c, 14, 0.64);
  dirs(S, _a[0] + m('f'), _a[1] + m('o'), _c[2] + m('e'), _c[3] + m('i'), yaw); _f.copy(_l);
  dirs(S, _a[0] + m('f'), _a[1] + m('o'), _b[2] + m('e'), _b[3] + m('i'), yaw); r.aim('uArm' + S, _u.x, _u.y, _u.z); r.aim('lArm' + S, _l.x, _l.y, _l.z);
  if (A.turn === 1) { _tq.setFromAxisAngle(Y, yaw); for (const [n, v] of [['uArm' + S, _u], ['lArm' + S, _l]]) { _p.copy(v).applyAxisAngle(Y, -yaw); r.aim(n, _p.x, _p.y, _p.z); r.pose[n].premultiply(_tq); } }      // (right round: the arm itself turned with him, not only where it points, or its sleeve's wrung half a turn)
  _f.sub(_l).multiplyScalar(0.8).add(_l); _f.y += m('w'); put3(G.along[S], _f.x, _f.y, _f.z);      // (w: the wrist bent up, or down)
  track(t - 0.06, A.b || OUT, 3, _d, 13, 0.8); _p.set(sx * _d[0], _d[1], _d[2]).applyAxisAngle(Y, yaw); put3(G.back[S], _p.x, _p.y, _p.z); curl(G, S, A.h || OPEN); return _l;
}
// the hand's shape by its beats (each change takes about a tenth of a second)
export function curl(G, S, H, q = 0.12) { let i = 0; while (i < H.length - 1 && G.t > H[i + 1][0]) i++; return shape(G.hand[S], H[max(0, i - 1)][1], H[i][1], i ? ramp(G.t, H[i][0], H[i][0] + q) : 1); }
export function near(em, G, x, y, z, out = new THREE.Vector3()) { const r = em.c.rag, k = em.kH, a = r.yaw + G.yaw, c = cos(a), s = sin(a), cx = cos(r.yaw), sx = sin(r.yaw), X = G.x * k, Z = G.z * k; return out.set(r.root.x + (x * c + z * s) * k + X * cx + Z * sx, floorAt(r.root.x, r.root.z) + (y + G.y) * k, r.root.z + (-x * s + z * c) * k - X * sx + Z * cx); }
// a spot on his chest or his head that goes with it (the body's own bind pose, metres on a 1.68m body)
const _o = new THREE.Vector3(); export const on = (em, G, part, x, y, z, out = new THREE.Vector3()) => K.onPart(em, part, _o.set(x, y, z).multiplyScalar(em.kH), G.bob, out);
export const onHead = (em, G, x, y, z, out = new THREE.Vector3()) => { const c = em.c.rag.parts.head.def.center; return K.onPart(em, 'head', _o.set(x, y, z).multiplyScalar(em.kH).add(c), G.bob, out); };      // (from the middle of his head)
// a spot on the front of him, on his clothes (x to his left, y up: metres on a 1.68m body), `off` out from it: with his chest up there, his hips down there, both across his belly.
// (shapeOf: in the emotes' films it's him in his own clothes (tools/studio/emotes/room.mjs): the body they start from is bare, with nothing at all under its shirt)
const shapeOf = (r) => r, _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3();
export function front(em, G, x, y, off = 0, out = new THREE.Vector3()) {
  const r = em.c.rag, k = em.kH, z = K.surface(shapeOf(r), x * k, y * k, 0.03).p.z + off * k, w = ramp(y, 0.92, 1.16); _s1.set(x * k, y * k, z); K.onPart(em, 'chest', _s1, G.bob, _s2); K.onPart(em, 'pelvis', _s1, G.bob, out); return out.lerp(_s2, w);
}
// a leg off the floor, by its own angles (degrees): the thigh this far forward, the knee this far bent, out to his side, the toes pointed; k of the way from where the foot was
// (turned: how far round to his left he's facing, in degrees, when that's more than his hips' own few)
export function swing(em, G, S, k, fwd, bend, out = 0, toes = 40, turned = 0) {
  if (k <= 0) return; const F = G.feet[S], L = G.s.G.leg[S], P = em.c.rag.pose, pa = em.c.rag.parts.pelvis.def.a, sx = S === 'L' ? 1 : -1, a = fwd * DEG, b = (fwd - bend) * DEG, o = out * DEG, n = F.kn || (F.kn = new THREE.Vector3());
  _p.copy(L.hip).sub(pa).applyQuaternion(P.pelvis).add(pa); const y = -L.L1 * cos(a) - L.L2 * cos(b), z = L.L1 * sin(a) + L.L2 * sin(b); F.air = k;
  const x = -sx * y * sin(o), tc = cos(turned * DEG), ts = sin(turned * DEG); F.ax = _p.x + G.s.sway + G.feet.sway + x * tc + z * ts; F.ay = _p.y + G.s.bob + G.feet.bob + y * cos(o); F.az = _p.z + G.s.shift + G.feet.shift - x * ts + z * tc; F.th += (toes * DEG - b - F.th) * k; n.set(sx * sin(o) * 0.6, max(0, sin(a)), cos(a)); if (turned) n.set(n.x * tc + n.z * ts, n.y, n.z * tc - n.x * ts); if (k > 0.4) F.knee = n;
}
// a direction in his own frame, turned with his chest, in the world
export const way = (em, G, x, y, z, out = new THREE.Vector3()) => out.set(x, y, z).applyAxisAngle(Y, em.c.rag.yaw + (G ? G.yaw : 0));
export { clamp, DEG, turnBy as turned };
