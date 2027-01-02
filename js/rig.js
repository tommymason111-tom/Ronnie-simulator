// A REAL SKELETON for a scanned character (docs/characters/plan.md; made by tools/rig/rig_character.py).
//
// The old way (ragdoll.js loadModel) cuts a scan into 11 rigid pieces at load: every point follows one or two of the
// ragdoll's parts, so joints stretch, fold to sharp edges or open up. A rigged model (a skinned .glb from the rig tool)
// already has a humanoid skeleton with smooth weights from Blender: a spine of four, a neck, collarbones, twist bones in
// the upper arms, forearms and thighs, hands, fingers, feet and toes. Its bones are driven from the same ragdoll parts
// (so everything in the game that poses, grabs, hits or throws a body works as before), and the bones in between
// share the turn of the parts either side of them:
//   - the spine bones take a third and two thirds of the bend between the hips and the chest, the neck half the head's
//   - a twist bone takes the swing of its part and only part of its twist (no candy-wrapper wrists, shoulders, thighs)
//   - the toes stay flat on the floor when the heel comes up
// The bones are flat (all children of the body's group, each with its rest at its own head), like the old ones: each
// one's place is the rigid move of the bind pose its part (or parts) make this frame.
// Trial: Ronnie only, behind sessionStorage rs_rig = '1' (a squad.js def with `rig`).
import * as THREE from 'three';
import { fingerRules } from './fingerrules.js';
import { analyseHands, DIGITS } from './handrig.js';
import { handsOf } from './bodyprep.js';
import { numbers } from './geo.js';
import { newBody, skinFor } from './bodies.js';
import { thumbIK, FIST_POSE } from './anatomy.js';      // (each character's own hands: js/anatomy.js)

const ss = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
// the trial switch: rs_rig = '1' on, '0' off; otherwise a character's def says (def.rig.on)
export function rigOn(def) { const s = ss('rs_rig'); if (s === '1' || s === '32') return !!(def && def.rig); if (s === '0') return false; return !!(def && def.rig && def.rig.on); }
// the model and bind a squad def uses
// (rs_rig = '32': the 32-bone trial a detailed rig was made from, kept beside it for tests/rig.test.mjs to measure against)
// (a model in layers, body + shirt + overshirt on one skeleton (tools/rig/layers.py, js/layers.js), for a def with
// `rig.layers`: Tommy's, behind sessionStorage rs_tommylayers = '1' until the owner approves)
export const layersOn = (def) => !!(def && def.rig && def.rig.layers) && ss('rs_tommylayers') === '1' && ss('rs_rig') !== '32';
export function modelFor(def) { const nb = def.rig && rigOn(def) && ss('rs_rig') !== '32' ? newBody(def) : null; if (nb) return { url: nb.model, body: { ...def.modelBody, bind: { ...def.rig.bind, ...nb.bind } } };      // (their new body: js/bodies.js)
  return def.rig && rigOn(def) ? { url: layersOn(def) ? def.rig.layers : ss('rs_rig') === '32' ? def.rig.model.replace('_rig.glb', '_rig32.glb') : def.rig.model, body: { ...def.modelBody, bind: def.rig.bind } } : { url: def.model, body: def.modelBody }; }

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const I = new THREE.Quaternion();
// a rotation q about the point p (bind space), as a matrix
const pivot = (out, p, q) => out.makeTranslation(p.x, p.y, p.z).multiply(_m3.makeRotationFromQuaternion(q)).multiply(_m2.makeTranslation(-p.x, -p.y, -p.z));
// swing (moves the axis) and twist (about the axis) of q, with only `t` of the twist kept
function partTwist(q, axis, t, out) {
  const d = q.x * axis.x + q.y * axis.y + q.z * axis.z;
  _q3.set(axis.x * d, axis.y * d, axis.z * d, q.w); const l = _q3.length();
  if (l < 1e-6) return out.copy(q);
  _q3.x /= l; _q3.y /= l; _q3.z /= l; _q3.w /= l;           // the twist
  out.copy(q).multiply(_q2.copy(_q3).invert());            // the swing
  return out.multiply(_q2.copy(I).slerp(_q3, t));
}

// The ragdoll's part each rig bone rides on, and how the in-between bones share the turn between two parts
// kind: 'part' (one of the 11), 'extra' (hand/finger/foot bones ragdoll.js already drives), or an in-between
const PLAN = {
  spine_01: { kind: 'mix', a: 'pelvis', b: 'chest', at: 'chestA', t: 1 / 3 },
  spine_02: { kind: 'mix', a: 'pelvis', b: 'chest', at: 'chestA', t: 2 / 3 },
  neck: { kind: 'mix', a: 'chest', b: 'head', at: 'headA', t: 0.5 },
  clavicle_l: { kind: 'with', a: 'chest', arm: 'uArmL' }, clavicle_r: { kind: 'with', a: 'chest', arm: 'uArmR' },
  upperarm_twist_l: { kind: 'twist', a: 'chest', b: 'uArmL', t: 0.5 }, upperarm_twist_r: { kind: 'twist', a: 'chest', b: 'uArmR', t: 0.5 },
  forearm_twist_l: { kind: 'twist', a: 'uArmL', b: 'lArmL', t: 0.25 }, forearm_twist_r: { kind: 'twist', a: 'uArmR', b: 'lArmR', t: 0.25 },
  thigh_twist_l: { kind: 'twist', a: 'pelvis', b: 'uLegL', t: 0.5 }, thigh_twist_r: { kind: 'twist', a: 'pelvis', b: 'uLegR', t: 0.5 },
  toe_l: { kind: 'toe', foot: 'lLegL' }, toe_r: { kind: 'toe', foot: 'lLegR' },
};
const PART_OF = { hips: 'pelvis', chest: 'chest', head: 'head', upperarm_l: 'uArmL', forearm_l: 'lArmL', upperarm_r: 'uArmR', forearm_r: 'lArmR', thigh_l: 'uLegL', shin_l: 'lLegL', thigh_r: 'uLegR', shin_r: 'lLegR' };
const EXTRA = { hand_l: ['hand', 'lArmL'], hand_r: ['hand', 'lArmR'], fingers_l: ['fingers', 'lArmL'], middle_l: ['middle', 'lArmL'], fingers_r: ['fingers', 'lArmR'], middle_r: ['middle', 'lArmR'], foot_l: ['foot', 'lLegL'], foot_r: ['foot', 'lLegR'] };

export function rigOf(src) { return src && src.isSkinnedMesh && src.userData && src.userData.rig ? src.userData.rig : null; }

const _rd = new THREE.Vector3(), _rq = new THREE.Quaternion();
function restPose(rag, R) {
  const D = (a) => a * Math.PI / 180, out = { dir: {}, q: {} };
  for (const S of ['L', 'R']) { const sd = S === 'L' ? 1 : -1, a = D(R.uArmOut || 0), f = D(R.uArmFwd || 0), e = D(R.elbow || 0), pb = D(R.palmBack || 0);
    const du = new THREE.Vector3(sd * Math.sin(a), -Math.cos(a) * Math.cos(f), Math.sin(f)).normalize();
    const dl = new THREE.Vector3(sd * Math.sin(a) * 0.6, -Math.cos(e + f), Math.sin(e + f)).normalize();
    out.dir['uArm' + S] = du; out.dir['lArm' + S] = dl;
    for (const [p, d] of [['uArm' + S, du], ['lArm' + S, dl]]) { const def = rag.parts[p] && rag.parts[p].def; if (!def) continue;
      // (the shortest turn from the T-pose's line to the hanging one leaves the palm facing in, to the thigh; then turned
      // back a little about the arm's own line, as a relaxed arm hangs)
      const q = new THREE.Quaternion().setFromUnitVectors(def.dir, d); q.premultiply(_rq.setFromAxisAngle(_rd.copy(d), -sd * pb)); out.q[p] = q; } }
  return out;
}
// Set up a ragdoll from a rigged model: its bones, the hand and foot measurements the game uses, the mesh.
// geo: the model's own geometry (bind pose, game frame) with its skinIndex/skinWeight in the rig's bone order
export function bindRig(rag, rig, geo) { for (const _ of bindRigSteps(rag, rig, geo)); useClips(rag); }
// (the same a piece at a time, for a body put together while something covers it: ragdoll.js BEHIND. The clips are the caller's to start)
export function* bindRigSteps(rag, rig, geo) {
  const B = rig.bones, names = B.map(b => b.name), D = rag.defs;
  const ND = rig.drivers || names.length;      // (a detailed rig: the drivers first, then its skin bones)
  // the rig's first 11 bones are the ragdoll's parts, in the same order (rig_character.py)
  D.forEach((d, i) => { if (PART_OF[names[i]] !== d.name) throw new Error(`rig: bone ${i} is ${names[i]}, the ragdoll's part is ${d.name}`); });
  const mirror = (p, s) => (s === 'R' ? new THREE.Vector3(-p[0], p[1], p[2]) : V(p));
  const J = rig.joints, BO = rag.bindOpts || {};
  // ---- THE ELBOW AND THE WRIST IN THE MIDDLE OF THE ARM (2.31.277). The rig tool put some bodies' forearm bones along
  // the front of the forearm, not through it (Connor's 4cm forward at the elbow, 2.5cm at the wrist: cut across, the
  // line ran along the skin), so the forearm bent and rolled about its front edge and swung round as it turned to keep a
  // pint upright. The bind (squad.js def.rig.bind, tools/rig/chars.json) says where they really are: `el` (the ragdoll's
  // elbow, where the arm's parts hinge) and `wr` (the point the hand turns about); the hand's own frame (which way its
  // fingers and palm point, js/handrig.js) is still the scan's
  // (and `sh`, the shoulder, measured from the scan the same way (tools/rig/shoulder.py): over the armpit, on the arm's
  // own middle line. The rig tool's, 5cm under it on Chloe, swung her arms out 5cm a side as they came down)
  const shJ = BO.sh || J.shoulder, elJ = BO.el || J.elbow, wrJ = BO.wr || J.wrist;
  // (and `girdle`: ragdoll.js THE SHOULDER GIRDLE; whole down to 25 degrees off hanging, none by 95)
  rag.girdle = BO.girdle ? { a: BO.girdle * Math.PI / 180, from: 25 * Math.PI / 180, to: 95 * Math.PI / 180, held: -Math.cos(50 * Math.PI / 180), sc: { uArmL: mirror(J.sternoclavicular, 'L'), uArmR: mirror(J.sternoclavicular, 'R') } } : null;
  // the ragdoll's bind and the rig's joints should agree (squad.js def.rig.bind and tools/rig/chars.json)
  const off = Math.max(D.find(d => d.name === 'uArmL').a.distanceTo(V(shJ)), D.find(d => d.name === 'lArmL').a.distanceTo(V(elJ)), D.find(d => d.name === 'uLegL').a.distanceTo(V(J.hip)), D.find(d => d.name === 'head').a.distanceTo(V(J.head)));
  if (off > 0.015) console.warn('rig: the ragdoll bind and the rig joints differ by ' + off.toFixed(3) + 'm');
  // ---- hands: what ragdoll.js measured from a scan (splitHands / splitFingers / measureHands), from the joints
  rag.handBone = {}; rag.handHide = { lArmL: false, lArmR: false }; rag.handAxes = {}; rag.handPose = {}; rag.handC = {};
  rag.extraBones = [];
  // ---- THE ARMS AT REST (a model that says, tools/rig/layers.py `rest`: Tommy in layers): where his arms hang when
  // nothing else poses them, stored with the model, not worked out each frame. Each arm piece's turn from its bind
  // (T-pose) to hanging: the upper arm down at his side, out `uArmOut` and forward `uArmFwd` degrees, the forearm
  // bent forward `elbow`, the palm to his thigh turned back `palmBack`. Idle starts from these (ClipLayer, setIdlePose)
  rag.rest = BO.rest || rig.rest ? restPose(rag, BO.rest || rig.rest) : null;      // (or the bind's own: Chloe's, her arms by her sides)
  for (let i = D.length; i < names.length; i++) { const e = EXTRA[names[i]]; if (!e) break; rag.extraBones.push({ kind: e[0], name: e[1] }); }
  for (const S of ['L', 'R']) {
    const name = 'lArm' + S, wrist = mirror(J.wrist, S), knuckle = mirror(J.knuckle, S), tip = mirror(J.tip, S);
    const along = knuckle.clone().sub(wrist).normalize(), palm = new THREE.Vector3(0, -1, 0).addScaledVector(along, along.y).normalize();
    const width = new THREE.Vector3().crossVectors(palm, along).normalize(); if (width.z < 0) width.negate();
    const curlSign = new THREE.Vector3().crossVectors(width, along).dot(palm) > 0 ? 1 : -1;
    rag.handAxes[name] = { along, width, palm, knuckle: knuckle.clone().addScaledVector(palm, 0.006), wrist: mirror(wrJ, S), curlSign };
    rag.handPose[name] = { q: new THREE.Quaternion(), curl: 0, mid: 0 };
    rag.handBone[name] = names.indexOf('hand_' + S.toLowerCase());
    rag.handC[name] = wrist.clone().lerp(tip, 0.42).addScaledVector(palm, 0.012);
    rag.handLen = wrist.distanceTo(tip);
  }
  // ---- feet (splitFeet): the ankle, the sole, the heel and the toes, from the foot's own skin
  rag.footAxes = {}; rag.footPose = {}; rag.footBone = {};
  const pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  // each bone's driver (a skin bone's: the driver with the most say over it), for anything that asks which part a point is on
  const coarse = new Int16Array(names.length); for (let i = 0; i < names.length; i++) coarse[i] = i < ND ? i : Math.max(0, names.indexOf(B[i].parent));
  for (const S of ['L', 'R']) {
    const s = S.toLowerCase(), fb = names.indexOf('foot_' + s), tb = names.indexOf('toe_' + s), name = 'lLeg' + S;
    let sole = Infinity; for (let i = 0; i < pos.count; i++) { const b = coarse[si.getX(i)]; if ((b === fb || b === tb) && sw.getX(i) > 0.5) sole = Math.min(sole, pos.getY(i)); }
    let heel = Infinity, toe = -Infinity; for (let i = 0; i < pos.count; i++) { const b = coarse[si.getX(i)]; if ((b !== fb && b !== tb) || pos.getY(i) > sole + 0.045) continue; heel = Math.min(heel, pos.getZ(i)); toe = Math.max(toe, pos.getZ(i)); }
    if (!isFinite(sole) || !(toe > heel)) continue;
    rag.footAxes[name] = { ankle: mirror(J.ankle, S), sole, heel, toe, ball: mirror(J.ball, S).z, ballY: J.ball[1] };
    rag.footPose[name] = { q: new THREE.Quaternion() }; rag.footBone[name] = fb;
  }
  if (!Object.keys(rag.footAxes).length) { rag.footAxes = null; rag.footPose = null; }
  // ---- the bones: the parts' at their centres, the hand/foot bones at their part's centre (as ragdoll.js's), the
  // rig's own at their heads. Bind = that point, no turn.
  rag.bones = names.map((nm, i) => {
    const b = new THREE.Bone(); b.name = nm;
    // a skin bone: placed by syncRig straight into its world matrix (never in the scene's tree: no per-bone updates there)
    if (i >= ND) { b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; b.matrixWorld.makeTranslation(B[i].head[0], B[i].head[1], B[i].head[2]); if (rag.group.parent) b.matrixWorld.premultiply(rag.group.matrixWorld); return b; }
    if (i < D.length) b.position.copy(D[i].center);
    else if (EXTRA[nm]) b.position.copy(rag.parts[EXTRA[nm][1]].def.center);
    else b.position.copy(V(B[i].head));
    rag.group.add(b); return b;
  });
  // ---- the in-between bones' plans (bind-space pivots and axes)
  const part = (n) => rag.parts[n], idx = (n) => rag.list.indexOf(part(n));
  const own = [];
  for (let i = 0; i < names.length; i++) {
    const nm = names[i], P = PLAN[nm]; if (!P) continue;
    const head = V(B[i].head), o = { i, kind: P.kind, head, t: P.t };
    if (P.kind === 'mix') { o.a = idx(P.a); o.b = idx(P.b); o.at = P.at === 'chestA' ? part('chest').def.a.clone() : part('head').def.a.clone(); }
    else if (P.kind === 'with') { o.a = idx(P.a); if (rag.girdle && P.arm) { o.b = idx(P.arm); o.arm = part(P.arm).def; } }
    else if (P.kind === 'twist') { o.a = idx(P.a); o.b = idx(P.b); o.at = part(P.b).def.a.clone(); o.axis = part(P.b).def.dir.clone(); o.owner = P.b;
      // (a forearm rolls about its own line, elbow to wrist: not the part's, elbow to the middle of the hand, which is off
      // it wherever the hand hangs off line (Harry's, 10 degrees), and its twist bone's share of the roll then shifted its
      // half of the skin off the forearm bone's half (2.31.277))
      const ha = rag.handAxes && rag.handAxes[P.b]; if (ha && ha.wrist.distanceTo(o.at) > 0.05) o.axis.copy(ha.wrist).sub(o.at).normalize(); }
    else if (P.kind === 'toe') { o.foot = rag.extraBones.findIndex(e => e.kind === 'foot' && e.name === P.foot) + D.length; o.ball = head.clone(); o.owner = P.foot; }
    own.push(o);
  }
  rag.rig = { names, own, centre: names.map((nm, i) => rag.bones[i].position.clone()), torso: ['hips', 'chest', 'spine_01', 'spine_02'].map(n => names.indexOf(n)).filter(i => i >= 0), coarse, nd: ND, parts: rig.parts, tpart: rig.tpart };      // (parts/tpart: the body's parts, one a triangle, cut along smooth joins: tools/rig/exploded.mjs)
  if (ND < names.length) { yield; yield* bindSkin(rag, rig, geo); }
}

// Each frame, after ragdoll.js has placed the parts' bones and the hand/foot bones: the rig's own bones.
// M (a part's move of the bind pose) = its bone's matrix x (its bind point)^-1; a rig bone's matrix = M' x (its head)
const _mats = [];
const moveOf = (rag, i, out) => { const b = rag.bones[i], c = rag.rig.centre[i]; return out.compose(b.position, b.quaternion, b.scale).multiply(_m.makeTranslation(-c.x, -c.y, -c.z)); };
export function syncRig(rag) {
  const R = rag.rig; if (!R) return;
  for (const o of R.own) {
    const M = _mats[0] || (_mats[0] = new THREE.Matrix4()), bone = rag.bones[o.i];
    if (o.kind === 'with') { moveOf(rag, o.a, M);
      // (the collarbone down with the arm: ragdoll.js girdleTurn. In first person the arms hang from one place)
      if (o.arm) { const c = rag.girdle.sc[o.arm.name], y = rag.fp ? rag.girdle.held : _v.copy(o.arm.dir).applyQuaternion(rag.bones[o.b].quaternion).applyQuaternion(_q.copy(rag.bones[o.a].quaternion).invert()).y;
        M.multiply(pivot(_mats[1] || (_mats[1] = new THREE.Matrix4()), c, _q.setFromAxisAngle(_v.set(0, 0, 1), rag.girdleTurn(y) * (c.x < 0 ? 1 : -1)))); } }
    else if (o.kind === 'mix' || o.kind === 'twist') {
      moveOf(rag, o.a, M);
      const qa = rag.bones[o.a].quaternion, qb = rag.bones[o.b].quaternion;
      _q.copy(qa).invert().multiply(qb);                          // the child's turn relative to its parent (bind space)
      if (o.kind === 'mix') _q.copy(I).slerp(_q.clone(), o.t); else partTwist(_q, o.axis, o.t, _q);
      // (the top of the arm hangs from where the girdle has its joint)
      if (rag.girdle && o.kind === 'twist' && rag.girdle.sc[o.owner]) { rag.shoulderA(rag.parts[o.owner].def, qa, rag.fp ? null : qb, _v).sub(o.at); M.multiply(_m.makeTranslation(_v.x, _v.y, _v.z)); }
      M.multiply(pivot(_mats[1] || (_mats[1] = new THREE.Matrix4()), o.at, _q));
      // (a part that's come off: its twist bone goes with it)
      if (o.owner && rag.partHide && rag.partHide[o.owner]) moveOf(rag, o.b, M);
      // (fat thighs: the twist bone thickens with its thigh)
      const sb = rag.bones[o.b].scale; if (o.kind === 'twist' && (sb.x !== 1 || sb.z !== 1)) M.multiply(_m2.makeTranslation(o.head.x, o.head.y, o.head.z).multiply(_m3.makeScale(sb.x, sb.y, sb.z))).multiply(_m.makeTranslation(-o.head.x, -o.head.y, -o.head.z));
    } else if (o.kind === 'toe') {
      moveOf(rag, o.foot, M);
      // the toes stay flat on the floor when the heel comes up (the foot pitched toes-down about the ball)
      const fq = rag.bones[o.foot].quaternion; _v.set(0, 0, 1).applyQuaternion(fq);
      if (_v.y < -0.02 && !(rag.mode === 'ragdoll')) { _v2.set(_v.x, 0, _v.z).normalize(); { const fp = rag.footPose && rag.footPose[o.owner]; if (fp && fp.toe > 0 && rag.frameNo - fp.toeF < 2) { _v2.multiplyScalar(Math.cos(fp.toe)); _v2.y = -Math.sin(fp.toe); } }      // (up on the tip of the shoe, or straightening in the air: as far as the walk has them, js/gait.js)
        let lim = Math.min(1, ((fq.x * fq.y - fq.z * fq.w) * _v2.x + (fq.y * fq.z + fq.x * fq.w) * _v2.z > 0 ? 1.15 : 0.66) / Math.max(1e-3, _v.angleTo(_v2)));      // (toes bend back 66 degrees at most, and under 38: at 40 a heel right up in a crouch dug them into the floor)
        // (Tommy getting up: the toes flatten as he comes up, not in the first frame off the floor: js/tommyanim.js)
        if (rag.anim2 && rag.mode === 'blend') { const t = Math.min(1, (rag.blendT || 0) / (rag.blendDur || 1)); lim *= t * t * (3 - 2 * t); }
        _q.setFromUnitVectors(_v, _v2); if (lim < 1) _q.slerp(I, 1 - lim);
        _q2.copy(fq).invert(); _q.premultiply(_q2).multiply(fq);  // (into the foot's bind space)
        M.multiply(pivot(_mats[1] || (_mats[1] = new THREE.Matrix4()), o.ball, _q)); }
    }
    M.multiply(_m.makeTranslation(o.head.x, o.head.y, o.head.z));
    M.decompose(bone.position, bone.quaternion, bone.scale);
  }
  if (R.skin) { const k = R.skin; k.simN = (k.simN || 0) + 1; hookSkin(rag);
    if (ss('rs_rigall') === '1') workSkin(rag); else k.dirty = true; }      // (rs_rigall: every body now, seen or not: tests)
}

// ================================================================= THE SKIN BONES (a detailed rig: tools/rig/detail.py)
// Several hundred small bones, each a patch of the body (rings round the trunk, neck and every limb, correctives at every
// joint, the palm and every finger joint, the face). Their moves are worked out here from the drivers (the 32 bones above)
// every frame (docs/characters/animation_principles.md has the why):
//   - every one: a DUAL-QUATERNION blend of its drivers' moves, by the drivers' weights at its spot. Blending rigid moves
//     gives a rigid move, so a joint never caves in or twists into a candy wrapper (blending matrices, as the GPU's
//     skinning does, shrinks them). The skin then blends between nearby skin bones, which are never far apart in turn.
//     (A driver that's been scaled - a hidden hand, a part come off, fat thighs - is blended as matrices instead: the
//     scale has to come through.)
//   - SOFT ones (belly, chest, buttocks, the shirt's hem, the shorts and sleeves): STILL ON THE BODY, whatever it's doing
//     (the owner, 1 January 2027: "stop the clothes/body shaking when they move"). Each had a damped spring of its own at
//     1.4 to 2.4 swings a second, and people take two steps a second: walking shook every one of them to its limit, 3 cm
//     and a metre a second against the skin beside it. Now only the shirt's hem and the shorts give, all together and by half
//     a centimetre, once, when somebody stops dead (rag.hem, js/gait.js). The springs are kept for the emotes alone
//     (rag.emoF, js/emotes.js), which stay as they were: by real time (any frame rate), never past their limit (no tears)
//   - CORRECTIVES at the shoulders, elbows, wrists, hips and knees: pushed out along the skin by the joint's bend (the
//     point of the elbow, the knee cap, the buttock as the hip bends): a bent joint keeps its volume
//   - the FACE: the jaw on a hinge (it opens as food comes up to the mouth, before it gets there, and chews after),
//     blinks, the brows lifting with the jaw; the rest of it (chins and cheeks too) rigid on the head (faceRigid)
//   - the FINGERS: each finger's curl spread over its three joints (the tip curls in last: an arc, not a board on a hinge)
//   - BREATHING: the chest and belly rise and fall, quicker and deeper after running
// ---- OUT OF VIEW: a detailed body's skin bones, springs and face are worked out only when something is about to draw it
// (the view, each eye in a headset, a scope's view, a shadow, a mirror): three.js updates a skinned body's skeleton just
// before its first draw of a frame, and only for bodies that pass its view test, so the work hangs there. With twelve
// players, the ones behind you cost nothing; the ones you see are worked out in full, every frame, from that frame's
// pose (never a stale one). Its driving bones still move every frame (the game and the physics need them). A body
// that comes back into view starts its springs again from where its skin is (no jump).
// (three.js updates a skeleton once per frame number, and a shadow pass and the next frame's view share one, so each
// drawing of the body checks too: worked out then, and the bones' picture sent again)
function hookSkin(rag) {
  const m = rag.mesh, sk = m && m.skeleton; if (!sk) return;
  if (sk.__rigSkin !== rag) { sk.__rigSkin = rag; const up = sk.update;
    // (the skin bones' bind is a plain move to their head, so their picture for the graphics chip is their matrix with
    // that move worked in: 9 sums, not three.js's full 4x4 product for each of 800 bones)
    const inv = sk.boneInverses, nb = sk.bones.length, it = new Float32Array(nb * 3), plain = new Uint8Array(nb);
    for (let i = 0; i < nb; i++) { const e = inv[i].elements; it.set([e[12], e[13], e[14]], i * 3);
      plain[i] = (Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[10] - 1) + Math.abs(e[1]) + Math.abs(e[2]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[8]) + Math.abs(e[9]) + Math.abs(e[3]) + Math.abs(e[7]) + Math.abs(e[11]) + Math.abs(e[15] - 1)) < 1e-6 ? 1 : 0; }
    // (and the skin bones straight from their moves (syncSkin's [M | X]) and the body's place: one pass, no world matrix
    // written for each of 800 bones first. Their world matrices are only written when something asks a point where it
    // is (applyBoneTransform: tests, a ray), see fuse below)
    const K0 = rag.rig.skin ? rag.rig.skin.K : 0, ND0 = nb - K0;
    let fuse = K0 > 0 && ND0 >= 0 && rag.bones && rag.bones.length === nb; for (let i = ND0; fuse && i < nb; i++) if (!plain[i] || sk.bones[i] !== rag.bones[i]) fuse = false;
    sk.update = function () { const k = rag.rig && rag.rig.skin; if (!k || this.bones.length !== nb) return up.call(this);
      if (k.dirty || (k.cheap && !SHADOW)) workSkin(rag, SHADOW);
      const B = this.bones, M = this.boneMatrices, n1 = fuse && k.K === K0 ? ND0 : nb;
      for (let i = 0; i < n1; i++) { const e = B[i].matrixWorld.elements, o = i * 16;
        if (!plain[i]) { _om.multiplyMatrices(B[i].matrixWorld, inv[i]).toArray(M, o); continue; }
        const tx = it[i * 3], ty = it[i * 3 + 1], tz = it[i * 3 + 2];
        M[o] = e[0]; M[o + 1] = e[1]; M[o + 2] = e[2]; M[o + 3] = 0; M[o + 4] = e[4]; M[o + 5] = e[5]; M[o + 6] = e[6]; M[o + 7] = 0; M[o + 8] = e[8]; M[o + 9] = e[9]; M[o + 10] = e[10]; M[o + 11] = 0;
        M[o + 12] = e[0] * tx + e[4] * ty + e[8] * tz + e[12]; M[o + 13] = e[1] * tx + e[5] * ty + e[9] * tz + e[13]; M[o + 14] = e[2] * tx + e[6] * ty + e[10] * tz + e[14]; M[o + 15] = 1; }
      if (n1 < nb) {      // (the skin bones: the body's place G times [M | X] times the bind's move t: [G.M | G.(M.t + X)])
        const G = groupMatrix(rag).elements, L = k.local, g0 = G[0], g1 = G[1], g2 = G[2], g4 = G[4], g5 = G[5], g6 = G[6], g8 = G[8], g9 = G[9], g10 = G[10], g12 = G[12], g13 = G[13], g14 = G[14];
        for (let j = 0; j < K0; j++) { const i = ND0 + j, o = i * 16, l = j * 12, tx = it[i * 3], ty = it[i * 3 + 1], tz = it[i * 3 + 2];
          const a0 = L[l], a1 = L[l + 1], a2 = L[l + 2], a3 = L[l + 3], a4 = L[l + 4], a5 = L[l + 5], a6 = L[l + 6], a7 = L[l + 7], a8 = L[l + 8];
          const yx = a0 * tx + a3 * ty + a6 * tz + L[l + 9], yy = a1 * tx + a4 * ty + a7 * tz + L[l + 10], yz = a2 * tx + a5 * ty + a8 * tz + L[l + 11];
          M[o] = g0 * a0 + g4 * a1 + g8 * a2; M[o + 1] = g1 * a0 + g5 * a1 + g9 * a2; M[o + 2] = g2 * a0 + g6 * a1 + g10 * a2; M[o + 3] = 0;
          M[o + 4] = g0 * a3 + g4 * a4 + g8 * a5; M[o + 5] = g1 * a3 + g5 * a4 + g9 * a5; M[o + 6] = g2 * a3 + g6 * a4 + g10 * a5; M[o + 7] = 0;
          M[o + 8] = g0 * a6 + g4 * a7 + g8 * a8; M[o + 9] = g1 * a6 + g5 * a7 + g9 * a8; M[o + 10] = g2 * a6 + g6 * a7 + g10 * a8; M[o + 11] = 0;
          M[o + 12] = g0 * yx + g4 * yy + g8 * yz + g12; M[o + 13] = g1 * yx + g5 * yy + g9 * yz + g13; M[o + 14] = g2 * yx + g6 * yy + g10 * yz + g14; M[o + 15] = 1; } }
      if (this.boneTexture !== null) this.boneTexture.needsUpdate = true; }; }
  if (rag.__rigHooked === m) return; rag.__rigHooked = m;
  rag.group.traverse(o => { if (!o.isSkinnedMesh || o.__rigHook) return; o.__rigHook = true; const ob = o.onBeforeRender, os = o.onBeforeShadow;
    const abt = o.applyBoneTransform; o.applyBoneTransform = function (i, v) { const k = rag.rig && rag.rig.skin; if (k && k.worldStale) writeWorld(rag, k); return abt.call(this, i, v); };
    const chk = (me, sh) => { const k = rag.rig && rag.rig.skin; if (k && (k.dirty || (k.cheap && !sh))) { workSkin(rag, sh); me.skeleton.update(); } };
    o.onBeforeRender = function (...a) { shadowHook(a[0]); chk(this, false); return ob.apply(this, a); };
    o.onBeforeShadow = function (...a) { shadowHook(a[0]); chk(this, true); return os.apply(this, a); }; });
}
// A body only its shadow is drawn of this frame (it's out of view, its shadow may not be): three.js draws what's in view
// first, then the shadows, so a skin still to be worked out in the shadow pass belongs to a body out of view. Its skin is
// worked out without the face's and the soft parts' small moves (a shadow doesn't show them); if a view draws it after
// all (a scope, the other eye), it's worked out again in full first.
let SHADOW = false;
function shadowHook(r) { const sm = r && r.shadowMap; if (!sm || sm.__rigWrap) return; sm.__rigWrap = true; const rn = sm.render;
  sm.render = function (...a) { SHADOW = true; try { return rn.apply(this, a); } finally { SHADOW = false; } }; }
// (window.__rigStat: how many bodies' skins were worked out and the time it took, for tests/perf)
// (shadow: how many of them for a shadow alone)
const STAT = (typeof window !== 'undefined') ? (window.__rigStat = { n: 0, ms: 0, shadow: 0 }) : { n: 0, ms: 0, shadow: 0 };
function workSkin(rag, shadowOnly) {
  const k = rag.rig.skin, t0 = performance.now(); k.dirty = false; k.cheap = !!shadowOnly;
  if (shadowOnly) { k.cheapN = k.simN; STAT.shadow++; }
  else { if (k.doneN !== k.simN - 1) k.sp.on = false;      // (not worked out in full last frame: the springs start again here)
    k.doneN = k.simN; }
  syncSkin(rag, k.cheap); k.worldStale = true;      // (the skin bones' world matrices: written when asked for, writeWorld)
  STAT.n++; STAT.ms += performance.now() - t0;
}
const DQ = { blend: 0, soft: 1, corr: 2, face: 3, finger: 4 };
// THE DIGITS (js/handrig.js): each hand's thumb and fingers found on the scan, once a model, and their skin moved onto
// fifteen of the hand's own skin bones (three a digit), so each finger bends at its own joints. rag.digits[side]: the
// joints (bind space) and their axes, for this file's skin and for js/grips.js. Off with sessionStorage rs_digits = '0'.
const HANDS = new WeakMap();
const regular = (rag, S) => { const TL = (rag.remakeFingers.thumbLine || {})[S]; return TL ? { regular: true, thumbLine: TL } : { regular: true }; };
const _pr = new Int32Array(4), _pw = new Float64Array(4);
// (a new body (tools/rig/newbody/bones.py) says where its hands' joints are and which bones they're on: every point of each hand with the bones it has)
function handsMade(rig, geo) {
  const SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, o = {};
  for (const S of ['L', 'R']) { const H = rig.hands[S], [a, b] = H.made.v, n = b - a, v = new Uint32Array(n), i = new Uint16Array(n * 4), w = new Float32Array(n * 4);
    for (let q = 0; q < n; q++) { v[q] = a + q; for (let c = 0; c < 4; c++) { i[q * 4 + c] = SI.getComponent(a + q, c); w[q * 4 + c] = SW.getComponent(a + q, c); } }
    o[S] = { S, frame: H.frame, fingers: H.made.fingers, thumb: H.made.thumb, roles: H.roles, hand: H.hand, made: true, stats: {}, fix: { v, i, w }, skin: v }; }
  return o;
}
function* bindDigits(rag, rig, geo, k) {
  if (ss('rs_digits') === '0' || !geo || !geo.index) return;
  const names = rig.bones.map(b => b.name), ND = k.ND;
  let A = HANDS.get(rig);
  if (!A && rig.hands) { A = handsMade(rig, geo); HANDS.set(rig, A); }      // (a new body's hands: known, not measured)
  if (!A) { A = handsOf({ pos: geo.attributes.position.array, idx: geo.index.array, si: geo.attributes.skinIndex.array, sw: geo.attributes.skinWeight.array, names, heads: rig.bones.map(b => b.head), joints: rig.joints, who: rig.who }, rag.remakeFingers ? { L: regular(rag, 'L'), R: regular(rag, 'R') } : {}, analyseHands); HANDS.set(rig, A); }      // (from its file, if that's here: js/bodyprep.js)      // (fingers made again: their lines laid out again where the scan's make no hand, handrig.js over.regular)
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  rag.digits = {}; rag.modelKey = rig.key || rig.who || names.length + ':' + rig.joints.tip.join(','); { const sk = skinFor(rag.modelKey); if (sk != null) rag._skinCol = new THREE.Color(sk); }
  for (const S of ['L', 'R']) {
    const h = A[S]; if (!h) continue; yield; const side = 'lArm' + S;
    // (the skin: each point of the hand onto its digit's bones)
    const F = h.fix; for (let j = 0; j < F.v.length; j++) { const v = F.v[j]; for (let c = 0; c < 4; c++) { si.array[v * 4 + c] = F.i[j * 4 + c]; sw.array[v * 4 + c] = F.w[j * 4 + c]; } }
    si.needsUpdate = sw.needsUpdate = true;
    // (the bones: each digit's three moved by its own joints; a finger bone left over rides on the hand, unless its name says)
    for (let j = 0; j < k.K; j++) if (k.kind[j] === DQ.finger && k.fside[j] === side) { k.fm[j] = 0; }
    // (a spare one (a finger's pad bones) with the segment its name says: skin the hand's new weights didn't reach (a nail,
    // a pad, a loose piece of the scan) still goes with its finger, not left behind on the hand turned inside out)
    const re = new RegExp(`^(thumb|index|middle|ring|little)_0(\\d)(_pad)?_${S.toLowerCase()}$`);
    for (let j = 0; j < k.K; j++) { const m = names[ND + j].match(re); if (m) { k.kind[j] = DQ.finger; k.fside[j] = side; k.fm[j] = 1 + DIGITS.indexOf(m[1]) * 3 + Math.min(2, Math.max(0, +m[2] - 1)); } }
    DIGITS.forEach((dn, d) => { for (let sg = 0; sg < 3; sg++) { const j = h.roles[dn + sg] - ND; if (j < 0) continue; k.kind[j] = DQ.finger; k.fside[j] = side; k.fm[j] = 1 + d * 3 + sg; } });
    // (the palm's own skin bones go with the hand alone past the wrist's crease: the scan's weights spread the forearm's
    // pull out to the knuckles, so a bent wrist dragged the middle of the palm a few millimetres across whatever it held.
    // The bend's blend is kept over the first twenty-fifth of the hand (the wrist's own crease), fading out by a sixth of it)
    { const hd = names.indexOf('hand_' + S.toLowerCase()), fr = h.frame, HL = fr.HL;
      if (hd >= 0 && hd < ND) for (let j = 0; j < k.K; j++) { if (k.kind[j] === DQ.finger) continue; let has = false, t = 0; for (let c = 0; c < 4; c++) { if (k.dw[j * 4 + c] > 0) { t += k.dw[j * 4 + c]; if (k.di[j * 4 + c] === hd) has = true; } } if (!has || !(t > 0)) continue;
        const al = ((k.head[j * 3] - fr.wrist[0]) * fr.along[0] + (k.head[j * 3 + 1] - fr.wrist[1]) * fr.along[1] + (k.head[j * 3 + 2] - fr.wrist[2]) * fr.along[2]) / HL;
        const keep = 1 - THREE.MathUtils.smoothstep(al, 0.04, 0.16); if (keep >= 1) continue;
        let o = 0; for (let c = 0; c < 4; c++) if (k.dw[j * 4 + c] > 0 && k.di[j * 4 + c] !== hd) { o += k.dw[j * 4 + c] * (1 - keep); k.dw[j * 4 + c] *= keep; }
        for (let c = 0; c < 4; c++) if (k.di[j * 4 + c] === hd && k.dw[j * 4 + c] > 0) { k.dw[j * 4 + c] += o; break; } } }
    const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]), th = h.thumb, fi = h.fingers;
    const piv = [], ax = [];
    for (const dn of DIGITS) { if (dn === 'thumb') { piv.push(V3(th.cmc), V3(th.mcp), V3(th.ip)); ax.push(V3(th.fx), V3(th.fx), V3(th.fx)); }
      else { const f = fi[dn]; piv.push(V3(f.mcp), V3(f.pip), V3(f.dip)); ax.push(V3(f.fx), V3(f.fx), V3(f.fx)); } }
    // (the hand's own skin as it is in the bind, each point with the parts it moves with (0 the hand, 1-15 a digit's
    // three segments): what js/grips.js fits a hold to. Cached with the model's analysis)
    if (!h.model) { const roleOf = new Map(); DIGITS.forEach((dn, d) => { for (let sg = 0; sg < 3; sg++) roleOf.set(h.roles[dn + sg], 1 + d * 3 + sg); });
      const at = new Map(); for (let j = 0; j < F.v.length; j++) at.set(F.v[j], j);
      const n = h.skin.length, P = new Float32Array(n * 3), pi = new Uint8Array(n * 4), pw = new Float32Array(n * 4), pos = geo.attributes.position.array;
      // (and how much of each point goes with the forearm rather than the hand (skin bones by the wrist blend the two):
      // that much of it moves against the hand when the wrist bends)
      const hd = names.indexOf('hand_' + S.toLowerCase()), fa = new Float32Array(n), sia = si.array, swa = sw.array;
      const handShare = (b) => { if (b < ND) return b === hd ? 1 : 0; const jj = b - ND; if (k.kind[jj] === DQ.finger) return 1; let t = 0, hw = 0;
        for (let c = 0; c < 4; c++) { const w = k.dw[jj * 4 + c]; if (w > 0) { t += w; if (k.di[jj * 4 + c] === hd) hw += w; } } return t > 0 ? hw / t : 1; };
      for (let q = 0; q < n; q++) { const v = h.skin[q]; P[q * 3] = pos[v * 3]; P[q * 3 + 1] = pos[v * 3 + 1]; P[q * 3 + 2] = pos[v * 3 + 2]; const j = at.get(v);
        let f = 0; for (let c = 0; c < 4; c++) { const w = swa[v * 4 + c]; if (w > 0) f += w * (1 - handShare(sia[v * 4 + c])); } fa[q] = f;
        if (j == null) { pi[q * 4] = 0; pw[q * 4] = 1; continue; }
        let m = 0; for (let c = 0; c < 4; c++) { const w = F.w[j * 4 + c]; if (!(w > 0)) continue; const r = roleOf.get(F.i[j * 4 + c]) || 0; let i = 0; while (i < m && _pr[i] !== r) i++; if (i === m) { _pr[m] = r; _pw[m++] = 0; } _pw[i] += w; }
        // (the most first; of two the same, the one met first)
        for (let c = 0; c < m; c++) { let b = -1; for (let i = 0; i < m; i++) if (_pw[i] >= 0 && (b < 0 || _pw[i] > _pw[b])) b = i; pi[q * 4 + c] = _pr[b]; pw[q * 4 + c] = _pw[b]; _pw[b] = -1; } }
      h.model = { P, pi, pw, n, fa }; }
    // (a full curl of the thumb: across the palm towards the middle finger's middle bone, as in a fist)
    const fr = h.frame, aim = new THREE.Vector3(...fr.along).multiplyScalar(0.5).addScaledVector(V3(fr.palm), 0.55).addScaledVector(V3(fr.across), -0.3).normalize();
    const thumbFist = new THREE.Quaternion().setFromUnitVectors(V3(th.d), aim);
    // (and the hand's axes the rest of the game reads (handAxes: emotes, grips, a held pint's turn) given the palm's real
    // facing off the scan, not the T-pose's palm-down guess: on an A-posed scan (Harry, Aidan O, Noah...) the guess was up
    // to 130 degrees out, so a phone 'on his palm' went on the back of his hand (js/anatomy.js, 2.31.346)
    { const ha = rag.handAxes && rag.handAxes[side]; if (ha) { const pa = V3(h.frame.palm); pa.addScaledVector(ha.along, -pa.dot(ha.along));
      if (pa.lengthSq() > 1e-6) { ha.palm.copy(pa.normalize()); ha.width.crossVectors(ha.palm, ha.along).normalize(); if (ha.width.z < 0) ha.width.negate();
        ha.curlSign = new THREE.Vector3().crossVectors(ha.width, ha.along).dot(ha.palm) > 0 ? 1 : -1; } } }
    // (how far each finger is already bent at its knuckle in the scan (towards the palm +): a curl closes it that much less,
    // so a fist's knuckles stop at a real fist's right angle, not past it (Tommy's little finger, bent a sixth in his scan,
    // folded the skin under its knuckle inside out))
    const restF = [0].concat(['index', 'middle', 'ring', 'little'].map(f => { const d = fi[f].d; return Math.atan2(d[0] * fr.palm[0] + d[1] * fr.palm[1] + d[2] * fr.palm[2], d[0] * fr.along[0] + d[1] * fr.along[1] + d[2] * fr.along[2]); }));
    // (and this hand's own fist: each finger's three bends found so its tip comes down on its own palm, a finger's
    // thickness off the skin, nothing of it through the palm. The same fixed angles for every hand left long fingers in a
    // ring round air and ones bent at the knuckle in the scan (Harry, Aidan O, Noah) in hooks past the palm)
    const fist = fistFit(h, geo, FIST_POSE[rig.who] && FIST_POSE[rig.who][S]);
    rag.digits[side] = { h, piv, ax, palm: V3(h.frame.palm), along: V3(h.frame.along), across: V3(h.frame.across), wrist: V3(h.frame.wrist), HL: h.frame.HL, q: new Float32Array(60), thumbFist, restF, fist, pack: fist && fist.pack, own: !!rag.fp };      // (own: your own arms, seen from your eyes, and Tommy's remade hands, which nobody has yet: what they hold, they hold as it was fitted. js/fingerrules.js)
  }
  if (!Object.keys(rag.digits).length) rag.digits = null;
}
// HANDS MADE AGAIN AS ONE SKIN (js/hands2.js, tools/hands/gen2.js; Tommy first, 2026-12-17). The file brings the hand's
// own joints (J2: each finger's knuckle a fifth of it back inside the palm, the thumb's base at the wrist end of its
// ball): the digits are bound again to those and to the new skin (the hold model, the fist fitted to it), each joint's
// half-turn bone (<digit>_j<n>_<side>) is driven (syncSkin: half its joint's turn, so a bent knuckle keeps its
// thickness) and every joint gets a real hand's limits (digitPose). Bodies without such a file never come here.
const HANDS2 = new WeakMap();
export function rebindDigits(rag, rig, geo, J2, n0) {
  const k = rag.rig && rag.rig.skin; if (!k || !rag.digits || !J2) return false;
  const names = rig.bones.map(b => b.name), ND = k.ND, V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  let A = HANDS2.get(rig); if (!A) { A = {}; HANDS2.set(rig, A); }
  const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
  for (const S of ['L', 'R']) { const side = 'lArm' + S, D0 = rag.digits[side], J = J2[S] && globalThis.__HANDS2_TUNE ? { ...J2[S], ...globalThis.__HANDS2_TUNE } : J2[S]; if (!D0 || !J) continue;      // (__HANDS2_TUNE: a spec's pose numbers tried without making the files again)
    let h = A[S];
    if (!h) { const h0 = D0.h, fr = h0.frame, hd = names.indexOf('hand_' + S.toLowerCase());
      h = A[S] = { ...h0, fingers: J.fingers, thumb: J.thumb, fix: { v: [], i: [], w: [] }, hands2: true, half: J.half, lim: J.lim || null };
      // (the hold model: the new skin's points, each with the parts it moves with (a joint's half-turn bone: half each of
      // the two parts it joins), one a 5mm cell and part; and how much of each goes with the forearm, by the wrist)
      const part = new Map(); DIGITS.forEach((dn, d) => { for (let sg = 0; sg < 3; sg++) { part.set(h0.roles[dn + sg], [[1 + d * 3 + sg, 1]]); if (J.half[d * 3 + sg] >= 0) part.set(J.half[d * 3 + sg], [[sg ? d * 3 + sg : 0, 0.5], [1 + d * 3 + sg, 0.5]]); } });
      const handShare = (b) => { if (b < ND) return b === hd ? 1 : 0; const jj = b - ND; if (k.kind[jj] === DQ.finger) return 1; let t = 0, hw = 0; for (let c = 0; c < 4; c++) { const w = k.dw[jj * 4 + c]; if (w > 0) { t += w; if (k.di[jj * 4 + c] === hd) hw += w; } } return t > 0 ? hw / t : 1; };
      const cell = new Set(), nw = () => ({ vs: [], P: [], pi: [], pw: [], fa: [], xi: [], xw: [] }), all = nw(), few = nw();
      // (and each point's exact parts (xi, xw): a half-turn bone its own part, 16 on (js/grips.js partMaps makes its map as syncSkin does);
      // read as half each of the two parts it sits between, a bent knuckle's skin came out up to 3mm nearer the joint than it is, and a held glass sat that far inside the palm)
      const xpart = new Map(); DIGITS.forEach((dn, d) => { for (let sg = 0; sg < 3; sg++) { xpart.set(h0.roles[dn + sg], 1 + d * 3 + sg); if (J.half[d * 3 + sg] >= 0) xpart.set(J.half[d * 3 + sg], 16 + d * 3 + sg); } });
      for (let v = J.v[0]; v < J.v[1]; v++) { const acc = new Map(), accX = new Map(); let f = 0;
        for (let c = 0; c < 4; c++) { const w = SW.getComponent(v, c); if (!(w > 0)) continue; const b = SI.getComponent(v, c); accX.set(xpart.get(b) || 0, (accX.get(xpart.get(b) || 0) || 0) + w); f += w * (1 - (part.has(b) ? 1 : handShare(b))); for (const [r, q] of part.get(b) || [[0, 1]]) acc.set(r, (acc.get(r) || 0) + w * q); }
        const L4 = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), key = L4[0][0] + ':' + Math.round(P.getX(v) / 0.005) + ',' + Math.round(P.getY(v) / 0.005) + ',' + Math.round(P.getZ(v) / 0.005);
        const X4 = [...accX.entries()], xt = X4.reduce((t, e) => t + e[1], 0) || 1, tw = L4.reduce((t, e) => t + e[1], 0) || 1, put = (o) => { o.vs.push(v); o.P.push(P.getX(v), P.getY(v), P.getZ(v)); for (let c = 0; c < 4; c++) { o.pi.push(L4[c] ? L4[c][0] : 0); o.pw.push(L4[c] ? L4[c][1] / tw : 0); o.xi.push(X4[c] ? X4[c][0] : 0); o.xw.push(X4[c] ? X4[c][1] / xt : 0); } o.fa.push(f); };
        put(all); if (!cell.has(key)) { cell.add(key); put(few); } }
      // (the fist fitted on every point of the new skin, its palm's own triangles; holds fitted on the thinned ones)
      const mk = (o) => ({ skin: Uint32Array.from(o.vs), model: { P: new Float32Array(o.P), pi: new Uint8Array(o.pi), pw: new Float32Array(o.pw), n: o.fa.length, fa: new Float32Array(o.fa), xi: new Uint8Array(o.xi), xw: new Float32Array(o.xw) } });
      h.fist2 = fistFit({ ...h, ...mk(all) }, geo, Object.assign([], J.fist || [], { thumbOn: J.thumbOn ?? 0.5, deep: J.packDeep ?? 0.08 })); Object.assign(h, mk(few)); h.modelMeshed = true; h.skin0 = null;
      // (the thumb's place on a closing fist: on the back of a finger's middle bone, wherever that finger's curl has it
      // (digitPose's own turns), from seven tenths shut to shut: on the first finger alone, across the first and the
      // middle, or on the middle finger alone (a hand that points). For each: its two joints bent until its tip is as far
      // from its base as that place is, its base swung to put it there, and turned about that line until its pad lies on
      // the fingers (facing the palm), inside what a real thumb's base turns and near the step before. And where it waits
      // while the fingers close: that last place swung out past the first finger's side, half open, so it never crosses
      // the fingers' way in. Worked out once, from the joints and the fist's own fit)
      const th = h.thumb, C = V3(th.cmc), M = V3(th.mcp), I = V3(th.ip), Tp = V3(th.tip), fx = V3(th.fx), pad = V3(th.pad), pn = V3(fr.palm), cone = (J.lim ? J.lim.thumb[0] : 55) * Math.PI / 180, RD = Math.PI / 180;
      const placeOn = (d, c) => { const f = h.fingers[DIGITS[d]], a = h.fist2 && h.fist2[d]; if (!f || !a) return null; const cc = Math.min(1, c) * (0.75 + 0.25 * Math.min(1, c)), a1 = Math.pow(cc, CURL_POW[0]) * a[0] * RD, a2 = cc * a[1] * RD, pk = ((h.fist2.pack && h.fist2.pack[d]) || 0) * smooth(Math.min(1, c));
        const ax = V3(f.fx), e1 = V3(f.pip).sub(V3(f.mcp)), l1 = e1.length(), l2 = V3(f.dip).distanceTo(V3(f.pip)), back = new THREE.Vector3().crossVectors(e1.normalize(), ax), u = (v, t) => v.clone().applyAxisAngle(pn, pk).applyAxisAngle(ax, t);
        const nf = u(back, a1 + a2), at = V3(f.mcp).addScaledVector(u(e1, a1), l1).addScaledVector(u(e1, a1 + a2), l2 * 0.55).addScaledVector(nf, f.r + (J.thumbOff ?? 0.05) * fr.HL); at.face = nf; return at; };      // (.face: the way that bone's back faces there)
      const solve = (tgt, near) => { if (!tgt) return null; const face = tgt.face || pn, q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = new THREE.Vector3(), want = tgt.distanceTo(C); let bf = 0, bd = Infinity;
        const tipAt = (f) => { q1.setFromAxisAngle(fx, f * 0.55); q2.setFromAxisAngle(fx, f * 0.8); return p.copy(Tp).sub(I).applyQuaternion(q2).add(I).sub(M).applyQuaternion(q1).add(M); };
        for (let i = 0; i <= 48; i++) { const f = -0.35 + 2.35 * i / 48, e = Math.abs(tipAt(f).distanceTo(C) - want); if (e < bd) { bd = e; bf = f; } }
        const d0 = tipAt(bf).clone().sub(C).normalize(), d1 = tgt.clone().sub(C).normalize(), sw = new THREE.Quaternion().setFromUnitVectors(d0, d1), padB = pad.clone().applyQuaternion(q2).applyQuaternion(q1);
        let best = sw, bs = -Infinity;
        for (let i = 0; i < 72; i++) { const q0 = new THREE.Quaternion().setFromAxisAngle(d1, i * Math.PI / 36).multiply(sw), ang = 2 * Math.acos(Math.min(1, Math.abs(q0.w))), sc = -padB.clone().applyQuaternion(q0).dot(face) - Math.max(0, ang - cone) * 4 - ang * 0.3 - (near ? q0.angleTo(near) * 0.6 : 0); if (sc > bs) { bs = sc; best = q0; } }
        return [best, q1.clone(), q2.clone()]; };
      // (the fingers come in from in front of where it ends up, so it can't be on their backs until they're nearly shut:
      // it comes round beside the first finger as they close (its tip by the side of that finger's middle bone, its pad
      // to it), then over the last of the closing slides across onto them, lifted over the first finger's corner. With it
      // closing too the fingers are shut a little before the end (fEnd), so it lands on fingers that are there)
      const fEnd = J.fistEnd ?? 0.9, fin2 = (c) => Math.min(1, c / fEnd), TC = [0.76, 0.78, 0.8, 0.82, 0.84, 0.86, 0.88, 0.9, 0.92, 0.94, 0.96, 0.98, 1], mixOn = J.thumbOn ?? 0.5, acT = V3(fr.across), offT = (J.thumbOff ?? 0.05) * fr.HL;
      const sOf = (c) => smooth((c - TC[0]) / (1 - TC[0])), lift = (c) => (J.thumbLift ?? 0.06) * fr.HL * Math.pow(Math.sin(Math.PI * sOf(c)), 0.8);
      const beside = (c, d) => { const a = placeOn(d, fin2(c)), f = h.fingers[DIGITS[d]]; if (!a) return null; const b = a.clone().addScaledVector(a.face, -(f.r + offT) + (J.thumbSide ? J.thumbSide[1] : 0) * fr.HL).addScaledVector(acT, f.r + th.r * (J.thumbSide ? J.thumbSide[0] : 0.9)); b.face = acT; return b; };
      const table = (at0, d = 1) => { const at = (c) => { const t = at0(fin2(c)), b = beside(c, d); if (!t || !b) return t; const k = sOf(c), f = t.face, r = b.clone().lerp(t, k).addScaledVector(f, lift(c)); r.face = b.face.clone().lerp(f, k).normalize(); return r; }, r = []; let near = null; for (let i = TC.length - 1; i >= 0; i--) { const s = solve(at(TC[i]), near); if (!s) return null; near = s[0]; r[i] = s; } return r; };
      const onI = table(c => placeOn(1, c)), onIM = table(c => { const a = placeOn(1, c), b = placeOn(2, c); if (!a || !b) return a; const r = a.clone().lerp(b, mixOn); r.face = a.face.clone().lerp(b.face, mixOn).normalize(); return r; }), onM = table(c => placeOn(2, c), 2);
      // (its named places: a turn of its base from where the scan has it towards the hand's own line, and its two joints' bends)
      const d0 = V3(th.d).normalize(), U = V3(fr.along), ac = V3(fr.across), TP = J.thumbPose || {}, bends = (b) => [new THREE.Quaternion().setFromAxisAngle(fx, (b ? b[0] : 0) * RD), new THREE.Quaternion().setFromAxisAngle(fx, (b ? b[1] : 0) * RD)];
      const aimed = (p, dflt) => { p = p || dflt; const t = U.clone().multiplyScalar(Math.cos(p.out * RD)).addScaledVector(ac, Math.sin(p.out * RD)).addScaledVector(pn, Math.sin((p.fwd || 0) * RD)).normalize(), q = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(d0, t), p.k ?? 1); if (p.roll) q.premultiply(new THREE.Quaternion().setFromAxisAngle(t, p.roll * RD * (fr.thumbSign || 1))); return [q, ...bends(p.bend)]; };      // (roll: the thumb turned about its own line at its base, as a real one's is as it comes round: its two joints then bend the other way round)
      h.thumbSet = onIM ? { TC, fEnd, onI, onIM, onM, open: aimed(TP.open, { out: 0, k: 0.4 }), rest: aimed(TP.rest, { out: 14, fwd: 12, bend: [10, 14] }), up: aimed(TP.up, { out: 21, fwd: -5, roll: 38, bend: [15, 8] }) } : null;
      // (a new body's hand (tools/studio/emotes/fist.py): its own shapes, open, at rest and shut, each joint's turn worked out on its skin; the thumb waits out of the way while the fingers shut, then comes down over them)
      if (J.keys) { const K = J.keys, q3 = (a) => a.map(x => new THREE.Quaternion(...x)), way = (to) => TC.map(c => q3(K.wait).map((q, i) => q.slerp(new THREE.Quaternion(...to[i]), sOf(c)))); h.keys = { open: K.open.map(q3), rest: K.rest.map(q3), fist: K.fist.map(q3) }; h.keys.share = h.keys.rest.map((q, d) => q.map((x, i) => Math.min(0.9, x.angleTo(h.keys.open[d][i]) / Math.max(0.1, h.keys.fist[d][i].angleTo(h.keys.open[d][i])))));      // (share: how much of a fist the relaxed hand already is, so a light curl doesn't come on top of it)
        h.thumbSet = { ...h.thumbSet, TC, fEnd, onI: way(K.over), onIM: way(K.fist[0]), onM: way(K.fist[0]), open: h.keys.open[0], rest: h.keys.rest[0], up: aimed(null, { out: 62, fwd: 4, bend: [-4, -8] }) };      // (up: thumbs up, stood out from the hand. The worked-out hands' own lay along the fingers on these, and looked tucked away)
        h.fist2 = h.fist2 || [null]; h.fist2.thumbAt = h.fist2.thumbAt || true; }
      h.thumbFist2 = J.keys ? h.keys.fist[0][0].clone() : onIM ? onIM[TC.length - 1][0].clone() : new THREE.Quaternion(); }
    DIGITS.forEach((dn, d) => { for (let sg = 0; sg < 3; sg++) { const j = J.half[d * 3 + sg] - ND; if (j < 0) continue; k.kind[j] = DQ.finger; k.fside[j] = side; k.fm[j] = 16 + d * 3 + sg; } });
    const th = h.thumb, fi = h.fingers, fr = h.frame, piv = [], ax = [];
    for (const dn of DIGITS) { if (dn === 'thumb') { piv.push(V3(th.cmc), V3(th.mcp), V3(th.ip)); ax.push(V3(th.fx), V3(th.fx), V3(th.fx)); } else { const f = fi[dn]; piv.push(V3(f.mcp), V3(f.pip), V3(f.dip)); ax.push(V3(f.fx), V3(f.fx), V3(f.fx)); } }
    const restF = [0].concat(['index', 'middle', 'ring', 'little'].map(f => { const d = fi[f].d; return Math.atan2(d[0] * fr.palm[0] + d[1] * fr.palm[1] + d[2] * fr.palm[2], d[0] * fr.along[0] + d[1] * fr.along[1] + d[2] * fr.along[2]); }));
    rag.digits[side] = { ...D0, h, piv, ax, q: new Float32Array(60), thumbFist: h.thumbFist2, restF, fist: h.fist2, pack: h.fist2 && h.fist2.pack, thumbSet: h.thumbSet, remade: true, half: true, own: true, keys: h.keys || null, lim: h.lim, rest: J.rest || [[18, 24, 12], [22, 27, 14], [27, 31, 16], [32, 35, 18]], couple: J.couple || null, restK: 1, fit: null }; }
  const ix = (f) => Int16Array.from([...Array(k.K).keys()].filter(f));
  k.iBlend = ix(j => k.kind[j] !== DQ.finger); k.iFace = ix(j => k.kind[j] === DQ.face); k.iFinger = ix(j => k.kind[j] === DQ.finger); k.fcN = 31; k.fc = null;
  return true;
}
// the shortest distance between two line segments a0-a1, b0-b1 (THREE.Vector3s)
const _sd = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function segDist(a0, a1, b0, b1) {
  const u = _sd[0].subVectors(a1, a0), v = _sd[1].subVectors(b1, b0), w = _sd[2].subVectors(a0, b0), a = u.dot(u), b = u.dot(v), c = v.dot(v), d = u.dot(w), e = v.dot(w), D = a * c - b * b;
  let s = D > 1e-12 ? Math.max(0, Math.min(1, (b * e - c * d) / D)) : 0, t = c > 1e-12 ? (b * s + e) / c : 0;
  if (t < 0) { t = 0; s = a > 1e-12 ? Math.max(0, Math.min(1, -d / a)) : 0; } else if (t > 1) { t = 1; s = a > 1e-12 ? Math.max(0, Math.min(1, (b - d) / a)) : 0; }
  return _sd[3].copy(a0).addScaledVector(u, s).distanceTo(_sd[4].copy(b0).addScaledVector(v, t));
}
// (a fist's long loops, over plain lists and in functions of their own: a little list or Vector3 for every triangle and point was most
// of what making a body threw away. The sums are three.js's own (Vector3, Triangle.closestPointToPoint, applyQuaternion), step for step)
// The part each point of a hand mostly moves with
function mostly(M) { const D = new Uint8Array(M.n); for (let q = 0; q < M.n; q++) { let bp = 0, bw = -1; for (let c = q * 4; c < q * 4 + 4; c++) if (M.pw[c] > bw) { bw = M.pw[c]; bp = M.pi[c]; } D[q] = bp; } return D; }
// How many of the hand's own points face the palm's way (n)
function facing(M, D, skin, NR, n) { const nx = n.x, ny = n.y, nz = n.z; let m = 0; for (let q = 0; q < M.n; q++) { if (D[q] !== 0) continue; const v = skin[q] * 3; if (NR[v] * nx + NR[v + 1] * ny + NR[v + 2] * nz > 0.3) m++; } return m; }
// The palm's own triangles, fifteen numbers each: its corners, the way it faces, its middle. qOf: which of the hand's points each point of the skin is (+1)
function palmTris(M, D, qOf, ia, nT, NR, n) { const nx = n.x, ny = n.y, nz = n.z, out = [];
  for (let t = 0; t < nT; t++) { const a = ia ? ia[t * 3] : t * 3, b = ia ? ia[t * 3 + 1] : t * 3 + 1, c = ia ? ia[t * 3 + 2] : t * 3 + 2, A = qOf[a] - 1, B = qOf[b] - 1, C = qOf[c] - 1;
    if (A < 0 || B < 0 || C < 0 || D[A] !== 0 || D[B] !== 0 || D[C] !== 0) continue;
    let x = 0 + NR[a * 3] + NR[b * 3] + NR[c * 3], y = 0 + NR[a * 3 + 1] + NR[b * 3 + 1] + NR[c * 3 + 1], z = 0 + NR[a * 3 + 2] + NR[b * 3 + 2] + NR[c * 3 + 2]; const s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); x *= s; y *= s; z *= s; if (x * nx + y * ny + z * nz < 0.2) continue;
    const P = M.P; for (let i = 0; i < 3; i++) out.push(P[A * 3 + i]); for (let i = 0; i < 3; i++) out.push(P[B * 3 + i]); for (let i = 0; i < 3; i++) out.push(P[C * 3 + i]); out.push(x, y, z); for (let i = 0; i < 3; i++) out.push((P[A * 3 + i] + P[B * 3 + i] + P[C * 3 + i]) * (1 / 3)); }
  return Float64Array.from(out); }
// Those of them near a finger's line (from at, across way w: no further than far)
function bandOf(T, at, w, far) { const out = []; for (let t = 0; t < T.length; t += 15) if (Math.abs((T[t + 12] - at.x) * w.x + (T[t + 13] - at.y) * w.y + (T[t + 14] - at.z) * w.z) < far) out.push(t); return out; }
// The nearest point of those triangles to P: [how far, which side of the triangle P is]
function nearTris(T, band, P) { const x = P.x, y = P.y, z = P.z; let bd = Infinity, bs = 0;
  for (let i = 0; i < band.length; i++) { const t = band[i], ax = T[t], ay = T[t + 1], az = T[t + 2], bx = T[t + 3], by = T[t + 4], bz = T[t + 5], cx = T[t + 6], cy = T[t + 7], cz = T[t + 8], ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; let px, py, pz;
    const d1 = ux * (x - ax) + uy * (y - ay) + uz * (z - az), d2 = vx * (x - ax) + vy * (y - ay) + vz * (z - az), d3 = ux * (x - bx) + uy * (y - by) + uz * (z - bz), d4 = vx * (x - bx) + vy * (y - by) + vz * (z - bz), d5 = ux * (x - cx) + uy * (y - cy) + uz * (z - cz), d6 = vx * (x - cx) + vy * (y - cy) + vz * (z - cz), vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (d1 <= 0 && d2 <= 0) { px = ax; py = ay; pz = az; } else if (d3 >= 0 && d4 <= d3) { px = bx; py = by; pz = bz; }      // (at a corner)
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); px = ax + ux * v; py = ay + uy * v; pz = az + uz * v; }      // (on an edge)
    else if (d6 >= 0 && d5 <= d6) { px = cx; py = cy; pz = cz; }
    else if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); px = ax + vx * w; py = ay + vy * w; pz = az + vz * w; }
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); px = bx + (cx - bx) * w; py = by + (cy - by) * w; pz = bz + (cz - bz) * w; }
    else { const k = 1 / (va + vb + vc), v = vb * k, w = vc * k; px = ax + ux * v + vx * w; py = ay + uy * v + vy * w; pz = az + uz * v + vz * w; }      // (inside it)
    const ex = px - x, ey = py - y, ez = pz - z, q = ex * ex + ey * ey + ez * ez; if (q < bd) { bd = q; bs = (x - px) * T[t + 9] + (y - py) * T[t + 10] + (z - pz) * T[t + 11]; } }
  return [Math.sqrt(bd), bs]; }
// A finger's thickness: how far its skin is from its line (from at, along e) over its middle, on average (0: none there)
function thickness(M, D, d, at, e, L) { const x0 = at.x, y0 = at.y, z0 = at.z, ex = e.x, ey = e.y, ez = e.z, lo = 0.2 * L, hi = 0.85 * L; let rs = 0, rn = 0;
  for (let q = 0; q < M.n; q++) { const b = D[q]; if (b < 1 + d * 3 || b > 3 + d * 3) continue; const x = M.P[q * 3] - x0, y = M.P[q * 3 + 1] - y0, z = M.P[q * 3 + 2] - z0, t = x * ex + y * ey + z * ez; if (t < lo || t > hi) continue; const px = x + ex * -t, py = y + ey * -t, pz = z + ez * -t; rs += Math.sqrt(px * px + py * py + pz * pz); rn++; }
  return rn ? rs / rn : 0; }
// Points (three numbers each) turned by q about a, then put down round b, into out
function turned(pts, a, q, b, out) { const { x: ax, y: ay, z: az } = a, { x: qx, y: qy, z: qz, w: qw } = q, { x: bx, y: by, z: bz } = b;
  for (let i = 0; i < pts.length; i += 3) { const vx = pts[i] - ax, vy = pts[i + 1] - ay, vz = pts[i + 2] - az, tx = 2 * (qy * vz - qz * vy), ty = 2 * (qz * vx - qx * vz), tz = 2 * (qx * vy - qy * vx);
    out[i] = vx + qw * tx + qy * tz - qz * ty + bx; out[i + 1] = vy + qw * ty + qz * tx - qx * tz + by; out[i + 2] = vz + qw * tz + qx * ty - qy * tx + bz; }
  return out; }
// The least distance between two lots of points
function apart(A, B) { let m = Infinity; for (let i = 0; i < A.length; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2]; for (let j = 0; j < B.length; j += 3) { const dx = x - B[j], dy = y - B[j + 1], dz = z - B[j + 2], q = dx * dx + dy * dy + dz * dz; if (q < m) m = q; } } return Math.sqrt(m); }
// A fist fitted to one hand (bind space; see above): per finger [knuckle, middle, end joint] degrees, or null (no palm found)
function fistFit(h, geo, tune) {
  const M = h.model, nA = geo.attributes.normal, fr = h.frame, HL = fr.HL; if (!M || !nA) return null;
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]), n = v3(fr.palm), wr = v3(fr.wrist), acr = v3(fr.across), P = new THREE.Vector3(), part = mostly(M), NR = numbers(nA);
  if (facing(M, part, h.skin, NR, n) < 20) return null;
  // (the palm as a surface: its own triangles (the hand's skin all round, facing the palm's way), not only its points: the
  // scans' palms are big coarse triangles with few points between the knuckles and the heel, so a fingertip on the palm
  // was 'nowhere near it' and every fit fell back to the plain shape (2026-12-14))
  const qOf = new Int32Array(geo.attributes.position.count); for (let q = 0; q < M.n; q++) qOf[h.skin[q]] = q + 1;
  const ia = geo.index ? geo.index.array : null, tris = palmTris(M, part, qOf, ia, ia ? ia.length / 3 : geo.attributes.position.count / 3, NR, n);
  let ix = null; const geo4 = [], out = [null], alg0 = v3(fr.along), rest = (d) => Math.atan2(d.dot(n), d.dot(alg0)) * 180 / Math.PI;
  ['index', 'middle', 'ring', 'little'].forEach((fn, k) => { const f = h.fingers[fn], d = k + 1, mcp = v3(f.mcp), e1 = v3(f.d).normalize(), e2 = new THREE.Vector3().crossVectors(v3(f.fx), e1).normalize();
    const l1 = mcp.distanceTo(v3(f.pip)), l2 = v3(f.pip).distanceTo(v3(f.dip)), l3 = v3(f.dip).distanceTo(v3(f.tip)), ac0 = mcp.clone().sub(wr).dot(acr);
    // (the finger's thickness: its skin's distance from its line)
    const r = Math.min(0.06 * HL, Math.max(0.035 * HL, thickness(M, part, d, mcp, e1, f.L) || 0.045 * HL));
    // (the palm's own triangles near this finger's line; the nearest point of them to a point of the curl, and which side of it)
    const fxv = v3(f.fx), band = bandOf(tris, mcp, fxv, 2.5 * r + 0.04 * HL);
    const near = (x, y) => nearTris(tris, band, P.copy(mcp).addScaledVector(e1, x).addScaledVector(e2, y));
    // (curled until it touches, as a real fist closes: the knuckle to a real fist's right angle from the hand's own line
    // (a little more each finger out to the little one), then the middle and end joints together (the end joint about
    // two thirds of the middle one) on to a real fist's, short of where the fingertip would sink into the palm's skin
    // further than its pad gives (four tenths of its thickness: hidden in the palm, as a real fist's pads press in) or the
    // middle bone would go into it.
    // The old search for the nearest palm point fell back to one fixed shape on nearly every hand, and on the hands with
    // thick palms below a high knuckle (Alfie, Connor, Ian) its fingers hung in loops under the palm: claws)
    const R = Math.PI / 180, MCP = { index: 84, middle: 88, ring: 91, little: 94 }[fn], a1 = Math.max(20, MCP - rest(e1));
    const u = (t) => [Math.cos(t * R), Math.sin(t * R)], U1 = u(a1), J2 = [l1 * U1[0], l1 * U1[1]];
    const shape = (a2) => { const a3 = 0.64 * a2, U2 = u(a1 + a2), U3 = u(a1 + a2 + a3), J3 = [J2[0] + l2 * U2[0], J2[1] + l2 * U2[1]]; return [J3, [J3[0] + l3 * U3[0], J3[1] + l3 * U3[1]], a3]; };
    const inside = (A, B) => { let w = -Infinity; for (const s of [0.35, 0.7, 1]) { const [g, sd] = near(A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s); w = Math.max(w, sd < 0 && g < 2 * r ? r + g : r * 0.85 - g); } return w; };
    let best = null;
    for (let a2 = 80; a2 <= 104; a2 += 2) { const [J3, Tp, a3] = shape(a2), [gT, sT] = near(Tp[0], Tp[1]);
      if ((sT < 0 && gT > 0.4 * r && gT < 2 * r) || inside(J2, J3) > 0.2 * r) break;
      best = [a1, a2, a3]; }
    if (!best) best = [a1, 80, 0.64 * 80];
    // (a hand set by eye where this still came out wrong (js/anatomy.js FIST_POSE): its knuckle bend from the hand's line)
    if (tune && tune[k]) best = [tune[k][0] - rest(e1), tune[k][1], tune[k][2]];
    const ok = !!best; out.push(ok ? best : null);
    // (the thumb's place in this fist: over the first finger's middle bone, on its outside: a real fist's thumb lies
    // across it and shuts the curl from the side)
    geo4[d] = { mcp, pip: v3(f.pip), dip: v3(f.dip), e1, e2, l1, l2, r, fx: v3(f.fx) }; if (k === 0) ix = geo4[d]; });
  // (neighbours closed alike, as a real fist's are: each finger's bends a half its own and a quarter each neighbour's)
  const sm = out.map((b, d) => { if (!b || !d) return b; const nb = [out[d - 1], out[d + 1]].filter(x => x && x !== out[0]);
    return b.map((a, j) => nb.length ? a * 0.5 + nb.reduce((t, x) => t + x[j], 0) * 0.5 / nb.length : a); });
  for (let d = 1; d < sm.length; d++) out[d] = sm[d];
  // (and pressed together side by side, as a real fist's fingers are: each finger turned in or out across the palm (about
  // the palm's normal at its knuckle, before it curls, so it stays turned all the way round) until its skin touches the
  // next finger's over its middle bone (the fist's face), no further than their thicknesses (as capsules) let them into
  // each other, out from the middle finger. The scans' fingers are parted at the web and fan out, and curled as they were they sat apart
  // in a row of separate sausages with gaps (Tommy, Alfie, Ian, Connor); one closed only from the ring finger on, never
  // apart, and the first finger never (Chloe's hooked out from the rest). Hands rework stage 5, 2026-12-14)
  out.pack = [0, 0, 0, 0, 0]; out.gap = [0, 0, 0, 0, 0];
  if (out[2] && geo4[2]) { const R = Math.PI / 180, nrm = v3(fr.palm), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
    // (each finger's own skin over its middle bone, as it is in the bind: the face of the fist, where they press together)
    const pts = [null, [], [], [], []]; for (let q = 0; q < M.n; q++) { const b = part[q], d = Math.floor((b - 1) / 3), sg = (b - 1) % 3; if (b < 4 || sg !== 1 || !geo4[d]) continue;
      pts[d].push(M.P[q * 3], M.P[q * 3 + 1], M.P[q * 3 + 2]); }
    for (let d = 1; d <= 4; d++) { const st = Math.max(1, Math.ceil(pts[d].length / 3 / 220)); pts[d] = Float64Array.from(pts[d].filter((x, i) => Math.floor(i / 3) % st === 0)); }
    const buf = pts.map(p => p && new Float64Array(p.length));
    // (that skin as the closed finger has it, turned pk across the palm: the bones' turns as digitPose makes them)
    const pose = (d, pk) => { const g = geo4[d], [a1, a2] = out[d]; qa.setFromAxisAngle(g.fx, a1 * R).multiply(qb.setFromAxisAngle(nrm, pk)); qc.copy(qa).multiply(qb.setFromAxisAngle(g.fx, a2 * R));
      return turned(pts[d], g.pip, qc, g.pip.clone().sub(g.mcp).applyQuaternion(qa).add(g.mcp), buf[d]); };
    const cap = (d, pk) => { const g = geo4[d], [a1, a2] = out[d]; qa.setFromAxisAngle(g.fx, a1 * R).multiply(qb.setFromAxisAngle(nrm, pk)); qc.copy(qa).multiply(qb.setFromAxisAngle(g.fx, a2 * R));
      const J1 = g.pip.clone().sub(g.mcp).applyQuaternion(qa).add(g.mcp); return [g.mcp.clone().lerp(J1, 0.45), J1, g.dip.clone().sub(g.pip).applyQuaternion(qc).add(J1)]; };
    const capGap = (A, B, rr) => Math.min(segDist(A[0], A[1], B[0], B[1]), segDist(A[1], A[2], B[1], B[2]), segDist(A[0], A[1], B[1], B[2]), segDist(A[1], A[2], B[0], B[1])) - rr;
    const fit = (d, ref) => { if (!out[d] || !geo4[d] || !out[ref] || !pts[d].length || !pts[ref].length) return;
      const B = pose(ref, out.pack[ref]).slice(), CB = cap(ref, out.pack[ref]), rr = geo4[d].r + geo4[ref].r, touch = 0.012 * HL, deep = -(tune && tune.deep != null ? tune.deep : 0.3) * rr;
      const gap = (pk) => apart(pose(d, pk), B), over = (pk) => capGap(cap(d, pk), CB, rr);
      // (towards the next finger: the way its skin comes nearer; no more than a real fist's fingers turn in, a sixth of a right angle: one that still isn't touching there is left
      // where it was (its skin's nearest the other finger somewhere else: turned on it'd cross over))
      // (the little finger goes with the ring finger first (one turned in to the middle finger left it 7-15 mm out on its own: Alfie, Tommy, Ronnie,
      // Ethan, Ben), and turns in further than the others: a real fist's little finger closes in most, about a quarter of a right angle)
      const b0 = d === 4 ? out.pack[ref] : 0, dir = gap(b0 + 0.05) < gap(b0 - 0.05) ? 1 : -1, MAXP = d === 4 ? 0.4 : 0.3; let pk = b0;
      if (gap(b0) > touch) { let best = b0, bg = gap(b0); while (Math.abs(pk - b0) < MAXP && gap(pk) > touch && over(pk) > deep) { pk += 0.02 * dir; const q = gap(pk); if (q < bg) { bg = q; best = pk; } }
        if (gap(pk) > touch && over(pk) > deep) pk = d === 4 ? best : b0; }
      else while (Math.abs(pk - b0) < MAXP && over(pk) < deep) pk -= 0.02 * dir;
      out.pack[d] = pk; out.gap[d] = gap(pk) / HL; };
    fit(1, 2); fit(3, 2); fit(4, 3); }
  // (worked out with the first finger as it's closed in the end (after its neighbours', and turned in against the next), turned about its own bending axis)
  if (ix) { const R = Math.PI / 180, pn = v3(fr.palm);
    const on = (d) => { const g = geo4[d], [a1, a2] = out[d] || CURL_DEG[DIGITS[d]], pk = (out.pack && out.pack[d]) || 0, u = (t) => g.e1.clone().applyAxisAngle(pn, pk).applyAxisAngle(g.fx, t * R);
      return g.mcp.clone().addScaledVector(u(a1), g.l1).addScaledVector(u(a1 + a2), g.l2 * 0.55).addScaledVector(g.e2.clone().applyAxisAngle(pn, pk), g.r + 0.05 * HL); };
    out.thumbAt = on(1);
    // (hands made again (js/hands2.js): the thumb's pad part way over to the middle finger, where a shut fist's lies; and its place on the middle finger alone, for a hand that points)
    if (tune && tune.thumbOn != null && geo4[2]) { out.thumbAtM = on(2); out.thumbAt.lerp(out.thumbAtM, tune.thumbOn); }
    // (where the thumb's own bend can't take its tip that near its root (js/anatomy.js thumbIK: its two joints together,
    // as far as a fist's go), slid across the fist's face towards the middle finger, where a real thumb lies too, until it
    // can: Chloe's, Lewis's and Harry's targets were nearer the root than their thumbs fold, and the thumb was left out beside the fist)
    const th = h.thumb; if (th && geo4[2]) { const C = v3(th.cmc), Mj = v3(th.mcp), Ij = v3(th.ip), tp = v3(th.tip), fx = v3(th.fx), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
      let lo = Infinity, hi = 0; for (let i = 0; i <= 24; i++) { const f = -0.35 + 2.35 * i / 24; qa.setFromAxisAngle(fx, f * 0.55); qb.setFromAxisAngle(fx, f * 0.8);
        const dd = tp.clone().sub(Ij).applyQuaternion(qb).add(Ij).sub(Mj).applyQuaternion(qa).add(Mj).distanceTo(C); lo = Math.min(lo, dd); hi = Math.max(hi, dd); }
      const A = out.thumbAt, B = on(2), ok = (p) => { const dd = p.distanceTo(C); return dd > lo - 0.002 && dd < hi + 0.002; };
      if (!ok(A)) { let got = false; for (let k = 0.25; k <= 1.001 && !got; k += 0.25) { const p = A.clone().lerp(B, k); if (ok(p)) { out.thumbAt = p; got = true; } }
        // (none that near: the first finger's, out along the line from the root as far as the thumb folds: its pad just
        // in front of the fist, not out beside it, and still over the first finger with the middle one up (the finger emote))
        if (!got && lo + 0.002 < hi && A.distanceTo(C) < lo) out.thumbAt = C.clone().add(A.clone().sub(C).setLength(lo + 0.003)); } } }
  return out.some(x => x) ? out : null;
}
// A hand's fifteen joint turns (bind space, x y z w each; thumb CMC MCP IP, then each finger's MCP PIP DIP) as posed:
// hp.grip (a held thing's, js/grips.js) faded in by hp.gw (each digit its own share: they close one after another), over
// the plain curl the rest of the game sets (hp.curl, the middle finger's hp.mid, or each digit's own: hp.fc)
const I4 = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _dq2 = new THREE.Quaternion(), _dq3 = new THREE.Quaternion();
// (a plain curl c of each joint: degrees at a full curl; the little finger curls a little more than the index, the
// thumb comes across the palm)
const _cp = new Float32Array(5), COUPLE_AT = [1, 0.5, 0.2];      // (a dragged finger: its knuckle most)
const OPEN_DEG = [14, 6, 3];      // (a hand opened wide: each finger's knuckle, middle and end joints back past straight)
const CURL_POW = [0.8, 1, 1.35];      // (how each joint's share of a curl goes with it: knuckle first, end joint last)
const CURL_DEG = { thumb: [28, 30, 35], index: [72, 90, 55], middle: [78, 95, 60], ring: [82, 98, 62], little: [86, 100, 64] };
export function digitPose(rag, side, out) {
  const D = rag.digits[side], hp = rag.handPose && rag.handPose[side]; if (!hp) return out.fill(0);
  const fc = hp.fc, g = hp.grip, gw = hp.gw, op = hp.open || 0;
  // (hands made again: a hand nobody's posing rests, its fingers curled a little and more towards the little one, the
  // thumb in beside the first finger (D.rest, D.thumbSet.rest), eased in and out over a few frames; and the fingers
  // drag their neighbours as a real hand's do (the ring and little fingers most, the first finger not at all): one bent
  // right over alone pulled the web to its neighbour out to 20mm)
  let rk = 0, cp = null;
  if (D.rest) { const fn = rag.frameNo, df = fn == null ? 1 : D.restAt == null ? 60 : Math.max(0, Math.min(60, fn - D.restAt)), want = fc ? (hp.pwFc === fc ? 1 - hp.pw : 0) : 1; D.restAt = fn;
    rk = D.restK = want < (D.restK ?? 1) ? want : (D.restK ?? 1) + (want - (D.restK ?? 1)) * (1 - Math.pow(0.8, df));      // (a pose takes the hand over as it's asked for; let go, the hand relaxes over a few frames)
    const r = fc ? fc : [hp.curl, hp.curl, hp.mid, hp.curl, hp.curl], K = D.couple || [0.08, 0.12, 0.2, 0.22];
    cp = _cp; cp[0] = 0; cp[1] = 0; cp[2] = Math.max(0, K[0] * r[3] - r[2]); cp[3] = Math.max(0, K[1] * r[2] - r[3], K[2] * r[4] - r[3]); cp[4] = Math.max(0, K[3] * r[3] - r[4]); for (let d = 2; d < 5; d++) cp[d] = Math.max(0, cp[d] + Math.min(0, r[d])); }
  // (hands made again: with the thumb closing too, the fingers are shut a little before the end: it comes over them last)
  const kEnd = D.thumbSet && !g ? smooth(((fc ? fc[0] : hp.curl) - 0.5) / 0.3) : 0;
  DIGITS.forEach((dn, d) => {
    const c0 = fc ? fc[d] : d === 2 ? hp.mid : hp.curl, own = (c0 > 0 || (cp && cp[d] > 0)) && D.fist && D.fist[d], deg = own || CURL_DEG[dn];
    for (let sg = 0; sg < 3; sg++) {
      const o = (d * 3 + sg) * 4, c = cp && cp[d] > 0 ? Math.max(0, c0) + cp[d] * COUPLE_AT[sg] : kEnd > 0 && d > 0 && c0 > 0 && c0 < 1 ? c0 + (Math.min(1, c0 / D.thumbSet.fEnd) - c0) * kEnd : c0;
      // (the thumb swung across the palm only as the hand closes into a fist: a hand at rest (a walk's 0.3) leaves it where
      // the scan has it, lying along the side of the hand, joined to it by the skin between: swung, that skin's pulled out)
      if (dn === 'thumb' && sg === 0) _dq.identity().slerp(D.thumbFist, (c < 0 ? Math.max(-0.3, c) : smooth((c - 0.35) / 0.65)) * 0.85);
      // (and a finger a little straighter than its share of a fist while it's only half closed (a hand at rest bent a
      // sixth less), a fist the same: the scans' coarse fingers bent further fold their palm side's skin inside out)
      // (closing, the knuckle leads and the end joint follows (each joint's share of the curl a power of it): all three
      // in step left a half-shut hand hooked at the ends round air, a claw (hands rework stage 5, 2026-12-14))
      else if (D.keys) { const K = D.keys, k = c > 0 ? Math.pow(Math.min(1, c) * (0.75 + 0.25 * Math.min(1, c)), CURL_POW[sg]) : 0; _dq.copy(K.open[d][sg]); if (rk > 0.001) _dq.slerp(K.rest[d][sg], rk); if (k > 0) { const m = rk * K.share[d][sg]; if (k > m) _dq.slerp(K.fist[d][sg], (k - m) / (1 - m)); } else if (c < 0) _dq.premultiply(_dq3.setFromAxisAngle(D.ax[d * 3 + sg], inLimit(D, d, sg, c * deg[sg] * Math.PI / 180))); }
      else { let a = (c > 0 ? Math.pow(Math.min(1, c) * (0.75 + 0.25 * Math.min(1, c)), CURL_POW[sg]) * Math.max(1, c) : c) * deg[sg] * Math.PI / 180 - (sg === 0 && D.restF && !own && c > 0 ? Math.max(0, Math.min(0.26, D.restF[d])) * Math.min(1, c) : 0);
        if (rk > 0.001 && d > 0) a = Math.max(a, D.rest[d - 1][sg] * rk * Math.PI / 180);
        _dq.setFromAxisAngle(D.ax[d * 3 + sg], inLimit(D, d, sg, a)); }
      // (and turned in against the next finger as it closes (D.pack, above): a fist, not a row of fingers apart)
      if (sg === 0 && d > 0 && !D.keys && D.pack && D.pack[d] && c > 0) _dq.multiply(_dq3.setFromAxisAngle(D.palm, D.pack[d] * smooth(Math.min(1, c))));
      // (opened, taking hold of something (js/grips.js): the fingers straight and a little back, the thumb already
      // swung round to where it'll hold)
      if (op > 0) { if (d === 0 && sg === 0) { if (g) _dq3.set(g[o], g[o + 1], g[o + 2], g[o + 3]); else _dq3.identity().slerp(D.thumbFist, -0.3); }
        else _dq3.setFromAxisAngle(D.ax[d * 3 + sg], d ? -OPEN_DEG[sg] * Math.PI / 180 : 0);
        _dq.slerp(_dq3, Math.min(1, op)); }
      const w = g ? (gw && gw.length ? gw[d] : gw == null ? 1 : +gw) : 0;
      if (w > 0) { _dq2.set(g[o], g[o + 1], g[o + 2], g[o + 3]); if (w >= 1) _dq.copy(_dq2); else _dq.slerp(_dq2, w); }
      out[o] = _dq.x; out[o + 1] = _dq.y; out[o + 2] = _dq.z; out[o + 3] = _dq.w;
    }
  });
  // (the thumb's tip put on a point of what the hand holds: a phone's screen, swiped: js/anatomy.js thumbOn)
  // (a fist's thumb across the first finger's middle bone (above), as the two close together; not while it holds something)
  if (D.fist && D.fist.thumbAt && !(g && (gw && gw.length ? gw[0] : gw == null ? 1 : +gw) > 0) && !(op > 0)) { const cT = fc ? fc[0] : hp.curl, cI = fc ? fc[1] : hp.curl, w = smooth((Math.min(cT, cI) - 0.55) / 0.4);
    // (hands made again: the thumb's own worked-out place on the fist (rebindDigits): on the middle finger while the first one points, across both in a fist)
    if (D.thumbSet) { const TS = D.thumbSet, cM = fc ? fc[2] : hp.mid, n = TS.TC.length - 1, cAll = Math.min(cI, cM, fc ? Math.min(fc[3], fc[4]) : hp.curl);
      const to = (set, ws) => { if (!set || !(ws > 0)) return; for (let sg = 0; sg < 3; sg++) { const o = sg * 4; _dq.set(out[o], out[o + 1], out[o + 2], out[o + 3]).slerp(set[sg], Math.min(1, ws)); out[o] = _dq.x; out[o + 1] = _dq.y; out[o + 2] = _dq.z; out[o + 3] = _dq.w; } };
      const at = (tb, tb2, mix, cF, ws) => { if (!tb || !(ws > 0)) return; const x = Math.max(0, Math.min(n, (cF - TS.TC[0]) / (TS.TC[n] - TS.TC[0]) * n)), i = Math.min(n - 1, Math.floor(x)), f = x - i;
        for (let sg = 0; sg < 3; sg++) { const o = sg * 4; _dq2.copy(tb[i][sg]).slerp(tb[i + 1][sg], f); if (tb2 && mix > 0) _dq2.slerp(_dq3.copy(tb2[i][sg]).slerp(tb2[i + 1][sg], f), mix); _dq.set(out[o], out[o + 1], out[o + 2], out[o + 3]).slerp(_dq2, Math.min(1, ws)); out[o] = _dq.x; out[o + 1] = _dq.y; out[o + 2] = _dq.z; out[o + 3] = _dq.w; } };
      // (open, it sits a little in from where the scan has it; at rest, in beside the first finger; left open on a shut
      // fist it stands up along the forearm's line (thumbs up): each a turn of its base inside what a real one's turns)
      const wT = 1 - smooth(cT / 0.35), wUp = wT * smooth((cAll - 0.45) / 0.4);
      to(TS.open, wT * (1 - rk)); to(TS.rest, rk * (1 - smooth((cT - 0.3) / 0.3))); to(TS.up, wUp);
      // (closing with the fingers it comes over them in one arc: its place on the first two fingers' middle bones (on the
      // middle finger alone while the first one points), held off them by less and less as they shut, down onto them at the end)
      for (const k of [1, 0]) { const cF = Math.min(k ? cM : cI, cT / 0.6), gate = k ? 1 - smooth((cI - 0.2) / 0.3) : 1, wOn = smooth((cF - 0.35) / (TS.TC[0] - 0.35)) * gate;
        if (k) at(TS.onM, null, 0, cF, wOn); else at(TS.onI, TS.onIM, smooth((cM - 0.5) / 0.3), cF, wOn); } }
    else if (w > 0) thumbIK(D, I4, D.fist.thumbAt, w, out, 1.25); }
  if (hp.thumbAt && rag.holds && rag.holds[side] && rag.holds[side].bake) thumbIK(D, rag.holds[side].bake.T, hp.thumbAt, hp.thumbW ?? 1, out);
  // (a real hand's limits, everybody's the same (js/fingerrules.js): a digit a hold has is only kept inside them, as the hold was fitted;
  // the rest ease into them. An empty hand nobody's posing has its thumb in by the first finger, taken there and back over a few frames)
  const w0 = g ? Math.max(gw && gw.length ? gw[0] : gw == null ? 1 : +gw, op) : 0, fn = rag.frameNo, df = fn == null || D.inAt == null ? 60 : Math.max(0, Math.min(60, fn - D.inAt));
  const want = (fc ? (hp.pwFc === fc ? 1 - hp.pw : 0) : 1) * (1 - smooth(((fc ? fc[0] : hp.curl) - 0.35) / 0.3)) * (1 - Math.min(1, w0)) * (1 - Math.min(1, op)); D.inAt = fn; D.inK = want + ((D.inK ?? want) - want) * Math.pow(0.85, df);
  for (let d = 0; d < 5; d++) _held[d] = g ? Math.max(0, Math.min(1, d ? (gw && gw.length ? gw[d] : gw == null ? 1 : +gw) : w0)) : 0;
  return fingerRules(D, out, _held, D.inK * (1 - Math.max(_held[0], Math.min(1, op))));
}
const _held = new Float32Array(5);
// (a plain curl's own turn held to the joint's limits before it's made: asked for three fists, a turn past half a circle
// would read as one the other way)
const inLimit = (D, d, sg, a) => { if (!D.lim) return Math.max(-2.8, Math.min(2.8, a)); const L = d ? D.lim.finger[sg] : D.lim.thumb[sg]; return Math.max(L[0] * Math.PI / 180, Math.min(L[1] * Math.PI / 180, a)); };
// ---- FACE EXPRESSIONS (2.31.378): smile, sad, angry, surprise and talking, on the face's own skin bones (mouth corners,
// lips, cheeks, lids, brows, forehead: tools/rig/detail.py lays them out on every rigged face). Each expression moves each
// of those bones a few millimetres in its own way (EXPR below: up, out to its side, forwards), worked out once per body
// from the bones' names and scaled by the face's size; at run time they're eased in and out and added in the face's pass
// (syncSkin step 2), so the skin between follows smoothly. A few multiply-adds for ~55 bones, only on faces in view.
//   setFace(rag, { smile, sad, angry, surprise, talk, jaw, brow, shut }, secs)   (0..1 each; talk: how hard he's talking;
//                                 secs: how long it holds before easing back out, or until clearFace / the next setFace)
//   clearFace(rag)
// An emote's own face (rag.emoteFace: emotekit face()) can carry the same keys; the stronger of the two wins each key.
const EXPR = {      // per bone name prefix: [up, out, forward] in mm for each expression at 1 (kept natural: a real face moves a few mm)
  smile: { mouth_corner: [4.5, 2.6, -0.8], lip_upper_02: [0.6, 0.6, 0], lip_upper_03: [1.3, 1.2, -0.2], lip_lower_02: [0.4, 0.5, 0], lip_lower_03: [1.3, 1.2, -0.2],
    cheek_01: [1.6, 0.6, 0.6], cheek_02: [1, 0.4, 0.4], cheek_03: [2.4, 1.3, 0.6], cheek_04: [1, 0.6, 0], lid_lower: [0.8, 0, 0.1], nostril: [0.3, 0.3, 0] },
  sad: { mouth_corner: [-5, -0.8, -0.4], lip_upper_03: [-1.2, -0.2, 0], lip_lower_01: [0.6, 0, 0.9], lip_lower_02: [-0.4, 0, 0.6], lip_lower_03: [-2.2, -0.2, 0],
    cheek_03: [-1.4, -0.4, 0], cheek_04: [-1.1, 0, 0], brow_01: [3.4, -0.8, 0.4], brow_02: [1.1, 0, 0], brow_03: [-1, 0, 0], forehead_01: [1.1, 0, 0], lid_upper: [-0.6, 0, 0] },
  angry: { brow_01: [-2.4, -3, 1], brow_02: [-1.2, -1.3, 0.4], brow_03: [0.5, -0.2, 0], forehead_01: [-0.8, 0, 0], forehead_02: [-0.6, -0.5, 0], lid_upper: [-0.4, 0, 0],
    lid_lower: [0.6, 0, 0], mouth_corner: [-3.2, -1, -0.4], lip_upper_01: [-0.4, 0, -0.3], lip_upper_02: [-0.3, 0.1, -0.1], lip_upper_03: [-0.7, 0, -0.1], lip_lower_01: [0.7, 0, -0.3],
    lip_lower_02: [0.6, 0, -0.2], lip_lower_03: [-0.1, 0, 0], nostril: [0.6, 0.7, 0], cheek_01: [1.3, 0.2, 0.2], cheek_03: [-0.8, 0, 0], cheek_04: [-0.8, 0, 0] },
  surprise: { brow_01: [3.6, 0, 0.3], brow_02: [4.4, 0, 0.4], brow_03: [3.8, 0, 0], forehead_01: [1.4, 0, 0], forehead_02: [1.9, 0, 0], lid_upper: [1.6, 0, 0.1],
    lid_lower: [-0.8, 0, 0], nostril: [0.3, 0.2, 0], cheek_03: [-0.4, -0.7, 0], cheek_04: [-0.7, -0.4, 0],
    // (the mouth an 'O': the corners drawn in and forward, the lips rounded and pushed forward a little)
    mouth_corner: [0.3, -3.6, 1.3], lip_upper_01: [1, 0, 1.2], lip_upper_02: [0.9, -0.9, 1.1], lip_upper_03: [0.4, -1.3, 0.8],
    lip_lower_01: [-0.6, 0, 1.2], lip_lower_02: [-0.5, -0.9, 1.1], lip_lower_03: [-0.2, -1.3, 0.8] },
  // (two gags, for an emote only (Noah's ONE BITE): the mouth stretched as wide as it goes, the jaw right down (syncSkin); cheeks stuffed full)
  gape: { mouth_corner: [-3, 11, -2], lip_upper_01: [6, 0, 1], lip_upper_02: [5.6, 3, 0.8], lip_upper_03: [3, 7.5, 0], lip_lower_01: [-3, 0, 0], lip_lower_02: [-3, 3, 0], lip_lower_03: [-2.5, 7.5, 0],
    cheek_01: [1.8, 2, 0], cheek_02: [0, 4, 0], cheek_03: [0, 6, 0], cheek_04: [-2, 5, 0], nostril: [1.6, 1.4, 0] },
  full: { mouth_corner: [0.4, -1.5, 1.6], lip_upper_01: [-1.6, 0, 1.2], lip_upper_02: [-1.6, -0.3, 1.2], lip_upper_03: [-1, -0.6, 1.4], lip_lower_01: [4.4, 0, 1.6], lip_lower_02: [4, -0.3, 1.6], lip_lower_03: [2.6, -0.6, 1.4],
    cheek_01: [1.5, 6, 5], cheek_02: [0, 11, 9], cheek_03: [0, 13, 11], cheek_04: [1.5, 11, 5] },
};
const EXN = Object.keys(EXPR), EX_SURPRISE = EXN.indexOf('surprise'), EX_GAPE = EXN.indexOf('gape');
function faceExpressions(k, names, B, ND, J) {
  const K = k.K, fs = Math.min(1.1, Math.max(0.85, (J.top[1] - J.head[1]) / 0.25)) * 0.001 * 2.0;      // (mm, by the face's size; x2: each bone carries only part of the skin round it, so the skin moves about 40% of its bones' way)
  k.ex = new Float32Array(K * 3 * EXN.length); k.exOn = false;
  for (let j = 0; j < K; j++) {
    const nm = names[ND + j]; if (k.kind[j] !== DQ.face) continue; const side = nm.endsWith('_l') ? 1 : nm.endsWith('_r') ? -1 : 0;      // (by name: a face sits a little off the model's middle line)
    EXN.forEach((e, q) => { const T = EXPR[e]; const key = Object.keys(T).find(p => nm === p || nm.startsWith(p + '_')); if (!key) return;
      const [u, o, f] = T[key], at = (q * K + j) * 3; k.ex[at] = o * side * fs; k.ex[at + 1] = u * fs; k.ex[at + 2] = f * fs; k.exOn = true; });
  }
}
export function setFace(rag, f, secs) { rag.faceExpr = { ...f, left: secs || 0 }; }      // (for secs of the game's own time (0: until cleared))
export function clearFace(rag) { rag.faceExpr = null; }
function* bindSkin(rag, rig, geo) {
  const B = rig.bones, ND = rig.drivers, K = B.length - ND, names = B.map(b => b.name), J = rig.joints;
  const k = { K, ND, head: new Float32Array(K * 3), n: new Float32Array(K * 3), di: new Int16Array(K * 4), dw: new Float32Array(K * 4), kind: new Uint8Array(K),
    spring: new Int16Array(K).fill(-1), jaw: new Float32Array(K), blink: new Float32Array(K), brow: new Float32Array(K), breath: new Float32Array(K),
    corrJ: new Int16Array(K).fill(-1), gain: new Float32Array(K), fseg: new Int8Array(K).fill(-1), fmid: new Uint8Array(K), fside: [], fm: new Uint8Array(K) };
  const soft = rig.soft || {}, springs = [], joints = [], jkey = {};
  const boneIdx = (n) => { const i = names.indexOf(n); if (i >= 0 && i < ND) return i; const p = rag.parts[n]; return p ? rag.list.indexOf(p) : -1; };
  for (let j = 0; j < K; j++) {
    const b = B[ND + j], p = b.p || {};
    k.head.set(b.head, j * 3); k.n.set(b.n || [0, 1, 0], j * 3);
    (b.c || []).slice(0, 4).forEach(([i, w], q) => { k.di[j * 4 + q] = i; k.dw[j * 4 + q] = w; });
    k.kind[j] = DQ[b.kind] || 0;
    const tag = b.kind === 'soft' ? p.tag : b.kind === 'face' ? null : p.soft;      // (the face's chins and cheeks: no springs, they lagged the head: faceRigid)
    if (tag === 'hem' || tag === 'shorts') (k.hems || (k.hems = [])).push(j, tag === 'hem' ? 1 : 0.5);
    if (tag && soft[tag]) { k.spring[j] = springs.length; springs.push(soft[tag]); }
    k.jaw[j] = p.jaw || 0; k.blink[j] = p.blink || 0; k.brow[j] = p.brow || 0; k.breath[j] = p.breath || 0;
    if (p.in) (k.drawn || (k.drawn = [])).push(j, boneIdx('chest'), boneIdx('uArm' + p.in[0].toUpperCase()), p.in[0] === 'l' ? 1 : -1, p.in[1], p.in[2], p.in[3]);      // (a new body's, tools/rig/newbody/bones.py behind)
    if (p.up) (k.risen || (k.risen = [])).push(j, boneIdx('chest'), boneIdx('uArm' + p.up[0].toUpperCase()), p.up[0] === 'l' ? 1 : -1, p.up[1], p.up[2], p.up[3]);      // (and under the arm, as it goes up: bones.py armpits)
    if (b.kind === 'corr') { const key = p.joint.join('|'); if (!(key in jkey)) { jkey[key] = joints.length; joints.push(p.joint.map(boneIdx)); } k.corrJ[j] = jkey[key]; k.gain[j] = p.gain || 0; }
    if (b.kind === 'finger') { k.fseg[j] = p.seg; k.fmid[j] = p.mid ? 1 : 0; k.fside[j] = 'lArm' + (p.side === 'l' ? 'L' : 'R'); k.fm[j] = k.fmid[j] * 3 + k.fseg[j]; }
  }
  faceRigid(k, names, J, geo);
  faceExpressions(k, names, B, ND, J);
  const alone = rag.girdle && rag.bindOpts.alone;      // (this body has a girdle and the model's others haven't: ownShoulders)
  yield; if (!rig.own) {      // (own: a new body's shares are its own, as its film was made with: nothing here to put right)
    if (!alone) { shoulderSkin(rag, rig, k, names); yield* shoulderLayers(rag, k, names, geo); } yield;
    yield* limbRigid(rag, k, names, geo, rig.armfill > 1); if (alone) shoulderSkin(rag, rig, k, names); yield; }
  yield* bindDigits(rag, rig, geo, k); yield;
  // (the bones by the work they need: syncSkin runs one tight pass for each)
  const ix = (f) => Int16Array.from([...Array(K).keys()].filter(f));
  k.iBlend = ix(j => k.kind[j] !== DQ.finger); k.iFace = ix(j => k.kind[j] === DQ.face); k.iFinger = ix(j => k.kind[j] === DQ.finger);
  // (and the blended ones packed by how many drivers each has, fewest first: the blend's inner loop then runs the same
  // number of times bone after bone, with no empty slots to skip)
  { const cnt = (j) => { let c = 0; for (let q = 0; q < 4; q++) if (k.dw[j * 4 + q] > 0) c++; return c; };
    const ord = [...k.iBlend].filter(j => cnt(j) > 0).sort((a, b) => cnt(a) - cnt(b) || a - b), tot = ord.reduce((s, j) => s + cnt(j), 0);
    k.pJ = Int16Array.from(ord); k.pC = Uint8Array.from(ord.map(cnt)); k.pD = new Int16Array(tot); k.pW = new Float32Array(tot); let o = 0;
    for (const j of ord) for (let q = 0; q < 4; q++) if (k.dw[j * 4 + q] > 0) { k.pD[o] = k.di[j * 4 + q] * 8; k.pW[o] = k.dw[j * 4 + q]; o++; } }
  k.iPush = ix(j => k.kind[j] === DQ.corr || k.breath[j]); k.iSpring = ix(j => k.spring[j] >= 0); k.t3 = new Float32Array(K * 3);
  const S = springs.length;
  k.sp = { f: new Float32Array(springs.map(s => s[0])), z: new Float32Array(springs.map(s => s[1])), max: new Float32Array(springs.map(s => s[2])), x: new Float32Array(S * 3), v: new Float32Array(S * 3), pt: new Float32Array(S * 3), on: false };
  k.joints = joints; k.jang = new Float32Array(joints.length);
  k.hinge = new THREE.Vector3(0, J.head[1] + 0.082, J.head[2] - 0.035);
  // (the gape's own shares of the jaw: that far down, the chin's three rows have to go together and the front of the neck give
  // with them, or the skin between them tears)
  k.jawG = new Float32Array(k.jaw); const more = [];
  for (let j = 0; j < K; j++) { const nm = names[ND + j]; if (/^chin_0/.test(nm)) k.jawG[j] = /_[lr]$/.test(nm) ? 0.64 : 0.7;
    const m = /^neck_0([123])_/.exec(nm); if (m) { const f = (k.head[j * 3 + 2] - k.hinge.z) / 0.07; k.jawG[j] = [0, 0.25, 0.52, 0.64][m[1]] * Math.min(1, Math.max(0, f)); if (k.jawG[j] > 0.01) more.push(j); } }
  k.iGape = Int16Array.from([...k.iFace, ...more]);
  k.flen = Math.hypot(J.tip[0] - J.knuckle[0], J.tip[1] - J.knuckle[1], J.tip[2] - J.knuckle[2]);
  k.hand = { lArmL: names.indexOf('hand_l'), lArmR: names.indexOf('hand_r') };
  // the drivers' moves this frame: as dual quaternions (8 numbers) and as matrices (for the scaled ones)
  k.dq = new Float32Array(ND * 8); k.dm = new Float32Array(ND * 16); k.scaled = new Uint8Array(ND);
  k.local = new Float32Array(K * 12);       // each skin bone's move (3x3 + where its head goes), the body's own space
  k.face = { jaw: 0, blink: 0, lids: 0, nextBlink: 2 + Math.random() * 3, bt: -1, chew: 0, brow: 0, ex: new Float32Array(EXN.length), talkT: Math.random() * 9, talkJ: 0 };
  k.breath0 = { ph: Math.random() * 6, e: 0, last: null };
  rag.rig.skin = k;
}
// ---- THE CHIN GOES WITH THE HEAD (the owner, 2.31.252: "characters' chins move differently to the rest of their head").
// The 32-bone weights blend the head into the neck across a level band at the head joint's height (rig_character.py) and
// a skin bone's drivers are those weights where it sits, but the chin hangs down into that band (Ronnie's bottom chin was
// 90% neck, his middle one 57%), and the neck turns half as far as the head: the chin stayed behind as the head turned or
// nodded, by 2.5-8cm at a full turn. So each skin bone near the head has the head's share worked out again from where it is:
// everything above a line from just under the chin at the front to the base of the skull at the back is all head (the
// face, chin and jaw rigid on it, like the eyes; the jaw still opens on its hinge), and below that line the head's share
// falls away over CHIN_W to what the bone had (the neck turns under the chin). The chin's bottom is found on the face's
// mid-line (the scan cut at x = 0): the first height below the mouth where the front of the face is CHIN_BACK behind the
// mouth's. tests/chin.test.mjs (every body, head turned, nodded and tilted, chewing, eating and talking)
const CHIN_W = 0.05, CHIN_BACK = 0.04, SKULL_Y = 0.035, NAPE_Z = -0.1;
export function chinLine(geo, J) {      // { y, z }: the chin's bottom and the mouth's front, from the head joint (m), or null
  const P = geo && geo.attributes.position; if (!P) return null;
  if (geo.userData && geo.userData.chinLine !== undefined) return geo.userData.chinLine;      // (once a model: every copy of a body shares it)
  return (geo.userData || {}).chinLine = cutChin(geo, P, J);
}
function cutChin(geo, P, J) {
  const X = P.array, hy = J.head[1], hz = J.head[2], ST = 0.002, front = new Map(), ix = geo.index ? geo.index.array : null, nt = ix ? ix.length : P.count;
  const put = (y, z) => { const r = Math.round(y / ST); if (!(front.get(r) >= z)) front.set(r, z); };
  for (let t = 0; t + 2 < nt; t += 3) {
    let n = 0, y0 = 0, z0 = 0, y1 = 0, z1 = 0;
    for (let e = 0; e < 3; e++) { const a = (ix ? ix[t + e] : t + e) * 3, b = (ix ? ix[t + (e + 1) % 3] : t + (e + 1) % 3) * 3, xa = X[a], xb = X[b];
      if ((xa > 0) === (xb > 0) || xa === xb) continue; const u = xa / (xa - xb), y = X[a + 1] + u * (X[b + 1] - X[a + 1]) - hy, z = X[a + 2] + u * (X[b + 2] - X[a + 2]) - hz;
      if (n++) { y1 = y; z1 = z; } else { y0 = y; z0 = z; } }
    if (n !== 2 || Math.max(y0, y1) < -0.12 || Math.min(y0, y1) > 0.08) continue;
    const m = Math.max(1, Math.ceil(Math.abs(y1 - y0) / ST)); for (let i = 0; i <= m; i++) put(y0 + (y1 - y0) * i / m, z0 + (z1 - z0) * i / m);
  }
  let zf = -Infinity, r0 = 0; for (let r = Math.round(0.02 / ST); r <= Math.round(0.045 / ST); r++) if (front.get(r) > zf) { zf = front.get(r); r0 = r; }
  if (!isFinite(zf)) return null;
  for (let r = r0; r > Math.round(-0.08 / ST); r--) if (front.has(r) && front.get(r) < zf - CHIN_BACK) return { y: (r + 0.5) * ST, z: zf };      // (down from there)
  return null;
}
// ---- THE LIMBS ARE STRAIGHT BETWEEN THEIR JOINTS (the owner, 2026-12-07: forearms "curve like a rubber tube, sagging
// between the elbow and the wrist"; and shins straight, bones their length). The rig tool's geodesic weights spread each
// joint along the bones either side: a third of the way down a forearm a skin bone was still 35-50% upper arm and its far
// half 30-65% hand, a thigh's middle took the hips with it, so a bent joint bowed the limb next to it. So each skin bone
// on a limb has its drivers' shares worked out again from where it sits along it:
//   - a HINGE (elbow, knee): the bone above's share falls away over JA above the joint to JB below it (the bend is at the
//     joint: its correctives keep its volume), blended into the bone's own weights over JR above that band;
//   - the far end's crease (the wrist, the ankle) and a ball joint (the shoulder, the hip) are left on the bone's own
//     weights: the new ones eased in over a ramp clear of them (the palm's skin starts a little before the wrist, and on
//     the forearm's share there it lagged off what the hand held; a shoulder or hip is muscle and cloth that moves both
//     ways);
//   - the limb's own bones have all the rest (the forearm's split between its twist bone and its own bone as the skin bone
//     had it, else by how far down it is: the roll spreads from the elbow to the wrist, as the radius turns round the
//     ulna, no candy wrapper, no bend). Nothing else moves it (an arm hung by the hips had its forearm 5-17% on the hips
//     and spine, so the walk dragged it).
// Then THE SKIN'S OWN POINTS (each is on up to four skin bones): a point on the limb on a skin bone with more of another
// bone in it than where the point is calls for (the elbow's rings reached 10% of the way down Lewis's forearm, the palm's
// up Connor's) has that bone's share handed to the nearest skin bone that moves as the point should.
// A point's place along a limb is from the nearer of the limb and the one next to it: a model with its elbows bent
// (Lewis's, Aidan's, Oliver's) has the inside of its upper arm, by the crook of the elbow, a few cm along the forearm's
// line and off it (taken as forearm, it was torn off the arm above it). Every rigged body, at load (tests/forearm.test.mjs)
const ELB_A = 0.04, ELB_B = 0.035, ELB_RAMP = 0.035, WRI_A = 0.035, WRI_RAMP = 0.04, ARM_R = 0.1;
const KNE_A = 0.07, KNE_B = 0.06, KNE_RAMP = 0.04, ANK_A = 0.04, ANK_RAMP = 0.04, SHIN_R = 0.12;
// (the shoulder's skin eased onto the upper arm over the deltoid's length (14cm) where the arm's long enough to keep some
// of it whole above the elbow's band, else over 8cm: eased in over 8cm, Tommy's arm raised to his mouth folded the top of
// its sleeve inside out)
const SHO_A = 0.1, SHO_RAMP = 0.14, SHO_CORE = 0, HIP_A = 0.14, HIP_RAMP = 0.08, THIGH_R = 0.16;
const _tr = new Float64Array(2);
const ARMRING = /^(upperarm|forearm|elbow_corr|wrist_corr)_[lr]_/, LEGRING = /^(thigh|shin|knee_corr)_[lr]_/;
function limbSpecs(rag, names, ND) {
  const out = [], idx = (n) => { const i = names.indexOf(n); return i >= 0 && i < ND ? i : -1; };
  for (const S of ['L', 'R']) {
    const s = S.toLowerCase(), P = (n) => rag.parts[n + S], ha = rag.handAxes && rag.handAxes['lArm' + S], fa = rag.footAxes && rag.footAxes['lLeg' + S];
    const U = idx('upperarm_' + s), UT = idx('upperarm_twist_' + s), F = idx('forearm_' + s), FT = idx('forearm_twist_' + s), HD = idx('hand_' + s);
    const TH = idx('thigh_' + s), THT = idx('thigh_twist_' + s), SH = idx('shin_' + s), FO = idx('foot_' + s);
    const fg = [idx('fingers_' + s), idx('middle_' + s)].filter(i => i >= 0);
    if (P('uArm') && P('lArm') && ha && [U, UT, F, FT, HD].every(i => i >= 0)) {
      const sh = P('uArm').def.a, el = P('lArm').def.a, wr = ha.wrist;
      // (not on a model rigged with its elbow bent square (Lewis's, 96 degrees; the rest 4-26): the crook's skin is on both
      // bones there, and its upper arm's rings taken whole tore at the crease)
      if (el.clone().sub(sh).angleTo(wr.clone().sub(el)) < 0.8) out.push({ key: 'upper arm', a: sh, b: el, next: [el, wr], mid: [U, UT], prox: null, dist: [], re: /^upperarm_[lr]_/, R: ARM_R, start: SHO_A, ramp1: sh.distanceTo(el) - ELB_A - 0.005 - SHO_A - SHO_RAMP >= SHO_CORE ? SHO_RAMP : 0.08, end: ELB_A, ramp2: 0.005 });      // (to the elbow's band: the forearm's takes it from there)
      out.push({ key: 'forearm', a: el, b: wr, prev: sh, mid: [F, FT], prox: [U, UT], dist: [HD, ...fg], re: ARMRING, R: ARM_R, JA: ELB_A, JB: ELB_B, JR: ELB_RAMP, end: WRI_A, ramp2: WRI_RAMP, split: true }); }
    if (P('uLeg') && P('lLeg') && [TH, THT, SH].every(i => i >= 0)) {
      const hip = P('uLeg').def.a, kn = P('lLeg').def.a, an = fa ? fa.ankle : P('lLeg').def.b;
      out.push({ key: 'thigh', a: hip, b: kn, next: [kn, an], mid: [TH, THT], prox: null, dist: [], re: /^thigh_[lr]_/, R: THIGH_R, start: HIP_A, ramp1: HIP_RAMP, end: KNE_A, ramp2: 0.005 });      // (to the knee's band)
      out.push({ key: 'shin', a: kn, b: an, prev: hip, mid: [SH], prox: [TH, THT], dist: FO >= 0 ? [FO] : [], re: LEGRING, R: SHIN_R, JA: KNE_A, JB: KNE_B, JR: KNE_RAMP, end: ANK_A, ramp2: ANK_RAMP }); }
  }
  return out;
}
// (each body's geometry is a clone of the model's, done once each: a mark in its userData was the model's own (three.js
// shares userData between a geometry and its clones), so only the first body made from a model had its limbs' weights
// worked out and every later one kept the model's (2.31.429; hidden while the hands were made: those come from the first))
const LIMB_DONE = new WeakSet();
export const limbStats = { made: 0, kept: 0 }; const LIMB_KEPT = new Map();      // (what they came to, by a sum of everything they were worked out from: the last 20 people's)
// (two sums over every bit of the lot: the skin's points, bones and shares, the skin bones' own, and where the limbs are)
function limbSign(P, si, sw, k, specs) {
  let a = 0x811c9dc5, b = 0x9e3779b9; const f = new Float32Array(1), u = new Uint32Array(f.buffer), one = (x) => { a = Math.imul(a ^ x, 16777619); b = Math.imul(b + x | 0, 1597334677) ^ (b >>> 15); };
  for (const A of [P, si, sw, k.di, k.dw, k.head, k.kind]) { if (!A) continue; one(A.length); if (!ArrayBuffer.isView(A)) { for (const x of A) { f[0] = x; one(u[0]); } continue; }
    // (its bytes, four at a time)
    const n = A.byteLength >> 2, B = A.byteOffset % 4 ? new Int32Array(A.slice().buffer, 0, n) : new Int32Array(A.buffer, A.byteOffset, n); let c = a | 0, d = b | 0; for (let i = 0; i < n; i++) { const x = B[i]; c = Math.imul(c ^ x, 16777619); d = Math.imul((d + x) | 0, 1597334677) ^ (d >>> 15); } a = c | 0; b = d | 0;
    for (let i = (n << 2) / A.BYTES_PER_ELEMENT; i < A.length; i++) one(A[i]); }
  const num = (x) => { f[0] = x; one(u[0]); }, any = (x) => { if (typeof x === 'number') num(x); else if (x && x.isVector3) { num(x.x); num(x.y); num(x.z); } else if (Array.isArray(x)) { one(x.length); x.forEach(any); } else if (typeof x === 'boolean') one(+x); };
  for (const sp of specs) for (const q of ['skip', 'a', 'b', 'prev', 'next', 'mid', 'prox', 'dist', 'R', 'JA', 'JB', 'JR', 'start', 'end', 'ramp1', 'ramp2', 'split', 'L', 'v0', 'v1']) { one(q.length); any(sp[q]); }
  return `${a >>> 0}.${b >>> 0}.${P.length}.${k.K}.${k.ND}`;
}
// THE SHOULDER'S SKIN WHERE THE SHOULDER IS (a body whose bind has its measured joint and girdle, squad.js rig.bind). The
// model's weights were made round the rig tool's joint, further out: Chloe's top of the arm was only half the arm's 9cm
// past her real shoulder, and whole 18cm past, so with the arm hanging it stayed out sideways, a corner like a pad's.
// Handed from the girdle to the arm over SKIN_IN before the joint to SKIN_OUT past it, along the arm's own line (never less
// the arm's than the model had it); what's further than SKIN_R1 from that line (the ribs, the chest) keeps its own.
// And the collarbone's turn (its weights never moved anything till the girdle did: Chloe's whole bust was on it, and none of
// the skin by her collar): from nothing at the side of the neck to all of it at the shoulder's tip, and from all of it
// at the joint's height to nothing GIRDLE_LOW under it: the bust and ribs are the chest's
const GIRDLE_LOW = 0.11, NECK_SIDE = 0.045;
// (behind the joint more of it is the arm's: SKIN_BACK further in, and SKIN_WIDE wider. Left the chest's, the back of the
// shoulder stayed where it was with the arm brought across the body, and stood up in a sharp corner of T-shirt)
const SKIN_IN = 0.06, SKIN_OUT = 0.1, SKIN_R0 = 0.085, SKIN_R1 = 0.12, SKIN_BACK = 0.03, SKIN_WIDE = 0.6;
function shoulderSkin(rag, rig, k, names) {
  if (!rag.girdle) return; const DI = k.di, DW = k.dw, H = k.head, d = new THREE.Vector3(), p = new THREE.Vector3();
  for (const S of ['L', 'R']) { const s = S.toLowerCase(), D = rag.parts['uArm' + S].def, L = D.a.distanceTo(D.b), U = names.indexOf('upperarm_' + s), T = names.indexOf('upperarm_twist_' + s), F = new Set(['forearm_', 'forearm_twist_', 'hand_', 'fingers_', 'middle_'].map(n => names.indexOf(n + s)));
    d.copy(D.b).sub(D.a).normalize(); if (U < 0 || T < 0) continue;
    const CL = names.indexOf('clavicle_' + s), CH = names.indexOf('chest'), sg = S === 'L' ? 1 : -1, ARM = new Set([U, T, ...F, names.indexOf('head'), names.indexOf('neck')]), w0 = new Map();      // (what the arm, the neck and the head move stays theirs)
    if (CL >= 0 && CH >= 0) for (let j = 0; j < k.K; j++) { if (k.kind[j] === DQ.face || k.kind[j] === DQ.finger) continue;
      const x = H[j * 3] * sg; if (x <= 0) continue; w0.clear(); let arm = 0, c0 = 0, rest = 0;
      for (let q = 0; q < 4; q++) { const i = DI[j * 4 + q], w = DW[j * 4 + q]; if (!(w > 0)) continue; if (ARM.has(i)) arm += w; else if (i === CL) c0 += w; else rest += w; w0.set(i, (w0.get(i) || 0) + w); }
      const g = smooth((x - NECK_SIDE) / (Math.abs(D.a.x) - 0.01 - NECK_SIDE)) * smooth((H[j * 3 + 1] - D.a.y + GIRDLE_LOW) / GIRDLE_LOW), c1 = (1 - arm) * g; if (Math.abs(c1 - c0) < 1e-3 || c0 + rest < 1e-3) continue;
      // (the trunk's other bones share what's left as they did; the chest's when there were none)
      const left = 1 - arm - c1; for (const [i, w] of w0) if (!ARM.has(i) && i !== CL) w0.set(i, w * left / Math.max(1e-6, rest)); if (rest < 0.02) { for (const i of [...w0.keys()]) if (!ARM.has(i)) w0.delete(i); w0.set(CH, left); } w0.set(CL, c1);
      const m = [...w0].filter(e => e[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = m.reduce((a, e) => a + e[1], 0);
      for (let q = 0; q < 4; q++) { DI[j * 4 + q] = m[q] ? m[q][0] : 0; DW[j * 4 + q] = m[q] ? m[q][1] / sum : 0; } }
    for (let j = 0; j < k.K; j++) { if (k.kind[j] === DQ.face || k.kind[j] === DQ.finger) continue;
      p.set(H[j * 3], H[j * 3 + 1], H[j * 3 + 2]).sub(D.a); const t = p.dot(d), bk = smooth(-p.z / 0.05); if (t < -SKIN_IN - SKIN_BACK || t > L * 0.8) continue;
      const r = Math.sqrt(Math.max(0, p.lengthSq() - t * t)) / (1 + SKIN_WIDE * bk), want = smooth((t + SKIN_IN + SKIN_BACK * bk) / (SKIN_IN + SKIN_OUT)) * (1 - smooth((r - SKIN_R0) / (SKIN_R1 - SKIN_R0)));
      let u = 0, tw = 0, fo = 0; for (let q = 0; q < 4; q++) { const i = DI[j * 4 + q], w = DW[j * 4 + q]; if (i === U) u += w; else if (i === T) tw += w; else if (F.has(i)) fo += w; }
      const has = u + tw + fo; if (has >= want - 1e-3) continue;
      // (its own mix of the arm's bone and its twist bone; the rest of its drivers share what's left as they did)
      const f = (1 - want) / Math.max(1e-6, 1 - has), ru = u + tw > 0.05 ? u / (u + tw) : 0, m = [[U, (want - fo) * ru], [T, (want - fo) * (1 - ru)]];
      for (let q = 0; q < 4; q++) { const i = DI[j * 4 + q], w = DW[j * 4 + q]; if (w > 0 && i !== U && i !== T) m.push([i, F.has(i) ? w : w * f]); }
      m.sort((a, b) => b[1] - a[1]); let sum = 0; for (let q = 0; q < 4; q++) if (m[q]) sum += m[q][1];
      for (let q = 0; q < 4; q++) { DI[j * 4 + q] = m[q] && m[q][1] > 0 ? m[q][0] : 0; DW[j * 4 + q] = m[q] ? m[q][1] / sum : 0; } } }
}
// LOOSE LAYERS THAT MOVE AS ONE. A scan's shirt has slivers and folded-over bits lying on it by the collar and along the top
// of the shoulder, each weighted on its own bones; still in the T-pose they lie flat, and once the girdle turned they stood
// off the shirt like torn paper. Over the top of the shoulders each point of skin takes the weights of all the skin round
// where it is (LAYER_R), whichever layer that's on, so what lies together moves together. (Hair hanging there is the
// head's, and left.) Once a model
const LAYER_R = 0.022, LAYERS_DONE = new WeakSet();
function* shoulderLayers(rag, k, names, geo) {
  if (!rag.girdle || !geo.attributes.skinIndex || LAYERS_DONE.has(geo)) return; const both = [], SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, hd = names.indexOf('head');
  for (const S of ['L', 'R']) { yield; const q = layerPatch(numbers(geo.attributes.position), numbers(SI), numbers(SW), k, hd, rag.parts['uArm' + S].def.a); yield; layerShare(q, k.ND + k.K); both.push(q); }
  // (put on at the end, both sides at once: another body of the same model may have got there first, between two slices of this one. The sides share no points)
  if (LAYERS_DONE.has(geo)) return; LAYERS_DONE.add(geo);
  for (const { V, I, W } of both) for (let o = 0; o < V.length; o++) { let t = 0; for (let q = 0; q < 4; q++) t += W[o * 4 + q]; for (let q = 0; q < 4; q++) { SI.setComponent(V[o], q, I[o * 4 + q]); SW.setComponent(V[o], q, W[o * 4 + q] / t); } }
  SI.needsUpdate = SW.needsUpdate = true;
}
// ONE BODY OF A MODEL WITH A GIRDLE, ITS OTHERS WITHOUT (rig.bind `girdle` and `alone`: Dylan in his workshop, js/dingers/dylan.js). The finished skin's lists are the model's, read by every body of it
// (js/handmesh.js bodyCopy), so nothing of a girdle's may go in them: its bones' own shares are done last (bindSkin), and the layers here, on this body's own copy of the skin's bones and shares
export function* ownShoulders(rag, geo) {
  const k = rag.rig && rag.rig.skin; if (!rag.girdle || !rag.bindOpts.alone || !k || !geo.attributes.skinIndex) return; for (const n of ['skinIndex', 'skinWeight']) geo.setAttribute(n, geo.attributes[n].clone());
  yield; yield* shoulderLayers(rag, k, rag.rig.names, geo);
}
// (a cell's number: only neighbours have to differ, so it can go round again a long way off)
const cellOf = (x, y, z) => ((Math.floor(x / LAYER_R) & 1023) << 20) | ((Math.floor(y / LAYER_R) & 1023) << 10) | (Math.floor(z / LAYER_R) & 1023);
// One side's patch, in plain lists: each point's number (V), how far into the patch it is (E: 1 inside, eased out at the edges),
// its place (X, three each), its bones and their shares (B, S, four each: a share of 0 is none), and the points of each
// cell: the first of it, and after each the next (in the order they come in the skin)
function layerPatch(P, SI, SW, k, hd, a) {
  const ND = k.ND, sg = Math.sign(a.x), jx = Math.abs(a.x), V = [], E = [];
  for (let v = 0, n = P.length / 3; v < n; v++) { const x = P[v * 3] * sg, y = P[v * 3 + 1], e = smooth((x - 0.03) / 0.025) * smooth((jx + 0.14 - x) / 0.04) * smooth((y - a.y + 0.03) / 0.04); if (!(e > 0.01)) continue;
    // (how much of a point is the head's)
    let h = 0; for (let q = v * 4; q < v * 4 + 4; q++) { const w = SW[q]; if (!(w > 0)) continue; const b = SI[q]; if (b < ND) { if (b === hd) h += w; continue; } const j = b - ND; if (k.kind[j] === DQ.face) { h += w; continue; } for (let c = 0; c < 4; c++) if (k.di[j * 4 + c] === hd) h += w * k.dw[j * 4 + c]; }
    if (h > 0.45) continue; V.push(v); E.push(e); }
  const n = V.length, X = new Float32Array(n * 3), B = new Uint16Array(n * 4), S = new Float32Array(n * 4), first = new Map(), next = new Int32Array(n);
  for (let o = n - 1; o >= 0; o--) { const v = V[o]; for (let c = 0; c < 3; c++) X[o * 3 + c] = P[v * 3 + c]; for (let q = 0; q < 4; q++) { B[o * 4 + q] = SI[v * 4 + q]; S[o * 4 + q] = SW[v * 4 + q]; }
    const c = cellOf(X[o * 3], X[o * 3 + 1], X[o * 3 + 2]), f = first.get(c); next[o] = f === undefined ? -1 : f; first.set(c, o); }
  return { V, E, X, B, S, first, next };
}
// Each point's new bones and shares (I, W, four each, the most first): those of all the skin round it, by how near
function layerShare(o, bones) {
  const { V, E, X, B, S, first, next } = o, n = V.length, I = o.I = new Uint16Array(n * 4), W = o.W = new Float64Array(n * 4), sum = new Float64Array(bones), on = new Uint8Array(bones), who = new Int32Array(bones);      // (who: the bones met, in turn)
  for (let v = 0; v < n; v++) { const x = X[v * 3], y = X[v * 3 + 1], z = X[v * 3 + 2], e = E[v]; let tot = 0, m = 0;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) { const f = first.get(cellOf(x + i * LAYER_R, y + j * LAYER_R, z + l * LAYER_R)); if (f === undefined) continue;
      for (let p = f; p >= 0; p = next[p]) { const dx = X[p * 3] - x, dy = X[p * 3 + 1] - y, dz = X[p * 3 + 2] - z, d = (dx * dx + dy * dy + dz * dz) / (LAYER_R * LAYER_R); if (d >= 1) continue; const g = (1 - d) * (1 - d); tot += g;
        for (let q = p * 4; q < p * 4 + 4; q++) if (S[q] > 0) { const b = B[q]; if (!on[b]) { on[b] = 1; who[m++] = b; sum[b] = 0; } sum[b] += S[q] * g; } } }
    for (let i = 0; i < m; i++) sum[who[i]] = sum[who[i]] / tot * e;
    for (let q = v * 4; q < v * 4 + 4; q++) if (S[q] > 0) { const b = B[q]; if (!on[b]) { on[b] = 1; who[m++] = b; sum[b] = 0; } sum[b] += S[q] * (1 - e); }
    // (the four with the most; of two the same, the one met first)
    for (let q = 0; q < 4 && q < m; q++) { let at = -1; for (let i = 0; i < m; i++) if (on[who[i]] === 1 && (at < 0 || sum[who[i]] > sum[at])) at = who[i]; on[at] = 2; I[v * 4 + q] = at; W[v * 4 + q] = sum[at]; }
    for (let i = 0; i < m; i++) on[who[i]] = 0; }
}
function* limbRigid(rag, k, names, geo, fore) {      // (fore: the model's forearms were done in its file already, tools/rig/armfill.mjs, by where each point is along a line that's smooth round the elbow)
  const DI = k.di, DW = k.dw, H = k.head, d = [], nw = new Map(), K = k.K, ND = k.ND, specs = limbSpecs(rag, names, ND).filter(sp => !(fore && sp.key === 'forearm'));
  for (const sp of specs) {
    const a = sp.a, dir = sp.b.clone().sub(a), L = dir.length(); if (L < 0.05) { sp.skip = true; continue; } dir.normalize();
    const mid = new Set(sp.mid), prox = sp.prox ? new Set(sp.prox) : null, dist = new Set(sp.dist);
    // (where a point is along the limb, from its first joint, and its distance squared off the limb's line. With a limb
    // before it (the upper arm before a forearm), a point nearer that one is up it (t < 0); with one after it (the forearm
    // after an upper arm), a point nearer that one isn't this limb's at all (NaN))
    let dU = null, LU = 0, nA = null, nD = null, nL = 0;
    if (sp.prev) { dU = sp.prev.clone().sub(a); LU = Math.max(0.05, dU.length()); dU.normalize(); }
    if (sp.next) { nA = sp.next[0]; nD = sp.next[1].clone().sub(nA); nL = nD.length(); nD.normalize(); }
    // (the point's read out of a list, X, from o: handed over as three numbers, each was a throwaway of its own)
    const at = (X, o, out) => { const px = X[o] - a.x, py = X[o + 1] - a.y, pz = X[o + 2] - a.z, tf = px * dir.x + py * dir.y + pz * dir.z, cf = Math.min(L, Math.max(0, tf));
      const df = (px - dir.x * cf) ** 2 + (py - dir.y * cf) ** 2 + (pz - dir.z * cf) ** 2;
      if (dU) { const tu = px * dU.x + py * dU.y + pz * dU.z, cu = Math.min(LU, Math.max(0, tu)), du = (px - dU.x * cu) ** 2 + (py - dU.y * cu) ** 2 + (pz - dU.z * cu) ** 2;
        if (tu > 0 && du < df) { out[0] = -tu; out[1] = (px - dU.x * tu) ** 2 + (py - dU.y * tu) ** 2 + (pz - dU.z * tu) ** 2; return out; } }
      if (nD) { const qx = px + a.x - nA.x, qy = py + a.y - nA.y, qz = pz + a.z - nA.z, tn = qx * nD.x + qy * nD.y + qz * nD.z, cn = Math.min(nL, Math.max(0, tn));
        if (tn > 0 && (qx - nD.x * cn) ** 2 + (qy - nD.y * cn) ** 2 + (qz - nD.z * cn) ** 2 < df) { out[0] = NaN; return out; } }
      out[0] = tf; out[1] = (px - dir.x * tf) ** 2 + (py - dir.y * tf) ** 2 + (pz - dir.z * tf) ** 2; return out; };
    // (the new shares at t: the bone above's (up), the limb's own and the bone below's (dn: only at a hinge's far side, never
    // here: the far crease keeps its own weights); and how much of them (ramp) over the bone's own)
    const hinge = sp.JA != null, lo = hinge ? -(sp.JA + sp.JR) : sp.start, hi = L - sp.end;
    const upAt = (t) => hinge ? 1 - smooth((t + sp.JA) / (sp.JA + sp.JB)) : 0;
    const rampAt = (t) => (hinge ? smooth((t - lo) / sp.JR) : smooth((t - lo) / sp.ramp1)) * smooth((hi - t) / sp.ramp2);
    const v0 = hinge ? 0 : lo + sp.ramp1, v1 = hi - sp.ramp2;      // (the points: where the new shares are whole)
    const shU = new Float32Array(K), shH = new Float32Array(K), mine = new Uint8Array(K);
    const share = (j) => { let wm = 0, wp = 0, wd = 0; for (let q = 0; q < 4; q++) { const i = DI[j * 4 + q], w = DW[j * 4 + q]; if (!(w > 0)) continue; if (mid.has(i)) wm += w; else if (dist.has(i)) wd += w; else if (!prox || prox.has(i)) wp += w; } return [wm, wp, wd]; };
    for (let j = 0; j < K; j++) {
      if (k.kind[j] === DQ.face) continue;
      const [wm, wp, wd] = share(j), wa = wm + wd + (prox ? wp : 0);
      if (wa >= 0.5 || wm >= 0.5) { mine[j] = 1; shU[j] = wp; shH[j] = wd; }      // (this limb's: for its points, below)
      if (k.kind[j] === DQ.finger || !sp.re.test(names[ND + j] || '')) continue;      // (the limb's own rings: the palm's skin is the hand's)
      at(H, j * 3, _tr); const t = _tr[0];
      if (!(t >= lo && t <= hi) || _tr[1] > sp.R * sp.R || !mine[j]) continue;
      const up = upAt(t), fo = 1 - up, f = Math.min(1, Math.max(0, t / L)), ramp = rampAt(t);
      nw.clear(); for (let q = 0; q < 4; q++) { const i = DI[j * 4 + q], w = DW[j * 4 + q]; if (w > 0) nw.set(i, (nw.get(i) || 0) + w * (1 - ramp)); }
      const add = (i, w) => { if (w > 0 && i >= 0) nw.set(i, (nw.get(i) || 0) + w * ramp); };
      // (a pair of bones (a bone and its twist bone) shares as the skin bone had them: the skin rolls with the limb as much
      // as the skin next to it does, never twisted against it; a forearm with none of either by how far down it is)
      const pair = (two, w, dflt) => { if (two.length < 2) { add(two[0], w); return; } let o0 = 0, o1 = 0; for (let q = 0; q < 4; q++) { const i = DI[j * 4 + q], ww = DW[j * 4 + q]; if (i === two[0]) o0 += ww; else if (i === two[1]) o1 += ww; }
        const r = o0 + o1 > 0.05 ? o0 / (o0 + o1) : dflt; add(two[0], w * r); add(two[1], w * (1 - r)); };
      if (sp.prox && up > 0) pair(sp.prox, up, 1);
      pair(sp.mid, fo, sp.split ? f : 0.5);
      d.length = 0; for (const [i, w] of nw) if (w > 1e-4) d.push([i, w]);
      d.sort((x, y) => y[1] - x[1]); const n = Math.min(4, d.length); let sum = 0; for (let q = 0; q < n; q++) sum += d[q][1];
      for (let q = 0; q < 4; q++) { DI[j * 4 + q] = q < n ? d[q][0] : 0; DW[j * 4 + q] = q < n ? d[q][1] / sum : 0; }
      const [m2, p2, d2] = share(j); shU[j] = p2; shH[j] = d2;
    }
    Object.assign(sp, { L, dir, at, upAt, v0, v1, shU, shH, mine });
  }
  // ---- the skin's points on each limb (once a model: the same weights for every body made from it)
  if (!geo || !geo.attributes.skinIndex || LIMB_DONE.has(geo)) return;
  const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
  const si = Int32Array.from(numbers(SI)), sw = Float32Array.from(numbers(SW)), was = new Uint8Array(P.count);      // (as numbers: a glTF's weights may be stored as bytes)
  // (kept: a round started again makes everybody's body again, and this was the longest part of each, 0.1 to 0.2 s a person in one go (2026-12-25). The answer only
  // depends on what's signed here, every number of it, so it's never a stale one)
  const sign = limbSign(numbers(P), si, sw, k, specs), kept = LIMB_KEPT.get(sign);
  if (kept) { limbStats.kept++; LIMB_KEPT.delete(sign); LIMB_KEPT.set(sign, kept); if (LIMB_DONE.has(geo)) return; LIMB_DONE.add(geo); const { v: V, i: I, w: W } = kept; for (let n = 0; n < V.length; n++) for (let q = 0; q < 4; q++) { SI.setComponent(V[n], q, I[n * 4 + q]); SW.setComponent(V[n], q, W[n * 4 + q]); } SI.needsUpdate = SW.needsUpdate = true; return; }
  for (const sp of specs) { if (sp.skip) continue; yield; limbPoints(sp, numbers(P), si, sw, was, k); }
  if (LIMB_DONE.has(geo)) return; LIMB_DONE.add(geo);      // (another body of the same model got there first, between two slices of this one: the same weights)
  for (let v = 0; v < P.count; v++) if (was[v]) for (let q = 0; q < 4; q++) { SI.setComponent(v, q, si[v * 4 + q]); SW.setComponent(v, q, sw[v * 4 + q]); }
  { let n = 0; for (let v = 0; v < P.count; v++) n += was[v]; const V = new Uint32Array(n), I = new Uint16Array(n * 4), W = new Float32Array(n * 4); n = 0; for (let v = 0; v < P.count; v++) if (was[v]) { V[n] = v; for (let q = 0; q < 4; q++) { I[n * 4 + q] = si[v * 4 + q]; W[n * 4 + q] = sw[v * 4 + q]; } n++; }
    limbStats.made++; LIMB_KEPT.set(sign, { v: V, i: I, w: W }); if (LIMB_KEPT.size > 20) LIMB_KEPT.delete(LIMB_KEPT.keys().next().value); }
  SI.needsUpdate = SW.needsUpdate = true;
}
// (one limb's points: P where each is, si and sw its bones and their shares, changed here; was: marked where they were. A plain
// function over plain lists: a loop this long inside a slice (function*) threw a number away at every step)
function limbPoints(sp, P, si, sw, was, k) {
  const { at, upAt, v0, v1, shU, shH, mine, R } = sp, { ND, head: H } = k, strict = !sp.prox, isMid = new Uint8Array(ND), own = Int32Array.from({ length: k.K }, (_, j) => j).filter(j => mine[j] && k.kind[j] !== DQ.finger); for (const i of sp.mid) if (i >= 0 && i < ND) isMid[i] = 1;
  for (let v = 0; v < was.length; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], s = v * 4;
    at(P, v * 3, _tr); const t = _tr[0];
    if (!(t >= v0 && t <= v1) || _tr[1] > R * R) continue;
    let wa = 0; for (let q = s; q < s + 4; q++) { const b = si[q] - ND; if (b >= 0 && mine[b]) wa += sw[q]; } if (wa < 0.5) continue;
    const up = upAt(t);
    let lost = 0;
    for (let q = s; q < s + 4; q++) { const w = sw[q], b = si[q] - ND; if (!(w > 0)) continue;
      // (a limb hung from a ball joint (the upper arm, the thigh): none of its points on anything but its own bones, not
      // the hip's or trunk's skin bones beside it either (the top of a thigh slid a centimetre up and down with the hips))
      if (b < 0 || !mine[b]) { if (strict && !(b < 0 && isMid[si[q]])) { lost += w; sw[q] = 0; } continue; }
      const ex = Math.max(0, shU[b] - up) + shH[b], keep = 1 - Math.min(1, Math.max(0, (ex - 0.1) / 0.3));
      if (keep < 1) { lost += w * (1 - keep); sw[q] = w * keep; } }
    if (lost < 1e-4) continue;
    // (to the nearest skin bone of this limb that moves as a point here should)
    let best = -1, bd = Infinity; for (let i = 0; i < own.length; i++) { const j = own[i]; if (Math.abs(shU[j] - up) + shH[j] > 0.08) continue;
      const dx = H[j * 3] - x, dy = H[j * 3 + 1] - y, dz = H[j * 3 + 2] - z, dd = dx * dx + dy * dy + dz * dz; if (dd < bd) { bd = dd; best = j; } }
    if (best < 0) continue;
    let slot = -1; for (let q = s; q < s + 4; q++) if (si[q] === best + ND) slot = q;
    if (slot < 0) { let mw = Infinity; for (let q = s; q < s + 4; q++) if (sw[q] < mw) { mw = sw[q]; slot = q; } lost += sw[slot]; si[slot] = best + ND; sw[slot] = 0; }
    sw[slot] += lost;
    let tot = 0; for (let q = s; q < s + 4; q++) tot += sw[q]; if (tot > 0) for (let q = s; q < s + 4; q++) sw[q] /= tot;
    was[v] = 1;
  }
}
function faceRigid(k, names, J, geo) {
  const hd = names.indexOf('head'), nk = names.indexOf('neck'), hy = J.head[1], hz = J.head[2]; if (hd < 0 || hd >= k.ND) return;
  const L = chinLine(geo, J) || { y: -0.02, z: 0.1 }, zf = L.z - 0.03;      // (the line runs level under the chin's front 3cm)
  const line = (dz) => L.y + (SKULL_Y - L.y) * Math.min(1, Math.max(0, (zf - dz) / (zf - NAPE_Z)));      // (the line's height at dz)
  const DI = k.di, DW = k.dw, H = k.head, d = [];
  for (let j = 0; j < k.K; j++) {
    let wh = 0, near = false; for (let q = 0; q < 4; q++) { const i = DI[j * 4 + q], w = DW[j * 4 + q]; if (!(w > 0)) continue; if (i === hd) wh += w; if (i === hd || i === nk) near = true; }
    if (!near) continue;      // (only what the head or neck already moves: never a shoulder's or arm's)
    const dz = H[j * 3 + 2] - hz, h = smooth((H[j * 3 + 1] - hy - line(dz) + CHIN_W) / CHIN_W); if (wh >= h - 1e-4) continue;
    // (the head's share up to h, the rest of its drivers making up the remainder as they were)
    const f = (1 - h) / Math.max(1e-6, 1 - wh); d.length = 0; d.push([hd, h]);
    for (let q = 0; q < 4; q++) { const i = DI[j * 4 + q], w = DW[j * 4 + q]; if (w > 0 && i !== hd && w * f > 1e-4) d.push([i, w * f]); }
    d.sort((a, b) => b[1] - a[1]); const n = Math.min(4, d.length); let s = 0; for (let q = 0; q < n; q++) s += d[q][1];
    for (let q = 0; q < 4; q++) { DI[j * 4 + q] = q < n ? d[q][0] : 0; DW[j * 4 + q] = q < n ? d[q][1] / s : 0; }
  }
}
const _A = new Float32Array(9), _t = new Float32Array(3), _R2 = new Float32Array(9), _sm = new THREE.Matrix4(), _sp = new THREE.Vector3(), _sq = new THREE.Quaternion(), _ss = new THREE.Vector3();
const _fq = new THREE.Quaternion(), _fq2 = new THREE.Quaternion(), _fm = new THREE.Matrix4(), _fm2 = new THREE.Matrix4();
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
function syncSkin(rag, cheap) {
  const k = rag.rig.skin, R = rag.rig, ND = k.ND, K = k.K, dq = k.dq, dm = k.dm, dt = Math.min(1 / 15, Math.max(0, rag.lastDt || 1 / 60));
  // ---- the drivers
  for (let i = 0; i < ND; i++) {
    // (its turn and scale are the bone's own: moveOf only shifts it by the bind point, so no need to take the matrix apart)
    moveOf(rag, i, _sm); const e = _sm.elements; dm.set(e, i * 16); const bs = rag.bones[i].scale; _sq.copy(rag.bones[i].quaternion);
    k.scaled[i] = (Math.abs(bs.x - 1) > 1e-3 || Math.abs(bs.y - 1) > 1e-3 || Math.abs(bs.z - 1) > 1e-3) ? 1 : 0;
    const qx = _sq.x, qy = _sq.y, qz = _sq.z, qw = _sq.w, tx = e[12], ty = e[13], tz = e[14], o = i * 8;
    dq[o] = qx; dq[o + 1] = qy; dq[o + 2] = qz; dq[o + 3] = qw;
    dq[o + 4] = 0.5 * (tx * qw + ty * qz - tz * qy); dq[o + 5] = 0.5 * (-tx * qz + ty * qw + tz * qx); dq[o + 6] = 0.5 * (tx * qy - ty * qx + tz * qw); dq[o + 7] = -0.5 * (tx * qx + ty * qy + tz * qz);
  }
  // ---- the joints' bends (for the correctives)
  for (let j = 0; j < k.joints.length; j++) { const [a, b] = k.joints[j]; if (a < 0 || b < 0) { k.jang[j] = 0; continue; }
    _fq.copy(rag.bones[a].quaternion).invert().multiply(rag.bones[b].quaternion); k.jang[j] = Math.min(2.2, 2 * Math.acos(Math.min(1, Math.abs(_fq.w)))); }
  // (once a frame, however many times the skin is worked out in it)
  if (k.stateN !== k.simN) { k.stateN = k.simN;
  // ---- the face: the jaw opens as the food comes up (before it gets there), chews after; blinks; the brows lift with the jaw
  const F = k.face, cl = rag.clips; let jawT = 0;
  if (cl && cl.cur === 'eat') { const f = cl.curT / cl.curDur; jawT = smooth((f - 0.08) / 0.2) * 0.85; if (f > 0.5) { F.chew = 1.6; jawT = 0.35 + 0.3 * Math.sin(cl.curT * 13.8); } }
  else if (F.chew > 0) { F.chew -= dt; jawT = Math.max(0, 0.3 + 0.3 * Math.sin(F.chew * 13.8)) * Math.min(1, F.chew / 0.4); }
  let EF = rag.emoteFace; if (EF) jawT = Math.max(jawT, Math.min(2.2, EF.jaw || 0));      // (an emote's own face: shouting, singing, a wince (emotes.js, emotekit/): jaw 1 a bite, 2 wide)
  // (expressions: the stronger of the emote's and setFace's each, eased in over ~0.15s and out over ~0.3s)
  let FX = rag.faceExpr; if (FX && FX.left) { FX.left -= dt; if (FX.left <= 0) FX = rag.faceExpr = null; }
  for (let q = 0; q < EXN.length; q++) { const e = EXN[q], tgt = Math.min(1.2, Math.max(EF ? EF[e] || 0 : 0, FX ? FX[e] || 0 : 0)), cur = F.ex[q];
    F.ex[q] = cur + (tgt - cur) * Math.min(1, dt * (q >= EX_GAPE ? 16 : tgt > cur ? 7 : 4)); }
  jawT = Math.max(jawT, 0.6 * F.ex[EX_SURPRISE]);      // (surprise drops the jaw: the mouth an 'O')
  if (FX) { jawT = Math.max(jawT, Math.min(2.2, FX.jaw || 0)); if (FX.brow || FX.shut) EF = { ...(EF || {}), brow: Math.max(EF ? EF.brow || 0 : 0, FX.brow || 0), shut: Math.max(EF ? EF.shut || 0 : 0, FX.shut || 0) }; }
  // (talking: the jaw opens and closes on syllables, ~4-6 a second, uneven like speech, with short pauses between phrases)
  const talk = Math.max(EF ? EF.talk || 0 : 0, FX ? FX.talk || 0 : 0);
  if (talk > 0) { F.talkT += dt; const t = F.talkT, ph = t * 5.3 + 1.7 * Math.sin(t * 1.3) + 0.8 * Math.sin(t * 2.9);
    const syl = Math.max(0, Math.sin(ph * Math.PI)) ** 1.4, pause = smooth((Math.sin(t * 0.9 + 1.1) + 0.82) * 3);
    const amp = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.1 + Math.sin(t * 0.7)));
    F.talkJ = talk * syl * pause * amp; jawT = Math.max(jawT, F.talkJ * 2.3); } else F.talkJ = 0;
  if (rag.mode === 'ragdoll') jawT = 0.5;      // (out cold: the mouth falls open)
  F.jaw += (jawT - F.jaw) * Math.min(1, dt * (EF ? 24 : 16)); F.brow = EF ? THREE.MathUtils.clamp(F.jaw * 0.4 + (EF.brow || 0), -1, 1.5) : F.jaw * 0.4;      // (quicker for an emote's talking or singing)
  F.nextBlink -= dt; if (F.nextBlink <= 0) { F.bt = 0; F.nextBlink = 2.5 + Math.random() * 3.5; }
  if (F.bt >= 0) { F.bt += dt; F.blink = F.bt < 0.07 ? smooth(F.bt / 0.07) : smooth(1 - (F.bt - 0.07) / 0.11); if (F.bt > 0.18) { F.bt = -1; F.blink = 0; } }
  if (rag.mode === 'ragdoll') F.blink = 1;
  F.lids = Math.max(F.blink, EF && EF.shut || 0);      // (eyes screwed shut / half shut for an emote, never kept after it)
  F.lids = Math.max(F.lids, 0.12 * F.ex[0] + 0.15 * F.ex[2]);      // (a smile and a glare narrow the eyes a little)
  k.jawA = F.jaw * 0.09;
  // ---- breathing: about 14 a minute standing, quicker and deeper after running (how hard he's been going, eased)
  const Bz = k.breath0, pb = rag.bones[0].position; let sp = 0;
  if (Bz.last && dt > 0) sp = Math.hypot(pb.x - Bz.last.x, pb.z - Bz.last.z) / dt; (Bz.last || (Bz.last = new THREE.Vector3())).copy(pb);
  Bz.e += (Math.min(1, sp / 4) - Bz.e) * Math.min(1, dt / (sp > 1 ? 4 : 10));
  Bz.ph += dt * 2 * Math.PI * (0.23 + 0.35 * Bz.e); k.br = Math.sin(Bz.ph) * (1 + 1.2 * Bz.e); }
  const F = k.face, jawA = k.jawA, gapeA = k.iGape && F.ex[EX_GAPE] > 0.001 ? 0.44 * F.ex[EX_GAPE] : 0, breath = k.br;
  // ---- the fingers' moves: each hand's, then its curl over the three joints (the middle finger's own curl, the rest's):
  // twelve matrices a body, worked out once here, not once for every finger bone
  const FC = k.fc || (k.fc = { lArmL: Array.from({ length: k.fcN || 16 }, () => new THREE.Matrix4()), lArmR: Array.from({ length: k.fcN || 16 }, () => new THREE.Matrix4()) });
  for (const side of ['lArmL', 'lArmR']) {
    const ax = rag.handAxes && rag.handAxes[side], hp = rag.handPose && rag.handPose[side], hb = k.hand[side], C6 = FC[side]; if (hb < 0) continue;
    moveOf(rag, hb, _fm);
    const D = rag.digits && rag.digits[side];
    if (D) {      // (each digit down its own three joints, from the hand)
      C6[0].copy(_fm); const q = digitPose(rag, side, D.q);
      for (let d = 0; d < 5; d++) { _fm2.copy(_fm);
        for (let sg = 0; sg < 3; sg++) { const o = (d * 3 + sg) * 4; _fq.set(q[o], q[o + 1], q[o + 2], q[o + 3]);
          // (hands made again, js/hands2.js: the joint's own bone, turned half as far about the same point)
          if (D.half) { const H6 = C6[16 + d * 3 + sg].copy(_fm2); if (_fq.w < 0.999999) { const s = _fq.w < 0 ? -1 : 1; _fq2.set(_fq.x * s, _fq.y * s, _fq.z * s, _fq.w * s + 1).normalize(); H6.multiply(pivot(_sm, D.piv[d * 3 + sg], _fq2)); } }
          if (_fq.w < 0.999999) _fm2.multiply(pivot(_sm, D.piv[d * 3 + sg], _fq)); C6[1 + d * 3 + sg].copy(_fm2); } }
      continue;
    }
    for (let mid = 0; mid < 2; mid++) { const curl = hp ? (mid ? hp.mid : hp.curl) : 0; _fm2.copy(_fm);
      for (let sg = 0; sg < 3; sg++) {
        if (ax && curl) { const th = curl * 1.55 * ax.curlSign, Lf = k.flen, fr = [0.45, 0.33, 0.22]; const pv = _sp.copy(ax.knuckle).addScaledVector(ax.along, sg === 0 ? 0 : sg === 1 ? 0.38 * Lf : 0.68 * Lf);
          _fm2.multiply(pivot(_sm, pv, _fq.setFromAxisAngle(ax.width, th * fr[sg]))); }
        C6[mid * 3 + sg].copy(_fm2); } }
  }
  // ---- each skin bone, in tight passes (one kind of work each: the JIT keeps every loop simple and fast)
  const L = k.local, T3 = k.t3, H = k.head, NN = k.n, DW = k.dw, DI = k.di, SC = k.scaled;
  let anyScaled = 0; for (let i = 0; i < ND; i++) anyScaled |= SC[i];      // (usually none: no bone needs the check then)
  // 1. the drivers' blend (dual quaternions; matrices when one of them is scaled), and where the bone's head goes
  const IB = k.iBlend;
  if (!anyScaled) {      // (the usual case: no driver scaled, every bone a dual-quaternion blend)
    const PJ = k.pJ, PC = k.pC, PD = k.pD, PW = k.pW; let p = 0;
    for (let ii = 0; ii < PJ.length; ii++) {
      const j = PJ[ii], c = PC[ii], o = j * 12, h3 = j * 3, o0 = PD[p], w0 = PW[p];
      const rx = dq[o0], ry = dq[o0 + 1], rz = dq[o0 + 2], rw = dq[o0 + 3];
      let bx = w0 * rx, by = w0 * ry, bz = w0 * rz, bw = w0 * rw, ex = w0 * dq[o0 + 4], ey = w0 * dq[o0 + 5], ez = w0 * dq[o0 + 6], ew = w0 * dq[o0 + 7];
      for (let q = 1; q < c; q++) { const m = PD[p + q], w = (dq[m] * rx + dq[m + 1] * ry + dq[m + 2] * rz + dq[m + 3] * rw) < 0 ? -PW[p + q] : PW[p + q];
        bx += w * dq[m]; by += w * dq[m + 1]; bz += w * dq[m + 2]; bw += w * dq[m + 3]; ex += w * dq[m + 4]; ey += w * dq[m + 5]; ez += w * dq[m + 6]; ew += w * dq[m + 7]; }
      p += c;
      const l = 1 / (Math.sqrt(bx * bx + by * by + bz * bz + bw * bw) || 1); bx *= l; by *= l; bz *= l; bw *= l; ex *= l; ey *= l; ez *= l; ew *= l;
      const tx = 2 * (-ew * bx + ex * bw - ey * bz + ez * by), ty = 2 * (-ew * by + ex * bz + ey * bw - ez * bx), tz = 2 * (-ew * bz - ex * by + ey * bx + ez * bw);
      const x2 = bx + bx, y2 = by + by, z2 = bz + bz, xx = bx * x2, xy = bx * y2, xz = bx * z2, yy = by * y2, yz = by * z2, zz = bz * z2, wx = bw * x2, wy = bw * y2, wz = bw * z2;
      const a0 = 1 - (yy + zz), a1 = xy + wz, a2 = xz - wy, a3 = xy - wz, a4 = 1 - (xx + zz), a5 = yz + wx, a6 = xz + wy, a7 = yz - wx, a8 = 1 - (xx + yy);
      L[o] = a0; L[o + 1] = a1; L[o + 2] = a2; L[o + 3] = a3; L[o + 4] = a4; L[o + 5] = a5; L[o + 6] = a6; L[o + 7] = a7; L[o + 8] = a8; T3[h3] = tx; T3[h3 + 1] = ty; T3[h3 + 2] = tz;
      const px = H[h3], py = H[h3 + 1], pz = H[h3 + 2];
      L[o + 9] = a0 * px + a3 * py + a6 * pz + tx; L[o + 10] = a1 * px + a4 * py + a7 * pz + ty; L[o + 11] = a2 * px + a5 * py + a8 * pz + tz;
    }
  } else for (let ii = 0; ii < IB.length; ii++) {
    const j = IB[ii], j4 = j * 4, o = j * 12, h3 = j * 3;
    let a0, a1, a2, a3, a4, a5, a6, a7, a8, tx, ty, tz, scaled = 0;
    if (anyScaled) for (let q = 0; q < 4; q++) if (DW[j4 + q] > 0 && SC[DI[j4 + q]]) scaled = 1;
    if (scaled) {
      a0 = a1 = a2 = a3 = a4 = a5 = a6 = a7 = a8 = tx = ty = tz = 0;
      for (let q = 0; q < 4; q++) { const w = DW[j4 + q]; if (!(w > 0)) continue; const m = DI[j4 + q] * 16;
        a0 += w * dm[m]; a1 += w * dm[m + 1]; a2 += w * dm[m + 2]; a3 += w * dm[m + 4]; a4 += w * dm[m + 5]; a5 += w * dm[m + 6]; a6 += w * dm[m + 8]; a7 += w * dm[m + 9]; a8 += w * dm[m + 10]; tx += w * dm[m + 12]; ty += w * dm[m + 13]; tz += w * dm[m + 14]; }
    } else {
      let bx = 0, by = 0, bz = 0, bw = 0, ex = 0, ey = 0, ez = 0, ew = 0, o0 = -1;
      for (let q = 0; q < 4; q++) { const w0 = DW[j4 + q]; if (!(w0 > 0)) continue; const m = DI[j4 + q] * 8; if (o0 < 0) o0 = m;
        const w = (dq[m] * dq[o0] + dq[m + 1] * dq[o0 + 1] + dq[m + 2] * dq[o0 + 2] + dq[m + 3] * dq[o0 + 3]) < 0 ? -w0 : w0;
        bx += w * dq[m]; by += w * dq[m + 1]; bz += w * dq[m + 2]; bw += w * dq[m + 3]; ex += w * dq[m + 4]; ey += w * dq[m + 5]; ez += w * dq[m + 6]; ew += w * dq[m + 7]; }
      const l = 1 / (Math.sqrt(bx * bx + by * by + bz * bz + bw * bw) || 1); bx *= l; by *= l; bz *= l; bw *= l; ex *= l; ey *= l; ez *= l; ew *= l;
      tx = 2 * (-ew * bx + ex * bw - ey * bz + ez * by); ty = 2 * (-ew * by + ex * bz + ey * bw - ez * bx); tz = 2 * (-ew * bz - ex * by + ey * bx + ez * bw);
      const x2 = bx + bx, y2 = by + by, z2 = bz + bz, xx = bx * x2, xy = bx * y2, xz = bx * z2, yy = by * y2, yz = by * z2, zz = bz * z2, wx = bw * x2, wy = bw * y2, wz = bw * z2;
      a0 = 1 - (yy + zz); a1 = xy + wz; a2 = xz - wy; a3 = xy - wz; a4 = 1 - (xx + zz); a5 = yz + wx; a6 = xz + wy; a7 = yz - wx; a8 = 1 - (xx + yy);
    }
    L[o] = a0; L[o + 1] = a1; L[o + 2] = a2; L[o + 3] = a3; L[o + 4] = a4; L[o + 5] = a5; L[o + 6] = a6; L[o + 7] = a7; L[o + 8] = a8; T3[h3] = tx; T3[h3 + 1] = ty; T3[h3 + 2] = tz;
    const px = H[h3], py = H[h3 + 1], pz = H[h3 + 2];
    L[o + 9] = a0 * px + a3 * py + a6 * pz + tx; L[o + 10] = a1 * px + a4 * py + a7 * pz + ty; L[o + 11] = a2 * px + a5 * py + a8 * pz + tz;
  }
  // 2. the face's own moves, in the bind pose: the jaw turns about its hinge (x axis), lids and brows slide
  const IF = gapeA ? k.iGape : k.iFace, hy0 = k.hinge.y, hz0 = k.hinge.z;
  if (!cheap) for (let ii = 0; ii < IF.length; ii++) {
    const j = IF[ii], o = j * 12, h3 = j * 3; let hx = H[h3], hy = H[h3 + 1], hz = H[h3 + 2];
    if (k.exOn) { const EX = k.ex, FE = F.ex; for (let q = 0; q < FE.length; q++) { const w = FE[q]; if (w > 0.001) { const at = (q * k.K + j) * 3; hx += w * EX[at]; hy += w * EX[at + 1]; hz += w * EX[at + 2]; } }
      if (F.talkJ > 0.01 && EX.length) { const at = j * 3; hx += F.talkJ * 0.25 * EX[at]; hy -= F.talkJ * 0.15 * Math.abs(EX[at + 1]) * (k.jaw[j] > 0.3 ? 1 : 0); } }      // (talking: the corners move a touch with the jaw)
    let py = hy, pz = hz; const ja = jawA * k.jaw[j] + (gapeA ? gapeA * k.jawG[j] : 0);
    if (ja) { const a = ja, c = Math.cos(a), sn = Math.sin(a), dy = hy - hy0, dz = hz - hz0; py = hy0 + dy * c - dz * sn; pz = hz0 + dy * sn + dz * c;
      // (its turn: A x the jaw's, about x)
      for (let r = 0; r < 3; r++) { const b1 = L[o + 3 + r], b2 = L[o + 6 + r]; L[o + 3 + r] = b1 * c + b2 * sn; L[o + 6 + r] = -b1 * sn + b2 * c; } }
    py += -0.0026 * k.blink[j] * F.lids + 0.003 * k.brow[j] * F.brow;
    if (ja) {      // (A has turned: the head's place from the bind pose's A, which is the turned one times the jaw's inverse)
      const a = ja, c = Math.cos(a), sn = Math.sin(a), y2 = py * c + pz * sn, z2 = -py * sn + pz * c;
      L[o + 9] = L[o] * hx + L[o + 3] * y2 + L[o + 6] * z2 + T3[h3]; L[o + 10] = L[o + 1] * hx + L[o + 4] * y2 + L[o + 7] * z2 + T3[h3 + 1]; L[o + 11] = L[o + 2] * hx + L[o + 5] * y2 + L[o + 8] * z2 + T3[h3 + 2];
    } else { L[o + 9] = L[o] * hx + L[o + 3] * py + L[o + 6] * pz + T3[h3]; L[o + 10] = L[o + 1] * hx + L[o + 4] * py + L[o + 7] * pz + T3[h3 + 1]; L[o + 11] = L[o + 2] * hx + L[o + 5] * py + L[o + 8] * pz + T3[h3 + 2]; }
  }
  // 3. the fingers: their hand's move and curl (worked out above), then where the head goes
  const IG = k.iFinger;
  for (let ii = 0; ii < IG.length; ii++) {
    const j = IG[ii], o = j * 12, h3 = j * 3, e = FC[k.fside[j]][k.fm[j]].elements, px = H[h3], py = H[h3 + 1], pz = H[h3 + 2];
    L[o] = e[0]; L[o + 1] = e[1]; L[o + 2] = e[2]; L[o + 3] = e[4]; L[o + 4] = e[5]; L[o + 5] = e[6]; L[o + 6] = e[8]; L[o + 7] = e[9]; L[o + 8] = e[10];
    L[o + 9] = e[0] * px + e[4] * py + e[8] * pz + e[12]; L[o + 10] = e[1] * px + e[5] * py + e[9] * pz + e[13]; L[o + 11] = e[2] * px + e[6] * py + e[10] * pz + e[14];
  }
  // 4. pushes along the skin's normal (turned): the correctives by their joint's bend, breathing
  const IP = k.iPush, GAIN = k.gain, JANG = k.jang, CJ = k.corrJ, BRE = k.breath, KIND = k.kind;
  for (let ii = 0; ii < IP.length; ii++) {
    const j = IP[ii], o = j * 12, n3 = j * 3; let push = BRE[j] * breath * 0.5; if (KIND[j] === 2) push += GAIN[j] * JANG[CJ[j]];
    if (!push) continue; const nx = NN[n3], ny = NN[n3 + 1], nz = NN[n3 + 2];
    L[o + 9] += push * (L[o] * nx + L[o + 3] * ny + L[o + 6] * nz); L[o + 10] += push * (L[o + 1] * nx + L[o + 4] * ny + L[o + 7] * nz); L[o + 11] += push * (L[o + 2] * nx + L[o + 5] * ny + L[o + 8] * nz);
  }
  // (a new body's shoulders: the patches behind each joint drawn in as the arm comes forward, or the back of it goes round into a ball. f: how far forward the arm points from the chest, 0 to 1)
  if (k.drawn) { let was = -1, f = 0; const D = k.drawn; for (let i = 0; i < D.length; i += 7) { const a = D[i + 2]; if (a !== was) { was = a; _fq.copy(rag.bones[D[i + 1]].quaternion).invert().multiply(rag.bones[a].quaternion); f = Math.max(0, 2 * (_fq.x * _fq.z - _fq.w * _fq.y) * D[i + 3]); f = f * f * f; } if (f < 1e-3) continue;
    const o = D[i] * 12, x = D[i + 4], y = D[i + 5], z = D[i + 6]; L[o + 9] += f * (L[o] * x + L[o + 3] * y + L[o + 6] * z); L[o + 10] += f * (L[o + 1] * x + L[o + 4] * y + L[o + 7] * z); L[o + 11] += f * (L[o + 2] * x + L[o + 5] * y + L[o + 8] * z); } }
  if (k.risen) { let was = -1, f = 0; const D = k.risen; for (let i = 0; i < D.length; i += 7) { const a = D[i + 2]; if (a !== was) { was = a; _fq.copy(rag.bones[D[i + 1]].quaternion).invert().multiply(rag.bones[a].quaternion); f = Math.max(0, 2 * (_fq.x * _fq.y + _fq.w * _fq.z) * D[i + 3]); f = f * f; } if (f < 1e-3) continue;
    const o = D[i] * 12, x = D[i + 4], y = D[i + 5], z = D[i + 6]; L[o + 9] += f * (L[o] * x + L[o + 3] * y + L[o + 6] * z); L[o + 10] += f * (L[o + 1] * x + L[o + 4] * y + L[o + 7] * z); L[o + 11] += f * (L[o + 2] * x + L[o + 5] * y + L[o + 8] * z); } }
  // 5. the soft parts: still on the body, but for the hem's one small swing as they stop dead
  const sp2 = k.sp, IS = k.iSpring, SPR = k.spring;
  if (cheap) return;      // (only its shadow is drawn: the face's and soft parts' small moves don't show in it)
  const hm = rag.hem; if (hm && (hm.x || hm.z) && k.hems) for (let i = 0; i < k.hems.length; i += 2) { const o = k.hems[i] * 12, w = k.hems[i + 1]; L[o + 9] += hm.x * w; L[o + 11] += hm.z * w; }
  // (an emote: each on its spring, as they've always been in them, let go of over the third of a second after it)
  const em = k.em = rag.emoF != null && rag.frameNo - rag.emoF < 3 ? 1 : Math.max(0, (k.em || 0) - dt / 0.35); if (!em) { sp2.on = false; return; }
  if (dt > 0) for (let ii = 0; ii < IS.length; ii++) {
    const j = IS[ii], o = j * 12, si = SPR[j], s3 = si * 3, x = sp2.x, v = sp2.v, pt = sp2.pt;
    let X = L[o + 9], Y = L[o + 10], Z = L[o + 11];
    const dx0 = x[s3] - X, dy0 = x[s3 + 1] - Y, dz0 = x[s3 + 2] - Z;
    if (!sp2.on || dx0 * dx0 + dy0 * dy0 + dz0 * dz0 > 0.09) { x[s3] = X; x[s3 + 1] = Y; x[s3 + 2] = Z; v[s3] = v[s3 + 1] = v[s3 + 2] = 0; pt[s3] = X; pt[s3 + 1] = Y; pt[s3 + 2] = Z; }
    const w = 2 * Math.PI * sp2.f[si], kk = w * w, cc = 2 * sp2.z[si] * w, mx = sp2.max[si];
    const vpx = (X - pt[s3]) / dt, vpy = (Y - pt[s3 + 1]) / dt, vpz = (Z - pt[s3 + 2]) / dt; pt[s3] = X; pt[s3 + 1] = Y; pt[s3 + 2] = Z;
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let it = 0; it < n; it++) {
      const ax2 = kk * (X - x[s3]) - cc * (v[s3] - vpx), ay2 = kk * (Y - x[s3 + 1]) - cc * (v[s3 + 1] - vpy), az2 = kk * (Z - x[s3 + 2]) - cc * (v[s3 + 2] - vpz);
      v[s3] += ax2 * h; v[s3 + 1] += ay2 * h; v[s3 + 2] += az2 * h; x[s3] += v[s3] * h; x[s3 + 1] += v[s3 + 1] * h; x[s3 + 2] += v[s3 + 2] * h;
    }
    let ox = x[s3] - X, oy = x[s3 + 1] - Y, oz = x[s3 + 2] - Z; const ol = Math.sqrt(ox * ox + oy * oy + oz * oz);
    if (ol > mx) { const fk = mx / ol; ox *= fk; oy *= fk; oz *= fk; x[s3] = X + ox; x[s3 + 1] = Y + oy; x[s3 + 2] = Z + oz; v[s3] = vpx; v[s3 + 1] = vpy; v[s3 + 2] = vpz; }
    L[o + 9] = X + ox * em; L[o + 10] = Y + oy * em; L[o + 11] = Z + oz * em;
  }
  sp2.on = true;
}
// The skin bones' world matrices (after the body's group has been scaled: ragdoll.js sync calls this last). A bone's bind
// matrix is a move to its head, so its matrix now is [M | X] in the group, times the group's
const _G = new THREE.Matrix4(), _om = new THREE.Matrix4();
export function rigWorld(rag) { const R = rag.rig, k = R && R.skin; if (!k || k.dirty) return; writeWorld(rag, k); }
// (the body's place: its group's matrix in the world, as it is now)
function groupMatrix(rag) { const g = rag.group; g.updateMatrix(); if (g.parent) _G.multiplyMatrices(g.parent.matrixWorld, g.matrix); else _G.copy(g.matrix); return _G; }
// (each skin bone's world matrix, [M | X] in the body's place: only for something that reads them (applyBoneTransform:
// a point's place for a test or a ray), the drawing makes its bone pictures straight from [M | X] (hookSkin))
function writeWorld(rag, k) {
  k.worldStale = false;
  const G = groupMatrix(rag).elements, id = G[0] === 1 && G[5] === 1 && G[10] === 1 && !G[1] && !G[2] && !G[4] && !G[6] && !G[8] && !G[9] && !G[12] && !G[13] && !G[14];
  const L = k.local, bones = rag.bones, ND = k.ND;
  if (id) for (let j = 0; j < k.K; j++) {
    const o = j * 12, e = bones[ND + j].matrixWorld.elements;
    e[0] = L[o]; e[1] = L[o + 1]; e[2] = L[o + 2]; e[3] = 0; e[4] = L[o + 3]; e[5] = L[o + 4]; e[6] = L[o + 5]; e[7] = 0; e[8] = L[o + 6]; e[9] = L[o + 7]; e[10] = L[o + 8]; e[11] = 0; e[12] = L[o + 9]; e[13] = L[o + 10]; e[14] = L[o + 11]; e[15] = 1;
  }
  else {      // (the group's matrix times each bone's [M | X], written out: no 4x4 product per bone)
    const g0 = G[0], g1 = G[1], g2 = G[2], g4 = G[4], g5 = G[5], g6 = G[6], g8 = G[8], g9 = G[9], g10 = G[10], g12 = G[12], g13 = G[13], g14 = G[14];
    for (let j = 0; j < k.K; j++) {
      const o = j * 12, e = bones[ND + j].matrixWorld.elements;
      for (let c = 0; c < 4; c++) { const x = L[o + c * 3], y = L[o + c * 3 + 1], z = L[o + c * 3 + 2], w = c === 3 ? 1 : 0, q = c * 4;
        e[q] = g0 * x + g4 * y + g8 * z + g12 * w; e[q + 1] = g1 * x + g5 * y + g9 * z + g13 * w; e[q + 2] = g2 * x + g6 * y + g10 * z + g14 * w; e[q + 3] = w; }
    }
  }
}

// ================================================================= CLIPS
// Motion-captured clips (assets/anim/clips.json, made by tools/rig/retarget.py from Quaternius' Universal Animation
// Library and the CMU motion capture database): each a turn per ragdoll part over time (the game's frame, bind = a
// T-pose). Played with three.js's AnimationMixer onto stand-ins for the parts (so blending and cross-fades are its own),
// then laid over the pose the game's own layers made:
//   - the base: idle, walk, jog, run, by how fast the body really goes (gait.js), the walk cycles locked to the gait's
//     own step (each starts as its left foot lands), so the arms swing against the planted legs, as much as the stride
//     they're taking (gait.js armK). The legs, hips, chest and head are gait.js's (the same recorded people's:
//     js/strides.js, tools/studio/gamewalk/make.py makes both); the clip gives the arms
//   - one-offs over that: eat (the hand to the mouth) and throw, faded in and out
// Anything posed after (an emote, a seat, a gun, a reach) still wins, as before.
const CLIP_URL = './assets/anim/clips.json';
let CLIPS = null;
export function loadClips() { if (!CLIPS) CLIPS = fetch(CLIP_URL).then(r => { if (!r.ok) throw new Error('clips ' + r.status); return r.json(); }).then(buildClips).catch((e) => { console.warn('rig clips', e); CLIPS = null; return null; }); return CLIPS; }
const T_DIR = { uArmL: [1, 0, 0], lArmL: [1, 0, 0], uArmR: [-1, 0, 0], lArmR: [-1, 0, 0], uLegL: [0, -1, 0], lLegL: [0, -1, 0], uLegR: [0, -1, 0], lLegR: [0, -1, 0] };
function buildClips(d) {
  const out = { parts: d.parts, fps: d.fps, clips: {} };
  for (const [name, c] of Object.entries(d.clips)) {
    const times = new Float32Array(c.n); for (let i = 0; i < c.n; i++) times[i] = i / d.fps;
    const tracks = d.parts.map(p => new THREE.QuaternionKeyframeTrack(p + '.quaternion', times, new Float32Array(c[p])));
    tracks.push(new THREE.VectorKeyframeTrack('hipsOff.position', times, new Float32Array(c.root)));
    const clip = new THREE.AnimationClip(name, (c.n - 1) / d.fps, tracks);
    // (a walk cycle: when its left foot lands, as a share of the cycle: at its start, in one of ours (own); or else where its left ankle is furthest forward)
    let land = 0;
    if (c.loop && name !== 'idle' && !c.own) { let best = -9; const u = new THREE.Quaternion(), l = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3();
      for (let i = 0; i < c.n; i++) { u.fromArray(c.uLegL, i * 4); l.fromArray(c.lLegL, i * 4); const z = a.set(0, -0.43, 0).applyQuaternion(u).z + b.set(0, -0.39, 0).applyQuaternion(l).z; if (z > best) { best = z; land = i / (c.n - 1); } } }
    out.clips[name] = { clip, loop: c.loop, land, dur: clip.duration };
  }
  return out;
}
export const NOD = [0.28, 0.26];
const EAT = { up: 0.72, tip: 0.56, tipT: 0.4, stay: 1, back: 1.02, down: 1.24 };      // (a bite or a sip, in seconds from the start: ClipLayer.reach)
const _s2 = [0, 0], UPPER = ['chest', 'head', 'uArmL', 'lArmL', 'uArmR', 'lArmR'];
export class ClipLayer {
  constructor(rag, lib) {
    this.rag = rag; this.lib = lib; this.frame = -1;
    const mk = () => { const root = new THREE.Object3D(); for (const p of [...lib.parts, 'hipsOff']) { const o = new THREE.Object3D(); o.name = p; root.add(o); } return root; };
    this.baseRoot = mk(); this.oneRoot = mk();
    this.base = new THREE.AnimationMixer(this.baseRoot); this.one = new THREE.AnimationMixer(this.oneRoot);
    this.acts = {}; for (const [n, c] of Object.entries(lib.clips)) { const m = c.loop ? this.base : this.one, a = m.clipAction(c.clip); a.play(); a.setEffectiveWeight(0); if (c.loop) a.timeScale = 0; else { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.stop(); } this.acts[n] = a; }
    this.cur = null; this.curT = 0; this.curW = 0;
    // the bind isn't always a T-pose (arms down in some scans): each limb first turned from its bind into the T-pose
    this.C = {}; for (const p of lib.parts) { const d = rag.parts[p] && rag.parts[p].def, t = T_DIR[p]; this.C[p] = d && t ? new THREE.Quaternion().setFromUnitVectors(d.dir, new THREE.Vector3(...t)) : new THREE.Quaternion(); }
    // a broad body: the arms held out round the belly (the clips are of slim people), more the broader
    const ch = rag.parts.chest.def; this.out = rag.rest ? 0 : THREE.MathUtils.clamp(((ch.half ? ch.half[0] : 0.17) - 0.15) * 2.2, 0, 0.3);      // (a body with its arms' rest stored: none; its clothes aren't its body)
    this.mix = 1;           // how much the clips take over (1 = all of the chest, head and arms)
  }
  // a one-off: 'eat' or 'throw' (speed: how much faster than captured)
  play(name, speed = 1, fadeIn = 0.18, most = 1) { const c = this.lib.clips[name]; if (!c || c.loop) return false; this.cur = name; this.curT = 0; this.curW = 0; this.stay = false; this.stayT = 0; this.nodK = 1; this.nodB = false; this.curIn = fadeIn; this.curMax = most; const a = this.acts[name]; a.reset(); a.timeScale = speed; a.setEffectiveWeight(1); a.play(); this.curDur = c.dur / speed; return true; }
  busy() { return !!this.cur; }
  // eating: how much the hand should be pinned at the mouth now (the clip lifts it there and holds it; the person it was
  // captured from was a different shape, so the game's arm reach puts the hand right on the mouth while it's up)
  // (into s: how far the hand is from where it was to the mouth, and how far what's in it is tipped, 0 to 1, at this moment:
  // up in EAT.up seconds, slow at both ends, tipped once it's there, and as long down again. `stay`: a drink still at their lips)
  reach(s = _s2) { s[0] = s[1] = 0; if (this.cur !== 'eat') return 0; const t = this.curT, e = (a, d) => { const x = Math.min(1, Math.max(0, (t - a) / d)); return x * x * x * (x * (x * 6 - 15) + 10); }; s[0] = e(0, EAT.up) * (1 - e(EAT.down, EAT.up)); s[1] = e(EAT.tip, EAT.tipT) * (1 - e(EAT.back, EAT.tipT)); return s[0]; }
  // (their head goes to it, a little, and comes back up as it's tipped: radians forward)
  nod() { if (this.cur !== 'eat') return 0; this.reach(_s2); return this.nodK * (NOD[0] * _s2[0] + (this.nodB ? (NOD[1] - NOD[0]) * _s2[1] : 0)); }
  // after gait.js has posed the body this frame: g = the gait (its phase, speed, how much it's moving)
  apply(g, dt) {
    const r = this.rag, P = r.pose;
    if (this.frame !== r.frameNo) { this.frame = r.frameNo;
      
      // the base: as gait.js has them walking, jogging or running
      const run = g ? g.run * g.spr : 0, jog = g ? g.run * (1 - g.spr) : 0, arm = this.armK = g ? g.armK || 0 : 0;
      let w = { idle: 1 - arm, walk: arm * (1 - jog - run), jog: arm * jog, run: arm * run };
      // (Tommy's redone movement, js/tommyanim.js: the clips cross-faded over ~0.25s as his speed changes, never in the
      // 2-3 frames a raw speed crossing the walk/jog line took (the arms jumped 20 degrees a frame))
      if (r.states) { r.states.tick(dt); w = this.ws = r.states.clipW; }      // (Tommy in layers: his states and their cross-fades, js/tommystates.js)
      else if (r.anim2) { const s = this.ws || (this.ws = { ...w }), e = 1 - Math.exp(-Math.max(0, dt || 0) / 0.12); for (const n in w) s[n] += (w[n] - s[n]) * e; w = s; }
      for (const [n, k] of Object.entries(w)) { const a = this.acts[n], c = this.lib.clips[n]; if (!a) continue; a.setEffectiveWeight(k);
        if (n === 'idle') a.time = 0; else if (n === 'fall') a.time = (r.states ? r.states.t : 0) % c.dur;      /* (held on its first frame: standing still, nobody rises, falls or sways, 2.31.246) */ else { const ph = g ? g.back > 0.5 ? g.duty - g.ph : g.ph || 0 : 0; a.time = (((ph + c.land) % 1) + 1) % 1 * c.dur; } }      // (backwards, run backwards)
      this.base.update(0);
      // (one-offs eased in and out: slow in, slow out)
      if (this.cur) { if (this.cur === 'eat' && this.stay && this.curT > EAT.stay && this.stayT < 2) this.stayT += dt; else this.curT += dt; const D = this.curDur, k = Math.min(1, this.curT / (this.curIn || 0.18), (D - this.curT) / 0.3); this.curW = smooth(k) * (this.curMax ?? 1); this.one.update(dt); if (this.curT >= D) { this.acts[this.cur].stop(); this.cur = null; this.curW = 0; } }
    }
    const k = this.mix; if (k <= 0) return;
    // (on the move the trunk is gait.js's)
    const mw = g ? g.moveW || 0 : 0, part = { chest: 1 - mw, head: 1 - mw };
    const target = (root, p) => { _q.copy(root.getObjectByName(p).quaternion).multiply(this.C[p]);
      // (arms held out round a broad body: turned out about the way the body faces)
      if (this.out && p.startsWith('uArm')) _q.premultiply(_q2.setFromAxisAngle(_v.set(0, 0, 1), p.endsWith('L') ? this.out : -this.out));
      return _q; };
    // (stood still, a body with its arms' rest stored (rig.js restPose) hangs them there, not at the idle clip's bent
    // elbows; walking, the clips swing them from it)
    const rest = r.rest, wi = rest ? (this.ws ? this.ws.idle : 1 - (this.armK || 0)) : 0;
    for (const p of UPPER) {
      let tq = target(this.baseRoot, p); if (wi > 0 && rest.q[p]) tq.slerp(rest.q[p], wi);
      const kb = k * (part[p] ?? 1); if (kb >= 0.999) P[p].copy(tq); else if (kb > 0) P[p].slerp(tq, kb);
      if (this.curW > 0 && !(this.cur === 'eat' && p.endsWith('ArmR'))) P[p].slerp(target(this.oneRoot, p), this.curW * k);      // (eating: that arm stays as it was, and js/armpath.js takes its hand to the mouth and back)
    }
    if (r.states) r.states.post(P);
    // the hands' turn at the wrist (the fingers are left to gait.js / the game)
    if (r.handPose) for (const S of ['L', 'R']) { const hp = r.handPose['lArm' + S]; if (!hp) continue; const b = this.baseRoot.getObjectByName('hand' + S).quaternion; _q.copy(b);
      if (this.curW > 0 && !(this.cur === 'eat' && S === 'R')) _q.slerp(this.oneRoot.getObjectByName('hand' + S).quaternion, this.curW); hp.q.copy(I).slerp(_q, k * 0.7);
      // (the throwing hand opens as it lets go: straight fingers, not the walk's soft curl. Half-curled through the swing, the
      // scans' fingers folded their skin inside out between the ring and little fingers, 2.31.293)
      if (S === 'R' && this.cur === 'throw' && this.curW > 0) { const o = 1 - this.curW * k; hp.curl *= o; hp.mid *= o; } }
  }
}
// give a rigged ragdoll its clip layer once the clips have loaded
export function useClips(rag) { if (rag.clips || rag._clipsP) return; rag._clipsP = loadClips().then((lib) => { if (lib && !rag.clips) rag.clips = new ClipLayer(rag, lib); }); }
