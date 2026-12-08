// EMOTE KIT, group C (Ian, Noah, Harry, Alfie, Connor): small tools their emotes share.
//   - a prop held in the JOINTED hand (emotes.js gestures() swaps one in for any hand shape but 'open'): the hand's
//     frame worked out exactly as gestures() places it, and the prop put there after the body has moved this frame
//     (the emote player's post jobs), so it never trails the hand and never slides about in the fingers - hold()
//   - a forearm turned about its own length so the palm (and anything on it) faces a given way - palmTo()
//   - finger curls for the jointed hand round group C's props
import * as THREE from 'three';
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
