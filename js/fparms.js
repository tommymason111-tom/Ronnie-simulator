// FIRST-PERSON ARMS (2.31.341, the owner's brief of 2026-12-08): on a phone or a computer, the arms and hands you see
// are your own character's, built from their own model: the same mesh, picture, sleeves, watch and skin as everyone else
// sees on you (Chloe's arms when you're Chloe), with real fingers that close round whatever's in them.
//
// HOW (one system, no lag): a second copy of your character's body (js/ragdoll.js, its rig: js/rig.js, its hands:
// js/handrig.js) that lives on the camera. Only its arms and hands are drawn. Every frame, once whatever you're holding
// is in place (S&D's gun, Prop Hunt's, Run the Pub's plate, the food in your hand), each hand is put exactly where its
// grip on that thing says (js/grips.js fitGrip: fitted to the thing's own mesh, once per character, hand and thing) and
// the arm is solved to it from your shoulder (two bones, the elbow down and out, the forearm rolling to turn the hand),
// so the body, arms, hands and the thing are one rigid picture: nothing eases after anything else.
//
// THE LENS: the arms and what they hold are drawn through their own narrower lens (a view model's field of view: rsFpProj
// in their shaders), always in front of the world. A phone held upright sees the world through 100 degrees top to
// bottom, and anything near the bottom of that view is stretched to twice its length (the long tube arms coming in from
// off the screen). Through ~90 degrees (and seen from a little further back: the hip spot, sndguns.js fpStance) they're their real size and shape.
import * as THREE from 'three';
import { Ragdoll } from './ragdoll.js';
import { modelFor } from './rig.js';
import { SQUAD } from './squad.js';
import { TOMMY_DEF } from './tommy.js';
import { fitGrip, surfaceOf, surfaceDone } from './grips.js';
import { anatomy, poseHand } from './anatomy.js';
import { hands2On } from './hands2.js';
import { newBody, handsKey } from './bodies.js';
import { armSkin } from './armskin.js';

const ss = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
export const FP_OFF = ss('rs_fparms') === '0';      // (sessionStorage rs_fparms = '0': the old view models, for comparing)

// ---------------------------------------------------------------- THE LENS
// The view model's own projection: every first-person material's vertex shader uses it instead of the camera's, and
// puts its depth in the nearest 1% (in front of anything in the world; nothing in the world is that close: the near
// plane is 5cm). Light, shadows and fog still work from the real place (the view-space position is the camera's).
export const fpProj = { value: new THREE.Matrix4() };
// (1 while the picture's drawn from your own eyes; 0 in any other picture of the world (a wall camera's feed in
// Imposter): there anything first person is drawn plainly, where it really is, not through the lens on top of it all)
const fpOn = { value: 1 };
const LENS = { fov: 0, aspect: 0, near: 0.01 };
// the lens for a camera: upright phones ~90 degrees top to bottom (their world is 100), wide screens the world's own (60)
// at most. (window.__fpfov: tuning)
// (from the camera's own unzoomed field of view (main.js fitCamera: userData.fov0): aiming down the sights zooms the
// world, not your hands)
export function fpFov(cam) { const w = window.__fpfov; if (w) return w; const a = cam.aspect || 1; return Math.min((cam.userData && cam.userData.fov0) || cam.fov, a < 1 ? 78 + 26 * a : Math.max(58, 104 - 115 * (a - 1))); }
export function fpLens(cam) {
  const fov = fpFov(cam), a = cam.aspect || 1; if (fov === LENS.fov && a === LENS.aspect && cam.fov === LENS.camFov) return LENS;
  const t = Math.tan(THREE.MathUtils.degToRad(fov) / 2), n = LENS.near, f = 20;
  if (fov !== LENS.fov || a !== LENS.aspect) { LENS.fov = fov; LENS.aspect = a; fpProj.value.set(1 / (t * a), 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0); }
  LENS.k = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / t;      // (a point drawn through this lens sits where the camera's would draw a point k times further off the middle)
  LENS.camFov = cam.fov; return LENS;
}
// where a point on the view model (camera space) looks to be in the world: the same spot on the screen at the same
// distance (a tracer leaves the muzzle you see)
export function fpApparent(cam, local, out = new THREE.Vector3()) {
  const k = fpLens(cam).k; out.set(local.x * k, local.y * k, local.z); return cam.localToWorld(out);
}
// LOOKING THROUGH THE SIGHT ON YOUR OWN GUN: where its tube's open middle is as you aim (x, y and radius at 1m from your
// eye; radius 0: not aimed, or a gun with open sights). Nothing of the gun's drawn inside it: the optic's glass is solid on
// the model, and you'd be looking at the back of it
export const fpHole = { value: new THREE.Vector3(0, 0, 0) };
const MATS = new WeakMap();
const FP_VERT = '#include <project_vertex>\n  if (rsFpOn > 0.5) { gl_Position = rsFpProj * mvPosition; gl_Position.z = 0.01 * gl_Position.z - 0.99 * gl_Position.w; }';
// a material's first-person twin (made once, kept): the same in every way but drawn through the view model's lens
// an arm's triangles of a skinned mesh by its bones: a point is an arm's if at least half its weight is on that arm's
// bones, a triangle if all three are
function armTris(geo, names) {
  const SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, np = geo.attributes.position.count, side = new Uint8Array(np), ix = geo.index.array, out = [];
  const arm = names.map(n => { const m = /^(upperarm|elbow|forearm|hand|fingers|middle|thumb|index|ring|little|pinky|palm|wrist)/.test(n) && /(?:^|_)([lr])(?:_|$)/.exec(n); return m ? (m[1] === 'l' ? 1 : 2) : 0; });
  for (let v = 0; v < np; v++) { let l = 0, r = 0; for (let c = 0; c < 4; c++) { const a = arm[SI.getComponent(v, c)], w = SW.getComponent(v, c); if (a === 1) l += w; else if (a === 2) r += w; } side[v] = l >= 0.5 ? 1 : r >= 0.5 ? 2 : 0; }
  for (let t = 0; t < ix.length / 3; t++) { const a = side[ix[t * 3]]; if (a && a === side[ix[t * 3 + 1]] && a === side[ix[t * 3 + 2]]) out.push(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]); }
  return out;
}
export function fpMat(m) {
  if (!m || (m.userData && m.userData.fpOf)) return m;
  let f = MATS.get(m); if (f) return f;
  f = m.clone(); f.userData = { fpOf: true }; const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  f.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); sh.uniforms.rsFpProj = fpProj; sh.uniforms.rsFpOn = fpOn;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 rsFpProj;\nuniform float rsFpOn;').replace('#include <project_vertex>', FP_VERT);
    // (the skin always lit from its outside: it's drawn both sides, and as a forearm turned palm up a few of its thinnest triangles folded over and were lit from behind: dark slits across it)
    if (sh.fragmentShader.includes('varying float vTone')) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    if (sh.fragmentShader.includes('varying vec4 vSurf')) { sh.uniforms.rsHole = fpHole; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 rsHole;\nvoid main() {\n  if (rsHole.z > 0.0 && distance(vViewPosition.xy, -rsHole.xy * vViewPosition.z) < rsHole.z * vViewPosition.z) discard;'); } };
  f.customProgramCacheKey = () => 'rsfp|' + key;
  MATS.set(m, f); return f;
}
// everything in a first-person thing drawn through the lens (and never casting a shadow: it's 40cm from your eyes)
// (not what first person never shows: userData.fpSkip, the old floating hands)
export function fpify(obj) {
  const walk = (o) => { if (o.userData && o.userData.fpSkip) return; if (o.material) { o.material = Array.isArray(o.material) ? o.material.map(fpMat) : fpMat(o.material); o.castShadow = false; o.frustumCulled = false; } for (const c of o.children) walk(c); };
  walk(obj); return obj;
}
// each twin a first-person thing will draw, with the kind of thing it's on (its program's key here)
function twins(obj, fn) {
  const walk = (o) => { if (o.userData && o.userData.fpSkip) return;
    if ((o.isMesh || o.isSprite || o.isPoints || o.isLine) && o.material) for (const m of [].concat(o.material)) { const wk = m.customProgramCacheKey(), gun = /(^|\|)weapon-/.test(wk); if (o.isSkinnedMesh && !gun) continue;      // (the rebuilt guns' pictures are each their own material but one program between them: built once, for a jointed one and for a plain one)
      const t = fpMat(m); if (t) fn((gun ? wk.replace('rsfp|', '') + JSON.stringify(t.defines || 0) : t.id) + (o.isSkinnedMesh ? 'k' : o.isInstancedMesh ? 'i' : o.isSprite ? 's' : o.isPoints ? 'p' : o.isLine ? 'l' : ''), t, o); }
    for (const c of o.children) walk(c); };
  walk(obj);
}
const WARMED = new Set(), WARMING = new Set();
async function waitReady(R, maxMs = 6000) {      // (as shaderwarm.js: until the browser's built them, where it builds in the background)
  const t0 = performance.now();
  for (;;) { let n = 0; for (const p of R.info.programs || []) { try { if (p.isReady && !p.isReady()) n++; } catch (e) {} }
    if (!n || performance.now() - t0 > maxMs) return; await new Promise(r => setTimeout(r, 30)); }
}

// ---------------------------------------------------------------- YOUR CHARACTER'S BODY, ON THE CAMERA
const NOPHYS = { world: { addBody() {}, removeBody() {}, addConstraint() {}, removeConstraint() {}, addEventListener() {}, removeEventListener() {} }, STEP: 1 / 60, alpha: 1 };
const ARM_PARTS = ['upper arm L', 'upper arm R', 'forearm L', 'forearm R', 'hand L', 'hand R', 'fingers L', 'fingers R'];
const defOf = (ch) => ch === 'tommy' ? TOMMY_DEF : SQUAD[ch];
const SIDE = { R: 'lArmR', L: 'lArmL' };
const UPPER_TAKES = 1;      // (how much of a palm-forward scan's extra forearm turn the upper arm takes instead: arm(), below)
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _s = new THREE.Vector3(), _tp = new THREE.Vector3();
const I = new THREE.Quaternion(), _e = new THREE.Euler();
const wrapPi = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
// a rotation taking the frame (a0, b0) to (a1, b1) (each pair: two directions at right angles)
const _fa = new THREE.Vector3(), _fb = new THREE.Vector3(), _fc = new THREE.Vector3(), _fd = new THREE.Vector3(), _fm = new THREE.Matrix4(), _fn = new THREE.Matrix4();
function frameTurn(a0, b0, a1, b1, out) {
  _fa.copy(b0).addScaledVector(a0, -b0.dot(a0)).normalize(); _fb.copy(b1).addScaledVector(a1, -b1.dot(a1)).normalize();
  _fm.makeBasis(a0, _fa, _fc.crossVectors(a0, _fa)); _fn.makeBasis(a1, _fb, _fd.crossVectors(a1, _fb));
  return out.setFromRotationMatrix(_fn.multiply(_fm.transpose()));
}

// a shoulder moved by the stance (st.shrug: { R: [in, up, back] }, metres for an arm 48cm long; in: towards your
// middle), as the collarbone lets a real one: a long gun's firing shoulder rises and draws back and in to the grip held
// up by it (sndguns.js fpStance). All the way for a hand within 62% of the arm's length of it, none for one 90% out (an
// arm stretched to a far grip needs no help, and how far out a gun can go (sndguns.js fpReach) stays as it was).
// v: the shoulder in the body's frame (+x your left, +z forward), moved in place; Wt: the wrist's spot
function shrugOf(A, S, st, v, Wt) {
  const s = st && st.shrug && st.shrug[S]; if (!s) return v;
  const L = A.Lu + A.Lf, k = THREE.MathUtils.smoothstep(0.9 - Wt.distanceTo(v) / L, 0, 0.28) * L / 0.48;
  return v.set(v.x + (S === 'R' ? s[0] : -s[0]) * k, v.y + s[1] * k, v.z - s[2] * k);
}

const SKIN_OFF = (() => { try { return sessionStorage.getItem('rs_armskin') === '0'; } catch (e) { return false; } })();
class Body {
  constructor(ch) { this.ch = ch; this.ready = false; this.failed = false; ship(ch); }
  async load() {
    const def = defOf(this.ch); if (!def || !def.model) throw new Error('fparms: no model for ' + this.ch);
    const mf = modelFor(def), holder = new THREE.Group();
    const rag = this.rag = new Ragdoll(holder, NOPHYS, mf.body); rag.keepNear = true; rag.fp = true;
    // (built exactly as everyone else sees you: whatever the model load does to a character's skin, hands and anatomy
    // (ragdoll.js loadModel, rig.js; the characters' anatomy config) your arms have too. One source, nothing copied here)
    await rag.loadModel(mf.url);
    if (!rag.rig || !rag.handAxes || !rag.mesh) throw new Error('fparms: ' + this.ch + ' has no rig');
    // only the arms and hands are drawn (the body still moves under them: the skin at the shoulders blends with it)
    const R = rag.rig, base = (rag.qlod && rag.qlod.base) || rag.mesh.geometry, ix = base.index.array;
    const tp = Uint8Array.from(atob(R.tpart), c => c.charCodeAt(0)), keep = new Set(ARM_PARTS.map(n => R.parts.indexOf(n)).filter(i => i >= 0));
    const out = [], nt = ix.length / 3;
    if (tp.length === nt) { for (let t = 0; t < nt; t++) if (keep.has(tp[t])) out.push(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]); }
    else {      // (the hands made finer since the parts were marked (handmesh.js: every triangle after the first hand one moved
      // on, so the marks picked the wrong ones: shreds of hand, 2.31.384): each arm found by its bones instead, a point
      // its arm's if at least half its weight is on that arm's bones, a triangle if all three are)
      // (a new body (js/bodies.js): a good way into the shoulder too. By halves its sleeve ended in a ragged edge that showed on a short screen, his skin through the holes: Ronnie, the SMG)
      const half = R.own ? 0.08 : 0.5, SI = base.attributes.skinIndex, SW = base.attributes.skinWeight, np = base.attributes.position.count, side = new Uint8Array(np);
      const arm = R.names.map(n => { const m = /^(upperarm|elbow|forearm|hand|fingers|middle|thumb|index|ring|little|pinky|palm|wrist)/.test(n) && /(?:^|_)([lr])(?:_|$)/.exec(n); return m ? (m[1] === 'l' ? 1 : 2) : 0; });
      for (let v = 0; v < np; v++) { let l = 0, r = 0; for (let c = 0; c < 4; c++) { const a = arm[SI.getComponent(v, c)], w = SW.getComponent(v, c); if (a === 1) l += w; else if (a === 2) r += w; } side[v] = l >= half && l >= r ? 1 : r >= half ? 2 : 0; }
      for (let t = 0; t < nt; t++) { const a = side[ix[t * 3]]; if (a && a === side[ix[t * 3 + 1]] && a === side[ix[t * 3 + 2]]) out.push(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]); } }
    const g = new THREE.BufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    // (not the body's getting-fatter shape: it was never turned on here, and it's a picture more to draw with)
    g.setIndex(out); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
    const mesh = this.mesh = new THREE.SkinnedMesh(g, fpMat(rag.mesh.material)); mesh.name = 'fp arms ' + this.ch;
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = rag.mesh.receiveShadow; mesh.renderOrder = 4;
    rag.group.add(mesh); mesh.bind(rag.mesh.skeleton, rag.mesh.bindMatrix);
    rag.mesh.visible = false; rag.__rigHooked = null;      // (the rig hooks its skin work onto whatever of it is drawn: rig.js hookSkin, again with this one)
    // (a body in layers (js/layers.js, Tommy in layers): its sleeves are the overshirt's and the T-shirt's, not its body's
    // (under them its upper arms are the hidden body, bare): their arms' triangles too, through the same lens, and the
    // rest of the clothes not drawn)
    if (rag.layers) for (const m of rag.layers.meshes) { m.visible = false; const cg = m.geometry, sub = armTris(cg, R.names); if (!sub.length) continue;
      const g2 = new THREE.BufferGeometry(); for (const k in cg.attributes) g2.setAttribute(k, cg.attributes[k]); g2.userData = cg.userData; g2.setIndex(sub); g2.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
      const sm = new THREE.SkinnedMesh(g2, fpMat(m.material)); sm.name = 'fp sleeves ' + m.userData.layer; sm.userData.layer = m.userData.layer; sm.frustumCulled = false; sm.castShadow = false; sm.renderOrder = 4;
      rag.group.add(sm); sm.bind(rag.mesh.skeleton, rag.mesh.bindMatrix); sm.onBeforeRender = m.onBeforeRender; (this.sleeves || (this.sleeves = [])).push(sm); }
    rag.hideHead = true;
    // the eye: where the camera is in this body (its bind: facing +z, its left +x)
    const hd = rag.parts.head.def, kH = rag.height / 1.68;
    this.eye = new THREE.Vector3(0, hd.b.y - 0.12 * kH, hd.a.z + 0.085 * kH);
    // each arm: the shoulder, elbow and wrist in the bind, their lengths and the elbow's hinge
    // (the hands' own measures from js/anatomy.js, as every other system reads them: the fingers' way and the palm. The
    // wrist is the rig's own joint (handAxes), the point ragdoll.js turns the hand about, so the arm ends where the hand
    // turns: anatomy's hands[S].wrist is the scan's (js/handrig.js), 15-41mm across the wrist from it on Ethan, Ben, Ian,
    // Alfie and Connor)
    this.arm = {}; const an = anatomy(rag);
    for (const S of ['L', 'R']) {
      const U = rag.parts['uArm' + S].def, F = rag.parts['lArm' + S].def, ax = rag.handAxes['lArm' + S];
      const sh = U.a.clone(), el = F.a.clone(), wr = ax.wrist.clone(), u0 = el.clone().sub(sh).normalize(), f0 = wr.clone().sub(el).normalize();
      let h0 = new THREE.Vector3().crossVectors(u0, f0);
      if (u0.angleTo(f0) < 0.45 || h0.lengthSq() < 1e-6) { const fw = new THREE.Vector3(0, 0, 1); fw.addScaledVector(u0, -fw.dot(u0)).normalize(); h0.crossVectors(u0, fw); }
      h0.normalize();
      // (a forearm's roll is measured from the palm down, the arm straight out: half way between turned palm up and palm
      // down, as a forearm hangs by your side, thumb forward; not from however the scan held its hand. r0: the scan's
      // palm from there, round the forearm. The rebuilt hands (2.31.413) are palm forward in Ronnie's scan, palm down in
      // the old: measured from each scan, every arm's roll moved 55-70 degrees, the same arm in the same pose. 'Down' is
      // turned with the arm from straight out to however the model's bind has it: an arm bound hanging, palm to the thigh)
      const pa = (an && an.hands[S] ? an.hands[S].palm : ax.palm).clone(), dn = new THREE.Vector3(0, -1, 0).applyQuaternion(_q.setFromUnitVectors(_v.set(S === 'L' ? 1 : -1, 0, 0), f0));
      pa.addScaledVector(f0, -pa.dot(f0)).normalize(); dn.addScaledVector(f0, -dn.dot(f0)).normalize();
      const r0 = Math.atan2(_v.crossVectors(dn, pa).dot(f0), dn.dot(pa));
      this.arm[S] = { sh, el, wr, u0, f0, h0, r0, Lu: sh.distanceTo(el), Lf: el.distanceTo(wr), U, F, ax, H: an && an.hands[S], side: 'lArm' + S, hc: rag.handC['lArm' + S].clone(), reach: 0, miss: 0 };
    }
    if (!SKIN_OFF) try { const more = await armSkin(mesh, rag, this.arm, this.ch, base);      /* (its sleeves' ends turned over, and the forearms rounder: two small skins more) */
      for (const h of more || []) { const hm = new THREE.SkinnedMesh(h, mesh.material); hm.name = h.userData.points ? 'fp forearms' : 'fp hems'; this[h.userData.points ? 'fore' : 'hem'] = hm; hm.frustumCulled = false; hm.castShadow = false; hm.receiveShadow = mesh.receiveShadow; hm.renderOrder = 4; rag.group.add(hm); hm.bind(mesh.skeleton, mesh.bindMatrix); } } catch (e) { console.warn('armskin', this.ch, e); }      // (pores, hairs, nails: js/armskin.js. Off with sessionStorage rs_armskin = '0')
    // (the hands' own shape, in a few numbers: a kept fit is only for these hands)
    const D = rag.digits || {}; this.url = mf.url; this.nums = ['L', 'R'].flatMap(S => { const A = this.arm[S], d = D[SIDE[S]]; return [A.Lu, A.Lf, ...A.wr.toArray(), ...A.hc.toArray(), d ? d.HL || 0 : 0]; }).map(r4); this.sig = hashStr([mf.url, ...this.nums].join(','));
    this.ready = true;
    return this;
  }
  dispose() { if (this.rag) { try { this.rag.dispose(); } catch (e) {} if (this.rag.group) this.rag.group.removeFromParent(); } for (const x of [this.hem, this.fore]) if (x) { x.removeFromParent(); x.geometry.dispose(); } if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); } }
}

// ---------------------------------------------------------------- THE GRIPS
// Fitted once per character, hand and thing (grips.js fitGrip: ~20-50ms each), and kept: in memory, and on this device
// (localStorage), so a gun you've held before is never fitted again. A kept fit's key has the hand's and the thing's
// own shapes in it (a new model of either: fitted afresh). The ones you're likely to need are fitted in the background
// while nothing's happening (prefit: every gun, once your arms are built)
const FITS = new Map(), STORE_KEY = 'rs_fpfits1', STORE_MAX = 600;
let STORE = null, saveT = 0;
const store = () => { if (!STORE) { try { STORE = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { STORE = {}; } } return STORE; };
const saveSoon = () => { if (saveT) return; saveT = setTimeout(() => { saveT = 0; try { const k = Object.keys(STORE); for (const x of k.slice(0, Math.max(0, k.length - STORE_MAX))) delete STORE[x]; localStorage.setItem(STORE_KEY, JSON.stringify(STORE)); } catch (e) {} }, 1500); };
const r4 = (v) => Math.round(v * 1e4) / 1e4;
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
// (a thing's shape, in a few numbers: its corners' count and their sums)
function shapeNums(obj) { let n = 0, a = 0, b = 0, c = 0; obj.updateMatrixWorld(true);
  obj.traverse(o => { const p = o.geometry && o.geometry.attributes && o.geometry.attributes.position; if (!p) return; const e = o.matrixWorld.elements;
    const I = o.geometry.index && o.geometry.userData.once ? o.geometry.index : null;      // (each corner kept once (geo.js shareCorners): counted as its triangles use it, as the holds in the files were)
    for (let q = 0, m = I ? I.count : p.count; q < m; q++) { const i = I ? I.getX(q) : q, x = p.getX(i), y = p.getY(i), z = p.getZ(i); a += e[0] * x + e[4] * y + e[8] * z + e[12]; b += e[1] * x + e[5] * y + e[9] * z + e[13]; c += e[2] * x + e[6] * y + e[10] * z + e[14]; n++; } });
  return [n, r4(a), r4(b), r4(c)]; }
const shapeSig = (t) => hashStr(t.join(':'));
// THE GUNS' HOLDS, WORKED OUT BEFOREHAND (2026-12-23): a phone that had never played fitted every gun to your hands in its first round of
// Search & Destroy, half a second to a second each on a slow one, twenty-odd of them. tools/hands/fpfits.mjs runs the game and keeps
// what it works out, a file a person (assets/squad/fpfits); it's looked in when this device has nothing of its own.
// Never a stale one: it says which model, hold and shape each was made for, and that's checked. By the numbers themselves, near enough,
// not by the hash the device's own are kept under: another browser's sines can differ in the last place, and one digit there is another hash
// (an iPhone would have used none of them, and said nothing). Not in the file, or the file late or missing: fitted here, as ever.
// fitStats, tests/fpfits.test.mjs. sessionStorage rs_fpship = '0': without it
let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}      // (?v=<game version>: tools/stamp.py)
const SHIP = new Map(), near = (a, b, by) => Array.isArray(a) && a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= by);
export const fitStats = { file: 0, kept: 0, made: 0, not: 0, late: 0, log: [] };      // (from the file, from this device, worked out here; the file's isn't for this one, isn't here yet; log: [what, how, when, how long])
function ship(ch) {
  if (!/^[a-z]+$/.test(ch) || ss('rs_fpship') === '0') return null; if (SHIP.has(ch)) return SHIP.get(ch).got; const s = { d: null, on: true }; SHIP.set(ch, s);
  return s.got = fetch('./assets/squad/fpfits/' + handsKey(ch) + '.json' + VER).then(r => r.ok ? r.json() : null).then(d => { if (d && d.fmt === 1 && d.fits) s.d = d; }).catch(() => {}).then(() => { s.on = false; for (const x of QUEUE) if (x.ch === ch) x.hard = false; });      // (come in the middle of a round: looked at again)
}
// (a hold as it's kept: how deep, where the gun is, each finger joint's turn (77 numbers); and for a gun whose first finger lies along it till it fires, twelve more: that finger's
// three joints on the trigger, trigQ)
const isHold = f => Array.isArray(f) && (f.length === 77 || f.length === 89), holdOf = f => ({ pen: f[0], T: new THREE.Matrix4().fromArray(f, 1), q: Float32Array.from(f.slice(17, 77)), p: f.length === 89 ? Float32Array.from(f.slice(77)) : null });
export function trigQ(fit, k) { if (!fit.p || !(k > 0)) return fit.q; const o = fit.tq || (fit.tq = Float32Array.from(fit.q)), a = fit.q, b = fit.p;
  for (let i = 0; i < 12; i += 4) { const n = 12 + i, s = a[n] * b[i] + a[n + 1] * b[i + 1] + a[n + 2] * b[i + 2] + a[n + 3] * b[i + 3] < 0 ? -k : k; let l = 0; for (let j = 0; j < 4; j++) { const v = a[n + j] * (1 - k) + b[i + j] * s; o[n + j] = v; l += v * v; } l = Math.sqrt(l) || 1; for (let j = 0; j < 4; j++) o[n + j] /= l; } return o; }
function shipped(body, S, g, spec, t) {
  const s = SHIP.get(body.ch), d = s && s.d, e = d && d.fits[S + '|' + g.key]; if (s && s.on) fitStats.late++; if (!e) return null;
  if (d.url === body.url && near(d.hands, body.nums, 2.5e-4) && e.s === spec && e.t[0] === t[0] && near(e.t, t, 1e-3) && isHold(e.f)) return e.f;
  fitStats.not++; return null;
}
// (yours, asked for as the page opens and the moment you pick somebody (menu.js pickChar), before the game's own files: it's a few KB, and nothing
// waits for it, so asked for with your arms it came three holds too late)
window.__fpShip = ship; try { ship((localStorage.getItem('rs_mp_char') || 'ronnie').replace('aidano', 'aidan')); } catch (e) {}
// (ready: only if it's worked out already, by this device or in the file; if not, undefined, and nothing's kept)
function fitFor(body, S, g, ready = false) {
  const key = body.ch + '|' + S + '|' + g.key; let b = FITS.get(key); if (b !== undefined) return b;
  if (g.wait && g.wait()) return undefined;      // (a rebuilt gun whose shape isn't here yet: asked again, never fitted to another and kept)
  const D = body.rag.digits && body.rag.digits[SIDE[S]]; b = null;
  if (D) { const t0 = performance.now(); let how = 'made'; try { const obj = g.surf(), spec = hashStr(JSON.stringify(g.spec)), t = shapeNums(obj), sk = body.sig + '|' + S + '|' + g.key + '|' + spec + '|' + shapeSig(t), own = store()[sk], kept = isHold(own) ? own : shipped(body, S, g, spec, t);
    how = !kept ? 'made' : kept === own ? 'kept' : 'file'; if (!kept && ready) return undefined;
    if (kept) { b = holdOf(kept); b.kept = true; }
    else { const X = globalThis.__HOLDS && globalThis.__HOLDS[body.ch + '|' + S + '|' + g.key]; if (X) { b = holdOf(X); b.T.multiply(g.frame || new THREE.Matrix4()); }      // (solved beforehand: tools/hands/solve.mjs, by way of fpfits.mjs)
      const Sf = b ? null : surfaceOf('fp|' + g.key, obj, g.spec.abs ? new THREE.Vector3(...g.spec.abs) : null); if (Sf) b = fitGrip(D, Sf, g.spec, 1); if (/^food:/.test(g.key)) surfaceDone('fp|' + g.key);
      if (b && !b.T.elements.every(Number.isFinite)) b = null;
      if (b) { STORE[sk] = [r4(b.pen), ...b.T.elements.map(r4), ...Array.from(b.q, r4), ...(b.p ? Array.from(b.p, r4) : [])]; saveSoon(); if (globalThis.__FPFITS) globalThis.__FPFITS.push({ ch: body.ch, url: body.url, hands: body.nums, k: S + '|' + g.key, s: spec, t, f: STORE[sk] }); } }
    if (b) b.Ti = b.T.clone().invert(); } catch (e) { console.warn('fparms grip', g.key, e); b = null; }
    fitStats[how]++; if (fitStats.log.length < 400) fitStats.log.push([key, how, Math.round(t0), Math.round(performance.now() - t0)]); }
  FITS.set(key, b); return b;
}
// A grip fitted to SOMEBODY ELSE'S hand (a body in the world, holding a gun: js/tphold.js through js/sndguns.js), kept per
// hand (its digits) and grip. Never fitted in the frame that asks: null till it's done (one at a time, between frames),
// and whoever asked holds it some plainer way till then. undefined: it can't be fitted
const OFITS = new WeakMap(), OQ = [];
// (the same holds as their own eyes see, from their file: who: whose hands these are)
function shippedOther(D, rag, S, g, who) { const s = who && SHIP.get(who), d = s && s.d, e = d && d.fits[S + '|' + g.key]; if (!who) return null; if (!s) { ship(who); return undefined; } if (s.on) return undefined; if (!e || !isHold(e.f)) return null;
  const o = S === 'L' ? 2 : 11, w = D.h.frame.wrist, c = rag.handC && rag.handC[SIDE[S]], H = d.hands; if (!c || !near([...w, c.x, c.y, c.z, D.HL || 0], H.slice(o, o + 7), 1e-3) || e.s !== hashStr(JSON.stringify(g.spec))) return null;
  const b = holdOf(e.f); b.Ti = b.T.clone().invert(); return b; }
export function fitOther(rag, S, g, who = null) {
  const D = rag && rag.digits && rag.digits[SIDE[S]]; if (!D || !g) return undefined;
  let m = OFITS.get(D); if (!m) OFITS.set(D, (m = new Map())); if (m.has(g.key)) return m.get(g.key);
  // (the gun's own shape not here yet: not asked, or the saved hold is taken for another gun's and a plainer one kept for good: everybody starts with the pistol)
  if (g.wait && g.wait()) return null;
  const own = shippedOther(D, rag, S, g, who); if (own === undefined) return null; if (own) { m.set(g.key, own); return own; }
  m.set(g.key, null); OQ.push({ D, m, g }); if (OQ.length === 1) setTimeout(pumpOther, 0); return null;
}
function pumpOther() {
  const x = OQ[0]; if (!x) return; let b; if (x.g.wait && x.g.wait()) { OQ.push(OQ.shift()); setTimeout(pumpOther, 120); return; }
  try { const Sf = surfaceOf('fp|' + x.g.key, x.g.surf(), x.g.spec.abs ? new THREE.Vector3(...x.g.spec.abs) : null); if (Sf) b = fitGrip(x.D, Sf, x.g.spec, 1);
    if (b && b.T.elements.every(Number.isFinite)) b.Ti = b.T.clone().invert(); else b = undefined; } catch (e) { console.warn('fparms grip (other)', x.g.key, e); b = undefined; }
  x.m.set(x.g.key, b); OQ.shift(); if (OQ.length) setTimeout(pumpOther, 30);
}
// fitted in the background, one at a time while the page is idle: [{ S, grip }] for your arms as they are now
const QUEUE = []; let qOn = false;
function pump() {
  if (qOn || !QUEUE.length) return; qOn = true;
  // (never worked out while a round's being played (fpArms.hush, js/sndguns.js: half a second to a second each on a slow phone): only what's
  // ready is taken then, and the rest (hard) wait for the shop or the round's end, the hands drawn the old way till they're done, as ever)
  const go = () => { qOn = false; const quiet = !!(fpArms.hush && fpArms.hush()), i = quiet ? QUEUE.findIndex(x => !x.hard) : 0; if (i < 0) { qOn = true; setTimeout(() => { qOn = false; pump(); }, 500); return; }
    const x = QUEUE.splice(i, 1)[0]; if (x && x.grip.wait && x.grip.wait()) { QUEUE.push(x); qOn = true; setTimeout(() => { qOn = false; pump(); }, 150); return; } if (x) { const b = fpArms.bodies.get(x.ch); if (b && b.ready && fitFor(b, x.S, x.grip, quiet) === undefined) { x.hard = true; QUEUE.splice(i, 0, x); } } pump(); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: QUEUE[0].soon && fpArms.hush ? 300 : 2000 }); else setTimeout(go, 80);      // (soon: the gun in your hands, in S&D: done in the shop you bought it in, before the round)
}

// ---------------------------------------------------------------- THE ARMS
export class FPArms {
  constructor() { this.bodies = new Map(); this.want = { L: null, R: null }; this.root = null; this.body = null; this.ch = null; this.stats = { ms: 0, n: 0, miss: 0, reach: 0 }; }
  // on the game's camera (main.js), drawn by its renderer into its scene
  attach(camera, renderer, scene) {
    this.renderer = renderer || this.renderer; this.scene = scene || this.scene;
    if (this.root && this.root.parent === camera) return; this.camera = camera;
    if (!this.root) { this.root = new THREE.Group(); this.root.name = 'fp arms'; this.root.userData.fp = true; this.frame0 = new THREE.Group(); this.root.add(this.frame0); }
    camera.add(this.root); this.root.visible = false;
    if (scene && !scene.userData.fpOnHook) { scene.userData.fpOnHook = true; const before = scene.onBeforeRender, me = this;
      scene.onBeforeRender = function (r, sc, cam, ...a) { fpOn.value = cam === me.camera ? 1 : 0; if (cam === me.camera) me.show(); if (before) before.call(this, r, sc, cam, ...a); };
      const after = scene.onAfterRender; scene.onAfterRender = function (r, sc, cam, ...a) { if (after) after.call(this, r, sc, cam, ...a); if (cam === me.camera) me.putBack(); }; }
  }
  // (hidden until this frame's frame() shows them: anything drawn before it (the menu's camera, a cut scene) never has them)
  hide() { this.putBack(); if (this.root) this.root.visible = false; }      // (and what was carried back where the game has it, if it wasn't drawn)
  // whose arms (a squad id, 'tommy', 'ronnie'): built in the background the first time (and their shaders with them,
  // so the first frame they're in isn't a stutter)
  use(ch) {
    if (FP_OFF || !ch) return; this.ch = ch;
    let b = this.bodies.get(ch);
    if (!b) { b = new Body(ch); this.bodies.set(ch, b); b.load().then(() => { this.warm(b); if (b.whenReady) b.whenReady(); }).catch(e => { b.failed = true; console.warn('fparms', ch, e); }); }
    return b;
  }
  // their programs built in the background before they're first drawn, a few at a time (shaderwarm.js's way: never a
  // burst of programs in one go, tests/shaderburst.test.mjs): one stand-in for each of the arms' materials
  warm(b) {
    if (!b || !b.ready || b.warming) return; b.warming = true; const m = b.mesh, list = [];
    for (const mat of [].concat(m.material)) { const s = new THREE.SkinnedMesh(m.geometry, mat); s.bind(m.skeleton, m.bindMatrix); s.frustumCulled = false; list.push(s); }
    this.gently(list).then(() => { b.warm = true; });
  }
  // a first-person thing's twins (fpify): true once all their programs are built; until then they're being built in
  // the background (one stand-in for each material on each kind of thing), and the thing's drawn the old way
  warmFor(obj) {
    if (!obj || !this.renderer) return true; let ok = true; const list = [];
    twins(obj, (k, t, o) => { if (WARMED.has(k)) return; ok = false; if (WARMING.has(k)) return; WARMING.add(k);
      const s = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, t) : o.isSprite ? new THREE.Sprite(t) : o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, t, 1) : o.isPoints ? new THREE.Points(o.geometry, t) : o.isLine ? new THREE.Line(o.geometry, t) : new THREE.Mesh(o.geometry, t);
      if (o.isSkinnedMesh) s.bind(o.skeleton, o.bindMatrix); s.userData.wk = k; s.frustumCulled = false; list.push(s); });
    if (list.length) this.gently(list).then(() => { for (const s of list) { WARMED.add(s.userData.wk); WARMING.delete(s.userData.wk); } });
    return ok;
  }
  // (one after another, four new programs at most before waiting for them to be built and a frame's breath)
  gently(list) {
    const run = async () => { const R = this.renderer, cam = this.camera, sc = this.scene; if (!R || !cam || !sc) return; let made = 0;
      for (const s of list) { const n = R.info.programs.length; try { R.compile(s, cam, sc); } catch (e) { console.warn('fparms warm', e); } made += R.info.programs.length - n;
        if (made >= 4) { made = 0; await waitReady(R); await new Promise(r => setTimeout(r, 16)); } }
      await waitReady(R); };
    return (this.wq = (this.wq || Promise.resolve()).then(run, run));
  }
  // everything first person draws for this character, built with the level's own shaders (main.js rewarm, once the
  // level's are done): the arms (their body loaded first) and the lens twins of what they'll hold (`things`: one of each
  // kind of food in the level). Before, they were built the first time a hand was wanted (food picked up, a knock-down):
  // 6 programs in the middle of the boss test's defeat fight. Resolves once all of it's built, or after maxMs if the
  // body won't load (the game goes on without them, as before)
  async warmUp(ch, things = [], maxMs = 20000) {
    if (FP_OFF || !ch || !this.renderer) return false;
    const b = this.use(ch); if (!b) return false; const t0 = performance.now(), n = this.games;
    while (!(b.ready && b.warm) && !b.failed && performance.now() - t0 < maxMs) { await new Promise(r => setTimeout(r, 50)); if (n !== this.games) return false; }      // (the game left meanwhile: waited out, it held the whole of it for 20 s)
    for (const o of things) if (o) this.warmFor(o);
    await this.wq; return !!(b.ready && b.warm);
  }
  get ok() { const b = this.bodies.get(this.ch); return !!(b && b.ready && b.warm); }
  // (are these arms' hands the ones made again as one skin (js/hands2.js: Tommy's, behind his switch)? Asked before the
  // body's loaded too: by its model's switch. sndguns.js fpGrips: they hold a long gun's front from underneath)
  get under() { const b = this.bodies.get(this.ch); if (b && b.ready) { const D = b.rag.digits && b.rag.digits.lArmL; return !!(D && D.half); }
    const def = this.ch && defOf(this.ch); try { return !!(def && def.model && (newBody(def) || hands2On(modelFor(def).url))); } catch (e) { return false; } }
  // grips likely to be needed soon, fitted in the background ([{ S, grip }])
  prefit(list, first = false) { if (!this.ch) return; const b = this.bodies.get(this.ch), add = [];
    for (const x of list) { if (!x || !x.grip) continue; const k = this.ch + '|' + x.S + '|' + x.grip.key; if (FITS.has(k)) continue;
      const i = QUEUE.findIndex(q => q.k === k); if (i >= 0 && !first) continue; const q = i >= 0 ? QUEUE.splice(i, 1)[0] : { k, ch: this.ch, S: x.S, grip: x.grip }; if (first) q.soon = true; add.push(q); }
    if (!add.length) return; if (first) QUEUE.unshift(...add); else QUEUE.push(...add); if (b && b.ready) pump(); else if (b) b.whenReady = () => pump(); }
  get pending() { return QUEUE.length + (qOn ? 1 : 0) + WARMING.size; }      // (grips still to fit, shaders still to build, in the background)
  // (one that's in the file, or kept, taken up this very frame if the thing's shape is here: a gun just earned in GUN GAME waited its turn behind the others, in the old hands. False: it's still to come)
  now(S, grip) { const b = this.bodies.get(this.ch); return !!(b && b.ready && fitFor(b, S, grip, true)); }
  // is this grip fitted yet (or kept)?
  fitted(S, grip) { return FITS.has(this.ch + '|' + S + '|' + grip.key); }
  // this frame, the hand on this side holds:
  //   { obj, grip }: a thing (its matrix this frame) and its grip (makeGrip below), or
  //   { at: Matrix4 } the hand's own move (bind -> camera space), with { curl }, { fc: [5 curls] } or { shape: 'point' }
  hold(S, w) { this.want[S] = w; }
  stance(st) { this.want.stance = st; }      // (this frame: { blade, lean } radians: the chest turned and leant)
  // (this frame: the body moved this far from where your eyes put it, camera space: forward is -z)
  shift(x, y, z) { (this.want.off || (this.want.off = new THREE.Vector3())).set(x, y, z); }
  // (this frame: something in a hand as it's loaded (a shell, a rocket, a bolt): it goes where the hand GETS, held as it
  // would be by a hand at `w` ({ pos, along, palm }, camera space) with the thing at `at` (camera space). So it's never
  // left in the air when a hand falls short; k (0..1) takes it from the hand to `at` itself, as the hand lets it go)
  // (back: a thing in the world (food in your hand): only moved there for the picture from your eyes, and put back where
  // the game has it once that's drawn, so nothing else ever sees it moved (a throw starts from where it really is; a
  // test stepping the game without drawing it sees it where the game put it). show() / putBack(), from the scene's
  // render hooks (attach))
  carry(S, obj, w, at, k = 0, back = false) { (this.want.carry || (this.want.carry = [])).push({ S, obj, w, at, k, back }); }
  show() { const L = this.shows; if (!L || !L.length) return; const B = this.backs || (this.backs = []);
    for (const [o, W] of L) { if (!o.parent) continue; B.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); o.parent.updateWorldMatrix(true, false); _m.copy(o.parent.matrixWorld).invert().multiply(W).decompose(o.position, o.quaternion, o.scale); o.updateMatrixWorld(true); } }
  putBack() { const L = this.backs; if (!L || !L.length) return; for (const [o, p, q, s] of L) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); o.updateMatrixWorld(true); } L.length = 0; }
  // the arms posed and drawn this frame (or hidden): once everything they hold is in place, before the picture's drawn
  frame(dt, show) {
    const b = this.bodies.get(this.ch), W = this.want; this.want = { L: null, R: null, stance: null, off: null };
    this.putBack(); if (this.shows) this.shows.length = 0;      // (last frame's, gone: main.js's hide() has put anything back already)
    const on = !!(show && b && b.ready && this.root && (W.L || W.R));
    if (this.root) this.root.visible = on; if (!on) return false;
    const t0 = performance.now(), cam = this.camera; fpLens(cam);
    if (this.body !== b) { if (this.body && this.body.rag.group.parent) this.body.rag.group.removeFromParent(); this.body = b; this.frame0.add(b.rag.group); }
    // the body stood so its eyes are the camera: facing -z (the camera's way) instead of its bind's +z
    const f0 = this.frame0, o = window.__fpoff || W.off; f0.rotation.set(0, Math.PI, 0); f0.position.set(b.eye.x, -b.eye.y, b.eye.z);      // (R_y(pi) of -eye)
    if (o) f0.position.add(o);
    this.root.updateWorldMatrix(true, true);      // (from the camera as it is this frame: what's held was placed from it)
    const rag = b.rag; rag.frameNo = (rag.frameNo || 0) + 1; rag.lastDt = dt;
    for (const p of rag.list) { const d = p.def; p.body.position.set(d.center.x, d.center.y, d.center.z); p.body.quaternion.set(0, 0, 0, 1); }
    // the stance: the chest turned (bladed: the left shoulder forward, for a long gun) and leant into it, about the
    // bottom of the chest. The shoulders go with it (the arms are solved from them)
    const st = W.stance || W.R?.stance || W.L?.stance || null, C = rag.parts.chest, ca = C.def.a;
    const cq = _q.setFromEuler(_e.set(-(st ? st.lean || 0 : 0), -(st ? st.blade || 0 : 0), 0, 'YXZ'));
    C.body.quaternion.set(cq.x, cq.y, cq.z, cq.w); _v.copy(C.def.center).sub(ca).applyQuaternion(cq).add(ca); C.body.position.set(_v.x, _v.y, _v.z);
    for (const S of ['L', 'R']) { const A = b.arm[S]; A.S = rag.shoulderA(A.U, cq, null, A.S || new THREE.Vector3()).sub(ca).applyQuaternion(cq).add(ca); A.st = st; }
    const gInv = _m.copy(rag.group.matrixWorld).invert();
    b.eyeB = (b.eyeB || new THREE.Vector3()).setFromMatrixPosition(cam.matrixWorld).applyMatrix4(gInv);      // (your eye, in the body's frame: arm)
    for (const S of ['L', 'R']) this.arm(b, S, W[S], gInv);
    rag.sync();
    if (W.carry) for (const c of W.carry) this.carryPut(b, c);
    this.stats.ms += performance.now() - t0; this.stats.n++;
    return true;
  }
  // one arm: the hand's move (bind -> the body's frame), then the arm solved to it
  arm(b, S, w, gInv) {
    const A = b.arm[S], rag = b.rag, hp = rag.handPose[A.side], U = rag.parts['uArm' + S].body, F = rag.parts['lArm' + S].body;
    if (!w) {      // (nothing in it: down by your side, out of view)
      _q.setFromUnitVectors(A.u0, _v.set(0, -1, 0)); U.quaternion.set(_q.x, _q.y, _q.z, _q.w); _v.copy(A.U.center).sub(A.sh).applyQuaternion(_q).add(A.S); U.position.set(_v.x, _v.y, _v.z);
      _q2.setFromUnitVectors(A.f0, _v.set(0, -1, 0)); _v.copy(A.F.center).sub(A.el).applyQuaternion(_q2).add(_v2.copy(A.el).sub(A.sh).applyQuaternion(_q).add(A.S)); F.quaternion.set(_q2.x, _q2.y, _q2.z, _q2.w); F.position.set(_v.x, _v.y, _v.z);
      hp.q.identity(); hp.grip = null; hp.gw = null; hp.fc = null; hp.curl = 0.3; hp.mid = 0.3; hp.open = 0; return;
    }
    // the hand's move in the body's frame
    const H = this.handMove(b, S, w, gInv); if (!H) return;
    const Rh = _q3.setFromRotationMatrix(_m3.extractRotation(H)), Wt = _v.copy(A.wr).applyMatrix4(H); shrugOf(A, S, A.st, A.S, Wt);
    // (a hand that's only somewhere, not on a thing (a reload's magazine fetched from under the gun): as far that way as
    // the arm goes, the elbow still a little bent; never a hand left short of where its arm ends. w.on: it's on
    // something (round the other hand, on a keypad): exactly there. w.soft: on a thing, but it may slip off it a little
    // rather than leave the arm (a reload's start, the gun tipped away from the hand on its front)
    if ((!w.obj && !w.on) || w.soft) { const m = (A.Lu + A.Lf) * 0.94, dw = _v2.copy(Wt).sub(A.S), dd = dw.length(); if (dd > m) { dw.multiplyScalar(m / dd - 1); H.premultiply(_mT.makeTranslation(dw.x, dw.y, dw.z)); Wt.add(dw); } }
    // two bones from the shoulder: the elbow down, out and a little back
    const sh = A.S, d = _v2.copy(Wt).sub(sh), dist = d.length(), Lu = A.Lu, Lf = A.Lf;
    const D = THREE.MathUtils.clamp(dist, Math.abs(Lu - Lf) + 0.01, Lu + Lf - 0.002); A.reach = dist / (Lu + Lf); A.miss = Math.max(0, dist - D);
    // (a hold solved beforehand (sndguns.js SOLVED) has the palm turned up under the gun: a real forearm turns about 150 degrees that way from palm down,
    // not the 80 kept to below, which held the elbow out to the side and bent the wrist 70 degrees instead)
    const onG = w.mix ? w.mix.a.grip : w.grip, goal = !!(onG && onG.spec && onG.spec.goal), up = (A.goal = goal, S === 'L') ? -1 : 1, wide = goal && onG.key.endsWith(':C') ? 0.11 : 0.05;
    const P = goal && S === 'L' ? [0.2, 0.1] : window.__fppole, dn = d.normalize(), sx = S === 'L' ? 1 : -1, pole = _v3.set(sx * (w.out ?? (P ? P[0] : 0.55)), -1, -(w.back ?? (P ? P[1] : 0.3))).normalize();
    const perp = pole.addScaledVector(dn, -pole.dot(dn)); if (perp.lengthSq() < 1e-6) perp.set(sx, 0, 0); perp.normalize();
    const a = (Lu * Lu - Lf * Lf + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, Lu * Lu - a * a)), Wc = new THREE.Vector3().copy(sh).addScaledVector(dn, D);
    // (the elbow swung round the shoulder-to-wrist line, from there, onto the plane through your eye and the arm's two
    // ends, on the far side from your eye (down, under what the hand holds): seen from your eye the upper arm and the
    // forearm then make one straight line, never a kink, however bent the elbow is. Unless the wrist would bend too far
    // for it: then as far round as keeps the wrist in its range (the hand's turn is the hold's; how the arm brings it
    // there is what makes it look natural). Followed at most 4 radians a second, so it moves on smoothly, never jumps.
    // A forearm rolled past 80 degrees from the palm down (r0: whatever way the model's scan holds its palm) costs as much
    // as a wrist bent past 43 (a real arm turns at the shoulder instead:
    // the elbow swung down): a gun's right forearm was wrung round 110-150 degrees, flattened, its elbow stuck out to the
    // side, till 2.31.390. The wrist's kept clear of its limit (69 degrees at most), so a sway or a kick never takes it over)
    const sd = _sS.crossVectors(dn, perp), at = (th, out) => out.copy(sh).addScaledVector(dn, a).addScaledVector(perp, hh * Math.cos(th)).addScaledVector(sd, hh * Math.sin(th));
    let tE = 0; if (b.eyeB) { const ey = _sh.copy(sh).addScaledVector(dn, a).sub(b.eyeB); ey.addScaledVector(dn, -ey.dot(dn)); if (ey.lengthSq() > 1e-6) tE = THREE.MathUtils.clamp(Math.atan2(ey.dot(sd), ey.dot(perp)), -1.2, 1.2); }
    A.tE = tE;
    const bend = (th) => { at(th, _sE); _su.subVectors(_sE, sh).normalize(); _sf.subVectors(Wc, _sE).normalize(); _sh.crossVectors(_su, _sf); if (_sh.lengthSq() < 1e-5) _sh.crossVectors(perp, _su); _sh.normalize();
      const q0 = frameTurn(A.f0, A.h0, _sf, _sh, _sq).invert().multiply(Rh), dd = q0.x * A.f0.x + q0.y * A.f0.y + q0.z * A.f0.z, tw = _sq2.set(A.f0.x * dd, A.f0.y * dd, A.f0.z * dd, q0.w).normalize();
      let g = 2 * Math.atan2(Math.hypot(tw.x, tw.y, tw.z), tw.w); if (dd < 0) g = -g; g = wrapPi(g + A.r0);      // (from the palm down)
      const wq = _sq2.setFromAxisAngle(A.f0, THREE.MathUtils.clamp(g, -2.6, 2.6) - A.r0).invert().multiply(q0); const wb = 2 * Math.acos(Math.min(1, Math.abs(wq.w))); return goal && S === 'L' ? 8 * Math.max(0, _sE.x - Wc.x - wide, wide - 0.05 - _sE.x + Wc.x) + 2.5 * Math.max(0, wb - 1) + 20 * Math.max(0, wb - 1.2) + 2 * Math.max(0, g * up - 1.75) + 4 * Math.max(0, -g * up - 1.4)      // (the elbow under what it holds, no more than 5cm out from the wrist; 11 for a pistol's, that comes in from the side)
        : goal ? 0.3 * Math.abs(th - tE) + 2 * Math.max(0, wb - 0.35) + 20 * Math.max(0, wb - 1.2) + 4 * Math.max(0, g * up - 2.5, -g * up - 1.4)
        : 0.6 * Math.abs(th - tE) + 4 * Math.max(0, wb - 0.75) + 20 * Math.max(0, wb - 1.2) + 4 * Math.max(0, Math.abs(g) - 1.4); };
    // (the whole swing looked over too, coarsely: when a hollow elsewhere is clearly better than the one the elbow's in,
    // it heads there instead, at the same pace. Found only near where it was, a new hold could leave it stuck: the
    // corner hand's can, picked up after a burger, had the elbow stay out to the right, the wrist bent 102 degrees and
    // the can off where it was seen, when swung the other way the wrist's 70)
    let th = A.swv ?? tE;
    if (hh > 0.005) { const t0 = th, gs = (c) => { let lo = Math.max(-1.2, c - 0.3), hi = Math.min(1.2, c + 0.3);
        for (let i = 0; i < 6; i++) { const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618; if (bend(m1) < bend(m2)) hi = m2; else lo = m1; } return (lo + hi) / 2; };
      let tt = gs(t0), kb = tt, kc = bend(tt) - 1; for (let k = -1.2; k <= 1.2001; k += 0.3) { const c = bend(k); if (c < kc) { kc = c; kb = k; } }
      if (kb !== tt) tt = gs(kb);
      const st = 4 * Math.max(1 / 120, Math.min(0.1, rag.lastDt || 1 / 30)); th = t0 + THREE.MathUtils.clamp(tt - t0, -st, st); }
    A.swv = th; const E = at(th, _v4);
    const u1 = new THREE.Vector3().subVectors(E, sh).normalize(), f1 = new THREE.Vector3().subVectors(Wc, E).normalize();
    const h1 = new THREE.Vector3().crossVectors(u1, f1); if (h1.lengthSq() < 1e-5) h1.crossVectors(perp, u1); h1.normalize();
    // upper arm and forearm turned as a hinge (the elbow's axis kept), the forearm rolled to turn the hand
    const qu = frameTurn(A.u0, A.h0, u1, h1, new THREE.Quaternion());
    const qh = frameTurn(A.f0, A.h0, f1, h1, new THREE.Quaternion());
    const q0 = qh.clone().invert().multiply(Rh);      // (the hand's turn against the forearm, no roll)
    const dd = q0.x * A.f0.x + q0.y * A.f0.y + q0.z * A.f0.z, tw = new THREE.Quaternion(A.f0.x * dd, A.f0.y * dd, A.f0.z * dd, q0.w).normalize();
    let ang = 2 * Math.atan2(Math.hypot(tw.x, tw.y, tw.z), tw.w); if (dd < 0) ang = -ang; ang = wrapPi(ang + A.r0);      // (from the palm down: r0)
    const roll = THREE.MathUtils.clamp(ang, -2.6, 2.6) - A.r0, qr = new THREE.Quaternion().setFromAxisAngle(A.f0, roll), qf = qh.clone().multiply(qr);
    const wq = qr.clone().invert().multiply(q0);      // (what's left for the wrist: a bend, 75 degrees at most)
    const wa = 2 * Math.acos(Math.min(1, Math.abs(wq.w))); if (wa > 1.31) wq.slerp(I, 1 - 1.31 / wa); A.wa = wa; A.tw = ang;      // (kept: the wrist's bend and the forearm's roll asked for)
    // (a model whose scan holds its palm forward (Ronnie's, r0 past 30 degrees from palm down) has every hold's forearm
    // turned that much further than a model held palm down: his forearm's skin was wrung round on every long gun. The upper
    // arm takes that much more of the turn, round its own line (the elbow and the forearm, so the hand and the hold, stay
    // where they are), and his forearm's skin is turned no more than anyone's, 2.31.430)
    const xr = Math.sign(A.r0) * Math.max(0, Math.abs(A.r0) - 0.52), uR = -UPPER_TAKES * xr; A.uRoll = uR;
    if (uR) qu.premultiply(_sq2.setFromAxisAngle(u1, uR));
    U.quaternion.set(qu.x, qu.y, qu.z, qu.w); _s.copy(A.U.center).sub(A.sh).applyQuaternion(qu).add(sh); U.position.set(_s.x, _s.y, _s.z);
    F.quaternion.set(qf.x, qf.y, qf.z, qf.w); _s.copy(A.F.center).sub(A.el).applyQuaternion(qf).add(E); F.position.set(_s.x, _s.y, _s.z);
    hp.q.copy(wq);
    // the fingers: the fitted grip's, or a curl
    const gw = w.gw ?? 1;
    if (w.fit && gw > 0) { hp.grip = trigQ(w.fit, w.trig); hp.gw = hp.gw && hp.gw.length === 5 ? hp.gw.fill(gw) : new Float32Array(5).fill(gw); hp.open = 0; }
    else { hp.grip = null; hp.gw = null; hp.open = 0; }
    // (w.shape: one of the hand shapes every character makes (js/anatomy.js HAND_SHAPES: 'point', 'grip'...), through
    // anatomy's poseHand, so a shape's fixed once for everyone, first person too; its wrist turn is the arm's, above)
    if (w.shape) { hp.fc = hp.fpFc || (hp.fpFc = new Float32Array(5)); poseHand(rag, A.side, w.shape, w.sw ?? 1); hp.q.copy(wq); }
    else if (w.fc) hp.fc = w.fc; else { hp.fc = null; hp.curl = w.curl ?? 0.35; hp.mid = hp.curl; }
  }
  // where the hand goes (its move: bind -> the body's frame, as the rig's hand bone moves), from what it holds
  handMove(b, S, w, gInv) {
    if (w.at) return _m2.multiplyMatrices(gInv, w.at);
    // (part way between two holds: a fitted grip and a hand put somewhere, say, as a reload's hand leaves the gun's front)
    if (w.mix) { const k = THREE.MathUtils.clamp(w.mix.k, 0, 1), A = this.handMove(b, S, w.mix.a, gInv), Am = A && A.clone(), B = this.handMove(b, S, w.mix.b, gInv); if (!Am) return B; if (!B) return Am;
      w.fit = w.mix.a.fit || w.mix.b.fit; w.gw = w.fit ? (w.mix.a.fit ? 1 - k : k) : 0; w.curl = (w.mix.a.curl ?? 0.4) * (1 - k) + (w.mix.b.curl ?? 0.4) * k; if (k < 0.5 && w.mix.a.fc) w.fc = w.mix.a.fc; else if (k >= 0.5 && w.mix.b.fc) w.fc = w.mix.b.fc; const sm = k < 0.5 ? w.mix.a.shape : w.mix.b.shape; if (sm) w.shape = sm;
      // (the palm's middle goes straight from one to the other as the hand turns: not the moves' own origins, far off in
      // the bind pose, which swung the palm round a wide arc, 35cm off for a frame or two, 2.31.375)
      const hc = b.arm[S].hc; _v.copy(hc).applyMatrix4(Am).lerp(_v2.copy(hc).applyMatrix4(B), k); Am.decompose(_v3, _q, _s); B.decompose(_v3, _q2, _s); _q.slerp(_q2, k);
      return Am.compose(_v.sub(_v3.copy(hc).applyQuaternion(_q)), _q, _s.set(1, 1, 1)); }
    // (a hand put somewhere: the palm's middle at pos, the fingers along `along` and the palm facing `palm`, camera space.
    // w.tip ('index', ...): that finger's tip at pos instead, as its own hand has it straight (a hand shape's 0 curl: a
    // key pressed by the first finger of a pointing hand)
    if (w.pos) { const A = b.arm[S], D = b.rag.digits && b.rag.digits[A.side], al0 = A.H ? A.H.along : D ? D.along : A.ax.along, pa0 = A.H ? A.H.palm : D ? D.palm : A.ax.palm, cw = this.camera.matrixWorld;
      _v.copy(w.pos).applyMatrix4(cw).applyMatrix4(gInv); _v2.copy(w.along).transformDirection(cw).transformDirection(gInv); _v3.copy(w.palm).transformDirection(cw).transformDirection(gInv);
      // (w.grip: the fingers as that grip, fitted, has them on its thing (gw of the way), once it's fitted: never fitted here)
      if (w.grip && (w.gw ?? 1) > 0) { const f = FITS.get(this.ch + '|' + S + '|' + w.grip.key); if (f) w.fit = f; }
      const R = frameTurn(al0, pa0, _v2, _v3, _q), fg = w.tip && D && D.h && D.h.fingers && D.h.fingers[w.tip];
      // (hands made again open their fingers from where the scan had them (rig.js digitPose's keys: a new body's too), so the
      // tip's where that puts it, end joint first: read off the scan, Ronnie's new hand pressed 1-2cm beside the bomb's keys)
      const KO = fg && D.keys && D.keys.open, dn = ['thumb', 'index', 'middle', 'ring', 'pinky'].indexOf(w.tip); if (fg) _tp.fromArray(fg.tip);
      if (KO && dn >= 0 && KO[dn]) for (let sg = 2; sg >= 0; sg--) { const pv = D.piv[dn * 3 + sg]; _tp.sub(pv).applyQuaternion(KO[dn][sg]).add(pv); }
      _v4.copy(fg ? _tp : A.hc).applyQuaternion(R); return new THREE.Matrix4().compose(_v.sub(_v4), R, _s.set(1, 1, 1)); }
    if (!w.obj || !w.grip) return null;
    const fit = w.fit = fitFor(b, S, w.grip); if (!fit) return null;
    w.obj.updateWorldMatrix(true, false);
    const M = new THREE.Matrix4().multiplyMatrices(gInv, w.obj.matrixWorld); if (w.slide) M.multiply(_mT.makeTranslation(w.slide[0], w.slide[1], w.slide[2])); if (w.grip.frame) M.multiply(w.grip.frame);      // (slide: the grip moved along the thing (a pump worked))
    // (the thing's own scale left out: the fit's for it at its size)
    M.decompose(_v, _q, _s); M.compose(_v, _q, _s.set(1, 1, 1));
    return M.multiply(fit.Ti);
  }
  // where a shoulder is (camera space) with this stance ({ blade, lean }) and shift, before anything's posed: for
  // whoever places something to be held to keep it in reach
  shoulder(S, st, off, out = new THREE.Vector3()) {
    const b = this.bodies.get(this.ch); if (!b || !b.ready) return null; const A = b.arm[S], ca = b.rag.parts.chest.def.a;
    _q.setFromEuler(_e.set(-(st ? st.lean || 0 : 0), -(st ? st.blade || 0 : 0), 0, 'YXZ'));
    b.rag.shoulderA(A.U, _q, null, out).sub(ca).applyQuaternion(_q).add(ca);
    out.set(b.eye.x - out.x, out.y - b.eye.y, b.eye.z - out.z); if (off) out.add(off); return out;
  }
  // where a hand's wrist is, held by this grip, in the held thing's own frame (null until it's fitted): for whoever
  // places it to keep the wrist, not just the palm, in the arm's reach (a raked grip puts the wrist well back of it)
  wristOn(S, grip, out = new THREE.Vector3()) { const b = this.bodies.get(this.ch); if (!b || !b.ready || !grip) return null; const f = FITS.get(this.ch + '|' + S + '|' + grip.key); if (!f) return null;
    out.copy(b.arm[S].wr).applyMatrix4(f.Ti); if (grip.frame) out.applyMatrix4(grip.frame); return out; }
  // where a hand's palm is, held by this grip ({ pos: its middle, along: the fingers' way, palm: its facing }, in the held
  // thing's own frame, its own size; null until it's fitted): a hand put there (hold { pos, along, palm, grip }) holds it
  palmOn(S, grip, out = { pos: new THREE.Vector3(), along: new THREE.Vector3(), palm: new THREE.Vector3() }) {
    const b = this.bodies.get(this.ch); if (!b || !b.ready || !grip) return null; const f = FITS.get(this.ch + '|' + S + '|' + grip.key); if (!f) return null;
    const A = b.arm[S], D = b.rag.digits && b.rag.digits[A.side], M = grip.frame ? _m3.multiplyMatrices(grip.frame, f.Ti) : f.Ti;
    out.pos.copy(A.hc).applyMatrix4(M); out.along.copy(D ? D.along : A.ax.along).transformDirection(M); out.palm.copy(D ? D.palm : A.ax.palm).transformDirection(M); return out; }
  armLen(S) { const b = this.bodies.get(this.ch); if (!b || !b.ready) return 0; const A = b.arm[S]; return A.Lu + A.Lf; }
  // how far a hand reaches from its shoulder (to the palm's middle, the arm straight)
  reach(S) { const b = this.bodies.get(this.ch); if (!b || !b.ready) return 0; const A = b.arm[S]; return A.Lu + A.Lf + A.wr.distanceTo(A.hc); }
  // the palm's middle this frame (camera space), for tests and for anything placed by the hand
  palm(S, out = new THREE.Vector3()) {
    const b = this.body; if (!b || !b.ready) return null; const rag = b.rag, A = b.arm[S], hb = rag.handBone[A.side]; if (!(hb >= 0)) return null;
    const bone = rag.bones[hb], c = rag.rig ? rag.rig.centre[hb] : rag.parts[A.side].def.center;
    _m.compose(bone.position, bone.quaternion, _s.set(1, 1, 1)).multiply(_m2.makeTranslation(-c.x, -c.y, -c.z)); out.copy(A.hc).applyMatrix4(_m).applyMatrix4(rag.group.matrixWorld);
    return this.camera ? this.camera.worldToLocal(out) : out;
  }
  // (a thing carried in a hand, put where the hand got: the hand's frame as it is (its palm's middle, fingers' way and
  // palm, from its bone) against the frame it was asked for, the thing moved by the difference)
  carryPut(b, c) {
    const rag = b.rag, A = b.arm[c.S], hb = rag.handBone[A.side], o = c.obj, cw = this.camera.matrixWorld; if (!(hb >= 0) || !o || !o.parent || !c.w || !c.at) return;
    const D = rag.digits && rag.digits[A.side], al0 = D ? D.along : A.ax.along, pa0 = D ? D.palm : A.ax.palm, bone = rag.bones[hb], cc = rag.rig ? rag.rig.centre[hb] : rag.parts[A.side].def.center;
    const H = _m.compose(bone.position, bone.quaternion, _s.set(1, 1, 1)).multiply(_m2.makeTranslation(-cc.x, -cc.y, -cc.z)).premultiply(rag.group.matrixWorld);
    const frameOf = (p, al, pa, out) => { const z = _fa.copy(al).normalize(), y = _fb.copy(pa).addScaledVector(z, -pa.dot(z)).normalize(), x = _fc.crossVectors(y, z);
      return out.makeBasis(x, y, z).setPosition(p); };
    const Fa = frameOf(_v.copy(A.hc).applyMatrix4(H), _v2.copy(al0).transformDirection(H), _v3.copy(pa0).transformDirection(H), _fm);
    const Fw = frameOf(_v.copy(c.w.pos).applyMatrix4(cw), _v2.copy(c.w.along).transformDirection(cw), _v3.copy(c.w.palm).transformDirection(cw), _fn).invert();
    const atW = _m3.multiplyMatrices(cw, c.at), W = Fa.multiply(Fw).multiply(atW);
    if (c.k > 0) { W.decompose(_v, _q, _s); atW.decompose(_v2, _q2, _v3); _v.lerp(_v2, Math.min(1, c.k)); _q.slerp(_q2, Math.min(1, c.k)); W.compose(_v, _q, _v3); }
    if (c.back) { (this.shows || (this.shows = [])).push([o, W.clone()]); return; }
    o.parent.updateWorldMatrix(true, false); W.premultiply(_m2.copy(o.parent.matrixWorld).invert()); W.decompose(o.position, o.quaternion, o.scale);
  }
  // (the game's over: its world let go of. The arms themselves are kept for the next one. Held here, every level played
  // stayed in memory after you'd left it, on the graphics chip too: tests/noreload.test.mjs NR=mem)
  release() { this.games++; this.hide(); if (this.root) this.root.removeFromParent(); this.want = { L: null, R: null }; this.scene = this.camera = null; this.hush = null; if (this.shows) this.shows.length = 0;      // (hush: Search & Destroy's, js/sndguns.js: it held the whole of the last game)
    this.unqueue(); }
  // (holds still to be worked out on things that have gone (fphand.js handsOver, foodHands): asked for again when they're next about. S&D's guns are the same ones every game)
  unqueue() { for (let i = QUEUE.length - 1; i >= 0; i--) if (!/^sd:/.test(QUEUE[i].grip.key)) QUEUE.splice(i, 1); }
  dispose() { for (const b of this.bodies.values()) b.dispose(); this.bodies.clear(); this.body = null; if (this.root) this.root.removeFromParent(); }
}
// a grip: a thing's own mesh (surf() builds a copy of it in the grip's frame), a hold (grips.js spec) and a key
//   frame: the grip's frame against the thing (null: the thing's own)
export function makeGrip(key, spec, surf, frame = null) { return { key, spec, surf, frame }; }
const _mT = new THREE.Matrix4(), _sS = new THREE.Vector3(), _sE = new THREE.Vector3(), _su = new THREE.Vector3(), _sf = new THREE.Vector3(), _sh = new THREE.Vector3(), _sq = new THREE.Quaternion(), _sq2 = new THREE.Quaternion();
export const fpArms = new FPArms();
