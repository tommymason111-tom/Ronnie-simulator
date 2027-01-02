// THIRD-PERSON HOLDS: a gun in someone else's hands (another player's, a bot's), as everyone else sees it, moving as ONE
// body with it. Until 2.31.348 the gun was placed from where their head was sent over the network and the way they
// looked, while the body turned after the look on a spring and bobbed and twisted with its stride, and the arms
// stretched between the two: in a quick turn the gun swung round a quarter of a second ahead of the body (the arms
// pulled across it, the skin torn at the armpit), at a sprint it rose to the face, the left hand never reached the
// front of the gun (10-13cm short), and the sprint carry put the gun behind the hips with the elbow over the shoulder.
// Now, every frame, in this order (main.js SquadPuppet.update):
//  1. holdAim: the upper body turns to the aim on a quick spring (the legs follow on theirs; a twist at the waist of at
//     most 50 degrees), bladed for a rifle (the left shoulder forward, as people stand to shoot), its stride's twist
//     mostly taken out, bent a little to aim up or down; the head looks along the aim. Before the flinch (it leans the lot).
//  2. holdPlace: the gun is placed from the chest as posed THIS frame (a rifle's butt in the right shoulder's pocket, a
//     pistol out in front in both hands, the gatling at the hip, the revolver out in one, the sprint carry across the
//     body), pointing where the upper body aims; then the grips' places.
//  3. main.js reachArm: both arms reach those grips from the same frame's shoulders.
// The mode that knows what's held (S&D sndguns.js othersGuns) says so each frame with setHold: the gun, how it's held,
// how far into the sprint carry, the kick, the left hand's place on the gun (moving through a reload: eased in the
// gun's own frame, so it never trails the gun). Where the gun has named points (grip_R, grip_L: the remodelled guns),
// those are used; otherwise the gun's model data.
import * as THREE from 'three';
import { swingAt } from './weapons/anim.js';
import { askHand, ARMS as PATH } from './joints.js';
import { handPoint, handQuat } from './anatomy.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qc = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _sR = new THREE.Vector3(), _sL = new THREE.Vector3(), _mid = new THREE.Vector3(), _Xa = new THREE.Vector3(), _Xc = new THREE.Vector3(), _g = new THREE.Vector3();
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _Y = new THREE.Vector3(0, 1, 0), _X = new THREE.Vector3(1, 0, 0), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3();
const _qd = new THREE.Quaternion(), _Xd = new THREE.Vector3();
// how steeply a gun's held for a look this steep: with it nearly all the way, then easing to a stop 43 degrees down, 53 up. Straight down it was
// flat against their stomach with the left hand let go of it, up to half a metre off (every long gun, big people and small)
const steep = (p) => { const a = Math.abs(p), k = p < 0 ? 0.55 : 0.7, r = p < 0 ? 0.2 : 0.22; return a <= k ? p : Math.sign(p) * (k + r * (1 - Math.exp(-(a - k) / r))); };
const AX = ['x', 'y', 'z'];
const GRIP_R = new THREE.Vector3(0, -0.03, 0.02);      // (the right hand's place on a gun with no grip_R: its model's origin is the grip)

// a critically damped spring stepped exactly (the same at any frame rate): x chases `to`, v is its speed
const _cr = { x: 0, v: 0 };
function crit(x, v, to, w, dt) { const e = x - to, a = v + w * e, k = Math.exp(-w * dt); _cr.x = to + (e + a * dt) * k; _cr.v = (v - w * a * dt) * k; return _cr; }
// a gun carried low (its muzzle down: across the body, or for one hand ahead by the thigh), turned with the chest (cq)
function lowQ(cq, one, out) {
  if (one) { _v.set(0.05, -0.8, 0.6).normalize(); _v2.set(0, 0.6, 0.8); }
  else { _v.set(0.62, -0.52, 0.58).normalize(); _v2.set(0, 0.55, 0.85); }      // (the muzzle's way, in the body's own frame: +x its left, +z ahead)
  _v2.addScaledVector(_v, -_v2.dot(_v)).normalize();
  _v3.copy(_v).negate(); _m2.makeBasis(_v4.crossVectors(_v2, _v3), _v2, _v3); return out.setFromRotationMatrix(_m2).premultiply(cq);
}

// a named point of a gun in its own frame (grip_R, grip_L, muzzle...: the remodelled guns name them), as it's posed now
// (a pump's grip moves with the pump), or null if it has none
export function gunNode(gm, name, out) {
  // (looked up once per gun: its nodes list (weapon assets), else by name; a gun with none is remembered as such)
  const U = gm.userData, c = U.__tpN || (U.__tpN = {}); let n = c[name];
  if (n === undefined) n = c[name] = (U.nodes && U.nodes[name]) || gm.getObjectByName(name) || null;
  if (!n) return null;
  _m.identity(); for (let o = n; o && o !== gm; o = o.parent) { o.updateMatrix(); _m.premultiply(o.matrix); }
  return out.setFromMatrixPosition(_m);
}
// where a gun's butt is (the end of its stock: put in the shoulder), in its own frame: a 'butt' or 'stock' node, else the
// back of its shape (worked out once per model and look)
function buttOf(gm) {
  const U = gm.userData; if (U.__butt) return U.__butt;
  const n = gunNode(gm, 'butt', new THREE.Vector3()) || gunNode(gm, 'stock', new THREE.Vector3());
  if (n) return (U.__butt = n);
  const box = new THREE.Box3(), b = new THREE.Box3();
  gm.updateMatrixWorld(true); _m2.copy(gm.matrixWorld).invert();
  gm.traverse(o => { if (!o.isMesh || !o.geometry || o.userData.fp || o.name === 'flash' || /flash/i.test(o.name)) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(_m2, o.matrixWorld)); box.union(b); });
  const M = U.model || {}, my = M.muzzle ? (M.muzzle.y ?? M.muzzle[1]) : 0.04;
  return (U.__butt = new THREE.Vector3(0, my * 0.6, box.isEmpty() ? 0.22 : box.max.z - 0.01));
}

// how far out in front of the shoulder's joint a stock goes: onto their own chest, as it is there (a slim one 10cm in front of the joint, a coat or a
// bust 20), a little way into what they're wearing. It was 3cm for everybody till 2.31.545: every stock was inside them, and a thin one came out again lower down
function pocketOf(r, kH) {
  if (r.__pocket) return r.__pocket; const g = r.mesh && r.mesh.geometry, P = g && g.attributes.position, a = r.parts.uArmR.def.a; if (!P) return 0.03 * kH;
  const X = a.x - Math.sign(a.x) * 0.055 * kH, Y = a.y - 0.035 * kH; let z = -9; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - X) < 0.022 && Math.abs(P.getY(i) - Y) < 0.05) z = Math.max(z, P.getZ(i));
  return (r.__pocket = z < -1 ? 0.03 * kH : clamp((z - a.z) * 0.6 + 0.015, 0.03 * kH, 0.155));
}

// the mode says what's in their hands this frame. o: { gm: the gun's mesh, kind: 'rifle' | 'pistol' | 'hip' | 'one',
// run: 0..1 into the sprint carry, kick: 0..1 a shot's kick, left: the left hand's place on the gun (its own frame) or
// null for none, sw: 0..1 a gun being switched (it dips out of sight and comes back up) }
export function setHold(av, o) {
  const H = av.tpHold || (av.tpHold = { w: 0, wL: 0, n: 0, seenN: -1, aimN: -1, miss: 9, up: null, upV: 0, lS: null, lV: new THREE.Vector3(), R: new THREE.Vector3(), L: new THREE.Vector3(), dX: new THREE.Vector3(), dq: new THREE.Quaternion(), up1: false, placedN: -1, dw: 0, let: 0, armQ: null });
  H.gm = o.gm; H.kind = o.kind || 'rifle'; H.run = o.run || 0; H.kick = o.kick || 0; H.left = o.left || null; H.leftFore = !!o.leftFore; H.sw = o.sw || 0; H.grip = o.grip || null; H.ufit = o.ufit || null; H.ufitR = o.ufitR || null; H.swing = o.swing || 0; H.n++;
  return H;
}
// did the body place the gun itself this frame (the mode then leaves it be)? (its setHold came after)
export function heldPlaced(av) { const H = av.tpHold; return !!(H && H.placedN === H.n - 1 && H.w > 0.001); }

// 1. the upper body to the aim (after the legs, before the flinch). Returns how much it's holding (0..1)
export function holdAim(av, dt) {
  const H = av.tpHold; if (!H) return 0;
  const r = av.c.rag, P = r.pose; dt = clamp(dt || 0, 0, 0.1);
  if (H.n !== H.seenN) { H.seenN = H.n; H.miss = 0; } else H.miss++;
  // (not aimed for a while though still theirs (an emote: main.js doesn't call this then): back in from nothing. It came
  // back at full the frame the emote ended, the upper body thrown round to the aim in one frame)
  if (H.n - H.aimN > 3) { H.w = 0; H.up = null; H.pt = null; } H.aimN = H.n;
  const on = H.miss < 3 && H.gm && H.gm.visible !== false && r.mode === 'anim';
  H.w = clamp(H.w + (on ? dt : -dt) / 0.2, 0, 1);
  if (H.w <= 0) { H.up = null; H.pt = null; H.ubv = 0; av.gunHold = null; dropFit(av); return 0; }
  const w = smooth(H.w), lq = av.lookQ || _q.identity(); _e.setFromQuaternion(lq, 'YXZ');
  const aim = wrap(_e.y + Math.PI), pitch = clamp(_e.x, -1.2, 1.2), run = smooth(H.run);
  // (the upper body after the aim: quick, never overshooting; the legs follow on their own spring, main.js)
  if (H.up == null) { H.up = aim; H.upV = 0; }
  else { const c = crit(wrap(H.up - aim), H.upV, 0, 26, dt); H.up = wrap(aim + c.x); H.upV = c.v; }
  // (and never twisted more than 50 degrees against the hips: past that the hips come round with it, the feet stepping)
  let tw = wrap(H.up - r.yaw); const TW = 0.87;
  if (Math.abs(tw) > TW) { const d = tw - Math.sign(tw) * TW; r.yaw = wrap(r.yaw + d); av.yaw = r.yaw; tw -= d; }
  // (and up and down on the same spring: a bot's look snaps (a new target, crouching to plant: 0.6 rad in a frame), and the
  // gun, both arms and the head went with it in that one frame)
  if (H.pt == null) { H.pt = pitch; H.ptV = 0; } else { const c = crit(H.pt - pitch, H.ptV, 0, 26, dt); H.pt = pitch + c.x; H.ptV = c.v; }
  H.pitch = H.pt;
  // the chest: turned to the aim (a rifle bladed, the left shoulder forward), bent a little with the aim, and its stride's
  // twist and swing softened (the gun's on it). On the sprint carry it runs as it would
  // (the left hand under the gun (underOf, below) and short of its fore-end: the left shoulder further forward, as far as
  // 41 degrees, as anyone with short arms stands to a rifle. H.ub: how short it was, eased, holdPlace)
  // (ubv: that shoulder's turn as it's used: eased off when nothing's asking for it any more. It was dropped two frames after the gun was put away, and Ronnie's chest turned 17 degrees in one)
  { const to = H.ub2 && (r.frameNo || 0) - H.ub2F <= 2 ? H.ub2 : 0; H.ubv = clamp(to, (H.ubv || 0) - 3 * dt, (H.ubv || 0) + 3 * dt); }
  const blade = ((H.kind === 'rifle' || H.kind === 'shoulder' ? 0.42 : H.kind === 'hip' ? 0.5 : H.kind === 'one' ? 0.18 : 0) + (H.kind === 'rifle' ? 0.3 * (H.ub || 0) + 0.4 * (H.ubv || 0) : 0)) * (1 - run), keep = 0.35 + 0.65 * run;
  _q2.identity().slerp(P.chest, keep);
  _q3.setFromAxisAngle(_Y, wrap(tw - blade)).multiply(_q.setFromAxisAngle(_X, -H.pt * 0.22 * (1 - run))).multiply(_q2);
  if (w >= 0.999) P.chest.copy(_q3); else P.chest.slerp(_q3, w);
  // the head along the aim (never turned more than 70 degrees off the chest)
  const hy = wrap(aim - r.yaw), cyw = wrap(tw - blade), hrel = clamp(wrap(hy - cyw), -1.2, 1.2), hp = clamp(H.pt, -0.7, 0.7) * (1 - 0.22 * (1 - run));
  _q3.setFromAxisAngle(_Y, cyw + hrel).multiply(_q.setFromAxisAngle(_X, -hp));
  if (w >= 0.999) P.head.copy(_q3); else P.head.slerp(_q3, w);
  return w;
}

// A PISTOL IN BOTH HANDS, the left cupped under the right (the owner, 2 January 2027): further out and towards the right shoulder, the right arm nearly straight, the left across to it.
// In the middle and close in, the left wrist couldn't bend as far as the cup wanted and came out 2 to 7cm off it. From the middle of the shoulders, for somebody 1.68 m tall
// (the new bodies' hands only, and not a gun with a grip of its own under its front)
const CUPPED = [0.1, -0.04, -0.46];
function cupped(H, r) { const D = r.digits && r.digits.lArmL, N = H.gm && H.gm.userData.nodes, nL = N && N.grip_L; return H.kind === 'pistol' && !!(D && D.half) && !(nL && nL.userData.kind === 'vgrip'); }
// 2. the gun from the chest as it's posed now (fk: this frame's ragdoll.computeFK), and where the hands go on it.
// Returns { R, L, wR, wL, oR, oL } (points in the world, how much each arm's on it, which way its elbow goes) or null
export function holdPlace(av, fk, dt) {
  const H = av.tpHold; if (!H || H.w <= 0.001 || !H.gm) return null;
  if (H.gm.visible === false || !H.gm.parent) { av.gunHold = null; dropFit(av); return null; }      // (put away, or gone (the round over): the arms let go (holdLetGo), only the chest eases back)
  const r = av.c.rag, gm = H.gm, kH = r.height / 1.68, run = smooth(H.run), list = r.list;
  const C = fk[list.indexOf(r.parts.chest)], cd = r.parts.chest.def;
  // the shoulders as posed this frame (where the arms hang from)
  r.shoulderA(r.parts.uArmR.def, C.q, null, _sR).sub(cd.center).applyQuaternion(C.q).add(C.p);
  r.shoulderA(r.parts.uArmL.def, C.q, null, _sL).sub(cd.center).applyQuaternion(C.q).add(C.p);
  _mid.copy(_sR).add(_sL).multiplyScalar(0.5);
  const s = gm.scale.x || 1, gR = gunNode(gm, 'grip_R', _g) || _g.copy(H.grip || GRIP_R);      // (grip: the mode's own, for a gun with no grip_R)
  // aimed: along the upper body's aim (its yaw on the spring above), the look's pitch
  // (one that's not in the shoulder, the flamethrower (`loose`, below), isn't tipped down as steeply as they look, as the minigun isn't)
  const K = H.kind, look = H.pitch || 0, pitch = steep(look);
  // (and less again for somebody whose stomach keeps it so far out that the left hand's still short: eased in while it is, and
  // given back only as they look up, so it can't rock between the two)
  if (H.loose) { const d = clamp(dt || 0, 0, 0.1); H.tip = clamp((H.tip || 0) + (look > -0.35 ? -d * 3 : H.short > 0.012 ? d * 1.5 : 0), 0, 1); } else H.tip = 0;
  _qa.setFromEuler(_e.set(K === 'hip' ? pitch * 0.35 : H.loose && look < 0 ? Math.max(pitch, look * (0.6 - 0.35 * smooth(H.tip))) : pitch, H.up + Math.PI, 0, 'YXZ'));
  if (K === 'shoulder') {      // a launcher's tube on the right shoulder (its bore line over the joint, a little behind the grip)
    const M = gm.userData.model || {}, my = M.muzzle ? (M.muzzle.y ?? M.muzzle[1] ?? 0.05) : 0.05;
    _v.set(-0.02 * kH, 0.09 * kH, 0).applyQuaternion(C.q).add(_sR);
    _Xa.set(gR.x, my, gR.z + (0.28 * kH - (H.near || 0)) / s).multiplyScalar(s).applyQuaternion(_qa).negate().add(_v);
  } else if (K === 'rifle') {      // the butt in the right shoulder's pocket (a little in from the joint, under the collarbone)
    const st = r.rig && r.rig.stock, deep = 0.03 * kH + (st ? st[2] : 0), out = pocketOf(r, kH);      // (stock: a new body's shoulder isn't quite where it was, and its chest is: tools/rig/newbody. Looking steeply up or down it goes back in, or the far hand doesn't reach)
    _v.set(0.055 * kH - (st ? st[0] : 0), -0.035 * kH + (st ? st[1] : 0), out + (deep - out) * smooth(clamp(Math.abs(pitch) / 0.7, 0, 1))).applyQuaternion(C.q).add(_sR);
    _Xa.copy(buttOf(gm)).multiplyScalar(s).applyQuaternion(_qa).negate().add(_v);
    // (one whose grip's right by its butt (the flamer's): out in front by as much as the firing arm's elbow needs, folded as far as one goes)
    { const near = 0.3 * kH - _v.copy(gR).multiplyScalar(s).applyQuaternion(_qa).add(_Xa).sub(_sR).length(); H.loose = near > 0; if (near > 0) _Xa.add(_v.set(0, 0, -near).applyQuaternion(_qa)); }
    // (and its butt's not in the shoulder, so it's free to come across to the left arm when that can't reach its front
    // handle: looking steeply down, that hand came 10 to 17cm off it. As near as the left arm needs, and never nearer the
    // right shoulder than that elbow folds: the nearest spot that's both, a few steps between the two)
    const nl = H.loose && H.left && H.leftFore ? gunNode(gm, 'grip_L', _v3) : null;
    if (nl) { const Rl = leftReach(r, kH) * 0.985, Rr = 0.285 * kH, G = _v.copy(gR).multiplyScalar(s).applyQuaternion(_qa), F = _v3.copy(nl).multiplyScalar(s).applyQuaternion(_qa);
      for (let i = 0; i < 40; i++) { _v2.copy(F).add(_Xa).sub(_sL); const a = _v2.length() - Rl; if (a > 0) _Xa.addScaledVector(_v2.normalize(), -a);
        _v2.copy(G).add(_Xa).sub(_sR); const l = _v2.length(); if (l < Rr) _Xa.addScaledVector(_v2.normalize(), Rr - l); else if (a <= 0.0005) break; } }
  } else {
    // (a pistol with a grip under its front, in hands that take it (underFit): held closer in, as far as the left arm
    // needs to reach it, both elbows bent. At arm's length the front grip's 10cm past the left hand)
    if (K === 'pistol' && cupped(H, r)) _v.set(...CUPPED).multiplyScalar(kH).applyQuaternion(_qa).add(_mid);
    else if (K === 'pistol') _v.set(0.015, -0.07, -0.4 + 0.22 * (H.ubv || 0)).multiplyScalar(kH).applyQuaternion(_qa).add(_mid);       // out in front in both hands
    else if (K === 'hip') _v.set(-0.03, -0.2, -0.34).multiplyScalar(kH).applyQuaternion(_qa).add(_sR);    // under the chest and out in front, in both hands, the left shoulder forward for it (at the hip, the left arm was 14cm short of its grip and the gun half in his side; over their stomach, as it was till 2.31.543, both forearms went through it)
    else _v.set(-0.07, -0.05, -0.44).multiplyScalar(kH).applyQuaternion(_qa).add(_sR);                   // one hand, out in front
    if (H.near > 0) _v.add(_v2.set(0, 0, H.near).applyQuaternion(_qa));      // (in closer: below)
    _Xa.copy(gR).multiplyScalar(s).applyQuaternion(_qa).negate().add(_v);
  }
  // the sprint carry: across the body, the muzzle down to the left, held where the chest is (it runs with it)
  // (a pistol: low in the right hand by the thigh, the muzzle down and ahead, the left arm free to swing)
  const one = K === 'pistol' || K === 'one';
  if (run > 0.001) {
    lowQ(C.q, one, _qc);
    if (one) _v.set(-0.04, -0.5, 0.13).multiplyScalar(kH).applyQuaternion(C.q).add(_sR);
    else _v.set(-0.06, -0.15, 0.3).multiplyScalar(kH).applyQuaternion(C.q).add(_mid);      // (up in front of the chest: lower and closer, as it was, the left forearm went through their stomach)
    _Xc.copy(gR).multiplyScalar(s).applyQuaternion(_qc).negate().add(_v);
    _Xa.lerp(_Xc, run); _qa.slerp(_qc, run);
  }
  // a shot's kick (about the grip: the muzzle up, the gun back), a switch (dipped out of sight and back up)
  const kick = H.kick || 0, dip = smooth(H.sw || 0) * 1.1;
  if (kick > 0 || dip > 0) { _v.copy(gR).multiplyScalar(s).applyQuaternion(_qa).add(_Xa);      // (the grip, where it is)
    _qa.multiply(_q.setFromAxisAngle(_X, kick * 0.25 - dip)); _Xa.copy(gR).multiplyScalar(s).applyQuaternion(_qa).negate().add(_v); _Xa.add(_v2.set(0, 0, kick * 0.04).applyQuaternion(_qa)); }
  // (a swing, 0..1 through it: GUN GAME's bat: about the grip, and the hand with it)
  if (H.swing > 0 && H.swing < 1) { const W = swingAt(H.swing); _v.copy(gR).multiplyScalar(s).applyQuaternion(_qa).add(_Xa).add(_v2.set(W.x, W.y + 0.06, W.z).multiplyScalar(1.5 * kH).applyQuaternion(_qa));
    _qa.multiply(_q.setFromEuler(_e.set(W.rx, W.ry, W.rz, 'YXZ'))); _Xa.copy(gR).multiplyScalar(s).applyQuaternion(_qa).negate().add(_v); }
  // brought up from where the right hand is, when it's new in their hands (their first frame with it, or after an emote,
  // getting up, a plant): it shows in the hand as the hand's drawn, the way round that hand would have it, then comes up to the hold, the
  // left hand going to it as it comes (js/armpath.js). The arm used to jump onto the grip in one frame, 40cm at the shoulder
  if (H.placedN !== H.n - 1) { H.dw = 0; H.p0 = H.p0 || new THREE.Vector3(); H.q0 = H.q0 || new THREE.Quaternion(); inHand(r, H.p0, H.q0); }
  H.dw = Math.min(1, H.dw + clamp(dt || 0, 0, 0.1) / DRAW); const de = smooth(H.dw);
  H.dq.copy(_qa); const up = de < 1;
  if (up) { _v.copy(gR).multiplyScalar(s).applyQuaternion(_qa).add(_Xa).sub(C.p).applyQuaternion(_q.copy(C.q).invert());      // (the grip, in the chest's frame: round the front of them from where the hand was, not straight across through a stomach)
    const P = H.p0, r0 = Math.hypot(P.x, P.z), r1 = Math.hypot(_v.x, _v.z), t0 = Math.atan2(P.z, P.x), t = t0 + wrap(Math.atan2(_v.z, _v.x) - t0) * de, rr = r0 + (r1 - r0) * de;
    _v4.set(Math.cos(t) * rr, P.y + (_v.y - P.y) * de, Math.sin(t) * rr).applyQuaternion(C.q).add(C.p);
    H.dq.slerp(_qd.copy(C.q).multiply(H.q0), 1 - de); H.dX.copy(gR).multiplyScalar(s).applyQuaternion(H.dq).negate().add(_v4); } else H.dX.copy(_Xa);
  H.de = de;
  { const o = r.gunOut; r.gunFore = !!H.leftFore; if (o && r.gunOf !== gm) o.fill(0); r.gunOf = gm; if (o) { _v.set(o[0], o[1], o[2]).applyQuaternion(C.q); _Xa.add(_v); H.dX.add(_v); } }      // (and as far out from him as both arms need to be clear of him: js/armpath.js)
  // the gun where the body has it (drawn: a body drawn bigger has its hands further out, the gun goes with them)
  // (on its way up, it's drawn there once the body has been (holdDrawn). Till then it's put where it's going, and that's where the left hand goes, straight there to meet it:
  // sent after it, the hand went down round a stomach to the other hip and up again with it, its elbow in and out of their side)
  if (up && !PATH.path) { _qa.copy(H.dq); _Xa.copy(H.dX); } H.up1 = up && !!PATH.path;
  gm.quaternion.copy(_qa); gm.position.copy(_Xa); if (r.drawn) r.drawn(gm.position); H.placedN = H.n;
  // where the hands go: the right on the grip; the left on the front (or wherever the reload has it), eased in the
  // gun's own frame (a reload's steps are joined up, never a jump, and never behind the gun)
  H.R.copy(gR).multiplyScalar(s).applyQuaternion(H.dq).add(H.dX);
  let left = H.left; if (left && H.leftFore) { const nL = gunNode(gm, 'grip_L', _v2); if (nL) left = nL; }      // (its own grip_L when it names one)
  if (left) { if (!H.lS || H.wL <= 0.001) { H.lS = (H.lS || new THREE.Vector3()).copy(left); H.lV.set(0, 0, 0); }
    else for (const a of AX) { const c = crit(H.lS[a], H.lV[a], left[a], 24, clamp(dt || 0, 0, 0.1)); H.lS[a] = c.x; H.lV[a] = c.v; } }
  H.wL = clamp(H.wL + (left ? 1 : -1) * clamp(dt || 0, 0, 0.1) / 0.18, 0, 1);
  H.short = 0;
  if (H.wL > 0 && H.lS) { H.L.copy(H.lS).multiplyScalar(s).applyQuaternion(_qa).add(_Xa);
    // (resting on the front: slid back along it, towards the grip, to where this arm reaches. A shorter body's left hand
    // was 12cm short of a sniper's fore-end (Chloe), the arm out straight with the hand in the air, 2.31.348)
    if (H.leftFore && K !== 'one') { const R = leftReach(r, kH);
      _v.copy(H.L).sub(_sL); const d2 = _v.lengthSq();
      if (d2 > R * R) { _v2.set(0, 0, 1).applyQuaternion(_qa); const bd = _v.dot(_v2), disc = bd * bd - d2 + R * R;
        const tMax = Math.max(0, (gR.z - H.lS.z) * s - 0.1 * kH) * (K === 'shoulder' ? run : 1), t = clamp(disc >= 0 ? -bd - Math.sqrt(disc) : -bd, 0, tMax);
        H.L.addScaledVector(_v2, t); H.short = t; }
      // (still out of its reach, and not a gun with its butt in the shoulder: held in closer till it isn't)
      if (K === 'pistol' || K === 'shoulder') { const over = _v.copy(H.L).sub(_sL).length() - R * 0.95, to = clamp((H.near || 0) + over, 0, (K === 'pistol' ? 0.17 : 0.12) * kH); H.near = (H.near || 0) + (to - (H.near || 0)) * (1 - Math.exp(-9 * clamp(dt || 0, 0, 0.1))); } } }
  if (!H.leftFore && H.near > 0) H.near *= Math.exp(-6 * clamp(dt || 0, 0, 0.1));
  H.lk = smooth(H.wL) * de * (one ? 1 - run : 1);
  // (the left hand's told to be on it from the start, or not at all: js/armpath.js takes the arm there and away at an arm's speed. lk: how far its fingers have shut)
  const out = { R: H.R, L: H.wL > 0 && H.lS ? H.L : null, wR: 1, wL: PATH.path ? (left ? one ? 1 - run : 1 : 0) : H.lk, oR: K === 'pistol' ? 0.35 : 0.75, oL: K === 'rifle' ? 0.25 : 0.45 };
  // (hands made again as one skin (js/hands2.js: Tommy's, behind his switch) hold the gun from underneath: underOf)
  // (not a gun with a grip standing under its front: that's held in the fist, as before. pin: main.js tells his own pass,
  // that keeps his arms out of his torso, that these hands are holding on)
  { const DL = r.digits && r.digits.lArmL, nL = gm.userData.nodes && gm.userData.nodes.grip_L, nk = nL && nL.userData && nL.userData.kind; out.pin = !!(DL && DL.half);
    const can = out.pin && out.L && H.leftFore && K !== 'one';      // (the launcher on a shoulder and the one at the hip too: till 2 January 2027 those had a plain fist, near their front grips)
    out.under = can ? underFit(H, gm, s, DL, r, dt) || (nk !== 'vgrip' ? underOf(H, gm, s, K, DL, r, av, out.oL) : null) : null; if (!out.under || !out.under.fit) dropFit(av);
    // (the fit's made between frames, a moment after the gun first shows (2.31.445): the hand goes from the plain hold to
    // the fitted one over a quarter of a second, not in one frame)
    if (H.easeG !== gm) { H.easeG = gm; H.easeN = 0; H.easeK = 1; }
    if (out.under && !out.under.fit) { H.easeN++; H.easeK = 0; }
    else if (out.under && H.easeK < 1 && H.easeN > 0) { H.easeK = Math.min(1, H.easeK + clamp(dt || 0, 0, 0.1) / 0.25); const p = nk !== 'vgrip' ? underOf(H, gm, s, K, DL, r, av, out.oL) : null, k = H.easeK * H.easeK * (3 - 2 * H.easeK), u = out.under;
      if (p && k < 1) { u.wrist.lerpVectors(p.wrist, u.wrist, k); u.aim.lerpVectors(p.aim, u.aim, k); u.q = p.q.clone().slerp(u.q, k); u.gk = k; } } }
  H.ub = clamp((H.ub || 0) + ((out.under && K === 'rifle' ? clamp((H.short || 0) / 0.06, 0, 1) : 0) - (H.ub || 0)) * Math.min(1, clamp(dt || 0, 0, 0.1) * 5), 0, 1);
  H.on = out.wL; av.gunHold = { R: H.R, L: out.L, under: out.under };      // (as before: where the hands go)
  return out;
}

// (how far the left palm reaches from its shoulder)
function leftReach(r, kH) { const U = r.parts.uArmL.def, Lw = r.parts.lArmL.def; return (U.a.distanceTo(U.b) + Math.max(0.12, Lw.a.distanceTo(Lw.b) - 0.085 * kH)) * 0.96; }

// THE LEFT HAND UNDER THE GUN (the owner, 2.31.441; for now only hands made again as one skin: Tommy's, behind his
// switch; everyone else's left hand is as it was, a fist put on the gun's middle line whichever way the arm's rolled).
// A long gun's front rests in the upturned palm, the fingers curled up round the far side, the thumb up the near side;
// an arm too short for the handguard (the hand's slid back to the magazine: Tommy's) holds the front of the magazine
// from the left and below, the fingers round its front; a pistol's left hand cups the right hand's fingers from below.
// Where the palm meets the gun is found on the gun's own mesh (a ray from where the palm comes from, kept per gun and
// spot), so no fingers go through it. Gives the wrist's spot and the hand's turn (world): main.js reaches the arm to
// the wrist (reachArm's l2), then underHand rolls the forearm and bends the wrist to it.
const _ray = new THREE.Raycaster(), _uo = new THREE.Vector3(), _ud = new THREE.Vector3(), _un = new THREE.Vector3(), _ua = new THREE.Vector3(), _uw = new THREE.Vector3(), _uq = new THREE.Quaternion(), _um = new THREE.Matrix4(), _um0 = new THREE.Matrix4();
const UNDER = { guard: { n: [0.35, 0.94, 0], a: [0.8, 0, -0.6], at: [0, 0, 0], off: 0.002 }, mag: { n: [0.75, 0.66, 0], a: [0.3, 0, -0.95], at: [0, -0.035, 0], off: 0.002 }, cup: { n: [0.8, 0.6, 0], a: [0.32, -0.2, -0.93], at: [0.012, -0.03, -0.012], off: 0.014 } };
function underOf(H, gm, s, K, DL, r, av, oL) {
  const U = gm.userData, N = U.nodes || {}, F = DL.h && DL.h.frame; if (!F) return null;
  gm.updateMatrixWorld(true); const pl = _uo.copy(H.L).applyMatrix4(_um.copy(gm.matrixWorld).invert());      // (the hand's spot on the gun, in the gun's frame)
  const mg = N.mag && N.mag.position, kind = K === 'pistol' ? 'cup' : !mg || pl.z <= mg.z - 0.075 ? 'guard' : 'mag', C = UNDER[kind];
  const key = kind + '|' + Math.round(pl.y * 200) + '|' + Math.round(pl.z * 200), memo = U.__under || (U.__under = new Map()); let c = memo.get(key);
  if (!c) { const n = _un.set(...C.n).normalize(), o = pl.clone().add(_v.set(...C.at)), from = o.clone().addScaledVector(n, -0.3);
    _ray.set(from.clone().applyMatrix4(gm.matrixWorld), n.clone().transformDirection(gm.matrixWorld)); _ray.near = 0; _ray.far = 0.6 * s;
    let hit = null; try { hit = _ray.intersectObject(gm, true).find(h => h.object.isMesh && !h.object.isSkinnedMesh) || null; } catch (e) {}
    c = hit ? hit.point.clone().applyMatrix4(_um) : o.clone().addScaledVector(n, -0.03); c.addScaledVector(n, -C.off); if (memo.size > 400) memo.clear(); memo.set(key, c); }
  // the hand's turn: its palm's normal towards the gun; its fingers, in the palm's own plane, mostly the way the forearm
  // comes (the wrist only bent back to lay the palm on the gun, not twisted sideways to reach round it) and a little
  // the way the hold wants them (across under the gun). The forearm's way: the arm solved as main.js reachArm will
  // (the elbow down, out and back), twice, as the wrist's spot moves with the hand's turn
  const gq = gm.getWorldQuaternion(_uq), n = _un.set(...C.n).normalize().applyQuaternion(gq), aw = _ua.set(...C.a).applyQuaternion(gq); aw.addScaledVector(n, -aw.dot(n)).normalize();
  const kH = F.HL, Ld = r.parts.lArmL.def, Ud = r.parts.uArmL.def, l2 = Math.max(0.1, _v4.set(F.wrist[0], F.wrist[1], F.wrist[2]).sub(Ld.a).dot(Ld.dir)), L1 = Ud.a.distanceTo(Ud.b), cw = c.clone().applyMatrix4(gm.matrixWorld);
  const yaw = av.yaw || 0, hint = new THREE.Vector3(Math.cos(yaw) * oL - Math.sin(yaw) * 0.35, -1, -Math.sin(yaw) * oL - Math.cos(yaw) * 0.35);      // (reachArm's: down, out (the left arm's +x turned by the yaw) and back)
  const a = aw.clone(), wr = new THREE.Vector3(), f = new THREE.Vector3(), seen = H.uf && (r.frameNo || 0) - H.ufF <= 2;      // (seen: the forearm as it ended up last frame, underAfter)
  if (seen) { f.copy(H.uf).applyQuaternion(gq); f.addScaledVector(n, -f.dot(n)); if (f.lengthSq() > 1e-4) a.copy(f.normalize()).lerp(aw, C.k ?? 0.3).normalize(); wr.copy(cw).addScaledVector(a, -0.5 * kH).addScaledVector(n, -0.085 * kH); }
  else for (let it = 0; it < 3; it++) { wr.copy(cw).addScaledVector(a, -0.5 * kH).addScaledVector(n, -0.085 * kH); if (it === 2) break;
    const to = _v.copy(wr).sub(_sL), D = clamp(to.length(), Math.abs(L1 - l2) + 0.02, L1 + l2 - 0.005), dir = to.normalize(), k = (L1 * L1 - l2 * l2 + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, L1 * L1 - k * k));
    const perp = _v2.copy(hint).addScaledVector(dir, -hint.dot(dir)).normalize(); f.copy(dir).multiplyScalar(D - k).addScaledVector(perp, -hh).normalize();      // (from the elbow to the wrist)
    f.addScaledVector(n, -f.dot(n)); if (f.lengthSq() > 1e-4) a.copy(f.normalize()).lerp(aw, C.k ?? 0.3).normalize(); }
  // (further than the arm reaches with the wrist where the hand's turn has it: back along the gun, to where it does)
  { const zb = _v.set(0, 0, 1).applyQuaternion(gq), Rm = (L1 + l2) * 0.97; for (let it = 0; it < 2; it++) { const to = _v2.copy(wr).sub(_sL), e = to.length() - Rm; if (e <= 0) break; wr.addScaledVector(zb, Math.min(0.08, e / Math.max(0.35, -to.normalize().dot(zb)))); } }
  const w = _uw.crossVectors(n, a), A0 = _v.set(F.along[0], F.along[1], F.along[2]), N0 = _v2.set(F.palm[0], F.palm[1], F.palm[2]); N0.addScaledVector(A0, -N0.dot(A0)).normalize(); const W0 = _v3.crossVectors(N0, A0);
  _um0.makeBasis(A0, W0, N0); const q = new THREE.Quaternion().setFromRotationMatrix(_um.makeBasis(a, w, n).multiply(_um0.transpose()));
  return { wrist: wr, aim: wr.clone().sub(wristOff(H, gm, r)), q, l2, kind };
}
// THE HOLD FITTED to the gun's own mesh (2.31.444): the hand where the fit has it on the gun (js/grips.js fitGrip, asked
// for by whoever set the hold: H.ufit(back) gives { fit, frame }, js/sndguns.js), every finger closed till it touches:
// the fore-end in the upturned palm with the fingers curled up round the far side and the thumb up the near side, or a
// front grip in the fist. `back`: the hold moved back along the gun, 2cm at a time, to where the arm reaches the wrist
// (kept till the arm can't reach, or reaches the next one forward with room to spare: never hopping between two).
// Null while the fit's still being made (underOf's plainer hold till then), or for a gun with no hold of the kind
const _fm = new THREE.Matrix4(), _fs = new THREE.Vector3(), _fw = new THREE.Vector3(), _fo = new THREE.Vector3();
function underFit(H, gm, s, DL, r, dt) {
  const F = DL.h && DL.h.frame; if (!H.ufit || !F || Math.abs(s - 1) > 0.02) return null;
  const Ld = r.parts.lArmL.def, Ud = r.parts.uArmL.def, l2 = Math.max(0.1, _v4.set(F.wrist[0], F.wrist[1], F.wrist[2]).sub(Ld.a).dot(Ld.dir)), Rm = Ud.a.distanceTo(Ud.b) + l2 - 0.006;
  gm.updateMatrixWorld(true); if (H.ubG !== gm) { H.ubG = gm; H.ubk = 0; H.ub2 = 0; }
  const off = wristOff(H, gm, r), x0 = H.ufit(0); if (!x0 || !x0.fit) return null;
  // (as far back as the gun's the same shape under the hand: the fit's wrist where the first one's is, and the hand in
  // front of the magazine)
  const wr0 = x0.fit.wr || (x0.fit.wr = new THREE.Vector3(F.wrist[0], F.wrist[1], F.wrist[2]).applyMatrix4(x0.fit.Ti)), max = backMax(gm);
  const at = (bk) => { const x = bk ? H.ufit(bk * 0.02) : x0; if (!x || !x.fit) return x === undefined || (x && x.fit === undefined) ? undefined : null;
    const wr = x.fit.wr || (x.fit.wr = new THREE.Vector3(F.wrist[0], F.wrist[1], F.wrist[2]).applyMatrix4(x.fit.Ti)); if (bk && wr.distanceTo(wr0) > 0.008) return undefined;
    _fm.copy(gm.matrixWorld).multiply(x.frame); _fm.decompose(_fw, _uq, _fs); _fm.compose(_fw, _uq, _fs.set(1, 1, 1)).multiply(x.fit.Ti);
    return { fit: x.fit, d: _fw.set(F.wrist[0], F.wrist[1], F.wrist[2]).applyMatrix4(_fm).sub(off).distanceTo(_sL) }; };
  let bk = Math.min(H.ubk || 0, max), c = at(bk); if (!c) { bk = 0; c = at(0); }
  if (c.d > Rm) { while (c.d > Rm && bk < max) { const n = at(bk + 1); if (n === null) return null; if (!n) break; c = n; bk++; } at(bk); }
  else if (bk > 0) { const n = at(bk - 1); if (n && n.d < Rm - 0.012) { bk--; c = n; } else at(bk); }      // (at: _fm's left as this one's)
  H.ubk = bk; const q = new THREE.Quaternion(); _fm.decompose(_fw, q, _fs); const wrist = new THREE.Vector3(F.wrist[0], F.wrist[1], F.wrist[2]).applyMatrix4(_fm);
  // (still short of it, as far back as it goes: the same hold slid back along the fore-end, to where the arm does reach and never off it. Till 2 January 2027 it was left where it was and the
  // hand stopped short, up to 11cm off the gun for Tommy)
  let d = c.d; const nk = gm.userData.nodes && gm.userData.nodes.grip_L && gm.userData.nodes.grip_L.userData.kind, pump = gm.userData.model && gm.userData.model.act === 'pump';
  if (H.kind === 'rifle' && nk !== 'vgrip' && c.d > Rm && max - bk > 0) {
    const z = _v2.set(0, 0, 1).applyQuaternion(gm.getWorldQuaternion(_uq)), e = _v.copy(wrist).sub(off).sub(_sL), b = e.dot(z), disc = b * b - e.lengthSq() + Rm * Rm; wrist.addScaledVector(z, clamp(disc >= 0 ? -b - Math.sqrt(disc) : -b, 0, (max - bk) * 0.02));
    if (pump) d = _v.copy(wrist).sub(off).distanceTo(_sL) - 0.006; }
  // (and the left shoulder further forward (holdAim's blade), till the arm reaches: before the hand's slid, or on a pump, as good a hold anywhere along it, only for what sliding leaves. The
  // other way round, Ronnie stood 59 degrees side on with the shotgun, for a hand a little short of the middle of the pump)
  H.ub2 = clamp((H.ub2 || 0) + clamp((d - (Rm - 0.004)) * 40, -1, 1) * clamp(dt || 0, 0, 0.1) * 1.5, 0, 1); H.ub2F = r.frameNo || 0;
  return { wrist, aim: wrist.clone().sub(off), q, l2, kind: 'fit', fit: c.fit };
}
// (how far back a hand under the gun's front goes before it meets the magazine, in 2cm steps)
function backMax(gm) {
  const U = gm.userData; if (U.__bmax != null) return U.__bmax; const N = U.nodes || {}, nL = N.grip_L, pm = U.parts && U.parts.mag; let front = N.grip_R ? N.grip_R.position.z - 0.07 : 0;
  if (pm && nL) { gm.updateMatrixWorld(true); const inv = _um.copy(gm.matrixWorld).invert(), b = new THREE.Box3(), bb = new THREE.Box3(); pm.traverse(o => { if (!o.isMesh || !o.geometry) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(_um0.multiplyMatrices(inv, o.matrixWorld)); bb.union(b); });
    if (!bb.isEmpty() && bb.min.z > nL.position.z) front = Math.min(front, bb.min.z); }
  // (a pump's only so long, and the hand works it: never off the back of it. An arm still too short, and that shoulder comes forward: underFit)
  return (U.__bmax = nL ? clamp(Math.floor((front - 0.048 - nL.position.z) / 0.02), 0, U.model && U.model.act === 'pump' ? 3 : 8) : 0);
}
// (the wrist's not on the forearm's own line: Tommy's is 17mm off it. The arm's reached to where that line ends (main.js
// reachArm), so that's aimed this much off the wrist's spot: the offset as the forearm had it turned last frame, kept in
// the gun's frame (underHand). Till 2.31.444 the wrist was that far off its target)
function wristOff(H, gm, r) { return H.wo && (r.frameNo || 0) - H.woF <= 2 ? _fo.copy(H.wo).applyQuaternion(gm.getWorldQuaternion(_uq)) : _fo.set(0, 0, 0); }
// (the fitted hold's fingers let go of: the gun put away, an emote, the hold no longer the fitted one)
export function dropFit(av) { const H = av.tpHold, hp = av.c && av.c.rag && av.c.rag.handPose && av.c.rag.handPose.lArmL; if (H && H.fq && hp && hp.grip === H.fq) { hp.grip = null; hp.gw = null; } if (H) H.fq = null; if (H && H.fqR) dropRight(H, av.c.rag.handPose && av.c.rag.handPose.lArmR); }
// after his own pass has kept the arm out of his torso (js/tommyanim.js clearArms; main.js has it call this): the hand
// turned again if the elbow was swung, and the forearm's way kept, in the gun's frame, for the next frame's underOf
export function underAfter(av, u, swung) {
  const H = av.tpHold, r = av.c.rag; if (!H || !H.gm || !u) return; const ruled = !!(r.layers && !r.noRules); if (swung || ruled) underHand(av, u, 1, ruled);      // (the layered body's rules (js/bodyrules.js) hold the forearm's roll: what's left is the wrist's)
  _v.copy(r.parts.lArmL.def.dir).applyQuaternion(r.pose.lArmL).applyAxisAngle(_Y, r.yaw).applyQuaternion(H.gm.getWorldQuaternion(_uq).invert());
  if (H.uf && (r.frameNo || 0) - H.ufF <= 2) H.uf.lerp(_v, 0.3).normalize(); else H.uf = (H.uf || new THREE.Vector3()).copy(_v); H.ufF = r.frameNo || 0;
}
// the forearm rolled and the wrist bent so the hand's turned as underOf says (after main.js reachArm: the forearm's
// aimed at the wrist's spot). The roll's the forearm's (round its own line, at most 125 degrees either way from how the
// reach left it), what's left is the wrist's (at most 65 degrees); the fingers curled round what's in the palm
export function underHand(av, u, w, wristOnly = false) {
  const r = av.c.rag, hp = r.handPose && r.handPose.lArmL, P = r.pose, Ld = r.parts.lArmL.def; if (!hp || !u || !(w > 0)) return;
  const d = Ld.dir, q0 = _q.setFromAxisAngle(_Y, r.yaw).invert().multiply(u.q); q0.premultiply(_q2.copy(P.lArmL).invert());      // (the hand against the forearm as it's aimed)
  const dd = q0.x * d.x + q0.y * d.y + q0.z * d.z; let ang = 2 * Math.atan2(Math.abs(dd), q0.w) * Math.sign(dd || 1); ang = wristOnly ? 0 : clamp(wrap(ang), -2.2, 2.2);
  const qr = _q3.setFromAxisAngle(d, ang), wq = _qc.copy(qr).invert().multiply(q0); if (wq.w < 0) wq.set(-wq.x, -wq.y, -wq.z, -wq.w);
  const wa = 2 * Math.acos(Math.min(1, wq.w)); if (wa > 1.13) wq.slerp(_qd.identity(), 1 - 1.13 / wa);
  if (w >= 0.999) P.lArmL.multiply(qr); else P.lArmL.multiply(_qd.identity().slerp(qr, w));
  hp.q.slerp(wq, Math.min(1, w)); const c = u.kind === 'cup' ? 0.74 : u.kind === 'mag' ? 0.66 : 0.6; hp.curl += (c - hp.curl) * w; hp.mid += (c - hp.mid) * w; hp.netF = r.frameNo;
  { const H = av.tpHold, F = r.digits && r.digits.lArmL && r.digits.lArmL.h && r.digits.lArmL.h.frame;      // (where the wrist is off the forearm's line, wristOff)
    if (H && H.gm && F) { _v.set(F.wrist[0], F.wrist[1], F.wrist[2]).sub(Ld.a); _v.addScaledVector(d, -_v.dot(d)).applyQuaternion(P.lArmL).applyAxisAngle(_Y, r.yaw).applyQuaternion(H.gm.getWorldQuaternion(_uq).invert());
      if (H.wo && (r.frameNo || 0) - H.woF <= 2) H.wo.lerp(_v, 0.5); else H.wo = (H.wo || new THREE.Vector3()).copy(_v); H.woF = r.frameNo || 0; } }
  // (fitted: each joint as the fit has it on the gun, rig.js digitPose)
  if (u.fit) { const H = av.tpHold; hp.grip = H.fq = u.fit.q; (hp.gw && hp.gw.length === 5 ? hp.gw : (hp.gw = new Float32Array(5))).fill(Math.min(1, w) * (u.gk ?? 1)); hp.open = 0; }
}

// THE HANDS TURNED TO THE GUN (2026-12-31): each palm on its side of what it's holding, the fingers the way they wrap it,
// for js/joints.js to bring the forearm and the elbow round to (it says how far a real arm goes). Till then neither hand
// was turned at all: they came out facing whichever way the arm's reach left them, some backs to the grip, the forearms
// wrung round. In the gun's own frame (+x its right, +y up, -z the muzzle): a: the fingers, n: the palm's facing, off: how
// far the middle of the palm is off the grip's own middle, t: the line it may turn about, at what cost (askHand)
const HOLD = {
  grip: { a: [0, 0.3, -0.95], n: [-1, 0, 0], off: 0.03, t: [0, 1, 0], fx: 0.3 },      // the firing hand: from the right, the thumb up
  guard: { a: [0.6, 0.1, -0.79], n: [0.42, 0.9, 0], off: 0.036, t: [0, 0, 1], fx: 0.12 },      // a fore-end: from under it and the left
  slim: { a: [0.6, 0.1, -0.79], n: [0.42, 0.9, 0], off: 0.018, t: [0, 0, 1], fx: 0.12 },      // the same, half as deep: the crossbow's (held as the rest are, the hand was 2 to 4cm under it, in the air)
  front: { a: [0, 0.35, -0.94], n: [1, 0, 0], off: 0.03, t: [0, 1, 0], fx: 0.06 },      // a grip standing under its front: from the left, in a fist
  near: { a: [0.9, 0.2, -0.4], n: [0.4, 0, 0.92], off: 0.03, t: [0, 1, 0], fx: 0.06 },      // the same, right by the trigger (the minigun's): round its front, the forearm across from the left
  mag: { a: [0.3, 0, -0.95], n: [0.75, 0.66, 0], off: 0.03, t: [0, 1, 0], fx: 0.06 },      // a magazine, a pump or a cylinder, in a reload
  cup: { a: [0.3, 0.05, -0.95], n: [0.85, 0.45, 0.28], off: 0.05, t: [0, 1, 0], fx: 0.12 },      // a pistol's other hand: round the firing hand's fingers
};
for (const k in HOLD) { const h = HOLD[k]; h.n = new THREE.Vector3(...h.n).normalize(); h.a = new THREE.Vector3(...h.a); h.a.addScaledVector(h.n, -h.a.dot(h.n)).normalize(); h.t = new THREE.Vector3(...h.t); }
// where the right hand, as it's drawn, would have a gun's grip, and which way round the gun: both in the chest's frame as it's drawn
const DRAW = 0.45, _bh = new THREE.Matrix4(), _bg = new THREE.Matrix4();
function inHand(r, p, q) { const n = 'lArmR', D = r.digits && r.digits[n], F = D && D.h && D.h.frame, cb = r.bones && r.bones[r.list.indexOf(r.parts.chest)], C = HOLD.grip;
  if (!F || !cb || !r.handC) { p.set(-0.25, -0.5, 0.1); q.identity(); return; }
  handQuat(r, n, _q); _ha.set(...F.along).normalize(); _hn.set(...F.palm); _hn.addScaledVector(_ha, -_hn.dot(_ha)).normalize(); _ha.applyQuaternion(_q); _hn.applyQuaternion(_q);
  _bh.makeBasis(_ha, _hn, _ht.crossVectors(_ha, _hn)); _bg.makeBasis(C.a, C.n, _ht.crossVectors(C.a, C.n)).transpose(); q.setFromRotationMatrix(_bh.multiply(_bg));
  handPoint(r, n, r.handC[n], p).addScaledVector(_hn, C.off * r.height / 1.68); _q.copy(cb.quaternion).invert(); p.sub(cb.position).applyQuaternion(_q); q.premultiply(_q); }
// (a gun that's just come back into view, before the body's placed it: in the hand, where it'll come up from)
export function holdReady(av, gm) { const r = av.c && av.c.rag, H = av.tpHold, cb = r && r.bones && r.bones[r.list.indexOf(r.parts.chest)]; if (!H || !cb || r.mode !== 'anim' || !(r.digits && r.digits.lArmR)) return false;
  inHand(r, _hp, _qd); gm.quaternion.copy(cb.quaternion).multiply(_qd); _hp.applyQuaternion(cb.quaternion).add(cb.position); const gR = gunNode(gm, 'grip_R', _g) || _g.copy(H.grip || GRIP_R); gm.position.copy(gR).multiplyScalar(gm.scale.x || 1).applyQuaternion(gm.quaternion).negate().add(_hp); if (r.drawn) r.drawn(gm.position); return true; }
// the gun in the right hand wherever that's been drawn, on its way to where the gun's held (main.js, once the body's drawn: js/armpath.js says how far off it is)
export function holdDrawn(av) { const H = av.tpHold, r = av.c.rag, L = r.gunLag; if (!H || H.placedN !== H.n || !H.gm) return; if (H.up1) { H.gm.quaternion.copy(H.dq); H.gm.position.copy(H.dX); if (r.drawn) r.drawn(H.gm.position); }
  if (!L || L[3] !== (r.frameNo || 0)) return;
  _v.set(L[0], L[1], L[2]).applyQuaternion(r.bones[r.list.indexOf(r.parts.chest)].quaternion); if (r.group) _v.multiply(r.group.scale); H.gm.position.add(_v); }
const _ha = new THREE.Vector3(), _hn = new THREE.Vector3(), _hp = new THREE.Vector3(), _ht = new THREE.Vector3();
function turnTo(H, r, S, at, w, dt) {
  const gm = H.gm, nL = gm.userData.nodes && gm.userData.nodes.grip_L, C = S === 'R' ? HOLD.grip : !H.leftFore ? HOLD.mag : nL && nL.userData.kind === 'vgrip' && !(H.short > 0.035) ? (gm.userData.nodes.grip_R && gm.userData.nodes.grip_R.position.z - nL.position.z < 0.18 ? HOLD.near : HOLD.front) : H.kind === 'pistol' ? HOLD.cup : (gm.userData.gun === 'xbow' ? HOLD.slim : HOLD.guard), was = H['turn' + S] || (H['turn' + S] = { a: C.a.clone(), n: C.n.clone(), off: C.off });
  const k = was.gm === gm ? 1 - Math.exp(-12 * clamp(dt || 0, 0, 0.1)) : 1; was.gm = gm; was.a.lerp(C.a, k).normalize(); was.n.lerp(C.n, k); was.n.addScaledVector(was.a, -was.n.dot(was.a)).normalize(); was.off += (C.off - was.off) * k;      // (one hold to the next (a reload), not in one frame)
  const q = S === 'R' ? H.dq : gm.quaternion; _hn.copy(was.n).applyQuaternion(q); askHand(r, 'lArm' + S, w, _ha.copy(was.a).applyQuaternion(q), _hn, _hp.copy(at).addScaledVector(_hn, -was.off * r.height / 1.68), _ht.copy(C.t).applyQuaternion(q), C.fx);
}
// the hands round what they hold: closed on the grip (the gait's walk and the clips' swing leave the wrists alone)
export function holdHands(av, w, dt) {
  const r = av.c.rag, hp = r.handPose; if (!hp || w <= 0) return;
  const H = av.tpHold, dk = H ? smooth(Math.min(1, (H.de ?? 1) * 4)) : 1;      // (closing on the grip as the gun shows in the hand, not in one frame)
  for (const S of ['R', 'L']) { const p = hp['lArm' + S]; if (!p) continue; const k = S === 'R' ? w * dk : w * (H ? H.lk || 0 : 0), on = H && PATH.path ? S === 'R' ? w : w * H.on : k; if (on <= 0) continue;
    p.q.slerp(_q.identity(), on); p.curl += ((S === 'R' ? 0.92 : 0.7) - p.curl) * k; p.mid += ((S === 'R' ? 0.92 : 0.7) - p.mid) * k; p.netF = r.frameNo;
    const u = H && av.gunHold && (S === 'L' ? av.gunHold.under : fitRight(H, r)); if (S === 'R' && H) { if (u) { p.grip = H.fqR = u.dig || u.fit.q; (p.gw && p.gw.length === 5 ? p.gw : (p.gw = new Float32Array(5))).fill(k); p.open = 0; } else dropRight(H, p); }
    if (u && u.fit) askFit(r, S, u, on); else if (H && !u) turnTo(H, r, S, S === 'R' ? H.R : H.L, on, dt); }
}
// a hand fitted to the gun (underFit, fitRight): exactly where the fit has its palm, and exactly that way round, for js/joints.js to bring the arm to (till 2.31.545 that pass wasn't told,
// and brought the hand round to wherever the arm was easiest: 5 to 8cm under the gun, touching nothing)
function askFit(r, S, u, w) { const n = 'lArm' + S, D = r.digits && r.digits[n], F = D && D.h && D.h.frame, hc = r.handC && r.handC[n]; if (!F || !hc) return; _ha.set(...F.along).normalize(); _hn.set(...F.palm); _hn.addScaledVector(_ha, -_hn.dot(_ha)).normalize();
  _hp.set(hc.x - F.wrist[0], hc.y - F.wrist[1], hc.z - F.wrist[2]).applyQuaternion(u.q).add(u.wrist); askHand(r, n, w, _ha.applyQuaternion(u.q), _hn.applyQuaternion(u.q), _hp, _ht.set(0, 0, 1), -1); }
// the firing hand, as it's fitted to this gun's grip (js/sndguns.js ufitR: { fit, frame }): where its wrist is and which way round, on the gun as it's drawn. Null till the fit's made
const _fr = { fit: null, q: new THREE.Quaternion(), wrist: new THREE.Vector3() }, _f2 = new THREE.Matrix4();
function fitRight(H, r) { const D = r.digits && r.digits.lArmR, F = D && D.h && D.h.frame, x = F && H.ufitR && H.gm && Math.abs((H.gm.scale.x || 1) - 1) < 0.02 && H.ufitR(); if (!x || !x.fit) return null;
  _f2.compose(H.dX, H.dq, _fs.set(1, 1, 1)).multiply(x.frame); _f2.decompose(_fw, _uq, _fs); _f2.compose(_fw, _uq, _fs.set(1, 1, 1)).multiply(x.fit.Ti); _f2.decompose(_fw, _fr.q, _fs); _fr.wrist.set(F.wrist[0], F.wrist[1], F.wrist[2]).applyMatrix4(_f2); _fr.fit = x.fit; _fr.dig = x.dig; return _fr; }
function dropRight(H, hp) { if (H && H.fqR && hp && hp.grip === H.fqR) { hp.grip = null; hp.gw = null; } if (H) H.fqR = null; }

// the arms off the grips (the gun put away, an emote starting): from where they held it to where they'd be now, over a
// fifth of a second (they dropped in one frame, both arms 30-40cm). main.js calls it once a frame: after the arms have
// reached for the gun (held: remembered), or before an emote takes the body (so the emote comes in from them)
const ARMS = ['uArmR', 'lArmR', 'uArmL', 'lArmL'];
export function holdLetGo(av, dt, held) {
  const H = av.tpHold; if (!H) return; const P = av.c.rag.pose;
  if (!held) dropFit(av);
  if (held) { const S = H.armQ || (H.armQ = ARMS.map(() => new THREE.Quaternion())); ARMS.forEach((n, i) => S[i].copy(P[n])); H.let = 1; return; }
  if (!(H.let > 0) || !H.armQ) return;
  H.let = Math.max(0, H.let - clamp(dt || 0, 0, 0.1) / 0.2); const k = smooth(H.let);
  if (k > 0) ARMS.forEach((n, i) => P[n].slerp(H.armQ[i], k));
}
