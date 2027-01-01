// CONNOR'S EMOTES (group C): js/emotes.js hands each its turn (ynwa(em, t), round, jig, slip). Built on common.js
// (shapes, materials and pictures made once and shared; real clothes cut from his own skin) and kitc.js (the jointed
// hand's frame; arms reached exactly).
//
// Made again on 31 December 2026 (js/emotekit/beats.js): each one's beats are written above it.
// YNWA SCARF (5.4s): a knitted bar scarf (the words knitted in, the back in reverse, white-and-red fringes) held up over
// his head between his fists, pulled nearly taut, the ends hanging from his fists and swinging; swaying with the Kop.
// MY ROUND (5s): a pint in each hand: up, together (glass on glass: they touch, exactly), a long pull on one (its rim
// at his bottom lip, the level going down as it tips), AAAH, and the other one held out to you.
// IRISH JIG (5.7s): arms loose by his sides, chin up: hop-steps with the heel flicked up behind, high kicks, a leap
// with a split, a heel click, a rally of taps; a thud on every landing (his feet on the floor, never through it).
// THE SLIP (5.7s): Anfield, April 2014, in the kit (a real shirt and shorts over his clothes, GERRARD and the 8 on the back,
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
import * as B from './beats.js';
import { REST, FIST, SPLAY, SCOOP } from './act.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const lerp = (a, b, k) => a + (b - a) * k;
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _m = new THREE.Matrix4();
const std = (c, o) => K.mat.std(c, o);
const K3 = (t, w) => { const x = t - w + 0.09; return x <= 0 || x >= 0.3 ? 0 : Math.sin(Math.PI * Math.sqrt(x / 0.3)); };      // (a short, sharp give, its top at w: a glass knocked, a gulp)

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
  const n = SC.n, Lt = SC.L * kH, Wf = SC.W * kH, d = gR.distanceTo(gL), Lh = Math.min(Lt - 0.16 * kH, Math.max(0.58 * Lt, d * 1.012)), Le = (Lt - Lh) / 2, sag = d < Lh ? Math.sqrt(3 * d * (Lh - d) / 8) : 0;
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
// the beats: down into his knees with the scarf low, thrown up over his head ("SCARVES UP, KOP!") as he comes on to his toes; a step wide and the Kop's sway, his weight right over one
// leg, then the other, the free foot lifting; down under his chin, pulled tight, his face over the top of it, a nod; thrown up again for the big one, higher, pumped on every sway;
// down under his chin, proud, and away
const SC_UP = { go: [[0, 0, 0, 0], [0.03, 0, -0.08, 0.02], [0.32, 0, 0.02, 0.02, 14], [0.85, 0, 0, 0], [2.3, 0, -0.07, 0.02], [2.64, 0, 0.025, 0.02, 14], [3.05, 0, 0, 0], [4.28, 0, -0.045, 0.01], [4.62, 0.02, 0, 0], [4.95, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [0.02, 13, 0, 0], [0.36, -7, 0, 0], [0.9, 0, 0, 0], [2.28, 12, -5, 0], [2.7, -8, 0, 0], [3.1, 0, 0, 0], [4.28, 7, 5, 0], [4.75, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.03, 13, 6, 0], [0.38, -14, 0, 0], [0.95, -6, 0, 0], [2.28, 10, -6, 0], [2.5, 2, 5, 0], [2.7, -16, 0, 0], [3.2, -8, 0, 0], [4.28, 4, 8, 0], [4.55, -3, -7, 0], [4.9, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.02, 22, 4, 0], [0.36, -20, 0, 0], [0.95, -9, 0, 0], [2.26, 16, -8, 0], [2.48, -3, 10, 4], [2.68, -20, 0, 0], [3.2, -11, 0, 0], [4.26, 5, 14, 0], [4.56, -4, -10, 0], [4.9, 0, 0, 0]],
  R: [[0.62, 0.82, -0.075, 0, 0.06], [4.55, 4.78, 0.075, 0, 0.05]], L: [[0.8, 1.0, 0.07, 0, 0.06], [4.75, 4.97, -0.07, 0, 0.05]] };
const SC_AT = [[0, 0.27, 1.16, 0.33], [0.04, 0.23, 0.98, 0.33], [0.37, 0.41, 1.93, 0.1, 13], [2.28, 0.37, 1.25, 0.34, 11], [2.71, 0.41, 1.95, 0.1, 14], [4.26, 0.37, 1.25, 0.34, 11], [4.72, 0.25, 1.04, 0.33, 9]], _at = [0, 0, 0];
export function ynwa(em, t) {
  const r = em.c.rag, kH = em.kH, yaw = r.yaw, sc = em.prop('scarf', scarfModel), F1 = 0.83, F2 = 0.95;
  const sw = (d) => B.sway(t, F1, 0.86, 2.4, d) - 1.15 * B.sway(t, F2, 2.95, 4.35, d), mid = (d) => (0.5 + 0.5 * Math.cos(4 * Math.PI * F1 * (t - d - 0.86))) * bump(t, 0.8, 1.0, 2.15, 2.4) + (0.5 + 0.5 * Math.cos(4 * Math.PI * F2 * (t - d - 2.95))) * bump(t, 2.9, 3.1, 4.1, 4.35);
  const y = sw(0), pull = bump(t, 2.42, 2.52, 2.56, 2.7) + bump(t, 4.4, 4.5, 4.54, 4.68), G = B.body(em, t, SC_UP, { x: 0.062 * y, y: -0.035 * mid(0), hs: -6 * sw(0.02), hy: -5 * sw(0.05), cs: 9 * sw(0.05), cy: 7 * sw(0.08), cf: 6 * mid(0.06), ns: 9 * sw(0.12), ny: -4 * sw(0.1), nf: 8 * mid(0.1) },
    (F) => { for (const [S, k] of [['R', y], ['L', -y]]) { const u = clamp01((k - 0.5) * 2.4); F[S].up += 0.045 * kH * u; F[S].th += 0.3 * u; } });
  const chant = (t > 0.8 && t < 1.7) || (t > 2.8 && t < 3.9), up = clamp01((B.track(t - 0.03, SC_AT, 3, _at, 12, 0.72)[1] - 1.3) / 0.55), pump = Math.pow(Math.abs(sw(0.04)), 2) * (t > 2.8 ? 1 : 0.5);
  K.face(em, { jaw: chant ? 0.35 + 0.65 * Math.abs(Math.sin(t * 9)) : 0.12, brow: 0.25 + 0.4 * up, smile: 0.55, blink: 0.1 });
  const H = { along: {}, back: {} }, roll = lerp(-0.2, 1.57, clamp01((_at[1] - 0.95) / 0.8)), half = _at[0] + 0.02 * pull, hy = _at[1] + 0.05 * pump * up, hz = _at[2];
  for (const [S, sx] of [['R', -1], ['L', 1]]) {      // (one hand higher than the other as he sways)
    const at = B.on(em, G, 'chest', sx * half, hy + sx * (0.05 * sw(0.1) * -1 + 0.035 * pull * (t > 3 ? 1 : -1)), hz);
    const al = B.way(em, G, -sx * 0.2, Math.sin(roll), Math.cos(roll)).normalize(), bk = B.way(em, G, sx * 0.1, Math.cos(roll), -Math.sin(roll)).normalize();      // (his fists roll over as they go up)
    const [a, b] = KC.gripTo(em, S, at, AT, al, bk, B.way(em, G, sx * lerp(0.75, 0.9, up), lerp(-0.9, -0.2, up), lerp(-0.2, 0.15, up)).normalize(), 0, G.bob); H.along[S] = a; H.back[S] = b; }
  KC.late(em, () => { if (!sc.parent) return; const gR = fist(em, 'R', _v3), gL = fist(em, 'L', _v4);
    layScarf(sc, kH, gR, gL, D(yaw + G.yaw, 0, 0, 1), D(yaw + G.yaw, 1, 0, 0), 2.2 * (sw(0.28) - sw(0.05)) + 0.9 * sw(0.2), t); });
  em.at(t, 0.8, 'a', () => em.say('SCARVES UP, KOP!')); em.at(t, 2.8, 'b', () => em.say("YOU'LL NEVER WALK ALONE!", null, 'cheer'));
  return B.done(em, G, { hand: { L: KC.CURL.rod, R: KC.CURL.rod }, along: H.along, back: H.back });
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
// F: { A, palm, along } (the glass's axis, the palm's way to it, the fingers' way): set here for the glass at `c`, up along `A`; b: how far the fingers point ahead, 0 straight on from his
// forearm. (The hand goes with the forearm, square to the glass: told to face one way whatever the arm did, his wrist was bent to a right angle and the glass left it by up to 11cm)
const _gq = new THREE.Quaternion();
function glassGrip(em, S, c, A, pole, b, fwd, F, bob) {
  const at = HOLD_AT(em, S), An = anatomy(em.c.rag), H = An && An.hands[S], s = H ? H.HL / 0.178 : 1.02 * em.kH, f = _gm.copy(fwd).multiplyScalar(0.9).addScaledVector(Y, -0.2).normalize(), al = F.along, bk = _v5; F.A.copy(A);
  for (let i = 0; i < 4; i++) { al.copy(f).addScaledVector(A, -f.dot(A)).normalize(); _v4.copy(fwd).addScaledVector(A, -fwd.dot(A)).normalize(); al.lerp(_v4, b).normalize(); if (S === 'R') bk.crossVectors(al, A); else bk.crossVectors(A, al); bk.normalize();
    KC.handQ(al, bk, _gq); KC.armTo(em, S, _gt.set(at[0], at[1], at[2]).multiplyScalar(s).applyQuaternion(_gq).negate().add(c), pole, 0, bob, f); }
  F.palm.copy(bk).negate(); return F;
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
// the beats: in with a step to each side, a glass held out to one mate, then the other; back on his heels, the glasses wide, and together over a dip of his knees (SLAINTE!); his weight back on
// his right leg, elbow up, his head going further back with every gulp, the other pint out to the side to balance him; down and forward out of it (AAAH), a shake of the head; a step in
// and the full one's held out to you, then to the lad beside you, the empty one swung wide
const RO = { go: [[0, 0, 0, 0], [0.02, -0.055, -0.012, 0], [0.3, 0.055, -0.006, 0.02], [0.6, -0.01, 0.004, -0.045], [0.84, 0, -0.05, 0.04], [1.02, 0, 0.004, 0.02], [1.24, -0.055, -0.004, -0.045], [2.5, -0.02, -0.05, 0.03], [2.76, -0.055, -0.006, 0.02], [2.98, 0.03, -0.03, 0.14], [3.4, 0.075, -0.008, 0.13], [3.85, 0.015, -0.02, 0.11], [4.2, -0.03, -0.006, 0.02], [4.55, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [0.04, 3, 10, 4], [0.32, 3, -10, -4], [0.62, -5, 0, 0], [0.84, 8, 0, 0], [1.06, 0, 0, 0], [1.24, -7, -9, 5], [2.5, 12, 0, 0], [2.96, 4, -12, -2], [3.42, 5, 12, -5], [3.85, 3, 0, 0], [4.3, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.06, 2, 14, -5], [0.34, 3, -16, 5], [0.62, -9, 0, 0], [0.84, 7, 0, 0], [1.06, -4, 0, 0], [1.26, -8, 12, -4], [1.76, -12, 12, -4], [2.04, -15, 12, -5], [2.32, -18, 11, -5], [2.5, 13, 0, 0], [2.8, 2, 0, 0], [2.98, 7, -20, -4], [3.42, 8, 18, 6], [3.85, 4, -4, 0], [4.3, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.0, 4, 26, 5], [0.28, 4, -28, -5], [0.58, 12, 0, 0], [0.84, 2, 0, -4], [1.08, -6, 6, 3], [1.26, -7, 2, 0], [1.76, -13, 2, 0], [2.04, -18, 2, 0], [2.32, -23, 2, 0], [2.5, 14, 0, 0], [2.68, 4, 20, 5], [2.8, 4, -18, -5], [2.95, -4, 8, 6], [3.38, -3, 22, 8], [3.7, 7, 4, -4], [3.95, -3, -2, 0], [4.35, 0, 0, 0]],
  L: [[0.1, 0.3, 0.05, 0.03, 0.05], [2.86, 3.08, 0.02, 0.21, 0.07], [4.12, 4.36, -0.07, -0.24, 0.05]], R: [[0.36, 0.56, -0.05, 0.02, 0.05], [1.2, 1.38, -0.02, -0.08, 0.04], [3.3, 3.5, 0.02, 0.1, 0.05], [4.34, 4.56, 0.05, -0.04, 0.05]] };
const RO_L = [[0, 0.24, 1.08, 0.32], [0.04, 0.33, 1.26, 0.42], [0.34, 0.27, 1.12, 0.34], [0.6, 0.37, 1.24, 0.3], [0.84, 0.05, 1.3, 0.4], [1.04, 0.2, 1.2, 0.38], [1.28, 0.42, 1.14, 0.26], [2.5, 0.3, 1.08, 0.34], [2.8, 0.25, 1.12, 0.3], [2.98, 0.13, 1.36, 0.6, 12], [3.4, 0.2, 1.34, 0.58, 10], [3.72, 0.22, 1.24, 0.5], [4.08, 0.25, 1.1, 0.32, 9]], RO_R = [[0, -0.24, 1.08, 0.32], [0.06, -0.28, 1.1, 0.33], [0.32, -0.34, 1.26, 0.42], [0.6, -0.37, 1.26, 0.28], [0.84, -0.05, 1.3, 0.4], [1.04, -0.16, 1.24, 0.38], [2.5, -0.24, 1.18, 0.38], [2.7, -0.36, 1.12, 0.36], [2.94, -0.46, 1.16, 0.26], [3.4, -0.4, 1.26, 0.3], [3.75, -0.3, 1.08, 0.36], [4.1, -0.25, 1.1, 0.32, 9]];
export function round(em, t) {
  const r = em.c.rag, kH = em.kH, yaw = r.yaw, gulp = (d) => K3(t - d, 1.78) + K3(t - d, 2.06) + K3(t - d, 2.34), hit = K3(t, 1.0) + 0.6 * K3(t, 2.9);
  const G = B.body(em, t, RO, { y: -0.02 * gulp(0) - 0.025 * hit, cf: -4 * gulp(0.03) + 4 * hit, nf: -5 * gulp(0.05) + 5 * hit, hf: 3 * gulp(0), x: 0.012 * gulp(0.08) }), fwd = D(yaw + G.yaw, 0, 0, 1, new THREE.Vector3()), left = D(yaw + G.yaw, 1, 0, 0, new THREE.Vector3());
  const clink = bump(t, 0.8, 1.0, 1.03, 1.2), drink = bump(t, 1.26, 1.62, 2.42, 2.66), offer = bump(t, 2.98, 3.2, 3.7, 4.0), gone = 1 - ramp(t, em.dur - 0.44, em.dur - 0.28), came = ramp(t, 0.08, 0.24);      // (there once his fingers are round it, away before they let go)
  const tip = drink * (0.45 + 0.42 * ramp(t, 1.65, 2.35) + 0.07 * gulp(0.02)), lvl = 1 - 0.5 * (ramp(t, 1.74, 1.9) + ramp(t, 2.02, 2.18) + ramp(t, 2.3, 2.46)) / 3;
  K.face(em, { jaw: t > 2.72 && t < 3.0 ? 0.9 : offer > 0.3 ? 0.35 + 0.3 * Math.abs(Math.sin(t * 11)) : drink > 0.6 ? 0.22 : t > 0.95 && t < 1.25 ? 0.6 : 0.12, brow: 0.3 + 0.35 * offer, smile: drink > 0.4 ? 0.1 : 0.55, blink: drink > 0.6 ? 0.8 : t > 2.66 && t < 2.84 ? 0.9 : 0.1 });
  // the glasses: each in front of his chest and going with it; together till they touch, exactly; one to his mouth; the other out to you
  const cL = B.track(t - 0.03, RO_L, 3, _at, 10, 0.74), CL = B.on(em, G, 'chest', cL[0], cL[1], cL[2] + 0.02 * gulp(0.1), new THREE.Vector3()), cR = B.track(t - 0.03, RO_R, 3, _at, 10, 0.74), CR = B.on(em, G, 'chest', cR[0], cR[1], cR[2], new THREE.Vector3());
  if (clink > 0) { const m = _v3.copy(CL).add(CR).multiplyScalar(0.5), h = RMAX * kH; CL.lerp(_v4.copy(m).addScaledVector(left, h), clink); CR.lerp(_v4.copy(m).addScaledVector(left, -h), clink); }
  // drinking: the rim on his bottom lip, the glass tipped up to him
  const mouth = KC.fk(em, 'head', r.parts.head.def.center, 0, G.bob, new THREE.Vector3()).addScaledVector(fwd, 0.07 * kH).add(_v3.set(0, -0.06 * kH, 0));
  if (drink > 0) { const A = new THREE.Vector3(0, Math.cos(tip), 0).addScaledVector(fwd, -Math.sin(tip)).normalize(), fp = fwd.clone().addScaledVector(A, -fwd.dot(A)).normalize();
    const lip = mouth.clone().add(_v3.set(0, -0.012 * kH, 0)), cd = lip.addScaledVector(A, -PINT.top * kH).addScaledVector(fp, pintRadius(PINT.top) * kH);
    CR.lerp(cd, drink); }
  const tilts = { L: 0, R: tip }, GF = em._conGF || (em._conGF = { L: { A: new THREE.Vector3(), palm: new THREE.Vector3(), along: new THREE.Vector3() }, R: { A: new THREE.Vector3(), palm: new THREE.Vector3(), along: new THREE.Vector3() } });
  const H = { along: {}, back: {} };
  for (const [S, c] of [['L', CL], ['R', CR]]) { const F = GF[S], dk = S === 'R' ? drink : 0, A = new THREE.Vector3(0, Math.cos(tilts[S]), 0).addScaledVector(fwd, -Math.sin(tilts[S]));
    glassGrip(em, S, c, A, B.way(em, G, (S === 'L' ? 1 : -1) * lerp(0.8, 1, dk), lerp(-0.75, -0.12, dk), lerp(-0.4, 0.15, dk)).normalize(), 0.45 * (1 - dk), fwd, F, G.bob);
    const g = em.prop('pint' + S, pintModel); g.visible = gone > 0.02 && came > 0.02; setPintLevel(g, S === 'R' ? lvl : 1, tilts[S]); g.userData.hold = { S, at: HOLD_AT(em, S) }; g.userData.drink = S === 'R' ? drink : 0;
    H.along[S] = KC.toBody(em, F.along); H.back[S] = KC.toBody(em, _v.copy(F.palm).negate()); }
  // (each glass in its hand once the body's moved: on his own hand as it's turned now (js/anatomy.js), always the same spot in his palm, so it can't slip; stood up straight (or tipped as he
  // drinks) as far as it can turn in his fingers, 14 degrees, where his wrist didn't quite get there)
  KC.late(em, () => { for (const S of ['L', 'R']) { const g = em.props['pint' + S], F = GF[S]; if (!g || !g.parent) continue;
    const Fh = KC.handFrame(em, S, _hfC[S]), at = g.userData.hold.at, own = _v3.copy(Fh.x).multiplyScalar(S === 'R' ? -1 : 1), off = own.angleTo(F.A), A = own.lerp(F.A, off > 1e-4 ? Math.min(1, 0.25 / off) : 1).normalize(), pa = _v4.copy(Fh.back).negate().addScaledVector(A, Fh.back.dot(A)).normalize();
    g.position.set(at[0], at[1], at[2]).multiplyScalar(Fh.s).applyQuaternion(Fh.q).add(Fh.wr);
    _v2.crossVectors(A, pa).normalize(); g.quaternion.setFromRotationMatrix(_m.makeBasis(_v2, A, pa)); g.scale.setScalar(kH * Math.max(0.01, gone * came)); oppose(em, S); } });
  em.at(t, 1.0, 'c', () => em.say('SLÁINTE!', null, 'clink'));
  for (const [k, w] of [['g1', 1.78], ['g2', 2.06], ['g3', 2.34]]) em.at(t, w, k, () => em.say('', null, 'gulp'));
  em.at(t, 2.68, 'h', () => em.say('AAAH.', null, 'ahh')); em.at(t, 3.05, 'b', () => em.say('MY ROUND, LADS!'));
  return B.done(em, G, { hand: { L: GLASS_HAND, R: GLASS_HAND }, along: H.along, back: H.back });
}

// ======================================================================= IRISH JIG
// the beats: up on the balls of his feet, a toe pointed; four hop-steps going off to his right, the other heel flicked up behind him; seven quick steps across to his left, one foot
// tucking in behind the other; a high kick each side; a leap with one leg shot out in front and the other heel under him; a heel click; the rally, both feet battering; a stamp, and a
// fist up for the Reds. His arms stay down by his sides, loose, and shake with it. JF: when each foot sets off and lands, and by how much (metres on a 1.68m body)
const JB = 0.23, HOPS = [0.32, 0.55, 0.78, 1.01], SEV = 1.3, SV = 0.115, KICK = [2.16, 2.52], LEAP = [2.96, 3.38], CLICK = [3.5, 3.84], RAL = 3.94, RB = 0.1;      // (each hop-step; the sevens and their beat; each kick; off and down; the rally)
const JI = { heels: 0,
  go: [[0, 0, 0, 0], [0.02, 0.03, -0.02, 0], [0.2, 0, 0.012, 0.01, 14], [0.32, -0.055, 0, 0.01], [0.55, -0.1, 0, 0], [0.78, -0.15, 0, 0], [1.01, -0.19, 0, 0], [1.24, -0.16, -0.045, 0], [1.34, -0.05, 0.01, 0, 7], [1.62, 0.09, 0.01, 0, 7], [1.88, 0.2, 0.01, 0], [2.08, 0.2, -0.04, 0], [2.18, 0.15, 0, -0.02], [2.5, 0.04, 0, -0.02], [2.8, 0.02, -0.1, 0.02, 14], [2.93, 0, 0, 0.03, 16], [3.36, 0, -0.1, 0.02, 16], [3.48, 0, 0, 0, 18], [3.82, 0, -0.08, 0, 16], [3.94, 0, 0, 0, 16], [4.68, 0.02, -0.05, 0.02], [4.8, 0.03, 0.02, 0.03], [4.93, 0.03, -0.03, 0.03], [5.05, 0.02, 0.02, 0.03], [5.25, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [0.24, -3, -8, 0], [1.24, 5, 10, 0], [1.36, -2, 22, 0], [2.08, 5, 0, 0], [2.2, -8, 8, 0], [2.52, -8, -8, 0], [2.8, 11, 0, 0], [2.95, -6, 0, 0], [3.36, 12, 0, 0], [3.5, 0, 0, -9], [3.8, 9, 0, 0], [3.98, -2, 9, 0], [4.3, -2, -9, 0], [4.68, 9, 8, 0], [4.8, -5, -6, 0], [5.1, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.1, -5, 0, 0], [1.24, 5, -6, 0], [1.36, -6, -12, 0], [2.08, 3, 0, 0], [2.2, -6, -8, 0], [2.52, -6, 8, 0], [2.8, 10, 0, 0], [2.95, -12, 0, 0], [3.36, 9, 0, 0], [3.5, -4, 0, 14], [3.8, 8, 0, 0], [3.98, -6, -8, 0], [4.3, -6, 8, 0], [4.68, 9, 10, 0], [4.8, -12, -16, -4], [5.05, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.04, 12, -10, 0], [0.26, -9, -6, 0], [0.5, -6, -26, -5], [1.2, 2, 0, 0], [1.34, -7, 26, 5], [2.05, 0, 0, 0], [2.2, -8, 0, 5], [2.52, -8, 0, -5], [2.8, 7, 0, 0], [2.95, -12, 0, 0], [3.36, 9, 0, 0], [3.5, -5, -20, 10], [3.8, 13, -6, 0], [4.02, 8, 8, 0], [4.3, -4, -8, 6], [4.66, 9, 0, 0], [4.8, -16, -6, -5], [5.05, 0, 0, 0]],
  R: [[0.02, 0.2, 0, 0.2, 0.05], [0.32, 0.53, -0.11, -0.2, 0], [0.78, 0.99, -0.1, 0, 0], [1.3, 1.41, 0.24, -0.11, 0.06], [1.53, 1.64, 0.13, 0, 0.06], [1.76, 1.87, 0.13, 0, 0.06], [1.99, 2.1, -0.1, 0.11, 0.05], [2.16, 2.5, -0.19, 0, 0], [4.72, 4.86, -0.02, 0.1, 0.12], [5.12, 5.3, 0.02, -0.1, 0.05]],
  L: [[0.55, 0.76, -0.1, 0, 0], [1.01, 1.22, -0.09, 0, 0], [1.415, 1.525, 0.13, 0.02, 0.05], [1.645, 1.755, 0.13, 0, 0.05], [1.875, 1.985, 0.12, 0, 0.05], [2.52, 2.86, -0.19, -0.02, 0]] };
const JARM = (S) => ({ a: [[0, 3, 8, 12, 0.1], [0.05, -4, 9, 15, 0], [1.24, 5, 10, 22, 0.1], [1.4, -5, 8, 13, 0], [2.78, 12, 12, 30, 0.1], [2.95, -14, 13, 12, 0], [3.36, 9, 12, 30, 0.1], [3.5, -6, 14, 12, 0], [3.8, 6, 10, 26, 0.1], ...(S === 'R' ? [[4.6, 16, 14, 60, 0.2], [4.74, 152, 22, 22, 0.1, 16], [4.94, 128, 26, 62, 0.1, 15], [5.06, 150, 22, 24, 0.1, 16], [5.24, 4, 9, 14, 0.1, 10]] : [[4.7, 4, 9, 22, 0.1], [4.8, -8, 12, 30, 0.1], [5.02, 2, 8, 12, 0.1]])],
  b: S === 'R' ? [[0, 1, 0, 0.12], [4.72, 0.7, 0.1, -0.6], [5.24, 1, 0, 0.12]] : [[0, 1, 0, 0.12]], h: [[0, REST], [0.06, FIST], [5.3, REST]] });
const JARMS = { L: JARM('L'), R: JARM('R') };
const JLAND = [...HOPS.map((h) => h + 0.21), ...[1, 2, 3, 4, 5, 6].map((i) => SEV + i * SV), 2.5, 2.86, LEAP[1], CLICK[1], ...[1, 2, 3, 4, 5, 6].map((i) => RAL + i * RB), 4.86];      // (every landing)
const fly = (t, a, b) => (t <= a || t >= b ? 0 : 4 * (t - a) * (b - t) / ((b - a) ** 2));      // (off the floor and down again under gravity: 1 at the top)
export function jig(em, t) {
  const kH = em.kH, hopk = (i) => fly(t, HOPS[i], HOPS[i] + 0.2), hop = 0.075 * (hopk(0) + hopk(1) + hopk(2) + hopk(3)) + 0.055 * (fly(t, KICK[0] + 0.03, KICK[0] + 0.31) + fly(t, KICK[1] + 0.03, KICK[1] + 0.31)) + 0.24 * fly(t, LEAP[0], LEAP[1]) + 0.17 * fly(t, CLICK[0], CLICK[1]);
  const rl = clamp01((t - RAL) / RB / 7), ri = Math.floor((t - RAL) / RB), ru = (t - RAL) / RB - ri, bat = rl > 0 && rl < 1 ? Math.sin(Math.PI * ru) : 0, sev = t > SEV && t < SEV + 7 * SV ? Math.abs(Math.sin(Math.PI * (t - SEV) / SV)) : 0, toes = bump(t, 0.05, 0.24, 4.6, 4.78);
  let shake = 0; for (const l of JLAND) { const x = t - l; if (x > 0 && x < 0.4) shake += Math.exp(-x * 11) * Math.sin(x * 26); }
  const G = B.body(em, t, JI, { y: hop + 0.012 * sev, cf: 3.5 * shake, nf: 4.5 * shake, cs: 3 * bat * (ri % 2 ? 1 : -1), hs: -4 * bat * (ri % 2 ? 1 : -1), hf: 1.5 * shake }, (F, Gb) => {
    for (const S of ['L', 'R']) F[S].th = Math.max(F[S].th, 0.42 * toes);      // (up on the balls of his feet all the way)
    F.bob += 0.06 * kH * toes;
    // hop on one, the other heel flicked up behind
    HOPS.forEach((h, i) => { const O = i % 2 ? 'R' : 'L', S = i % 2 ? 'L' : 'R', k = bump(t, h - 0.02, h + 0.08, h + 0.12, h + 0.22); if (t > h && t < h + 0.24) { F[O].up += 0.075 * kH * hopk(i); F[O].th += 0.25 * hopk(i); B.swing(em, Gb, S, k, 12, 108, 4, 62); } });
    // the high kicks: the leg dead straight, the toes pointed, a hop on the other
    KICK.forEach((h, i) => { const S = i ? 'L' : 'R', O = i ? 'R' : 'L', x = (t - h) / 0.34; if (x > 0 && x < 1) { F[O].up += 0.055 * kH * fly(t, h + 0.03, h + 0.31); B.swing(em, Gb, S, bump(x, 0, 0.34, 0.66, 1), 88 * Math.sin(Math.PI * Math.min(1, x * 1.06)), 6 + 40 * (1 - ramp(x, 0, 0.35)), 3, 44); } });
    // the leap, and the heel click
    const lp = (t - LEAP[0]) / (LEAP[1] - LEAP[0]); if (lp > 0 && lp < 1) { const k = bump(lp, 0, 0.36, 0.66, 1), u = 0.24 * kH * fly(t, LEAP[0], LEAP[1]); F.L.up += u; F.R.up += u; B.swing(em, Gb, 'R', k, 82, 5, 2, 46); B.swing(em, Gb, 'L', k, -14, 96, 4, 62); }
    const ck = (t - CLICK[0]) / (CLICK[1] - CLICK[0]); if (ck > 0 && ck < 1) { const k = bump(ck, 0, 0.36, 0.66, 1), u = 0.17 * kH * fly(t, CLICK[0], CLICK[1]), cl = bump(ck, 0.36, 0.47, 0.5, 0.64); F.L.up += u; F.R.up += u; B.swing(em, Gb, 'R', k, 6, 26, 34 - 3 * cl, 40); B.swing(em, Gb, 'L', k, 6, 26, -22 + 9 * (cl - 1), 40); }
    if (bat > 0) { const S = ri % 2 ? 'L' : 'R'; F[S].up += 0.085 * kH * bat; F[S].z += 0.05 * kH * bat; F[S].th += 0.15 * bat; } });
  for (const [S, sx] of [['L', 1], ['R', -1]]) B.arm(em, G, S, JARMS[S], { e: 9 * shake + 5 * bat, f: -4 * shake + 2.5 * sx * bat * (ri % 2 ? 1 : -1), o: 3 * Math.abs(shake) + 6 * fly(t, LEAP[0], LEAP[1]) });
  K.face(em, { brow: 0.4 + 0.3 * fly(t, LEAP[0], LEAP[1]), smile: 0.6, jaw: t > 0.4 && t < 0.9 ? 0.6 : t > 4.72 && t < 5.1 ? 0.75 : 0.12 + 0.25 * fly(t, LEAP[0], LEAP[1]), blink: 0.5 * bump(t, 3.36, 3.4, 3.44, 3.5) });
  JLAND.forEach((w, i) => em.at(t, w, 'l' + i, () => em.say('', null, 'thud')));      // (a thud on every landing)
  em.at(t, 0.4, 'a', () => em.say(' DIDDLY-AYE!')); em.at(t, 4.74, 'b', () => em.say('UP THE REDS!'));
  return B.done(em, G);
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
// the beats: on his toes, arms low and wide (nothing's slipping here), his eyes on the ball all the way in; his right foot up to trap it, it goes, and so does the other: arms round like
// windmills, down on his backside, his heels bouncing; sat up, twisted round to find Ba going past behind him, an arm out after him, his heels scrabbling at the grass; a hand down, a foot
// under him, up and round towards the goal, a step after him, an arm out... and it's in: both hands to his head, his knees going; round to you, doubled over, hands on his knees, a shake of the head
const SL = { go: [[0, 0, 0, 0], [0.02, 0.05, -0.05, 0], [0.24, -0.05, -0.03, 0.02], [0.48, 0.055, -0.035, 0.01], [0.86, 0.02, 0.01, -0.02], [1.5, 0, 0, 0], [2.4, 0.04, -0.12, 0.12], [2.84, 0, -0.05, 0.04], [3.08, 0.03, -0.02, -0.12], [3.4, 0, 0.01, -0.1], [3.66, 0, -0.1, -0.1], [3.98, 0.03, -0.05, -0.04], [4.24, 0, -0.1, -0.02], [4.85, -0.03, -0.03, 0], [5.2, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [0.04, 8, 14, 0], [0.5, 9, 4, 0], [0.84, -6, 0, 0], [0.92, -34, -10, 6, 13], [1.2, -20, 0, 0, 14], [1.5, -14, -24, 0], [2.3, 0, -20, 0], [2.42, 26, -40, 0], [2.7, 14, -78, 0], [3.4, -4, -78, 0], [3.68, 12, -70, 0], [3.94, 8, -20, 0], [4.2, 22, 0, 0], [4.85, 4, 0, 0], [5.2, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.04, 8, 8, 4], [0.26, 8, 4, -4], [0.5, 14, 0, 4], [0.84, -8, 0, 0], [0.9, -30, 22, -14, 13], [1.18, 16, -8, 0, 14], [1.36, -8, 0, 0], [1.5, 0, -30, -8], [2.3, 10, -10, 0], [2.42, 26, 0, 8], [2.72, 12, -4, 0], [3.02, 14, 16, 0], [3.36, -12, 0, 0], [3.68, 14, 0, 0], [3.94, 12, 14, 0], [4.2, 34, 0, 0], [4.85, 2, 0, 0], [5.2, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.0, 6, 44, 0], [0.3, 14, 34, 0], [0.56, 30, 12, 0], [0.84, 8, 0, 0], [0.92, -26, 0, 8], [1.16, 18, 0, 0, 15], [1.38, 2, 24, 0], [1.56, -6, -72, 0], [2.26, 14, -30, 0], [2.46, -8, -80, 0], [3.4, -22, -70, 0], [3.7, 20, -56, 0], [3.94, 6, -6, 0], [4.24, 4, 0, 0], [4.62, -10, 6, 8], [4.86, -6, 0, 0], [5.2, 0, 0, 0]],
  R: [[0.3, 0.46, -0.05, 0, 0.04], [0.58, 0.86, 0.03, 0.2, 0.2], [2.4, 2.62, 0.09, -0.32, 0.08, -60], [3.0, 3.2, 0.03, -0.18, 0.07, -18], [3.9, 4.14, -0.1, 0.3, 0.06, 78]],
  L: [[0.08, 0.28, 0.06, 0.02, 0.04], [2.56, 2.8, -0.14, 0.1, 0.09, -74], [3.72, 3.96, 0.08, -0.12, 0.06, 74]] };
const SLARM = { L: { a: [[0, 3, 8, 12, 0.1], [0.03, 24, 30, 44, 0.1], [0.3, 12, 36, 34, 0], [0.62, 18, 40, 40, 0], [0.86, 60, 60, 40, 0, 18], [0.96, 150, 40, 30, 0, 14], [1.1, -40, 30, 20, 0, 18], [2.6, 10, 18, 60, 0.1], [2.84, 20, 14, 80, 0.1], [3.04, 78, 10, 22, 0, 13], [3.36, 90, 40, 60, 0], [4.1, 24, 14, 50, 0.1], [4.24, 30, 16, 26, 0.1], [4.86, 6, 10, 24, 0.1], [5.2, 3, 8, 12, 0.1]], b: [[0, 1, 0, 0.12], [0.1, 0.4, 0.9, 0.1], [0.9, 0.6, 0.2, 0.6], [2.6, 1, 0.1, 0.1], [3.04, 0.6, 0.8, 0], [4.1, 0.6, 0.5, 0.6], [4.86, 1, 0, 0.12]], h: [[0, REST], [0.05, SPLAY], [2.62, REST], [3.04, SPLAY], [3.62, SCOOP], [4.24, SPLAY], [4.9, REST]] },
  R: { a: [[0, 3, 8, 12, 0.1], [0.06, 20, 34, 40, 0.1], [0.36, 10, 32, 30, 0], [0.6, 8, 44, 34, 0], [0.86, 20, 90, 20, 0, 18], [0.98, 110, 70, 40, 0, 14], [1.1, -40, 30, 20, 0, 18], [1.52, 64, 44, 24, 0, 14], [1.86, 72, 52, 60, 0, 13], [2.04, 70, 48, 12, 0, 15], [2.28, -20, 20, 20, 0], [2.6, -10, 16, 60, 0.1], [2.84, 30, 14, 90, 0.1], [3.34, 90, 40, 60, 0], [4.14, 24, 14, 50, 0.1], [4.28, 30, 16, 26, 0.1], [4.88, 6, 10, 24, 0.1], [5.2, 3, 8, 12, 0.1]], b: [[0, 1, 0, 0.12], [0.1, 0.4, 0.9, 0.1], [0.9, 0.6, 0.2, 0.6], [1.52, 0.3, 0.9, 0], [2.6, 1, 0.1, 0.1], [4.1, 0.6, 0.5, 0.6], [4.86, 1, 0, 0.12]], h: [[0, REST], [0.08, SPLAY], [1.86, SCOOP], [2.04, SPLAY], [2.62, REST], [3.56, SCOOP], [4.28, SPLAY], [4.92, REST]] } }, SLA = {};
const FULL = { full: true }, mix3 = (a, x, y, z, k) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; a[0] = lerp(a[0] / l, x, k); a[1] = lerp(a[1] / l, y, k); a[2] = lerp(a[2] / l, z, k); return a; };
export function slip(em, t, kitRag) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, fy = floorAt(r.root.x, r.root.z), yaw = r.yaw, st = plan(em, 'slip', slipPlan);

  // the kit on: shirt, shorts, the armband; red socks painted up to the shorts
  const kin = ramp(t, 0, 0.3);
  for (const [k, spec] of [['lfc_shirt', shirtSpec], ['lfc_shorts', shortsSpec], ['lfc_band', bandSpec]]) K.wear(em, em.prop(k, () => K.garment(em, k, spec(r))), kin);      // (kept as props: made afresh each picture, there were hundreds of them on him by the end)
  // (red from the socks up under the shorts: no jeans showing at the knee, or up the shorts as he sits)
  if (kitRag) { const V = kitPlan(r), bb = r.paintBB; kitRag(em, 0xc8102e, 0.07, bb ? Math.min(0.56, (V.hip - bb.min) / bb.h) : 0.31); }
  // how low he is: sat on the floor from the slip till he gets a foot under him
  const G0 = r.parts.pelvis.def, hipY = r.parts.uLegL.def.a.y / kH, down = -(hipY - 0.13), add = SLA; void G0;
  const fall = t < 0.86 ? 0 : t < 1.19 ? Math.pow((t - 0.86) / 0.33, 1.7) : 1, up = ramp(t, 2.42, 2.84), low = fall * (1 - up), bounce = 0.05 * Math.max(0, fly(t, 1.19, 1.36)) + 0.015 * fly(t, 1.36, 1.46), ped = bump(t, 1.62, 1.75, 2.3, 2.45), pd = Math.sin((t - 1.62) * 15.5) * ped, sob = bump(t, 4.0, 4.2, 4.9, 5.2) * Math.sin((t - 4.0) * 9);
  add.y = down * low + bounce; add.z = -0.2 * low; add.hs = 3 * pd; add.cs = -5 * pd; add.cf = 2.5 * sob; add.nf = 3 * sob; add.ny = 7 * bump(t, 4.1, 4.3, 4.9, 5.15) * Math.sin((t - 4.1) * 8.5);
  const G = B.body(em, t, SL, add, (F) => { if (low > 0.02) { F.L.th = F.R.th = 0;
      // (his right foot shoots off the ball and up, his left skids out from under him; down: both heels bounce, then scrabble at the grass)
      const f = ramp(t, 0.84, 1.08) * (1 - up), kick = bump(t, 0.86, 1.06, 1.16, 1.42), hit = fly(t, 1.2, 1.44); F.R.z += (0.52 - 0.07 * pd) * kH * f; F.L.z += (0.4 + 0.09 * pd) * kH * f; F.R.up += (0.5 * kick + 0.1 * hit + 0.06 * Math.max(0, pd)) * kH; F.L.up += (0.16 * kick + 0.14 * hit + 0.07 * Math.max(0, -pd)) * kH; F.R.x -= 0.05 * kH * f; F.L.x += 0.07 * kH * f; F.R.th = -0.5 * f - 0.3 * kick; F.L.th = -0.4 * f; } });
  for (const [S, sx] of [['L', 1], ['R', -1]]) B.arm(em, G, S, SLARM[S], { f: (S === 'L' ? 1 : -1) * 9 * pd, e: 6 * sob });
  // down on his hands behind him; then both to his head
  const prop = { L: bump(t, 1.08, 1.22, 2.55, 2.75), R: bump(t, 1.08, 1.22, 1.55, 1.75) + bump(t, 2.26, 2.4, 2.55, 2.72) }, head = { L: bump(t, 3.4, 3.62, 4.02, 4.22), R: bump(t, 3.34, 3.54, 4.06, 4.28) };
  const knees = bump(t, 4.16, 4.36, 4.72, 4.95);
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    if (knees > 0) { const d = r.parts['uLeg' + S].def; K.reach(em, S, K.onPart(em, 'uLeg' + S, _v.copy(d.a).lerp(d.b, 0.8).add(_v2.set(sx * 0.015, 0, 0.08).multiplyScalar(kH)), G.bob, _v), 0.075, knees, [1.1, 0.1], G.bob); mix3(G.along[S], -sx * 0.35, -0.5, 0.75, knees); mix3(G.back[S], sx * 0.2, 0.7, 0.6, knees); }
    if (prop[S] > 0) { K.reach(em, S, P(em, yaw, fy, sx * 0.36 + G.x + (S === 'L' ? -0.02 : 0.02) * pd, 0.05, G.z - 0.24 - 0.1 * sx * Math.sin(-G.yaw)), 0.1, prop[S], [0.9, 0.3], G.bob); const h = ramp(prop[S], 0.3, 0.9); mix3(G.along[S], sx * 0.75, -0.12, -0.6, h); mix3(G.back[S], 0, 1, -0.2, h); }
    if (head[S] > 0) { K.reach(em, S, B.onHead(em, G, sx * 0.075, 0.13, 0.0, _v), 0.085, head[S], [1, 0], G.bob); const h = ramp(head[S], 0.3, 0.9), c = Math.cos(G.yaw), s = Math.sin(G.yaw); mix3(G.along[S], -sx * 0.7 * c, 0.6, sx * 0.7 * s, h); mix3(G.back[S], sx * 0.5 * c, 0.75, -sx * 0.5 * s, h); } }
  K.face(em, { jaw: t > 0.9 && t < 1.35 ? 1.1 : t > 1.6 && t < 2.3 ? 0.25 + 0.3 * Math.abs(Math.sin(t * 8)) : t > 3.36 && t < 4.1 ? 0.8 : 0.15, brow: t < 0.85 ? -0.2 : t < 1.4 ? 0.9 : -0.6, surprise: bump(t, 0.86, 0.95, 1.4, 1.6), sad: ramp(t, 3.4, 3.7), blink: Math.max(bump(t, 1.16, 1.2, 1.26, 1.36), 0.75 * bump(t, 3.7, 3.85, 4.9, 5.1), 0.1) });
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
  return B.done(em, G, FULL);
}
