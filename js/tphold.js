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

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qc = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _sR = new THREE.Vector3(), _sL = new THREE.Vector3(), _mid = new THREE.Vector3(), _Xa = new THREE.Vector3(), _Xc = new THREE.Vector3(), _g = new THREE.Vector3();
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _Y = new THREE.Vector3(0, 1, 0), _X = new THREE.Vector3(1, 0, 0), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3();
const _qd = new THREE.Quaternion(), _Xd = new THREE.Vector3();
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

// the mode says what's in their hands this frame. o: { gm: the gun's mesh, kind: 'rifle' | 'pistol' | 'hip' | 'one',
// run: 0..1 into the sprint carry, kick: 0..1 a shot's kick, left: the left hand's place on the gun (its own frame) or
// null for none, sw: 0..1 a gun being switched (it dips out of sight and comes back up) }
export function setHold(av, o) {
  const H = av.tpHold || (av.tpHold = { w: 0, wL: 0, n: 0, seenN: -1, aimN: -1, miss: 9, up: null, upV: 0, lS: null, lV: new THREE.Vector3(), R: new THREE.Vector3(), L: new THREE.Vector3(), placedN: -1, dw: 0, let: 0, armQ: null });
  H.gm = o.gm; H.kind = o.kind || 'rifle'; H.run = o.run || 0; H.kick = o.kick || 0; H.left = o.left || null; H.leftFore = !!o.leftFore; H.sw = o.sw || 0; H.grip = o.grip || null; H.n++;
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
  if (H.w <= 0) { H.up = null; H.pt = null; av.gunHold = null; return 0; }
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
  const blade = (H.kind === 'rifle' || H.kind === 'shoulder' ? 0.42 : H.kind === 'hip' ? 0.3 : H.kind === 'one' ? 0.18 : 0) * (1 - run), keep = 0.35 + 0.65 * run;
  _q2.identity().slerp(P.chest, keep);
  _q3.setFromAxisAngle(_Y, wrap(tw - blade)).multiply(_q.setFromAxisAngle(_X, -H.pt * 0.22 * (1 - run))).multiply(_q2);
  if (w >= 0.999) P.chest.copy(_q3); else P.chest.slerp(_q3, w);
  // the head along the aim (never turned more than 70 degrees off the chest)
  const hy = wrap(aim - r.yaw), cyw = wrap(tw - blade), hrel = clamp(wrap(hy - cyw), -1.2, 1.2), hp = clamp(H.pt, -0.7, 0.7) * (1 - 0.22 * (1 - run));
  _q3.setFromAxisAngle(_Y, cyw + hrel).multiply(_q.setFromAxisAngle(_X, -hp));
  if (w >= 0.999) P.head.copy(_q3); else P.head.slerp(_q3, w);
  return w;
}

// 2. the gun from the chest as it's posed now (fk: this frame's ragdoll.computeFK), and where the hands go on it.
// Returns { R, L, wR, wL, oR, oL } (points in the world, how much each arm's on it, which way its elbow goes) or null
export function holdPlace(av, fk, dt) {
  const H = av.tpHold; if (!H || H.w <= 0.001 || !H.gm) return null;
  if (H.gm.visible === false || !H.gm.parent) { av.gunHold = null; return null; }      // (put away, or gone (the round over): the arms let go (holdLetGo), only the chest eases back)
  const r = av.c.rag, gm = H.gm, kH = r.height / 1.68, run = smooth(H.run), list = r.list;
  const C = fk[list.indexOf(r.parts.chest)], cd = r.parts.chest.def;
  // the shoulders as posed this frame (where the arms hang from)
  _sR.copy(r.parts.uArmR.def.a).sub(cd.center).applyQuaternion(C.q).add(C.p);
  _sL.copy(r.parts.uArmL.def.a).sub(cd.center).applyQuaternion(C.q).add(C.p);
  _mid.copy(_sR).add(_sL).multiplyScalar(0.5);
  const s = gm.scale.x || 1, gR = gunNode(gm, 'grip_R', _g) || _g.copy(H.grip || GRIP_R);      // (grip: the mode's own, for a gun with no grip_R)
  // aimed: along the upper body's aim (its yaw on the spring above), the look's pitch
  const K = H.kind, pitch = H.pitch || 0;
  _qa.setFromEuler(_e.set(K === 'hip' ? pitch * 0.35 : pitch, H.up + Math.PI, 0, 'YXZ'));
  if (K === 'shoulder') {      // a launcher's tube on the right shoulder (its bore line over the joint, a little behind the grip)
    const M = gm.userData.model || {}, my = M.muzzle ? (M.muzzle.y ?? M.muzzle[1] ?? 0.05) : 0.05;
    _v.set(0.01 * kH, 0.11 * kH, 0).applyQuaternion(C.q).add(_sR);
    _Xa.set(gR.x, my, gR.z + 0.1).multiplyScalar(s).applyQuaternion(_qa).negate().add(_v);
  } else if (K === 'rifle') {      // the butt in the right shoulder's pocket (a little in from the joint, under the collarbone)
    _v.set(0.055 * kH, -0.035 * kH, 0.03 * kH).applyQuaternion(C.q).add(_sR);
    _Xa.copy(buttOf(gm)).multiplyScalar(s).applyQuaternion(_qa).negate().add(_v);
  } else {
    if (K === 'pistol') _v.set(0.015, -0.07, -0.4).multiplyScalar(kH).applyQuaternion(_qa).add(_mid);       // out in front in both hands
    else if (K === 'hip') _v.set(-0.02, -0.42, -0.14).multiplyScalar(kH).applyQuaternion(_qa).add(_sR);    // low at the hip, braced
    else _v.set(-0.07, -0.05, -0.44).multiplyScalar(kH).applyQuaternion(_qa).add(_sR);                   // one hand, out in front
    _Xa.copy(gR).multiplyScalar(s).applyQuaternion(_qa).negate().add(_v);
  }
  // the sprint carry: across the body, the muzzle down to the left, held where the chest is (it runs with it)
  // (a pistol: low in the right hand by the thigh, the muzzle down and ahead, the left arm free to swing)
  const one = K === 'pistol' || K === 'one';
  if (run > 0.001) {
    lowQ(C.q, one, _qc);
    if (one) _v.set(-0.04, -0.5, 0.13).multiplyScalar(kH).applyQuaternion(C.q).add(_sR);
    else _v.set(-0.1, -0.31, 0.25).multiplyScalar(kH).applyQuaternion(C.q).add(_mid);
    _Xc.copy(gR).multiplyScalar(s).applyQuaternion(_qc).negate().add(_v);
    _Xa.lerp(_Xc, run); _qa.slerp(_qc, run);
  }
  // a shot's kick (about the grip: the muzzle up, the gun back), a switch (dipped out of sight and back up)
  const kick = H.kick || 0, dip = smooth(H.sw || 0) * 1.1;
  if (kick > 0 || dip > 0) { _v.copy(gR).multiplyScalar(s).applyQuaternion(_qa).add(_Xa);      // (the grip, where it is)
    _qa.multiply(_q.setFromAxisAngle(_X, kick * 0.25 - dip)); _Xa.copy(gR).multiplyScalar(s).applyQuaternion(_qa).negate().add(_v); _Xa.add(_v2.set(0, 0, kick * 0.04).applyQuaternion(_qa)); }
  // brought up from where the right hand hangs, when it's new in their hands (their first frame with it, or after an emote,
  // getting up, a plant): it shows in the hand where the hand is, then comes up to the hold in 0.4s, the
  // left hand going on as it comes. The arm used to jump onto the grip in one frame, 40cm at the shoulder
  if (H.placedN !== H.n - 1) { H.dw = 0;      // (where the right palm was drawn last frame, in the chest's frame as drawn then)
    const ld = r.parts.lArmR.def, len = ld.a.distanceTo(ld.b), L2 = Math.max(0.12, len - 0.085 * kH);
    r.animPos('lArmR', _v4); r.animQuat('lArmR', _q); _v4.add(_v.copy(ld.b).sub(ld.a).multiplyScalar(L2 / len).add(ld.a).sub(ld.center).applyQuaternion(_q));
    r.animPos('chest', _v); r.animQuat('chest', _q); H.p0 = (H.p0 || new THREE.Vector3()).copy(_v4).sub(_v).applyQuaternion(_q.invert()); }
  H.dw = Math.min(1, H.dw + clamp(dt || 0, 0, 0.1) / 0.4); const de = smooth(H.dw);
  if (de < 1 && H.p0) { lowQ(C.q, true, _qd); _v4.copy(H.p0).applyQuaternion(C.q).add(C.p);
    _Xd.copy(gR).multiplyScalar(s).applyQuaternion(_qd).negate().add(_v4);
    _Xa.lerp(_Xd, 1 - de); _qa.slerp(_qd, 1 - de); }
  H.de = de;
  // the gun where the body has it (drawn: a body drawn bigger has its hands further out, the gun goes with them)
  gm.quaternion.copy(_qa); gm.position.copy(_Xa); if (r.drawn) r.drawn(gm.position); H.placedN = H.n;
  // where the hands go: the right on the grip; the left on the front (or wherever the reload has it), eased in the
  // gun's own frame (a reload's steps are joined up, never a jump, and never behind the gun)
  H.R.copy(gR).multiplyScalar(s).applyQuaternion(_qa).add(_Xa);
  let left = H.left; if (left && H.leftFore) { const nL = gunNode(gm, 'grip_L', _v2); if (nL) left = nL; }      // (its own grip_L when it names one)
  if (left) { if (!H.lS || H.wL <= 0.001) { H.lS = (H.lS || new THREE.Vector3()).copy(left); H.lV.set(0, 0, 0); }
    else for (const a of AX) { const c = crit(H.lS[a], H.lV[a], left[a], 24, clamp(dt || 0, 0, 0.1)); H.lS[a] = c.x; H.lV[a] = c.v; } }
  H.wL = clamp(H.wL + (left ? 1 : -1) * clamp(dt || 0, 0, 0.1) / 0.18, 0, 1);
  if (H.wL > 0 && H.lS) { H.L.copy(H.lS).multiplyScalar(s).applyQuaternion(_qa).add(_Xa);
    // (resting on the front: slid back along it, towards the grip, to where this arm reaches. A shorter body's left hand
    // was 12cm short of a sniper's fore-end (Chloe), the arm out straight with the hand in the air, 2.31.348)
    if (H.leftFore && K !== 'one') { const U = r.parts.uArmL.def, Lw = r.parts.lArmL.def, R = (U.a.distanceTo(U.b) + Math.max(0.12, Lw.a.distanceTo(Lw.b) - 0.085 * kH)) * 0.96;
      _v.copy(H.L).sub(_sL); const d2 = _v.lengthSq();
      if (d2 > R * R) { _v2.set(0, 0, 1).applyQuaternion(_qa); const bd = _v.dot(_v2), disc = bd * bd - d2 + R * R;
        const tMax = Math.max(0, (gR.z - H.lS.z) * s - 0.1 * kH), t = clamp(disc >= 0 ? -bd - Math.sqrt(disc) : -bd, 0, tMax);
        H.L.addScaledVector(_v2, t); } } }
  H.lk = smooth(H.wL) * de * (one ? 1 - run : 1);
  const out = { R: H.R, L: H.wL > 0 && H.lS ? H.L : null, wR: 1, wL: H.lk, oR: K === 'pistol' ? 0.35 : 0.75, oL: K === 'rifle' ? 0.25 : 0.45 };
  av.gunHold = { R: H.R, L: out.L };      // (as before: where the hands go)
  return out;
}

// the hands round what they hold: closed on the grip (the gait's walk and the clips' swing leave the wrists alone)
export function holdHands(av, w) {
  const r = av.c.rag, hp = r.handPose; if (!hp || w <= 0) return;
  const H = av.tpHold, dk = H ? smooth(Math.min(1, (H.de ?? 1) * 4)) : 1;      // (closing on the grip as the gun shows in the hand, not in one frame)
  for (const S of ['R', 'L']) { const p = hp['lArm' + S]; if (!p) continue; const k = S === 'R' ? w * dk : w * (H ? H.lk || 0 : 0); if (k <= 0) continue;
    p.q.slerp(_q.identity(), k); p.curl += ((S === 'R' ? 0.92 : 0.7) - p.curl) * k; p.mid += ((S === 'R' ? 0.92 : 0.7) - p.mid) * k; p.netF = r.frameNo; }
}

// the arms off the grips (the gun put away, an emote starting): from where they held it to where they'd be now, over a
// fifth of a second (they dropped in one frame, both arms 30-40cm). main.js calls it once a frame: after the arms have
// reached for the gun (held: remembered), or before an emote takes the body (so the emote comes in from them)
const ARMS = ['uArmR', 'lArmR', 'uArmL', 'lArmL'];
export function holdLetGo(av, dt, held) {
  const H = av.tpHold; if (!H) return; const P = av.c.rag.pose;
  if (held) { const S = H.armQ || (H.armQ = ARMS.map(() => new THREE.Quaternion())); ARMS.forEach((n, i) => S[i].copy(P[n])); H.let = 1; return; }
  if (!(H.let > 0) || !H.armQ) return;
  H.let = Math.max(0, H.let - clamp(dt || 0, 0, 0.1) / 0.2); const k = smooth(H.let);
  if (k > 0) ARMS.forEach((n, i) => P[n].slerp(H.armQ[i], k));
}
