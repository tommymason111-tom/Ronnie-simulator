// SEARCH AND DESTROY: your guns (mixed into the game in snd.js). Two slots, a PRIMARY and a SIDEARM, swapped with SWAP
// (Q, the mouse wheel, 1 / 2, X in a headset). Each gun fires its own way (semi, auto, three-round bursts, a pump or a
// bolt between shots, the gatling winding up), has fire modes to flick through, spread that blooms as you fire and
// settles as you rest, a recoil pattern that kicks your aim (and mostly comes back), damage that tails off with range,
// heads and legs worth more and less, and the bigger ones shoot through thin walls. AIM (right mouse, the AIM button,
// or in a headset just bring the gun up to your eye) tightens it and zooms in; the sniper has a scope.
// On a phone or a computer it's in your hands in front of the camera: it sways as you look round, bobs as you walk,
// kicks and settles, and reloads properly (the magazine out and a new one in, shells one at a time for the shotgun, the
// bolt for the sniper, the revolver's cylinder and a speedloader, the gatling's gravy boat). T inspects it. In a
// headset it's on your right controller; take the front of it with your left hand (hold grip) to aim with both.
import * as THREE from 'three';
import { sfx } from './audio.js';
import { track } from './awards.js';
import { SQUAD } from './squad.js';
import { GUN, GUNS, FREE_GUN, falloff, newGun, gunModel, handGeos, gunHere, beanShellGeo, pliersGeo, bombGeo, flashGeo, flashTexture, projGeo, blastKind } from './sndkit.js';
import { vcLambert, vcPhong } from './geo.js';
import { poseGun, swingAt } from './weapons/anim.js';
import { flashSize, wpnRound, isBaked, setLod, skinOf } from './weapons/asset.js';
import { holdBig } from './weapons/baked.js';
import { gunReady, firstGuns } from './gunsahead.js';
import { myCamo, wearCamo, gunsGone } from './camos.js';
// (your own gun's flash: sized by its fx, js/weapons/guns.js; none on a crossbow; a gun without one keeps the old sizes)
// the sights you look through: [how wide the tube's open, where it's tightest to your eye, behind the sight's middle]
// (js/weapons/guns.js redDot: its far end; prism: its eyepiece). The rest have open sights, or a scope (sndui.js)
const OPTIC = { monstor: [0.0122, -0.03], gravy: [0.0122, -0.03, 0.34], scotch: [0.0122, -0.03, 0.26], cheese: [0.011, -0.026, 0.3], baguette: [0.0114, 0.072], rpg: [0.0114, 0.072], xbow: [0.0125, 0] };      // (the third: how far from your eye it's held, where the usual would fill the bottom of the screen with its back end)
const POST = { mustard: 0.009, flamer: 0.006 };      // (open sights whose front post stands over the line from the back one: held this much lower, so its tip's on what you're aiming at, not over it)
const fpFlash = (G) => flashSize(G.id, 0.75, 0.3) ?? (G.pellets > 1 || G.dmg > 45 ? 0.16 : 0.1);
import { setHold, heldPlaced, holdReady } from './tphold.js';      // (other people's guns: held by their bodies, js/tphold.js)
import { weaponWarmProbe, wpnMaterial } from './weapons/mat.js';
import { itemMesh, BOMB_PTS } from './weapons/items.js';      // (THE BOMB in your hands, made like the guns)
import { fpArms, fpHole, fpify, fpMat, fpLens, fpApparent, makeGrip, fitOther, FP_OFF } from './fparms.js';
import { defineGrip } from './grips.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (v) => Math.round(v * 100) / 100;
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const span = (f, a, b) => smooth((f - a) / (b - a));       // 0 before a, 1 after b, eased between
const bump = (f, a, b) => f <= a || f >= b ? 0 : Math.sin((f - a) / (b - a) * Math.PI);      // 0 -> 1 -> 0 between a and b
const SLEEVE = { R: 0xff5a3d, B: 0x3da5ff };
// YOUR OWN HANDS ON THE GUN (fparms.js, 2.31.341): each gun's grips, fitted to its own mesh (grips.js) once per
// character: the right hand round the pistol grip under its origin (the first finger along the trigger), the left round
// the front of a long gun from underneath (palm up, the thumb along the side), or on a pistol round the right hand.
// Each grip is fitted in its grip node's own frame (js/weapons: grip_R up the grip, raked like it; grip_L on the front,
// a vertical grip held like the pistol grip, a handguard or pump from underneath), so a remodelled gun brings its own.
const FPG = {};
const FP_TYPE = [1, 6, 3, 0, 5, 2, 7], FP_LEAN = [0.6, 2];      // (planting: the keys typed, the last the red one; the finger's lean along the arm, the palm's to the left: fpHands; window.__fplean for tuning)
const FP_ST_LONG = { blade: 0.65, lean: 0.12, shrug: { R: [0.04, 0.1, 0.14] } }, FP_ST_PIS = { blade: 0.1, lean: 0.06, shrug: { R: [0, 0, 0.14] } };      // (first person's stances: fpStance)
// (the firing hand tipped 20 degrees, its fingers up the grip a little: with the forearm's roll measured from the palm
// down (fparms.js, 2.31.425), square on the grip it had every right arm rolled 80 degrees, the wrist bent 55-70)
// (the thumb laid forward along the gun's side: wrapped round the back of the grip it was swung further than a thumb goes, and the skin at its root tore open on all sixteen)
const GRIP_R_O = { abs: [0, 0, 0], m1: ['+y', 'w'], m2: ['+x', '-n'], spread: [0, 0, 1, 2], tilt: 20, dig: ['side', 'trigger', 'close', 'close', 'close'], tp: [0.017, 0.045, -0.03] }, GRIP_R = defineGrip('fp_sd_R', 'trigger', GRIP_R_O);
// (the firing hand, the hands made again (2.31.447): a real pistol grip. Till then the hand was laid flat on the gun's
// right side, its fingers straight along it: shut from straight, their tips met the magazine or the trigger guard in
// front of the grip and stopped there, the grip itself bare. Now the palm's set on the grip's right side a finger's
// width lower (the middle finger under the trigger guard, the first in it), square to the grip (no tilt: tilted 20,
// the fingers rose into the guard), and kept there (fixed); the three fingers hooked first and swung in round the
// grip's front to its left side (grasp), the first finger hooked into the guard (pull), the thumb laid forward along
// the gun's right side above the grip (top, tp: wrapped, it went looking behind the gun, over the stock or the slide)
const GRIP_R2_O = { abs: [0, -0.022, 0], m1: ['+y', 'w'], m2: ['+x', '-n'], spread: [-6, 0, 1, 2], tilt: 0, dig: ['top', 'pull', 'grasp', 'grasp', 'grasp'], tp: [0.017, 0.045, -0.03], fixed: true }, GRIP_R2 = defineGrip('fp_sd_R2', 'trigger', GRIP_R2_O);
const GRIP_BAT_O = { abs: [0, 0.004, 0], m1: ['+y', 'w'], m2: ['+x', '-n'], spread: [0, 0, 1, 2], dig: ['wrap', 'close', 'close', 'close', 'close'], tilt: 12 };
const UNDER_ROLL = 20;      // (degrees)
// (the fingers drawn together up the gun's far side (2.31.445): as the scan has them they fan out, a finger's width between
// their tips, and the hand read as a cradle under the gun, not closed on it)
const UNDER_SPREAD = [10, 0, -8, -20];
// (what a hand's fitted to: a rebuilt gun's near version, a sixth of the triangles and the same shape to a fraction of a millimetre: 45,000 of them took a phone seconds)
const toHold = (id) => { const g = newGun(id); if (isBaked(id)) setLod(g, 1); return g; }, late = (g, id) => { if (isBaked(id)) g.wait = () => !skinOf(id, 1); return g; };      // (late: not till its near shape's here)
function fpGrips(id, under = false, back = 0, tp = false) {
  const tw = window.__fpgrip || null, fk = id + ':r' + (under ? ':u' : '') + (back ? ':b' + Math.round(back * 100) : '') + (tp ? ':t' : '') + (tw ? JSON.stringify(tw) : ''); if (FPG[fk]) return FPG[fk];      // (__fpgrip: { L, R } spec changes, for tuning)
  const M = gunModel(id), g0 = newGun(id), N = g0.userData.nodes || {}, nL = N.grip_L, kind = nL && nL.userData.kind;
  const long = kind ? kind !== 'cup' : M.fore.z < -0.08;
  const frame = (o, at) => { if (o) { o.updateMatrix(); return o.matrix.clone(); } return new THREE.Matrix4().makeTranslation(at.x, at.y, at.z); };
  // (the gun as seen from the grip's frame: what the fit's done against)
  // (for the other hand, without the magazine: the minigun's ammo box beside its front grip had the hand fitted to the
  // box's far side, 17cm off the grip, the arm bent double)
  const surf = (F, noMag) => () => { const w = new THREE.Group(), g = toHold(id), pm = noMag && g.userData.parts && g.userData.parts.mag; if (pm) pm.removeFromParent();
    F.clone().invert().decompose(g.position, g.quaternion, g.scale); w.add(g); w.updateMatrixWorld(true); return w; };
  const fR = frame(N.grip_R, new THREE.Vector3(0, -0.035, 0.008)), oR = under ? GRIP_R2_O : GRIP_R_O;
  // (GUN GAME's bat: a fist round its handle, the thumb over the fingers. Held as a pistol's grip is, the first finger was hooked on a trigger that isn't there)
  if (GUN[id] && GUN[id].hand) return (FPG[fk] = { R: makeGrip('sd:' + fk + ':R', defineGrip('fp_sd_bat' + (tw && tw.R ? '_' + fk : ''), 'wrap', { ...GRIP_BAT_O, ...(tw && tw.R) }), surf(fR), fR), L: null, long: false, one: true });
  const R = late(makeGrip('sd:' + fk + ':R', tw && tw.R ? defineGrip('fp_sd_R_' + fk, 'trigger', { ...oR, ...tw.R }) : under ? GRIP_R2 : GRIP_R, surf(fR), fR), id);
  let L = null;
  if (long) { const fL = frame(nL, M.fore), v = kind === 'vgrip', near = v && fR.elements[14] - fL.elements[14] < 0.18; if (back && !v) fL.elements[14] += back;
    // (tp: on somebody else's body (js/tphold.js): the arm comes from the side, the palm on a front grip's left. back: the
    // hold that far behind the gun's own spot for it: an arm too short for it)
    // (the palm on the grip's left side, the thumb bent onto its top by the rail. Round a handguard or a pump too, the
    // fingers up and forward over it: the forearm then rises to it from under the gun, one straight line like a
    // pistol's other arm, hardly rolled. Held from under, palm up, the forearm came in flat from the left, rolled
    // 145 degrees so its skin twisted, the owner's 'bent and squiggly' arm, 2.31.363). Tipped 62 degrees, a pump 55, a
    // vertical grip 30 (till 2.31.423 20 and none: the rebuilt hands (2.31.413) are palm forward in their scans, so the
    // forearm was rolled to its limit and the wrist bent 55-70; till 2.31.425 55 and 20, which bent Tommy's left arm
    // 46-47 degrees at the elbow on the screen, Ian's 47-49). A pump held 3cm back of its middle (tipped, the wrist's
    // further back: on a wide screen the gun came in to 40cm). A vertical grip right by the trigger (the minigun's, the
    // machine pistol's): the hand round its front, palm back, the forearm across from the left (from its side the wrist
    // bent 90-105), tipped 20 (square on, the forearm was rolled 73-80 degrees on Aidan W, Oliver and Connor)
    // (under: the hands made again as one skin (js/hands2.js, Tommy's first: fparms.js `under`) hold a handguard or a pump
    // from underneath, as the owner asked (2.31.441): the palm up under it with the gun's weight in it, the fingers curled
    // up round the far side, the thumb up the near side, the hand turned 35 degrees so the forearm comes up to it from
    // the left and behind (Tommy's forearm rolled 80 degrees, his wrist bent 38-48, on every long gun). Everyone else's
    // hold is as it was, till the owner's seen this one)
    const sp = under && !v ? { abs: [0, 0, kind === 'pump' ? 0.03 : 0], m1: ['-z', 'w'], m2: ['-y', '-n'], spread: UNDER_SPREAD, dig: ['wrap', 'close', 'close', 'close', 'close'], tilt: 35, slide: -0.1, pads: true }
      // (the crossbow: closed round its fore-end from underneath, all of the hand below the string. Held from the side, as
      // the others are, the thumb and two fingers stood up through the string and over the bolt)
      : id === 'xbow' ? { abs: [0, -0.012, 0], m1: ['-z', 'w'], m2: ['-y', '-n'], dig: ['close', 'close', 'close', 'close', 'close'], tilt: 72, slide: -0.1, pads: true }
      : { abs: [0, 0, kind === 'pump' ? 0.03 : 0], m1: ['+y', 'w'], m2: [near ? '-z' : '-x', '-n'], spread: [0, 0, 1, 2], dig: [near ? 'rest' : 'top', 'close', 'close', 'close', 'close'], tilt: near ? 20 : v ? 30 : kind === 'pump' ? 55 : 62 };
    // (under: the hold's own frame rolled round the barrel (UNDER_ROLL), so the palm faces up and a little across: the gun's
    // near bottom edge lies in the palm's hollow with the ball of the thumb up its near side. Square under it the gun stood
    // on the ball of the thumb, the palm 10mm clear of it)
    const roll = (under || id === 'xbow') && !v ? (tw && tw.roll != null ? tw.roll : id === 'xbow' && !under ? 10 : UNDER_ROLL) : 0, fU = roll ? fL.clone().multiply(new THREE.Matrix4().makeRotationZ(roll * Math.PI / 180)) : fL;
    L = late(makeGrip('sd:' + fk + ':L', defineGrip('fp_sd_L_' + fk, (tw && tw.L && tw.L.fam) || 'wrap', { ...sp, ...(tw && tw.L) }), surf(fU, true), fU), id); }
  return (FPG[fk] = { R, L, long });
}
// (a pistol's other hand, the hands made again: a normal two-handed hold, fitted round the pistol's grip WITH THE FIRING
// HAND'S FINGERS ON IT (each of their bones read as it is on the grip, a capsule in the grip's frame, handCaps, standing
// in the fitted surface with the gun, so nothing of the left hand goes through either). The palm's set against the
// grip's open left side at a spot on the gun (CUP_AT, the hand turned CUP_YAW/CUP_ROLL to lie along the firing hand's
// fingers) and stays there ('fixed': the fitter doesn't slide it to find more to hold, which took it up under the
// trigger guard); the fingers close 'over' the firing hand's, the knuckle first and then one joint at a time, so each
// lies flat across the front of them and its end turns round the far side; the thumb's pad goes to the frame's left side
// over the trigger guard (CUP_THUMB), under the firing thumb. 2.31.445's cup closed all three joints together: the
// fingertips met the firing hand first and stopped the rest, a wide loose C with the knuckles 11-40 deg bent, and its
// thumb rested 43 mm off the frame. Till 2.31.444 the hand was posed at a spot under the grip, its fingers sunk in it)
let CUP_ID = 0;
const CUP_ROLL = -10, CUP_YAW = -14, CUP_AT = [-0.012, -0.032, -0.036], CUP_THUMB = [-0.012, 0.064, -0.055], CUPS = new Map(), _cm = new THREE.Matrix4(), _ca = new THREE.Vector3(), _cb = new THREE.Vector3(), _cs = new THREE.Vector3();
function handCaps(rag, side, inv) {
  const D = rag && rag.digits && rag.digits[side], h = D && D.h, mesh = rag && rag.mesh && (rag.mesh.isSkinnedMesh ? rag.mesh : rag.mesh.getObjectByProperty('isSkinnedMesh', true)); if (!h || !h.fingers || !h.roles || !mesh) return null;
  mesh.updateMatrixWorld(true); mesh.skeleton.update(); const BM = mesh.skeleton.boneMatrices, pre = new THREE.Matrix4().copy(mesh.matrixWorld).multiply(mesh.bindMatrixInverse), sc = _cs.setFromMatrixScale(inv).x;
  const W = (pt, bone) => new THREE.Vector3(pt[0], pt[1], pt[2]).applyMatrix4(mesh.bindMatrix).applyMatrix4(_cm.fromArray(BM, bone * 16)).applyMatrix4(pre).applyMatrix4(inv), out = [], HL = h.frame.HL || D.HL || 0.15;
  // (the knuckle from the finger's own first bone: it's that bone's pivot, the same spot whichever of the two bones it's
  // read from. Read from the hand's bone, as others see him (between frames, othersGuns), it came out metres away: the
  // first capsule of each finger then ran from there to the middle joint, across the front of the gun, and the left
  // hand's fingers stopped against it, straight (2.31.445's long loose fingers in third person))
  for (const fn of ['index', 'middle', 'ring', 'little']) { const f = h.fingers[fn], J = [W(f.mcp, h.roles[fn + 0]), W(f.pip, h.roles[fn + 0]), W(f.dip, h.roles[fn + 1]), W(f.tip, h.roles[fn + 2])], r0 = HL * sc * (fn === 'little' ? 0.05 : 0.058);
    for (let k = 0; k < 3; k++) out.push({ a: J[k], b: J[k + 1], r: r0 * (1 - 0.1 * k), fn, k }); }
  // (and nothing that isn't a hand on this grip: every bone a finger bone's length, all of it within a hand of the grip)
  return out.every(c => Number.isFinite(c.a.x + c.b.x) && c.a.distanceTo(c.b) < 0.45 * HL * sc && c.a.length() < 1.4 * HL * sc && c.b.length() < 1.4 * HL * sc) ? out : null;
}
// (the firing hand's fingers in the grip's own frame, as they are this moment: null if they can't be read, or aren't on it)
function cupCaps(rag, g, gq) { g.updateMatrixWorld(true); return handCaps(rag, 'lArmR', new THREE.Matrix4().copy(g.matrixWorld).multiply(gq.R.frame).invert()); }
// (how far any joint's moved between two readings: the hand's still on the grip once that's next to nothing)
const capsMoved = (A, B) => { let m = 0; for (let i = 0; i < A.length; i++) m = Math.max(m, A[i].a.distanceTo(B[i].a), A[i].b.distanceTo(B[i].b)); return m; };
function cupGrip(id, who, rag, g, gq) {
  const tw = window.__fpcup || null, key = id + ':r' + ':cup:' + who + (tw ? JSON.stringify(tw) : ''); if (CUPS.has(key)) return CUPS.get(key);
  const F = gq.R.frame, caps = cupCaps(rag, g, gq); if (!caps) return null;      // (not kept: asked again when the hand can be read)
  // (held by the grip's left side, a little below and in front of its middle: the palm there, the fingers round the front.
  // A spot on the gun, not on the firing hand: as the others see him that hand's fingers are posed, not fitted, and
  // lie differently on the grip)
  const at = new THREE.Vector3(...(tw && tw.at || CUP_AT));
  const roll = tw && tw.roll != null ? tw.roll : CUP_ROLL, yaw = tw && tw.yaw != null ? tw.yaw : CUP_YAW, R = new THREE.Matrix4().makeRotationY(yaw * Math.PI / 180).multiply(new THREE.Matrix4().makeRotationZ(roll * Math.PI / 180)), fU = F.clone().multiply(R), Ri = R.clone().invert();
  const surf = () => { const w = new THREE.Group(), gun = toHold(id); fU.clone().invert().decompose(gun.position, gun.quaternion, gun.scale); w.add(gun);
    for (const c of caps) { const a = _ca.copy(c.a).applyMatrix4(Ri), b = _cb.copy(c.b).applyMatrix4(Ri), L = a.distanceTo(b), m = new THREE.Mesh(new THREE.CapsuleGeometry(c.r, L, 3, 8));
      m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_up, b.clone().sub(a).normalize()); w.add(m); }
    w.updateMatrixWorld(true); return w; };
  at.applyMatrix4(Ri);
  const sp = { abs: [at.x, at.y, at.z], m1: ['+y', 'w'], m2: ['-x', '-n'], spread: [0, 0, 1, 2], dig: ['top', 'over', 'over', 'over', 'over'], tp: CUP_THUMB, fixed: true, tilt: 0, pads: true, ...(tw && tw.L) };
  if (sp.tp) sp.tp = new THREE.Vector3(...sp.tp).applyMatrix4(Ri).toArray();      // (where the thumb goes: given on the gun, as the hold's spot is)
  const c = late(makeGrip('sd:' + key + ':L', defineGrip('fp_sd_cup_' + key, (tw && tw.L && tw.L.fam) || 'wrap', sp), surf, fU), id); c.caps = caps; CUPS.set(key, c); return c;
}
// (THE BOMB in your left hand, planting: held by its own side hold (the palm on its left side, the fingers round the front), fitted to its own mesh as the guns' grips are, at
// the size it's drawn (actG's 0.9), in its own frame. The planting hand used to go to a spot beside it, 33mm off on Chloe)
let BG = null;
const BOMB_FP_S = 0.9;
function bombGrip() { return BG || (BG = makeGrip('sd:bomb:L', defineGrip('fp_bomb_L', 'sphere', { abs: [0, 0.11, 0], m1: ['+y', 'w'], m2: ['-x', '-n'], spread: [-10, -2, 6, 12] }), () => { const w = new THREE.Group(), b = itemMesh('bomb', 0); b.scale.setScalar(BOMB_FP_S); w.add(b); w.updateMatrixWorld(true); return w; })); }
const _aimRc = new THREE.Raycaster(), _aimXY = new THREE.Vector2(), _q = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0);
let flashMat = null, fGeo = null, pliers = null, bombG = null;
const _hs = new THREE.Vector3(), _fpOff = new THREE.Vector3(), FP_CUP = [-0.032, -0.052, 0.004], FP_CUP_U = { pos: [-0.03, -0.068, 0.002], along: [0.3, -0.25, -0.92], palm: [0.85, 0.5, 0.1], curl: 0.8 };      // (a pistol's other hand round the firing hand, gun space)
// (your own arms, fparms.js) the gun's own shape as points in its space: every part's corners and the middles of its
// edges (once per gun model)
// (one to each 2mm of it, and kept for the gun, not for each one made: a rebuilt gun's every corner was 3 MB, again each time it was got out)
const PTS = new Map();
function gunPts(g) {
  const U = g.userData; if (U.fpPts) return U.fpPts; let key = U.gun + '|' + (U.lod || 0);
  const L = [], a = new THREE.Vector3(), b = new THREE.Vector3(), M = new THREE.Matrix4();
  g.traverse(m => { const pa = m.isMesh && m !== g && m.name !== 'flash' && m.name !== 'addon' && m.geometry && m.geometry.attributes.position; if (!pa) return;
    M.identity(); let o = m; while (o && o !== g) { if (!o.visible) return; o.updateMatrix(); M.premultiply(o.matrix); o = o.parent; } if (o === g) { L.push([m, M.clone()]); key += '|' + pa.count; } });
  const was = PTS.get(key); if (was) return (U.fpPts = was);
  const out = [], seen = new Set(), put = (x, y, z) => { const k = Math.round(x * 500 + 2048) * 16777216 + Math.round(y * 500 + 2048) * 4096 + Math.round(z * 500 + 2048); if (seen.has(k)) return; seen.add(k); out.push(x, y, z); };
  for (const [m, W] of L) { const pa = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : pa.count, at = (t) => I ? I.getX(t) : t;
    for (let t = 0; t + 2 < n; t += 3) for (let k = 0; k < 3; k++) { a.fromBufferAttribute(pa, at(t + k)).applyMatrix4(W); b.fromBufferAttribute(pa, at(t + (k + 1) % 3)).applyMatrix4(W); put(a.x, a.y, a.z); put((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); } }
  const P = new Float32Array(out); PTS.set(key, P); return (U.fpPts = P);
}
// how far to tip the gun's front down (radians) at the hip so none of it is over the crosshair: the middle 16% of the
// view, across and up, stays clear (tv, th: the lens's half-height and half-width at 1m)
function fpClear(g, M, d, u, v, rx0, ry, rz, tv, th) {
  const P = gunPts(g), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), B = 0.16;
  const p = new THREE.Vector3(u * d - M.sight.x, v * d - M.sight.y, -d - M.sight.z);
  const hits = (dx) => { const el = m.compose(p, q.setFromEuler(e.set(rx0 - dx, ry, rz, 'XYZ')), one).elements;
    for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], cz = el[2] * x + el[6] * y + el[10] * z + el[14]; if (cz > -0.05) continue;
      const cx = (el[0] * x + el[4] * y + el[8] * z + el[12]) / (-cz * th); if (cx <= -B || cx >= B) continue;
      const cy = (el[1] * x + el[5] * y + el[9] * z + el[13]) / (-cz * tv); if (cy > -B && cy < B) return true; }
    return false; };
  if (!hits(0)) return 0; let lo = 0, hi = 0.6; if (hits(hi)) return hi;
  for (let i = 0; i < 12; i++) { const md = (lo + hi) / 2; if (hits(md)) lo = md; else hi = md; }
  return hi;
}

// the closest a ray gets to a segment: { t along the ray, d² apart } (for the bodies' hit capsules)
function raySeg(o, d, a, b, out) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = o.x - a.x, wy = o.y - a.y, wz = o.z - a.z;
  const B = d.x * ux + d.y * uy + d.z * uz, Cc = ux * ux + uy * uy + uz * uz, D = d.x * wx + d.y * wy + d.z * wz, E = ux * wx + uy * wy + uz * wz, den = Cc - B * B;
  let s = den > 1e-8 ? (E - B * D) / den : 0; s = clamp(s, 0, 1);
  const px = a.x + ux * s, py = a.y + uy * s, pz = a.z + uz * s; let t = d.x * (px - o.x) + d.y * (py - o.y) + d.z * (pz - o.z); if (t < 0) t = 0;
  const qx = o.x + d.x * t - px, qy = o.y + d.y * t - py, qz = o.z + d.z * t - pz; out.t = t; out.d2 = qx * qx + qy * qy + qz * qz; return out;
}
// where a ray goes into and comes out of a box, and the faces it goes in and out by: [tIn, tOut, nIn, 0, nOut] or null
function slab(o, d, b) {
  let t0 = -Infinity, t1 = Infinity, a0 = -1, s0 = 0, a1 = -1, s1 = 0;
  for (let k = 0; k < 3; k++) { const c = k === 0 ? 'x' : k === 1 ? 'y' : 'z', od = d[c], oo = o[c], mn = b.min[c], mx = b.max[c];
    if (Math.abs(od) < 1e-9) { if (oo < mn || oo > mx) return null; continue; }
    let a = (mn - oo) / od, e = (mx - oo) / od; if (a > e) { const tt = a; a = e; e = tt; }
    if (a > t0) { t0 = a; a0 = k; s0 = od > 0 ? -1 : 1; } if (e < t1) { t1 = e; a1 = k; s1 = od > 0 ? 1 : -1; } if (t0 > t1) return null; }
  if (t1 < 0) return null; const n = new THREE.Vector3(), n2 = new THREE.Vector3(); if (a0 >= 0) n.setComponent(a0, s0); if (a1 >= 0) n2.setComponent(a1, s1); return [Math.max(0, t0), t1, n, 0, n2];
}

// a launcher's or the crossbow's round in flight: the real gun's own (js/weapons/guns.js round, in the guns' material),
// or with FOOD WEAPONS on the old food one (a scotch egg, a chip on a fork)
const projMesh = (G, kind) => { const geo = wpnRound(G.id), m = new THREE.Mesh(geo || projGeo(kind), geo ? wpnMaterial() : vcLambert); m.userData.round = !!geo; return m; };

export const GUNSYS = {
  // ------------------------------------------------------------------ the loadout
  newMy() { return { slots: { P: null, S: { g: FREE_GUN, mag: GUN[FREE_GUN].mag, res: GUN[FREE_GUN].reserve } }, cur: 'S', gun: FREE_GUN, mag: GUN[FREE_GUN].mag, reserve: GUN[FREE_GUN].reserve, modeI: {}, reloadEnd: 0, reloadLen: 0, rl: null, cyc: null,
    nextShot: 0, firing: false, ads: false, adsK: 0, act: null, spin: 0, picked: false, hurtT: 0, bloom: 0, shotN: 0, lastShot: -9, rc: { p: 0, y: 0 }, burst: 0, burstT: 0, drawEnd: 0, insp: 0, autoRl: 0 }; },
  curG() { return GUN[this.my.gun] || GUN[FREE_GUN]; },
  // (keep what's in the gun in hand in its slot)
  stash() { const s = this.my.slots[this.my.cur]; if (s && s.g === this.my.gun) { s.mag = this.my.mag; s.res = this.my.reserve; } },
  // put a gun in its slot (a full one, or with what was in it) and take it out
  giveGun(id, mag, res, quiet) {
    const G = GUN[id]; if (!G) return; this.stash();
    this.my.slots[G.slot] = { g: G.id, mag: Number.isFinite(mag) ? clamp(mag, 0, G.mag) : G.mag, res: Number.isFinite(res) ? clamp(res, 0, G.reserve) : G.reserve };
    this.my.cur = null; this.switchTo(G.slot, quiet);
  },
  // (the old way in: a full gun of this kind, out in your hands; the tests use it)
  loadGun(id) { const G = GUN[id] || GUN.monstor; this.giveGun(G.id, undefined, undefined, true); this.my.drawEnd = 0; this.my.spin = 0; if (this.host && this.H && this.load) this.load(this.me)[G.slot] = G.id; },
  // the host's word on what you've got: { P, S } (a slot that's changed gets that gun, full)
  setLoadout(P, S, fresh) {
    for (const [k, id] of [['P', P], ['S', S || FREE_GUN]]) { const cur = this.my.slots[k], G = GUN[id];
      if (!G || G.slot !== k) { if (k === 'P') this.my.slots.P = null; continue; }
      if (!cur || cur.g !== id || fresh) { if (this.my.cur === k) this.stash(); this.my.slots[k] = { g: id, mag: G.mag, res: G.reserve }; if (this.my.cur === k) this.my.cur = null; } }
    const want = this.my.slots.P ? 'P' : 'S'; if (!this.my.cur || !this.my.slots[this.my.cur]) { this.my.cur = null; this.switchTo(want, true); }
  },
  switchTo(slot, quiet) {
    const s = this.my.slots[slot]; if (!s || (this.my.cur === slot && this.my.gun === s.g)) return false; if (this.my.act) return false;
    this.stash(); this.cancelReload(); this.my.cur = slot; this.my.gun = s.g; this.my.mag = s.mag; this.my.reserve = s.res;
    const G = this.curG(); this.my.ads = false; this.my.burst = 0; this.my.cyc = null; this.my.spin = 0; this.my.insp = 0; this.my.drawEnd = this.clock + G.draw; this.my.bloom = G.spread * 0.5; this.updateSpeed();
    const me = this.mine && this.mine(); if (me) me.gun = G.id;
    if (!quiet) { sfx('sd_swap', null, 0.8); this.net.send({ t: 'sdGun', g: G.id, c: myCamo(G.id) || undefined }); }
    return true;
  },
  swapGun() { const o = this.my.cur === 'P' ? 'S' : 'P'; if (this.switchTo(o)) this.pop(`${this.curG().icon} ${this.curG().name}`, this.curG().col); },
  fireMode() { const G = this.curG(); return G.modes[(this.my.modeI[G.id] || 0) % G.modes.length]; },
  cycleMode() { const G = this.curG(); if (G.modes.length < 2) { this.inspect(); return; } this.my.modeI[G.id] = ((this.my.modeI[G.id] || 0) + 1) % G.modes.length; this.my.burst = 0; sfx('sd_mode', null, 0.8); this.pop(`${G.icon} ${this.fireMode().toUpperCase()}`, '#fff'); },
  inspect() { const me = this.mine(); if (!me || !me.alive || this.my.reloadEnd || this.my.cyc || this.my.act || this.my.ads) return; this.my.insp = this.clock; },
  toggleAds(on) {
    const me = this.mine(); if (!me || !me.alive || this.g.renderer.xr.isPresenting) return; const want = on === undefined ? !this.my.ads : !!on; if (want === this.my.ads) return;
    if (want && (this.my.reloadEnd || this.my.act || this.clock < this.my.drawEnd)) return; this.my.ads = want; this.my.insp = 0; if (want && this.curG().scope) sfx('sd_scope', null, 0.7); this.updateSpeed();
  },
  toggleScope() { this.toggleAds(); },
  toggleCrouch(on) { const me = this.mine(); if (!me || !me.alive) return; this.my.crouch = on === undefined ? !this.my.crouch : !!on; if (this.my.crouch) this.g.player.sprint = false; sfx('tap', null, 0.3); this.updateSpeed(); },
  canShoot() { const me = this.mine(); return !!(me && me.alive && this.phase === 'live' && !this.panel.open && !this.pickOpen && !this.my.act); },

  // ------------------------------------------------------------------ pulling the trigger
  // pressed (a tap, a click, a trigger): once for a semi, the start of a burst or a stream
  fire(sx, sy) {
    if (!this.canShoot()) return; const G = this.curG(), t = this.clock, mode = this.fireMode(); this.my.insp = 0;
    if (this.g.player.sprint) { this.g.player.sprint = false; this.my.drawEnd = Math.max(this.my.drawEnd, t + 0.22); return; }      // (sprinting: the gun's down; a pull of the trigger stops you and brings it up)
    if (this.my.reloadEnd) { if (G.rtype === 'shell' && this.my.mag > 0) this.cancelReload(); else return; }
    if (t < this.my.drawEnd || this.my.cyc) return;
    if (mode === 'burst') { if (this.my.burst > 0 || t < this.my.burstT) return; this.my.burst = G.burst || 3; this.my.bsx = sx; this.my.bsy = sy; this.burstTick(); return; }
    this.shootOnce(sx, sy);
  },
  burstTick() { const G = this.curG(); while (this.my.burst > 0 && this.clock >= this.my.nextShot) { if (!this.shootOnce(this.my.bsx, this.my.bsy)) { this.my.burst = 0; break; } if (--this.my.burst <= 0) this.my.burstT = this.clock + (G.burstGap || 0.3); } },
  // one shot (every pellet): out of the gun, down the line, into whoever's there
  shootOnce(sx, sy) {
    const G = this.curG(), t = this.clock; if (t < this.my.nextShot) return false; if (G.hand) return this.swing();      // (GUN GAME's bat: js/gungame.js)
    if (G.spin && this.my.spin < G.spin) return false;      // (the gatling winds up first)
    if (this.my.mag <= 0) { if (!this.clickT || t - this.clickT > 0.35) { this.clickT = t; sfx(`sd_dry_${G.id}`, null, 0.9); this.pop('*CLICK* RELOAD!', '#ff5252'); } if (this.my.reserve > 0) this.doReload(true); return false; }
    const ray = this.aimRay(sx, sy); if (!ray) return false;
    this.my.mag--; this.my.nextShot = t + G.rate; if (G.cycle) this.my.cyc = { t0: t, T: G.cycle, k: G.rtype === 'bolt' ? 'bolt' : 'pump', ej: false };
    const spread = this.spreadNow(G), assist = this.g.renderer.xr.isPresenting || ('ontouchstart' in window) || navigator.maxTouchPoints > 0, P = this.g.player;
    if (G.proj || G.flame) return this.special(G, ray, spread, t);
    const hits = new Map(), ends = [], from = this.muzzle(ray), u = new THREE.Vector3(), w = new THREE.Vector3(), glass = new Set(); let mates = 0;
    u.crossVectors(ray.direction, Math.abs(ray.direction.y) < 0.95 ? _up : new THREE.Vector3(1, 0, 0)).normalize(); w.crossVectors(ray.direction, u);
    for (let n = 0; n < G.pellets; n++) {
      const dir = ray.direction.clone(); if (spread > 0) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread; dir.addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r).normalize(); }
      const tr = this.trace(ray.origin, dir, G.range, G); let h = tr.hit; if (!h && tr.glass < 0 && assist && G.pellets === 1 && n === 0) h = this.assistShot(ray, G.range);
      if (tr.glass >= 0) glass.add(tr.glass);
      if (h && h.mate) { mates++; ends.push(h.point); continue; }
      const end = h ? h.point : tr.end; ends.push(end);
      if (h) { const zm = h.z === 1 ? G.hs : h.z === 2 ? G.limb : 1, dmg = G.dmg * falloff(G, h.t) * zm;
        const e = hits.get(h.id) || { d: 0, z: -1, p: h.point }; e.d += dmg; if (e.z < 0 || h.z === 1 || (h.z === 0 && e.z === 2)) e.z = h.z; hits.set(h.id, e); }
      if (n < 4 || G.pellets < 2) for (const [q, nn] of tr.holes) this.impact(q, nn, G); }
    // what everyone sees: the tracer(s), the flash, the bang; your own gun kicks and spits out an empty
    for (let i = 0; i < Math.min(ends.length, 5); i++) this.tracer(from, ends[i], G, true);
    this.flash(from, G, ray.direction, true); this.vmFlash(); this.shotSnd(G); this.kick[this.me] = 1; this.recoil(G); track('sdShots'); this.rep.note({ k: 'shot', by: this.me, a: from, b: ends[0].clone(), g: G.i, n: Math.min(5, ends.length) });
    if (!G.cycle && G.rtype !== 'cyl' && G.rtype !== 'shell') this.ejectCasing(G);
    this.my.bloom = Math.min(G.bloomMax || 0, this.my.bloom + (G.bloom || 0)) || this.my.bloom; this.my.shotN++; this.my.lastShot = t;
    for (const h of P.hands || []) if (h.handedness === 'right') h.pulse && h.pulse(G.pellets > 1 || G.dmg > 50 ? 1 : 0.45, 50);
    this.net.send({ t: 'sdShot', a: [r2(from.x), r2(from.y), r2(from.z)], b: [r2(ends[0].x), r2(ends[0].y), r2(ends[0].z)], g: G.i, n: Math.min(5, ends.length) });
    if (hits.size) { let hs = false; for (const e of hits.values()) if (e.z === 1) hs = true; this.hitMarker && this.hitMarker(false, hs, true); }      // (the hit marker the moment it lands: the host's word follows)
    for (const [id, e] of hits) this.ask('sdHit', { v: id, d: Math.round(Math.min(e.d, G.dmg * G.pellets * G.hs * 1.5)), hs: e.z === 1 ? 1 : 0, z: e.z, g: G.id, p: [r2(e.p.x), r2(e.p.y), r2(e.p.z)] });
    for (const i of glass) this.ask('sdGlass', { i });
    if (mates && t > (this.mateT || 0)) { this.mateT = t + 1.2; this.pop('\uE05B THAT\'S YOUR TEAM-MATE!', '#4fc3ff'); this.mateHit && this.mateHit(); }
    if (this.my.mag <= 0 && this.my.reserve > 0) this.my.autoRl = t + 0.22;
    return true;
  },
  // the odd ones out: the launcher and the crossbow fire something that flies (projTick does the rest), the flamer
  // sprays sauce a few metres in a cone
  special(G, ray, spread, t) {
    const from = this.muzzle(ray), jit = (d0, sp) => { const d = d0.clone(); if (sp > 0) { const u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) < 0.95 ? _up : new THREE.Vector3(1, 0, 0)).normalize(), w = new THREE.Vector3().crossVectors(d, u), a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * sp; d.addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r).normalize(); } return d; };
    if (G.proj) { const v = jit(ray.direction, spread).multiplyScalar(G.proj.speed); if (G.proj.grav > 5) v.y += 2.2;      // (a lob: aimed a little up)
      this.addProj(G, from, v, this.me); this.net.send({ t: 'sdProj', a: [r2(from.x), r2(from.y), r2(from.z)], v: [r2(v.x), r2(v.y), r2(v.z)], g: G.i });
      this.flash(from, G, ray.direction, true); this.vmFlash(); this.shotSnd(G); }
    else { const hits = new Map(), glass = new Set(); let mates = 0;
      for (let n = 0; n < 3; n++) { const d = jit(ray.direction, spread), tr = this.trace(ray.origin, d, G.range, G); if (tr.glass >= 0) glass.add(tr.glass);
        if (tr.hit && tr.hit.mate) mates++; else if (tr.hit) { const e = hits.get(tr.hit.id) || { d: 0, z: tr.hit.z, p: tr.hit.point }; e.d += G.dmg / 3 * falloff(G, tr.hit.t) * (tr.hit.z === 1 ? G.hs : 1); hits.set(tr.hit.id, e); } }
      this.spray(from, ray.direction, G); this.rep.note({ k: 'shot', by: this.me, a: from, b: from.clone().addScaledVector(ray.direction, G.range), g: G.i, n: 1 }); if (t > (this.flameSndT || 0)) { this.flameSndT = t + 0.2; sfx(G.sfx, null, 0.7); this.net.send({ t: 'sdShot', a: [r2(from.x), r2(from.y), r2(from.z)], b: [r2(from.x + ray.direction.x * G.range), r2(from.y + ray.direction.y * G.range), r2(from.z + ray.direction.z * G.range)], g: G.i, n: 1 }); }
      if (hits.size) this.hitMarker && this.hitMarker(false, false, true);
      for (const [id, e] of hits) this.ask('sdHit', { v: id, d: Math.max(1, Math.round(e.d)), hs: e.z === 1 ? 1 : 0, z: e.z, g: G.id, p: [r2(e.p.x), r2(e.p.y), r2(e.p.z)] });
      for (const i of glass) this.ask('sdGlass', { i }); if (mates && t > (this.mateT || 0)) { this.mateT = t + 1.2; this.pop('\uE05B THAT\'S YOUR TEAM-MATE!', '#4fc3ff'); } }
    this.kick[this.me] = 1; this.recoil(G); this.my.lastShot = t; track('sdShots');
    if (this.my.mag <= 0 && this.my.reserve > 0) this.my.autoRl = t + 0.22;
    return true;
  },
  // something flying: an egg on an arc, a chip almost flat (the real guns: the gun's own round, nose first along its path:
  // the rocket, the 40 mm grenade, the bolt). owner: whose it is (only the thrower's own game does the damage)
  addProj(G, at, v, owner) {
    const kind = G.proj.bolt ? 'bolt' : G.proj.rocket ? 'rocket' : 'egg', m = projMesh(G, kind); m.position.copy(at); m.frustumCulled = false; this.grp.add(m);
    (this.projs || (this.projs = [])).push({ G, p: at.clone(), v: v.clone(), owner, m, t: 0, kind, along: kind !== 'egg' || m.userData.round });
    this.rep.note({ k: 'proj', by: owner, a: at.clone(), vel: v.clone(), g: G.i }); this.noteProj(owner, G, at, v);      // (the host: to check a guest's word on where it went off against, sndblast.js)
  },
  projTick(dt) {
    if (!this.projs || !this.projs.length) { this.stuckTick(dt); return; }
    const keep = [];
    for (const pr of this.projs) { pr.t += dt; const G = pr.G, old = pr.p.clone(); pr.v.y -= G.proj.grav * dt; pr.p.addScaledVector(pr.v, dt);
      const seg = pr.p.clone().sub(old), L = seg.length(); let done = pr.t > 6;
      if (L > 1e-4 && !done) { const d = seg.divideScalar(L), mine = pr.owner === this.me, tr = this.trace(old, d, L, G, pr.owner);      // (anyone's stops at the first wall, window or person in its way)
        let at = null, n = null; if (tr.hit) at = tr.hit.point; else if (tr.glass >= 0) { at = old.clone().addScaledVector(d, Math.max(0, L * 0.5)); } else if (tr.holes.length) { at = tr.holes[0][0]; n = tr.holes[0][1]; }
        const fl = this.floor(pr.p.x, pr.p.z); if (!at && pr.p.y < fl + 0.03) { at = new THREE.Vector3(pr.p.x, fl + 0.03, pr.p.z); n = new THREE.Vector3(0, 1, 0); }
        if (at) { done = true; if (mine && tr.glass >= 0) this.ask('sdGlass', { i: tr.glass }); this.projHit(pr, at, n, tr.hit); } }
      if (done) { this.grp.remove(pr.m); continue; }
      this.projDraw(pr, L, dt); keep.push(pr); }
    this.projs = keep; this.stuckTick(dt);
  },
  // (drawn where it's got to; L: how far it's come this frame)
  projDraw(pr, L, dt) {
      if (pr.kind === 'rocket') { const RL = pr.m.geometry.userData.len || 0, sp = Math.max(1, pr.v.length()); pr.sm = (pr.sm || 0) + L;      // (its smoke trail, a puff every half metre it flies, and sparks, out of its nozzle)
        while (pr.sm > 0.5) { pr.sm -= 0.5; this.puff(_v.copy(pr.p).addScaledVector(pr.v, -(RL + pr.sm) / sp), { c: 0xdad6cf, a: 0.42, s0: 0.09, s1: 0.55 + Math.random() * 0.2, life: 1 + Math.random() * 0.35, v: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.35), up: 0.12, drag: 1.4 }); }
        if (Math.random() < dt * 25) this.burst(_v.copy(pr.p).addScaledVector(pr.v, -RL / sp), [0xffa030, 0xffd080], 1, 0.6); }
      pr.m.position.copy(pr.p); if (pr.along) pr.m.lookAt(_v.copy(pr.p).sub(pr.v)); else pr.m.rotation.set(pr.t * 9, pr.t * 5, 0);
  },
  // where it ends up: a grenade or a rocket goes off (everyone near it, if nothing solid's between, is hurt: the nearer,
  // the more; right by it, a kill); a bolt sticks where it lands, or in whoever it hit
  projHit(pr, at, n, hit) {
    const G = pr.G, mine = pr.owner === this.me;
    if (pr.kind === 'bolt') { if (mine && hit && !hit.mate) this.ask('sdHit', { v: hit.id, d: Math.round(G.dmg * (hit.z === 1 ? G.hs : hit.z === 2 ? G.limb : 1)), hs: hit.z === 1 ? 1 : 0, z: hit.z, g: G.id, p: [r2(at.x), r2(at.y), r2(at.z)] });
      if (mine && hit && hit.mate && this.clock > (this.mateT || 0)) { this.mateT = this.clock + 1.2; this.pop('\uE05B THAT\'S YOUR TEAM-MATE!', '#4fc3ff'); }
      sfx('sd_thunk', at, 0.7); if (!hit) { const m = projMesh(G, 'bolt'); m.position.copy(at); if (m.userData.round) m.position.addScaledVector(_v.copy(pr.v).normalize(), 0.05); m.lookAt(_v.copy(m.position).sub(pr.v)); this.grp.add(m); (this.stuck || (this.stuck = [])).push({ m, t: 0 }); if (this.stuck.length > 12) this.grp.remove(this.stuck.shift().m); } return; }      // (the real bolt 5 cm in, nose first)
    // a grenade or a rocket goes off (sndblast.js): everyone's game shows it where theirs landed (on someone: right on
    // them; a wall or the floor: just off it); what it does is the host's word (its own and its bots': worked out right
    // here; a guest's own: theirs says where it went off, sdBlast, and the host checks it)
    const kind = blastKind(G); if (!kind) return; const o = hit ? hit.point.clone() : at.clone();
    if (!hit) { if (n) o.addScaledVector(n, 0.15); else if (pr.v && pr.v.lengthSq() > 1e-6) o.addScaledVector(_v.copy(pr.v).normalize(), -0.15); }
    this.blastFx(o, kind, hit ? null : n);
    const O = this.F.get(pr.owner); if (this.host && (mine || (O && O.bot))) this.hostBlastAt(pr.owner, o, G, kind); else if (mine) this.ask('sdBlast', { a: [r2(o.x), r2(o.y), r2(o.z)], g: G.i });
  },
  stuckTick(dt) { if (!this.stuck) return; this.stuck = this.stuck.filter(s2 => { s2.t += dt; if (s2.t > 6) { this.grp.remove(s2.m); return false; } return true; }); },
  // someone else's egg or chip (or a bot's): just to see (their own game does the damage)
  remoteProj(id, m) { const G = GUNS[Number(m.g)], f = this.F.get(id); if (!G || !G.proj || !f || !f.alive) return; const a = new THREE.Vector3(...m.a), v = new THREE.Vector3(...m.v); if (v.length() > 200) return; this.addProj(G, a, v, id); this.flash(a, G, v.clone().normalize()); this.shotSnd(G, a, id); f.shotT = this.clock; this.kick[id] = 1; },
  // how wide the shots go right now: the gun's own, aimed or not, how much it's bloomed, and moving
  spreadNow(G = this.curG()) {
    const P = this.g.player, k = smooth(this.my.adsK), moving = P.flatMove ? Math.hypot(P.flatMove.x, P.flatMove.z) > 0.2 : false;
    let s = G.spread + (G.ads - G.spread) * k + this.my.bloom; if (moving) s += G.spread * 0.7 * (1 - k * 0.6); if (this.my.crouch) s *= 0.7; if (P.sprint) s *= 2.5;
    return s * (this.g.renderer.xr.isPresenting ? 0.8 : 1);
  },
  // a shot down a line: the walls it meets (a thin one it can go through), and the first enemy before the wall that
  // stops it. { hit: { id, t, point, z (0 body, 1 head, 2 legs), mate }, end, holes, glass (a window it hit) }
  trace(o, d, range, G, by = this.me) {
    const W = this.hitsAlong(o, d, range, true);
    if (d.y < -0.02) { const tf = (o.y - this.floor(o.x, o.z)) / -d.y; if (tf > 0 && tf < range) { W.push([tf, 1e9, new THREE.Vector3(0, 1, 0), -1]); W.sort((a, b) => a[0] - b[0]); } }
    const first = W[0], lim = first ? first[0] : range;
    // (team-mates are in the way too: a shot stops at them and does nothing)
    const me = this.F.get(by); let best = null; const tmp = {}, a = new THREE.Vector3(), b = new THREE.Vector3(), h = new THREE.Vector3();
    if (me) for (const [id, f] of this.F) { if (id === by || !f.alive) continue; if (!this.headOf(id, h)) continue; const mate = f.team === me.team;
      const fl = this.floor(h.x, h.z); h.y = Math.max(h.y, fl + 1.2); const hipY = fl + 0.95;
      const test = (t, z) => { if (t >= lim || (best && t >= best.t - (z === 1 ? 0.05 : 0))) return; best = { id, t, z, mate }; };
      a.set(h.x, h.y - 0.05, h.z); raySeg(o, d, a, a, tmp); if (tmp.d2 < 0.17 * 0.17) test(tmp.t, 1);
      a.set(h.x, hipY, h.z); b.set(h.x, h.y - 0.3, h.z); raySeg(o, d, a, b, tmp); if (tmp.d2 < 0.27 * 0.27) test(tmp.t, 0);
      a.set(h.x, fl + 0.12, h.z); b.set(h.x, hipY, h.z); raySeg(o, d, a, b, tmp); if (tmp.d2 < 0.2 * 0.2) test(tmp.t, 2); }
    if (best) { best.point = o.clone().addScaledVector(d, best.t); best.hs = best.z === 1; }
    // where it stopped: a mark on the wall or floor, or the window it hit (which breaks)
    const hitT = best ? best.t : Infinity, at = (tt) => o.clone().addScaledVector(d, tt), holes = [];
    const glass = first && first[0] < hitT && first[3] >= 0 ? first[3] : -1;
    if (first && first[0] < hitT && glass < 0) holes.push([at(first[0]), first[2]]);
    const endT = best ? best.t : Math.max(0.2, Math.min(range, lim));
    return { hit: best, end: at(endT), holes, glass };
  },
  // (kept for the bots and the old tests: just the hit)
  castShot(o, d, range) { return this.trace(o, d, range, this.curG()).hit; },
  // phones and headsets: a little help, a near miss on someone close to the crosshair still counts (as a body shot)
  assistShot(ray, range) {
    const me = this.mine(); let best = null; const h = new THREE.Vector3();
    for (const [id, f] of this.F) { if (id === this.me || !f.alive || f.team === me.team || !this.headOf(id, h)) continue; h.y -= 0.45; const d = h.clone().sub(ray.origin), L = d.length(); if (L > range || L < 0.5) continue;
      const ang = d.normalize().angleTo(ray.direction); if (ang > 0.05 * Math.max(0.6, Math.min(1.5, 8 / L))) continue; if (!this.canSee(ray.origin, h)) continue; if (!best || ang < best.ang) best = { id, t: L, z: 0, hs: false, ang, point: h.clone() }; }
    return best;
  },
  // THE BANG: every shot its own (the owner: "I need a sound to happen for each individual shot or it just blends into
  // one"). Real recordings (assets/sfx/CREDITS.md): yours is the close-up crack with the body and the open-air tail under it;
  // anyone else's is the same gun heard from further off (its own recording), duller the further away (a low-pass) and
  // quieter (the panner). Each wanders a little in pitch and loudness, and a new shot pulls the last one's tail down
  // (choke), so a fast gun is a run of shots, not a wash
  shotSnd(G, at, id) {
    if (!at) return sfx(G.sfx, null, 0.85, null, { vv: 0.18, choke: 'me' });
    const h = this.g.player && this.g.player.head, d = h ? Math.hypot(at.x - h.x, at.y - h.y, at.z - h.z) : 10;
    // (and through the walls between you: each one takes the crack off it, so a fight in the next room sounds like it)
    const w = h ? this.wallsTo(h, at) : 0, lp = d < 8 && !w ? 0 : 16000 / (1 + Math.max(0, d - 8) / 7) * [1, 0.3, 0.13, 0.07][w];
    return sfx(G.sfx, at, 0.8 * [1, 0.8, 0.62, 0.5][w], G.sfx + '_far', { vv: 0.2, lp, choke: 'p' + id });
  },
  // how many walls are between two points (0 to 3). A thing lower than your shoulder or so isn't one: sound goes over it
  wallsTo(a, b) {
    const d = _v.copy(b).sub(a), L = d.length(); if (L < 1) return 0; let n = 0, end = -1;
    for (const e of this.hitsAlong(a, d.divideScalar(L).clone(), L - 0.3, false)) { const y = a.y + (b.y - a.y) * (e[0] / L); if (y < this.floor(a.x, a.z) + 1) continue; if (e[0] > end + 0.5) n++; end = Math.max(end, e[1]); }
    return Math.min(3, n);
  },
  // an enemy's shot going past your head: the snap of it, on the side it went by
  passBy(f, a, b) {
    const me = this.mine(), h = this.g.player.head; if (!me || !me.alive || !f || f.team === me.team || this.g.renderer.xr.isPresenting) return;
    const d = _v.copy(b).sub(a), L = d.length(); if (L < 3) return; d.divideScalar(L); const t = (h.x - a.x) * d.x + (h.y - a.y) * d.y + (h.z - a.z) * d.z; if (t < 2.5 || t > L - 0.15) return;
    const p = a.clone().addScaledVector(d, t), far = p.distanceTo(h); if (far < 1.7) sfx('sd_snap', p, 0.8 * (1 - far / 2.2));
  },
  aimRay(sx, sy) {
    const P = this.g.player, ray = new THREE.Ray();
    if (this.g.renderer.xr.isPresenting) { const h = (P.hands || []).find(h => h.source && h.handedness === 'right' && h.ctrl) || (P.hands || []).find(h => h.ctrl); if (!h) return null;
      // (along the gun: with both hands on it, that's where it's pointing)
      if (this.vrGun && this.vrGun.parent) { this.vrGun.updateMatrixWorld(true); this.vrGun.getWorldPosition(ray.origin); this.vrGun.getWorldQuaternion(_q); }
      else { h.ctrl.getWorldPosition(ray.origin); h.ctrl.getWorldQuaternion(_q); }
      ray.direction.set(0, 0, -1).applyQuaternion(_q); return ray; }
    const cam = this.g.camera, rc = _aimRc, cvr = sx == null && sy == null ? null : this.g.renderer.domElement.getBoundingClientRect();      // (the canvas is only measured for a point off the middle: measuring it laid the page out every frame)
    const nx = !cvr || sx == null ? 0 : ((sx - cvr.left) / cvr.width) * 2 - 1, ny = !cvr || sy == null ? 0 : -((sy - cvr.top) / cvr.height) * 2 + 1;
    cam.updateMatrixWorld(); _aimXY.set(nx, ny); rc.setFromCamera(_aimXY, cam); return ray.copy(rc.ray);
  },
  muzzle(ray) {
    const g = this.vGun && this.vGun.visible ? this.vGun : this.vrGun && this.vrGun.parent && this.vrGun.visible ? this.vrGun : null;
    if (g) { g.updateMatrixWorld(true); const w = g.localToWorld(g.userData.muzzle.clone());
      // (drawn through your arms' own lens (fparms.js): where the muzzle you see is, in the world)
      if (g === this.vGun && this.vm && this.vm.userData.fpOn) { const c = this.g.camera; c.updateMatrixWorld(); return fpApparent(c, c.worldToLocal(w)); }
      return w; }
    return ray.origin.clone().addScaledVector(ray.direction, 0.3).add({ x: 0, y: -0.12, z: 0 });
  },
  // the kick: your aim's thrown up (and a bit sideways, in the gun's own pattern), and mostly comes back once you stop
  recoil(G) {
    const P = this.g.player; this.vmKickV = (this.vmKickV || 0) + Math.min(1, G.kick * 14 + 0.25);
    if (!P.flatMode || this.g.renderer.xr.isPresenting) return;
    const pat = G.pat ? G.pat[Math.min(this.my.shotN, G.pat.length - 1)] : [0, 1], k = this.my.adsK > 0.5 ? 0.7 : 1;
    const dp = G.kick * pat[1] * k, dy = G.kickY * (pat[0] * 1.5 + (Math.random() - 0.5) * 0.8) * k;
    this.my.kp = (this.my.kp || 0) + dp; this.my.ky = (this.my.ky || 0) + dy;
  },
  // (the kick climbs over the next few pictures, most of it in the first two: thrown up in one, it was a cut, not a kick)
  kickTick(dt) {
    const my = this.my, P = this.g.player; if (!my.kp && !my.ky) return; const q = dt > 0 ? 1 - Math.exp(-dt * 36) : 0; let p = my.kp * q, y = my.ky * q; if (Math.abs(my.kp - p) + Math.abs(my.ky - y) < 1e-4) { p = my.kp; y = my.ky; }
    my.kp -= p; my.ky -= y; if (!P.flatMode || this.g.renderer.xr.isPresenting) return; P.flatPitch = clamp(P.flatPitch + p, -1.35, 1.35); P.flatYaw += y; my.rc.p += p; my.rc.y += y;
  },
  // ------------------------------------------------------------------ reloading
  doReload(quiet) {
    const G = this.curG(), cap = G.mag; if (this.my.reloadEnd || this.my.mag >= cap) return; const me = this.mine(); if (!me || !me.alive || this.my.act) return;
    if (this.my.reserve <= 0) { if (!quiet) { this.toast('NO AMMO LEFT! FIND AN AMMO BOX'); sfx('sd_empty', null, 0.8); } return; }
    if (this.clock < this.my.drawEnd) return;
    this.my.ads = false; this.my.insp = 0; this.my.burst = 0; this.my.cyc = null;
    if (G.rtype === 'shell') { const n = Math.min(cap - this.my.mag, this.my.reserve); this.my.rl = { k: 'shell', t0: this.clock, pre: 0.35, per: G.reload, n, done: 0 }; this.my.rl.T = this.my.rl.pre + n * this.my.rl.per + 0.3; }
    else this.my.rl = { k: G.rtype, t0: this.clock, T: G.reload, ev: 0 };
    this.my.reloadEnd = this.clock + this.my.rl.T; this.my.reloadLen = this.my.rl.T; this.net.send({ t: 'sdAct', k: 'reload', on: 1 }); this.updateSpeed();
    // (the gun's own recorded reload runs the length of the reload; it stands in for the staged clicks below, except a
    // shotgun's, which goes in shell by shell)
    // (a recording shorter than the reload is started late so it ends with it; the magazine's coming out clicks in the gap)
    const snd = sfx(`sd_rl_${G.id}`, null, 0.85, null, { endIn: G.rtype === 'shell' ? 0 : this.my.rl.T }); if (snd) { this.my.rl.snd = snd; if (snd.startDelay > 0.25) sfx('sd_magout', null, 0.6); } track('sdReloads');
  },
  cancelReload() { if (!this.my.rl && !this.my.reloadEnd) return; if (this.my.rl && this.my.rl.snd) try { this.my.rl.snd.stop(); } catch (e) {} this.my.rl = null; this.my.reloadEnd = 0; this.updateSpeed(); },
  reloadTick() {
    const rl = this.my.rl; if (!rl) { this.my.reloadEnd = 0; return; } const G = this.curG(), t = this.clock, f = (t - rl.t0) / rl.T, cap = G.mag;
    if (rl.k === 'shell') {      // (one tin at a time: each one counts as it goes in; fire to stop)
      while (rl.done < rl.n && t >= rl.t0 + rl.pre + (rl.done + 0.75) * rl.per) { if (this.my.reserve <= 0 || this.my.mag >= cap) { rl.n = rl.done; break; } this.my.mag++; this.my.reserve--; rl.done++; sfx('sd_shell', null, 0.75, 'sd_shell_' + G.id); }
      if (t >= rl.t0 + rl.pre + rl.n * rl.per && !rl.pumped) { rl.pumped = true; sfx('sd_pump', null, 0.8, 'sd_pump_' + G.id); }
      if (t >= rl.t0 + rl.T) { this.my.rl = null; this.my.reloadEnd = 0; this.updateSpeed(); } return; }
    // (the others: the sounds as the magazine comes out, goes in, and the gun's racked; the rounds go in at the end)
    if (rl.ev < 1 && f >= (rl.k === 'cyl' ? 0.2 : 0.62)) { rl.ev = 1; if (!rl.snd) sfx('sd_magin', null, 0.8); if (rl.k === 'cyl' && G.id === 'mustard') for (let i = 0; i < 6; i++) this.ejectCasing(G, i); }
    if (rl.ev < 2 && f >= (rl.k === 'cyl' ? 0.7 : 0.84) && rl.k !== 'box') { rl.ev = 2; if (!rl.snd) sfx(rl.k === 'bolt' ? 'sd_bolt' : 'sd_rack', null, 0.8); }
    if (t >= this.my.reloadEnd) { const n = Math.min(cap - this.my.mag, this.my.reserve); this.my.mag += n; this.my.reserve -= n; this.my.rl = null; this.my.reloadEnd = 0; this.updateSpeed(); }
  },
  // ------------------------------------------------------------------ every frame: the trigger held, the gun settling
  gunTick(dt, alive) {
    const G = this.curG(), t = this.clock, my = this.my, P = this.g.player;
    if (!alive && my.crouch) { my.crouch = false; this.updateSpeed(); }
    if (!!P.sprint !== !!this.sprintWas) { this.sprintWas = !!P.sprint; this.updateSpeed(); }      // (sprint's extra speed on and off)
    // (everyone else sees you crouch and sprint: told when it changes)
    { const st = (my.crouch ? 1 : 0) | (alive && P.sprint ? 2 : 0), was = this.stSent || 0; if (st !== was && this.inRound()) { this.stSent = st; if ((st ^ was) & 1) this.net.send({ t: 'sdAct', k: 'crouch', on: st & 1 }); if ((st ^ was) & 2) this.net.send({ t: 'sdAct', k: 'sprint', on: st & 2 ? 1 : 0 }); } }
    my.crouchK = (my.crouchK || 0) + ((my.crouch ? 1 : 0) - (my.crouchK || 0)) * Math.min(1, dt * 10);
    my.proneK = (my.proneK || 0) + ((my.act && my.act.k === 'defuse' ? 1 : 0) - (my.proneK || 0)) * Math.min(1, dt * 6);      // (defusing: down on the floor at the laptop)
    if (P.flatMode && !this.g.renderer.xr.isPresenting && (my.crouchK > 0.001 || my.proneK > 0.001 || this.camLifted)) { P.camLift = -0.5 * my.crouchK * (1 - my.proneK) - 1.18 * my.proneK; this.camLifted = my.crouchK > 0.001 || my.proneK > 0.001; }
    P.lyingDown = my.proneK > 0.3;
    if (my.reloadEnd) this.reloadTick(); else my.rl = null;
    if (my.autoRl && t >= my.autoRl) { my.autoRl = 0; this.doReload(true); }
    if (my.cyc) { const f = (t - my.cyc.t0) / my.cyc.T; if (f > 0.45 && !my.cyc.ej) { my.cyc.ej = true; sfx(my.cyc.k === 'bolt' ? 'sd_bolt' : 'sd_pump', null, 0.75, (my.cyc.k === 'bolt' ? 'sd_bolt_' : 'sd_pump_') + G.id); this.ejectCasing(G); } if (f >= 1) my.cyc = null; }
    // the gatling winds up while the trigger's held
    if (G.spin) { const was = my.spin; my.spin = my.firing && alive ? Math.min(G.spin, my.spin + dt) : Math.max(0, my.spin - dt * 2); if (my.firing && was === 0 && my.spin > 0) sfx('sd_spinup', null, 0.7); }
    if (alive && this.phase === 'live') { const mode = this.fireMode(); if (my.burst > 0) this.burstTick(); else if (my.firing && mode === 'auto' && !my.reloadEnd && t >= my.drawEnd) this.shootOnce(); }
    this.kickTick(dt);
    // the bloom settles, the spray pattern starts again, the kick comes back down
    my.bloom = Math.max(0, my.bloom - dt * Math.max(0.06, (G.bloomMax || 0.04) * 3)); if (t - my.lastShot > 0.35) my.shotN = 0;
    if (t - my.lastShot > G.rate * 1.4 + 0.04 && (Math.abs(my.rc.p) > 1e-5 || Math.abs(my.rc.y) > 1e-5)) { const k = Math.min(1, dt * 7); if (P.flatMode && !this.g.renderer.xr.isPresenting) { P.flatPitch = clamp(P.flatPitch - my.rc.p * k * 0.85, -1.35, 1.35); P.flatYaw -= my.rc.y * k * 0.85; } my.rc.p -= my.rc.p * k; my.rc.y -= my.rc.y * k; }
    // aiming: in and out (a headset: the gun's up at your eye)
    const xr = this.g.renderer.xr.isPresenting; let want = !!my.ads && alive && !my.reloadEnd && !my.act;
    if (xr) { want = false; if (alive && this.vrGun && this.vrGun.parent && this.vrGun.visible) { this.vrGun.updateMatrixWorld(true); const s = this.vrGun.localToWorld(this.vrGun.userData.sight.clone()), cam = this.g.renderer.xr.getCamera(); cam.getWorldPosition(_v); want = s.distanceTo(_v) < 0.14; } }
    const was = my.adsK; my.adsK = clamp(my.adsK + (want ? 1 : -1) * dt / (G.scope ? 0.28 : 0.17), 0, 1); if ((was > 0.5) !== (my.adsK > 0.5)) this.updateSpeed();
    if (!alive) { my.ads = false; my.firing = false; my.burst = 0; }
    for (const id in this.kick) this.kick[id] = Math.max(0, this.kick[id] - dt * 8);
  },

  // ------------------------------------------------------------------ the gun in your hands (a phone or computer)
  gunsDraw(dt, me, xr) {
    const P = this.g.player, t = this.clock, alive = !!(me && me.alive && this.inRound()), G = this.curG(), my = this.my;
    const scoped = G.scope && my.adsK > 0.85, acting = !!my.act;
    const film = this.rep.on, flatOn = alive && !xr && P.flatMode && !!P.camera && !this.pickOpen && !film;
    if (flatOn && (!this.vm || this.vm.userData.gun !== my.gun || this.vm.userData.team !== (me && me.team))) this.buildVM(me);
    if (this.vm) { this.vm.visible = flatOn && !(my.proneK > 0.3); if (flatOn) this.poseVM(dt, G, scoped, acting); }      // (hidden while you're lying at the laptop)
    this.vGun = this.vm ? this.vm.userData.g : null; if (this.vGun) this.vGun.visible = flatOn && !scoped && !acting;
    const grip = P.flatGrip; if (grip) { if (flatOn && grip.visible) { grip.visible = false; this.gripHid = true; } else if (!flatOn && this.gripHid) { grip.visible = true; this.gripHid = false; } }
    // aimed: the view zooms in (the sniper's scope right in)
    const cam = this.g.camera; if (!xr && cam) { const z = alive ? 1 + (G.zoom - 1) * smooth(my.adsK) : 1; if (z !== this.zoomNow) { if (this.fov0 == null) this.fov0 = cam.fov; cam.fov = this.fov0 * z; cam.updateProjectionMatrix(); this.zoomNow = z; } }
    my.scoped = scoped;
    // VR: on the right controller
    const h = xr ? (P.hands || []).find(h => h.source && h.handedness === 'right' && h.ctrl) : null, vrOn = alive && !!h && !acting;
    if (vrOn && (!this.vrGun || this.vrGun.userData.gun !== my.gun)) { if (this.vrGun && this.vrGun.parent) this.vrGun.parent.remove(this.vrGun); this.vrGun = newGun(my.gun, myCamo(my.gun)); this.vrGun.userData.fp = true; this.vrGun.add(this.mkFlash()); }
    if (this.vrGun) { if (vrOn && this.vrGun.parent !== h.ctrl) h.ctrl.add(this.vrGun); if (!vrOn && this.vrGun.parent) this.vrGun.parent.remove(this.vrGun); this.vrGun.visible = vrOn;
      if (vrOn) this.poseVR(dt, G, h); }
    this.othersGuns(film ? dt * this.rep.k : dt, film);
  },
  // your hands and the gun: built for this gun, your skin and your team's sleeves
  buildVM(me) {
    const P = this.g.player; if (this.vm && this.vm.parent) this.vm.parent.remove(this.vm);
    const vm = new THREE.Group(); vm.name = 'sd view model'; const g = newGun(this.my.gun, myCamo(this.my.gun)); g.userData.own = true; holdBig([this.my.gun, ...Object.values(this.my.slots).map(x => x && x.g).filter(Boolean)]); const ch = SQUAD[this.net.char || 'ronnie'], skin = (ch && ch.look && ch.look.skin) || 0xf1c3a5, hg = handGeos(skin, SLEEVE[me ? me.team : 'R'] || 0xff5a3d);
    const rH = new THREE.Mesh(hg.r, vcLambert), lH = new THREE.Mesh(hg.l, vcLambert), lHold = new THREE.Group(); rH.name = 'right hand'; lH.name = 'left hand'; rH.userData.fpSkip = lH.userData.fpSkip = true;      /* (never in your own arms' view: fparms.js fpify) */ g.add(rH); g.add(lHold); lHold.add(lH);
    const shell = new THREE.Mesh(beanShellGeo(), vcPhong); shell.visible = false; shell.position.set(0.0, 0.0, -0.03); lHold.add(shell);
    // (a launcher's rocket or a crossbow's bolt in the hand that loads it, not a shotgun shell: the gun's own one, its
    // 'mag' part, set in the hand so that it's where it rests on the gun as the hand gets to the gun (weapons/anim.js:
    // the hand rises to 2cm over magAt), where the gun's own takes over)
    const GG = GUN[this.my.gun], PM = g.userData.parts && g.userData.parts.mag, gM = g.userData.model; let heldMag = null;
    if (PM && GG && GG.rtype === 'shell' && GG.id !== 'beans' && gM && gM.magAt) { const rp = (g.userData.rest && g.userData.rest.mag) || PM.position;
      heldMag = PM.clone(true); heldMag.visible = false; heldMag.rotation.set(0, 0, 0); heldMag.position.set(rp.x - gM.magAt.x - 0.01, rp.y - gM.magAt.y - 0.02, rp.z - gM.magAt.z - 0.02); lHold.add(heldMag);
      // (its middle and half its height, its own frame: your own hand holds it there, from under it: fpHands)
      const bb = new THREE.Box3(), mI = new THREE.Matrix4(); heldMag.updateMatrixWorld(true); mI.copy(heldMag.matrixWorld).invert();
      heldMag.traverse(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(mI, o.matrixWorld))); } });
      heldMag.userData.base = heldMag.position.clone(); heldMag.userData.mid = bb.isEmpty() ? new THREE.Vector3() : bb.getCenter(new THREE.Vector3()); heldMag.userData.ry = bb.isEmpty() ? 0.02 : (bb.max.y - bb.min.y) / 2; }
    const fl = this.mkFlash(); g.add(fl);
    // (planting and defusing: the bomb, or the pliers, in your hands instead)
    if (!pliers) pliers = pliersGeo();
    const actG = new THREE.Group(), bomb = this.gg ? new THREE.Group() : itemMesh('bomb', 0), pl = new THREE.Mesh(pliers, vcPhong), aH = new THREE.Mesh(hg.r, vcLambert); aH.userData.fpSkip = true; actG.add(bomb); actG.add(pl); actG.add(aH); actG.visible = false;
    { const wf = this.bombMesh && this.bombMesh.children.find(o => o.isMesh && this.face && o.material.map === this.face.tex); if (wf) { const fm = new THREE.Mesh(wf.geometry, wf.material); fm.position.set(BOMB_PTS.face[0], BOMB_PTS.face[1], BOMB_PTS.face[2] + 0.002); bomb.add(fm); } }      // (its screen: the seconds' picture, the same as the world's)
    vm.add(g); vm.add(actG); vm.traverse(o => { o.frustumCulled = false; o.renderOrder = 5; });
    // (your own character's arms and hands hold it instead: fparms.js. The gun's drawn through their lens, at its real size)
    // (once they're built: the old hands until then)
    const fpWant = !FP_OFF && !!fpArms.use(this.net.char || 'ronnie');
    vm.userData = { gun: this.my.gun, team: me ? me.team : null, g, rH, lH, lHold, shell, heldMag, flash: fl, actG, bomb, pl, aH, sway: new THREE.Vector2(), swayV: new THREE.Vector2(), bob: 0, kick: 0, fpWant, fpOn: false };
    vm.userData.fp = true; P.camera.add(vm); this.vm = vm;      // (fp: first-person, hidden while you watch your own emote: main.js fpHide)
    this.fpSwitch();
  },
  // (this gun's grips fitted: if not, first in the queue)
  fpReady() { const q = fpGrips(this.my.gun, fpArms.under), ok = fpArms.fitted('R', q.R) && (!q.L || fpArms.fitted('L', q.L)); if (!ok) fpArms.prefit([{ S: 'R', grip: q.R }, q.L && { S: 'L', grip: q.L }], true); return ok; },
  // every gun's grips fitted in the background once your arms are built (yours first): never a stutter picking one up. A gun
  // at a time, each once it's been made (js/gunsahead.js), with a breath in between: all thirteen were built here in one go, as PLAY was tapped
  // (every hold it'll ask for: THE BOMB's, every gun's: the files the game comes with are made from this, tools/hands/fpfits.mjs)
  fpHolds(ids = GUNS.map(g => g.id)) { const L = this.gg ? [] : [{ S: 'L', grip: bombGrip() }]; for (const id of ids) { const q = fpGrips(id, fpArms.under); L.push({ S: 'R', grip: q.R }); if (q.L) L.push({ S: 'L', grip: q.L }); } return L; },
  fpPrefit(ids = [this.my.gun, ...firstGuns(), ...GUNS.map(g => g.id)]) { if (FP_OFF) return; fpArms.hush = () => !this.disposed && this.phase === 'live';      // (none worked out in the middle of a round: js/fparms.js pump)
    if (!this.gg) fpArms.prefit([{ S: 'L', grip: bombGrip() }]);
    // (and every gun's shaders through the arms' lens, the real guns' as well as the food ones: switching is never a stutter)
    const bx = new THREE.BoxGeometry(0.01, 0.01, 0.01); bx.setAttribute('color', new THREE.Float32BufferAttribute(new Array(bx.attributes.position.count * 3).fill(1), 3)); fpArms.warmFor(new THREE.Mesh(bx, wpnMaterial())); fpArms.warmFor(weaponWarmProbe());      // (and a rebuilt gun's, jointed)
    if (this.vm) fpArms.warmFor(this.vm);
    // (and THE BOMB's screen, as it's drawn in your hands planting it: its seconds' picture through the arms' lens)
    const wf = this.bombMesh && this.face && this.bombMesh.children.find(o => o.isMesh && o.material.map === this.face.tex); if (wf) fpArms.warmFor(wf);
    (async () => { for (const id of new Set(ids)) { await gunReady(id); await new Promise(r => setTimeout(r, 30)); if (this.disposed) return; const q = fpGrips(id, fpArms.under); fpArms.prefit([{ S: 'R', grip: q.R }, q.L && { S: 'L', grip: q.L }]); fpArms.warmFor(newGun(id)); } })().catch((e) => console.warn('snd arms', e)); },
  // someone's camo on the gun they've just got out (said with it: sdGun c), on the one in their hands if it's there already
  gunCamo(id, g, c) { const f = this.F.get(id); if (!f) return; (f.camo || (f.camo = {}))[g] = c; const gm = this.rGuns && this.rGuns.get(id); if (gm && gm.userData.gun === g) wearCamo(gm, c); },
  // your own arms take over the view model once they're built (fparms.js): the gun's drawn through their lens
  fpSwitch() {
    const U = this.vm && this.vm.userData; if (!U || !U.fpWant || U.fpOn || !fpArms.ok || !this.fpReady()) return;
    if (!fpArms.warmFor(this.vm)) return;      // (its shaders built first, in the background)
    fpify(this.vm); U.g.userData.lens = fpMat; U.rH.visible = U.lH.visible = U.aH.visible = false; U.fpOn = true; U.dropKey = null;
  },
  mkFlash() { if (!flashMat) { flashMat = new THREE.MeshBasicMaterial({ map: flashTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, color: 0xffd890 }); fGeo = flashGeo(); }
    const m = new THREE.Mesh(fGeo, flashMat); m.name = 'flash'; m.visible = false; m.frustumCulled = false; m.renderOrder = 6; return m; },
  vmFlash() { const f = (this.vm && this.vm.visible && this.vm.userData.flash) || (this.vrGun && this.vrGun.visible && this.vrGun.getObjectByName('flash')); if (!f) return; this.flashT = this.clock; },
  // where everything is on the gun this frame: the magazine, the moving part, the spinning barrels (and for the view
  // model: where your other hand is, the gun's tilt for a reload). Shared by the view model, the headset and everyone
  // else's. The gun's own animation (js/weapons/anim.js): it also moves the gun's hand_L node
  poseParts(gun, G, st) { return poseGun(gun, G, st, this.clock); },
  poseVM(dt, G, scoped, acting) {
    if (this.vm.userData.fpWant) { fpArms.use(this.net.char || 'ronnie'); if (!this.vm.userData.fpOn) this.fpSwitch(); }      // (your arms: whoever you are now)
    const U = this.vm.userData, g = U.g, t = this.clock, my = this.my, P = this.g.player, M = g.userData.model, cam = this.g.camera;
    const V = window.__vm || {}, asp = cam.aspect || 1, por = asp < 1, fpOn = U.fpOn, L = fpOn ? fpLens(cam) : null, sc = fpOn ? 1 : V.sc || (por ? 0.62 : 0.72), k = smooth(my.adsK);
    // the hip spot (bottom right, sized to the screen, its stock just in front of the lens, turned in a little so you see
    // its side) and the aimed one (the sight on your eye line)
    // (in your own hands, fparms.js: through their lens, at its real size: the sight a little right of and below the
    // middle at a forearm's reach, the stock back by your shoulder; aimed, a pistol out at arm's length, a long gun's
    // sight a hand's width from your eye)
    const gq = fpOn ? fpGrips(my.gun, fpArms.under) : null, tv = fpOn ? Math.tan(THREE.MathUtils.degToRad(L.fov) / 2) : 0, th = tv * asp;
    // (in your own hands a pistol or a machine pistol is turned in further and canted, so you see its side, not just the
    // back of its slide; a long gun's barrel points at the middle, tipped down off the crosshair: fpHip)
    const pis = fpOn && M.muzzle.z > -0.25, hu = V.hu ?? (por ? (pis ? 0.7 : 0.66) : pis || !fpOn ? 0.72 : 0.68), hv = V.hv ?? (por ? (pis ? 0.64 : 0.68) : 0.72);
    const hry = V.ry ?? (fpOn ? (pis ? (por ? 0.45 : 0.25) : por ? 0.12 : 0.05) : 0.1), hrz = V.rz ?? (pis ? (por ? -0.15 : -0.1) : -0.06);
    // (as far out as that, or as far as your arms reach: a long gun's front further out than your other hand reaches is
    // brought in along the same line, so it's where it was on the screen, a little bigger)
    // (a scope's eye end well behind the grip (the sniper's, the crossbow's: 13cm): at the hip the gun's placed by the
    // spot over its grip instead, as every other gun is, so it's held as far out and as low. Placed by the eye end it
    // came up by your shoulder, 25cm from your eye, the right forearm wrung round 95-135 degrees, the wrist at its limit)
    const hs = fpOn && M.sight.z > 0.05 ? _hs.set(M.sight.x, M.sight.y, 0) : M.sight, MH = hs === M.sight ? M : Object.assign(Object.create(M), { sight: hs });
    const hip = fpOn ? this.fpHip(U, g, gq, MH, 0.55, (hu - 0.5) * 2 * th, -(hv - 0.5) * 2 * tv, V.rx ?? (gq.long ? -0.03 : 0.02), hry, hrz, tv, th) : null, hd = fpOn ? (V.hd ?? hip.d) : 0;
    const hx = fpOn ? (hu - 0.5) * 2 * th * hd - hs.x : V.hx ?? (por ? 0.07 : 0.12), hy = fpOn ? -(hv - 0.5) * 2 * tv * hd - hs.y : V.hy ?? (por ? -0.15 : -0.13);
    const hz = fpOn ? -hd - hs.z : (V.hz ?? (por ? -0.2 : -0.2)) - Math.max(0, M.rear) * sc;
    // (aimed, the gun's tipped up a touch round its sight, so the stock drops away under your chin)
    const arx = V.arx ?? (G.scope ? 0.1 : 0), so = _w.copy(M.sight).multiplyScalar(sc).applyEuler(_e.set(arx, 0, 0)), ax = -so.x, az = -(G.scope ? (fpOn ? 0.12 : 0.3) : V.az ?? (fpOn ? ((OPTIC[my.gun] || [])[2] || (gq.long ? 0.2 : 0.42)) : 0.1)) - so.z;
    // (aimed, in your own hands the sight's on your eye line: open sights line up on what you're aiming at, and a red dot
    // or a prism sight is looked through (fparms.js fpHole: nothing of the gun is drawn inside its tube). The old floating
    // hands' gun sits lower instead, worked out once per gun from its own shape: nothing of it in the middle)
    const tz = fpOn ? tv : Math.tan(THREE.MathUtils.degToRad((this.fov0 || cam.fov) * (1 + (G.zoom - 1))) / 2), dk = my.gun + '|' + sc + '|' + arx + '|' + tz.toFixed(3); if (!fpOn && U.dropKey !== dk) { U.dropKey = dk; let need = -Infinity; const e = new THREE.Euler(arx, 0, 0), w = new THREE.Vector3(), y0 = -so.y;
      for (const m of Object.values(g.userData.parts || {})) { const pa = m && m.geometry && m.geometry.attributes.position; if (!pa || !pa.array) continue;
        const I = m.geometry.index, n = I ? I.count : pa.count, tv = [0, 0, 0, 0, 0, 0, 0, 0, 0];      // (each triangle: one that reaches across the middle counts, even if no corner's in it)
        for (let t = 0; t + 2 < n; t += 3) { let x0 = Infinity, x1 = -Infinity, ok = true;
          for (let k = 0; k < 3; k++) { const i = I ? I.getX(t + k) : t + k; w.set(pa.getX(i) + m.position.x, pa.getY(i) + m.position.y, pa.getZ(i) + m.position.z).multiplyScalar(sc).applyEuler(e); const D = -(az + w.z); if (D < Math.max(0.03, cam.near)) { ok = false; break; } const sx = (ax + w.x) / D; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); tv[k * 3] = w.y; tv[k * 3 + 1] = D; }
          if (!ok) continue; for (let k = 0; k < 3; k++) need = Math.max(need, y0 + tv[k * 3] + 0.5 * tz * tv[k * 3 + 1]); } }      // (all of it in the bottom quarter of the view: its top under half-way down the lower half)
      U.drop = Math.max(0, need); }
    const ay = -so.y - (G.scope ? 0 : V.drop ?? (fpOn ? POST[my.gun] || 0 : U.drop || 0));
    // sway: the gun trails behind as you look round, then settles (a critically damped spring after how fast you're
    // turning: no wobble, the same at any frame rate); it breathes; and walking, it rides the same steps as your view
    // (player.js viewBob: one rhythm), your arms taking a little of each step's rise and fall
    const yaw = P.flatYaw, pitch = P.flatPitch, dy = this.vmYaw == null ? 0 : yaw - this.vmYaw, dp = this.vmPitch == null ? 0 : pitch - this.vmPitch; this.vmYaw = yaw; this.vmPitch = pitch;
    const sw = U.sway, sv = U.swayV, lag = 1 - k * 0.8, idt = dt > 1e-4 ? 1 / dt : 0, sk = 16, se = Math.exp(-sk * dt);
    for (const c of ['x', 'y']) { const tg = -clamp((c === 'x' ? dy : dp) * idt, -6, 6) * 0.006 * lag, d = sw[c] - tg, cc = sv[c] + sk * d; sw[c] = tg + (d + cc * dt) * se; sv[c] = (sv[c] - sk * cc * dt) * se; }
    const mv = P.flatMove ? Math.min(1, Math.hypot(P.flatMove.x, P.flatMove.z)) : 0, bk = 1 - k * 0.85;
    const br = Math.sin(t * 1.7) * 0.0022 * (1 - k * 0.8), bx = -(P.bobX || 0) * 0.5 * bk, by = -(P.bobY || 0) * 0.45 * bk;
    // the kick: shoved back into your shoulder, the muzzle rising just after it, then both settling (two springs with no
    // wobble in them; a heavy gun's slower than a light one's). kz: how far back, kr: how far up, ks: a little roll
    const kw = 34 - clamp(G.kick * 190, 0, 14), kin = this.vmKickV || 0; this.vmKickV = 0; const KS = U.ks || (U.ks = { x: 0, v: 0, r: 0, w: 0, s: 1 });
    if (kin) { KS.v += kin * kw * 2.5; KS.w += kin * kw * 0.72 * 2.5; KS.s = -KS.s * (0.6 + Math.random() * 0.4) || 1; if (Math.abs(KS.s) < 0.4) KS.s = Math.sign(KS.s) * 0.8; }
    for (const [x, v, w] of [['x', 'v', kw], ['r', 'w', kw * 0.72]]) { const e = Math.exp(-w * dt), c = KS[v] + w * KS[x]; KS[x] = (KS[x] + c * dt) * e; KS[v] = (KS[v] - w * c * dt) * e; KS[x] = Math.min(KS[x], 1.5); }
    U.kick = KS.x; const kz = KS.x * (0.024 + G.kick * 0.55) * (1 - k * 0.45), kr = KS.r * (0.05 + G.kick * 2.4) * (1 - k * 0.6), ks = KS.r * KS.s * (0.02 + G.kick * 0.5) * (1 - k * 0.7);
    // getting it out, the reload's tilt, the inspect, a plant or defuse (the gun's put away)
    const draw = my.drawEnd > t ? smooth((my.drawEnd - t) / Math.max(0.1, G.draw)) : 0;
    const st = { rl: my.rl, cyc: my.cyc, lastShot: my.lastShot, mag: my.mag, trig: my.firing, ads: my.adsK, mode: this.fireMode(), spinK: G.spin ? my.spin / G.spin * dt * 60 : 0 };
    const pp = this.poseParts(g, G, st);
    const ins = my.insp ? clamp((t - my.insp) / 2.6, 0, 1) : 0; if (ins >= 1) my.insp = 0; const iy = bump(ins, 0, 1), ir = Math.sin(ins * Math.PI * 2) * bump(ins, 0, 1);
    const run = P.sprint && mv > 0.2 ? 1 : 0; this.vmRun = (this.vmRun || 0) + (run - (this.vmRun || 0)) * (1 - Math.exp(-dt * 8));
    const put = acting ? 1 : 0; this.vmPut = (this.vmPut || 0) + (put - (this.vmPut || 0)) * (1 - Math.exp(-dt * 8));
    g.position.set(hx + (ax - hx) * k + bx + sw.x * 0.5 - iy * 0.06, hy + (ay - hy) * k + by + br + sw.y * 0.5 - draw * 0.22 - pp.tilt * 0.02 + pp.lift * 0.02 - this.vmPut * 0.35, hz + (az - hz) * k + kz + iy * 0.03);
    g.rotation.set(kr - draw * 0.9 + pp.tilt * 0.3 + pp.lift + sw.y * 1.2 + iy * 0.15 + (fpOn ? hip.rx : V.rx ?? 0.02) * (1 - k) + arx * k - this.vmRun * 0.55, hry * (1 - k) + sw.x * 1.5 + iy * 1.1 + this.vmRun * 0.5, pp.roll * 0.8 + pp.tilt * 0.25 + ir * 0.45 - sw.x * 0.6 + ks + hrz * (1 - k), 'XYZ');
    g.scale.setScalar(sc); g.visible = !scoped && this.vmPut < 0.95;
    // (a round that goes in out of your other hand's reach (a launcher's rocket, into its muzzle): the gun's brought back
    // off your shoulder and turned towards that hand while it's loaded, as far as it needs. Worked out as the reload
    // starts, from where the gun is then)
    // (GUN GAME's bat: the swing, your arm going with it)
    if (my.sw) { const W = swingAt(clamp((t - my.sw.t0) / my.sw.T, 0, 1)), u = fpOn ? 1 : 0.6; g.position.x += W.x * 1.3 * u; g.position.y += W.y * u; g.position.z += W.z * u; g.rotation.x += W.rx; g.rotation.y += W.ry; g.rotation.z += W.rz; }
    const rl = my.rl; if (fpOn && gq && rl && rl.k === 'shell' && rl.fpS == null) rl.fpS = this.fpLoadPull(g, M, gq, k);
    const ps = fpOn && rl && rl.fpS > 0 ? rl.fpS * smooth(pp.tilt) : 0; if (ps > 0) { g.position.x += 0.02 * ps; g.position.z += 0.38 * ps; g.rotation.x -= 0.05 * ps; g.rotation.y += 0.15 * ps; }
    // (through the sight: the open middle of its tube, wherever the gun's swaying or kicking to, as soon as it's near your
    // eye; sndui.js draws its glass and dot there)
    { const O = fpOn && !G.scope ? OPTIC[my.gun] : null, on = O && k > 0.55 && g.visible; if (on) { _w.copy(M.sight); _w.z += O[1]; _w.applyEuler(g.rotation).add(g.position); const D = -_w.z; fpHole.value.set(_w.x / D, _w.y / D, D > 0.03 ? O[0] / D * clamp((k - 0.55) * 4, 0, 1) : 0); } else fpHole.value.z = 0;
      this.holePx = on && fpHole.value.z > 0 ? [fpHole.value.x / tv, fpHole.value.y / tv, fpHole.value.z / tv] : null; }
    // the other hand: on the front of the gun, or doing the reload
    const hand = pp.hand || [M.fore.x, M.fore.y, M.fore.z]; U.lHold.position.lerp(_v.set(hand[0], hand[1], hand[2]), Math.min(1, dt * (pp.hand ? 22 : 12)));
    U.lH.rotation.set(pp.hand ? -0.4 : 0, 0, pp.hand ? 0.3 : 0); U.shell.visible = !!pp.shell && !U.heldMag; if (U.heldMag) U.heldMag.visible = !!pp.shell;
    // (where they sit in the old hand: your own hand moves them each frame, fparms.js carry)
    U.shell.position.set(0, 0, -0.03); U.shell.quaternion.identity(); U.shell.scale.setScalar(1); if (U.heldMag) { U.heldMag.position.copy(U.heldMag.userData.base); U.heldMag.quaternion.identity(); U.heldMag.scale.setScalar(1); }
    // the muzzle flash
    const fl = U.flash, fk = (t - (this.flashT ?? -9)) / 0.05, fs = fpFlash(G); fl.visible = fk >= 0 && fk < 1 && !scoped && fs > 0; if (fl.visible) { fl.position.copy(M.muzzle); fl.rotation.set(0, 0, Math.random() * 6); fl.scale.setScalar(fs * (1.2 - fk * 0.5)); if (k > 0.3) { fl.scale.multiplyScalar(0.7); fl.scale.z *= 0.3; }      /* (aimed: seen end on, so a star, not its length coming back at you) */ flashMat.color.setHex(G.tr || 0xffd890); }
    // planting (the bomb in your hands, going down, a finger on the keypad); defusing, you're lying at the laptop (snd.js bombTick)
    const A = U.actG; A.visible = this.vmPut > 0.05 && (my.act || this.lastAct || {}).k !== 'defuse'; if (A.visible) { const a = my.act || this.lastAct || { k: 'plant', t0: t, T: 1 }; if (my.act) this.lastAct = my.act; const pk = clamp((t - a.t0) / a.T, 0, 1), up = (1 - this.vmPut);
      A.position.set(0, -0.26 - up * 0.3, -0.42); A.rotation.set(0.5, 0, 0); A.scale.setScalar(0.9);
      U.bomb.visible = true; U.bomb.position.set(0, a.k === 'plant' ? -0.04 - pk * 0.12 : -0.16, 0); U.bomb.rotation.set(-0.4, 0, 0);      // (its screen and keypad towards you)
      U.pl.visible = a.k === 'defuse'; U.pl.position.set(0.06, 0.02, 0.18); U.pl.rotation.set(-0.9, 0, Math.sin(t * 14) * 0.25);
      U.aH.visible = !fpOn; if (a.k === 'plant') U.aH.position.set(0.02 + Math.sin(t * 7) * 0.02, 0.07 + Math.abs(Math.sin(t * 9)) * 0.03 - pk * 0.12, 0.16); else U.aH.position.set(0.07, 0.03, 0.3); U.aH.rotation.set(-1.1, 0.2, 0); }
    // (your own arms not ready for it yet: it waits under the screen and comes up in your hands, never in the stand-in ones. Only if your arms
    // can't be had at all (their files never came) does it come up in those)
    const wait = U.fpWant && !fpOn && !(fpArms.body && fpArms.body.failed); if (!fpOn) U.rH.visible = U.lH.visible = !wait; if (wait) { U.aH.visible = false; U.rise = 0; }
    if (U.rise != null && U.rise < 1) { if (!wait) U.rise = Math.min(1, U.rise + dt / 0.22); const d = (1 - smooth(U.rise)) * 0.7; g.position.y -= d; A.position.y -= d; }
    if (fpOn) this.fpHands(U, g, gq, A, k, pp, dt);
  },
  // your stance with a gun (fparms.js): the chest turned well round for a long gun (its front further out, the firing arm back along it: a straight wrist), and your body a little
  // further in front of your eyes than it really is (the gun and hands seen from further back: their real size and
  // shape, not filling the screen), less so aimed
  // how far the gun's to come back for a round to go in by the other hand: 0 (it's in reach) .. 1 (a launcher's muzzle)
  fpLoadPull(g, M, gq, k) {
    const vm = this.vm, { st, off } = this.fpStance(gq, k), sL = fpArms.shoulder('L', st, off); if (!vm || !sL || !M.magAt) return 0;
    vm.updateMatrix(); g.updateMatrix(); const p = new THREE.Vector3(M.magAt.x + 0.01, M.magAt.y + 0.02, M.magAt.z + 0.02).applyMatrix4(g.matrix).applyMatrix4(vm.matrix);
    return clamp((p.distanceTo(sL) - fpArms.reach('L') * 0.9) / 0.4, 0, 1);
  },
  fpStance(gq, k = 0) {
    // (a long gun's held up by your shoulder, its sight by your eye: your firing shoulder rises to its grip, up to 10cm,
    // and draws back 14 and in 4, as shouldering one does (fparms.js shrugOf); a pistol held in close, back 14. Till
    // 2.31.391 it stayed put, the grip crammed against it, the elbow bent double: Chloe's right forearm was wrung round
    // 135 degrees on a wide screen, her wrist bent 83 on a phone, and anyone's forearm 100 to 130 degrees. Back only 5
    // (and a pistol's not at all) once her arm was rebuilt, 2.31.413, longer above the elbow and shorter below: her
    // wrist bent 68-69 on a phone, her forearm rolled 90-130 on a wide screen)
    const s = (window.__fpst && window.__fpst[gq.long ? 1 : 0]) || (gq.long ? FP_ST_LONG : FP_ST_PIS);
    // (your body's as far forward as the lens keeps your shoulders out of the picture: an upright phone's tall lens
    // (90 degrees) would show them past 28cm, a wide screen's shorter one (58) not till ~46cm; there it comes 42cm
    // forward, so your arms hold a long gun further out, and it's smaller on the screen, as it is on a phone)
    const tv = Math.tan(THREE.MathUtils.degToRad(fpLens(this.g.camera).fov) / 2), z0 = -0.28 - 0.14 * THREE.MathUtils.clamp((1 - tv) / 0.446, 0, 1);
    const o = window.__fpsh || [0, -0.05, z0], a = [0, -0.02, -0.12]; return { st: s, off: _fpOff.set(o[0] + (a[0] - o[0]) * k, o[1] + (a[1] - o[1]) * k, o[2] + (a[2] - o[2]) * k) };
  },
  // the hip spot's distance out (along the line through the sight's spot on the screen: u, v), in both hands' reach;
  // and the gun tipped down just enough that none of it is over the crosshair (a long barrel heads for the middle of
  // the view). Worked out once per gun and screen, from its own shape
  fpHip(U, g, gq, M, d0, u, v, rx0, ry, rz, tv, th) {
    // (worked out again once your arms are loaded and the hands fitted to this gun: worked out before, with no shoulders
    // or wrists to reach from, it stayed at 55cm out, both hands 5-27cm short of the gun, till the gun was changed)
    const B = fpArms.bodies.get(fpArms.ch), rdy = (B && B.ready ? 1 : 0) + (gq.R && fpArms.fitted('R', gq.R) ? 2 : 0) + (gq.L && fpArms.fitted('L', gq.L) ? 4 : 0);
    const key = [this.my.gun, fpArms.ch, rdy, u.toFixed(3), v.toFixed(3), d0, rx0, ry, rz, tv.toFixed(3), th.toFixed(3)].join('|'); if (U.hipKey === key) return U.hip;
    let rx = rx0, d = this.fpReach(gq, M, d0, u, v, rx, ry, rz);
    for (let i = 0; i < 2; i++) { rx = rx0 - fpClear(g, M, d, u, v, rx0, ry, rz, tv, th); d = this.fpReach(gq, M, d0, u, v, rx, ry, rz); }
    U.hipKey = key; return (U.hip = { d, rx });
  },
  fpReach(gq, M, d0, u, v, rx, ry, rz) {
    const { st, off } = this.fpStance(gq), sL = fpArms.shoulder('L', st, off), sR = fpArms.shoulder('R', st, off); let d = d0;
    if (sL && sR) { const rL = fpArms.reach('L') * 0.9, rR = fpArms.reach('R') * 0.9, q = _q2.setFromEuler(_e.set(rx, ry, rz, 'XYZ')), at = new THREE.Vector3(), o = new THREE.Vector3();
      const fore = gq.long ? new THREE.Vector3(M.fore.x, M.fore.y, M.fore.z) : new THREE.Vector3(...FP_CUP);      // (a pistol: the left hand round the right)
      // (each wrist where its fitted grip puts it, within 90% of the arm's length; till fitted, the palm's middle on it)
      const wR = fpArms.wristOn('R', gq.R), wL = gq.long && gq.L ? fpArms.wristOn('L', gq.L) : null, aR = fpArms.armLen('R') * 0.9, aL = fpArms.armLen('L') * 0.9;
      const ok = (d) => { o.set(u * d - M.sight.x, v * d - M.sight.y, -d - M.sight.z);      // (the gun where poseVM puts it)
        if (wR ? at.copy(wR).applyQuaternion(q).add(o).distanceTo(sR) > aR : o.distanceTo(sR) > rR) return false;
        return wL ? at.copy(wL).applyQuaternion(q).add(o).distanceTo(sL) <= aL : at.copy(fore).applyQuaternion(q).add(o).distanceTo(sL) <= rL; };
      if (!ok(d)) { let lo = 0.16, hi = d; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } d = lo; } }
    return d;
  },
  // YOUR OWN HANDS (fparms.js): the right round the grip, the left on the front (or doing the reload), from where the gun
  // is this frame: nothing eases after it, so the arms, hands and gun are one picture. Planting: both on the bomb
  fpHands(U, g, gq, A, k, pp, dt = 1 / 60) {
    const vm = this.vm; vm.updateMatrix(); g.updateMatrix(); const gm = _m4.multiplyMatrices(vm.matrix, g.matrix), gr = _q.setFromRotationMatrix(gm);
    const cp = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(gm), cd = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(gr).normalize();
    if (A.visible && this.vmPut > 0.5) {      // (planting: a finger on the keypad, the other hand holding the bomb's side)
      A.updateMatrix(); const am = new THREE.Matrix4().multiplyMatrices(vm.matrix, A.matrix), aq = new THREE.Quaternion().setFromRotationMatrix(am);
      const b = U.bomb.position.clone().add(new THREE.Vector3(-0.13, 0.02, 0.02)).applyMatrix4(am);
      // (the first finger's tip on the keys (items.js BOMB_PTS.keys), one after another, three a second: in to touch
      // each, a centimetre off it on the way to the next; pointing into the keypad, leant the way the arm comes from.
      // Till 2.31.396 the palm went where the stand-in hand had been, and the finger pointed up under the panel)
      U.bomb.updateMatrix(); const bm = am.clone().multiply(U.bomb.matrix), bq = new THREE.Quaternion().setFromRotationMatrix(bm), KS = BOMB_PTS.keys, n = FP_TYPE.length;
      const kt = this.clock * 3, i = Math.floor(kt), ph = kt - i, kA = KS[FP_TYPE[(i + n - 1) % n]], kB = KS[FP_TYPE[i % n]], e = smooth(clamp(ph * 2, 0, 1)), lift = 0.01 * (1 - Math.sin(Math.PI * ph) ** 2);
      const tip = new THREE.Vector3(kA[0] + (kB[0] - kA[0]) * e, kA[1] + (kB[1] - kA[1]) * e, kA[2] + lift).applyMatrix4(bm), sR = fpArms.shoulder('R');
      const FL = window.__fplean || FP_LEAN, along = new THREE.Vector3(0, 0, -1).applyQuaternion(bq); if (sR) along.addScaledVector(_v.copy(tip).sub(sR).normalize(), FL[0]).normalize();
      fpArms.hold('R', { pos: tip, tip: 'index', along, palm: new THREE.Vector3(-FL[1], -1, 0).normalize(), shape: 'point', on: true });
      // (the left hand on the bomb by its own hold once that's fitted (in the bomb's frame at its drawn size: actG's own scale left out); till then at its side)
      const bg = bombGrip(), pf = fpArms.palmOn('L', bg);
      if (pf) { const dp = new THREE.Vector3(), dq = new THREE.Quaternion(), ds = new THREE.Vector3(); bm.decompose(dp, dq, ds); const bm1 = new THREE.Matrix4().compose(dp, dq, new THREE.Vector3(1, 1, 1)), R = new THREE.Matrix4().makeRotationFromQuaternion(dq);
        fpArms.hold('L', { pos: pf.pos.applyMatrix4(bm1), along: pf.along.applyMatrix4(R).normalize(), palm: pf.palm.applyMatrix4(R).normalize(), grip: bg, gw: 1 }); }
      else { if (!fpArms.fitted('L', bg)) fpArms.prefit([{ S: 'L', grip: bg }], true);
        fpArms.hold('L', { pos: b, along: new THREE.Vector3(0.2, 0, -1).applyQuaternion(aq).normalize(), palm: new THREE.Vector3(1, 0, 0).applyQuaternion(aq).normalize(), curl: 0.45, on: true }); }
      return;
    }
    if (!g.visible || !vm.visible || !this.fpReady()) return;
    fpArms.hold('R', { obj: g, grip: gq.R }); if (gq.one) { const { st, off } = this.fpStance(gq, k); fpArms.stance(st); fpArms.shift(off.x, off.y, off.z); return; }      // (one hand: the bat. The other's down by your side)
    // (the reload's hand: where the gun's own animation has it this frame (poseParts' hand). Once a rocket or a bolt is
    // in, the hand's back on the gun's front, not left in the air while the reload ends)
    const M = g.userData.model, HM = U.heldMag, back = !!(HM && pp && pp.on === 'shell' && !pp.shell), free = !!(pp && pp.hand && pp.on !== 'pump') && !back;
    const CU = !gq.long && fpArms.under ? FP_CUP_U : null;
    // (the pistol's other hand fitted: once the firing hand's fitted and has been on the grip for half a second (its
    // fingers are read where they are); till the fit's made, the posed cup)
    let cg = null;
    if (CU && fpArms.fitted('R', gq.R) && fpArms.body && fpArms.body.rag) { if (U.cupG !== g) { U.cupG = g; U.cupN = 0; } U.cupN++;
      if (U.cupN > 24 || CUPS.has(this.my.gun + ':r' + ':cup:' + fpArms.ch)) { const c = cupGrip(this.my.gun, fpArms.ch, fpArms.body.rag, g, gq);
        if (c) { if (fpArms.fitted('L', c)) cg = c; else fpArms.prefit([{ S: 'L', grip: c }], true); } } }
    const lp = pp && pp.hand && !back ? _w.set(pp.hand[0], pp.hand[1], pp.hand[2]) : _w.set(M.fore.x, M.fore.y, M.fore.z), base = gq.long ? { obj: g, grip: gq.L, soft: !!(pp && pp.tilt > 0.02) }
      : cg ? { obj: g, grip: cg }      // (fitted round the firing hand's fingers on the grip, cupGrip)
      : CU ? { pos: cp(...CU.pos), along: cd(...CU.along), palm: cd(...CU.palm), curl: CU.curl, on: true }      // (the hands made again: cupped under and round the right hand's fingers from below)
      : { pos: cp(...FP_CUP), along: cd(0.3, -0.32, -0.9), palm: cd(1, 0.3, 0.12), curl: 0.72, on: true };      // (a pistol: the left hand round the right one)
    // (the reload's hand can jump: from the gun's front to under the port for a round, from there to the next one, back to
    // the pump. Your own hand gets there in a blink instead: each jump eased out (a critically damped spring, a long way
    // a little slower), any steady move followed as it is. A jump from one spot on the gun to another (a pump started
    // again) isn't: that hand's on it)
    const J = U.fpJ || (U.fpJ = { o: new THREE.Vector3(), v: new THREE.Vector3(), last: lp.clone(), free: false, k: 0 }), jd = _v.copy(lp).sub(J.last);
    if ((free || J.free) && jd.length() > Math.max(0.03, 1.5 * dt)) { J.o.sub(jd); J.w = clamp(24 * Math.sqrt(0.16 / Math.max(0.16, J.o.length())), 14, 24); } J.last.copy(lp); J.free = free;
    if (J.o.lengthSq() + J.v.lengthSq() * 1e-3 > 1e-8) { const w = J.w || 24, e = Math.exp(-w * dt), c = _v.copy(J.v).addScaledVector(J.o, w); J.o.addScaledVector(c, dt).multiplyScalar(e); J.v.addScaledVector(c, -w * dt).multiplyScalar(e); lp.add(J.o); }
    else { J.o.set(0, 0, 0); J.v.set(0, 0, 0); }
    // (and the hand's hold turns from the gun's to the reload's (and back, once it's nearly there) over a moment as it goes)
    const it = pp && pp.shell ? (HM || U.shell) : null; J.k = clamp(J.k + (free || it || J.o.length() > 0.01 ? dt : -dt) / 0.16, 0, 1); const kf = smooth(J.k);
    const { st, off } = this.fpStance(gq, k); fpArms.stance(st); fpArms.shift(off.x, off.y, off.z);
    // (working a pump: the hand as it holds it, slid with it)
    const pump = !!(gq.long && pp && pp.on === 'pump' && pp.hand), onG = pump ? { obj: g, grip: gq.L, slide: [lp.x - M.fore.x, lp.y - M.fore.y, lp.z - M.fore.z] } : base;
    const away = kf;
    if (!(away > 0)) { fpArms.hold('L', onG); return; }
    // (a spot out of reach (a magazine fetched from under the gun): as far as the arm goes, fparms.js)
    let at = { pos: cp(lp.x, lp.y - 0.025, lp.z + 0.01), along: cd(0, 0.15, -1), palm: cd(0.1, 1, 0.1), curl: 0.55 };
    // (a round being loaded is in that hand: a shotgun's tin on the fingers; a launcher's rocket or a crossbow's bolt
    // round its middle from under it, the fingers round it and the thumb to the front. It goes where the hand gets
    // (fparms.js carry), never left in the air, then from the hand into its place as it goes in)
    // (and held so after it's gone in, as the hand goes back to the gun's front)
    let iat = null; if (HM && (it || back)) { const bs = HM.userData.base, md = HM.userData.mid, ry = HM.userData.ry || 0.02, x = lp.x + bs.x, y = lp.y + bs.y, z = lp.z + bs.z;
      at = { pos: cp(x + md.x, y + md.y - ry - 0.012, z + md.z), along: cd(0.7, 0.1, -0.7), palm: cd(0, 1, 0), curl: clamp(0.85 - ry * 8, 0.5, 0.8) };
      iat = new THREE.Matrix4().makeTranslation(x, y, z); }
    if (it) { if (!iat) iat = new THREE.Matrix4().makeTranslation(lp.x, lp.y, lp.z - 0.03);
      const rl = this.my.rl, u = rl && rl.k === 'shell' && rl.per > 0 ? ((this.clock - rl.t0 - rl.pre) % rl.per) / rl.per : 0;
      fpArms.carry('L', it, at, iat.premultiply(gm), HM ? smooth((u - 0.5) / 0.22) : 0); }
    fpArms.hold('L', away >= 1 ? at : { mix: { a: onG, b: at, k: away } });
  },
  // the headset: the gun on the right controller; the left hand on its front (holding grip) aims it with both
  poseVR(dt, G, h) {
    const gun = this.vrGun, my = this.my, U = gun.userData, M = U.model, k = this.kick[this.me] || 0, P = this.g.player;
    const st = { rl: my.rl, cyc: my.cyc, lastShot: my.lastShot, mag: my.mag, trig: my.firing, ads: my.adsK, mode: this.fireMode(), spinK: G.spin ? my.spin / G.spin * dt * 60 : 0 }, pp = this.poseParts(gun, G, st);
    gun.position.set(0, -0.03, 0.05 + k * 0.04); gun.rotation.set(k * 0.3 - pp.tilt * 0.6, 0, pp.roll * 0.8);
    const L = (P.hands || []).find(x => x.source && x.handedness === 'left' && x.ctrl), gp = L && L.source && L.source.gamepad, grip = !!(gp && gp.buttons[1] && gp.buttons[1].pressed);
    this.twoHand = false;
    if (L && grip && !my.rl) { gun.updateMatrixWorld(true); const fore = gun.localToWorld(M.fore.clone()), lp = L.ctrl.getWorldPosition(new THREE.Vector3());
      if (fore.distanceTo(lp) < (this.twoHandWas ? 0.3 : 0.16)) { const rp = h.ctrl.getWorldPosition(new THREE.Vector3()), dir = lp.clone().sub(rp); if (dir.lengthSq() > 0.01) { dir.normalize();
        h.ctrl.getWorldQuaternion(_q); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(_q); _m4.lookAt(new THREE.Vector3(), dir, up); _q2.setFromRotationMatrix(_m4);      // (the gun's -z along the line from your right hand to your left)
        gun.quaternion.copy(_q.invert().multiply(_q2)); gun.rotateX(k * 0.2); this.twoHand = true; } } }
    this.twoHandWas = this.twoHand;
    const fl = gun.getObjectByName('flash'), fk = (this.clock - (this.flashT ?? -9)) / 0.05; if (fl) { const fs = fpFlash(G); fl.visible = fk >= 0 && fk < 1 && fs > 0; if (fl.visible) { fl.position.copy(M.muzzle); fl.rotation.set(0, 0, Math.random() * 6); fl.scale.setScalar(fs); } }
  },
  // everyone else's: in their right hand, pointing where they look (the magazine dropping when they reload)
  // everyone else's: held properly for the kind of gun, both hands on it (the character's arms reach for its grip and
  // its front: main.js SquadPuppet.gunHold). A rifle (SMG, rifle, sniper, launcher, crossbow, flamer, shotgun) up at the
  // shoulder, the other hand on the foregrip (the shotgun's on the pump, moving with it); a pistol in both hands out in
  // front (the revolver in one, a flourish); the gatling low at the hip, braced. Reloading, the other hand's on the magazine
  // (film: the winning kill again, its cast in their places, you with them: sndreplay.js)
  othersGuns(dt, film) {
    const live = new Set(), h = new THREE.Vector3();
    if (this.inRound()) for (const [id, f] of film ? film.cast : this.F) { if ((id === this.me && !film) || !f.alive) continue; const av = film ? f.av : this.avatar(id); if (!av || !av.handPos || av.down > 0) continue;
      let q = null; if (film) q = av.lookQ ? _q.copy(av.lookQ) : null; else if (f.bot) { const bp = this.host && this.bots && this.bots.get(id) ? this.bots.get(id) : this.botPose.get(id); if (bp) { _e.set(bp.pitch || 0, bp.yaw, 0, 'YXZ'); q = _q.setFromEuler(_e); } }
      else { const np = this.net.players.get(id); if (np && np.pose && Array.isArray(np.pose.q)) q = _q.set(...np.pose.q); }
      if (!q || !(film ? h.copy(av.pos) : this.headOf(id, h))) continue;
      // (from their head and look as they're drawn, when they've been drawn: the puppet's arms reach for the gun from these
      // same two (main.js), so the hands are on it however fast they run or turn, 2.31.294)
      if (av.lookQ && av.pos && !av.first && isFinite(av.pos.x)) { q = _q.copy(av.lookQ); h.copy(av.pos); } _qi.copy(q).invert();      // (_qi: back into the head's frame, below)
      const held = this.inHand ? this.inHand(f) : f.gun, want = GUN[held] ? held : FREE_GUN; if (!gunHere(want)) { gunReady(want); if (!this.rGuns.has(id)) continue; }      // (one that's still being made, right at the start of a first game: in their hands the moment it is)
      let gm = this.rGuns.get(id); if (gm && gunHere(want) && gm.userData.gun !== held) { f.swT = this.clock; this.grp.remove(gm); gm = null; } if (!gm) { gm = newGun(want, f.camo && f.camo[want]); this.grp.add(gm); this.rGuns.set(id, gm); }      // (swT: a switch, the new one comes up into their hands)
      // crouched (a player who's crouching, a bot planting or defusing): the hips down and the knees bent (gait.js);
      // sprinting (a player on SPRINT, a bot on the move that hasn't fired for a bit): the gun down across the body
      const pv = this.prevH || (this.prevH = new Map()), p0 = pv.get(id), d0 = p0 ? Math.hypot(h.x - p0[0], h.z - p0[1]) : 0, spd = dt > 0 && d0 < 1.5 ? d0 / dt : 0; pv.set(id, [h.x, h.z]);      // (d0 under 1.5m: not a respawn's jump across the map)
      f.spdK = (f.spdK || 0) + (spd - (f.spdK || 0)) * Math.min(1, dt * 6); const running = f.running = (f.bot ? f.spdK > (f.running ? 1.1 : 1.5) && !f.up && this.clock - (f.shotT ?? -9) > 1.2 : !!f.sp && f.spdK > (f.running ? 0.6 : 0.8));      // (a little apart, so a speed hovering on the line doesn't flick it)
      // (into and out of the sprint on a spring, about a third of a second: swapped in one frame, the gun jumped half a metre
      // and the hands chased it. A spring, not an eased ramp, so changing its mind halfway never jerks it the other way. It
      // follows what was decided a frame ago, so where it'll be next frame (below) is known for certain)
      const W = 10, st = Math.min(dt, 0.05), stepR = (x, v, to) => { v += (W * W * (to - x) - 2 * W * v) * st; return [x + v * st, v]; };
      if (f.runK == null) { f.runK = +running; f.runV = 0; } else [f.runK, f.runV] = stepR(f.runK, f.runV, f.runTo ?? +running); f.runTo = +running;
      const rk = Math.min(1, Math.max(0, f.runK));
      // (down and up on a spring, the same as the sprint: eased straight at it, the hips set off at full speed, 4cm in the
      // first frame, and every bone above them jolted with it as they crouched or stood)
      if (av.c) { const c = av.c, to = (f.bot && f.acting) || f.cr ? 1 : 0, W2 = 9; c.crouchV = (c.crouchV || 0) + (W2 * W2 * (to - (c.crouchK || 0)) - 2 * W2 * (c.crouchV || 0)) * st;
        c.crouchK = (c.crouchK || 0) + c.crouchV * st; if (c.crouchK < 0 || c.crouchK > 1) { c.crouchK = Math.min(1, Math.max(0, c.crouchK)); c.crouchV = 0; } }
      live.add(id); av.gunArm = true; const G = GUN[gm.userData.gun], base = (gm.userData.model && gm.userData.model.hold) || (G.id === 'gravy' ? 'hip' : G.id === 'mustard' ? 'one' : G.id === 'rpg' ? 'shoulder' : G.slot === 'S' || G.id === 'brown' ? 'pistol' : 'rifle');      // (a model's own `hold` when it names one)
      // (and not while their body's getting up off the floor, a new round started where they fell: the gun hung in the air
      // at the spawn while the body rose and walked over to it, 2.31.294)
      gm.visible = !(av.emote && av.emote.active) && !f.acting && !(av.c && av.c.rag && av.c.rag.mode !== 'anim');
      // where it's held, in the way they're looking (right, up, forward)
      _e.setFromQuaternion(q, 'YXZ'); const ly = _e.y, lp = _e.x, k = this.kick[id] || 0;
      const o0 = base === 'hip' ? [0.2, -0.66, -0.3] : base === 'pistol' ? [0.04, -0.3, -0.4] : base === 'one' ? [0.2, -0.26, -0.48] : [0.14, -0.27, -0.26], o1 = [0.05, -0.5, -0.2];
      const place = (rk, k) => { _e.set((base === 'hip' ? lp * 0.35 : lp) * (1 - rk) - 0.85 * rk, ly + 0.55 * rk, 0, 'YXZ'); gm.quaternion.setFromEuler(_e);
        gm.position.copy(h).add(_v.set(o0[0] + (o1[0] - o0[0]) * rk, o0[1] + (o1[1] - o0[1]) * rk, o0[2] + (o1[2] - o0[2]) * rk).applyQuaternion(gm.quaternion)); gm.rotateX(k * 0.25); gm.translateZ(k * 0.04); };
      const rl = f.rlT != null && this.clock - f.rlT < G.reload ? { k: G.rtype === 'shell' ? 'mag' : G.rtype, t0: f.rlT, T: G.rtype === 'shell' ? 1.6 : G.reload } : null;
      const pp = this.poseParts(gm, G, { rl, cyc: null, lastShot: f.shotT, mag: 1, spinK: k > 0 ? dt * 30 : 0 }), M = gm.userData.model;
      // the hands: the right on the grip; the left on the front (or the magazine, the pump, the cylinder), none for the revolver
      const carrying = !film && this.bomb.st === 'carried' && this.bomb.id === id && f.team === this.att && !f.acting;      // (the bomb's in their left hand: snd.js bombTick)
      const fh = base === 'one' && !pp.hand ? null : (f.leftV || (f.leftV = new THREE.Vector3())).set(...(pp.hand || [M.fore.x, M.fore.y, M.fore.z]));
      // their body holds it (tphold.js): placed from the chest as it's posed, both arms on its grips, in the same go. It used
      // to be placed here from their head and look, the arms reaching for it from a body turning and bobbing after them: it
      // swung round ahead of the body, rose to the face at a sprint and was carried behind the hips (2.31.348)
      // (hands made again as one skin (Tommy's, behind his switch): the left hand's hold fitted to the gun's own mesh, as
      // first person's is (fpGrips: from underneath, or round a front grip), `back` metres behind the gun's own spot for it)
      { const DL = av.c && av.c.rag && av.c.rag.digits && av.c.rag.digits.lArmL; if (!(DL && DL.half)) f.ufit = null;
        else if (!f.ufit || f.ufitG !== gm) { f.ufitG = gm; const gid = gm.userData.gun; f.cupN = 0; f.ufit = (back) => { const q = fpGrips(gid, true, back, true), g = q.L; if (g) return { fit: fitOther(av.c.rag, 'L', g), frame: g.frame };
            // (a pistol: round the firing hand's fingers as they are on its grip, cupGrip below)
            if (q.long || back) return undefined; return f.cup ? { fit: fitOther(av.c.rag, 'L', f.cup), frame: f.cup.frame } : f.cup === undefined ? undefined : null; }; f.cup = null; f.cupC = null; }
        // (the firing hand's fingers are read here, between frames, where every bone is as it was drawn (inside the hold's own
        // work the arm's half posed), once the pistol's been in both hands for 40 frames running)
        if (f.cup === null) { const u = av.gunHold && av.gunHold.under; f.cupN = u && u.kind === 'cup' ? f.cupN + 1 : 0;
          // (and the firing hand still on it: read twice, ten frames apart, the same to 3mm. Read once as the arm was
          // still coming up, the left hand was fitted round fingers that had since moved)
          if (f.cupN >= 40) { const q = fpGrips(gm.userData.gun, true, 0, true); if (q.L || q.long) f.cup = undefined;
            else if (f.cupN === 40 || !f.cupC) { f.cupC = cupCaps(av.c.rag, gm, q); if (!f.cupC) f.cupN = 30; }
            else if (f.cupN >= 50) { const c2 = cupCaps(av.c.rag, gm, q); if (c2 && capsMoved(f.cupC, c2) < 0.003) { f.cup = cupGrip(gm.userData.gun, 'tp' + (av.c.rag.uid || (av.c.rag.uid = ++CUP_ID)), av.c.rag, gm, q) || undefined; f.cupC = null; } else { f.cupC = c2; f.cupN = c2 ? 40 : 30; } } } } }
      setHold(av, { gm, kind: base, run: rk, kick: k, left: carrying ? null : fh, leftFore: !pp.hand, ufit: f.ufit, sw: f.swT != null && !G.hand ? Math.max(0, 1 - (this.clock - f.swT) / 0.35) : 0, swing: f.sw0 != null ? clamp((this.clock - f.sw0) / 0.45, 0, 1) : 0 });
      // (a body that hasn't placed it itself this frame (its first with it, or one that can't): from their head and look)
      if (!heldPlaced(av) && !(gm.visible && holdReady(av, gm))) place(rk, k);
      if (!gm.visible) av.gunHold = null; }
    for (const [id, gm] of this.rGuns) if (!live.has(id)) { this.grp.remove(gm); this.rGuns.delete(id); const av = id === this.me ? this.rep.meAv() : this.avatar(id); if (av) { av.gunArm = false; av.gunHold = null; } }
  },
  disposeGuns() { if (this.vm && this.vm.parent) this.vm.parent.remove(this.vm); this.vm = null; if (this.vrGun && this.vrGun.parent) this.vrGun.parent.remove(this.vrGun); for (const [id, gm] of this.rGuns) { if (gm.parent) gm.parent.remove(gm); const av = this.avatar(id); if (av) { av.gunArm = false; av.gunHold = null; } } this.rGuns.clear(); gunsGone(); },
};
export { slab, raySeg, GUNS };
