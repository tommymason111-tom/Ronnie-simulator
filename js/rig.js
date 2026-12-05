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

const ss = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
// the trial switch: rs_rig = '1' on, '0' off; otherwise a character's def says (def.rig.on)
export function rigOn(def) { const s = ss('rs_rig'); if (s === '1' || s === '32') return !!(def && def.rig); if (s === '0') return false; return !!(def && def.rig && def.rig.on); }
// the model and bind a squad def uses
// (rs_rig = '32': the 32-bone trial a detailed rig was made from, kept beside it for tests/rig.test.mjs to measure against)
export function modelFor(def) { return def.rig && rigOn(def) ? { url: ss('rs_rig') === '32' ? def.rig.model.replace('_rig.glb', '_rig32.glb') : def.rig.model, body: { ...def.modelBody, bind: def.rig.bind } } : { url: def.model, body: def.modelBody }; }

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
  clavicle_l: { kind: 'with', a: 'chest' }, clavicle_r: { kind: 'with', a: 'chest' },
  upperarm_twist_l: { kind: 'twist', a: 'chest', b: 'uArmL', t: 0.5 }, upperarm_twist_r: { kind: 'twist', a: 'chest', b: 'uArmR', t: 0.5 },
  forearm_twist_l: { kind: 'twist', a: 'uArmL', b: 'lArmL', t: 0.25 }, forearm_twist_r: { kind: 'twist', a: 'uArmR', b: 'lArmR', t: 0.25 },
  thigh_twist_l: { kind: 'twist', a: 'pelvis', b: 'uLegL', t: 0.5 }, thigh_twist_r: { kind: 'twist', a: 'pelvis', b: 'uLegR', t: 0.5 },
  toe_l: { kind: 'toe', foot: 'lLegL' }, toe_r: { kind: 'toe', foot: 'lLegR' },
};
const PART_OF = { hips: 'pelvis', chest: 'chest', head: 'head', upperarm_l: 'uArmL', forearm_l: 'lArmL', upperarm_r: 'uArmR', forearm_r: 'lArmR', thigh_l: 'uLegL', shin_l: 'lLegL', thigh_r: 'uLegR', shin_r: 'lLegR' };
const EXTRA = { hand_l: ['hand', 'lArmL'], hand_r: ['hand', 'lArmR'], fingers_l: ['fingers', 'lArmL'], middle_l: ['middle', 'lArmL'], fingers_r: ['fingers', 'lArmR'], middle_r: ['middle', 'lArmR'], foot_l: ['foot', 'lLegL'], foot_r: ['foot', 'lLegR'] };

export function rigOf(src) { return src && src.isSkinnedMesh && src.userData && src.userData.rig ? src.userData.rig : null; }

// Set up a ragdoll from a rigged model: its bones, the hand and foot measurements the game uses, the mesh.
// geo: the model's own geometry (bind pose, game frame) with its skinIndex/skinWeight in the rig's bone order
export function bindRig(rag, rig, geo) {
  const B = rig.bones, names = B.map(b => b.name), D = rag.defs;
  const ND = rig.drivers || names.length;      // (a detailed rig: the drivers first, then its skin bones)
  // the rig's first 11 bones are the ragdoll's parts, in the same order (rig_character.py)
  D.forEach((d, i) => { if (PART_OF[names[i]] !== d.name) throw new Error(`rig: bone ${i} is ${names[i]}, the ragdoll's part is ${d.name}`); });
  const mirror = (p, s) => (s === 'R' ? new THREE.Vector3(-p[0], p[1], p[2]) : V(p));
  const J = rig.joints;
  // the ragdoll's bind and the rig's joints should agree (squad.js def.rig.bind and tools/rig/chars.json)
  const off = Math.max(D.find(d => d.name === 'uArmL').a.distanceTo(V(J.shoulder)), D.find(d => d.name === 'lArmL').a.distanceTo(V(J.elbow)), D.find(d => d.name === 'uLegL').a.distanceTo(V(J.hip)), D.find(d => d.name === 'head').a.distanceTo(V(J.head)));
  if (off > 0.015) console.warn('rig: the ragdoll bind and the rig joints differ by ' + off.toFixed(3) + 'm');
  // ---- hands: what ragdoll.js measured from a scan (splitHands / splitFingers / measureHands), from the joints
  rag.handBone = {}; rag.handHide = { lArmL: false, lArmR: false }; rag.handAxes = {}; rag.handPose = {}; rag.handC = {};
  rag.extraBones = [];
  for (let i = D.length; i < names.length; i++) { const e = EXTRA[names[i]]; if (!e) break; rag.extraBones.push({ kind: e[0], name: e[1] }); }
  for (const S of ['L', 'R']) {
    const name = 'lArm' + S, wrist = mirror(J.wrist, S), knuckle = mirror(J.knuckle, S), tip = mirror(J.tip, S);
    const along = knuckle.clone().sub(wrist).normalize(), palm = new THREE.Vector3(0, -1, 0).addScaledVector(along, along.y).normalize();
    const width = new THREE.Vector3().crossVectors(palm, along).normalize(); if (width.z < 0) width.negate();
    const curlSign = new THREE.Vector3().crossVectors(width, along).dot(palm) > 0 ? 1 : -1;
    rag.handAxes[name] = { along, width, palm, knuckle: knuckle.clone().addScaledVector(palm, 0.006), wrist, curlSign };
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
    rag.footAxes[name] = { ankle: mirror(J.ankle, S), sole, heel, toe, ball: mirror(J.ball, S).z };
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
    else if (P.kind === 'with') { o.a = idx(P.a); }
    else if (P.kind === 'twist') { o.a = idx(P.a); o.b = idx(P.b); o.at = part(P.b).def.a.clone(); o.axis = part(P.b).def.dir.clone(); o.owner = P.b; }
    else if (P.kind === 'toe') { o.foot = rag.extraBones.findIndex(e => e.kind === 'foot' && e.name === P.foot) + D.length; o.ball = head.clone(); o.owner = P.foot; }
    own.push(o);
  }
  rag.rig = { names, own, centre: names.map((nm, i) => rag.bones[i].position.clone()), torso: ['hips', 'chest', 'spine_01', 'spine_02'].map(n => names.indexOf(n)).filter(i => i >= 0), coarse, nd: ND };
  if (ND < names.length) bindSkin(rag, rig);
  useClips(rag);
}

// Each frame, after ragdoll.js has placed the parts' bones and the hand/foot bones: the rig's own bones.
// M (a part's move of the bind pose) = its bone's matrix x (its bind point)^-1; a rig bone's matrix = M' x (its head)
const _mats = [];
const moveOf = (rag, i, out) => { const b = rag.bones[i], c = rag.rig.centre[i]; return out.compose(b.position, b.quaternion, b.scale).multiply(_m.makeTranslation(-c.x, -c.y, -c.z)); };
export function syncRig(rag) {
  const R = rag.rig; if (!R) return;
  for (const o of R.own) {
    const M = _mats[0] || (_mats[0] = new THREE.Matrix4()), bone = rag.bones[o.i];
    if (o.kind === 'with') moveOf(rag, o.a, M);
    else if (o.kind === 'mix' || o.kind === 'twist') {
      moveOf(rag, o.a, M);
      const qa = rag.bones[o.a].quaternion, qb = rag.bones[o.b].quaternion;
      _q.copy(qa).invert().multiply(qb);                          // the child's turn relative to its parent (bind space)
      if (o.kind === 'mix') _q.copy(I).slerp(_q.clone(), o.t); else partTwist(_q, o.axis, o.t, _q);
      M.multiply(pivot(_mats[1] || (_mats[1] = new THREE.Matrix4()), o.at, _q));
      // (a part that's come off: its twist bone goes with it)
      if (o.owner && rag.partHide && rag.partHide[o.owner]) moveOf(rag, o.b, M);
      // (fat thighs: the twist bone thickens with its thigh)
      const sb = rag.bones[o.b].scale; if (o.kind === 'twist' && (sb.x !== 1 || sb.z !== 1)) M.multiply(_m2.makeTranslation(o.head.x, o.head.y, o.head.z).multiply(_m3.makeScale(sb.x, sb.y, sb.z))).multiply(_m.makeTranslation(-o.head.x, -o.head.y, -o.head.z));
    } else if (o.kind === 'toe') {
      moveOf(rag, o.foot, M);
      // the toes stay flat on the floor when the heel comes up (the foot pitched toes-down about the ball)
      const fq = rag.bones[o.foot].quaternion; _v.set(0, 0, 1).applyQuaternion(fq);
      if (_v.y < -0.02 && !(rag.mode === 'ragdoll')) { _v2.set(_v.x, 0, _v.z).normalize(); const lim = Math.min(1, 0.7 / Math.max(1e-3, _v.angleTo(_v2)));
        _q.setFromUnitVectors(_v, _v2); if (lim < 1) _q.slerp(I, 1 - lim);
        _q2.copy(fq).invert(); _q.premultiply(_q2).multiply(fq);  // (into the foot's bind space)
        M.multiply(pivot(_mats[1] || (_mats[1] = new THREE.Matrix4()), o.ball, _q)); }
    }
    M.multiply(_m.makeTranslation(o.head.x, o.head.y, o.head.z));
    M.decompose(bone.position, bone.quaternion, bone.scale);
  }
  if (R.skin) syncSkin(rag);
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
//   - SOFT ones (belly, chest, buttocks, chins, cheeks, the shirt's hem, the shorts and sleeves): a damped spring each,
//     chasing where the body puts it. They lag, overshoot and settle (follow-through, overlapping action, squash and
//     stretch), each at its own frequency (timing), by real time (any frame rate), never past its limit (no tears)
//   - CORRECTIVES at the shoulders, elbows, wrists, hips and knees: pushed out along the skin by the joint's bend (the
//     point of the elbow, the knee cap, the buttock as the hip bends): a bent joint keeps its volume
//   - the FACE: the jaw on a hinge (it opens as food comes up to the mouth, before it gets there, and chews after),
//     blinks, the brows lifting with the jaw; chins and cheeks on springs too
//   - the FINGERS: each finger's curl spread over its three joints (the tip curls in last: an arc, not a board on a hinge)
//   - BREATHING: the chest and belly rise and fall, quicker and deeper after running
const DQ = { blend: 0, soft: 1, corr: 2, face: 3, finger: 4 };
function bindSkin(rag, rig) {
  const B = rig.bones, ND = rig.drivers, K = B.length - ND, names = B.map(b => b.name), J = rig.joints;
  const k = { K, ND, head: new Float32Array(K * 3), n: new Float32Array(K * 3), di: new Int16Array(K * 4), dw: new Float32Array(K * 4), kind: new Uint8Array(K),
    spring: new Int16Array(K).fill(-1), jaw: new Float32Array(K), blink: new Float32Array(K), brow: new Float32Array(K), breath: new Float32Array(K),
    corrJ: new Int16Array(K).fill(-1), gain: new Float32Array(K), fseg: new Int8Array(K).fill(-1), fmid: new Uint8Array(K), fside: [] };
  const soft = rig.soft || {}, springs = [], joints = [], jkey = {};
  const boneIdx = (n) => { const i = names.indexOf(n); if (i >= 0 && i < ND) return i; const p = rag.parts[n]; return p ? rag.list.indexOf(p) : -1; };
  for (let j = 0; j < K; j++) {
    const b = B[ND + j], p = b.p || {};
    k.head.set(b.head, j * 3); k.n.set(b.n || [0, 1, 0], j * 3);
    (b.c || []).slice(0, 4).forEach(([i, w], q) => { k.di[j * 4 + q] = i; k.dw[j * 4 + q] = w; });
    k.kind[j] = DQ[b.kind] || 0;
    const tag = b.kind === 'soft' ? p.tag : p.soft;
    if (tag && soft[tag]) { k.spring[j] = springs.length; springs.push(soft[tag]); }
    k.jaw[j] = p.jaw || 0; k.blink[j] = p.blink || 0; k.brow[j] = p.brow || 0; k.breath[j] = p.breath || 0;
    if (b.kind === 'corr') { const key = p.joint.join('|'); if (!(key in jkey)) { jkey[key] = joints.length; joints.push(p.joint.map(boneIdx)); } k.corrJ[j] = jkey[key]; k.gain[j] = p.gain || 0; }
    if (b.kind === 'finger') { k.fseg[j] = p.seg; k.fmid[j] = p.mid ? 1 : 0; k.fside[j] = 'lArm' + (p.side === 'l' ? 'L' : 'R'); }
  }
  const S = springs.length;
  k.sp = { f: new Float32Array(springs.map(s => s[0])), z: new Float32Array(springs.map(s => s[1])), max: new Float32Array(springs.map(s => s[2])), x: new Float32Array(S * 3), v: new Float32Array(S * 3), pt: new Float32Array(S * 3), on: false };
  k.joints = joints; k.jang = new Float32Array(joints.length);
  k.hinge = new THREE.Vector3(0, J.head[1] + 0.082, J.head[2] - 0.035);
  k.flen = Math.hypot(J.tip[0] - J.knuckle[0], J.tip[1] - J.knuckle[1], J.tip[2] - J.knuckle[2]);
  k.hand = { lArmL: names.indexOf('hand_l'), lArmR: names.indexOf('hand_r') };
  // the drivers' moves this frame: as dual quaternions (8 numbers) and as matrices (for the scaled ones)
  k.dq = new Float32Array(ND * 8); k.dm = new Float32Array(ND * 16); k.scaled = new Uint8Array(ND);
  k.local = new Float32Array(K * 12);       // each skin bone's move (3x3 + where its head goes), the body's own space
  k.face = { jaw: 0, blink: 0, nextBlink: 2 + Math.random() * 3, bt: -1, chew: 0, brow: 0 };
  k.breath0 = { ph: Math.random() * 6, e: 0, last: null };
  rag.rig.skin = k;
}
const _A = new Float32Array(9), _t = new Float32Array(3), _R2 = new Float32Array(9), _sm = new THREE.Matrix4(), _sp = new THREE.Vector3(), _sq = new THREE.Quaternion(), _ss = new THREE.Vector3();
const _fq = new THREE.Quaternion(), _fm = new THREE.Matrix4(), _fm2 = new THREE.Matrix4();
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
function syncSkin(rag) {
  const k = rag.rig.skin, R = rag.rig, ND = k.ND, K = k.K, dq = k.dq, dm = k.dm, dt = Math.min(1 / 15, Math.max(0, rag.lastDt || 1 / 60));
  // ---- the drivers
  for (let i = 0; i < ND; i++) {
    moveOf(rag, i, _sm); const e = _sm.elements; dm.set(e, i * 16);
    _sm.decompose(_sp, _sq, _ss); k.scaled[i] = (Math.abs(_ss.x - 1) > 1e-3 || Math.abs(_ss.y - 1) > 1e-3 || Math.abs(_ss.z - 1) > 1e-3) ? 1 : 0;
    const qx = _sq.x, qy = _sq.y, qz = _sq.z, qw = _sq.w, tx = e[12], ty = e[13], tz = e[14], o = i * 8;
    dq[o] = qx; dq[o + 1] = qy; dq[o + 2] = qz; dq[o + 3] = qw;
    dq[o + 4] = 0.5 * (tx * qw + ty * qz - tz * qy); dq[o + 5] = 0.5 * (-tx * qz + ty * qw + tz * qx); dq[o + 6] = 0.5 * (tx * qy - ty * qx + tz * qw); dq[o + 7] = -0.5 * (tx * qx + ty * qy + tz * qz);
  }
  // ---- the joints' bends (for the correctives)
  for (let j = 0; j < k.joints.length; j++) { const [a, b] = k.joints[j]; if (a < 0 || b < 0) { k.jang[j] = 0; continue; }
    _fq.copy(rag.bones[a].quaternion).invert().multiply(rag.bones[b].quaternion); k.jang[j] = Math.min(2.2, 2 * Math.acos(Math.min(1, Math.abs(_fq.w)))); }
  // ---- the face: the jaw opens as the food comes up (before it gets there), chews after; blinks; the brows lift with the jaw
  const F = k.face, cl = rag.clips; let jawT = 0;
  if (cl && cl.cur === 'eat') { const f = cl.curT / cl.curDur; jawT = smooth((f - 0.08) / 0.2) * 0.85; if (f > 0.5) { F.chew = 1.6; jawT = 0.35 + 0.3 * Math.sin(cl.curT * 13.8); } }
  else if (F.chew > 0) { F.chew -= dt; jawT = Math.max(0, 0.3 + 0.3 * Math.sin(F.chew * 13.8)) * Math.min(1, F.chew / 0.4); }
  if (rag.mode === 'ragdoll') jawT = 0.5;      // (out cold: the mouth falls open)
  F.jaw += (jawT - F.jaw) * Math.min(1, dt * 16); F.brow = F.jaw * 0.4;
  F.nextBlink -= dt; if (F.nextBlink <= 0) { F.bt = 0; F.nextBlink = 2.5 + Math.random() * 3.5; }
  if (F.bt >= 0) { F.bt += dt; F.blink = F.bt < 0.07 ? smooth(F.bt / 0.07) : smooth(1 - (F.bt - 0.07) / 0.11); if (F.bt > 0.18) { F.bt = -1; F.blink = 0; } }
  if (rag.mode === 'ragdoll') F.blink = 1;
  const jawA = F.jaw * 0.09, cj = Math.cos(jawA), sj = Math.sin(jawA);
  // ---- breathing: about 14 a minute standing, quicker and deeper after running (how hard he's been going, eased)
  const Bz = k.breath0, pb = rag.bones[0].position; let sp = 0;
  if (Bz.last && dt > 0) sp = Math.hypot(pb.x - Bz.last.x, pb.z - Bz.last.z) / dt; (Bz.last || (Bz.last = new THREE.Vector3())).copy(pb);
  Bz.e += (Math.min(1, sp / 4) - Bz.e) * Math.min(1, dt / (sp > 1 ? 4 : 10));
  Bz.ph += dt * 2 * Math.PI * (0.23 + 0.35 * Bz.e); const breath = Math.sin(Bz.ph) * (1 + 1.2 * Bz.e);
  // ---- each skin bone
  const L = k.local, sp2 = k.sp, H = k.head, NN = k.n;
  for (let j = 0; j < K; j++) {
    const kind = k.kind[j], hx = H[j * 3], hy = H[j * 3 + 1], hz = H[j * 3 + 2];
    let px = hx, py = hy, pz = hz;      // (the bone's head, after its own move in the bind pose: the jaw, a blink)
    let pre = null;                      // (its own turn in the bind pose, before the body's: 3x3)
    if (kind === DQ.finger) {
      // the hand's move, then the finger's curl over its three joints (knuckle, middle, end), each about the hand's width
      const side = k.fside[j], ax = rag.handAxes && rag.handAxes[side], hp = rag.handPose && rag.handPose[side], hb = k.hand[side];
      moveOf(rag, hb, _fm); const curl = hp ? (k.fmid[j] ? hp.mid : hp.curl) : 0;
      if (ax && curl) { const th = curl * 1.55 * ax.curlSign, seg = k.fseg[j], Lf = k.flen, fr = [0.45, 0.33, 0.22];
        for (let s = 0; s <= seg; s++) { const pv = _sp.copy(ax.knuckle).addScaledVector(ax.along, s === 0 ? 0 : s === 1 ? 0.38 * Lf : 0.68 * Lf); _fm.multiply(pivot(_fm2, pv, _fq.setFromAxisAngle(ax.width, th * fr[s]))); } }
      const e = _fm.elements; _A[0] = e[0]; _A[1] = e[1]; _A[2] = e[2]; _A[3] = e[4]; _A[4] = e[5]; _A[5] = e[6]; _A[6] = e[8]; _A[7] = e[9]; _A[8] = e[10]; _t[0] = e[12]; _t[1] = e[13]; _t[2] = e[14];
    } else {
      // the drivers' blend: dual quaternions, or matrices when one is scaled
      let scaled = 0; for (let q = 0; q < 4; q++) if (k.dw[j * 4 + q] > 0 && k.scaled[k.di[j * 4 + q]]) scaled = 1;
      if (scaled) {
        _A.fill(0); _t.fill(0);
        for (let q = 0; q < 4; q++) { const w = k.dw[j * 4 + q]; if (!(w > 0)) continue; const o = k.di[j * 4 + q] * 16;
          _A[0] += w * dm[o]; _A[1] += w * dm[o + 1]; _A[2] += w * dm[o + 2]; _A[3] += w * dm[o + 4]; _A[4] += w * dm[o + 5]; _A[5] += w * dm[o + 6]; _A[6] += w * dm[o + 8]; _A[7] += w * dm[o + 9]; _A[8] += w * dm[o + 10]; _t[0] += w * dm[o + 12]; _t[1] += w * dm[o + 13]; _t[2] += w * dm[o + 14]; }
      } else {
        let bx = 0, by = 0, bz = 0, bw = 0, ex = 0, ey = 0, ez = 0, ew = 0, o0 = -1;
        for (let q = 0; q < 4; q++) { const w0 = k.dw[j * 4 + q]; if (!(w0 > 0)) continue; const o = k.di[j * 4 + q] * 8; if (o0 < 0) o0 = o;
          const w = (dq[o] * dq[o0] + dq[o + 1] * dq[o0 + 1] + dq[o + 2] * dq[o0 + 2] + dq[o + 3] * dq[o0 + 3]) < 0 ? -w0 : w0;
          bx += w * dq[o]; by += w * dq[o + 1]; bz += w * dq[o + 2]; bw += w * dq[o + 3]; ex += w * dq[o + 4]; ey += w * dq[o + 5]; ez += w * dq[o + 6]; ew += w * dq[o + 7]; }
        const l = Math.hypot(bx, by, bz, bw) || 1; bx /= l; by /= l; bz /= l; bw /= l; ex /= l; ey /= l; ez /= l; ew /= l;
        _t[0] = 2 * (-ew * bx + ex * bw - ey * bz + ez * by); _t[1] = 2 * (-ew * by + ex * bz + ey * bw - ez * bx); _t[2] = 2 * (-ew * bz - ex * by + ey * bx + ez * bw);
        const x2 = bx + bx, y2 = by + by, z2 = bz + bz, xx = bx * x2, xy = bx * y2, xz = bx * z2, yy = by * y2, yz = by * z2, zz = bz * z2, wx = bw * x2, wy = bw * y2, wz = bw * z2;
        _A[0] = 1 - (yy + zz); _A[1] = xy + wz; _A[2] = xz - wy; _A[3] = xy - wz; _A[4] = 1 - (xx + zz); _A[5] = yz + wx; _A[6] = xz + wy; _A[7] = yz - wx; _A[8] = 1 - (xx + yy);
      }
      // the face's own moves, in the bind pose: the jaw turns about its hinge (x axis), lids and brows slide
      if (kind === DQ.face) {
        const f = k.jaw[j]; if (f && jawA) { const a = jawA * f, c = Math.cos(a), s = Math.sin(a), hy0 = k.hinge.y, hz0 = k.hinge.z, dy = hy - hy0, dz = hz - hz0;
          py = hy0 + dy * c - dz * s; pz = hz0 + dy * s + dz * c; pre = _R2; _R2[0] = 1; _R2[1] = 0; _R2[2] = 0; _R2[3] = 0; _R2[4] = c; _R2[5] = s; _R2[6] = 0; _R2[7] = -s; _R2[8] = c; }
        py += -0.0026 * k.blink[j] * F.blink + 0.003 * k.brow[j] * F.brow;
      }
    }
    // the bone's matrix: A x pre (its turn), and where its head goes: A p + t, plus pushes along the skin's normal (turned)
    const o = j * 12, nx = NN[j * 3], ny = NN[j * 3 + 1], nz = NN[j * 3 + 2];
    let X = _A[0] * px + _A[3] * py + _A[6] * pz + _t[0], Y = _A[1] * px + _A[4] * py + _A[7] * pz + _t[1], Z = _A[2] * px + _A[5] * py + _A[8] * pz + _t[2];
    let push = 0;
    if (kind === DQ.corr) push += k.gain[j] * k.jang[k.corrJ[j]];
    if (k.breath[j]) push += k.breath[j] * breath * 0.5;
    if (push) { X += push * (_A[0] * nx + _A[3] * ny + _A[6] * nz); Y += push * (_A[1] * nx + _A[4] * ny + _A[7] * nz); Z += push * (_A[2] * nx + _A[5] * ny + _A[8] * nz); }
    // a soft part: its spring chases that spot
    const si = k.spring[j];
    if (si >= 0 && dt > 0) {
      const s3 = si * 3, x = sp2.x, v = sp2.v, pt = sp2.pt;
      if (!sp2.on || Math.hypot(x[s3] - X, x[s3 + 1] - Y, x[s3 + 2] - Z) > 0.3) { x[s3] = X; x[s3 + 1] = Y; x[s3 + 2] = Z; v[s3] = v[s3 + 1] = v[s3 + 2] = 0; pt[s3] = X; pt[s3 + 1] = Y; pt[s3 + 2] = Z; }
      const w = 2 * Math.PI * sp2.f[si], kk = w * w, cc = 2 * sp2.z[si] * w, mx = sp2.max[si];
      const vpx = (X - pt[s3]) / dt, vpy = (Y - pt[s3 + 1]) / dt, vpz = (Z - pt[s3 + 2]) / dt; pt[s3] = X; pt[s3 + 1] = Y; pt[s3 + 2] = Z;
      const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
      for (let it = 0; it < n; it++) {
        const ax2 = kk * (X - x[s3]) - cc * (v[s3] - vpx), ay2 = kk * (Y - x[s3 + 1]) - cc * (v[s3 + 1] - vpy), az2 = kk * (Z - x[s3 + 2]) - cc * (v[s3 + 2] - vpz);
        v[s3] += ax2 * h; v[s3 + 1] += ay2 * h; v[s3 + 2] += az2 * h; x[s3] += v[s3] * h; x[s3 + 1] += v[s3 + 1] * h; x[s3 + 2] += v[s3 + 2] * h;
      }
      let ox = x[s3] - X, oy = x[s3 + 1] - Y, oz = x[s3 + 2] - Z; const ol = Math.hypot(ox, oy, oz);
      if (ol > mx) { const f = mx / ol; ox *= f; oy *= f; oz *= f; x[s3] = X + ox; x[s3 + 1] = Y + oy; x[s3 + 2] = Z + oz; v[s3] = vpx; v[s3 + 1] = vpy; v[s3 + 2] = vpz; }
      X += ox; Y += oy; Z += oz;
    }
    // (stored as the 3x3 and where the bind pose's head goes: the bone's matrix is [M | X - M head])
    if (pre) { for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) L[o + c * 3 + r] = _A[r] * pre[c * 3] + _A[3 + r] * pre[c * 3 + 1] + _A[6 + r] * pre[c * 3 + 2]; }
    else for (let q = 0; q < 9; q++) L[o + q] = _A[q];
    L[o + 9] = X; L[o + 10] = Y; L[o + 11] = Z;
  }
  sp2.on = true;
}
// The skin bones' world matrices (after the body's group has been scaled: ragdoll.js sync calls this last). A bone's bind
// matrix is a move to its head, so its matrix now is [M | X] in the group, times the group's
const _G = new THREE.Matrix4();
export function rigWorld(rag) {
  const R = rag.rig, k = R && R.skin; if (!k) return;
  const g = rag.group; g.updateMatrix(); if (g.parent) _G.multiplyMatrices(g.parent.matrixWorld, g.matrix); else _G.copy(g.matrix);
  const G = _G.elements, id = G[0] === 1 && G[5] === 1 && G[10] === 1 && !G[1] && !G[2] && !G[4] && !G[6] && !G[8] && !G[9] && !G[12] && !G[13] && !G[14];
  const L = k.local, bones = rag.bones, ND = k.ND;
  for (let j = 0; j < k.K; j++) {
    const o = j * 12, e = bones[ND + j].matrixWorld.elements;
    e[0] = L[o]; e[1] = L[o + 1]; e[2] = L[o + 2]; e[3] = 0; e[4] = L[o + 3]; e[5] = L[o + 4]; e[6] = L[o + 5]; e[7] = 0; e[8] = L[o + 6]; e[9] = L[o + 7]; e[10] = L[o + 8]; e[11] = 0; e[12] = L[o + 9]; e[13] = L[o + 10]; e[14] = L[o + 11]; e[15] = 1;
    if (!id) bones[ND + j].matrixWorld.premultiply(_G);
  }
}

// ================================================================= CLIPS
// Motion-captured clips (assets/anim/clips.json, made by tools/rig/retarget.py from Quaternius' Universal Animation
// Library and the CMU motion capture database): each a turn per ragdoll part over time (the game's frame, bind = a
// T-pose). Played with three.js's AnimationMixer onto stand-ins for the parts (so blending and cross-fades are its own),
// then laid over the pose the game's own layers made:
//   - the base: idle, walk, jog, run, by how fast the body really goes (gait.js), the walk cycles locked to the gait's
//     own step (its left foot lands when the clip's does), so the arms swing against the planted legs. The legs and
//     hips stay gait.js's (feet planted where they land, never sliding); the clip gives the chest, head and arms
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
    // (a walk cycle: when its left foot lands, as a share of the cycle: where its left ankle is furthest forward)
    let land = 0;
    if (c.loop && name !== 'idle') { let best = -9; const u = new THREE.Quaternion(), l = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3();
      for (let i = 0; i < c.n; i++) { u.fromArray(c.uLegL, i * 4); l.fromArray(c.lLegL, i * 4); const z = a.set(0, -0.43, 0).applyQuaternion(u).z + b.set(0, -0.39, 0).applyQuaternion(l).z; if (z > best) { best = z; land = i / (c.n - 1); } } }
    out.clips[name] = { clip, loop: c.loop, land, dur: clip.duration };
  }
  return out;
}
const UPPER = ['chest', 'head', 'uArmL', 'lArmL', 'uArmR', 'lArmR'];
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
    const ch = rag.parts.chest.def; this.out = THREE.MathUtils.clamp(((ch.half ? ch.half[0] : 0.17) - 0.15) * 2.2, 0, 0.3);
    this.mix = 1;           // how much the clips take over (1 = all of the chest, head and arms)
  }
  // a one-off: 'eat' or 'throw' (speed: how much faster than captured)
  play(name, speed = 1) { const c = this.lib.clips[name]; if (!c || c.loop) return false; this.cur = name; this.curT = 0; this.curW = 0; const a = this.acts[name]; a.reset(); a.timeScale = speed; a.setEffectiveWeight(1); a.play(); this.curDur = c.dur / speed; return true; }
  busy() { return !!this.cur; }
  // eating: how much the hand should be pinned at the mouth now (the clip lifts it there and holds it; the person it was
  // captured from was a different shape, so the game's arm reach puts the hand right on the mouth while it's up)
  reach() { if (this.cur !== 'eat') return 0; const f = this.curT / this.curDur, S = THREE.MathUtils.smoothstep; return S(f, 0.1, 0.34) * (1 - S(f, 0.62, 0.84)); }
  // after gait.js has posed the body this frame: g = the gait (its phase, speed, how much it's moving)
  apply(g, dt) {
    const r = this.rag, P = r.pose;
    if (this.frame !== r.frameNo) { this.frame = r.frameNo;
      const mw = g ? g.moveW || 0 : 0, v = g ? g.vb || 0 : 0;
      // the base: by speed (m/s, as gait.js measures it)
      const run = THREE.MathUtils.smoothstep(v, 3.4, 4.8), jog = THREE.MathUtils.smoothstep(v, 1.9, 2.8) * (1 - run), walk = (1 - jog - run);
      const w = { idle: 1 - mw, walk: mw * walk, jog: mw * jog, run: mw * run };
      for (const [n, k] of Object.entries(w)) { const a = this.acts[n], c = this.lib.clips[n]; if (!a) continue; a.setEffectiveWeight(k);
        if (n === 'idle') a.time = ((a.time || 0) + dt) % c.dur; else a.time = ((((g ? g.ph || 0 : 0) + c.land) % 1) + 1) % 1 * c.dur; }
      this.base.update(0);
      // (one-offs eased in and out: slow in, slow out)
      if (this.cur) { this.curT += dt; const D = this.curDur, k = Math.min(1, this.curT / 0.18, (D - this.curT) / 0.3); this.curW = smooth(k); this.one.update(dt); if (this.curT >= D) { this.acts[this.cur].stop(); this.cur = null; this.curW = 0; } }
    }
    const k = this.mix; if (k <= 0) return;
    // (on the move the trunk is mostly gait.js's: the library's jog and sprint lean far more than real runners do)
    const mw = g ? g.moveW || 0 : 0, part = { chest: 1 - 0.6 * mw, head: 1 - 0.5 * mw };
    const target = (root, p) => { _q.copy(root.getObjectByName(p).quaternion).multiply(this.C[p]);
      // (arms held out round a broad body: turned out about the way the body faces)
      if (this.out && p.startsWith('uArm')) _q.premultiply(_q2.setFromAxisAngle(_v.set(0, 0, 1), p.endsWith('L') ? this.out : -this.out));
      return _q; };
    for (const p of UPPER) {
      const kb = k * (part[p] ?? 1); if (kb >= 0.999) P[p].copy(target(this.baseRoot, p)); else if (kb > 0) P[p].slerp(target(this.baseRoot, p), kb);
      if (this.curW > 0) P[p].slerp(target(this.oneRoot, p), this.curW * k);
    }
    // the hands' turn at the wrist (the fingers are left to gait.js / the game)
    if (r.handPose) for (const S of ['L', 'R']) { const hp = r.handPose['lArm' + S]; if (!hp) continue; const b = this.baseRoot.getObjectByName('hand' + S).quaternion; _q.copy(b);
      if (this.curW > 0) _q.slerp(this.oneRoot.getObjectByName('hand' + S).quaternion, this.curW); hp.q.copy(I).slerp(_q, k * 0.7); }
  }
}
// give a rigged ragdoll its clip layer once the clips have loaded
export function useClips(rag) { if (rag.clips || rag._clipsP) return; rag._clipsP = loadClips().then((lib) => { if (lib && !rag.clips) rag.clips = new ClipLayer(rag, lib); }); }
