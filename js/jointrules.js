// HOW FAR A LEG, A FOOT AND A BACK BEND (the owner, 30 Dec 2026: joints "should only be able to move certain ways...
// calculated for body parts as a normal thing across all of the people in the game"). The numbers are
// tools/rig/limits.json's (docs/modes/joints.md), one table for all sixteen; fingers and thumbs have theirs in
// js/fingerrules.js, the arms are done elsewhere.
//
// Run on everybody's finished pose, once a picture, just before it's put on them (ragdoll.js animate), so a walk, an
// emote, a kick and a slip all keep to the same limits:
//   - THE KNEE bends one way, to the front of its hip, and the thigh turns at most 45 degrees either way: a knee that's
//     gone out to the side or behind comes round to where one would be, about the line from hip to ankle, so the foot
//     and the hips stay exactly where they were. Thigh and shin are then turned to agree with it.
//   - THE ANKLE: a foot flat on the floor under a shin that's come too far over it comes up on its ball, which stays
//     where it is (the heel lifts, the knee goes with it). A foot in the air just turns at the ankle. Too far sideways,
//     it rolls onto its edge.
//   - THE BACK AND NECK: bend, lean and turn between the hips, the chest and the head.
// Nothing stops dead: the last ten degrees are eased into and the limit itself is never quite reached (ease). A pose
// inside its limits isn't touched at all. Nothing is made here each picture.
import * as THREE from 'three';

const R = Math.PI / 180, PI = Math.PI, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
export const LIMITS = { roll: 45, ankleUp: 25, ankleDown: 45, sideIn: 35, sideOut: 15, spine: [-25, 80, 35, 45], neck: [-45, 45, 45, 70] };
const EASE = 10 * R, ROLL = 45 * R, UP = 25 * R, DOWN = -45 * R, IN = 35 * R, OUT = -15 * R, HEEL = 62 * R, ROLL_ = -ROLL, HINGE = 18 * R, HINGE_ = -HINGE, EASE5 = EASE * 0.5, EASE7 = EASE * 0.7, UP_ = UP + 0.02, OWN = 0.03, ROLL98 = ROLL * 0.98, BENT = 10 * R;
const abs = Math.abs, sin = Math.sin, cos = Math.cos, exp = Math.exp, atan2 = Math.atan2, sqrt = Math.sqrt;
const cl = (x, a, b) => (x < a ? a : x > b ? b : x), st = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// x held between lo and hi, the last ten degrees (e) eased into: straight through until then, never quite there after
export const ease = (x, lo, hi, e = EASE) => (x > hi - e ? hi - e * exp((hi - e - x) / e) : x < lo + e ? lo + e * exp((x - lo - e) / e) : x);
// a knee's way round its leg (0: straight ahead of its hip) to one a knee has: itself to 35 degrees, never past 45, and
// from right behind (180) straight through to the front, so one swung all the way round never jumps
export const kneeWay = (a, max = ROLL, e = EASE) => { const m = abs(a), r = m < max - e ? m : (max - e * exp((max - e - m) / e)) * (m > PI * 0.55 ? 1 - st(PI * 0.55, PI, m) : 1); return a < 0 ? -r : r; };

const _H = V(), _A = V(), _B = V(), _n = V(), _f = V(), _r = V(), _k = V(), _u = V(), _s = V(), _uf = V(), _sf = V(), _X = V(), _Y = V(), _Z = V(), _x = V(), _y = V(), _z = V(), _a = V(), _w = V(), _v = V();
const _qp = Q(), _qi = Q(), _q = Q(), _q2 = Q(), _F = Q(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
const SIDES = ['L', 'R'], NAMES = ['pelvis', 'chest', 'head', 'uLegL', 'lLegL', 'uLegR', 'lLegR'];

// The numbers the steps below share. A number handed to a function that the browser hasn't folded into its caller, or handed
// back by one, is a new object every time (1.6 KB a person each picture, 20 people of them): so the steps are short, which
// it does fold small things into, and what goes between them is kept here
const N = { x: .5, u1: .5, phi: .5, t0: .5, d: .5, p: .5, bw: .5, w: .5, wu: .5, tu: .5, ts: .5, vs: .5, h: .5, b: .5, t: .5, z: .5, way: .5, off: .5, all: .5, tw: .5, g: .5 }; for (const k in N) N[k] = 0;
// (ease and kneeWay on N.x, the first's limits among those made once, below)
function eased(lo, hi, e) { const x = N.x; if (x > hi - e) N.x = hi - e * exp((hi - e - x) / e); else if (x < lo + e) N.x = lo + e * exp((x - lo - e) / e); }
function kneed(max) { const a = N.x, m = abs(a); let r = m; if (!(m < max - EASE)) { r = max - EASE * exp((max - EASE - m) / EASE); if (m > PI * 0.55) { const t = Math.min(1, (m - PI * 0.55) / (PI - PI * 0.55)); r *= 1 - t * t * (3 - 2 * t); } } N.x = a < 0 ? -r : r; }
function unit(v) { const x = v.x, y = v.y, z = v.z, k = 1 / (sqrt(x * x + y * y + z * z) || 1); v.x = x * k; v.y = y * k; v.z = z * k; }
function unitQ(q) { const x = q.x, y = q.y, z = q.z, w = q.w, k = 1 / (sqrt(x * x + y * y + z * z + w * w) || 1); q.x = x * k; q.y = y * k; q.z = z * k; q.w = w * k; }
// The way straight ahead of a leg that runs along n (body frame): how the front of a standing leg turns when the leg is
// swung there from the hip (qp the hips' turn), and its side. out: f, r (both square to n)
export function legFront(qp, n, f, r) {
  _qi.copy(qp).invert(); const v = _v.copy(n).applyQuaternion(_qi), c = -v.y, k = 1 / Math.max(1e-3, 1 + c);      // (the shortest turn from straight down to v)
  // (its front, ahead of the hips, and its side, turned by that)
  f.x = -v.x * v.z * k; f.y = v.z; f.z = 1 - v.z * v.z * k; unit(f); f.applyQuaternion(qp); r.x = 1 - v.x * v.x * k; r.y = v.x; r.z = -v.x * v.z * k; unit(r); r.applyQuaternion(qp);
}
// a limb's turn: the way it runs as it was made (d, its front then +z) onto t, its front a round from f (towards their left)
export function limb(q, d, t, f, a) { N.tw = a; turned(q, d, t, f); }
function turned(q, d, t, f) {
  const c = d.x * t.x + d.y * t.y + d.z * t.z; if (c < -0.999999) q.setFromUnitVectors(d, t); else { q.x = d.y * t.z - d.z * t.y; q.y = d.z * t.x - d.x * t.z; q.z = d.x * t.y - d.y * t.x; q.w = 1 + c; unitQ(q); }
  round(q, t, f); const h = (N.off - N.tw) / 2, s = sin(h); _q2.x = t.x * s; _q2.y = t.y * s; _q2.z = t.z * s; _q2.w = cos(h); q.premultiply(_q2); unitQ(q);
}
const wrap = (a) => (a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a);
// how a leg was made: its two bones, and the ball of its foot from the ankle (metres). Worked out once, again if its feet arrive
function legs(rag) {
  let L = rag._legs; if (L && L.key === rag.footAxes) return L; const P = rag.parts, kH = rag.height / 1.68; L = rag._legs = { key: rag.footAxes, pel: P.pelvis.def.a, L: null, R: null, was: [], bk: [Q(), Q(), Q(), Q()], kH };
  for (const S of SIDES) { const u = P['uLeg' + S].def, l = P['lLeg' + S].def, fa = rag.footAxes && rag.footAxes['lLeg' + S], ank = fa ? fa.ankle : l.b, sole = fa ? fa.sole : l.b.y - 0.04 * kH;
    L[S] = { hip: u.a.clone().sub(L.pel), dt: l.a.clone().sub(u.a), ds: V().copy(ank).sub(l.a), bx: 0, by: sole - ank.y, bz: (fa ? fa.ball : ank.z + 0.12 * kH) - ank.z, hl: fa ? fa.ball - fa.heel : 0.18 * kH, L1: 0, L2: 0, foot: !!fa, u: 'uLeg' + S, l: 'lLeg' + S, q: S === 'L' ? 1 : -1 };
    const o = L[S]; o.L1 = o.dt.length(); o.L2 = o.ds.length(); o.dt.normalize(); o.ds.normalize(); }
  for (let i = 0; i < 9; i++) L.was.push(Q()); return L;
}
// the leg from the hip _H to an ankle, its knee at N.phi round it: the thigh's and shin's ways (_u, _s) and fronts (_uf, _sf)
function reach(o, A) {
  const nx = A.x - _H.x, ny = A.y - _H.y, nz = A.z - _H.z; let d = sqrt(nx * nx + ny * ny + nz * nz); if (d < 1e-5) { _n.set(0, -1, 0); d = 1e-5; } else { const k = 1 / d; _n.x = nx * k; _n.y = ny * k; _n.z = nz * k; }
  const L1 = o.L1, L2 = o.L2, lo = abs(L1 - L2) + 1e-3, hi = (L1 + L2) * 0.99999; if (d < lo) d = lo; else if (d > hi) d = hi;
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = sqrt(Math.max(0, L1 * L1 - a * a)); N.g = a / L1; N.h = h / L1; N.way = (d - a) / L2; N.off = h / L2; bend();
}
function bend() {
  legFront(_qp, _n, _f, _r); const a1 = N.g, h1 = N.h, a2 = N.way, h2 = N.off, c = cos(N.phi), s = sin(N.phi), kx = _f.x * c + _r.x * s, ky = _f.y * c + _r.y * s, kz = _f.z * c + _r.z * s, x = _n.x, y = _n.y, z = _n.z; _k.x = kx; _k.y = ky; _k.z = kz;
  _u.x = x * a1 + kx * h1; _u.y = y * a1 + ky * h1; _u.z = z * a1 + kz * h1; _s.x = x * a2 - kx * h2; _s.y = y * a2 - ky * h2; _s.z = z * a2 - kz * h2; _uf.x = kx * a1 - x * h1; _uf.y = ky * a1 - y * h1; _uf.z = kz * a1 - z * h1; _sf.x = kx * a2 + x * h2; _sf.y = ky * a2 + y * h2; _sf.z = kz * a2 + z * h2;
}
// N.way: a bone's own turn, as its hip has it: how far its front (f) is round from straight ahead of the hip for one going that way (n)
function wayOf(n, f) { legFront(_qp, n, _f, _r); const x = f.x, y = f.y, z = f.z; N.way = atan2(x * _r.x + y * _r.y + z * _r.z, x * _f.x + y * _f.y + z * _f.z); }
// N.off: how far round from f a limb's front is, seen along the way it runs (t)
function round(q, t, f) { _v.set(0, 0, 1).applyQuaternion(q); _w.crossVectors(f, t); const x = _v.x, y = _v.y, z = _v.z; N.off = atan2(x * _w.x + y * _w.y + z * _w.z, x * f.x + y * f.y + z * f.z); }
// (_a) a foot turned N.d down about its ball, or about its heel while that's what it's on (landing, toes up by N.t0: turned about
// its ball there, the heel slid along the floor) (N.p: how much it's on the floor; 0, it turns about the ankle): where the ankle goes
function tip(o) { const d = N.d, t0 = N.t0, c = cos(d), s = sin(d), q = 1 - N.p; _z.x = _Z.x * c - _Y.x * s; _z.y = _Z.y * c - _Y.y * s; _z.z = _Z.z * c - _Y.z * s; _y.x = _Y.x * c + _Z.x * s; _y.y = _Y.y * c + _Z.y * s; _y.z = _Y.z * c + _Z.z * s; let u = 0, v = 0;
  if (t0 > 0 && N.p > 0) { const h = d < t0 ? d : t0; u = (cos(h) - 1) * o.hl; v = -sin(h) * o.hl; }
  const x = _B.x + _Z.x * u + _Y.x * v - _y.x * o.by - _z.x * o.bz, y = _B.y + _Z.y * u + _Y.y * v - _y.y * o.by - _z.y * o.bz, z = _B.z + _Z.z * u + _Y.z * v - _y.z * o.by - _z.z * o.bz; _a.x = x + (_A.x - x) * q; _a.y = y + (_A.y - y) * q; _a.z = z + (_A.z - z) * q; }
// N.b: how far the foot's bent up on its shin; N.z: how far it's rolled in under it
function up() { const k = -(_z.x * _s.x + _z.y * _s.y + _z.z * _s.z); N.b = Math.asin(k < -1 ? -1 : k > 1 ? 1 : k); }
function side(o, x, y) { const a = _s.x, b = _s.y, c = _s.z; N.z = -o.q * atan2(-(a * x.x + b * x.y + c * x.z), -(a * y.x + b * y.y + c * y.z)); }
// N.tw: how far round from the way the knee bends (N.way) a bone's front ends up: N.off, it was; N.all, from straight ahead of the hip; N.bw: how bent the leg is
function twist() { const k = N.bw, way = N.way, off = N.off, all = wrap(N.all), o = wrap(all - way); let r = 0; if (k < 1) { N.x = all; eased(ROLL_, ROLL, EASE); r = (1 - k) * wrap(N.x - way); } if (k > 0) { N.x = abs(o) < abs(off) ? o : off; eased(HINGE_, HINGE, EASE); r += k * N.x; } N.tw = r; }

// a leg as it's posed: its hip, knee and ankle, how bent it is, and which way round it its knee is. False: too short to say
function posed(rag, o) {
  _H.copy(o.hip).applyQuaternion(_qp).add(rag._legs.pel); _u.copy(o.dt).applyQuaternion(rag.pose[o.u]); _s.copy(o.ds).applyQuaternion(rag.pose[o.l]); const L1 = o.L1, L2 = o.L2, x = _u.x * L1 + _s.x * L2, y = _u.y * L1 + _s.y * L2, z = _u.z * L1 + _s.z * L2, d = sqrt(x * x + y * y + z * z);
  _A.x = _H.x + x; _A.y = _H.y + y; _A.z = _H.z + z; if (d < 0.02) return false; const k = 1 / d; _n.x = x * k; _n.y = y * k; _n.z = z * k; const c = _u.x * _s.x + _u.y * _s.y + _u.z * _s.z; const t = Math.min(1, Math.max(0, (Math.acos(Math.min(1, Math.max(-1, c))) - BENT) / (15 * R))); N.bw = t * t * (3 - 2 * t); return true;
}
function fronts(o) {
  legFront(_qp, _n, _f, _r); const nx = _n.x, ny = _n.y, nz = _n.z, a1 = _u.x * nx + _u.y * ny + _u.z * nz, a2 = _s.x * nx + _s.y * ny + _s.z * nz; let x = _u.x - nx * a1, y = _u.y - ny * a1, z = _u.z - nz * a1; const h = sqrt(x * x + y * y + z * z); N.h = h * o.L1;
  if (h > 1e-4) { N.w = atan2(x * _r.x + y * _r.y + z * _r.z, x * _f.x + y * _f.y + z * _f.z); const k = 1 / h; x *= k; y *= k; z *= k; } else { N.w = 0; x = _f.x; y = _f.y; z = _f.z; } _k.x = x; _k.y = y; _k.z = z;
  const h1 = _u.x * x + _u.y * y + _u.z * z, h2 = -(_s.x * x + _s.y * y + _s.z * z); _uf.x = x * a1 - nx * h1; _uf.y = y * a1 - ny * h1; _uf.z = z * a1 - nz * h1; _sf.x = x * a2 + nx * h2; _sf.y = y * a2 + ny * h2; _sf.z = z * a2 + nz * h2;
}
// 1. the knee: which way round the leg it's to be
function knee(o) {
  const w = N.w, h = N.h; wayOf(_u, _uf); const wu = N.wu = N.way; N.x = wu; kneed(ROLL); N.phi = w + N.x - wu; if (!(abs(N.phi - w) > 0.001 && h > 0.0005)) { N.phi = w; return false; }
  reach(o, _A); wayOf(_u, _uf); const w2 = N.x = N.way; kneed(ROLL98); const c = N.x - w2; if (abs(w2) > ROLL - EASE && abs(c) > 0.01) { N.phi += c; reach(o, _A); } return true;
}
// 2. the ankle: bent up or down
function bent(rag, o, own) {
  _B.x = _A.x + _Y.x * o.by + _Z.x * o.bz; _B.y = _A.y + _Y.y * o.by + _Z.y * o.bz; _B.z = _A.z + _Y.z * o.by + _Z.z * o.bz; N.t0 = Math.asin(cl(_Z.y, -1, 1)); N.p = 1 - st(0.03, 0.11, _B.y - Math.max(0, _Z.y * o.hl) + rag.bob); const b0 = N.b, t = N.t; if (!(abs(b0 - t) > 0.001)) return false;
  // (a heel coming up bends the knee, which leans the shin further over it: with the leg nearly straight that can cost
  // more than it gives. So it comes up by no more than so much for each degree it's over, and what's left the ankle takes)
  const most = b0 > 0 ? Math.min(HEEL, 1.6 * (b0 - UP + (own ? 0.01 : EASE))) : HEEL; N.d = b0 - t; for (let i = 0; i < 6; i++) { tip(o); reach(o, _a); up(); const e = N.b - t; if (abs(e) < 0.002) break; const d = N.d + e * 1.2; N.d = d < -HEEL ? -HEEL : d > most ? most : d; }
  tip(o); reach(o, _a); _A.copy(_a); _Y.copy(_y); _Z.copy(_z); return true;
}
// ...and rolled onto its edge, the one that goes down
function rolled(rag, o) {
  side(o, _X, _Y); const z = N.z, sd = -o.q * ((N.x = z, eased(OUT, IN, EASE7), N.x) - z); if (!(abs(sd) > 0.001)) return false; const c = cos(sd), s = sin(sd), e = (sd > 0 ? -0.035 : 0.035) * rag._legs.kH * N.p, b = o.by * N.p;
  _x.x = _X.x * c + _Y.x * s; _x.y = _X.y * c + _Y.y * s; _x.z = _X.z * c + _Y.z * s; _y.x = _Y.x * c - _X.x * s; _y.y = _Y.y * c - _X.y * s; _y.z = _Y.z * c - _X.z * s;
  _A.x = _A.x + (_X.x - _x.x) * e + (_Y.x - _y.x) * b; _A.y = _A.y + (_X.y - _x.y) * e + (_Y.y - _y.y) * b; _A.z = _A.z + (_X.z - _x.z) * e + (_Y.z - _y.z) * b; _X.copy(_x); _Y.copy(_y); reach(o, _A); return true;
}
// (what's still over)
function over(own) { _z.copy(_Z); up(); const e = N.b - UP - (own ? 0.021 : 0); if (!(e > 0)) return; const c = cos(e), s = sin(e), x = _Y.x, y = _Y.y, z = _Y.z; _Y.x = x * c + _Z.x * s; _Y.y = y * c + _Z.y * s; _Y.z = z * c + _Z.z * s; _Z.x = _Z.x * c - x * s; _Z.y = _Z.y * c - y * s; _Z.z = _Z.z * c - z * s; }
function ankle(rag, o, own, dirty) {
  _X.set(1, 0, 0).applyQuaternion(_F); _y.copy(_Y.set(0, 1, 0).applyQuaternion(_F)); _z.copy(_Z.set(0, 0, 1).applyQuaternion(_F)); up(); const b0 = N.b; N.x = b0; if (b0 < 0) eased(DOWN, UP, EASE5); else if (own) eased(DOWN, UP_, OWN); else eased(DOWN, UP, EASE); N.t = N.x; side(o, _X, _Y);
  if (!(abs(b0 - N.t) > 0.001 || N.z > IN - EASE || N.z < OUT + EASE7)) return dirty; if (bent(rag, o, own)) dirty = true; if (rolled(rag, o)) dirty = true; if (dirty) over(own); return dirty;
}
function leg(rag, o, own) {
  const P = rag.pose, U = P[o.u], L = P[o.l], fp = o.foot && rag.footPose ? rag.footPose[o.l] : null; if (!posed(rag, o)) return; if (fp) _F.copy(L).multiply(fp.q); fronts(o);
  // (how the thigh and shin are turned, from the way the knee bends; a straight leg's, from its hip)
  round(U, _u, _uf); N.tu = N.off; round(L, _s, _sf); N.ts = N.off; wayOf(_s, _sf); N.vs = N.way; let dirty = knee(o); if (fp) dirty = ankle(rag, o, own, dirty);
  // 3. the thigh and shin turned to bend the way the knee does (a hinge); nearly straight, as they were, the thigh as far as its hip lets it
  wayOf(_u, _uf); N.off = N.tu; N.all = N.wu + N.tu; twist(); N.u1 = N.tw; wayOf(_s, _sf); N.off = N.ts; N.all = N.vs + N.ts; twist(); if (!dirty && abs(N.u1 - N.tu) < 0.001 && abs(N.tw - N.ts) < 0.001) return;
  turned(L, o.ds, _s, _sf); N.tw = N.u1; turned(U, o.dt, _u, _uf); if (fp) { const m = _m.elements; m[0] = _X.x; m[1] = _X.y; m[2] = _X.z; m[4] = _Y.x; m[5] = _Y.y; m[6] = _Y.z; m[8] = _Z.x; m[9] = _Z.y; m[10] = _Z.z; fp.q.setFromRotationMatrix(_m).premultiply(_q.copy(L).invert()); unitQ(fp.q); }
}
// the chest on the hips and the head on the chest: each of the three ways held to its own limits
const inRad = (l) => ({ lo: l[0] * R, up: l[1] * R, lean: l[2] * R, lean_: -l[2] * R, turn: l[3] * R, turn_: -l[3] * R }), SPINE = inRad(LIMITS.spine), NECK = inRad(LIMITS.neck);
function back(a, b, l) {
  _q.copy(a).invert().multiply(b); _e.setFromQuaternion(_q, 'YXZ'); const x0 = _e.x, y0 = _e.y, z0 = _e.z; N.x = x0; eased(l.lo, l.up, EASE); const x = N.x; N.x = z0; eased(l.lean_, l.lean, EASE); const z = N.x; N.x = y0; eased(l.turn_, l.turn, EASE); const y = N.x;
  if (abs(x - x0) + abs(y - y0) + abs(z - z0) < 0.001) return; b.copy(a).multiply(_q.setFromEuler(_e.set(x, y, z, 'YXZ'))); unitQ(b);
}
const same = (a, b) => a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w;
// The back and neck on their own, for whoever's next to place the arms by where the chest is (a hand put on the floor, an arm
// kept off a belly): the chest moved after that took the hand along with it. Done again only if somebody's turned them since
export function backRules(rag) {
  const P = rag.pose; if (rag.fp || !P || !P.pelvis || !P.uLegL || !P.lLegR) return; const b = legs(rag).bk;
  if (!same(P.pelvis, b[0]) || !same(P.chest, b[1])) { back(P.pelvis, P.chest, SPINE); b[0].copy(P.pelvis); b[1].copy(P.chest); }
  if (P.head && (!same(P.chest, b[2]) || !same(P.head, b[3]))) { back(P.chest, P.head, NECK); b[2].copy(P.chest); b[3].copy(P.head); }
}
export function jointRules(rag) {
  const P = rag.pose; if (rag.fp || !P || !P.pelvis || !P.uLegL || !P.lLegR) return; const L = legs(rag), W = L.was, fp = rag.footPose;
  // (a pose nobody's touched since the last picture has been through here)
  let i = 0, eq = true; for (; i < 7; i++) if (!same(P[NAMES[i]], W[i])) { eq = false; break; } if (eq && fp && L.L.foot) eq = same(fp.lLegL.q, W[7]) && same(fp.lLegR.q, W[8]); if (eq && L.bob === rag.bob) return;
  backRules(rag); _qp.copy(P.pelvis);
  const g = rag.legIK, own = !!(g && g.owns && g.owns('uLegL') && g.owns('lLegL') && g.owns('uLegR') && g.owns('lLegR'));      // (legs the walk has just made (js/gait.js) have had their ankles eased already)
  const off = rag.partHide; if (!off || !(off.uLegL || off.lLegL)) leg(rag, L.L, own); if (!off || !(off.uLegR || off.lLegR)) leg(rag, L.R, own);
  for (i = 0; i < 7; i++) W[i].copy(P[NAMES[i]]); if (fp && L.L.foot) { W[7].copy(fp.lLegL.q); W[8].copy(fp.lLegR.q); } L.bob = rag.bob;
}
