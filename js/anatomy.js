// EVERY CHARACTER'S OWN BODY, ONE SOURCE OF TRUTH (the owner's anatomy brief, 2026-12-08; the rules are in
// CHARACTER_ANIMATION_STANDARDS.md at the repo root). Every system that poses a hand, holds something in it or builds
// arms from it (emotes, grips, first person, phones, drinks) reads this, so a character's hands, wrists, forearms and
// skin are the same in everything they do. Animations change the POSE, never the anatomy:
//   - a hand is always the character's own scanned hand, posed on its own finger joints (rig.js digitPose, from
//     js/handrig.js) and turned at its own wrist. Nothing is swapped in for it and nothing is shrunk away to hide it.
//     (Until 2.31.346 the emotes swapped in a generic WebXR hand model (assets/hands/*.glb, a flat Lambert colour
//     guessed from the texture), with the real hand scaled to nothing at the wrist: the seam, the wrong tone, the wrist
//     pinched thin by the shrinking hand's share of the skin round it, and a hand sized for an average body.)
//   - a turn of the hand past what a wrist can bend is taken up by the forearm's roll about its own line (pronation and
//     supination, as a person does), never by bending the wrist further or twisting the skin of the hand.
//
//   anatomy(rag)                 the character's measured anatomy (once per model, cached): hands, arms, skin tones
//   HAND_SHAPES                  per-digit curls by name (0 straight .. 1 a full curl): fist, finger, point, palm...
//   poseHand(rag, side, shape, w, along, back)   the character's own hand this frame: digits curled to `shape`, the
//                                fingers turned to point `along` with the back of the hand towards `back` (world
//                                directions, or null to leave the wrist as it is), all eased in by w. Call it while the
//                                body is placed (rag.handsPre, run by ragdoll.js sync before the hands go on the arms)
//   releaseHand(rag, side)       the hand back to the rest of the game (no curls, no wrist turn of ours)
//   thumbOn(rag, side, at, w)    the thumb's tip on a point of what the hand holds (a swipe on a phone's screen)
//   handFrame(rag, side, F)      the own hand as it is now: wrist, fingers' way, back, across (world, undrawn), its
//                                turn, and `s`: the kits' held-prop offsets were laid out on an average hand 0.178m from
//                                wrist to middle fingertip, so they're scaled by the character's own hand against it
//   handPoint(rag, side, p, out) a point of the hand's bind pose (model metres) where it is now (world, undrawn)
import * as THREE from 'three';

// how far each digit curls for each hand shape (0 straight .. 1 a tight fist). The thumb's curl swings it across the
// palm (rig.js digitPose); pinky is the little finger. A folded finger stops a little short of a full curl (0.8-0.9):
// the scans' fingers are joined by their skin and coarse at the joints, and folded right in their ends tore through
// the back of the hand in spikes (anatomy/ shots, 2.31.346)
export const HAND_SHAPES = {
  fist: { thumb: 0.8, index: 0.82, middle: 0.85, ring: 0.87, pinky: 0.9 },
  finger: { thumb: 0.75, index: 0.8, middle: 0, ring: 0.84, pinky: 0.88 },
  palm: { thumb: 0.15, index: 0.08, middle: 0.06, ring: 0.1, pinky: 0.14 },
  goggle: { thumb: 0.45, index: 0.62, middle: 0.2, ring: 0.18, pinky: 0.15 },
  grip: { thumb: 0.6, index: 0.7, middle: 0.72, ring: 0.75, pinky: 0.78 },
  glass: { thumb: 0.42, index: 0.4, middle: 0.43, ring: 0.47, pinky: 0.52 },
  open: { thumb: 0.15, index: 0.1, middle: 0.12, ring: 0.14, pinky: 0.16 },
  point: { thumb: 0.75, index: 0, middle: 0.82, ring: 0.85, pinky: 0.88 },
  spidey: { thumb: 0.1, index: 0, middle: 0.82, ring: 0.85, pinky: 0 },
  peace: { thumb: 0.8, index: 0, middle: 0, ring: 0.85, pinky: 0.88 },
  ok: { thumb: 0.8, index: 0.95, middle: 0.04, ring: 0.06, pinky: 0.1 },
};
const DIG = ['thumb', 'index', 'middle', 'ring', 'pinky'];
// the most a wrist bends (flexion/extension, radial/ulnar together) before the forearm has to roll instead (degrees)
const WRIST_MAX = 75 * Math.PI / 180;

// what isn't on the model: whether the forearms are bare (short sleeves) or covered to the wrist (the hands and wrist
// joins are checked against it: tests/anatomy.test.mjs)
export const STATIC = {
  tommy: { sleeves: 'short' }, ronnie: { sleeves: 'short' }, ethan: { sleeves: 'short' }, ben: { sleeves: 'short' }, lewis: { sleeves: 'short' },
  chloe: { sleeves: 'short' }, aidanw: { sleeves: 'short' }, aidan: { sleeves: 'long' }, dylan: { sleeves: 'long' }, ian: { sleeves: 'short' },
  oliver: { sleeves: 'long' }, noah: { sleeves: 'short' }, harry: { sleeves: 'long' }, alfie: { sleeves: 'short' }, connor: { sleeves: 'short' },
};

const V = (a) => new THREE.Vector3(a.x, a.y, a.z);
// the skin round an axis at a point: the mean distance from the axis of the skin within a thin slice there (model metres)
function girth(pos, at, ax, keep, slice = 0.006, rmax = 0.09) {
  let s = 0, n = 0; const v = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { if (keep && !keep(i)) continue; v.fromBufferAttribute(pos, i); d.subVectors(v, at); const a = d.dot(ax); if (Math.abs(a) > slice) continue;
    const r = d.addScaledVector(ax, -a).length(); if (r > rmax) continue; s += r; n++; }
  return n > 4 ? s / n : 0;
}
const CACHE = new WeakMap();
export function anatomy(rag) {
  if (!rag || !rag.mesh || !rag.handAxes) return null;
  if (rag.anatomy && rag.anatomy.mesh === rag.mesh) return rag.anatomy;
  const geo = rag.mesh.geometry; let A = CACHE.get(geo);
  if (!A) {
    const pos = geo.attributes.position, si = geo.attributes.skinIndex, kH = rag.height / 1.68, hands = {}, arms = {};
    const coarse = (i) => (rag.coarseOf ? rag.coarseOf(si.getX(i)) : si.getX(i));
    for (const S of ['L', 'R']) {
      const side = 'lArm' + S, ax = rag.handAxes[side], D = rag.digits && rag.digits[side], part = rag.parts[side], up = rag.parts['uArm' + S]; if (!ax || !part) continue;
      const wrist = (D ? D.wrist : ax.wrist).clone(), along = (D ? D.along : ax.along).clone().normalize(), palm = (D ? D.palm : ax.palm).clone();
      palm.addScaledVector(along, -palm.dot(along)).normalize(); const across = new THREE.Vector3().crossVectors(palm, along).normalize();
      const el = part.def.a.clone(), fore = wrist.clone().sub(el), fl = fore.length(); fore.normalize();
      const li = rag.list.indexOf(part), hb = rag.handBone[side];
      // (the skin on this arm: anything but the trunk's, the legs', the head's and the other arm's; a rig's twist bones count)
      const not = new Set(['pelvis', 'chest', 'head', 'uLegL', 'uLegR', 'lLegL', 'lLegR', 'uArm' + (S === 'L' ? 'R' : 'L'), 'lArm' + (S === 'L' ? 'R' : 'L')].map(n => rag.parts[n] ? rag.list.indexOf(rag.parts[n]) : -1));
      const onArm = si ? (i) => !not.has(coarse(i)) : null;
      hands[S] = { own: true, side, wrist, along, palm, across, HL: D ? D.HL : rag.handLen || 0.18 * kH, digits: !!D,
        width: 0, wristR: girth(pos, wrist, fore, onArm, 0.01), forearmR: girth(pos, el.clone().lerp(wrist, 0.55), fore, onArm, 0.02) };      // (the scans' forearms are coarse: a wider slice)
      // across the knuckles: the hand's skin a third of the way down it, from one side to the other
      { const at = wrist.clone().addScaledVector(along, hands[S].HL * 0.32), v = new THREE.Vector3(); let lo = Infinity, hi = -Infinity;
        for (let i = 0; i < pos.count; i++) { if (onArm && !onArm(i)) continue; v.fromBufferAttribute(pos, i).sub(at); if (Math.abs(v.dot(along)) > 0.008 || Math.abs(v.dot(palm)) > 0.03) continue; const x = v.dot(across); lo = Math.min(lo, x); hi = Math.max(hi, x); }
        hands[S].width = hi > lo ? hi - lo : 0; }
      arms[S] = { upper: up ? up.def.a.distanceTo(up.def.b) : 0, fore: fl };
    }
    A = { kH, hands, arms, skin: null };
    CACHE.set(geo, A);
  }
  const who = rag.who || rag.modelKey || null;
  return (rag.anatomy = Object.assign({ mesh: rag.mesh, who }, A, STATIC[who] || {}));
}

// ------------------------------------------------------------------ posing the character's own hand
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _gq = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3();
const I = new THREE.Quaternion();
// a turn taking the frame (along a0, back b0) to (along a1, back b1)
function frameTurn(a0, b0, a1, b1, out) {
  _c.copy(b0).addScaledVector(a0, -b0.dot(a0)).normalize(); _d.crossVectors(a0, _c);
  _m.makeBasis(a0, _c, _d);
  _e.copy(b1).addScaledVector(a1, -b1.dot(a1)); if (_e.lengthSq() < 1e-8) { _e.copy(_c); _e.addScaledVector(a1, -_e.dot(a1)); } _e.normalize(); _f.crossVectors(a1, _e);
  _m2.makeBasis(a1, _e, _f).multiply(_m.transpose());
  return out.setFromRotationMatrix(_m2);
}
export function poseHand(rag, side, shape, w = 1, along = null, back = null) {
  const hp = rag.handPose && rag.handPose[side], A = anatomy(rag), S = side.slice(-1), H = A && A.hands[S]; if (!hp || !H) return;
  w = Math.max(0, Math.min(1, w));
  // the fingers: each digit's own curl
  const c = (typeof shape === 'object' && shape) ? shape : HAND_SHAPES[shape] || HAND_SHAPES.open;
  const fc = hp.fc && hp.fc.length === 5 ? hp.fc : (hp.fc = new Float32Array(5));
  for (let d = 0; d < 5; d++) fc[d] = (c[DIG[d]] ?? (d === 4 ? c.little : 0) ?? 0) * w;
  hp.ownPose = rag.frameNo || 0;
  // the wrist: turned so the fingers point along `along` and the back of the hand faces `back` (world)
  if (!along && !back) { hp.q.identity(); return; }
  const part = rag.parts[side], body = part.body; rag.group && rag.group.updateWorldMatrix(true, false);
  const bq = (rag.group ? rag.group.getWorldQuaternion(_gq) : _gq.identity()).multiply(_q.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w));
  const inv = _q2.copy(bq).invert();
  const a1 = _a.copy(along || _b.copy(H.along).applyQuaternion(bq)).normalize().applyQuaternion(inv);
  const b1 = _b.copy(back || _c.copy(H.palm).negate().applyQuaternion(bq)).applyQuaternion(inv);
  const want = frameTurn(H.along, _e.copy(H.palm).negate(), a1.clone(), b1.clone(), _q3);
  if (w < 1) want.slerp(I, 1 - w);
  // swing x twist about the forearm's own line: the twist is the forearm's roll, the swing the wrist's bend (limited)
  const fa = _d.copy(H.wrist).sub(part.def.a).normalize(), dd = want.x * fa.x + want.y * fa.y + want.z * fa.z;
  const tw = new THREE.Quaternion(fa.x * dd, fa.y * dd, fa.z * dd, want.w).normalize(), swing = want.clone().multiply(tw.clone().invert());
  if (swing.w < 0) { swing.x = -swing.x; swing.y = -swing.y; swing.z = -swing.z; swing.w = -swing.w; }
  const ang = 2 * Math.acos(Math.min(1, swing.w)); if (ang > WRIST_MAX) swing.slerp(I, 1 - WRIST_MAX / ang);
  hp.q.copy(swing).multiply(tw);
  // (the forearm rolls with it: its bone turned about its own line, through the elbow, as grips.js does)
  const li = rag.list.indexOf(part), bone = rag.bones[li];
  if (bone && rag.rig) { const cc = rag.rig.centre[li], dv = _e.copy(part.def.a).sub(cc);
    bone.position.add(dv.sub(_f.copy(dv).applyQuaternion(tw)).applyQuaternion(bone.quaternion)); bone.quaternion.multiply(tw); }
}
export function releaseHand(rag, side) { const hp = rag && rag.handPose && rag.handPose[side]; if (!hp) return; hp.fc = null; hp.curl = 0; hp.mid = 0; hp.q.identity(); hp.ownPose = 0; hp.thumbAt = null; }
// the thumb's tip put on a point of the thing the hand holds (js/grips.js: its own frame, e.g. a spot on a phone's screen),
// over whatever the grip did with it, w of the way: a thumb swiping (Harry's SWIPE RIGHT). Its two joints bend as far as
// takes the tip that far from its root, then the root swings it there. null lets it go. Set before the body's placed
export function thumbOn(rag, side, at = null, w = 1) { const hp = rag && rag.handPose && rag.handPose[side]; if (hp) { hp.thumbAt = at; hp.thumbW = w; } }
const _t0 = new THREE.Vector3(), _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _t3 = new THREE.Vector3(), _tq0 = new THREE.Quaternion(), _tq1 = new THREE.Quaternion(), _tq2 = new THREE.Quaternion(), _tq = new THREE.Quaternion();
// (rig.js digitPose: D the hand's digits, T the held thing's place in the hand's bind, p the point on it, out the joint turns)
export function thumbIK(D, T, p, w, out) {
  if (!D || !D.h || !D.h.thumb || !(w > 0)) return; const th = D.h.thumb, C = D.piv[0], M = D.piv[1], Ij = D.piv[2], fx = D.ax[1];
  const tip = _t0.set(th.tip[0], th.tip[1], th.tip[2]), tgt = _t1.copy(p).applyMatrix4(T), want = tgt.distanceTo(C);
  // (how far the two joints bend: the one that puts the tip that far from the root, out of a few (-20 to 80 degrees))
  let best = 0, bd = Infinity;
  for (let i = 0; i <= 20; i++) { const f = -0.35 + 1.75 * i / 20; _tq1.setFromAxisAngle(fx, f * 0.55); _tq2.setFromAxisAngle(fx, f * 0.8);
    _t2.copy(tip).sub(Ij).applyQuaternion(_tq2).add(Ij).sub(M).applyQuaternion(_tq1).add(M); const e = Math.abs(_t2.distanceTo(C) - want); if (e < bd) { bd = e; best = f; } }
  _tq1.setFromAxisAngle(fx, best * 0.55); _tq2.setFromAxisAngle(fx, best * 0.8);
  _t2.copy(tip).sub(Ij).applyQuaternion(_tq2).add(Ij).sub(M).applyQuaternion(_tq1).add(M).sub(C).normalize();
  _tq0.setFromUnitVectors(_t2, _t3.copy(tgt).sub(C).normalize());
  [_tq0, _tq1, _tq2].forEach((q, sg) => { const o = sg * 4; _tq.set(out[o], out[o + 1], out[o + 2], out[o + 3]).slerp(q, Math.min(1, w)); out[o] = _tq.x; out[o + 1] = _tq.y; out[o + 2] = _tq.z; out[o + 3] = _tq.w; });
}

// ------------------------------------------------------------------ where the hand is
// a bind-pose point of the hand where it is now (world, before the body's drawn bigger: emotes' drawProps does that)
export function handPoint(rag, side, p, out = new THREE.Vector3()) {
  const part = rag.parts[side], b = part.body, hp = rag.handPose && rag.handPose[side], A = anatomy(rag), H = A && A.hands[side.slice(-1)];
  out.copy(p); if (hp && H && hp.q.w < 0.99999) out.sub(H.wrist).applyQuaternion(hp.q).add(H.wrist);
  return out.sub(part.def.center).applyQuaternion(_q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)).add(_a.set(b.position.x, b.position.y, b.position.z));
}
// the hand's turn now (world): the forearm's, then the wrist's
export function handQuat(rag, side, out = new THREE.Quaternion()) {
  const b = rag.parts[side].body, hp = rag.handPose && rag.handPose[side]; out.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
  return hp ? out.multiply(hp.q) : out;
}
// the hand's frame as the emote kits use it: wrist (wr), fingers' way (along = -z), back of the hand (+y), across (x),
// the turn q of that frame, and s (above)
export function handFrame(rag, side, F) {
  const A = anatomy(rag), H = A && A.hands[side.slice(-1)]; if (!H) return null;
  const q = handQuat(rag, side, _q2); handPoint(rag, side, H.wrist, F.wr);
  F.along.copy(H.along).applyQuaternion(q).normalize(); F.back.copy(H.palm).negate().applyQuaternion(q); F.back.addScaledVector(F.along, -F.back.dot(F.along)).normalize();
  const z = _a.copy(F.along).negate(); F.x.crossVectors(F.back, z).normalize();
  F.q.setFromRotationMatrix(_m.makeBasis(F.x, F.back, z)); F.s = H.HL / 0.178;
  return F;
}
