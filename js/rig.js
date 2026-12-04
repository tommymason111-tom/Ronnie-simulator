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
export function rigOn(def) { const s = ss('rs_rig'); if (s === '1') return !!(def && def.rig); if (s === '0') return false; return !!(def && def.rig && def.rig.on); }
// the model and bind a squad def uses
export function modelFor(def) { return def.rig && rigOn(def) ? { url: def.rig.model, body: { ...def.modelBody, bind: def.rig.bind } } : { url: def.model, body: def.modelBody }; }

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
  for (const S of ['L', 'R']) {
    const s = S.toLowerCase(), fb = names.indexOf('foot_' + s), tb = names.indexOf('toe_' + s), name = 'lLeg' + S;
    let sole = Infinity; for (let i = 0; i < pos.count; i++) { const b = si.getX(i); if ((b === fb || b === tb) && sw.getX(i) > 0.5) sole = Math.min(sole, pos.getY(i)); }
    let heel = Infinity, toe = -Infinity; for (let i = 0; i < pos.count; i++) { const b = si.getX(i); if ((b !== fb && b !== tb) || pos.getY(i) > sole + 0.045) continue; heel = Math.min(heel, pos.getZ(i)); toe = Math.max(toe, pos.getZ(i)); }
    if (!isFinite(sole) || !(toe > heel)) continue;
    rag.footAxes[name] = { ankle: mirror(J.ankle, S), sole, heel, toe, ball: mirror(J.ball, S).z };
    rag.footPose[name] = { q: new THREE.Quaternion() }; rag.footBone[name] = fb;
  }
  if (!Object.keys(rag.footAxes).length) { rag.footAxes = null; rag.footPose = null; }
  // ---- the bones: the parts' at their centres, the hand/foot bones at their part's centre (as ragdoll.js's), the
  // rig's own at their heads. Bind = that point, no turn.
  rag.bones = names.map((nm, i) => {
    const b = new THREE.Bone(); b.name = nm;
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
  rag.rig = { names, own, centre: names.map((nm, i) => rag.bones[i].position.clone()), torso: ['hips', 'chest', 'spine_01', 'spine_02'].map(n => names.indexOf(n)).filter(i => i >= 0) };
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
      if (this.cur) { this.curT += dt; const D = this.curDur, k = Math.min(1, this.curT / 0.18, (D - this.curT) / 0.3); this.curW = Math.max(0, k); this.one.update(dt); if (this.curT >= D) { this.acts[this.cur].stop(); this.cur = null; this.curW = 0; } }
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
