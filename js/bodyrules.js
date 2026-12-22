// THE BODY'S RULES (the owner, 2026-12-16: permanent, for every character; Tommy in layers first, rs_tommylayers).
// Run on the pose after everything has made it (js/tommyanim.js animPost, after the arms are kept off the torso), in
// the body's own frame, so they hold for every animation and emote alike:
//   a. RIGID LIMBS: the limbs are the ragdoll's rigid parts (bending only at the joints, never stretched or scaled);
//      the skin's 885 bones are turns and moves blended as dual quaternions (rig.js), so nothing scales or shears.
//      The forearm's twist: a forearm can roll at most TWIST either way from its upper arm (a real forearm turns about
//      80-90 degrees each way; past that the skin round the wrist wrings like a sweet wrapper), and the rig spreads
//      that roll along the forearm's skin bones (rig.js limbRigid), so the wrist never wrings on its own.
//   b. NO PART THROUGH ANOTHER: the torso is the shape of his own body (tommyanim.js torsoProfile, measured from the
//      BODY layer's skin, plus room for the clothes); here the head is a sphere and each forearm (with its hand) a
//      capsule: an arm that would go into his head, or a forearm into the other one (arms crossed), is turned out at
//      the shoulder, just far enough, keeping the elbow's bend.
//   c. JOINT LIMITS: an elbow bends one way only (forward, 0 to FLEX), never back past straight; the forearm's roll
//      as in a. (The knees are gait.js's two-bone reach, which only ever bends them forward; limp, the ragdoll's own
//      joints hold the same limits, ragdoll.js partDefs.)
//   d. the clothes stay on top: js/layers.js (the cloth kept out of the arms and in its order).
// `bodyCheck` measures how far a pose breaks them (tests/bodyrules.test.mjs audits every Tommy animation and emote).
import * as THREE from 'three';
import { torsoProfile, torsoDepth } from './tommyanim.js';

const FLEX = 150 * Math.PI / 180, HYPER = 4 * Math.PI / 180, TWIST = 95 * Math.PI / 180, SIDE = 35 * Math.PI / 180, WRIST = 60 * Math.PI / 180, ROLL_FROM = 20 * Math.PI / 180;
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _qp = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _f = new THREE.Vector3(), _n = new THREE.Vector3();
const _Cp = new THREE.Vector3(), _Cc = new THREE.Vector3(), _Hc = new THREE.Vector3(), _bd = new THREE.Vector3();
const J = { L: { S: new THREE.Vector3(), E: new THREE.Vector3(), H: new THREE.Vector3() }, R: { S: new THREE.Vector3(), E: new THREE.Vector3(), H: new THREE.Vector3() } };
const Z = new THREE.Vector3(0, 0, 1);

// the trunk's frames and the arms' joints as posed (body frame): shoulder S, elbow E, wrist H; the head's middle _Hc
function joints(rag) {
  const D = rag.parts, P = rag.pose, pe = D.pelvis.def, ch = D.chest.def, hd = D.head && D.head.def;
  _qp.copy(P.pelvis); _Cp.copy(pe.center).sub(pe.a).applyQuaternion(_qp);
  _qc.copy(P.chest); _Cc.copy(ch.a).sub(pe.center).applyQuaternion(_qp).add(_Cp).add(_a.copy(ch.center).sub(ch.a).applyQuaternion(_qc));
  for (const S of ['L', 'R']) { const u = D['uArm' + S].def, l = D['lArm' + S].def, j = J[S];
    rag.shoulderA(u, _qc, P['uArm' + S], j.S).sub(ch.center).applyQuaternion(_qc).add(_Cc); j.E.copy(u.b).sub(u.a).applyQuaternion(P['uArm' + S]).add(j.S); j.H.copy(l.b).sub(l.a).applyQuaternion(P['lArm' + S]).add(j.E); }
  if (hd) _Hc.copy(hd.a).sub(ch.center).applyQuaternion(_qc).add(_Cc).add(_a.copy(hd.center).sub(hd.a).applyQuaternion(P.head));
}
// the upper arm's own front and side (bind frame): front = forward square to the arm, side = across it
const _fwd = new THREE.Vector3(), _side = new THREE.Vector3();
function armFrame(ax) { _fwd.copy(Z).addScaledVector(ax, -ax.z).normalize(); _side.crossVectors(ax, _fwd); }
// the elbow in its upper arm's own frame: the forearm's way (bind frame of the upper arm: along it, and forward = +z)
function elbowLocal(rag, S, out) {
  const D = rag.parts, P = rag.pose; _qi.copy(P['uArm' + S]).invert();
  return out.copy(D['lArm' + S].def.dir).applyQuaternion(P['lArm' + S]).applyQuaternion(_qi);
}
// the forearm's roll against the upper arm, about the forearm's own line (radians, signed)
function twistOf(rag, S) {
  const D = rag.parts, P = rag.pose; _q.copy(P['uArm' + S]).invert().multiply(P['lArm' + S]);      // (the forearm's turn in the upper arm's frame, from the bind)
  // (its swing takes the bind's line to where the forearm points; what's left is the roll about the bind's line)
  const d = D['lArm' + S].def.dir; _f.copy(d).applyQuaternion(_q); _q2.setFromUnitVectors(d, _f).invert().multiply(_q);
  // (the short way round: a roll of 223 degrees is one of -137, and was 'held' to +95 the long way, the hand turned
  // right over: his left hand palm up under a gun, 2.31.441)
  const t = 2 * Math.atan2(_q2.x * d.x + _q2.y * d.y + _q2.z * d.z, _q2.w); return t > Math.PI ? t - 2 * Math.PI : t < -Math.PI ? t + 2 * Math.PI : t;
}
// the hand's roll at the wrist about the forearm's own line (its turn in the forearm's bind frame)
function handTwist(rag, S, q) { const d = rag.parts['lArm' + S].def.dir; return 2 * Math.atan2(q.x * d.x + q.y * d.y + q.z * d.z, q.w); }
// turn an arm out about its shoulder so a point at `p` moves `depth` along `n` (the elbow's bend kept)
function turnOut(rag, S, p, n, depth) {
  const j = J[S]; _d.copy(p).sub(j.S); const l = _d.length(); if (l < 0.05) return;
  _a.crossVectors(_d, n); if (_a.lengthSq() < 1e-10) return; _a.normalize();
  _q2.setFromAxisAngle(_a, Math.atan2(depth, l)); rag.pose['uArm' + S].premultiply(_q2); rag.pose['lArm' + S].premultiply(_q2);
}
// closest points of two segments
function segSeg(p1, q1, p2, q2, c1, c2) {
  const d1 = _a.copy(q1).sub(p1), d2 = _b.copy(q2).sub(p2), r = _c.copy(p1).sub(p2), a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r);
  let s, t; const c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
  s = den > 1e-9 ? THREE.MathUtils.clamp((b * f - c * e) / den, 0, 1) : 0; t = (b * s + f) / e;
  if (t < 0) { t = 0; s = THREE.MathUtils.clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = THREE.MathUtils.clamp((b - c) / a, 0, 1); }
  c1.copy(p1).addScaledVector(d1, s); c2.copy(p2).addScaledVector(d2, t); return c1.distanceTo(c2);
}
const _c1 = new THREE.Vector3(), _c2 = new THREE.Vector3(), _hp = new THREE.Vector3();
function headR(rag) { const h = rag.parts.head && rag.parts.head.def; return (h && h.sphere ? h.sphere : 0.12) * 0.82; }
const HAND = 0.09, PTS = [[0.5, 'u'], [0.75, 'u'], [1, 'u'], [0.3, 'f'], [0.6, 'f'], [0.85, 'f'], [1, 'h']];      // (the hand past the wrist, along the forearm)
function handTip(S, out) { const j = J[S]; return out.copy(j.H).sub(j.E).normalize().multiplyScalar(HAND).add(j.H); }

// enforce the rules on the pose (in place)
export function bodyRules(rag) {
  const prof = torsoProfile(rag); if (!prof) return; const P = rag.pose, D = rag.parts;
  for (const S of ['L', 'R']) {
    if (rag.partHide && (rag.partHide['uArm' + S] || rag.partHide['lArm' + S])) continue;
    // c. the elbow is a hinge: it bends to the front of the arm. A bent arm whose upper arm is rolled so the bend
    // comes out to the side or the back (the clips and emotes only aim the limbs) has its upper arm rolled about its
    // own line until the bend is within SIDE of its front: the elbow and the hand stay exactly where they were
    let fl = elbowLocal(rag, S, _f); const ax = D['uArm' + S].def.dir; armFrame(ax);
    { const bend = Math.acos(THREE.MathUtils.clamp(fl.dot(ax), -1, 1)), phi = Math.atan2(fl.dot(_side), fl.dot(_fwd));
      if (bend > ROLL_FROM && Math.abs(phi) > SIDE) { const want = phi - Math.sign(phi) * SIDE, wa = _c.copy(ax).applyQuaternion(P['uArm' + S]);
        for (const sg of [1, -1]) { _q.copy(P['uArm' + S]); P['uArm' + S].premultiply(_q2.setFromAxisAngle(wa, sg * want)); const f2 = elbowLocal(rag, S, _b);
          if (Math.abs(Math.atan2(f2.dot(_side), f2.dot(_fwd))) < Math.abs(phi) - 0.01) break; P['uArm' + S].copy(_q); } }
      fl = elbowLocal(rag, S, _f); }
    // and never back past straight, nor past FLEX; the forearm's roll within TWIST
    const along = fl.dot(ax), fw = fl.dot(_fwd), sd = fl.dot(_side), hyper = Math.atan2(-fw, along) > HYPER;
    if (hyper || along < Math.cos(FLEX)) {
      if (hyper) { const fw2 = -Math.tan(HYPER) * Math.max(along, 0.05); _n.copy(ax).multiplyScalar(along).addScaledVector(_fwd, fw2).addScaledVector(_side, sd).normalize(); } else _n.copy(fl);
      if (_n.dot(ax) < Math.cos(FLEX)) { const perp = _b.copy(_n).addScaledVector(ax, -_n.dot(ax)); if (perp.lengthSq() < 1e-8) perp.copy(_fwd); perp.normalize(); _n.copy(ax).multiplyScalar(Math.cos(FLEX)).addScaledVector(perp, Math.sin(FLEX)); }
      _q.setFromUnitVectors(fl, _n.normalize()); _q2.copy(P['uArm' + S]).multiply(_q).multiply(_qi.copy(P['uArm' + S]).invert()); P['lArm' + S].premultiply(_q2); }
    const tw = twistOf(rag, S);
    if (Math.abs(tw) > TWIST) { const fix = (Math.sign(tw) * TWIST - tw), d = _f.copy(D['lArm' + S].def.dir).applyQuaternion(P['lArm' + S]); P['lArm' + S].premultiply(_q2.setFromAxisAngle(d, fix)); }
  }
  // (the hand's own turn at the wrist, rag.handPose: a wrist doesn't roll (that's the forearm), so its roll about the
  // forearm's line is held within WRIST; past it the skin round the wrist wrung)
  if (rag.handPose) for (const S of ['L', 'R']) { const hp = rag.handPose['lArm' + S]; if (!hp || !hp.q) continue; const tw = handTwist(rag, S, hp.q);
    if (Math.abs(tw) > WRIST) hp.q.multiply(_q2.setFromAxisAngle(D['lArm' + S].def.dir, -(tw - Math.sign(tw) * WRIST))); }
  joints(rag);
  // b. the head: an upper arm, forearm or hand inside its sphere is turned out of it
  const hr = headR(rag);
  if (rag.parts.head) for (const S of ['L', 'R']) for (let it = 0; it < 3; it++) { joints(rag); const j = J[S]; let best = 0, bp = null;
    for (const [t, k] of PTS) { if (k === 'u') _hp.copy(j.S).lerp(j.E, t); else _hp.copy(j.E).lerp(j.H, t); const d = hr + (k === 'u' ? prof.ru : k === 'f' ? prof.rf : prof.rh) - _hp.distanceTo(_Hc); if (d > best) { best = d; bp = _c1.copy(_hp); } }
    handTip(S, _hp); { const d = hr + prof.rh - _hp.distanceTo(_Hc); if (d > best) { best = d; bp = _c1.copy(_hp); } }
    if (!bp || best < 0.004) break; _n.copy(bp).sub(_Hc).normalize(); turnOut(rag, S, bp, _n, best); }
  // b. the forearms (and hands) past each other: each turned out half the overlap
  // (not while both hands hold the one thing (a gun in both: rag.armPin, main.js pinArm): they're meant to be together,
  // and turned apart the left hand hung 4-5cm under the gun)
  const pn = rag.armPin, fN = rag.frameNo || 0, both = !!(pn && pn.L && pn.R && fN - pn.L.f <= 1 && fN - pn.R.f <= 1);
  for (let it = 0; it < (both ? 0 : 3); it++) { joints(rag); handTip('L', _b); const tL = _b.clone(); handTip('R', _b); const tR = _b.clone();
    const d = segSeg(J.L.E, tL, J.R.E, tR, _c1, _c2), want = 2 * prof.rf + 0.01;
    if (d >= want - 0.002) break; _n.copy(_c1).sub(_c2); if (_n.lengthSq() < 1e-10) _n.set(0, 0, 1); _n.normalize();
    const p1 = _c1.clone(), p2 = _c2.clone(), dep = (want - d) / 2;
    turnOut(rag, 'L', p1, _n, dep); joints(rag); turnOut(rag, 'R', p2, _n.negate(), dep); }
  // (every turn it made, unit length again: a turn grown or shrunk by rounding stretches the skin it drives)
  for (const S of ['L', 'R']) { P['uArm' + S].normalize(); P['lArm' + S].normalize(); const hp = rag.handPose && rag.handPose['lArm' + S]; if (hp && hp.q) hp.q.normalize(); }
}

// how far a pose breaks the rules (for tests): the deepest an arm goes into the torso / head (m), the forearms'
// overlap (m), the elbow bent back past straight (degrees), past FLEX (degrees), the forearm's roll (degrees)
const toBindT = (rag, x, out) => { const D = rag.parts, ch = D.chest.def, pe = D.pelvis.def;
  out.copy(x).sub(_Cc).applyQuaternion(_q.copy(_qc).invert()).add(ch.center);
  if (out.y < ch.a.y + 0.01) out.copy(x).applyQuaternion(_q.copy(_qp).invert()).add(pe.a); return out; };
export function bodyCheck(rag) {
  const prof = torsoProfile(rag); if (!prof) return null; const D = rag.parts; joints(rag);
  const out = { torso: 0, head: 0, cross: 0, hyper: 0, side: 0, flex: 0, twist: 0, wrist: 0 }, hr = headR(rag), room = rag.armRoom && (rag.frameNo || 0) - rag.armRoom.f <= 1 ? rag.armRoom : null;
  for (const S of ['L', 'R']) { const j = J[S];
    for (const [t, k] of PTS) {
      if (k === 'u') _hp.copy(j.S).lerp(j.E, t); else _hp.copy(j.E).lerp(j.H, t);
      const rad = (k === 'u' ? prof.ru : k === 'f' ? prof.rf : prof.rh); if (_hp.distanceToSquared(j.S) < prof.pit2) continue;
      // (the torso here without the clothes' room: a point into his own body, not into his shirt)
      // (less what an emote keyed against his own body has allowed its arms this frame: tommyanim.js clearArms, rag.armRoom)
      const o = torsoDepth(prof, ...toBindT(rag, _hp, _bd).toArray(), rad - (room ? (k === 'u' ? room.u : room.l) || 0 : 0)); out.torso = Math.max(out.torso, o.d);
      if (D.head) out.head = Math.max(out.head, hr + rad - _hp.distanceTo(_Hc)); }
    handTip(S, _hp); if (D.head) out.head = Math.max(out.head, hr + prof.rh - _hp.distanceTo(_Hc));
    const fl = elbowLocal(rag, S, _f), ax = D['uArm' + S].def.dir, ang = Math.acos(THREE.MathUtils.clamp(fl.dot(ax), -1, 1));
    // (back past straight: how far the forearm points behind the arm's front; to the side: how far round from the front
    // a bent elbow's bend has come)
    armFrame(ax); out.hyper = Math.max(out.hyper, Math.atan2(-fl.dot(_fwd), fl.dot(ax)) * 57.3); out.flex = Math.max(out.flex, ang * 57.3 - FLEX * 57.3);
    if (ang > ROLL_FROM) out.side = Math.max(out.side, Math.abs(Math.atan2(fl.dot(_side), fl.dot(_fwd))) * 57.3 - SIDE * 57.3);
    out.twist = Math.max(out.twist, Math.abs(twistOf(rag, S)) * 57.3); const hp = rag.handPose && rag.handPose['lArm' + S]; if (hp && hp.q) out.wrist = Math.max(out.wrist, Math.abs(handTwist(rag, S, hp.q)) * 57.3); }
  { handTip('L', _b); const tL = _b.clone(); handTip('R', _b); const d = segSeg(J.L.E, tL, J.R.E, _b.clone(), _c1, _c2); out.cross = Math.max(0, 2 * prof.rf - d); }
  out.head = Math.max(0, out.head);
  for (const k in out) out[k] = +out[k].toFixed(k === 'torso' || k === 'head' || k === 'cross' ? 4 : 1);
  return out;
}
// test poses (developer use and the proof pictures): arms crossed, hands on hips; held while rag.posePreset is set
export function posePreset(rag, name) {
  const s = (S) => S === 'L' ? 1 : -1;
  for (const S of ['L', 'R']) { const k = s(S);
    if (name === 'crossed') { rag.aim('uArm' + S, k * 0.25, -0.75, 0.6); rag.aim('lArm' + S, -k * 0.95, 0.08, 0.25); }
    if (name === 'hips') { rag.aim('uArm' + S, k * 0.75, -0.55, -0.35); rag.aim('lArm' + S, -k * 0.55, -0.75, 0.3); }
    if (name === 'swing') { rag.aim('uArm' + S, k * 0.12, -0.6, k * 0.8); rag.aim('lArm' + S, k * 0.05, 0.15, k * 1); }
  }
}
