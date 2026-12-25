// YOUR OWN HAND on a phone or a computer, outside Search & Destroy (Whole Squad, free roam, every mode with a hand in
// the corner): your character's own arm and hand (fparms.js, as the guns have) where the stand-in (hands.js
// ControllerHand, the headset's hand model) was. What you've picked up is held the way your body holds it for everyone
// else (grips.js: its own grip, your fingers fitted round it, fitted in the background and kept; until then the way the
// stand-in held it, the fingers closing onto it as the fit arrives), and it's drawn through the arms' lens with them:
// one picture, the fingers never through it.
//   It looks just as the stand-in had it (the same size in the same place on the screen: put back by as much as the
// lens brings it nearer), in your arm's reach: your body's a little forward of your eyes, as the guns have it (the
// stand-in held things 43cm out, more than a real arm reaches from where your shoulder really is). Anything your wrist
// still can't get to is shown nearer your eye and smaller by as much (seen from your eye, the same thing). So nothing
// jumps as it leaves your hand: the game's own copy is where the stand-in had it all along (fparms.js carry, put back
// once the picture's drawn).
//   The stand-in shows until your arms are built, in a headset, and whenever the picture's from anywhere but your eyes.
import * as THREE from 'three';
import { fpArms, fpMat, fpLens, makeGrip, FP_OFF } from './fparms.js';
import { holdTransform } from './hold.js';
import { gripOf, defineGrip } from './grips.js';

// the stand-in's palm in the flat grip's own frame (player.js flatGrip; measured from the ControllerHand as it's
// mounted): its middle, the fingers' way and the palm's facing
const PALM = new THREE.Vector3(0.029, -0.026, 0.032), ALONG = new THREE.Vector3(-0.027, -0.25, -0.968).normalize(), FACE = new THREE.Vector3(-0.955, 0.11, 0).normalize();
// (the flat grip at rest, player.js: where the stand-in's hand is when it isn't eating or running. What you hold is
// sized for your reach there, once, when you pick it up)
const REST_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.45, 0.3, 0)), REST = new THREE.Matrix4().compose(new THREE.Vector3(0.18, -0.21, -0.4), REST_Q, new THREE.Vector3(1, 1, 1));
// (your body a little forward of your eyes, as the guns have it (sndguns.js fpStance): the stand-in's hand was further
// out than a real arm reaches from where your shoulder really is. Nearer your mouth as you eat: [at rest, eating])
const SHIFT = [new THREE.Vector3(0, -0.05, -0.28), new THREE.Vector3(0, -0.02, -0.12)], _off = new THREE.Vector3();
const FIT_T = 0.3;      // (seconds for your hand to settle onto a thing as its grip arrives)
const MOVE_T = 0.3;     // (seconds for your hand to go from empty to holding something, and back: the arm's roll keeps up)
// (an upright phone's screen is narrow: your empty hand a little further in than the stand-in's, so it's on it, not
// just its fingertips. window.__fphx: tuning)
const IN = 0.045;
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const holdOf = (it) => holdTransform(it.type, 'right', it.biteSide ? it.biteSide() : null);
const H = { it: null, grip: null, k: 0, s: 1, known: false, fitOK: false, okFor: null, fresh: false, pre: null, scan: 0, lens: null, w: null, at: null, from: null, t: 0 };

// each food's grip (grips.js: the hold your body has on it), one per kind, variant and size it's shown at
const GRIPS = new Map(), SIZE = new Map();
const kindOf = (it) => { const v = it.obj.userData && it.obj.userData.variant; return it.type + (v ? '#' + v : ''); };
function gripFor(it, sc) {
  const o = it.obj, spec = o && gripOf(it.type); if (!spec) return null;
  const key = 'food:' + kindOf(it) + '@' + sc; let g = GRIPS.get(key);
  if (!g) { GRIPS.set(key, g = makeGrip(key, spec, () => { const w = new THREE.Group(), c = o.clone(); c.position.set(0, 0, 0); c.quaternion.identity(); c.scale.setScalar(sc); w.add(c); w.updateMatrixWorld(true); return w; })); SIZE.set(g, sc); }
  return g;
}
const sizeOf = (it) => Math.round((it.eatScale || it.obj.scale.x || 1) * 20) / 20 || 1;      // (as it's eaten, not the pop of a bite)
// what a kind's fitted grip says: where your palm is on it (its own frame, per metre of its size), once one's fitted
const KNOWN = new Map();
function learn(it, g) {
  const kd = kindOf(it); if (KNOWN.has(kd)) return true; if (!g || !fpArms.fitted('R', g)) return false;
  const pf = fpArms.palmOn('R', g); if (!pf) return false; KNOWN.set(kd, { pos: pf.pos.clone().divideScalar(SIZE.get(g) || 1), along: pf.along.clone() }); return true;
}
// how much nearer and smaller what you hold is shown (1: as the stand-in had it; 40% at the least, in 5% steps): as
// much as it takes for your wrist to be in reach of where your palm goes on it, at rest (the stand-in's palm till its
// own grip's known)
function sizeFor(it, kL) {
  const S = fpArms.shoulder('R', null, SHIFT[0]); if (!S) return 1;
  const lim = fpArms.armLen('R') * 0.9, dpw = fpArms.reach('R') - fpArms.armLen('R'), ht = holdOf(it), kn = KNOWN.get(kindOf(it));
  const p0 = _p.copy(ht.p).applyMatrix4(REST), q0 = _q.copy(REST_Q).multiply(ht.q);
  const d = kn ? _a.copy(kn.pos).applyQuaternion(q0).multiplyScalar(sizeOf(it)) : _a.copy(PALM).applyMatrix4(REST).sub(p0), al = kn ? _b.copy(kn.along).applyQuaternion(q0) : _b.copy(ALONG).applyQuaternion(REST_Q);
  const ok = (s) => _c.set(p0.x, p0.y, p0.z * kL).add(d).multiplyScalar(s).addScaledVector(al, -dpw).distanceTo(S) <= lim;
  if (ok(1)) return 1; if (!ok(0.4)) return 0.4;
  let lo = 0.4, hi = 1; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
  return Math.floor(lo * 20 + 1e-6) / 20;
}
const gripAt = (it, s) => gripFor(it, Math.round(s * sizeOf(it) * 20) / 20 || 1);
// every kind of food in the place fitted in the background once your arms are built, and any new kind as it turns up
// (first as the stand-in held it, then again at the size that's in your reach once that's known), and drawn through
// their lens once: never a stutter picking one up
const SEEN = new Set(), PEND = [];
function prefit(items, kL) {
  const list = [];
  for (const it of items.items || []) { if (it.dead || !it.obj || !gripOf(it.type)) continue; const kd = kindOf(it); if (SEEN.has(kd)) continue; SEEN.add(kd);
    const g = gripAt(it, sizeFor(it, kL)); if (!g) continue; list.push({ S: 'R', grip: g }); PEND.push({ it, g }); fpArms.warmFor(it.obj); }
  if (list.length) fpArms.prefit(list);
}
function prefitMore(kL) {
  for (let i = PEND.length - 1; i >= 0; i--) { const e = PEND[i]; if (!learn(e.it, e.g)) continue; PEND.splice(i, 1);
    if (e.it.obj) { const g = gripAt(e.it, sizeFor(e.it, kL)); if (g && g !== e.g) fpArms.prefit([{ S: 'R', grip: g }]); } }
}

// what's in your hand drawn through the lens (its own materials kept for when it's let go). Food's drawn a kind of
// shape at a time (foods.js syncDraw): through the lens it's drawn itself again till it's let go
function unlens() { const L = H.lens; if (!L) return; for (const [o, m, c, f] of L.list) { o.material = m; o.castShadow = c; o.frustumCulled = f; } H.lens = null; }
function lens(obj) {
  if (H.lens && H.lens.obj === obj) return; unlens(); const list = [];
  obj.traverse(o => { if (!o.material || o.isInstancedMesh || (o.userData && o.userData.fpSkip)) return; list.push([o, o.material, o.castShadow, o.frustumCulled]);
    o.material = Array.isArray(o.material) ? o.material.map(fpMat) : fpMat(o.material); o.castShadow = false; o.frustumCulled = false; if (o.userData.bv) o.visible = true; });
  H.lens = { obj, list };
}
// a hand frame ({ pos, along, palm }) part way between two
function between(a, b, k) {
  const fq = (al, pa, out) => { const z = _a.copy(al).normalize(), y = _b.copy(pa).addScaledVector(z, -pa.dot(z)).normalize(), x = _c.crossVectors(y, z); return out.setFromRotationMatrix(_m.makeBasis(x, y, z)); };
  const q = fq(a.along, a.palm, _q).slerp(fq(b.along, b.palm, _q2), k);
  return { pos: a.pos.clone().lerp(b.pos, k), along: new THREE.Vector3(0, 0, 1).applyQuaternion(q), palm: new THREE.Vector3(0, 1, 0).applyQuaternion(q) };
}

// this frame, before fpArms.frame (main.js): true if your own hand's in the corner
export function flatHand(P, ch, off, dt = 1 / 60, items = null) {
  const g = P.flatGrip, HM = P.flatHandModel, f = P.flatHolder, cam = P.camera;
  const it = f && f.held && !f.held.dead && !f.held.filling && f.held.obj && f.held.obj.parent ? f.held : null;
  const on = !FP_OFF && !off && !!ch && !!cam && P.flatMode && !!g && g.visible && g.parent === cam && !!fpArms.use(ch) && fpArms.ok;
  if (!on) { unlens(); H.it = null; H.w = null; H.from = null; if (HM && HM.ready) HM.root.visible = true; return false; }
  if (HM) HM.root.visible = false;
  const kL = fpLens(cam).k;
  if (H.pre !== ch) { H.pre = ch; KNOWN.clear(); SEEN.clear(); PEND.length = 0; H.scan = 0; }
  if (items && (H.scan -= dt) <= 0) { H.scan = 2; prefit(items, kL); }
  if (PEND.length) prefitMore(kL);
  const ke = P.flatEatT >= 0 ? Math.min(1, Math.max(0, (0.18 - g.position.x) / 0.18)) : 0; fpArms.shift(..._off.copy(SHIFT[0]).lerp(SHIFT[1], ke).toArray());
  // (picked up or let go: your hand goes from where it was to where it's going, quickly)
  if (H.it !== it) { if (H.w) { H.from = H.w; H.t = 0; } H.it = it; H.grip = null; H.k = 0; H.okFor = null; H.fresh = true; if (it) { H.s = sizeFor(it, kL); H.known = KNOWN.has(kindOf(it)); } }
  let mv = 1; if (H.from) { H.t += dt; if (H.t >= MOVE_T) H.from = null; else mv = smooth(H.t / MOVE_T); }
  const go = (w) => (H.from ? between(H.from, w, mv) : w);
  // the stand-in's palm (camera space) and where it held what it held (player.js placeHeld, from the grip as it is now)
  g.updateMatrix(); const nar = (cam.aspect || 1) < 1, IX = window.__fphx || IN;
  const wp = { pos: PALM.clone().applyMatrix4(g.matrix), along: ALONG.clone().applyQuaternion(g.quaternion), palm: FACE.clone().applyQuaternion(g.quaternion) };
  // empty: where the stand-in's was, put back by as much as the lens brings it nearer (a little further in on an
  // upright phone)
  if (!it) { wp.pos.x -= nar ? IX : 0; wp.pos.z *= kL; unlens(); fpArms.hold('R', { ...(H.w = go(wp)), curl: 0.35 }); return true; }
  const o = it.obj, ht = holdOf(it); cam.updateWorldMatrix(true, false); const cs = _s.setFromMatrixScale(cam.matrixWorld).x || 1;
  // as the stand-in had it, then nearer your eye and smaller by H.s (put back first by as much as the lens brings it nearer)
  const p0 = ht.p.clone().applyMatrix4(g.matrix), q0 = g.quaternion.clone().multiply(ht.q), s = H.s;
  const at0 = new THREE.Vector3(p0.x * s, p0.y * s, p0.z * kL * s), at = new THREE.Matrix4().compose(at0, q0, _s.copy(o.scale).multiplyScalar(s / cs));
  // its grip, fitted for it as big as it's shown (the last size's kept while a new size is fitted)
  const want = gripAt(it, s);
  if (want && want !== H.grip) { if (fpArms.fitted('R', want)) H.grip = want; else fpArms.prefit([{ S: 'R', grip: want }], true); }
  if (H.fresh) { H.fresh = false; if (H.grip) H.k = 1; }      // (its grip's ready: your hand goes straight to it, closing on it as it comes)
  // (picked up before its kind's grip was known: sized again once, as soon as it is)
  if (!H.known && learn(it, H.grip || want)) { H.known = true; const ns = sizeFor(it, kL); if (ns < H.s) { H.s = ns; return flatHand(P, ch, off, 0, items); } }
  let pf = H.grip && fpArms.palmOn('R', H.grip), wf = null;
  if (pf) {
    // (held by its grip if your wrist's in reach of it at rest (it is, unless it'd have to be shown smaller than 40%);
    // if it isn't, the stand-in's way)
    if (H.okFor !== H.grip) { H.okFor = H.grip; const S = fpArms.shoulder('R', null, SHIFT[0]), dpw = fpArms.reach('R') - fpArms.armLen('R'), r0 = _p.copy(ht.p).applyMatrix4(REST), rq = _q.copy(REST_Q).multiply(ht.q);
      H.fitOK = !S || _c.set(r0.x * s, r0.y * s, r0.z * kL * s).add(_a.copy(pf.pos).applyQuaternion(rq)).addScaledVector(_b.copy(pf.along).applyQuaternion(rq), -dpw).distanceTo(S) <= fpArms.armLen('R') * 0.92; }
    if (H.fitOK) wf = { pos: pf.pos.clone().applyQuaternion(q0).add(at0), along: pf.along.clone().applyQuaternion(q0), palm: pf.palm.clone().applyQuaternion(q0) };
  }
  H.k = wf ? Math.min(1, H.k + dt / FIT_T) : Math.max(0, H.k - dt / FIT_T);
  const ws = { pos: wp.pos.sub(p0).multiplyScalar(s).add(at0), along: wp.along, palm: wp.palm }, gw = smooth(H.k);
  const w = wf && gw > 0 ? between(ws, wf, gw) : ws;
  // drawn through the lens once its shaders are built (in the background: till then as it was, where it looks the same)
  const lensOK = fpArms.warmFor(o); if (lensOK) lens(o); else unlens();
  // (it's where it's seen from the moment it's picked up: your hand comes to it. Then it's where your hand has it)
  const wa = H.w = go(w); fpArms.hold('R', { ...wa, grip: wf && gw > 0 ? H.grip : null, gw: wf ? gw * mv : 0, curl: ht.curl ?? 0.35 }); H.at = at;
  if (lensOK) fpArms.carry('R', o, wa, at, 0, true);
  return true;
}
// A GAME'S OVER (main.js exitGame): nothing in here holds on to its things. What was waiting to be fitted is the last game's food, taken to
// bits: its close-ups were kept into the next game (17 of them, in Search & Destroy, which had just let go of them all: 2026-12-24), and
// a hold worked out from it then would be none at all. The next game's own are looked at as they turn up; what's been fitted is kept (KNOWN, fparms.js FITS)
export function handsOver() { unlens(); H.it = H.grip = H.okFor = H.w = H.from = null; H.scan = 0; SEEN.clear(); PEND.length = 0; for (const m of [GRIPS, SIZE, GG, OG]) m.clear(); }
// (foodHands: only the food's gone, for the rest of the game: Search & Destroy and Imposter clear it away as they start. From the second game on your hands are
// there already, so every kind in the place had had its hold asked for a frame or two before that: all 21 close-ups kept till the match was over, 2026-12-25)
export function foodHands() { SEEN.clear(); PEND.length = 0; GRIPS.clear(); SIZE.clear(); fpArms.unqueue(); }
flatHand.holds = () => GRIPS.size + PEND.length;      // (for tests)
flatHand.state = H;      // (for tests: what it's holding, how far its grip's closed, the hand it asked for, how much smaller it's shown)

// A GUN IN YOUR HANDS outside Search & Destroy (Prop Hunt's seeker gun): where the game has it (a camera child: its
// shots start at its muzzle), shown through the arms' lens the same size in the same spot (nearer and smaller if your
// arms can't reach it there), your right hand round its grip and your left under its front (grips.js: fitted to its own
// mesh, as S&D's guns are), the chest bladed as for a long gun. gripAt / foreAt: the two grips' middles (its own frame,
// unscaled). False till your arms are ready (the gun then as it was, on its own)
const GUN_R = defineGrip('fp_gun_R', 'trigger', { abs: [0, 0, 0], m1: ['+y', 'w'], m2: ['+x', '-n'], spread: [0, 0, 1, 2] });
const GUN_L = defineGrip('fp_gun_L', 'wrap', { abs: [0, 0, 0], m1: ['+y', 'w'], m2: ['-x', '-n'], spread: [0, 0, 1, 2], dig: ['top', 'close', 'close', 'close', 'close'], tilt: 20 });
const LONG = { blade: 0.65, lean: 0.12 }, GUN_SHIFT = new THREE.Vector3(0, -0.05, -0.28), GG = new Map(), GS = new Map();
// (a grip on the gun at size sc: the gun as seen from the grip's spot, what it's fitted against)
function gunGrip(gun, side, at, sc) {
  const key = 'gun:' + gun.uuid + ':' + side + '@' + sc; let g = GG.get(key); if (g) return g;
  const F = new THREE.Matrix4().makeTranslation(at.x * sc, at.y * sc, at.z * sc);
  g = makeGrip(key, side === 'R' ? GUN_R : GUN_L, () => { const w = new THREE.Group(), c = new THREE.Mesh(gun.geometry, gun.material); c.scale.setScalar(sc); c.position.set(-at.x * sc, -at.y * sc, -at.z * sc); w.add(c); w.updateMatrixWorld(true); return w; }, F);
  GG.set(key, g); return g;
}
export function fpGun(P, ch, gun, gripAt, foreAt) {
  const cam = P.camera; if (FP_OFF || !ch || !cam || !gun.parent || !fpArms.use(ch) || !fpArms.ok) { fpGun.lensOf(gun, false); return false; }
  const kL = fpLens(cam).k, sc0 = gun.scale.x || 1, q0 = gun.quaternion, p0 = gun.position;
  fpArms.stance(LONG); fpArms.shift(GUN_SHIFT.x, GUN_SHIFT.y, GUN_SHIFT.z);
  // (how much nearer and smaller it's shown: the largest, in 5% steps, with both wrists in reach (the palm's middle on
  // each grip till they're fitted). Worked out once per gun and screen)
  const sk = gun.uuid + '|' + fpArms.ch + '|' + kL.toFixed(3); let s = GS.get(sk);
  if (s == null) { const sR = fpArms.shoulder('R', LONG, GUN_SHIFT), sL = fpArms.shoulder('L', LONG, GUN_SHIFT), dR = fpArms.reach('R') - fpArms.armLen('R'), dL = fpArms.reach('L') - fpArms.armLen('L');
    const ok = (k) => { const at = (v) => _c.copy(v).multiplyScalar(sc0 * k).applyQuaternion(q0).add(_a.set(p0.x * k, p0.y * k, p0.z * kL * k));
      return at(gripAt).distanceTo(sR) <= fpArms.armLen('R') * 0.9 + dR * 0.5 && at(foreAt).distanceTo(sL) <= fpArms.armLen('L') * 0.9 + dL * 0.5; };
    s = 1; if (sR && sL && !ok(1)) { let lo = 0.4, hi = 1; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } s = Math.floor(lo * 20 + 1e-6) / 20; }
    if (sR && sL) GS.set(sk, s); }
  const sc = Math.round(sc0 * s * 20) / 20 || sc0, gR = gunGrip(gun, 'R', gripAt, sc), gL = gunGrip(gun, 'L', foreAt, sc);
  if (!fpArms.fitted('R', gR) || !fpArms.fitted('L', gL)) fpArms.prefit([{ S: 'R', grip: gR }, { S: 'L', grip: gL }], true);
  const P1 = new THREE.Vector3(p0.x * s, p0.y * s, p0.z * kL * s), at = new THREE.Matrix4().compose(P1, q0, _s.setScalar(sc));
  // (each hand on its grip once it's fitted; till then where its grip's middle is, curled)
  const hand = (S, g, mid) => { const pf = fpArms.palmOn(S, g); if (pf) return { pos: pf.pos.applyQuaternion(q0).add(P1), along: pf.along.applyQuaternion(q0), palm: pf.palm.applyQuaternion(q0), grip: g, gw: 1 };
    const c = mid.clone().multiplyScalar(sc).applyQuaternion(q0).add(P1); return { pos: c, along: new THREE.Vector3(0, 0, -1).applyQuaternion(q0), palm: new THREE.Vector3(S === 'R' ? -1 : 1, 0, 0).applyQuaternion(q0), curl: 0.6 }; };
  const wR = hand('R', gR, gripAt), wL = hand('L', gL, foreAt);
  const lensOK = fpArms.warmFor(gun); lensAll(gun, lensOK);
  fpArms.hold('R', wR); fpArms.hold('L', wL);
  if (lensOK) fpArms.carry('R', gun, wR, at, 0, true);
  return true;
}
// (a thing's own materials while your arms don't have it; the lens's while they do)
function lensAll(obj, on) {
  obj.traverse(o => { if (!o.material || o.isInstancedMesh) return; const u = o.userData;
    if (on && !u.fpOwn) { u.fpOwn = [o.material, o.castShadow, o.frustumCulled]; o.material = Array.isArray(o.material) ? o.material.map(fpMat) : fpMat(o.material); o.castShadow = false; o.frustumCulled = false; }
    else if (!on && u.fpOwn) { [o.material, o.castShadow, o.frustumCulled] = u.fpOwn; u.fpOwn = null; } });
}

// SOMETHING ELSE IN YOUR LEFT HAND outside S&D (Run the Pub's plate, carried to a table): where the game has it (a
// camera child), shown through the arms' lens the same size in the same spot (nearer and smaller if your arm can't
// reach it there), held by its own grip (grips.js `type`: a plate on the flat of the hand). False till your arms are
// ready (it's then as it was, on its own)
const OG = new Map(), OS = new Map();
export function fpCarry(P, ch, obj, type, S = 'L') {
  const cam = P.camera, spec = gripOf(type); if (FP_OFF || !ch || !cam || !spec || !obj.parent || !fpArms.use(ch) || !fpArms.ok) { lensAll(obj, false); return false; }
  const kL = fpLens(cam).k, sc0 = obj.scale.x || 1, q0 = obj.quaternion, p0 = obj.position, sk = obj.uuid + '|' + fpArms.ch + '|' + kL.toFixed(3);
  // (how much nearer and smaller: the largest, in 5% steps, with the wrist in reach of its middle)
  let s = OS.get(sk); if (s == null) { const sh = fpArms.shoulder(S, null, SHIFT[0]); if (!sh) return false; const lim = fpArms.armLen(S) * 0.85;
    const ok = (k) => _a.set(p0.x * k, p0.y * k, p0.z * kL * k).distanceTo(sh) <= lim; s = 1;
    if (!ok(1)) { let lo = 0.4, hi = 1; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } s = Math.floor(lo * 20 + 1e-6) / 20; } OS.set(sk, s); }
  const sc = Math.round(sc0 * s * 20) / 20 || sc0, key = 'own:' + type + ':' + obj.uuid + '@' + sc;
  // (its grip's a right hand's: for the left it's turned round, the fingers away from you, not back at you)
  const F = S === 'L' ? new THREE.Matrix4().makeRotationY(Math.PI) : null;
  let g = OG.get(key); if (!g) OG.set(key, g = makeGrip(key, spec, () => { const w = new THREE.Group(), c = obj.clone(); c.position.set(0, 0, 0); c.quaternion.identity(); c.scale.setScalar(sc); if (F) c.applyMatrix4(F.clone().invert()); w.add(c); w.updateMatrixWorld(true); return w; }, F));
  if (!fpArms.fitted(S, g)) fpArms.prefit([{ S, grip: g }], true);
  const P1 = new THREE.Vector3(p0.x * s, p0.y * s, p0.z * kL * s), at = new THREE.Matrix4().compose(P1, q0, _s.setScalar(sc));
  // (on its grip once that's fitted; till then under its middle, the palm up)
  const pf = fpArms.palmOn(S, g), w = pf ? { pos: pf.pos.applyQuaternion(q0).add(P1), along: pf.along.applyQuaternion(q0), palm: pf.palm.applyQuaternion(q0), grip: g, gw: 1 }
    : { pos: new THREE.Vector3(0, -0.02, 0).applyQuaternion(q0).add(P1), along: new THREE.Vector3(0, 0, -1).applyQuaternion(q0), palm: new THREE.Vector3(0, 1, 0).applyQuaternion(q0), curl: 0.2 };
  const lensOK = fpArms.warmFor(obj); lensAll(obj, lensOK);
  fpArms.hold(S, w); if (lensOK) fpArms.carry(S, obj, w, at, 0, true);
  return true;
}

