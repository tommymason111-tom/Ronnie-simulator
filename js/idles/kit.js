// WHAT THE LATER IDLES ARE MADE WITH (js/idles/e.js to h.js; js/idles.js says how idles are played)
//   atRest(em)            both arms at his sides, his feet planted: what every idle starts from and goes back to (the hands' shapes, H)
//   go(em, H, S, k, ...)  a hand k of the way from where it's got to, to a point: its fingers along al, its back to bk (his own frame: x
//                         his left, y up, z ahead), its elbow towards pole. Called again for the next stop on its way
//   grab(em, H, S, obj, type, key)   the prop in that hand, its fingers fitted round it (js/grips.js): where it sits in the hand
//   carry(em, H, S, k, h, o)         ...and the hand taken where that puts the prop: its point o.p on o.to, its axis o.ax along o.dir
//   prop(em, key, make, k)           a prop, k of its size (it comes out of a pocket behind the hip and goes back there)
import * as THREE from 'three';
import * as K from '../emotekit/common.js';
import * as B from '../emotekit/kitb.js';
import { anatomy } from '../anatomy.js';

export const { X, Y, Z, ramp, lerp, ss, pulse, at, onHead, onBody, mouth, face, late } = B;
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SIDES = [['L', 1], ['R', -1]];
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _p = v3(), _a = v3(), _b = v3(), _c = v3(), _d = v3(), _u = v3(), _w = v3();
// up from a to b, down again from c to d
export const span = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
// a part turned: nod (+ forward), yaw (+ to his left), tilt (+ his head's top to his right)
export const turn = (P, part, nod, yaw = 0, tilt = 0) => P[part].setFromAxisAngle(Y, yaw).multiply(_q.setFromAxisAngle(X, nod)).multiply(_q.setFromAxisAngle(Z, tilt));

// ---------------------------------------------------------------- hands
const G = (thumb, index, middle, ring, pinky) => ({ thumb, index, middle, ring, pinky });
export const LOOSE = G(0.22, 0.22, 0.27, 0.31, 0.35), OPEN = G(0.12, 0.08, 0.08, 0.1, 0.14), FIST = G(0.85, 1, 1, 1, 1), POINT = G(0.7, 0, 0.85, 0.88, 0.9), PINCH = G(0.5, 0.55, 0.62, 0.7, 0.75), CUP = G(0.25, 0.3, 0.33, 0.37, 0.42), ONTO = G(0.3, 0.24, 0.26, 0.3, 0.34), THUMB = G(0, 0.95, 0.97, 1, 1), GUN = G(0, 0, 0.9, 0.95, 1), HOOK = G(0.5, 0.65, 0.68, 0.7, 0.72);
export const PALM = [0, -0.025, -0.07], TIPS = [0, -0.012, -0.15], INDEX = (S) => [S === 'R' ? -0.022 : 0.022, -0.012, -0.165];
export const curls = (a, b, k) => { const o = {}; for (const f in LOOSE) o[f] = lerp(a[f], b[f], k); return o; };
export const wide = (em) => Math.abs(em.c.rag.parts.uArmL.def.a.x) / em.kH;
export function atRest(em, spread = 0.09) {
  em.legsStand(spread, 0.03); const H = { hand: {}, along: {}, back: {} };
  for (const [S, sx] of SIDES) { em.standArms(S, sx, [0.2, -1, 0.03], [0.13, -1, 0.13]); H.hand[S] = LOOSE; H.along[S] = [0, -1, 0.14]; H.back[S] = [sx, 0, 0.12]; }
  return H;
}
export function go(em, H, S, k, pt, on, al, bk, pole, curl, bob = 0) {
  if (!(k > 0)) return; if (k > 0.999) { H.along[S] = al; H.back[S] = bk; } else { const q = hq(H.along[S], H.back[S], _h0).slerp(hq(al, bk, _h1), k); H.along[S] = _a.set(0, 0, -1).applyQuaternion(q).toArray(); H.back[S] = _a.set(0, 1, 0).applyQuaternion(q).toArray(); }
  if (curl) H.hand[S] = curls(H.hand[S], curl, k);
  // (each half of the arm swung round to where it's going. Their turns eased one into the other (reach's own k) went the
  // long way round in a frame as they came to half a turn apart: a forearm crossing his chest)
  const r = em.c.rag, U = 'uArm' + S, L = 'lArm' + S; way(r, U, _u0); way(r, L, _l0); B.reach(em, S, pt, on, H.along[S], H.back[S], B.dirW(em, pole[0], pole[1], pole[2], _p), 1, bob);
  if (k < 0.999) { way(r, U, _u1); way(r, L, _l1); const sx = S === 'L' ? 1 : -1; swing(_u0, _u1, k, sx * 0.55, 0.45, 0.8); swing(_l0, _l1, k, sx * 0.1, 1, 1.5); r.aim(U, _u0.x, _u0.y, _u0.z); r.aim(L, _l0.x, _l0.y, _l0.z); }
}
const _h0 = new THREE.Quaternion(), _h1 = new THREE.Quaternion(), hq = (al, bk, q) => { const z = _a.set(-al[0], -al[1], -al[2]).normalize(), y = _b.set(bk[0], bk[1], bk[2]); y.addScaledVector(z, -y.dot(z)); if (y.lengthSq() < 1e-6) y.set(0, 1, 0).addScaledVector(z, -z.y); y.normalize(); return q.setFromRotationMatrix(_m.makeBasis(_c.crossVectors(y, z), y, z)); };
const _u0 = v3(), _u1 = v3(), _l0 = v3(), _l1 = v3(), way = (r, n, o) => o.copy(r.parts[n].def.dir).applyQuaternion(r.pose[n]).normalize();
// (from a to b by way of out in front of him (x, z), the further round it is the more: never through him, and never undecided which way at half a turn)
const swing = (a, b, k, x, z, w) => { const c = 2 * k * (1 - k), f = c * w * a.angleTo(b) / Math.PI, m = c / 2; a.multiplyScalar((1 - k) * (1 - k) + m).addScaledVector(b, k * k + m); a.x += x * f; a.z += z * f; return a.normalize(); };
// both hands the same, mirrored: pt, al, bk and pole as his left hand has them
export function both(em, H, k, pt, on, al, bk, pole, curl) {
  for (const [S, sx] of SIDES) go(em, H, S, k, at(em, sx * pt[0], pt[1], pt[2], _d), on, [sx * al[0], al[1], al[2]], [sx * bk[0], bk[1], bk[2]], [sx * pole[0], pole[1], pole[2]], curl);
}
// a hand in the back pocket on its side (palm to him, fingers down)
export function pocket(em, H, S, k, curl = HOOK) { const sx = S === 'L' ? 1 : -1; go(em, H, S, k, onBody(em, 'pelvis', sx * Math.max(0.13, wide(em) - 0.03), 0.03, -0.19, _d), PALM, [-sx * 0.15, -1, 0.1], [sx * 0.35, 0.05, -1], [sx, 0, -0.7], curl); }
// something fetched out of it at the start and put back at the end (D: how long the idle is), by way of his side and never through him: how much
// of the prop there is, and how far out in front the hand's come (from here on it's the idle's own)
export const shown = (t, D) => span(t, 0.36, 0.6, D - 0.72, D - 0.5), fetched = (t, D) => span(t, 0.62, 1.1, D - 1.3, D - 0.82);
export function fetch(em, H, S, t, D, curl = HOOK) { const sx = S === 'L' ? 1 : -1; pocket(em, H, S, ramp(t, 0.03, 0.38) * (1 - ramp(t, D - 0.45, D - 0.08)), curl);
  go(em, H, S, span(t, 0.4, 0.74, D - 0.9, D - 0.52), at(em, sx * (wide(em) + 0.2), 1.0, 0.13), PALM, [sx * 0.1, -0.35, 0.95], [sx, 0, 0.1], [sx * 0.8, -0.3, -0.9], curl); }
// a point on the front of him, x across and y up from his hips (metres for a 1.68m body), out metres off it
export function front(em, x, y, out = 0.02, to = v3()) { const r = em.c.rag, s = em.kH, y0 = r.parts.uLegL.def.a.y, F = K.surface(r, x * s, y0 + y * s, 0.035 * s), k = ramp(y, 0.05, 0.24);
  K.onPart(em, 'pelvis', F.p, 0, to); if (k > 0) to.lerp(K.onPart(em, 'chest', F.p, 0, _b), k); return to.addScaledVector(_c.set(0, 0.04, 1).normalize().applyQuaternion(K.fk(em, 'chest', 0).q), out * s); }
// (Tommy's arms are turned out off his own trunk every frame (js/tommyanim.js clearArms): his wrists hold on where they're put (js/idles/a.js pin))
export function pin(em) { const r = em.c.rag; if (em.warm || !r.anim2) return; const f = r.frameNo || 0, w = em.w ?? 1, a = r.armRoom || (r.armRoom = { f: 0, u: 0, l: 0 }), pn = r.armPin || (r.armPin = {}); a.f = f; a.u = 0.05 * w; a.l = 0.06 * w;
  for (const [S] of SIDES) { const d = r.parts['lArm' + S].def, p = pn[S] || (pn[S] = { f: -9, d: 0, fix: null }); p.f = f; p.k = w; p.d = d.a.distanceTo(d.b) - (r.handLen || 0.165 * em.kH); p.fix = null; } }

// ---------------------------------------------------------------- things in them
// the prop (its hold point at 0) in a group of its own size, k of it showing
export function prop(em, key, make, k = 1) {
  const g = em.prop(key, () => { const o = new THREE.Group(), i = make(); o.add(i); o.userData.in = i; return o; }); if (em.warm) return g;
  g.scale.setScalar(em.kH); g.userData.k = Math.max(0.01, k); g.visible = k > 0.01; return g;
}
// (fitted at its full size, then drawn as big as it is just now)
const SEAT = new WeakMap(), NONE = { q: new THREE.Quaternion(), at: () => PALM };
export function grab(em, H, S, g, type, key, opts = null) {
  const i = g.userData.in; if (i) i.scale.setScalar(1); const held = g.visible && K.hold(em, S, g, type, { key, up: false, ...opts }); if (i) i.scale.setScalar(g.userData.k);
  const was = em.marks['h' + S]; if (!g.visible) K.letGo(em, S); const r = em.c.rag, h = r.holds && r.holds['lArm' + S], A = anatomy(r), N = A && A.hands[S], b = held && h && h.bake; if (!b || !N) return was || NONE;
  let seat = SEAT.get(h); if (seat && seat.b === b) return (em.marks['h' + S] = seat);
  // (its place in the hand's own frame: x across the knuckles, y out of the back of it, -z along the fingers)
  const z = _a.copy(N.along).negate().normalize(), y = _b.copy(N.palm).negate(); y.addScaledVector(z, -y.dot(z)).normalize(); const M = new THREE.Matrix4().makeBasis(_c.crossVectors(y, z), y, z).transpose(), s = g.scale.x, u = em.kH * 1.02;
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().multiplyMatrices(M, new THREE.Matrix4().extractRotation(b.T))), wr = N.wrist.clone();
  SEAT.set(h, em.marks['h' + S] = seat = { b, q, at: (p) => { const w = v3(p[0], p[1], p[2]).multiplyScalar(s).applyMatrix4(b.T).sub(wr).applyMatrix4(M); return [w.x / u, w.y / u, w.z / u]; } }); return seat;
}
const basis = (a, b, m) => { a.normalize(); b.addScaledVector(a, -b.dot(a)); if (b.lengthSq() < 1e-6) { b.set(a.y, a.z, a.x); b.addScaledVector(a, -b.dot(a)); } b.normalize(); return m.makeBasis(a, b, _w.crossVectors(a, b)); };
// o: { p: the prop's point, to: where it goes (world), ax: its axis, dir: that axis's way (his frame), bk: the back of the hand's way, as near as can be, pole;
//      or q: just how it's turned (his frame), whatever that makes of the hand }
export function carry(em, H, S, k, h, { p = [0, 0, 0], to, ax = [0, 1, 0], dir = [0, 1, 0], bk, pole, q = null }) {
  if (!(k > 0) || em.warm) return;
  if (q) _q3.copy(q).multiply(_q2.copy(h.q).invert()); else { const M1 = basis(_u.set(...ax).applyQuaternion(h.q), _d.set(0, 1, 0), new THREE.Matrix4()), M2 = basis(_u.set(...dir), _d.set(...bk), new THREE.Matrix4());
  _q3.setFromRotationMatrix(M2.multiply(M1.transpose())); } const al = _u.set(0, 0, -1).applyQuaternion(_q3).toArray(), b = _d.set(0, 1, 0).applyQuaternion(_q3).toArray();
  go(em, H, S, k, to, h.at(p), al, b, pole, null);
}
// a held thing's point put right on a spot: how far it landed from it, what the hand's moved by next (settles in a few frames). The spot, put right
export function settle(em, g, p, to, k, key = 'c') {
  const m = em.marks, c = m[key] || (m[key] = v3()), e = (k - 0.9) / 0.1, w = m[key + 't'] || (m[key + 't'] = v3()); w.copy(to);
  if (e > 0 && !em.warm) late(em, () => { if (!g.parent || !g.visible) return; g.updateWorldMatrix(true, false); _a.set(...p); g.localToWorld(_a); c.addScaledVector(_b.copy(w).sub(_a), 0.6 * Math.min(1, e)); if (c.length() > 0.12) c.setLength(0.12); });
  return v3().copy(to).addScaledVector(c, k);
}
// something drunk from: the near side of its rim (top up, r across, its own metres) on his bottom lip, tipped back by a
export function drink(em, H, S, k, h, g, top, r, a, pole) {
  if (!(k > 0)) return; const sx = S === 'L' ? 1 : -1, s = em.kH, to = mouth(em, -0.006, 0.004, v3()).add(B.dirW(em, 0, Math.sin(a) * r * s, Math.cos(a) * r * s, _c));
  carry(em, H, S, k, h, { p: [0, top, 0], to: settle(em, g, [0, top, 0], to, k, 'dr'), dir: [0, Math.cos(a), -Math.sin(a)], bk: [sx, 0, 0.05], pole });
}

// ---------------------------------------------------------------- feet
// his foot lifted, put forward or tapped (his heel or his toes on the floor), the rest of him where he's stood: up, fwd, out in metres, a: the toes down (+)
export function foot(em, S, up, fwd, out, a) {
  if (em.warm || Math.abs(up) + Math.abs(fwd) + Math.abs(out) + Math.abs(a) < 1e-4) return; const r = em.c.rag, k = em.kH, n = 'lLeg' + S, was = K.onPart(em, n, B.ankleRest(em, S), 0, v3()), to = was.clone().add(B.dirW(em, out * k, up * k, fwd * k, v3())), aim = to.clone();
  for (let i = 0; i < 4; i++) { B.legTo(em, S, aim, B.dirW(em, S === 'L' ? 0.15 : -0.15, 0.1, 1, v3())); aim.add(to).sub(K.onPart(em, n, B.ankleRest(em, S), 0, _a)); }      // (his ankle isn't quite on his shin's own line)
  const fp = r.footPose && r.footPose[n]; if (!fp) return;
  if (!em._idF) { em._idF = true; em.onStop(() => { em._idF = false; if (r.footPose) for (const f in r.footPose) r.footPose[f].q.identity(); }); } fp.q.setFromAxisAngle(X, a * (r.legIK ? 1.25 : 1));
}

// ---------------------------------------------------------------- holds of their own
// a thin thing by its end, like a pencil or a lipstick: it sticks out past the fingertips along its +z | a bar across the palm, along x |
// a round thing in a fist, upright | a crumb in the fingertips | a pair of glasses by one hinge | a little glass by its rim, from above | on the flat of the hand |
// a little flat thing by its edge (-y), standing up out of the fingers
K.defineGrip('idl_stick', 'pinch', { pf: [1, 2], pre: [40, 45, 18], face: '+y', into: '+z', abs: [0, 0, 0], depth: 0, dig: ['pinch', 'pinch', 'pinch', 'loose', 'loose'] });
K.defineGrip('idl_bar', 'wrap', { abs: [0, 0, 0], m1: ['+x', 'w'], m2: ['+y', '-n'] });
K.defineGrip('idl_round', 'wrap', { abs: [0, 0, 0], spread: [0, 0, 1, 2] });
K.defineGrip('idl_bit', 'pinch', { pf: [1], pre: [25, 30, 12], face: '-z', into: '+y', abs: [0, 0, 0], depth: 0 });
K.defineGrip('idl_specs', 'pinch', { pf: [1], pre: [25, 30, 12], face: '-z', into: '+x', abs: [0, 0, 0], depth: 0.006 });
K.defineGrip('idl_rim', 'pinch', { pf: [1, 2], pre: [30, 35, 14], face: '-z', into: '-y', abs: [0, 0, 0], depth: 0 });
K.defineGrip('idl_flat', 'platform', { abs: [0, 0, 0] });
K.defineGrip('idl_card', 'pinch', { pf: [1, 2], pre: [30, 35, 12], face: '-z', into: '+y', abs: [0, 0, 0], depth: 0.014 });

// ---------------------------------------------------------------- a few things more than one of them has
// a little bag of crisps or nuts, open at the top: its middle at 0, w by hh
export function bagModel(key, word, col, ink, w = 0.115, hh = 0.16) {
  const g = new THREE.Group(), tex = K.tex('idl_bag_' + key, 128, 180, (c, W, L) => { c.fillStyle = col; c.fillRect(0, 0, W, L); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(W * 0.16, 0, W * 0.1, L); c.fillStyle = ink; c.beginPath(); c.ellipse(W / 2, L * 0.46, W * 0.43, L * 0.17, -0.12, 0, 7); c.fill();
    c.save(); c.translate(W / 2, L * 0.46); c.rotate(-0.12); B.txt(c, word, 0, 0, 27, col, { font: 'Arial Black, Arial', max: W * 0.76 }); c.restore(); c.strokeStyle = 'rgba(0,0,0,0.25)'; for (let x = 3; x < W; x += 6) { c.beginPath(); c.moveTo(x, L - 12); c.lineTo(x, L); c.stroke(); } });
  const side = (sz) => K.geo('idl_bag|' + w + '|' + hh + sz, () => { const p = new THREE.PlaneGeometry(w, hh, 10, 10), P = p.attributes.position; if (sz < 0) p.rotateY(Math.PI);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), u = x / (w / 2), v = P.getY(i) / (hh / 2), puff = Math.sqrt(Math.max(0, 1 - u * u)) * Math.min(1, (v + 1) * 1.1) * 0.027, wob = 0.0016 * Math.sin(u * 9 + v * 7 + sz) * (1 - Math.abs(u)); P.setXYZ(i, x * (1 - 0.05 * (1 - v * v)), P.getY(i) + (v > 0.95 ? 0.004 * Math.sin(u * 14) : 0), sz * Math.max(0.0006, puff + wob)); } p.computeVertexNormals(); return p; });
  const m = B.phong('idl_bagM_' + key, { map: tex, side: THREE.DoubleSide, shininess: 70, specular: 0x666666 }); g.add(B.mesh(side(1), m), B.mesh(side(-1), m)); return g;
}
