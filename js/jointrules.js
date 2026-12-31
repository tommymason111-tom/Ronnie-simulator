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
const EASE = 10 * R, ROLL = 45 * R, UP = 25 * R, DOWN = -45 * R, IN = 35 * R, OUT = -15 * R, HEEL = 62 * R;
const abs = Math.abs, sin = Math.sin, cos = Math.cos, exp = Math.exp, atan2 = Math.atan2, sqrt = Math.sqrt;
const cl = (x, a, b) => (x < a ? a : x > b ? b : x), st = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// x held between lo and hi, the last ten degrees (e) eased into: straight through until then, never quite there after
export const ease = (x, lo, hi, e = EASE) => (x > hi - e ? hi - e * exp((hi - e - x) / e) : x < lo + e ? lo + e * exp((x - lo - e) / e) : x);
// a knee's way round its leg (0: straight ahead of its hip) to one a knee has: itself to 35 degrees, never past 45, and
// from right behind (180) straight through to the front, so one swung all the way round never jumps
export const kneeWay = (a, max = ROLL, e = EASE) => { const m = abs(a), r = m < max - e ? m : (max - e * exp((max - e - m) / e)) * (m > PI * 0.55 ? 1 - st(PI * 0.55, PI, m) : 1); return a < 0 ? -r : r; };

const _H = V(), _A = V(), _B = V(), _n = V(), _f = V(), _r = V(), _k = V(), _u = V(), _s = V(), _uf = V(), _sf = V(), _X = V(), _Y = V(), _Z = V(), _x = V(), _y = V(), _z = V(), _a = V(), _w = V(), _v = V();
const _qp = Q(), _qi = Q(), _q = Q(), _q2 = Q(), _F = Q(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
const SIDES = ['L', 'R'], NAMES = ['pelvis', 'chest', 'head', 'uLegL', 'lLegL', 'uLegR', 'lLegR'], HINGE = 18 * R;

// The way straight ahead of a leg that runs along n (body frame): how the front of a standing leg turns when the leg is
// swung there from the hip (qp the hips' turn), and its side. out: f, r (both square to n)
export function legFront(qp, n, f, r) {
  _qi.copy(qp).invert(); const v = _v.copy(n).applyQuaternion(_qi), c = -v.y, k = 1 / Math.max(1e-3, 1 + c);      // (the shortest turn from straight down to v)
  // (its front, ahead of the hips, and its side, turned by that)
  f.set(-v.x * v.z * k, v.z, 1 - v.z * v.z * k).normalize().applyQuaternion(qp); r.set(1 - v.x * v.x * k, v.x, -v.x * v.z * k).normalize().applyQuaternion(qp);
}
// a limb's turn: the way it runs as it was made (d, its front then +z) onto t, its front a round from f (towards their left)
export function limb(q, d, t, f, a) {
  q.setFromUnitVectors(d, t); _v.set(0, 0, 1).applyQuaternion(q); _w.crossVectors(f, t);
  q.premultiply(_q2.setFromAxisAngle(t, atan2(_v.dot(_w), _v.dot(f)) - a)).normalize();
}
// how far round from f a limb's front is, seen along the way it runs (t)
const round = (q, t, f) => { _v.set(0, 0, 1).applyQuaternion(q); _w.crossVectors(f, t); return atan2(_v.dot(_w), _v.dot(f)); };
const wrap = (a) => (a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a);
// how a leg was made: its two bones, and the ball of its foot from the ankle (metres). Worked out once, again if its feet arrive
function legs(rag) {
  let L = rag._legs; if (L && L.key === rag.footAxes) return L; const P = rag.parts, kH = rag.height / 1.68; L = rag._legs = { key: rag.footAxes, pel: P.pelvis.def.a, L: null, R: null, was: [], bk: [Q(), Q(), Q(), Q()], kH };
  for (const S of SIDES) { const u = P['uLeg' + S].def, l = P['lLeg' + S].def, fa = rag.footAxes && rag.footAxes['lLeg' + S], ank = fa ? fa.ankle : l.b, sole = fa ? fa.sole : l.b.y - 0.04 * kH;
    L[S] = { hip: u.a.clone().sub(L.pel), dt: l.a.clone().sub(u.a), ds: V().copy(ank).sub(l.a), bx: 0, by: sole - ank.y, bz: (fa ? fa.ball : ank.z + 0.12 * kH) - ank.z, hl: fa ? fa.ball - fa.heel : 0.18 * kH, L1: 0, L2: 0, foot: !!fa, u: 'uLeg' + S, l: 'lLeg' + S, q: S === 'L' ? 1 : -1 };
    const o = L[S]; o.L1 = o.dt.length(); o.L2 = o.ds.length(); o.dt.normalize(); o.ds.normalize(); }
  for (let i = 0; i < 9; i++) L.was.push(Q()); return L;
}
let phi = 0;
// the leg from the hip _H to an ankle, its knee at phi round it: the thigh's and shin's ways (_u, _s) and fronts (_uf, _sf)
function reach(o, A) {
  _n.subVectors(A, _H); let d = _n.length(); if (d < 1e-5) { _n.set(0, -1, 0); d = 1e-5; } else _n.multiplyScalar(1 / d); d = cl(d, abs(o.L1 - o.L2) + 1e-3, (o.L1 + o.L2) * 0.99999);
  const a = (o.L1 * o.L1 - o.L2 * o.L2 + d * d) / (2 * d), h = sqrt(Math.max(0, o.L1 * o.L1 - a * a)), a1 = a / o.L1, h1 = h / o.L1, a2 = (d - a) / o.L2, h2 = h / o.L2;
  legFront(_qp, _n, _f, _r); _k.copy(_f).multiplyScalar(cos(phi)).addScaledVector(_r, sin(phi));
  _u.copy(_n).multiplyScalar(a1).addScaledVector(_k, h1); _s.copy(_n).multiplyScalar(a2).addScaledVector(_k, -h2); _uf.copy(_k).multiplyScalar(a1).addScaledVector(_n, -h1); _sf.copy(_k).multiplyScalar(a2).addScaledVector(_n, h2);
}
// the thigh's own turn, as its hip has it: how far its knee's front is round from straight ahead of the hip for a thigh going that way
const thighWay = (f) => { legFront(_qp, _u, _f, _r); return atan2(f.dot(_r), f.dot(_f)); };
// a foot turned d down about its ball, or about its heel while that's what it's on (landing, toes up by t0: turned about its
// ball there, the heel slid along the floor) (p: how much it's on the floor; 0, it turns about the ankle): where the ankle goes
let t0 = 0;
function tip(o, d, p) { const c = cos(d), s = sin(d); _z.copy(_Z).multiplyScalar(c).addScaledVector(_Y, -s); _y.copy(_Y).multiplyScalar(c).addScaledVector(_Z, s); _a.copy(_B);
  if (t0 > 0 && p > 0) { const h = d < t0 ? d : t0; _a.addScaledVector(_Z, (cos(h) - 1) * o.hl).addScaledVector(_Y, -sin(h) * o.hl); }
  return _a.addScaledVector(_y, -o.by).addScaledVector(_z, -o.bz).lerp(_A, 1 - p); }
const up = () => Math.asin(cl(-_z.dot(_s), -1, 1)), side = (q, x, y) => -q * atan2(-_s.dot(x), -_s.dot(y));      // (how far the foot's bent up on its shin; how far it's rolled in under it)

const shinWay = (f) => { legFront(_qp, _s, _f, _r); return atan2(f.dot(_r), f.dot(_f)); };
// how far round from the way the knee bends (way) a bone's front ends up: off, it was; all, from straight ahead of the hip; k: how bent the leg is
const twist = (off, all, way, k) => { const o = wrap(all - way); return (k < 1 ? (1 - k) * wrap(ease(all, -ROLL, ROLL) - way) : 0) + (k > 0 ? k * ease(abs(o) < abs(off) ? o : off, -HINGE, HINGE) : 0); };

function leg(rag, o, own) {
  const P = rag.pose, U = P[o.u], L = P[o.l], fp = o.foot && rag.footPose ? rag.footPose[o.l] : null; let dirty = false;
  _H.copy(o.hip).applyQuaternion(_qp).add(rag._legs.pel); _u.copy(o.dt).applyQuaternion(U); _s.copy(o.ds).applyQuaternion(L); _A.copy(_H).addScaledVector(_u, o.L1).addScaledVector(_s, o.L2);
  _n.subVectors(_A, _H); const d = _n.length(); if (d < 0.02) return; _n.multiplyScalar(1 / d); const bw = st(10 * R, 25 * R, Math.acos(cl(_u.dot(_s), -1, 1))); if (fp) _F.copy(L).multiply(fp.q);
  // 1. the knee: which way round the leg it is
  legFront(_qp, _n, _f, _r); _k.copy(_u).addScaledVector(_n, -_u.dot(_n)); const h = _k.length(), w = h > 1e-4 ? atan2(_k.dot(_r), _k.dot(_f)) : 0; if (h > 1e-4) _k.multiplyScalar(1 / h); else _k.copy(_f);
  const a1 = _u.dot(_n), a2 = _s.dot(_n), h1 = _u.dot(_k), h2 = -_s.dot(_k); _uf.copy(_k).multiplyScalar(a1).addScaledVector(_n, -h1); _sf.copy(_k).multiplyScalar(a2).addScaledVector(_n, h2);
  // (how the thigh and shin are turned, from the way the knee bends; a straight leg's, from its hip)
  const wu = thighWay(_uf), tu = round(U, _u, _uf), ts = round(L, _s, _sf), vs = shinWay(_sf); phi = w + kneeWay(wu) - wu;
  if (abs(phi - w) > 0.001 && h * o.L1 > 0.0005) { reach(o, _A); const w2 = thighWay(_uf), c = kneeWay(w2, ROLL * 0.98) - w2; if (abs(w2) > ROLL - EASE && abs(c) > 0.01) { phi += c; reach(o, _A); } dirty = true; } else phi = w;
  // 2. the ankle
  if (fp) { _X.set(1, 0, 0).applyQuaternion(_F); _y.copy(_Y.set(0, 1, 0).applyQuaternion(_F)); _z.copy(_Z.set(0, 0, 1).applyQuaternion(_F)); const b0 = up(), t = b0 < 0 ? ease(b0, DOWN, UP, EASE * 0.5) : own ? ease(b0, DOWN, UP + 0.02, 0.03) : ease(b0, DOWN, UP), z0 = side(o.q, _X, _Y);
    if (abs(b0 - t) > 0.001 || z0 > IN - EASE || z0 < OUT + EASE * 0.7) {
      _B.copy(_A).addScaledVector(_Y, o.by).addScaledVector(_Z, o.bz); t0 = Math.asin(cl(_Z.y, -1, 1)); const p = 1 - st(0.03, 0.11, _B.y - Math.max(0, _Z.y * o.hl) + rag.bob);
      // (a heel coming up bends the knee, which leans the shin further over it: with the leg nearly straight that can cost
      // more than it gives. So it comes up by no more than so much for each degree it's over, and what's left the ankle takes)
      if (abs(b0 - t) > 0.001) { const most = b0 > 0 ? 1.6 * (b0 - UP + (own ? 0.01 : EASE)) : HEEL; let d = b0 - t; for (let i = 0; i < 6; i++) { reach(o, tip(o, d, p)); const e = up() - t; if (abs(e) < 0.002) break; d = cl(d + e * 1.2, -HEEL, Math.min(HEEL, most)); }
        reach(o, tip(o, d, p));
        _A.copy(_a); _Y.copy(_y); _Z.copy(_z); dirty = true; }
      const z = side(o.q, _X, _Y), sd = -o.q * (ease(z, OUT, IN, EASE * 0.7) - z);
      if (abs(sd) > 0.001) { const c = cos(sd), s = sin(sd), e = (sd > 0 ? -0.035 : 0.035) * rag._legs.kH;      // (rolled onto the edge that goes down)
        _x.copy(_X).multiplyScalar(c).addScaledVector(_Y, s); _y.copy(_Y).multiplyScalar(c).addScaledVector(_X, -s);
        _A.addScaledVector(_X, e * p).addScaledVector(_x, -e * p).addScaledVector(_Y, o.by * p).addScaledVector(_y, -o.by * p); _X.copy(_x); _Y.copy(_y); reach(o, _A); dirty = true; }
      // (what's still over)
      if (dirty) { _z.copy(_Z); const e = up() - UP - (own ? 0.021 : 0); if (e > 0) { const c = cos(e), s = sin(e); _y.copy(_Y); _Y.multiplyScalar(c).addScaledVector(_Z, s); _Z.multiplyScalar(c).addScaledVector(_y, -s); } } } }
  // 3. the thigh and shin turned to bend the way the knee does (a hinge); nearly straight, as they were, the thigh as far as its hip lets it
  const w1 = thighWay(_uf), v1 = shinWay(_sf), u1 = twist(tu, wrap(wu + tu), w1, bw), s1 = twist(ts, wrap(vs + ts), v1, bw); if (!dirty && abs(u1 - tu) < 0.001 && abs(s1 - ts) < 0.001) return;
  limb(U, o.dt, _u, _uf, u1); limb(L, o.ds, _s, _sf, s1); if (fp) { _m.makeBasis(_X, _Y, _Z); fp.q.setFromRotationMatrix(_m).premultiply(_q.copy(L).invert()).normalize(); }
}
// the chest on the hips and the head on the chest: each of the three ways held to its own limits
function back(a, b, l) {
  _q.copy(a).invert().multiply(b); _e.setFromQuaternion(_q, 'YXZ'); const x = ease(_e.x, l[0] * R, l[1] * R), z = ease(_e.z, -l[2] * R, l[2] * R), y = ease(_e.y, -l[3] * R, l[3] * R);
  if (abs(x - _e.x) + abs(y - _e.y) + abs(z - _e.z) < 0.001) return; b.copy(a).multiply(_q.setFromEuler(_e.set(x, y, z, 'YXZ'))).normalize();
}
const same = (a, b) => a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w;
// The back and neck on their own, for whoever's next to place the arms by where the chest is (a hand put on the floor, an arm
// kept off a belly): the chest moved after that took the hand along with it. Done again only if somebody's turned them since
export function backRules(rag) {
  const P = rag.pose; if (rag.fp || !P || !P.pelvis || !P.uLegL || !P.lLegR) return; const b = legs(rag).bk;
  if (!same(P.pelvis, b[0]) || !same(P.chest, b[1])) { back(P.pelvis, P.chest, LIMITS.spine); b[0].copy(P.pelvis); b[1].copy(P.chest); }
  if (P.head && (!same(P.chest, b[2]) || !same(P.head, b[3]))) { back(P.chest, P.head, LIMITS.neck); b[2].copy(P.chest); b[3].copy(P.head); }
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
