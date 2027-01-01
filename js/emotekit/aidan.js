// AIDAN O's emotes (js/emotes.js calls these with its EmotePlayer, `em`, and the emote's clock, `t`). Each returns the
// emote's hand shapes and whole-body moves, as emotes.js expects. Every pint is the game's one pint (js/pint.js),
// held the way emotes.js holdGlass() holds a glass; everything else is built once and shared by every body (kitb.js).
//
//   GUINNESS DREAM  a pint appears in each hand in a golden shimmer (it's a dream); six of them, a hand at a time:
//                   up, tipped back, drained, down with a foam moustache growing on his lip; each empty refills itself
//                   (the surge settling, a shimmer). Drunker every pint (eyes going, swaying). A burp, a wobble, and
//                   down he goes flat on his back like a plank, BOTH PINTS HELD UP LEVEL (not a drop spilt), stars and
//                   little golden harps going round his head. The dream fades (the glasses go in a shimmer), and he
//                   springs back up: "I'M GRAND!"
//   SPLIT THE G     a fresh pint held up to the light, checked; one long pull, eyes shut; down... a drumroll as he
//                   checks... the line's dead centre of the G: the pint swells up huge and glowing in front of him, a
//                   gold ring on the line, sparkles; he points at it, fist pump; it shrinks back into his hand
//   JUST THE ONE    a pint, a proper stagger: weight going from foot to foot, a step out to catch himself, the pint
//                   sloshing (stout flicking out of it), hiccups that jolt his shoulders, eyes half shut, an arm round
//                   a mate who isn't there; downs the last of it: "SAME AGAIN?"
//   3AM KEBAB       a doner in pitta (shaved meat, salad, chilli and garlic sauce) in its paper, and a tray of chips
//                   with a wooden fork: big bites (it gets shorter), chewing, a drip of chilli sauce lands on his top,
//                   chips dropping off the tray onto the floor; wipes his mouth on his hand
import * as THREE from 'three';
import { pintModel, setPintLevel, setPintSurge, pintRadius, PINT } from '../pint.js';
import { guinnessHarp, guinnessWord } from '../brands.js';
import * as K from './kitb.js';
import * as W from './footwork.js';
import { hands, feet, shape, spring, bump, REST, SPLAY, FIST, POINT } from './act.js';
const { ramp, lin, ss, pulse, mixv, lerp, clamp01, outBack, outCubic, hash, X, Y, Z } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion();

// ---------------------------------------------------------------- shared pieces
// a sparkle: a four-pointed glint
const sparkTex = () => K.tex('aidan_spark', 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,215,90,0.55)'); gr.addColorStop(1, 'rgba(255,200,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,240,0.95)'; for (const [w, h] of [[3, 30], [30, 3]]) { g.beginPath(); g.ellipse(32, 32, w, h, 0, 0, 7); g.fill(); } });
const sparkMat = () => K.once('aidan_sparkMat', () => new THREE.SpriteMaterial({ map: sparkTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
function sparkles(n) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const s = new THREE.Sprite(sparkMat()); s.visible = false; g.add(s); } return g; }
// sparkles round a point: k 0..1 through the shimmer, r how far out
function drawSparkles(g, at, k, r, size, t, seed = 0) { g.position.copy(at); const n = g.children.length, on = k > 0 && k < 1;
  for (let i = 0; i < n; i++) { const s = g.children[i]; s.visible = on; if (!on) continue; const a = i * 2.39996 + seed + t * 2.2, rr = r * (0.4 + 0.6 * hash(i + seed)) * (0.6 + 0.4 * k);
    s.position.set(Math.cos(a) * rr, (hash(i * 3 + seed) - 0.3) * r * 1.4 + k * r * 0.5, Math.sin(a) * rr); s.scale.setScalar(size * Math.sin(Math.PI * clamp01(k * 1.15 - hash(i + 7) * 0.15)) * (0.6 + 0.6 * hash(i + 11))); } }
// a five-pointed star, puffy (bevelled)
const starGeo = () => K.geo('aidan_star', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.012 : 0.03; (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * rr, Math.sin(a) * rr); } s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 }); g.translate(0, 0, -0.003); return g; });
const harpTex = () => K.tex('aidan_harp', 96, 128, (g, w, h) => { guinnessHarp(g, w, h, 'both', '#e8c15a', '#f6dd8c'); });
// dizzy: stars and little golden harps going round his head
function dizzyMesh() { const g = new THREE.Group(), m = K.phong('aidan_starGold', { color: 0xffd23a, emissive: 0x6a4a00, shininess: 80, specular: 0xffffff });
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(starGeo(), m); s.name = 's' + i; g.add(s); }
  for (let i = 0; i < 3; i++) { const h = new THREE.Sprite(K.once('aidan_harpMat', () => new THREE.SpriteMaterial({ map: harpTex(), transparent: true, depthWrite: false }))); h.name = 'h' + i; g.add(h); }
  return g; }
function drawDizzy(g, head, t, k, kH) { g.visible = k > 0.01; if (!g.visible) return; g.position.copy(head).add(_v.set(0, 0.2 * kH, 0)); g.scale.setScalar(kH * k);
  for (let i = 0; i < 5; i++) { const s = g.children[i], a = t * 3.1 + i * Math.PI * 2 / 5; s.position.set(Math.cos(a) * 0.2, Math.sin(a * 2 + i) * 0.025, Math.sin(a) * 0.2); s.rotation.set(0.3, -a + t * 4, Math.sin(t * 5 + i) * 0.4); }
  for (let i = 0; i < 3; i++) { const h = g.getObjectByName('h' + i), a = -t * 2.3 + i * Math.PI * 2 / 3; h.position.set(Math.cos(a) * 0.15, 0.05 + Math.sin(t * 4 + i) * 0.02, Math.sin(a) * 0.15); h.scale.set(0.045, 0.06, 1); } }
// a creamy Guinness moustache along his top lip: a row of little blobs, thicker in the middle, drooping at the ends
const foamGeo = () => K.vcGeo('aidan_foam', () => { const p = [];
  for (let i = 0; i < 11; i++) { const u = (i - 5) / 5, r = 0.0062 * (1 - u * u * 0.45) * (0.9 + 0.2 * hash(i)); p.push(K.part(new THREE.SphereGeometry(r, 8, 6), i % 3 ? 0xf3e6c4 : 0xfbf3df, [u * 0.026, -u * u * 0.007 + (hash(i + 3) - 0.5) * 0.002, (1 - u * u) * 0.004], [0, 0, 0], [1, 0.8, 0.7])); }
  for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 3; p.push(K.part(new THREE.SphereGeometry(0.0034, 6, 4), 0xe8d6ae, [u * 0.022, -0.004 - u * u * 0.004, 0.002], [0, 0, 0], [1, 0.7, 0.6])); }      // (the tan line under it)
  return p; });
// the upper lip (on his own face, measured off his model: kitb.js faceOf)
function lip(em, out, q) { return K.mouthNow(em, 0.012, 0.003, out, q); }
// something worn: placed on a body part after the body has moved (so it never trails it)
function wear(em, p, part, x, y, z, rx = 0, ry = 0, rz = 0, sc = 1) {
  K.late(em, () => { if (!p.parent) return; const r = em.c.rag, kH = em.kH; r.partQuat(part, p.quaternion); p.quaternion.multiply(_q.setFromEuler(new THREE.Euler(rx, ry, rz)));
    r.pos(part, p.position).add(_v.set(x * kH, y * kH, z * kH).applyQuaternion(r.partQuat(part, _q))); p.scale.setScalar(kH * sc); });
}

// ---------------------------------------------------------------- GUINNESS DREAM
const G_T0 = 0.35, G_D = 0.6, G_N = 6, G_END = G_T0 + G_N * G_D;      // (the six pints: 0.35s .. 3.95s)
// one hand's pint at time t: how far it's come up to the mouth, tipped, how full, the surge of a refill, shimmer
function pintState(t, S) {
  const mine = [0, 1, 2, 3, 4, 5].filter(i => (i % 2 ? 'L' : 'R') === S); let st = { up: 0, tilt: 0, lvl: 1, surge: 1, shim: -1, i: -1 };
  for (const i of mine) { const a = G_T0 + i * G_D; if (t < a) break; const ph = (t - a) / G_D;
    if (ph <= 1) { const up = ramp(ph, 0, 0.24) * (1 - ramp(ph, 0.74, 1)); st = { up, tilt: 1.38 * ramp(ph, 0.18, 0.42) * (1 - ramp(ph, 0.7, 0.86)), lvl: 1 - lin(ph, 0.28, 0.7), surge: 1, shim: -1, i }; }
    else if (i === mine[mine.length - 1]) st = { up: 0, tilt: 0, lvl: 0, surge: 1, shim: -1, i };
    else { const e = a + G_D, k = lin(t, e + 0.05, e + 0.45); st = { up: 0, tilt: 0, lvl: k, surge: lin(t, e + 0.05, e + 0.95), shim: lin(t, e, e + 0.6), i }; } }
  return st;
}
// how he moves (made again 31 December 2026; the pints, what's said and when as they were):
//   0.0  the pints are there: he looks from one to the other, can't believe it
//   0.35 six of them, 0.6 s each: on to that hip, a step with it, right back to drain it, the other held ready; each one leaves him further over and his feet further off
//   3.95 the burp comes up from his knees; he steadies himself, comes up on his toes... 4.3 and over he goes, flat on his back, both pints held up level
//   4.95 the room's spinning: his knees up and rolling one way, his head the other; 5.75 the pints fade and his arms flop
//   5.86 knees in to his chest and up he springs: I'M GRAND, arms out, a stagger one way and the other, a nod
const _gf = feet(), _gh = hands();
export function guinness(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, D = em.dur || 7.5, st0 = W.stood(em);
  const drunk = clamp01((t - G_T0) / (G_END - G_T0 + 0.4)) ** 1.2, fall = ramp(t, 4.3, 4.78), lieT = t - 4.78, kip = ramp(t, 6.0, 6.38), gone = 5.75, down = fall * (1 - kip), up1 = 1 - ramp(t, 4.2, 4.4), again = ramp(t, 6.2, 6.42);
  const each = (d, a, b, c, e, alt) => { let v = 0; for (let i = 0; i < G_N; i++) { const q = G_T0 + i * G_D; v += (alt ? (i % 2 ? 1 : -1) : 1) * (0.6 + 0.08 * i) * bump(t - d, q + a, q + b, q + c, q + e); } return v; };
  const side = (d) => each(d, -0.06, 0.2, 0.42, 0.64, true), back = (d) => each(d, 0.08, 0.26, 0.4, 0.56, false), slosh = Math.sin(t * 2.3) * 0.5 * drunk * up1, burp = bump(t, 3.94, 4.04, 4.08, 4.24), teeter = bump(t, 4.14, 4.28, 4.34, 4.5), see = bump(t, 0.0, 0.1, 0.2, 0.36);
  const spin = (d) => Math.sin((t - d - 4.95) * 4.6) * bump(t, 4.85, 5.15, 5.7, 5.9), tuck = bump(t, 5.8, 5.98, 6.02, 6.2), grand = spring(t, 6.16, 13, 0.55) * (1 - ramp(t, 6.95, 7.25)), reel = (d) => Math.sin((t - d - 6.45) * 7.5) * bump(t, 6.4, 6.6, 6.9, 7.2);
  const sR = pintState(t, 'R'), sL = pintState(t, 'L');
  const L = W.paces(kH, [[0.42, 0.58, 0.02, 0.03, 0.05, 0.05, 1.1], [1.6, 1.78, 0.06, -0.03, 0.12, 0.06, 1.15], [2.78, 2.98, 0.1, 0.05, 0.15, 0.08, 1.2], [3.84, 4.0, 0.03, -0.02, 0, 0.06, 1.2], [5.0, 5.05, 0, 0, 0, 0], [6.46, 6.62, 0.08, 0.07, 0.1, 0.07, 1.1], [6.84, 7.0, 0, 0.03, 0, 0.06], [7.16, 7.3, 0, 0, 0, 0.03]]), R = W.paces(kH, [[1.0, 1.17, -0.03, 0.04, -0.05, 0.05, 1.1], [2.18, 2.38, -0.08, -0.05, -0.1, 0.07, 1.2], [3.38, 3.58, 0.05, 0.1, 0.1, 0.09, 1], [4.0, 4.16, -0.02, -0.03, 0, 0.07, 1.15], [5.0, 5.05, 0, 0, 0, 0], [6.62, 6.8, -0.06, 0.05, -0.1, 0.07, 1.15], [7.02, 7.18, 0, 0, 0, 0.05]]);
  const wt = W.steps(_gf, st0, t, L, R, kH), w = Math.max(-1, Math.min(1, (0.5 * wt + 0.9 * side(0) + slosh) * up1 + (0.6 * wt + 0.6 * reel(0)) * again));
  W.over(_gf, st0, w, 1.1); _gf.shift += kH * ((-0.05 * back(0.03) + 0.05 * burp) * up1); _gf.bob = kH * (0.012 - 0.02 * drunk * up1 - 0.035 * back(0) - 0.07 * burp + 0.045 * teeter - 0.03 * see - 0.05 * bump(t, 6.34, 6.44, 6.48, 6.62)) * (1 - down);
  _gf.L.th = Math.max(_gf.L.th, 0.5 * teeter, 0.3 * Math.max(0, -w) * up1); _gf.R.th = Math.max(_gf.R.th, 0.5 * teeter, 0.3 * Math.max(0, w) * up1);
  const tipBack = Math.max(sR.tilt, sL.tilt) / 1.38 * (1 - fall);
  W.pose(P.pelvis, 0, (-4 * back(0) + 9 * burp - 4 * teeter) * up1, 7 * side(0.02) + 9 * spin(0) + 6 * reel(0), -7 * w); W.pose(P.chest, 0, -12 * tipBack + 4 * drunk * up1 * (1 - tipBack) + 21 * burp - 7 * teeter + 5 * see - 9 * grand + 12 * tuck, 11 * side(0.05) + 6 * spin(0.08) + 8 * reel(0.05), (7 * w + 6 * slosh + 5 * side(0.06)) + 8 * reel(0.04));
  W.pose(P.head, 0, -30 * tipBack + 7 * drunk * (1 - tipBack) * (1 - fall) + 15 * see + 15 * burp - 12 * teeter + 9 * down * (1 - ramp(t, 5.0, 5.3)) + 14 * tuck - 8 * grand, 24 * Math.sin((t - 0.02) * 17) * see * 0.9 + 9 * side(0.08) * (1 - tipBack) - 34 * spin(0.12) + 7 * reel(0.1), -5 * w * up1 + 8 * slosh + 9 * side(0.1) - 9 * reel(0.09));
  const bob = W.plant(em, st0, _gf), A0 = _gh;
  // ---- arms: the one drinking comes up to the mouth; the other holds its pint ready at chest height. Going over, both
  // shoot up (forwards, which is up once he's on his back) holding the pints level
  const drop = ramp(t, gone + 0.02, gone + 0.26) * (1 - ramp(t, 5.96, 6.14));
  for (const [S, sx, st] of [['R', -1, sR], ['L', 1, sL]]) { const oth = (S === 'R' ? 1 : -1) * side(0.05), jig = 0.06 * Math.sin(t * 5 + (sx > 0 ? 0 : 2)) * (1 - st.up);
    W.armOn(em, S, sx, 0, 6, 11, 20); W.armTo(em, S, sx, 0, [0.42 + 0.1 * oth, -0.6 + 0.1 * oth, 0.5], [-0.06 + 0.14 * oth, 0.16 + jig - 0.2 * burp, 0.97], ramp(t, 0.0, 0.3) * (1 - fall));
    W.armTo(em, S, sx, 0, [0.3 + 0.08 * spin(0.05) * sx, 0.06, 1], [0.1 + 0.16 * spin(0.1) * sx, 0.22, 1], fall * (1 - drop) * (1 - again)); W.armTo(em, S, sx, 0, [0.9, -0.25, 0.06], [0.95, -0.12 + 0.3 * bump(t, 5.86, 5.94, 5.98, 6.1), 0.1], drop);
    const k2 = Math.max(0, grand); W.armTo(em, S, sx, 0, [0.84, 0.2 - 0.12 * reel(0.06) * sx, 0.28], [0.6, 0.78 - 0.2 * reel(0.1) * sx, 0.32], Math.min(1, k2) * ramp(t, 6.1, 6.25)); W.hang(em, A0, S, sx, 0, k2); shape(A0.hand[S], REST, SPLAY, Math.max(k2, drop)); }
  // ---- stiff as a plank going over; then his knees up and rolling; in to his chest, and out from under him
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const kb = ramp(t, 4.9, 5.2), q = sx * 0.55 * spin(0.02 + (sx > 0 ? 0.05 : 0)), tk = tuck * 1.2; W.laid(em, S, sx, [0.12 + q * kb, lerp(-1, -0.75, kb) + 0.5 * tk, lerp(0.02, 0.8, kb) + 0.5 * tk], [0.1 + q * kb * 0.5, lerp(-1, -0.6, kb) - 0.2 * tk, lerp(0, -0.86, kb) + 0.3 * tk], ramp(t, 4.28, 4.46) * (1 - ramp(t, 6.04, 6.34))); }
  // (over from his heels: they stay where they are, his hips go back and down round them; and he comes up over them again)
  const tip = down * Math.PI / 2, hy = r.parts.uLegR.def.a.y; if (!em.warm && down > 0) { r.shiftZ -= hy * Math.sin(tip) * (em.w == null ? 1 : em.w); st0.myShift = r.shiftZ; }      // (what the walk lowered his hips by to reach his feet is taken off again below)
  // the one drinking: the arm worked back from the glass's rim, so the rim's on his bottom lip (whatever his size, however far back his head goes)
  for (const [S, st] of [['R', sR], ['L', sL]]) W.sipTo(em, S, st.up * (1 - fall), st.tilt, null, bob);
  // ---- the pints (the game's pint, held as a glass is), the refill's shimmer, gone in a shimmer as the dream ends
  for (const [S, st] of [['R', sR], ['L', sL]]) {
    const p = em.prop('pint' + S, pintModel), vis = t > 0.12 && t < gone;
    em.holdGlass(p, S, { tilt: st.tilt, drink: W.SIP * st.up * (1 - fall), lvl: st.lvl, visible: vis });
    if (vis) { const sk = st.surge; if (p.userData.surgeK !== sk) { p.userData.surgeK = sk; setPintSurge(p, sk); } p.scale.setScalar(kH * outBack(lin(t, 0.12, 0.32))); }
    const sh = em.prop('shim' + S, () => sparkles(7)), k0 = lin(t, 0.05, 0.5), kEnd = lin(t, gone - 0.1, gone + 0.45), ks = k0 > 0 && k0 < 1 ? k0 : st.shim > 0 && st.shim < 1 ? st.shim : kEnd;
    K.late(em, () => drawSparkles(sh, r.grip('lArm' + S, _v2), ks, 0.11 * kH, 0.07 * kH, t, S === 'R' ? 0 : 3));      // (round the hand where it is once he's moved this frame)
  }
  // ---- the moustache: after the first pint, fuller every one; wiped off as he springs back up
  const fm = em.prop('foam', () => new THREE.Mesh(foamGeo(), K.VC())), pints = (t > G_T0 + 0.45 ? 1 : 0) + Math.max(0, Math.min(5, Math.floor((t - G_T0 - 0.45) / G_D)));
  fm.visible = pints > 0 && t < 6.05; fm.userData.k = (0.75 + 0.06 * pints) * (t > 5.9 ? 1 - lin(t, 5.9, 6.05) : 1);
  K.late(em, () => { if (!fm.visible) return; lip(em, fm.position, fm.quaternion); fm.scale.setScalar(kH * fm.userData.k); });
  // ---- stars round his head
  const dz = em.prop('dizzy', dizzyMesh); drawDizzy(dz, em.c.headPos(_v2), t, ramp(t, 4.75, 5.0) * (1 - ramp(t, 5.95, 6.15)), kH);
  // ---- his face: eyes going, gulping with them shut, dazed and open-mouthed on the floor, grinning up
  const say = (a, d) => K.talk(t, a, d);
  K.face(em, { jaw: Math.max(0.35 * tipBack, say(4.0, 0.5) * 1.3, fall * (1 - kip) * 0.45, say(5.05, 1.4), say(6.05, 0.5), 0.9 * burp), smile: 0.8 * Math.max(0, grand), shut: Math.max(0.55 * tipBack, 0.45 * drunk, 0.6 * fall * (1 - kip)), brow: -0.3 * drunk + 0.6 * kip });
  // ---- the words and sounds, on the moments
  em.at(t, 0.15, 'dream', () => em.say('', null, 'ting'));
  for (let i = 0; i < G_N; i++) em.at(t, G_T0 + i * G_D + 0.2, 'g' + i, () => em.say(['ONE!', 'TWO!', 'THREE!', 'FOUR!', 'FIVE!', 'SIX!!'][i], null, 'gulp'));
  for (let i = 0; i < 4; i++) em.at(t, G_T0 + (i + 1) * G_D + 0.1, 'r' + i, () => em.say('', null, 'fizz'));
  em.at(t, 4.0, 'burp', () => em.say('*BUURP*', null, 'burp'));
  em.at(t, 4.75, 'thud', () => em.say('', null, 'body_fall'));
  em.at(t, 5.05, 'f', () => em.say('*HIC*... THE ROOM\'S SPINNING, LADS'));
  em.at(t, gone, 'fade', () => em.say('', null, 'ting'));
  em.at(t, 6.02, 'up', () => em.say('I\'M GRAND!', null, 'boing'));
  // ---- down flat (a plank, from the heels), then springing back up (from his back, a hop)
  const k = fall * (1 - kip), flip = -Math.PI / 2 * k + (lieT > 0 && kip < 0.1 ? Math.sin(lieT * 2.6) * 0.03 : 0), hop = Math.sin(Math.PI * kip) * 0.22 * kH;
  const handsOn = t > 0.2 && t < gone;
  const H0 = W.tipped(A0, flip);
  return { hand: { L: handsOn ? 'grip' : A0.hand.L, R: handsOn ? 'grip' : A0.hand.R }, along: handsOn ? null : H0.along, back: handsOn ? null : H0.back, bob: bob * (1 - k) + Math.max(-0.78 * kH, 0.06 * kH * Math.sin(tip) - hy * (1 - Math.cos(tip))) + hop - (r.bob || 0) * ss(lin(down, 0, 0.12)), flip, full: true };
}

// ---------------------------------------------------------------- SPLIT THE G
const LVL_G = (PINT.gY - PINT.floor) / (PINT.head0 - PINT.floor);      // (the stout's line in the middle of the G of GUINNESS)
const tagTex = () => K.tex('aidan_splitg', 512, 160, (g, w, h) => { g.fillStyle = '#0d0d0d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a54a'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.lineWidth = 2; g.strokeRect(18, 18, w - 36, h - 36);
  K.txt(g, 'SPLIT THE', w / 2 + 34, h * 0.38, 44, '#f3e6c4', { font: 'Georgia, serif', weight: 700 }); K.txt(g, 'G', w / 2 + 34, h * 0.72, 62, '#e8c15a', { font: 'Georgia, serif', weight: 700 });
  g.save(); g.translate(40, 22); guinnessHarp(g, 84, 116, 'both', '#e8c15a', '#f6dd8c'); g.restore(); });
const glowTex = () => K.tex('aidan_glow', 128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,220,120,0.85)'); gr.addColorStop(0.5, 'rgba(255,200,80,0.3)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
function bigPint() { const g = new THREE.Group(), p = pintModel(); p.name = 'pint'; g.add(p);
  const ring = new THREE.Mesh(K.geo('aidan_gring', () => new THREE.TorusGeometry(pintRadius(PINT.gY) + 0.0022, 0.0014, 6, 40)), K.basic('aidan_gold', { color: 0xffd23a })); ring.rotation.x = Math.PI / 2; ring.position.y = PINT.gY; ring.name = 'ring'; g.add(ring);
  const glow = new THREE.Sprite(K.once('aidan_glowMat', () => new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false }))); glow.scale.setScalar(0.34); glow.position.z = -0.04; glow.name = 'glow'; g.add(glow);
  const tag = new THREE.Mesh(K.geo('aidan_tagG', () => new THREE.PlaneGeometry(0.15, 0.047)), K.basic('aidan_tagM', { map: tagTex(), side: THREE.DoubleSide })); tag.position.set(0, 0.105, 0); tag.name = 'tag'; g.add(tag);
  return g; }
// how he moves (made again 31 December 2026):
//   0.0  the pint comes up to the light, a step in under it; he turns it, one eye shut, leaning round one side of it and the other
//   0.95 a big breath, his feet planted wide, his shoulders rolled: and the pull, 1.8 s of it, going further back and lower at the knees, his other hand coming up, its fist closing
//   2.85 off it, a step back to stop himself; the drumroll: he creeps down to it, a hand on his knee, this side, that side...
//   3.55 YES: up off the floor with it; then it's all about showing you: pointing it out, stepping round it, both hands round it like a frame, his fist going
const _sf = feet(), _sh = hands();
export function splitg(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, D = em.dur || 6.2, st = W.stood(em);
  const show = ramp(t, 0.15, 0.5) * (1 - ramp(t, 0.9, 1.14)), sip = ramp(t, 1.05, 1.42) * (1 - ramp(t, 2.85, 3.08)), check = ramp(t, 2.98, 3.24), big = ramp(t, 3.55, 4.05) * (1 - ramp(t, 4.95, 5.3)), point = ramp(t, 3.78, 3.98) * (1 - ramp(t, 4.3, 4.46));
  const insp = check * (1 - ramp(t, 3.5, 3.6)), turn = (d) => Math.sin((t - d - 0.3) * Math.PI / 0.3) * bump(t, 0.28, 0.44, 0.8, 0.98), breath = bump(t, 0.9, 1.04, 1.1, 1.3), pull = ss(lin(t, 1.3, 2.8)) * sip, gulp = bump(t, 1.35, 1.45, 1.49, 1.65) + bump(t, 2.2, 2.3, 2.34, 2.5), off = bump(t, 2.84, 2.96, 3.02, 3.16), peer = (d) => Math.sin((t - d - 3.12) * Math.PI / 0.22) * bump(t, 3.1, 3.2, 3.48, 3.58), jump = bump(t, 3.58, 3.7, 3.74, 3.9), load = bump(t, 3.44, 3.54, 3.57, 3.66) + bump(t, 3.88, 3.96, 3.99, 4.12);
  const frame = bump(t, 4.34, 4.54, 4.74, 4.9), pump = bump(t, 4.8, 4.9, 4.93, 5.04) + bump(t, 5.04, 5.14, 5.17, 5.3), pk = bump(t, 4.74, 4.88, 5.2, 5.4), tall = bump(t, 3.58, 3.7, 3.84, 4.0), h = 0.34 * big * (1 - 0.6 * frame);
  const L = W.paces(kH, [[0.08, 0.26, 0.02, 0.06, 0.05, 0.06, 1.1], [0.94, 1.12, 0.05, 0.02, 0.1, 0.07, 1.35], [2.98, 3.12, 0.03, -0.03, 0.1, 0.06, 1.2], [3.94, 4.12, -0.09, -0.06, 0.3, 0.07], [4.32, 4.5, -0.1, 0.02, 0.3, 0.07, 1.1], [5.3, 5.46, 0, 0, 0, 0.05]]), R = W.paces(kH, [[0.3, 0.46, -0.03, 0.02, -0.05, 0.05, 1.15], [1.12, 1.28, -0.03, 0, -0.1, 0.06, 1.35], [2.84, 2.98, -0.02, -0.12, -0.05, 0.08, 1.2], [3.16, 3.3, -0.02, 0.03, -0.05, 0.05, 1.3], [4.12, 4.3, -0.16, -0.02, 0.2, 0.07, 1.1], [4.86, 5.02, -0.14, 0.0, 0.1, 0.13], [5.46, 5.62, 0, 0, 0, 0.05]]);
  const wt = W.steps(_sf, st, t, L, R, kH), w = Math.max(-1, Math.min(1, 0.8 * wt - 0.7 * turn(0) + 0.75 * peer(0) - 0.25 * sip * Math.sin(t * 2.2) - 0.5 * point - 0.4 * pk - 0.4 * frame * Math.sin((t - 4.5) * 9)));
  W.over(_sf, st, w, 1.05); _sf.shift += kH * (0.05 * show - 0.075 * pull - 0.05 * off + 0.03 * insp + 0.02 * point); _sf.bob = kH * (0.012 + 0.02 * breath - 0.075 * pull - 0.018 * gulp - 0.05 * off - 0.17 * insp - 0.07 * load + 0.055 * jump - 0.03 * frame - 0.035 * (1 - pump) * pk);
  for (const S of ['L', 'R']) { const F = _sf[S]; F.th = Math.max(F.th, 0.7 * jump, 0.34 * Math.max(0, S === 'L' ? -w : w) * (show + insp)); F.up += 0.07 * kH * jump; }
  W.pose(P.pelvis, h * 0.7, -6 * pull + 13 * insp - 3 * jump + 4 * load, -5 * turn(0) + 6 * peer(0), -6 * w); W.pose(P.chest, h, 5 * show - 7 * breath - 13 * pull + 2 * gulp + 7 * off + 23 * insp - 9 * jump - 5 * point + 6 * frame + 5 * pump, -12 * turn(0.04) + 8 * peer(0.04) - 5 * point, 7 * w - 8 * turn(0.05) + 9 * peer(0.05));
  W.pose(P.head, h, -7 * show - 4 * breath - 17 * sip - 6 * pull + 9 * off - 4 * insp - 7 * jump + 3 * frame, -15 * show - 13 * insp + 16 * big * (1 - frame) + 9 * turn(0.08) - 10 * peer(0.09), -6 * w + 13 * turn(0.1) + 15 * peer(0.1));
  const bob = W.plant(em, st, _sf), A = _sh;
  // right hand: up to the light (eye level, out front), then the pull, then down in front of him to check it; free once the big one's up
  W.armOn(em, 'R', -1, h, 6, 12, 20); W.armTo(em, 'R', -1, h, [0.36, -0.6, 0.5], [-0.14, 0.14, 0.98], ramp(t, 0, 0.24) * (1 - big)); W.armTo(em, 'R', -1, h, [0.36 + 0.14 * turn(0.03), 0.02, 0.94], [-0.18 + 0.2 * turn(0.05), 0.74, 0.62], show);
  W.armTo(em, 'R', -1, h, [0.42, -0.55, 0.72], [-0.34, 0.52, 0.78], Math.max(insp, 0.6 * off)); W.armTo(em, 'R', -1, h, [0.62, 0.5, 0.3], [0.1, 0.95, 0.3], tall); W.sipTo(em, 'R', sip, 1.22 * sip, null, bob);
  // left: loose; out from him as he goes back, its fist closing; on his knee; up; pointing at the big pint; then both hands round it, a frame; a fist
  W.armOn(em, 'L', 1, h, 4, 12 + 5 * show, 22 + 16 * show); W.armTo(em, 'L', 1, h, [lerp(0.5, 0.82, pull), lerp(-0.84, -0.3, pull), lerp(0.1, 0.2, pull)], [lerp(0.3, 0.4, pull), lerp(-0.3, 0.72, pull), lerp(0.8, 0.5, pull)], sip); W.armTo(em, 'L', 1, h, [0.62, 0.5, 0.3], [0.1, 0.95, 0.3], tall); W.hang(em, A, 'L', 1, h, tall); W.hang(em, A, 'R', -1, h, tall); shape(A.hand.L, REST, FIST, Math.max(pull, tall)); shape(A.hand.R, REST, FIST, tall);
  if (insp > 0) { const kn = W.real(em, () => K.kneeFK(em, 'L', bob, _v5)); kn.y += 0.05 * kH; W.place(em, A, 'L', kn, [0, -0.02, -0.08], [0.1, -0.5, 0.85], [0.25, 0.85, 0.45], [0.95, 0.2, -0.3], insp, bob, h, { thumb: 0.15, index: 0.3, middle: 0.34, ring: 0.38, pinky: 0.42 }); }
  const spot = K.at(em, 0.38, 1.22 + Math.sin(t * 2) * 0.03, 0.38, _v3), pd = _v5;
  if (point > 0) { const sh = W.real(em, () => K.shoulder(em, 'L', bob, _v4)); pd.copy(spot).sub(sh).normalize(); K.toChar(em, pd); W.armTo(em, 'R', -1, h, [0.55, -0.7, 0.25], [-0.5, -0.2, 0.75], point);
    { const u = [pd.x * 0.3 + 0.45, pd.y - 0.35, pd.z + 0.3], j = 0.12 * Math.sin((t - 3.8) * 20); W.armTo(em, 'L', 1, 0, u, [pd.x, pd.y + j, pd.z], point); } const l = W.fore(em, 'L'); W.hand(A, 'L', [l.x, l.y, l.z], [0.2, 0.9, -0.2], point); shape(A.hand.L, A.hand.L, POINT, point); W.hang(em, A, 'R', -1, h); }
  if (frame > 0) for (const [S, sx] of [['L', 1], ['R', -1]]) { const p = _v4.copy(spot).add(K.dirW(em, ...W.spin([sx * 0.2, sx * 0.05, -0.02], h), _v2).multiplyScalar(kH)); W.place(em, A, S, p, [0, -0.01, -0.1], [-sx * 0.25, sx > 0 ? 0.85 : 0.5, 0.45], [sx * 0.9, 0.05, 0.3], [sx * 0.8, -0.7, -0.1], frame, bob, h, { thumb: 0, index: 0, middle: 0.12, ring: 0.2, pinky: 0.3 }); }
  if (pk > 0) for (const [S, sx] of [['L', 1], ['R', -1]]) { W.armTo(em, S, sx, h, [0.68, lerp(-0.7, 0.1, pump), 0.4], [0.08, lerp(0.3, 1, pump), lerp(0.9, 0.2, pump)], pk * (sx > 0 ? 1 : 0.75)); const l = W.fore(em, S); W.hand(A, S, [l.x, l.y, l.z], W.spin([sx * 0.8, 0.1, 0.5], h), pk); shape(A.hand[S], A.hand[S], FIST, pk); }
  // the pint: full, drunk down to the G, hidden while its big twin is up
  const lvl = 1 - (1 - LVL_G) * ss(lin(t, 1.45, 2.75)), pint = em.prop('pintg', pintModel);
  em.holdGlass(pint, 'R', { tilt: 1.22 * sip, drink: W.SIP * sip, lvl, visible: t > 0.08 && big < 0.02 });
  if (big < 0.02) pint.scale.setScalar(kH * outBack(lin(t, 0.08, 0.3)) * (t > 5.2 ? 1 - lin(t, 5.25, 5.45) : 1));
  // the big one: out of his hand, up beside him (on his left, so he's not behind it), turning slowly, glowing
  const bp = em.prop('bigpint', bigPint), hand = r.grip('lArmR', _v2);
  bp.visible = big > 0.01; if (bp.visible) { setPintLevel(bp.getObjectByName('pint'), LVL_G); bp.position.copy(hand).lerp(spot, ss(big)); bp.rotation.set(0, r.yaw + Math.sin(t * 1.4) * 0.35, 0); bp.scale.setScalar(kH * (1 + 2.6 * outBack(big, 1.2)));
    bp.getObjectByName('glow').material.opacity = 1; bp.getObjectByName('tag').visible = big > 0.6; }
  const sp = em.prop('spark', () => sparkles(12)); drawSparkles(sp, bp.position, big > 0.3 ? 0.5 + 0.3 * Math.sin(t * 3) : 0, 0.3 * kH, 0.06 * kH, t);
  const pf = em.prop('puff', () => sparkles(8)); K.late(em, () => drawSparkles(pf, r.grip('lArmR', _v2), lin(t, 5.2, 5.7), 0.09 * kH, 0.06 * kH, t, 5));
  K.face(em, { jaw: Math.max(K.talk(t, 0.35, 0.9), K.talk(t, 3.6, 0.6) * 1.2, K.talk(t, 4.45, 1.1)), shut: Math.max(0.7 * sip, 0.35 * show, 0.25 * insp), brow: -0.4 * insp + 0.7 * big, smile: 0.7 * big });
  em.at(t, 0.35, 'a', () => em.say('RIGHT. WATCH THIS.')); em.at(t, 1.35, 'b', () => em.say('', null, 'gulp')); em.at(t, 2.2, 'b2', () => em.say('', null, 'gulp'));
  em.at(t, 3.05, 'roll', () => em.say('...', null, 'drumroll')); em.at(t, 3.6, 'c', () => em.say(' SPLIT THE G!', null, 'fanfare'));
  em.at(t, 4.45, 'd', () => em.say('LOOK AT IT. DEAD CENTRE. FRAME IT.')); em.at(t, 5.25, 'e', () => em.say('', null, 'ting'));
  const gl = t < 5.3 && big < 0.02;      // (the glass in his right hand: a grip; once it's the big one's turn that hand's his own)
  return { hand: { L: A.hand.L, R: gl ? 'grip' : A.hand.R }, along: gl ? { L: A.along.L } : A.along, back: gl ? { L: A.back.L } : A.back, bob };
}

// ---------------------------------------------------------------- JUST THE ONE
// stout flicking out of the glass on a lurch: drops on a parabola from the rim, then a dark splash on the floor
const dropGeo = () => K.geo('aidan_drop', () => new THREE.SphereGeometry(0.006, 8, 6));
const stoutMat = () => K.phong('aidan_stout', { color: 0x1a0f0a, shininess: 90, specular: 0x886655 });
const splashGeo = () => K.geo('aidan_splash', () => { const s = new THREE.Shape(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, rr = 0.03 * (1 + 0.25 * Math.sin(a * 5) + 0.12 * Math.sin(a * 9 + 1)); (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * rr, Math.sin(a) * rr); } const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; });
const SPL = [[-0.42, 0.5], [0.2, 0.55], [-0.3, 0.62]];      // (where each lurch's stout lands: his right, front)
// A drunk's balance: he tips, his hips go first and his feet go after them; he catches it, and it takes him too far the other way
//   0.0  up he comes with it, swaying in a slow circle from his ankles; 0.75 a hiccup lifts him off his heels
//   1.15 off to his right: a big step, his left foot across in front of it, another step, his arm going round; caught... a look at the floor: WHO MOVED THAT?
//   2.05 and back the other way; 2.55 off to his left, further: his right foot crosses over, a big step, his knee nearly goes
//   2.95 YOU'RE ALL MY BEST MATES: a hand on his heart, leaning in at you, further in, further in... 3.75 three quick little steps to stay under it, and right back off it on his heels
//   4.15 the last of it, head back, his other arm out for balance; 4.75 the glass held out to you: SAME AGAIN?
const _df = feet(), _dh = hands();
export function drunk(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, D = em.dur || 6.0, st = W.stood(em);
  const hics = [0.75, 2.15, 3.35], hic = hics.reduce((a, h) => a + pulse(t, h, 0.07), 0), hic2 = hics.reduce((a, h) => a + pulse(t, h + 0.05, 0.09), 0), down = ramp(t, 4.15, 4.42) * (1 - ramp(t, 4.74, 4.92)), heart = ramp(t, 2.9, 3.12) * (1 - ramp(t, 3.7, 3.86)), ask = bump(t, 4.8, 5.0, 5.4, 5.66), huh = bump(t, 1.72, 1.9, 2.0, 2.14);
  const go1 = (d) => bump(t - d, 0.98, 1.3, 1.44, 1.76), go2 = (d) => bump(t - d, 2.38, 2.72, 2.84, 3.1), fwd = (d) => bump(t - d, 3.3, 3.78, 3.86, 4.06), bk = (d) => bump(t - d, 3.94, 4.14, 4.2, 4.5), circ = (d) => 1 - bump(t, 1.0, 1.15, 2.7, 2.9) * 0.6, sw = (d) => Math.sin((t - d) * 3.3) * circ(d), sf = (d) => Math.cos((t - d) * 3.3) * circ(d);
  // ---- his feet: [when, where]. Out to his right, his left crossing in front; back; out to his left, his right crossing; the little quick ones forward; back on his heels; and home
  const L = W.paces(kH, [[0.3, 0.48, 0.03, -0.03, 0.1, 0.05, 1.15], [1.28, 1.46, -0.34, 0.14, -0.2, 0.1, 0.5], [1.86, 2.04, 0.0, 0.0, 0.1, 0.07, 1.1], [2.46, 2.66, 0.16, 0.02, 0.25, 0.1, 1.2], [2.84, 3.02, 0.28, 0.0, 0.3, 0.09, 1.3], [3.58, 3.7, 0.18, 0.16, 0.1, 0.06, 1.1], [3.8, 3.92, 0.1, 0.27, 0, 0.06, 1.1], [4.08, 4.24, 0.08, 0.02, 0.1, 0.07, 1.2], [4.78, 4.94, 0.02, 0.09, 0.05, 0.06, 1.1], [5.5, 5.66, 0, 0, 0, 0.05]]);
  const R = W.paces(kH, [[0.06, 0.22, -0.03, 0.02, -0.1, 0.04, 1.2], [1.08, 1.28, -0.18, 0.02, -0.2, 0.1, 1.2], [1.48, 1.64, -0.34, 0.06, -0.3, 0.08, 1.25], [2.06, 2.24, -0.06, 0.0, -0.1, 0.07, 1.15], [2.68, 2.86, 0.34, 0.16, 0.2, 0.1, 0.45], [3.1, 3.28, 0.1, 0.03, 0.0, 0.07, 1.15], [3.68, 3.8, 0.1, 0.22, 0, 0.06, 1.1], [3.94, 4.08, 0.05, 0.1, -0.05, 0.08, 1.2], [4.26, 4.42, 0.02, -0.05, -0.1, 0.06, 1.25], [5.3, 5.48, 0, 0, 0, 0.06]]);
  const wt = W.steps(_df, st, t, L, R, kH), w = Math.max(-1, Math.min(1, 0.55 * wt - 0.5 * go1(0) + 0.55 * go2(0) + 0.5 * sw(0)));
  // (his hips out past his feet as he goes, and a moment behind them as he comes back)
  W.over(_df, st, w, 1); _df.sway += kH * (-0.075 * go1(-0.06) + 0.085 * go2(-0.06) + 0.02 * sw(0.1)); _df.shift += kH * (0.03 * sf(0) + 0.07 * fwd(-0.04) - 0.09 * bk(0) + 0.03 * heart + 0.03 * ask);
  _df.bob = kH * (-0.012 - 0.045 * go1(0.1) - 0.075 * go2(0.12) - 0.05 * fwd(0.04) - 0.03 * bk(0.05) + 0.022 * hic - 0.02 * hic2 - 0.03 * ask - 0.02 * huh);
  _df.L.th = Math.max(_df.L.th, 0.4 * hic, 0.3 * Math.max(0, -w) * (1 - heart)); _df.R.th = Math.max(_df.R.th, 0.4 * hic, 0.3 * Math.max(0, w) * (1 - heart));
  W.pose(P.pelvis, 0, 4 * fwd(0) - 7 * bk(0) + 3 * sf(0), -9 * go1(0) + 9 * go2(0) + 6 * sw(0.05), -5 * w - 5 * go1(0) * -1 - 5 * go2(0));
  W.pose(P.chest, 0, 6 + 5 * sf(0.14) + 12 * heart + 19 * fwd(0.05) - 17 * bk(0.07) - 6 * hic + 9 * hic2 + 11 * huh - 7 * down + 9 * ask, 11 * sw(0.18) + 12 * go1(0.1) - 13 * go2(0.1) - 7 * ask, 9 * sw(0.12) + 17 * go1(0.12) - 19 * go2(0.14) + 4 * w);      // (his shoulders a moment behind his hips, the other way: that's what keeps him up)
  W.pose(P.head, 0, 4 + 5 * sf(0.26) - 7 * hic + 10 * hic2 + 21 * huh - 7 * fwd(0.1) + 9 * bk(0.1) - 24 * down - 4 * ask, 10 * sw(0.3) + 14 * go1(0.2) - 15 * go2(0.22) + 12 * huh * Math.sin(t * 9) + 7 * ask, 12 * sw(0.24) + 12 * go1(0.24) - 13 * go2(0.25) + 9 * heart + 10 * ask);
  const bob = W.plant(em, st, _df), A = _dh, off = Math.max(go1(0.06), go2(0.06), bk(0.05), 0.7 * fwd(0.05)), wh = t * 9;
  // right: the pint, out in front sloshing about, kept up whatever the rest of him does (down to the mouth for the last of it at the end, then out to you)
  W.armOn(em, 'R', -1, 0, 20, 14, 62); W.armTo(em, 'R', -1, 0, [0.44 + 0.1 * sw(0.2), -0.48 + 0.25 * hic2 + 0.16 * off, 0.7], [-0.02 + 0.2 * sw(0.28) - 0.25 * go2(0.1), 0.26 + 0.12 * sf(0.3) + 0.3 * hic2, 0.95], ramp(t, 0, 0.3)); W.armTo(em, 'R', -1, 0, [0.4, -0.3, 0.86], [-0.08, 0.2 + 0.08 * Math.sin(t * 14), 1], ask);
  W.sipTo(em, 'R', down, 1.3 * down, null, bob);
  // left: loose and swinging late; out and going round as he tips; on his heart; out again for the last of it; open to you
  W.armOn(em, 'L', 1, 0, 8 * sf(0.3) - 4, 14 + 9 * sw(0.3), 26 + 10 * sf(0.4)); W.armTo(em, 'L', 1, 0, [0.86, -0.12 + 0.3 * Math.sin(wh), 0.34 * Math.cos(wh)], [0.74, 0.25 + 0.4 * Math.sin(wh - 0.7), 0.4 + 0.3 * Math.cos(wh - 0.7)], off); W.armTo(em, 'L', 1, 0, [0.74, -0.45, -0.1], [0.72, 0.1, 0.5], down); W.armTo(em, 'L', 1, 0, [0.5, -0.76, 0.3], [0.42, 0.1, 0.85], ask);
  W.hang(em, A, 'L', 1, 0); shape(A.hand.L, REST, SPLAY, Math.max(off, down)); if (ask > 0) W.hand(A, 'L', [0.45, 0.12, 0.85], [0.1, -0.95, -0.1], ask);
  if (heart > 0) W.place(em, A, 'L', W.real(em, () => K.onBody(em, 'chest', 0.05, 0.02 + 0.012 * Math.abs(Math.sin((t - 2.95) * 11)), 0.175, _v3, bob)), W.PALM, [-0.85, 0.42, 0.12], [0.15, 0.1, 1], [0.85, -0.75, 0.25], heart, bob, 0, K.GRIP.flat);
  const side = 1.5 * (-go1(0.05) * -1 - go2(0.05)) + 0.6 * sw(0.1);
  // the pint: tipping with the lurches (the surface tries to stay level), the last of it downed at the end
  const pint = em.prop('pint', pintModel), slosh = side * 0.22 + hic * 0.4, lvl = 0.62 - 0.08 * lin(t, 1.1, 1.3) - 0.07 * lin(t, 2.5, 2.7) - 0.47 * lin(t, 4.25, 4.7);
  em.holdGlass(pint, 'R', { tilt: Math.max(1.3 * down, -slosh), drink: W.SIP * down, lvl, visible: t > 0.06 && t < D - 0.32 });
  pint.scale.setScalar(kH * outBack(lin(t, 0.06, 0.26)) * (1 - lin(t, D - 0.5, D - 0.32)));
  // stout flicking out on each lurch, landing as a dark splash
  for (let j = 0; j < 3; j++) { const t0 = [1.12, 2.52, 3.72][j];
    for (let i = 0; i < 4; i++) { const d = em.prop('d' + j + i, () => new THREE.Mesh(dropGeo(), stoutMat())), k = (t - t0 - i * 0.03) / 0.55; d.visible = k > 0 && k < 1;
      if (d.visible) { const from = r.grip('lArmR', _v2).add(_v.set(0, 0.08 * kH, 0)), land = K.onFloor(em, SPL[j][0] + (hash(i + j * 4) - 0.5) * 0.08, SPL[j][1] + (hash(i + 9) - 0.5) * 0.06, _v);
        d.position.copy(from).lerp(land, k); d.position.y = from.y + (land.y - from.y) * k * k + Math.sin(Math.PI * k) * 0.12 * kH; d.scale.setScalar(kH * (1 - 0.3 * k)); } }
    const sp = em.prop('s' + j, () => new THREE.Mesh(splashGeo(), stoutMat())), ks = lin(t, t0 + 0.5, t0 + 0.62); sp.visible = ks > 0 && t < D - 0.2; if (sp.visible) { K.onFloor(em, SPL[j][0], SPL[j][1], sp.position); sp.position.y += 0.003; sp.scale.set(kH * ks * (1 - lin(t, D - 0.5, D - 0.2)), 1, kH * ks * (1 - lin(t, D - 0.5, D - 0.2))); sp.rotation.y = j * 1.7; } }
  const pf = em.prop('puff', () => sparkles(6)); K.late(em, () => drawSparkles(pf, r.grip('lArmR', _v2), lin(t, D - 0.55, D - 0.15), 0.08 * kH, 0.05 * kH, t, 2));
  K.face(em, { jaw: Math.max(K.talk(t, 0.25, 1.2), K.talk(t, 1.6, 1.0), K.talk(t, 2.95, 1.1), K.talk(t, 4.75, 0.4), hic * 0.4, 0.35 * down), shut: 0.45 + 0.25 * Math.sin(t * 0.9) ** 2 - 0.3 * hic, brow: 0.25 * heart - 0.2 });
  const LN = ['JUST THE ONE, LADS... *HIC*', 'WHO MOVED THE FLOOR?', 'YOU\'RE ALL MY BEST MATES. ALL OF YOUS.', 'SAME AGAIN?'], at = [0.25, 1.6, 2.95, 4.75];
  for (let i = 0; i < 4; i++) em.at(t, at[i], 'd' + i, () => em.say(LN[i], null, i === 3 ? 'clink' : null));
  for (let i = 0; i < 3; i++) em.at(t, hics[i], 'h' + i, () => em.say('*HIC*', null, 'pop'));
  for (let i = 0; i < 3; i++) em.at(t, [1.15, 2.55, 3.75][i], 'l' + i, () => em.say('', null, 'slosh'));
  em.at(t, 4.3, 'gulp', () => em.say('', null, 'gulp'));
  return { hand: { L: A.hand.L, R: 'grip' }, along: { L: A.along.L }, back: { L: A.back.L }, bob };
}

// ---------------------------------------------------------------- 3AM KEBAB
// the doner: a pitta pocket (golden, a little toasted) stuffed with shaved meat, lettuce, tomato and red onion, chilli
// and garlic sauce over the top; four versions (whole, then each bite out of the top), each built once for everyone
const KEB = { meat: [0x7a4a2a, 0x8e5a34, 0x6a3c20, 0x9a6a3e], lettuce: [0x7fbf3f, 0xa6d65a, 0x5e9e2e], tom: 0xd8352a, onion: 0xb04a8a, chilli: 0xc8201a, garlic: 0xf4efe0, pitta: 0xe8c07a, toast: 0xc89448 };
// one leaf of the pitta as its own vertex-coloured sheet (a grid bent round the filling, smooth), both faces (the soft
// pale inside shows where it's open), the bites left out
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function pittaLeaf(sz, inBite) {
  const NX = 16, NY = 10, top = (x) => 0.076 + 0.0035 * Math.sin(x * 140 + sz) + 0.002 * Math.sin(x * 330), out = [];
  for (const inner of [false, true]) {
    const pos = [], col = [], idx = [];
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) { const x = -0.07 + 0.14 * i / NX, y = -0.05 + (top(x) + 0.05) * j / NY;
      const bulge = 0.024 * Math.cos(x / 0.075 * Math.PI / 2) * (1 - Math.max(0, -y) * 6);
      pos.push(x, y, sz * (0.007 + bulge - (inner ? 0.0025 : 0)));
      if (inner) { col.push(0.95, 0.89, 0.74); continue; }
      const n = 0.5 + 0.5 * Math.sin(x * 97 + sz * 2) * Math.sin(y * 83 + 1.3), spot = hash(i * 31 + j * 7 + (sz > 0 ? 500 : 0)) > 0.9;
      _c1.setHex(KEB.pitta).lerp(_c2.setHex(KEB.toast), 0.75 * n * n); if (spot) _c1.lerp(_c2.setHex(0x7a4c22), 0.6); if (j === NY) _c1.lerp(_c2.setHex(0xf0dcb0), 0.5);
      col.push(_c1.r, _c1.g, _c1.b); }
    const at = (i, j) => i * (NY + 1) + j, flip = (sz > 0) === inner;      // (each face wound to face out of its own side)
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const cx = -0.07 + 0.14 * (i + 0.5) / NX, cy = -0.05 + (top(cx) + 0.05) * (j + 0.5) / NY; if (inBite(cx, cy)) continue;
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    g.computeVertexNormals(); const ni = g.toNonIndexed(); g.dispose(); out.push(ni);
  }
  return out;
}
function kebabParts(bites) {
  const p = [], R = K.rnd(7), inBite = (x, y) => { for (let b = 0; b < bites; b++) { const cx = [0.0, -0.035, 0.03][b], cy = 0.07 - b * 0.02; const u = (x - cx) / 0.04; if (Math.abs(u) < 1 && y > cy - 0.035 * Math.sqrt(1 - u * u)) return true; } return false; };      // (a bite comes off the top: what was over it's eaten too, nothing left in the air)
  // the pitta: two soft curved leaves (front and back), joined round the bottom, open at the top with a torn edge;
  // golden, toasted darker in patches with a few scorch spots; the soft white inside where it's open
  for (const sz of [-1, 1]) p.push(...pittaLeaf(sz, inBite));
  p.push(K.part(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12, 1, false, Math.PI / 2, Math.PI), KEB.pitta, [0, -0.06, 0], [0, 0, Math.PI / 2], [1, 1, 1]));
  // the meat: thin curled slices packed in and sticking out the top
  for (let i = 0; i < 26; i++) { const x = -0.055 + R() * 0.11, y = 0.0 + R() * 0.075, z = (R() - 0.5) * 0.03, [a, b, c, d, e] = [R(), R(), R(), R(), R()]; if (inBite(x, y)) continue;      // (every roll made before it's left out: what's left stays put from one bite to the next)
    p.push(K.part(new THREE.CylinderGeometry(0.014 + a * 0.006, 0.014, 0.003, 8, 1, false, 0, Math.PI * (0.8 + b * 0.6)), KEB.meat[i % 4], [x, y, z], [c * 1.2, d * 3, 1.2 + e * 0.8])); }
  // salad: shredded lettuce, tomato half-moons, red onion rings
  for (let i = 0; i < 14; i++) { const x = -0.055 + R() * 0.11, y = 0.035 + R() * 0.05, [a, b, c, d] = [R(), R(), R(), R()]; if (inBite(x, y)) continue; p.push(K.part(new THREE.BoxGeometry(0.004, 0.03, 0.002), KEB.lettuce[i % 3], [x, y, (a - 0.5) * 0.03], [b - 0.5, c, d - 0.5])); }
  for (let i = 0; i < 4; i++) { const x = -0.045 + i * 0.03, y = 0.055 + R() * 0.02, [a, b] = [R(), R()]; if (inBite(x, y)) continue; p.push(K.part(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 10, 1, false, 0, Math.PI), KEB.tom, [x, y, (a - 0.5) * 0.02], [Math.PI / 2, 0, b * 0.6 - 0.3])); }
  for (let i = 0; i < 4; i++) { const x = -0.05 + i * 0.033, y = 0.065 + R() * 0.015, [a, b, c] = [R(), R(), R()]; if (inBite(x, y)) continue; p.push(K.part(new THREE.TorusGeometry(0.009, 0.0018, 4, 12), KEB.onion, [x, y, (a - 0.5) * 0.02], [b * 3, c * 3, 0])); }
  // the sauces: chilli and garlic zig-zagging over the top
  for (const [col, off] of [[KEB.chilli, 0], [KEB.garlic, 0.012]]) { const pts = []; for (let i = 0; i <= 8; i++) { const x = -0.055 + i * 0.0137; pts.push(new THREE.Vector3(x, 0.083 - (i % 2) * 0.008 + off * 0.3, (i % 2 ? 0.012 : -0.012) + off - 0.006)); }
    const segs = []; let cur = []; for (const q of pts) { if (inBite(q.x, q.y - 0.005)) { if (cur.length > 1) segs.push(cur); cur = []; } else cur.push(q); } if (cur.length > 1) segs.push(cur);
    for (const sg of segs) p.push(K.part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sg), sg.length * 4, 0.0028, 5), col)); }
  return p;
}
const kebabGeo = (b) => K.vcGeo('aidan_kebab' + b, () => kebabParts(b));
// the paper round the bottom half, printed (KEBAB HOUSE, open till 4am)
const paperTex = () => K.tex('aidan_paper', 256, 128, (g, w, h) => { g.fillStyle = '#f7f4ec'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 30; i++) { g.beginPath(); g.moveTo(Math.random() * 0 + i * 9, 0); g.lineTo(i * 9 - 20, h); g.stroke(); }
  g.fillStyle = '#c8201a'; K.txt(g, 'KEBAB HOUSE', w / 2, 40, 30, '#c8201a'); K.txt(g, 'OPEN TILL 4AM', w / 2, 76, 20, '#1a1a1a', { font: 'Arial', weight: 700 }); g.fillStyle = 'rgba(200,32,26,0.85)'; g.fillRect(0, 100, w, 6); });
const paperGeo = () => K.geo('aidan_paperG', () => { const g = new THREE.CylinderGeometry(0.078, 0.058, 0.085, 24, 1, true, -Math.PI * 0.55, Math.PI * 1.1); g.scale(1, 1, 0.38); return g; });
// a polystyrene tray of chips (chilli sauce on them, a little wooden fork)
const trayGeo = () => K.vcGeo('aidan_tray', () => { const p = [], R = K.rnd(3);
  p.push(K.part(new THREE.BoxGeometry(0.15, 0.006, 0.1), 0xf5f5f0, [0, -0.02, 0])); for (const [w, d, x, z, ry] of [[0.15, 0.004, 0, 0.05, 0], [0.15, 0.004, 0, -0.05, 0], [0.004, 0.1, 0.075, 0, 0], [0.004, 0.1, -0.075, 0, 0]]) p.push(K.part(new THREE.BoxGeometry(w, 0.03, d), 0xeeeee8, [x, -0.005, z], [0, ry, 0]));
  for (let i = 0; i < 26; i++) p.push(K.part(new THREE.BoxGeometry(0.009, 0.009, 0.055 + R() * 0.02), i % 5 ? 0xf2c14e : 0xe0a83a, [(R() - 0.5) * 0.12, -0.01 + R() * 0.018, (R() - 0.5) * 0.07], [R() * 0.4, R() * 3, R() * 0.4]));
  for (let i = 0; i < 6; i++) p.push(K.part(new THREE.SphereGeometry(0.006, 6, 4), KEB.chilli, [(R() - 0.5) * 0.09, 0.008, (R() - 0.5) * 0.05], [0, 0, 0], [2, 0.5, 1.2]));
  p.push(K.part(new THREE.BoxGeometry(0.008, 0.002, 0.08), 0xd9b98a, [0.04, 0.012, 0.0], [0.2, 0.3, 0]));
  return p; });
const chipGeo = () => K.geo('aidan_chip', () => { const g = new THREE.BoxGeometry(0.009, 0.009, 0.06); g.userData.shared = true; return g; });
const chipMat = () => K.lamb('aidan_chipM', { color: 0xf2c14e });
const splatGeo = () => K.geo('aidan_splat', () => { const s = new THREE.Shape(); for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, rr = 0.011 * (1 + 0.35 * Math.sin(a * 4 + 0.5) + 0.15 * Math.sin(a * 7)); (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * rr, Math.sin(a) * rr * 1.25 - (Math.sin(a) < -0.6 ? 0.006 : 0)); } return new THREE.ShapeGeometry(s); });
// the bites, out of the top of the pitta (each version above has the ones before it taken out)
const BITE = [[0.0, 0.07], [-0.035, 0.05], [0.03, 0.03]], BITES = [1.0, 1.95, 2.9];
const KSC = 1.25, KGRIP = [-0.055 * 1.25 / 1.02, -0.05, -0.075];      // (a big one; the fist round the paper low down)
const _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3();
// how he moves (made again 31 December 2026):
//   0.0  the smell of it: he draws it in under his nose, right up on his toes, and sinks
//   0.5  three bites: his feet out of the way, his backside out, bent over it so it's the floor gets it; teeth in, and the whole of him pulls; then he dances to it while he chews, hip to hip
//   2.45 the sauce lands on his top: he looks down, belly pulled in, arms out of it... ah well
//   3.5  up it goes, a knee up with it: BEST MEAL OF THE DAY, shown to this side and that side, a little bow to it
const _kf = feet(), _kh = hands();
export function kebab(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, D = em.dur || 6.2, sd = W.stood(em);
  // three bites: up to the mouth (the head coming down to meet it), teeth in, a tug, back down; chewing after each.
  // Then held up like a trophy for the line.
  let upK = 0, bi = 0, tug = 0, open = 0, rip = 0, hips = 0, hipL = 0;
  for (let i = 0; i < 3; i++) { const b = BITES[i], u = ss(lin(t, b - 0.48, b - 0.04)) * (1 - ss(lin(t, b + 0.28, b + 0.6))); if (u > upK) { upK = u; bi = i; }
    tug = Math.max(tug, pulse(t, b + 0.16, 0.11)); rip += bump(t, b + 0.08, b + 0.22, b + 0.26, b + 0.46); open = Math.max(open, ss(lin(t, b - 0.32, b - 0.1)) * (1 - ss(lin(t, b - 0.02, b + 0.05)))); const dz = bump(t, b + 0.32, b + 0.42, b + 0.52, b + 0.72) * (i < 2 || t < 3.4 ? 1 : 0); hips += Math.sin((t - b - 0.3) * Math.PI / 0.21) * dz; hipL += Math.sin((t - b - 0.36) * Math.PI / 0.21) * dz; }
  const nB = BITES.filter(b => t > b + 0.03).length, chew = BITES.some(b => t > b + 0.08 && t < b + 0.85), bend = upK * (1 - 0.75 * rip);
  const smell = bump(t, 0.1, 0.32, 0.42, 0.62), stain = bump(t, 2.42, 2.52, 2.6, 2.74), raise = ramp(t, 3.46, 3.78) * (1 - ramp(t, 5.3, 5.62)), load = bump(t, 3.34, 3.46, 3.5, 3.6), sh = (d) => bump(t - d, 3.9, 4.1, 4.26, 4.44) - bump(t - d, 4.34, 4.54, 4.72, 4.9), bow = bump(t, 4.86, 5.06, 5.14, 5.34), kick = bump(t, 3.5, 3.62, 3.68, 3.86), h = 0.42 * sh(0.03);
  const L = W.paces(kH, [[0.5, 0.66, 0.03, 0.02, 0.1, 0.06, 1.3], [1.5, 1.66, 0.02, -0.03, 0.05, 0.06, 1.2], [2.4, 2.54, 0.04, -0.05, 0.1, 0.06, 1.25], [3.46, 3.84, 0.02, 0.02, 0.1, 0.22, 1.1], [4.3, 4.46, 0, 0.02, -0.2, 0.06, 1.1], [4.84, 5.0, 0.01, 0.04, 0, 0.06, 1.15], [5.6, 5.76, 0, 0, 0, 0.05]]), R = W.paces(kH, [[0.64, 0.8, -0.03, 0, -0.1, 0.06, 1.3], [1.3, 1.46, -0.03, -0.02, -0.1, 0.06, 1.25], [2.2, 2.36, -0.03, 0.02, -0.05, 0.06, 1.2], [3.2, 3.36, -0.02, 0, -0.1, 0.06, 1.15], [3.88, 4.04, 0, 0.04, 0.3, 0.06, 1.1], [4.46, 4.62, -0.03, 0.02, -0.25, 0.06, 1.15], [5.42, 5.58, 0, 0, 0, 0.05]]);
  const wt = W.steps(_kf, sd, t, L, R, kH), w = Math.max(-1, Math.min(1, 0.75 * wt + 0.9 * hips - 0.4 * kick + 0.6 * sh(0) + 0.3 * Math.sin(t * 2.4) * (1 - upK)));
  W.over(_kf, sd, w, 1.05); _kf.shift += kH * (-0.085 * bend - 0.05 * rip + 0.03 * raise - 0.04 * stain + 0.03 * bow); _kf.bob = kH * (0.012 + 0.03 * smell - 0.09 * bend - 0.05 * rip - 0.018 * Math.abs(hips) - 0.05 * load - 0.03 * stain - 0.05 * bow + 0.02 * kick);
  _kf.L.th = Math.max(_kf.L.th, 0.5 * smell, 0.3 * Math.max(0, -hips)); _kf.R.th = Math.max(_kf.R.th, 0.5 * smell, 0.3 * Math.max(0, hips));
  W.pose(P.pelvis, h * 0.7, 15 * bend - 5 * rip - 3 * smell + 6 * bow, 7 * hips + 5 * rip, -8 * w); W.pose(P.chest, h, 5 + 19 * bend - 14 * rip - 7 * smell - 8 * kick - 5 * raise * (1 - bow) + 11 * stain + 19 * bow, -8 * hipL - 10 * rip * (bi % 2 ? -1 : 1) + 6 * sh(0.05), 9 * w + 5 * hipL);
  W.pose(P.head, h, 2 + 9 * upK - 8 * rip - 9 * smell - 9 * raise * (1 - bow) + 24 * stain + 5 * bow + (chew ? Math.sin(t * 13.8) * 2 : 0), 5 * stain - 12 * rip * (bi % 2 ? -1 : 1) - 9 * raise * (1 - bow) + 9 * hipL + 9 * sh(0.1), 7 * hipL + 5 * Math.sin(t * 1.4) + 7 * smell);
  const bob = W.plant(em, sd, _kf), A = _kh;
  // right: the kebab. The arm is worked back from the bite he's going for, so it meets his mouth whatever his size
  const sm = smell * (1 - upK), along = mixv(mixv([1, 0.15, 0.2], [1, 0.3, 0.25], Math.max(upK, sm)), [1, 0.45, 0.1], raise), back = mixv(mixv([-0.1, 0.12, 1], [-0.15, 0.25, 1], Math.max(upK, sm)), [-0.25, 0, 1], raise);
  const ref = [BITE[bi][0] * upK, 0.06 + (BITE[bi][1] + 0.018 - 0.06) * upK], at = [KGRIP[0] - ref[1] * KSC / 1.02, KGRIP[1], KGRIP[2] - ref[0] * KSC / 1.02], f = K.dirW(em, ...W.spin([0, 0, 1], h), _v);
  const aim = W.pt(em, _kf, h, -0.07 - 0.03 * hipL, 1.2 - 0.02 * Math.abs(hips), 0.34 + 0.05 * stain, _v3), mo = W.real(em, () => K.mouth(em, 0, 0.03, _v4, bob)), lift = W.pt(em, _kf, h, -0.2 + 0.03 * Math.sin(t * 6), 1.62 - 0.1 * bow + 0.03 * kick, 0.42, _v5), nose = _v5.clone().copy(mo).addScaledVector(f, 0.07 * kH).add(_v2.set(0, -0.015 * kH, 0));
  aim.lerp(nose, sm).lerp(mo, upK).addScaledVector(f, (0.03 * Math.sin(Math.PI * upK) + 0.035 * tug + 0.05 * rip) * kH); aim.y -= 0.02 * tug * kH; aim.lerp(lift, raise);
  const on = ramp(t, 0.02, 0.3) * (1 - ramp(t, D - 0.45, D - 0.15)); W.armOn(em, 'R', -1, h, 8, 12, 24); W.armOn(em, 'L', 1, h, 8, 12, 24); W.hang(em, A, 'R', -1, h); W.hang(em, A, 'L', 1, h); shape(A.hand.R, REST, K.GRIP.can, on); shape(A.hand.L, REST, K.GRIP.flat, on);
  W.place(em, A, 'R', aim, at, along, back, [-0.85, -0.9, 0.05], on, bob, h);
  // left: the chips, flat on the palm, kept level out to his side whatever he's doing (out of the way of it as he bends)
  W.armTo(em, 'L', 1, h, [0.5 + 0.12 * upK + 0.2 * stain, -0.8, 0.28 - 0.1 * upK], [0.16 + 0.2 * upK + 0.2 * stain + 0.1 * hipL, 0.06 + 0.1 * raise, 0.97], on); W.hand(A, 'L', W.spin([0.2, 0.05, 1], h), [0, -1, 0], on);
  // the kebab in its paper, a bite out of it each time (each version made once for the whole game)
  const kb = em.prop('kebab', () => { const g = new THREE.Group(); for (let b = 0; b < 4; b++) { const m = new THREE.Mesh(kebabGeo(b), K.VC()); m.name = 'b' + b; m.visible = b === 0; g.add(m); }
    const pa = new THREE.Mesh(paperGeo(), K.lamb('aidan_paperM', { map: paperTex(), side: THREE.DoubleSide })); pa.position.y = -0.045; pa.name = 'paper'; g.add(pa); return g; });
  for (let b = 0; b < 4; b++) kb.getObjectByName('b' + b).visible = b === nB;
  kb.visible = t > 0.06 && t < D - 0.3; kb.userData.k = KSC * outBack(lin(t, 0.06, 0.28)) * (1 - lin(t, D - 0.55, D - 0.3));
  K.hold(em, kb, 'R', KGRIP, [0, 0, Math.PI / 2], _q2.setFromAxisAngle(Y, Math.PI / 2));
  // the chips, in the other hand (flat, held underneath)
  const tr = em.prop('tray', () => new THREE.Mesh(trayGeo(), K.VC())); tr.visible = kb.visible; tr.userData.k = kb.userData.k / KSC;
  K.hold(em, tr, 'L', [0.0, -0.06, -0.09], [Math.PI, 0, 0]);
  // chips dropping off the tray, onto the floor (and lying there)
  for (let i = 0; i < 5; i++) { const c = em.prop('chip' + i, () => new THREE.Mesh(chipGeo(), chipMat())), t0 = 0.7 + i * 0.72, k = (t - t0) / 0.5;
    c.visible = t > t0 && t < D - 0.2; if (!c.visible) continue; const from = r.grip('lArmL', _v2), land = K.onFloor(em, 0.18 + hash(i) * 0.25, 0.22 + hash(i + 4) * 0.25, _v);
    if (k < 1) { c.position.copy(from).lerp(land, k); c.position.y = from.y + (land.y + 0.005 * kH - from.y) * k * k + Math.sin(Math.PI * k) * 0.05; c.rotation.set((k * 7 + i) * (1 - k), i * 1.3 * k, k * 5 * (1 - k)); }      // (tumbling, flat as it lands)
    else { c.position.copy(land); c.position.y += 0.005 * kH; c.rotation.set(0, i * 1.3, 0); }
    c.scale.setScalar(kH * (1 - lin(t, D - 0.45, D - 0.2))); }
  // a drip of chilli sauce off the bottom of the paper, onto his top: it stays there
  const dr = em.prop('drip', () => new THREE.Mesh(dropGeo(), K.phong('aidan_chilli', { color: KEB.chilli, shininess: 70 }))), dk = lin(t, 2.15, 2.45);
  dr.visible = dk > 0 && dk < 1; if (dr.visible) { const from = r.grip('lArmR', _v2), to = W.pt(em, _kf, h, 0.03, 1.12, 0.14, _v); dr.position.copy(from).lerp(to, dk * dk); dr.scale.set(kH, kH * 1.6, kH); }
  const st = em.prop('stain', () => new THREE.Mesh(splatGeo(), K.lamb('aidan_stain', { color: 0xa8180f }))); st.visible = t > 2.45 && t < D - 0.05;
  st.userData.k = outBack(lin(t, 2.45, 2.6)); if (st.visible) wear(em, st, 'chest', 0.03, -0.03, 0.135, 0, 0, 0, st.userData.k);
  const pf = em.prop('puff', () => sparkles(7)); K.late(em, () => drawSparkles(pf, r.grip('lArmR', _v2), lin(t, D - 0.6, D - 0.2), 0.08 * kH, 0.05 * kH, t, 1));
  K.face(em, { jaw: Math.max(0.62 * open, chew ? 0.22 + 0.18 * Math.sin(t * 13.8) : 0, K.talk(t, 0.3, 0.7), K.talk(t, 3.6, 1.4)), shut: chew ? 0.4 : 0.1 + 0.6 * smell, smile: 0.6 * raise + 0.5 * smell, brow: 0.35 * smell + 0.25 * raise + 0.5 * stain });
  em.at(t, 0.3, 'a', () => em.say(' 3AM KEBAB')); for (let i = 0; i < 3; i++) em.at(t, BITES[i], 'b' + i, () => em.say('', null, 'chomp'));
  em.at(t, 2.45, 'drip', () => em.say('', null, 'splat')); em.at(t, 3.6, 'c', () => em.say('BEST MEAL OF THE DAY. EVERY DAY.'));
  return { hand: A.hand, along: A.along, back: A.back, bob };
}
const _q2 = new THREE.Quaternion();
