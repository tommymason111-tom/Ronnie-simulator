// CONNOR'S EMOTES (group C): js/emotes.js hands each its turn (ynwa(em, t), round, jig, slip). Built on common.js
// (shapes, materials and pictures made once and shared; real clothes cut from his own skin) and kitc.js (the jointed
// hand's frame; arms reached exactly).
//
// YNWA SCARF (5s): a knitted bar scarf (the words knitted in, the back in reverse, white-and-red fringes) held up over
// his head between his fists, pulled nearly taut, the ends hanging from his fists and swinging; swaying with the Kop.
// MY ROUND (4.2s): a pint in each hand: up, together (glass on glass: they touch, exactly), a long pull on one (its rim
// at his bottom lip, the level going down as it tips), AAAH, and the other one held out to you.
// IRISH JIG (5s): arms dead straight at his sides, chin up: hop-steps with the heel flicked up behind, high kicks, a leap
// with a split, a heel click, a rally of taps; a thud on every landing (his feet on the floor, never through it).
// THE SLIP (5s): Anfield, April 2014, in the kit (a real shirt and shorts over his clothes, GERRARD and the 8 on the back,
// the armband, red socks): the ball runs under his foot and he's down; Demba Ba (Chelsea, 19) takes it on and slots it
// into a goal set up behind him where there's room for one (never in a wall: no room, no goal).
// Everything comes from the emote's clock and where he stood when it started (rounded): the same on every screen.
import * as THREE from 'three';
import * as K from './common.js';
import * as KC from './kitc.js';
import { anyHit, floorAt } from './space.js';
import { folk } from './folk.js';
import { pintModel, pintRadius, setPintLevel, PINT } from '../pint.js';
import { anatomy } from '../anatomy.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const lerp = (a, b, k) => a + (b - a) * k;
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _m = new THREE.Matrix4();
const std = (c, o) => K.mat.std(c, o);

// a point in his own frame, turned by `yaw` (x his left, y up from the floor fy, z ahead; metres for a 1.68m body)
function P(em, yaw, fy, x, y, z, out = new THREE.Vector3()) { const r = em.c.rag, k = em.kH, s = Math.sin(yaw), c = Math.cos(yaw); return out.set(r.root.x + (x * c + z * s) * k, fy + y * k, r.root.z + (-x * s + z * c) * k); }
const D = (yaw, x, y, z, out = new THREE.Vector3()) => { const s = Math.sin(yaw), c = Math.cos(yaw); return out.set(x * c + z * s, y, -x * s + z * c); };
const roomOf = (em) => (em.warm || !em.scene || !em.scene.isScene ? null : em.c.room);
// worked out once a go (em.marks is new each go) from where he stood when it started, rounded: the same on every screen
function plan(em, key, make) {
  const s = em._conPlan; if (s && s.key === key && s.marks === em.marks) return s.v;
  const r = em.c.rag, x = Math.round(r.root.x * 4) / 4, z = Math.round(r.root.z * 4) / 4, yaw = Math.round(r.yaw / (Math.PI / 12)) * (Math.PI / 12);
  const v = make(roomOf(em), x, z, yaw, floorAt(r.root.x, r.root.z), em.kH); em._conPlan = { key, marks: em.marks, v }; return v;
}
const MARGIN = 0.18;      // (a plan's from where he stood rounded to 25cm: room for that round everything it places)
const AT = [0, -0.016, -0.071];      // (the middle of a closed fist, in the jointed hand's frame)
const poleOut = (yaw, S, down = 0.8, back = 0.3) => D(yaw, S === 'L' ? 0.75 : -0.75, -down, -back).normalize();
const _FR = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }, _FL = { ..._FR, wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion() };
const fist = (em, S, out) => { const F = KC.handFrame(em, S, S === 'R' ? _FR : _FL); return out.set(AT[0], AT[1], AT[2]).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); };

// ======================================================================= THE SCARF
const SC = { L: 1.42, W: 0.19, n: 46, fr: 0.085 };      // (metres on a 1.68m body: its length, width, the fringe)
// knitted in two colours: drawn a stitch a pixel, each pixel snapped to red or white (no soft edges in a knit), then
// every stitch a little V. The back's the same in reverse (white with red words), mirrored as you'd see it
function scarfTex(back) {
  const t = K.tex('con_scarf' + (back ? 'B' : 'F'), 512, 64, (g, w, h) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#000'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#fff'; x.fillRect(0, 2, 256, 2); x.fillRect(0, 28, 256, 2);
    for (const x0 of [0, 243]) { x.fillStyle = '#fff'; x.fillRect(x0, 0, 13, 32); x.fillStyle = '#000'; for (let y = 6; y < 27; y += 7) x.fillRect(x0 + 3, y, 7, 3); }
    x.fillStyle = '#fff'; x.font = 'bold 18px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText("YOU'LL NEVER WALK ALONE", 128, 16.5, 138);
    const id = x.getImageData(0, 0, 256, 32), d = id.data, A = back ? [243, 239, 230] : [200, 16, 46], B = back ? [200, 16, 46] : [243, 239, 230];
    for (let i = 0; i < d.length; i += 4) { const on = d[i] > 110, C = on ? B : A; d[i] = C[0]; d[i + 1] = C[1]; d[i + 2] = C[2]; d[i + 3] = 255; }
    x.putImageData(id, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < h; y += 2) for (let xx = 0; xx < w; xx += 2) g.fillRect(xx + 1, y + 1, 1, 1);
    g.fillStyle = 'rgba(255,255,255,0.09)'; for (let y = 0; y < h; y += 2) for (let xx = 0; xx < w; xx += 2) g.fillRect(xx, y, 1, 1);
  });
  t.magFilter = THREE.NearestFilter; return t;
}
// the fringe at an end: strands of red and white wool hanging from y = 0 down, across the width (x)
function fringeGeo(white) { return K.geo('con_fringe' + (white ? 'W' : 'R'), () => { const parts = [];
  for (let i = 0; i < 11; i++) { if ((i % 2 === 1) !== white) continue; const b = new THREE.CylinderGeometry(0.0032, 0.0026, SC.fr * (0.9 + 0.1 * ((i * 7) % 3)), 5); b.translate((i / 10 - 0.5) * (SC.W - 0.012), -SC.fr / 2, 0); parts.push(b); }
  return mergeGeos(parts); }); }
function mergeGeos(list) { const n = list.reduce((s, g) => s + g.index.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of list) { const P2 = g.attributes.position, N = g.attributes.normal, I = g.index; for (let i = 0; i < I.count; i++, o++) { const j = I.getX(i); pos[o * 3] = P2.getX(j); pos[o * 3 + 1] = P2.getY(j); pos[o * 3 + 2] = P2.getZ(j); nor[o * 3] = N.getX(j); nor[o * 3 + 1] = N.getY(j); nor[o * 3 + 2] = N.getZ(j); } g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g; }
export function scarfModel() {
  const g = new THREE.Group(); g.name = 'conscarf';
  // its own strip (each scarf hangs its own way): two rows of points along it, shared by the front and the back
  const n = SC.n, pos = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), idx = [];
  for (let i = 0; i <= n; i++) { uv.set([i / n, 0, i / n, 1], i * 4); if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const front = new THREE.Mesh(geo, std(0xffffff, { rough: 0.95, map: scarfTex(false) })), back = new THREE.Mesh(geo, std(0xffffff, { rough: 0.95, map: scarfTex(true), side: THREE.BackSide }));
  front.frustumCulled = back.frustumCulled = false; g.add(front, back);
  const red = std(0xc8102e, { rough: 0.95 }), white = std(0xf3efe6, { rough: 0.95 });
  for (const k of ['endR', 'endL']) { const e = new THREE.Group(); e.name = k; e.add(new THREE.Mesh(fringeGeo(false), red), new THREE.Mesh(fringeGeo(true), white)); g.add(e); }
  g.userData.geo = geo; return g;
}
// lay the scarf from his right fist's end, through both fists, to his left fist's end. gR, gL: the fists (world);
// fwd: the way he faces; swing: the ends' swing (radians); flutter: the ripple along it
const _C = Array.from({ length: SC.n + 1 }, () => new THREE.Vector3()), _T = new THREE.Vector3(), _W = new THREE.Vector3(), _dR = new THREE.Vector3(), _dL = new THREE.Vector3();
function layScarf(sc, kH, gR, gL, fwd, left, swing, t) {
  // (pulled nearly taut: it slides through his fists, the ends taking up what's left)
  const n = SC.n, Lt = SC.L * kH, Wf = SC.W * kH, d = gR.distanceTo(gL), Lh = Math.min(Lt - 0.16 * kH, Math.max(0.6 * Lt, d * 1.012)), Le = (Lt - Lh) / 2, sag = d < Lh ? Math.sqrt(3 * d * (Lh - d) / 8) : 0;
  // the ends hang from his fists, leaning out (clear of his arms) and swinging
  _dR.set(0, -1, 0).addScaledVector(left, -0.3 + 0.18 * swing).addScaledVector(fwd, 0.06).normalize(); _dL.set(0, -1, 0).addScaledVector(left, 0.3 + 0.18 * swing).addScaledVector(fwd, 0.06).normalize();
  for (let i = 0; i <= n; i++) { const s = i / n * Lt, C = _C[i];
    if (s < Le) C.copy(gR).addScaledVector(_dR, Le - s);
    else if (s <= Le + Lh) { const v = (s - Le) / Lh; C.copy(gR).lerp(gL, v); C.y -= 4 * sag * v * (1 - v); C.addScaledVector(fwd, 0.012 * kH * Math.sin(v * Math.PI) * Math.sin(t * 7 - v * 5)); }
    else C.copy(gL).addScaledVector(_dL, s - Le - Lh); }
  const P2 = sc.userData.geo.attributes.position;
  for (let i = 0; i <= n; i++) { const a = _C[Math.max(0, i - 1)], b = _C[Math.min(n, i + 1)]; _T.subVectors(b, a); if (_T.lengthSq() < 1e-10) _T.copy(left);
    _W.crossVectors(fwd, _T); if (_W.lengthSq() < 1e-10) _W.set(0, 1, 0); _W.normalize();
    // (gathered up in his fists)
    const s = i / n * Lt, near = Math.min(Math.abs(s - Le), Math.abs(s - Le - Lh)), w = lerp(0.032 * kH, Wf, ss(near / (0.07 * kH))) / 2, C = _C[i];
    P2.setXYZ(i * 2, C.x - _W.x * w, C.y - _W.y * w, C.z - _W.z * w); P2.setXYZ(i * 2 + 1, C.x + _W.x * w, C.y + _W.y * w, C.z + _W.z * w); }
  P2.needsUpdate = true; sc.userData.geo.computeVertexNormals(); sc.userData.geo.computeBoundingSphere();
  // the fringes: on from each end, the way it goes
  for (const [k, i, j] of [['endR', 0, 1], ['endL', n, n - 1]]) { const e = sc.getObjectByName(k), C = _C[i]; _T.subVectors(C, _C[j]).normalize();      // (outwards)
    _W.crossVectors(fwd, _T).normalize(); const y = _v.copy(_T).negate(), z = _v2.crossVectors(_W, y).normalize();
    e.position.copy(C); e.quaternion.setFromRotationMatrix(_m.makeBasis(_W, y, z)); e.scale.setScalar(kH); }
}
export function ynwa(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, fy = floorAt(r.root.x, r.root.z), yaw = r.yaw;
  const sc = em.prop('scarf', scarfModel);
  // up from his chest to over his head, swaying with the Kop; pumped up on the big one; down at the end
  const up = ramp(t, 0.1, 0.75) * (1 - ramp(t, 4.45, 4.95)), sway = Math.sin((t - 0.75) * Math.PI * 1.1) * ramp(t, 0.6, 1.0) * (1 - ramp(t, 4.3, 4.6));
  const pump = bump(t, 2.75, 2.9, 3.6, 3.85) * Math.max(0, Math.sin((t - 2.75) * 13)), chant = (t > 0.8 && t < 1.7) || (t > 2.8 && t < 3.9);
  em.legsStand(0.13, 0.04 + 0.05 * pump); Pz.pelvis.setFromAxisAngle(Z, -0.03 * sway);
  Pz.chest.setFromAxisAngle(Z, 0.07 * sway).multiply(_q.setFromAxisAngle(X, -0.06 * up)); Pz.head.setFromAxisAngle(X, -0.2 * up).multiply(_q.setFromAxisAngle(Z, 0.05 * sway));
  K.face(em, { jaw: chant ? 0.5 + 0.7 * Math.abs(Math.sin(t * 9)) : 0.15, brow: 0.45 * up, blink: 0.1 });
  const H = { along: {}, back: {} };
  for (const [S, sx] of [['R', -1], ['L', 1]]) {
    const at = P(em, yaw, fy, sx * lerp(0.27, 0.58, up) + 0.07 * sway, lerp(1.26, 1.86, up) + 0.06 * pump, lerp(0.34, 0.12, up));
    const al = D(yaw, -sx * 0.28, 1, lerp(0.6, 0, up)).normalize(), bk = D(yaw, sx * 0.1, lerp(0.3, 0, up), -1).normalize();
    const [a, b] = KC.gripTo(em, S, at, AT, al, bk, poleOut(yaw, S, lerp(0.9, 0.3, up), 0.2), 0, 0); H.along[S] = a; H.back[S] = b; }
  KC.late(em, () => { if (!sc.parent) return; const gR = fist(em, 'R', _v3), gL = fist(em, 'L', _v4);
    layScarf(sc, kH, gR, gL, D(yaw, 0, 0, 1), D(yaw, 1, 0, 0), Math.sin((t - 1.3) * Math.PI * 1.1) * ramp(t, 0.6, 1.2), t); });
  em.at(t, 0.8, 'a', () => em.say('SCARVES UP, KOP!')); em.at(t, 2.8, 'b', () => em.say("YOU'LL NEVER WALK ALONE!", null, 'cheer'));
  return { hand: { L: KC.CURL.rod, R: KC.CURL.rod }, along: H.along, back: H.back };
}

// ======================================================================= MY ROUND
// the pints are the game's own (js/pint.js), each in a jointed hand fitted round it (worked out against the hand's own
// joints, 2026-12-08: every joint at least its skin's thickness off the glass, the fingertips and the thumb's tip on it;
// emotes.js holdGlass's hold puts the thumb's middle 2cm inside the glass): the glass's middle out from the wrist along
// the fingers (G_AL), out of the palm (G_OUT) and up its width (G_UP); the fingers curled round it; the thumb round the
// other way, turned at its root to oppose them (twisted, swung out: THUMB_OPP) and bent onto the glass. The glass's
// axis is up the hand's width, the palm turned to it, the fingers round it (as holdGlass). Worked backwards here: the
// wrist that puts a glass's middle on `c`
const GRAD = pintRadius(PINT.gY) + 0.016, G_AL = 0.042, G_UP = 0.038, G_OUT = GRAD + 0.012;
const GLASS_HAND = { thumb: 0.5, index: 0.62, middle: 0.64, ring: 0.62, pinky: 0.58 };      // (his own fingers round the glass, the thumb round the other side)
const THUMB_OPP = { R: [0.8, 1.8, 0], L: [-0.8, 1.8, 0] };      // (the twist about its first bone, the swing out, the swing's way round)
const THUMB = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'];
// (where the glass's middle is in the hand's own frame (emotes.js ModelHand.place), per 1.68m body: tests/emotesc)
// (how far along his own hand from the wrist the glass's middle is: under the middle of his palm, 0.4 of his hand's length
// (js/anatomy.js), a hand's own size; the glass's own sizes go with his height. Where it is in the hand's frame: HOLD_AT)
const gAl = (em, S) => { const A = anatomy(em.c.rag), H = A && A.hands[S]; return H ? 0.4 * H.HL : G_AL * em.kH; };
const HOLD_AT = (em, S) => { const A = anatomy(em.c.rag), H = A && A.hands[S], s = H ? H.HL / 0.178 : 1.02 * em.kH, kH = em.kH; return [(S === 'R' ? -1 : 1) * G_UP * kH / s, -G_OUT * kH / s, -gAl(em, S) / s]; };
const [RMAX] = (() => { let m = 0, my = 0; for (let i = 0; i <= 40; i++) { const y = PINT.bottom + (PINT.top - PINT.bottom) * i / 40, rr = pintRadius(y); if (rr > m) { m = rr; my = y; } } return [m, my]; })();
const _gt = new THREE.Vector3(), _gm = new THREE.Vector3();
const _hfC = { L: { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }, R: { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 } };
// F: { A, palm, along } (the glass's axis, the palm's way to it, the fingers' way): set here for the glass at `c`
function glassWrist(em, S, c, tilt, drink, mouth, F, out) {
  const r = em.c.rag, kH = em.kH, fwd = D(r.yaw, 0, 0, 1, _v), left = D(r.yaw, 1, 0, 0, _v2), inw = S === 'R' ? 1 : -1;
  const A = F.A.set(0, Math.cos(tilt), 0).addScaledVector(fwd, -Math.sin(tilt)).normalize(); out.copy(c);
  for (let i = 0; i < 4; i++) { const to = _gt.copy(left).multiplyScalar(inw * 0.55).addScaledVector(fwd, 0.85);
    if (drink > 0) { const m = _gm.copy(mouth).sub(out); if (m.lengthSq() > 1e-6) to.lerp(m.normalize(), drink); }
    const palm = F.palm.copy(to).addScaledVector(A, -to.dot(A)); if (palm.lengthSq() < 1e-6) palm.copy(fwd); palm.normalize();
    const along = S === 'R' ? F.along.crossVectors(palm, A) : F.along.crossVectors(A, palm); along.normalize();
    out.copy(c).addScaledVector(along, -gAl(em, S)).addScaledVector(palm, -G_OUT * kH).addScaledVector(A, -G_UP * kH); }
  return out;
}
// the thumb turned to oppose the fingers: its joints (all the wrist's children, side by side) turned about its root, as
// ModelHand.pose bends them. After gestures() has posed the hand this frame (em.post)
const _oP = new THREE.Vector3();
function oppose(em, S) {
  const mh = em.mh && em.mh[S]; if (!mh || !mh.ready || !mh.root.visible || !mh.bones) return;
  let O = mh._conOpp; if (!O) { const L0 = mh.rest[THUMB[1]].p.clone().sub(mh.rest[THUMB[0]].p).normalize(), e1 = new THREE.Vector3(1, 0, 0);
    if (Math.abs(e1.dot(L0)) > 0.9) e1.set(0, 1, 0); e1.addScaledVector(L0, -e1.dot(L0)).normalize(); const [al, be, ga] = THUMB_OPP[S];
    const ax = e1.clone().multiplyScalar(Math.cos(ga)).addScaledVector(new THREE.Vector3().crossVectors(L0, e1), Math.sin(ga));
    O = mh._conOpp = new THREE.Quaternion().setFromAxisAngle(ax, be).multiply(new THREE.Quaternion().setFromAxisAngle(L0, al)); }
  const b0 = mh.bones[THUMB[0]]; if (!b0) return; _oP.copy(b0.position);
  for (let k = 0; k < THUMB.length; k++) { const b = mh.bones[THUMB[k]]; if (!b) continue; if (k) b.position.sub(_oP).applyQuaternion(O).add(_oP); b.quaternion.premultiply(O); }
}
export function round(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, fy = floorAt(r.root.x, r.root.z), yaw = r.yaw, fwd = D(yaw, 0, 0, 1, new THREE.Vector3());
  const up = ramp(t, 0.05, 0.6), clink = ramp(t, 0.72, 1.0), apart = ramp(t, 1.0, 1.22), drink = bump(t, 1.3, 1.65, 2.45, 2.8), offer = bump(t, 2.95, 3.3, 3.75, 4.1);
  const tip = drink * (0.55 + 0.5 * ramp(t, 1.65, 2.35)), lvl = 1 - 0.5 * ramp(t, 1.72, 2.4), down = ramp(t, 3.85, 4.2);
  em.legsStand(0.11); Pz.chest.setFromAxisAngle(X, -0.04 * drink); Pz.head.setFromAxisAngle(X, -0.3 * drink - 0.08 * offer);
  K.face(em, { jaw: t > 2.75 && t < 3.15 ? 0.9 : offer > 0.3 ? 0.55 : 0.1, brow: 0.35 + 0.3 * offer, blink: drink > 0.6 ? 0.85 : 0.1 });
  // the glasses: low, then up and apart (cheers!), together till they touch, apart; one to his mouth; the other out to you
  const half = lerp(0.24 * kH, RMAX * kH, clink) + 0.05 * kH * apart;
  const mid = P(em, yaw, fy, 0, lerp(1.02, 1.3, up), lerp(0.3, 0.36, up));
  const cL = mid.clone().add(D(yaw, half / kH * kH, 0, 0)), cR = mid.clone().add(D(yaw, -half, 0, 0));
  cL.lerp(P(em, yaw, fy, 0.14, 1.33, 0.56), offer); cL.lerp(P(em, yaw, fy, 0.22, 1.0, 0.25), down); cR.lerp(P(em, yaw, fy, -0.22, 1.0, 0.25), down);
  // drinking: the rim on his bottom lip, the glass tipped up to him
  const mouth = KC.fk(em, 'head', r.parts.head.def.center, 0, 0, new THREE.Vector3()).addScaledVector(fwd, 0.07 * kH).add(_v3.set(0, -0.06 * kH, 0));
  if (drink > 0) { const A = new THREE.Vector3(0, Math.cos(tip), 0).addScaledVector(fwd, -Math.sin(tip)).normalize(), fp = fwd.clone().addScaledVector(A, -fwd.dot(A)).normalize();
    const lip = mouth.clone().add(_v3.set(0, -0.012 * kH, 0)), cd = lip.addScaledVector(A, -PINT.top * kH).addScaledVector(fp, pintRadius(PINT.top) * kH);
    cR.lerp(cd, drink); }
  const tilts = { L: 0, R: tip }, GF = em._conGF || (em._conGF = { L: { A: new THREE.Vector3(), palm: new THREE.Vector3(), along: new THREE.Vector3() }, R: { A: new THREE.Vector3(), palm: new THREE.Vector3(), along: new THREE.Vector3() } });
  const H = { along: {}, back: {} };
  for (const [S, c] of [['L', cL], ['R', cR]]) { const F = GF[S], wr = glassWrist(em, S, c, tilts[S], S === 'R' ? drink : 0, mouth, F, new THREE.Vector3());
    KC.armTo(em, S, wr, poleOut(yaw, S, 0.9, 0.15), 0, 0);
    const g = em.prop('pint' + S, pintModel); g.visible = true; setPintLevel(g, S === 'R' ? lvl : 1, tilts[S]); g.userData.hold = { S, at: HOLD_AT(em, S) }; g.userData.drink = S === 'R' ? drink : 0;
    H.along[S] = KC.toBody(em, F.along); H.back[S] = KC.toBody(em, _v.copy(F.palm).negate()); }
  // (each glass in its hand once the body's moved: on the wrist where it is now, never a frame behind; the thumb round it)
  KC.late(em, () => { for (const S of ['L', 'R']) { const g = em.props['pint' + S], F = GF[S]; if (!g || !g.parent) continue;
    // (on his own hand as it's turned now (js/anatomy.js): its wrist, its fingers' way, its palm; the glass up its width)
    // (the glass's axis as planned (upright, or tipped up to drink): his own hand turns most of the way to it but not all, and
    // not at once as the emote starts, and a glass set by the hand alone leaned with it (up to 80 degrees in the first frames,
    // 0.2-0.35 rad held up: pint.test's round). The palm and the fingers' way are the hand's own, squared to that axis)
    const Fh = KC.handFrame(em, S, _hfC[S]), A = _v3.copy(F.A), pa = _v4.copy(Fh.back).negate().addScaledVector(A, Fh.back.dot(A)).normalize(), al = S === 'R' ? _v5.crossVectors(pa, A) : _v5.crossVectors(A, pa);
    g.position.copy(Fh.wr).addScaledVector(al, gAl(em, S)).addScaledVector(pa, G_OUT * kH).addScaledVector(A, G_UP * kH);
    _v2.crossVectors(A, pa).normalize(); g.quaternion.setFromRotationMatrix(_m.makeBasis(_v2, A, pa)); g.scale.setScalar(kH); oppose(em, S); } });
  em.at(t, 1.0, 'c', () => em.say('SLÁINTE!', null, 'clink'));
  for (const [k, w] of [['g1', 1.78], ['g2', 2.06], ['g3', 2.34]]) em.at(t, w, k, () => em.say('', null, 'gulp'));
  em.at(t, 2.82, 'h', () => em.say('AAAH.', null, 'ahh')); em.at(t, 3.1, 'b', () => em.say('MY ROUND, LADS!'));
  return { hand: { L: GLASS_HAND, R: GLASS_HAND }, along: H.along, back: H.back };
}

// ======================================================================= IRISH JIG
// his feet on the floor: how far to lift (or drop) him so the lower foot's on it (or `hop` above it)
function plant(em, hop) {
  const r = em.c.rag, base = 0.02 + (r.bob || 0) + floorAt(r.root.x, r.root.z); let low = Infinity;
  for (const S of ['L', 'R']) { const d = r.parts['lLeg' + S].def; low = Math.min(low, KC.fk(em, 'lLeg' + S, d.b, 0, 0, _v).y - base); }
  return r.parts.lLegL.def.b.y - low + hop;
}
const leg = (r, S, th, sh) => { r.aim('uLeg' + S, th[0], th[1], th[2]); r.aim('lLeg' + S, sh[0], sh[1], sh[2]); };
const JB = 0.23;      // (a beat)
export function jig(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH;
  // arms dead straight down his sides, fists by his thighs; upright, chin up
  for (const [S, sx] of [['L', 1], ['R', -1]]) { r.aim('uArm' + S, sx * 0.21, -1, -0.02); r.aim('lArm' + S, sx * 0.13, -1, 0.01); }
  Pz.chest.setFromAxisAngle(X, -0.05); Pz.head.setFromAxisAngle(X, -0.15);
  let hop = 0;
  const still = [0.02, -1, 0], pointR = [[-0.03, -1, 0.16], [-0.02, -1, 0.26]];
  if (t < 0.3) { leg(r, 'L', [0.04, -1, 0], still); leg(r, 'R', ...pointR); }
  else if (t < 0.3 + 6 * JB) {      // hop-steps: hop on one, the other heel flicked up behind, then swap
    const k = Math.floor((t - 0.3) / JB), u = (t - 0.3) / JB - k, S = k % 2 ? 'L' : 'R', O = S === 'L' ? 'R' : 'L', sx = S === 'L' ? 1 : -1, lift = Math.sin(u * Math.PI);
    leg(r, O, [-sx * 0.04, -1, 0.02], [-sx * 0.03, -1, 0.0]); leg(r, S, [sx * 0.03, -1, 0.05 - 0.14 * lift], [sx * 0.02, -1 + 1.25 * lift, -1.05 * lift]);
    hop = 0.045 * kH * lift; }
  else if (t < 1.68 + 4 * JB) {      // high kicks: right, left, the leg dead straight, toe pointed, a hop on the other
    const k = Math.floor((t - 1.68) / (2 * JB)), u = (t - 1.68) / (2 * JB) - k, S = k % 2 ? 'L' : 'R', O = S === 'L' ? 'R' : 'L', sx = S === 'L' ? 1 : -1, a = 1.3 * Math.sin(u * Math.PI);
    leg(r, O, [-sx * 0.03, -1, 0], [-sx * 0.02, -1, 0]); leg(r, S, [sx * 0.02, -Math.cos(a), Math.sin(a)], [sx * 0.02, -Math.cos(a * 1.04), Math.sin(a * 1.04)]);
    hop = 0.05 * kH * Math.sin(u * Math.PI); }
  else if (t < 3.0) {      // the leap: off both feet, a split in the air
    const u = (t - 2.6) / 0.4, s = Math.sin(u * Math.PI);
    leg(r, 'R', [-0.03, -Math.cos(0.85 * s), Math.sin(0.85 * s)], [-0.02, -Math.cos(0.9 * s), Math.sin(0.9 * s)]); leg(r, 'L', [0.03, -Math.cos(0.6 * s), -Math.sin(0.6 * s)], [0.02, -Math.cos(1.1 * s), -Math.sin(1.1 * s)]);
    hop = 0.2 * kH * s; }
  else if (t < 3.3) {      // the heel click: up, both legs out to his right, heels together
    const u = (t - 3.0) / 0.3, s = Math.sin(u * Math.PI);
    leg(r, 'R', [-0.42 * s - 0.03, -1, 0.02], [-0.5 * s - 0.02, -1, 0.02]); leg(r, 'L', [-0.2 * s + 0.03, -1, 0.02], [-0.42 * s + 0.02, -1, 0.02]);
    hop = 0.15 * kH * s; }
  else if (t < 4.5) {      // the rally: the right foot battering the floor, little hops on the left
    const u = ((t - 3.3) / (JB / 2)) % 1, sw = Math.sin(u * Math.PI * 2);
    leg(r, 'L', [0.04, -1, 0], [0.03, -1, 0]); leg(r, 'R', [-0.03, -1, 0.22 + 0.06 * sw], [-0.02, -1 + 0.25 * Math.max(0, sw), 0.32 * sw]);
    hop = 0.018 * kH * Math.abs(Math.sin(((t - 3.3) / JB) * Math.PI)); }
  else { const k = ramp(t, 4.5, 4.62); leg(r, 'L', [0.04, -1, 0], still); leg(r, 'R', [-0.03, -1, 0.16 * k], [-0.02, -1, 0.26 * k]); }
  K.face(em, { brow: 0.4, jaw: t > 0.4 && t < 0.9 ? 0.6 : t > 4.55 && t < 4.95 ? 0.7 : 0.05, blink: 0.05 });
  // a thud on every landing
  const lands = [];
  for (let k = 1; k <= 6; k++) lands.push(0.3 + k * JB);
  for (let k = 1; k <= 2; k++) lands.push(1.68 + k * 2 * JB);
  lands.push(3.0, 3.3); for (let k = 1; k <= 5; k++) lands.push(3.3 + k * JB); lands.push(4.6);
  lands.forEach((w, i) => em.at(t, w, 'l' + i, () => em.say('', null, 'thud')));
  em.at(t, 0.4, 'a', () => em.say(' DIDDLY-AYE!')); em.at(t, 4.6, 'b', () => em.say('UP THE REDS!'));
  return { hand: { L: 'fist', R: 'fist' }, bob: plant(em, hop) };
}

// ======================================================================= THE SLIP
// the kit: a Liverpool shirt and shorts cut from his own skin (worn over his clothes for the emote), red socks painted on
function kitPlan(rag) { const kH = rag.height / 1.68, D2 = {}; for (const d of rag.defs) D2[d.name] = d;
  return { kH, hip: D2.uLegL.a.y, neck: D2.head.a.y, nz: D2.head.a.z, JL: D2.uArmL.a, EL: D2.uArmL.b, JR: D2.uArmR.a, ER: D2.uArmR.b, knee: D2.uLegL.b.y }; }
const along = (p, J, E) => { const ex = E.x - J.x, ey = E.y - J.y, ez = E.z - J.z; return ((p.x - J.x) * ex + (p.y - J.y) * ey + (p.z - J.z) * ez) / (ex * ex + ey * ey + ez * ez); };
const KIT_RED = '#c8102e', FONT = 'Arial Black, Arial, sans-serif';
const mesh = (g, P2, step) => { g.fillStyle = 'rgba(0,0,0,0.07)'; for (let y = 0; y < P2.h; y += step) for (let x = (y / step) % 2 ? step / 2 : 0; x < P2.w; x += step) g.fillRect(x, y, step / 2, step / 2); };
function shirtSpec(rag) {
  const V = kitPlan(rag), kH = V.kH, hem = V.hip - 0.075 * kH;
  return {
    cut: (p, w) => { const arm = w.uArmL + w.uArmR, fore = w.lArmL + w.lArmR + (w.hand || 0), L = Math.sign(p.x) === Math.sign(V.JL.x);
      const sleeve = arm > 0.35 ? (0.42 - along(p, L ? V.JL : V.JR, L ? V.EL : V.ER)) * 0.25 : 1;      // (short sleeves: the top of the arm)
      const collar = Math.max(Math.hypot(p.x, p.z - V.nz) - 0.07 * kH, V.neck - 0.038 * kH - p.y);      // (a round neck)
      return Math.min(p.y - hem, sleeve, collar, (0.35 - fore) * 0.2, (0.3 - w.head) * 0.2); },
    off: 0.014, seam: 'back', size: 1024, color: KIT_RED, inner: '#8d0b20', shininess: 26, specular: 0x3a3a3a, bumpScale: 0.6,
    rim: { r: 0.003, w: 0.008, color: '#f2f2f2', stitch: '#cfcfcf' },
    paint: (g, P2) => {
      mesh(g, P2, 4);
      const word = (txt, cx, cy, cap, maxW, col = '#fff', wt = 900) => { let px = cap * P2.ppm / 0.72; g.font = `${wt} ${px}px ${FONT}`; let ww = g.measureText(txt).width;
        if (ww > maxW * P2.ppm) { px *= maxW * P2.ppm / ww; g.font = `${wt} ${px}px ${FONT}`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(txt, cx, P2.y(cy)); };
      // the front: the sponsor across his chest, the crest over his heart (his left: your right), the maker's mark
      word('Standard', P2.frontX(0), V.neck - 0.2 * kH, 0.038 * kH, 0.26 * kH, '#fff', 700); word('Chartered', P2.frontX(0), V.neck - 0.255 * kH, 0.038 * kH, 0.26 * kH, '#fff', 700);
      const cx = P2.frontX(0.085 * kH), cy = P2.y(V.neck - 0.12 * kH), s = 0.026 * kH * P2.ppm;
      g.fillStyle = '#f6eb61'; g.beginPath(); g.moveTo(cx - s, cy - s); g.lineTo(cx + s, cy - s); g.lineTo(cx + s, cy + 0.3 * s); g.quadraticCurveTo(cx + s, cy + s, cx, cy + 1.35 * s); g.quadraticCurveTo(cx - s, cy + s, cx - s, cy + 0.3 * s); g.closePath(); g.fill();
      g.fillStyle = KIT_RED; g.font = `900 ${0.6 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LFC', cx, cy + 0.15 * s);
      word('WB', P2.frontX(-0.085 * kH), V.neck - 0.12 * kH, 0.016 * kH, 0.04 * kH, '#fff', 700);
      // the back: GERRARD over a big 8 (across the seam down the middle of his back: drawn at both ends of the picture)
      for (const bx of [P2.backX(0), P2.backX(0) - 2 * P2.Href * P2.ppm]) { word('GERRARD', bx, V.neck - 0.105 * kH, 0.045 * kH, 0.3 * kH); word('8', bx, V.neck - 0.27 * kH, 0.2 * kH, 0.2 * kH); }
    },
  };
}
function shortsSpec(rag) {
  const V = kitPlan(rag), kH = V.kH, top = V.hip + 0.05 * kH, hem = V.knee + 0.16 * kH;
  return { cut: (p, w) => Math.min(top - p.y, p.y - hem, (0.25 - (w.uArmL + w.uArmR + w.lArmL + w.lArmR + (w.hand || 0))) * 0.2, (0.3 - (w.lLegL + w.lLegR)) * 0.2),
    off: 0.011, seam: 'back', size: 512, color: KIT_RED, inner: '#8d0b20', shininess: 22, specular: 0x333333,
    rim: { r: 0.0028, w: 0.007, color: '#f2f2f2', stitch: '#cfcfcf' },
    paint: (g, P2) => { mesh(g, P2, 4); g.fillStyle = '#fff'; g.font = `900 ${0.05 * kH * P2.ppm / 0.72}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('8', P2.frontX(0.07 * kH), P2.y(hem + 0.06 * kH)); } };
}
const bandSpec = (rag) => { const V = kitPlan(rag), kH = V.kH;      // (the armband: round his left arm just under the sleeve)
  return { cut: (p, w) => (w.uArmL > 0.4 ? Math.min(along(p, V.JL, V.EL) - 0.47, 0.6 - along(p, V.JL, V.EL)) * 0.3 : -1), off: 0.02, seam: 'back', size: 256, color: '#f6d21c', inner: '#c9a816', rim: false,
    paint: (g, P2) => { g.fillStyle = '#111'; g.font = `900 ${0.035 * kH * P2.ppm / 0.72}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let x = P2.w * 0.125; x < P2.w; x += P2.w / 4) g.fillText('C', x, P2.h / 2); } };
};
// the ball: a classic one, black patches on white (made once, shared)
let _ballMat = null;
export function ballModel() {
  const geo = K.geo('con_ball', () => { const g = new THREE.IcosahedronGeometry(0.11, 9), pos = g.attributes.position, col = new Float32Array(pos.count * 3), ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, cen = [];
    for (let i = 0; i < ico.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(ico, i).normalize(); if (!cen.some(c => c.distanceToSquared(v) < 1e-6)) cen.push(v); }
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 3) { a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2); m.copy(a).add(b).add(c).normalize();
      let best = 9; for (const q of cen) best = Math.min(best, m.angleTo(q));
      const k = best < 0.33 ? 0.07 : best < 0.345 ? 0.45 : 0.95; for (let j = 0; j < 3; j++) col.set([k, k, k * 0.98], (i + j) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; });
  const ball = new THREE.Mesh(geo, _ballMat || (_ballMat = K.keep ? K.keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0 })) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0 })));
  ball.name = 'conball'; return ball;
}
// the goal: posts and bar, the back frame, a real net (its mesh a picture, see-through between the strings)
export const GW = 3.2, GH = 1.6, GD = 1.0;
let _netMat = null;
function netMat() { return _netMat || (_netMat = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.4,
  map: K.tex('con_net', 64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.closePath(); g.stroke(); }, { repeat: true }) })); }
function netPanel(w, h) { return K.geo(`con_netp|${w}|${h}`, () => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 0.14, uv.getY(i) * h / 0.14); return g; }); }
export function goalModel() {
  const g = new THREE.Group(); g.name = 'congoal'; const w = std(0xf6f6f6, { rough: 0.35 }), tube = (r, len) => K.geo(`con_tube|${r}|${len}`, () => new THREE.CylinderGeometry(r, r, len, 14));
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(tube(0.05, GH), w); p.position.set(sx * GW / 2, GH / 2, 0); g.add(p);
    const st = new THREE.Mesh(tube(0.02, Math.hypot(GD, GH)), w); st.position.set(sx * GW / 2, GH / 2, -GD / 2); st.rotation.x = -Math.atan2(GD, GH); g.add(st);
    const gb = new THREE.Mesh(tube(0.018, GD), w); gb.rotation.x = Math.PI / 2; gb.position.set(sx * GW / 2, 0.018, -GD / 2); g.add(gb); }
  const bar = new THREE.Mesh(tube(0.05, GW + 0.1), w); bar.rotation.z = Math.PI / 2; bar.position.y = GH; g.add(bar);
  const bb = new THREE.Mesh(tube(0.018, GW), w); bb.rotation.z = Math.PI / 2; bb.position.set(0, 0.018, -GD); g.add(bb);
  const net = new THREE.Group(); net.name = 'net'; g.add(net); const nm = netMat();
  const back = new THREE.Mesh(netPanel(GW, GH), nm); back.position.set(0, GH / 2, -GD); back.name = 'back'; net.add(back);
  for (const sx of [-1, 1]) { const s = new THREE.Mesh(netPanel(GD, GH), nm); s.rotation.y = Math.PI / 2; s.position.set(sx * GW / 2, GH / 2, -GD / 2); net.add(s); }
  const top = new THREE.Mesh(netPanel(GW, GD), nm); top.rotation.x = Math.PI / 2; top.position.set(0, GH, -GD / 2); net.add(top);
  return g;
}
// Demba Ba: Chelsea's blue, BA 19 on his back
const baPrint = (g, w, h) => { g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 26px Arial, sans-serif'; g.fillText('BA', 0, h * 0.3); g.fillText('BA', w, h * 0.3); g.font = '900 60px Arial, sans-serif'; g.fillText('19', 0, h * 0.6); g.fillText('19', w, h * 0.6);
  g.font = '700 17px Arial, sans-serif'; g.fillText('SAMSUNG', w / 2, h * 0.47); g.beginPath(); g.arc(w * 0.58, h * 0.27, 8, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke(); };
export const BA = { kind: 'adult', h: 1.89, girth: 1.0, skin: 0x4a2c1c, hair: { style: 'bald', color: 0x111111 }, beard: 'short', top: { color: 0x034694, sleeves: 'short', print: baPrint, printKey: 'ba19', trim: 0xffffff, collar: true },
  bottom: { color: 0x034694, kind: 'shorts' }, socks: { color: 0xf4f4f4, len: 0.82 }, shoes: { color: 0x151515, sole: 0xf0f0f0 }, hands: 'fist', eyes: 0x2a1a10 };
// where the goal goes (behind him, its mouth to him: you see it over his shoulder) and Ba's run to it: clear of everything
function slipPlan(room, x, z, yaw, fy, k) {
  const pt = (px, pz) => [x + (px * Math.cos(yaw) + pz * Math.sin(yaw)) * k, z + (-px * Math.sin(yaw) + pz * Math.cos(yaw)) * k];
  const strip = (a, b, hw) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return !room || !anyHit(room, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(dx, dz), L / 2 + 0.1, hw, fy + 0.05, fy + 1.9 * k); };
  const from = pt(1.6, -0.3), pick = pt(-0.45, -0.95), lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  if (!strip(from, pick, 0.3 + MARGIN)) return { goal: false, ba: false, shot: pt(-1.2, -2.2) };
  for (const gz of [-4.4, -3.9, -3.4, -2.9]) for (const gx of [-0.5, 0.2, -1.2, 0.9, -1.9]) {
    const mouth = pt(gx, gz), gy = Math.atan2(x - mouth[0], z - mouth[1]), cx = mouth[0] - Math.sin(gy) * GD * k / 2, cz = mouth[1] - Math.cos(gy) * GD * k / 2;
    if (room && anyHit(room, cx, cz, gy, GD * k / 2 + 0.05 + MARGIN, GW * k / 2 + 0.08 + MARGIN, fy + 0.05, fy + (GH + 0.1) * k)) continue;
    const shot = lerp2(pick, mouth, 0.55);
    if (!strip(pick, shot, 0.3 + MARGIN)) continue;
    return { goal: true, ba: true, mouth, gy, shot, from, pick };
  }
  const shot = pt(-1.2, -2.2); return { goal: false, ba: strip(pick, shot, 0.3 + MARGIN), shot, from, pick };
}
export function slip(em, t, kitRag) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, fy = floorAt(r.root.x, r.root.z), yaw = r.yaw, st = plan(em, 'slip', slipPlan);
  const sit = ramp(t, 0.95, 1.25) * (1 - ramp(t, 2.5, 2.9)), chase = ramp(t, 2.7, 3.0);
  // the kit on: shirt, shorts, the armband; red socks painted up to the shorts
  const kin = ramp(t, 0, 0.3);
  for (const [k, spec] of [['lfc_shirt', shirtSpec], ['lfc_shorts', shortsSpec], ['lfc_band', bandSpec]]) K.wear(em, K.garment(em, k, spec(r)), kin);
  // (red from the socks up under the shorts: no jeans showing at the knee, or up the shorts as he sits)
  if (kitRag) { const V = kitPlan(r), bb = r.paintBB; kitRag(em, 0xc8102e, 0.07, bb ? Math.min(0.56, (V.hip - bb.min) / bb.h) : 0.31); }
  const scr = t > 1.3 && t < 2.6 ? Math.sin(t * 11) : 0;
  if (t < 0.85) { em.legsStand(0.13); for (const [S, sx] of [['L', 1], ['R', -1]]) em.standArms(S, sx, [0.35, -0.85, 0.2], [0.3, -0.8, 0.4]); Pz.head.setFromAxisAngle(X, 0.45).multiply(_q.setFromAxisAngle(Y, -0.5 * (1 - ramp(t, 0.4, 0.8)))); }
  else if (sit > 0.05 || t < 2.6) {
    // the right foot goes on the ball and slides on, the left skids out: arms fly up, then back to the floor behind him
    const th = [[-1, 0.3], [-0.25, 1]], q0 = lerp(th[0][0], th[1][0], sit), q1 = lerp(th[0][1], th[1][1], sit);
    r.aim('uLegR', -0.12, q0, q1); r.aim('lLegR', -0.1, -0.15 + scr * 0.08, 1); r.aim('uLegL', 0.14, -0.35 - scr * 0.15, 0.95); r.aim('lLegL', 0.1, -0.6 + scr * 0.3, 0.75 - scr * 0.2);
    const fly = ramp(t, 0.85, 1.0) * (1 - ramp(t, 1.05, 1.25));
    for (const [S, sx] of [['L', 1], ['R', -1]]) { const a = [lerp(0.4, 0.7, fly), lerp(-0.75, 0.6, fly), lerp(-0.45 - (S === 'L' ? scr : -scr) * 0.15, 0.2, fly)], b = [lerp(0.3, 0.6, fly), lerp(-0.9, 0.75, fly), lerp(-0.3, 0.2, fly)]; em.standArms(S, sx, a, b); }
    Pz.head.setFromAxisAngle(X, -0.2 + 0.15 * scr).multiply(_q.setFromAxisAngle(Y, 0.8 * ramp(t, 1.5, 1.9)));      // (watching Ba go)
  } else { em.walkLegs(t, 2.6, 0.55 * chase); for (const [S, sx] of [['L', 1], ['R', -1]]) em.standArms(S, sx, [0.2, -0.8, 0.45 * Math.sin(t * 16) * sx], [0.15, -0.3, 0.95]); Pz.chest.setFromAxisAngle(X, 0.2); Pz.head.setFromAxisAngle(Y, 0.9); }
  K.face(em, { jaw: t > 0.95 && t < 1.3 ? 1.1 : t > 3.4 ? 0.35 : 0.1, brow: t > 0.95 ? -0.7 : 0, blink: 0.1 });
  // the pass, the ball under his foot and away; Ba takes it on and slots it
  const ball = em.prop('fball', ballModel), R0 = 0.11 * kH, at = (px, pz, out = new THREE.Vector3()) => { P(em, yaw, 0, px, 0, pz, out); out.y = floorAt(out.x, out.z) + R0; return out; };
  const W2 = (q, out = new THREE.Vector3()) => out.set(q[0], floorAt(q[0], q[1]) + R0, q[1]);      // (a planned spot, on the floor)
  const pass0 = at(2.6, 1.1), foot = at(0.05, 0.3), under = at(-0.35, -0.45), shot = W2(st.shot);
  let net = null, goal = null;
  if (st.goal) { goal = em.prop('goal', goalModel); goal.position.set(st.mouth[0], floorAt(st.mouth[0], st.mouth[1]), st.mouth[1]); goal.rotation.set(0, st.gy, 0); goal.scale.setScalar(kH);
    net = W2(st.mouth).addScaledVector(D(st.gy, 0, 0, -1), 0.6 * kH); net.y += 0.25 * kH; }
  const prev = ball.position.clone();
  if (t < 0.85) ball.position.copy(pass0).lerp(foot, ss(t / 0.85));
  else if (t < 1.65) ball.position.copy(foot).lerp(under, clamp01((t - 0.85) / 0.8));
  else if (t < 3.1 || !net) ball.position.copy(under).lerp(shot, clamp01((t - 1.65) / 1.45));
  else { const u = clamp01((t - 3.1) / 0.3); ball.position.copy(shot).lerp(net, u); ball.position.y = lerp(shot.y, net.y, u) + Math.sin(u * Math.PI) * 0.12 * kH; }
  if (net && t > 3.1) { const lo = floorAt(ball.position.x, ball.position.z) + R0; if (ball.position.y < lo) ball.position.y = lo; }
  // (rolling: turned by how far it went)
  const mv = _v.subVectors(ball.position, prev); mv.y = 0; const dist = mv.length(); if (dist > 1e-5 && dist < 1) { mv.normalize(); ball.rotateOnWorldAxis(_v2.crossVectors(Y, mv).normalize(), dist / R0); }
  ball.scale.setScalar(kH);
  if (goal) { const bk = goal.getObjectByName('net'); bk.scale.z = 1 + (t > 3.4 ? Math.max(0, 0.3 - (t - 3.4) * 0.55) : 0); }
  // Ba: in from behind him, on to the ball, away with it, the shot, arms out
  if (st.ba) { const ba = em.prop('ba', () => folk(BA)), F = ba.userData.folk, from = W2(st.from), pick = W2(st.pick), to = shot.clone().addScaledVector(_v3.subVectors(pick, shot).setY(0).normalize(), 0.3 * kH);
    ba.visible = t > 0.9; let bp, dir;
    if (t < 1.65) { const u = ss(clamp01((t - 0.9) / 0.75)); bp = from.clone().lerp(pick, u); dir = pick.clone().sub(from); }
    else { const u = clamp01((t - 1.65) / 1.45); bp = pick.clone().lerp(to, u); dir = to.clone().sub(pick); }
    ba.position.copy(bp); ba.position.y = floorAt(bp.x, bp.z); ba.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
    const run = t > 0.9 && t < 3.08, ph = (t - 0.9) * 2.4;
    F.stand(); if (run) F.walk(ph, 1.7); else if (t >= 3.08) { const sh = bump(t, 3.0, 3.12, 3.2, 3.4); F.aim('thighR', [-0.03, -Math.cos(0.9 * sh), Math.sin(0.9 * sh)]); F.aim('shinR', [-0.02, -Math.cos(0.6 * sh), Math.sin(0.6 * sh)]);
      const cel = ramp(t, 3.45, 3.75); if (cel > 0) for (const [S, sx] of [['L', 1], ['R', -1]]) { F.aim('arm' + S, [sx * 0.95, 0.25 * cel, 0.2]); F.aim('fore' + S, [sx * 0.9, 0.4 * cel, 0.25]); } }
    F.lookAt(t < 3.1 ? ball.position : P(em, yaw, fy, 0, 1.5, 0), 0.7); F.done(); ba.scale.setScalar(1); }
  const card = em.prop('slipcard', () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.tex('con_slipcard', 640, 200, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c8102e'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = '#fff'; c.font = '900 50px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('GERRARD HAS SLIPPED...', w / 2, 80); c.fillStyle = '#5fd0ff'; c.fillText('...DEMBA BA IS IN HERE!', w / 2, 150); }), transparent: true, depthWrite: false })); return s; });
  card.visible = t > 1.4; P(em, yaw, fy, 0, 2.35, 0.2, card.position); card.scale.set(1.3 * kH, 0.41 * kH, 1);
  em.at(t, 0.15, 'a', () => em.say('THIS DOES NOT SLIP. WE GO TO NORWICH, WE DO THE SAME.')); em.at(t, 0.95, 'b', () => em.say('WHOA—', null, 'boing')); em.at(t, 1.15, 'c', () => em.say('', null, 'thud'));
  em.at(t, 1.5, 'd', () => em.say(' GERRARD HAS SLIPPED!', null, 'whistle')); em.at(t, 2.2, 'e', () => em.say(' ...AND DEMBA BA IS IN HERE!'));
  if (st.ba) em.at(t, 3.1, 'k', () => em.say('', null, 'kick'));
  em.at(t, 3.4, 'f', () => em.say(st.goal ? ' ...AND HE SCORES. 0-1.' : ' ...AND HE\'S GONE. 0-1.', null, 'sadviolin'));
  return { hand: { L: 'open', R: 'open' }, bob: (-0.7 * sit) * kH, flip: -0.55 * sit, full: true };
}
