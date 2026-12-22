// EMOTE KIT, group C (Ian, Noah, Harry, Alfie, Connor): small tools their emotes share.
//   - a prop held in the JOINTED hand (emotes.js gestures() swaps one in for any hand shape but 'open'): the hand's
//     frame worked out exactly as gestures() places it, and the prop put there after the body has moved this frame
//     (the emote player's post jobs), so it never trails the hand and never slides about in the fingers - hold()
//   - a forearm turned about its own length so the palm (and anything on it) faces a given way - palmTo()
//   - finger curls for the jointed hand round group C's props
//   - an arm reached from where the shoulder WILL be this frame (the chest's turn, the whole body spun round to face
//     something, the hips dropped: ragdoll.js computeFK worked through with the pose set so far) - fk(), armTo()
//   - a hand put so a point of what it holds lands on a spot, turned a given way - gripTo(); round a stick (a rod, a
//     spatula, a scarf's end) with the wrist hardly bent - stickHand(); the stick's own turn in that hand - STICK_R
import * as THREE from 'three';
import { handFrame as handFrameOwn } from '../anatomy.js';
import { floorAt } from './space.js';

const Y = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler();
const kH = (em) => em.c.rag.height / 1.68;

// a job for after the body has moved this frame (before it's drawn)
// the floor under him (a stage, a step, the decking: most places it's 0): what an emote puts on the ground goes on this
export const floorY = (em) => floorAt(em.c.rag.root.x, em.c.rag.root.z);
export function late(em, f) { (em.post || (em.post = [])).push(f); }

// the jointed hand's frame as gestures() places it: the wrist (wr), the fingers' way (along: the hand's -z), the back
// of the hand (back: +y, so the palm is -y), across the knuckles (x: the left hand's thumb on +x, the right's on -x)
export function handFrame(em, S, F = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }) {
  const r = em.c.rag, name = 'lArm' + S, o = em.out || {}, ax = r.handAxes && r.handAxes[name];
  if (!em.warm && handFrameOwn(r, name, F)) return F;      // (his own hand as it is now, posed by gestures(): js/anatomy.js)
  r.wrist(name, F.wr, F.along);
  if (o.along && o.along[S]) F.along.set(...o.along[S]).normalize().applyAxisAngle(Y, r.yaw);
  if (o.back && o.back[S]) F.back.set(...o.back[S]).applyAxisAngle(Y, r.yaw);
  else if (ax) F.back.copy(ax.palm).negate().applyQuaternion(r.partQuat(name, _q)); else F.back.set(0, 1, 0);
  const z = F.along.clone().negate().normalize(), y = F.back.clone().addScaledVector(z, -F.back.dot(z)); if (y.lengthSq() < 1e-6) y.set(0, 1, 0).addScaledVector(z, -z.y); y.normalize();
  F.x.crossVectors(y, z); F.back.copy(y); F.along.copy(z).negate();
  F.q.setFromRotationMatrix(_m.makeBasis(F.x, y, z)); F.s = kH(em) * 1.02; return F;
}

// hold a prop in a hand: its middle at `at` ([x, y, z] in the hand's frame, metres for a 1.68m body: -y is out of the
// palm, -z along the fingers), turned by `rot` (Euler, the hand's frame). `then(p)` runs once it's been put there
// (where it is when it's let go, say). Call it every frame it's held. p.userData.hold says which hand and where (tests).
const _hf = { L: null, R: null };
export function hold(em, p, S, at, rot = null, then = null) {
  p.userData.hold = { S, at, rot };
  late(em, () => { if (!p.parent) return; const F = handFrame(em, S, _hf[S] || (_hf[S] = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }));
    p.quaternion.copy(F.q); if (rot) p.quaternion.multiply(_q.setFromEuler(_e.set(rot[0], rot[1], rot[2])));
    p.position.set(at[0], at[1], at[2]).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); p.scale.setScalar(kH(em));
    if (then) then(p); });
}
// let go of it (it stays where it was put last)
export function release(p) { if (p && p.userData) p.userData.hold = null; }

// the Euler (as an array) that turns a prop's own x, y, z onto these three directions (the hand's frame)
export const basis = (X, Yv, Z) => _e.setFromRotationMatrix(_m.makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...Yv), new THREE.Vector3(...Z))).toArray().slice(0, 3);

// a forearm (already aimed) turned about its own length so its palm faces `want` (the body's own frame: +x his left,
// +z ahead). The hand is the forearm part's own end, so it turns with it (and the jointed hand, and what's held in it)
export function palmTo(r, S, want) {
  const nm = 'lArm' + S, ax = r.handAxes && r.handAxes[nm], part = r.parts[nm], q = r.pose[nm]; if (!ax || !part || !q) return;
  const d = part.def.dir, v = d.clone().applyQuaternion(q), p = ax.palm.clone().applyQuaternion(q), w = want.clone();
  w.addScaledVector(v, -w.dot(v)); p.addScaledVector(v, -p.dot(v)); if (w.lengthSq() < 1e-8 || p.lengthSq() < 1e-8) return;
  w.normalize(); p.normalize();
  q.multiply(new THREE.Quaternion().setFromAxisAngle(d, Math.atan2(new THREE.Vector3().crossVectors(p, w).dot(v), p.dot(w))));
}

// finger curls (emotes.js gestures(): out.hand.L / .R can be one of these) for things group C's people hold
export const CURL = {
  flat: { thumb: 0.12, index: 0.03, middle: 0.03, ring: 0.05, pinky: 0.08 },        // a phone lying on the palm
  ball: { thumb: 0.22, index: 0.3, middle: 0.33, ring: 0.37, pinky: 0.42 },          // spread over a big ball (17cm across)
  rod: { thumb: 0.7, index: 0.84, middle: 0.88, ring: 0.9, pinky: 0.92 },            // round a rod, a handle, a spatula (2-3cm)
  pen: { thumb: 0.55, index: 0.6, middle: 0.75, ring: 0.85, pinky: 0.9 },            // a pen
};

// ======================================================================= REACHING, EXACTLY
// where a point of a part (the model's own bind-pose metres: def.a, def.b...) will be once the body moves this frame:
// ragdoll.js computeFK with the pose as the emote has set it so far, `spin` (the whole body turned round by the emote's
// out.spin, times its weight) and `bob` (out.bob times its weight) added
const _fy = new THREE.Quaternion(), _fs = new THREE.Quaternion(), _fq = new THREE.Quaternion(), _fn = new THREE.Quaternion(), _fp = new THREE.Vector3(), _fj = new THREE.Vector3(), _fb = new THREE.Vector3();
const _chain = [];
export function fk(em, name, pt, spin = 0, bob = 0, out = new THREE.Vector3()) {
  const r = em.c.rag; _chain.length = 0; for (let d = r.parts[name].def; d; d = d.parent ? r.parts[d.parent].def : null) _chain.push(d);
  _fy.setFromAxisAngle(Y, r.yaw); _fs.setFromAxisAngle(Y, r.yaw + spin);
  _fb.set(r.root.x, 0.02 + (r.bob || 0) + bob + floorAt(r.root.x, r.root.z), r.root.z);
  if (r.shiftZ) { _fb.x += Math.sin(r.yaw) * r.shiftZ; _fb.z += Math.cos(r.yaw) * r.shiftZ; }
  if (r.swayX) { _fb.x += Math.cos(r.yaw) * r.swayX; _fb.z -= Math.sin(r.yaw) * r.swayX; }
  let pd = null;
  for (let i = _chain.length - 1; i >= 0; i--) { const d = _chain[i]; _fn.copy(_fs).multiply(r.pose[d.name]);
    if (!pd) _fj.copy(d.a).applyQuaternion(_fy).add(_fb); else r.shoulderA(d, r.pose.chest, r.pose[d.name], _fj).sub(pd.center).applyQuaternion(_fq).add(_fp);
    _fp.copy(d.center).sub(d.a).applyQuaternion(_fn).add(_fj); _fq.copy(_fn); pd = d; }
  return out.copy(pt).sub(pd.center).applyQuaternion(_fq).add(_fp);
}
// the wrist on W (world), the elbow out towards `pole` (world): both arm parts aimed (from the shoulder as fk() puts it).
// Returns the forearm's way (world)
const _a1 = new THREE.Vector3(), _a2 = new THREE.Vector3(), _a3 = new THREE.Vector3(), _a4 = new THREE.Vector3(), _a5 = new THREE.Vector3();
export function armTo(em, S, W, pole, spin = 0, bob = 0, fore = new THREE.Vector3(), sh0 = null, n = 0) {
  const r = em.c.rag, U = r.parts['uArm' + S], Lw = r.parts['lArm' + S]; if (!U || !Lw) return fore.set(0, -1, 0);
  const sh = sh0 || fk(em, 'uArm' + S, U.def.a, spin, bob, _a1);
  const L1 = U.def.a.distanceTo(U.def.b), L2 = Math.max(0.12, Lw.def.a.distanceTo(Lw.def.b) - (r.handLen || 0.165 * r.height / 1.68));
  const to = _a2.copy(W).sub(sh), D = THREE.MathUtils.clamp(to.length(), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.004), dir = to.normalize();
  const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const perp = _a3.copy(pole).addScaledVector(dir, -pole.dot(dir)); if (perp.lengthSq() < 1e-8) perp.set(0, -1, 0).addScaledVector(dir, dir.y); perp.normalize();
  const E = _a4.copy(sh).addScaledVector(dir, a).addScaledVector(perp, h);
  // (the shoulder moves with the arm (ragdoll.js girdle): reached for again from where this arm would have it)
  if (n < 4 && r.girdle) { const cp = fk(em, 'chest', r.parts.chest.def.center, spin, bob, _a5); if (r.shoulderMoved(S, cp, _fq, sh, E)) return armTo(em, S, W, pole, spin, bob, fore, sh, n + 1); }
  const Wp = _a5.copy(sh).addScaledVector(dir, D);
  const iy = -(r.yaw + spin);
  fore.copy(Wp).sub(E).normalize();
  const du = E.sub(sh).applyAxisAngle(Y, iy).normalize(), dl = Wp.copy(fore).applyAxisAngle(Y, iy);
  r.aim('uArm' + S, du.x, du.y, du.z); r.aim('lArm' + S, dl.x, dl.y, dl.z);
  return fore;
}
// the jointed hand's frame for fingers pointing `along` and the back of the hand facing `back` (world), as gestures()
// and handFrame() build it
const _h1 = new THREE.Vector3(), _h2 = new THREE.Vector3(), _h3 = new THREE.Vector3();
export function handQ(along, back, q = new THREE.Quaternion()) {
  const z = _h1.copy(along).normalize().negate(), y = _h2.copy(back).addScaledVector(z, -back.dot(z)); if (y.lengthSq() < 1e-8) y.set(0, 1, 0).addScaledVector(z, -z.y); y.normalize();
  return q.setFromRotationMatrix(_m.makeBasis(_h3.crossVectors(y, z), y, z));
}
// a world direction in the body's own frame (out.along / out.back are given that way: gestures() turns them by its yaw)
export const toBody = (em, v) => { const a = -em.c.rag.yaw, c = Math.cos(a), s = Math.sin(a); return [v.x * c + v.z * s, v.y, -v.x * s + v.z * c]; };
// a hand closed round a stick pointing `a` (world), its thumb towards the stick's far end: the knuckles along the stick,
// the fingers as near the forearm's own way `f` as they can be (the wrist hardly bent), the back of the hand outside
export function stickHand(S, a, f, along = new THREE.Vector3(), back = new THREE.Vector3()) {
  along.copy(f).addScaledVector(a, -f.dot(a)); if (along.lengthSq() < 1e-6) along.set(0, -1, 0).addScaledVector(a, a.y); if (along.lengthSq() < 1e-6) along.set(1, 0, 0); along.normalize();
  if (S === 'R') back.crossVectors(along, a); else back.crossVectors(a, along);
  return back.normalize(), along;
}
// a stick's own frame in that hand (its +y along the stick to the far end, -z the side the fingers close round, +x the
// back of the hand): the right hand's frame turned a quarter about its z (the left's the other way)
export const STICK_R = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2), STICK_L = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2);
// put a hand so the point `at` of what it holds (the hand's frame, as hold() takes it) lands on `p` (world), the hand
// round a stick pointing `a` (world): the arm reached twice (the hand's turn depends on the forearm's way, and the wrist
// on the hand's turn). Returns [along, back] in the body's frame (for the emote's out.along / out.back)
const _g1 = new THREE.Vector3(), _g2 = new THREE.Vector3(), _g3 = new THREE.Vector3(), _g4 = new THREE.Vector3(), _gq = new THREE.Quaternion();
export function gripStick(em, S, p, at, a, pole, spin = 0, bob = 0, f0 = null) {
  const s = kH(em) * 1.02, f = _g3.copy(f0 || _g4.set(0, -0.5, 0).addScaledVector(a, 0.8)).normalize(), along = _g1, back = _g2;
  // (the hand's turn handed back is the one its wrist was placed for: the grip lands exactly; the wrist bent the little
  // the forearm still moved on the last pass)
  for (let i = 0; i < 3; i++) { stickHand(S, a, f, along, back); handQ(along, back, _gq);
    const W = _g4.set(at[0], at[1], at[2]).multiplyScalar(s).applyQuaternion(_gq).negate().add(p); armTo(em, S, W, pole, spin, bob, f); }
  return [toBody(em, along), toBody(em, back)];
}
// put a hand so `at` (its frame) lands on `p`, the fingers `along` and the back of the hand `back` (world)
export function gripTo(em, S, p, at, along, back, pole, spin = 0, bob = 0) {
  handQ(along, back, _gq); const W = _g4.set(at[0], at[1], at[2]).multiplyScalar(kH(em) * 1.02).applyQuaternion(_gq).negate().add(p);
  armTo(em, S, W, pole, spin, bob, _g3); return [toBody(em, along), toBody(em, back)];
}

