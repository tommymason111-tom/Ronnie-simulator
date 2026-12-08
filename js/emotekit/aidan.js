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
const { ramp, lin, ss, pulse, mixv, clamp01, outBack, outCubic, hash, X, Y, Z } = K;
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
export function guinness(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, D = em.dur || 6.8;
  const drunk = clamp01((t - G_T0) / (G_END - G_T0 + 0.4)) ** 1.2, fall = ramp(t, 4.3, 4.78), lieT = t - 4.78, kip = ramp(t, 6.0, 6.38), gone = 5.75;
  const sway = Math.sin(t * 2.3) * (0.03 + 0.09 * drunk) * (1 - fall), lag = Math.sin(t * 2.3 - 0.6) * (0.04 + 0.12 * drunk) * (1 - fall);
  const sR = pintState(t, 'R'), sL = pintState(t, 'L');
  // ---- arms: the one drinking comes up to the mouth; the other holds its pint ready at chest height. Going over, both
  // shoot up (forwards, which is up once he's on his back) holding the pints level
  const ready = { u: [0.36, -0.55, 0.52], l: [-0.12, 0.1, 0.99] }, save = { u: [0.22, 0.05, 1], l: [0.12, 0.25, 1] }, flop = { u: [0.85, -0.2, 0.15], l: [0.9, -0.1, 0.2] };
  const appear = ramp(t, 0.0, 0.35);
  for (const [S, sx, st] of [['R', -1, sR], ['L', 1, sL]]) {
    let u = mixv([0.2, -1, 0.08], ready.u, appear), l = mixv([0.12, -1, 0.15], ready.l, appear);
    u = mixv(u, save.u, fall); l = mixv(l, save.l, fall);
    const drop = ramp(t, gone + 0.05, gone + 0.35) * (1 - kip); u = mixv(u, flop.u, drop); l = mixv(l, flop.l, drop);
    const k2 = kip * (1 - ramp(t, 6.4, 6.7)); u = mixv(u, [0.75, 0.55, 0.1], k2); l = mixv(l, [0.6, 0.8, 0.05], k2);      // (up: arms out, I'M GRAND)
    em.standArms(S, sx, u, l);
  }
  // ---- legs: a soft wide stance, sinking at the knees as it goes; then stiff as a plank going over
  em.legsStand(0.12 + drunk * 0.05, 0.12 + drunk * 0.18 * (1 - fall));
  const tipBack = Math.max(sR.tilt, sL.tilt) / 1.38;
  P.pelvis.setFromAxisAngle(Z, sway * 0.4);
  P.chest.setFromAxisAngle(Z, sway).multiply(_q.setFromAxisAngle(X, -0.12 * tipBack + 0.06 * drunk * (1 - fall)));
  P.head.setFromAxisAngle(X, -0.62 * tipBack + 0.1 * drunk * (1 - tipBack) * (1 - fall) - 0.25 * fall * (1 - ramp(t, 5.2, 5.6))).multiply(_q.setFromAxisAngle(Z, lag * 1.6)).multiply(_q.setFromAxisAngle(Y, Math.sin(t * 1.1) * 0.12 * drunk * (1 - fall)));
  // the one drinking: the arm worked back from the glass's rim, so the rim's on his bottom lip (whatever his size, however far back his head goes)
  for (const [S, st] of [['R', sR], ['L', sL]]) K.sip(em, S, st.up * (1 - fall), st.tilt);
  // ---- the pints (the game's pint, held as a glass is), the refill's shimmer, gone in a shimmer as the dream ends
  for (const [S, st] of [['R', sR], ['L', sL]]) {
    const p = em.prop('pint' + S, pintModel), vis = t > 0.12 && t < gone;
    em.holdGlass(p, S, { tilt: st.tilt, drink: st.up, lvl: st.lvl, visible: vis });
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
  K.face(em, { jaw: Math.max(0.35 * tipBack, say(4.0, 0.5) * 1.3, fall * (1 - kip) * 0.45, say(5.05, 1.4), say(6.05, 0.5)), shut: Math.max(0.55 * tipBack, 0.45 * drunk, 0.6 * fall * (1 - kip)), brow: -0.3 * drunk + 0.6 * kip });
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
  return { hand: { L: handsOn ? 'grip' : 'open', R: handsOn ? 'grip' : 'open' }, bob: -0.78 * kH * k + hop - 0.03 * kH * drunk * (1 - fall), flip, full: true };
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
export function splitg(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH;
  const show = ramp(t, 0.15, 0.55) * (1 - ramp(t, 0.95, 1.2)), sip = ramp(t, 1.05, 1.45) * (1 - ramp(t, 2.85, 3.15)), check = ramp(t, 3.0, 3.3), big = ramp(t, 3.55, 4.05) * (1 - ramp(t, 4.95, 5.3)), point = ramp(t, 3.7, 3.95) * (1 - ramp(t, 4.85, 5.1));
  // right hand: up to the light (eye level, out front), then the pull, then down in front of him to check it
  let u = mixv([0.2, -1, 0.08], [0.34, -0.5, 0.55], ramp(t, 0, 0.3)), l = mixv([0.12, -1, 0.15], [-0.18, 0.1, 0.98], ramp(t, 0, 0.3));
  u = mixv(u, [0.3, 0.05, 0.95], show); l = mixv(l, [-0.25, 0.75, 0.6], show);
  u = mixv(u, [0.3, -0.35, 0.85], check * (1 - big)); l = mixv(l, [-0.3, 0.35, 0.9], check * (1 - big));
  em.standArms('R', -1, u, l);
  // left: hanging, then pointing at the big pint (the arm aimed straight at it), a fist pump at the end
  const pump = pulse(t, 4.55, 0.12), spot = K.at(em, 0.38, 1.22 + Math.sin(t * 2) * 0.03, 0.38, _v3);
  em.standArms('L', 1, mixv([0.2, -1, 0.08], [0.55, -0.6, 0.35], pump), mixv([0.12, -1, 0.15], [0.1, 0.95, 0.25], pump));
  em.legsStand(0.11, 0.04 + 0.12 * check * (1 - big));
  P.chest.setFromAxisAngle(X, -0.1 * sip + 0.18 * check * (1 - big) - 0.12 * big).multiply(_q.setFromAxisAngle(Y, 0.15 * big));
  P.head.setFromAxisAngle(Y, -0.25 * show - 0.22 * check * (1 - big) + 0.35 * big + Math.sin(t * 9) * 0.03 * check * (1 - big)).multiply(_q.setFromAxisAngle(X, -0.5 * sip + 0.08 * check * (1 - big) - 0.1 * big - 0.12 * show));
  K.sip(em, 'R', sip, 1.22 * sip);
  const sh = K.shoulder(em, 'L', 0, _v4), pd = _v5.copy(spot).sub(sh).normalize(), arm = 0.44 * kH;
  K.armTo(em, 'L', sh.addScaledVector(pd, arm), K.dirW(em, 0.3, -1, 0, _v2), 0, point * (1 - pump)); K.toChar(em, pd);
  const ptAlong = [pd.x, pd.y, pd.z];
  // the pint: full, drunk down to the G, hidden while its big twin is up
  const lvl = 1 - (1 - LVL_G) * ss(lin(t, 1.45, 2.75)), pint = em.prop('pintg', pintModel);
  em.holdGlass(pint, 'R', { tilt: 1.22 * sip, drink: sip, lvl, visible: t > 0.08 && big < 0.02 });
  if (big < 0.02) pint.scale.setScalar(kH * outBack(lin(t, 0.08, 0.3)) * (t > 5.2 ? 1 - lin(t, 5.25, 5.45) : 1));
  // the big one: out of his hand, up beside him (on his left, so he's not behind it), turning slowly, glowing
  const bp = em.prop('bigpint', bigPint), hand = r.grip('lArmR', _v2);
  bp.visible = big > 0.01; if (bp.visible) { setPintLevel(bp.getObjectByName('pint'), LVL_G); bp.position.copy(hand).lerp(spot, ss(big)); bp.rotation.set(0, r.yaw + Math.sin(t * 1.4) * 0.35, 0); bp.scale.setScalar(kH * (1 + 2.6 * outBack(big, 1.2)));
    bp.getObjectByName('glow').material.opacity = 1; bp.getObjectByName('tag').visible = big > 0.6; }
  const sp = em.prop('spark', () => sparkles(12)); drawSparkles(sp, bp.position, big > 0.3 ? 0.5 + 0.3 * Math.sin(t * 3) : 0, 0.3 * kH, 0.06 * kH, t);
  const pf = em.prop('puff', () => sparkles(8)); K.late(em, () => drawSparkles(pf, r.grip('lArmR', _v2), lin(t, 5.2, 5.7), 0.09 * kH, 0.06 * kH, t, 5));
  K.face(em, { jaw: Math.max(K.talk(t, 0.35, 0.9), K.talk(t, 3.6, 0.6) * 1.2, K.talk(t, 4.45, 1.1)), shut: Math.max(0.7 * sip, 0.35 * show, 0.25 * check * (1 - big)), brow: -0.4 * check * (1 - big) + 0.7 * big });
  em.at(t, 0.35, 'a', () => em.say('RIGHT. WATCH THIS.')); em.at(t, 1.35, 'b', () => em.say('', null, 'gulp')); em.at(t, 2.2, 'b2', () => em.say('', null, 'gulp'));
  em.at(t, 3.05, 'roll', () => em.say('...', null, 'drumroll')); em.at(t, 3.6, 'c', () => em.say(' SPLIT THE G!', null, 'fanfare'));
  em.at(t, 4.45, 'd', () => em.say('LOOK AT IT. DEAD CENTRE. FRAME IT.')); em.at(t, 5.25, 'e', () => em.say('', null, 'ting'));
  return { hand: { L: point > 0.5 ? 'point' : pump > 0.3 ? 'fist' : 'open', R: t < 5.3 ? 'grip' : 'open' }, along: point > 0.5 ? { L: ptAlong } : null, back: point > 0.5 ? { L: [0, 1, 0] } : null };
}

// ---------------------------------------------------------------- JUST THE ONE
// stout flicking out of the glass on a lurch: drops on a parabola from the rim, then a dark splash on the floor
const dropGeo = () => K.geo('aidan_drop', () => new THREE.SphereGeometry(0.006, 8, 6));
const stoutMat = () => K.phong('aidan_stout', { color: 0x1a0f0a, shininess: 90, specular: 0x886655 });
const splashGeo = () => K.geo('aidan_splash', () => { const s = new THREE.Shape(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, rr = 0.03 * (1 + 0.25 * Math.sin(a * 5) + 0.12 * Math.sin(a * 9 + 1)); (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * rr, Math.sin(a) * rr); } const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; });
const SPL = [[-0.42, 0.5], [0.2, 0.55], [-0.3, 0.62]];      // (where each lurch's stout lands: his right, front)
export function drunk(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, D = em.dur || 5.2;
  // the stagger: the weight goes over to one side, a step out to catch it (3 lurches), the upper body lagging behind
  const lurch = (a, w) => pulse(t, a, w), L1 = lurch(1.15, 0.28), L2 = lurch(2.55, 0.3), L3 = lurch(3.75, 0.26);
  const side = Math.sin(t * 1.9) * 0.6 + L1 * 1.0 - L2 * 1.1 + L3 * 0.9, lag = Math.sin(t * 1.9 - 0.7) * 0.6 + lurch(1.35, 0.3) * 1.0 - lurch(2.75, 0.32) * 1.1 + lurch(3.95, 0.28) * 0.9;
  const hics = [0.75, 2.15, 3.35], hic = hics.reduce((a, h) => a + pulse(t, h, 0.07), 0), down = ramp(t, 4.15, 4.45) * (1 - ramp(t, 4.75, 4.95));
  // legs: wide and soft; a foot steps out on a lurch (the right on the 1st and 3rd, the left on the 2nd) and back
  const stepR = Math.max(L1, L3), stepL = L2;
  r.aim('uLegL', 0.1 + stepL * 0.22, -1, 0.06 + stepL * 0.1); r.aim('lLegL', 0.07 + stepL * 0.18, -1, -0.04);
  r.aim('uLegR', -0.1 - stepR * 0.22, -1, 0.06 + stepR * 0.1); r.aim('lLegR', -0.07 - stepR * 0.18, -1, -0.04);
  P.pelvis.setFromAxisAngle(Z, -side * 0.07).multiply(_q.setFromAxisAngle(Y, side * 0.05));
  P.chest.setFromAxisAngle(Z, lag * 0.16).multiply(_q.setFromAxisAngle(X, 0.08 + hic * 0.16));
  P.head.setFromAxisAngle(Z, lag * 0.3 + Math.sin(t * 3.1) * 0.06).multiply(_q.setFromAxisAngle(X, Math.sin(t * 2.6) * 0.1 - 0.06 - hic * 0.15 - 0.5 * down));
  // right: the pint, out in front sloshing about (down to the mouth for the last of it at the end); left: round a mate
  // who isn't there (out to the side, curled round at shoulder height), then a hand on his heart for the speech
  const heart = ramp(t, 2.9, 3.15) * (1 - ramp(t, 3.85, 4.05));
  em.standArms('R', -1, [0.36, -0.32 + hic * 0.25, 0.8], [0.08 + side * 0.12, 0.25, 0.95]);
  const balance = Math.max(L1, L2, L3), hang = [0.3 + side * 0.08, -0.9, 0.22], outB = [0.62, -0.66, 0.3];      // (loose, swinging; out for balance on a lurch, never up at the shoulder)
  em.standArms('L', 1, mixv(mixv(hang, outB, balance), [0.3, -0.75, 0.5], heart), mixv(mixv([0.22, -0.72, 0.6], [0.72, -0.35, 0.4], balance), [-0.85, 0.35, 0.3], heart));
  K.sip(em, 'R', down, 1.3 * down);
  // the pint: tipping with the lurches (the surface tries to stay level), the last of it downed at the end
  const pint = em.prop('pint', pintModel), slosh = side * 0.22 + hic * 0.4, lvl = 0.62 - 0.08 * lin(t, 1.1, 1.3) - 0.07 * lin(t, 2.5, 2.7) - 0.47 * lin(t, 4.25, 4.7);
  em.holdGlass(pint, 'R', { tilt: Math.max(1.3 * down, -slosh), drink: down, lvl, visible: t > 0.06 && t < D - 0.32 });
  pint.scale.setScalar(kH * outBack(lin(t, 0.06, 0.26)) * (1 - lin(t, D - 0.5, D - 0.32)));
  // stout flicking out on each lurch, landing as a dark splash
  for (let j = 0; j < 3; j++) { const t0 = [1.12, 2.52, 3.72][j];
    for (let i = 0; i < 4; i++) { const d = em.prop('d' + j + i, () => new THREE.Mesh(dropGeo(), stoutMat())), k = (t - t0 - i * 0.03) / 0.55; d.visible = k > 0 && k < 1;
      if (d.visible) { const from = r.grip('lArmR', _v2).add(_v.set(0, 0.08 * kH, 0)), land = K.onFloor(em, SPL[j][0] + (hash(i + j * 4) - 0.5) * 0.08, SPL[j][1] + (hash(i + 9) - 0.5) * 0.06, _v);
        d.position.copy(from).lerp(land, k); d.position.y = from.y + (land.y - from.y) * k * k + Math.sin(Math.PI * k) * 0.12 * kH; d.scale.setScalar(kH * (1 - 0.3 * k)); } }
    const sp = em.prop('s' + j, () => new THREE.Mesh(splashGeo(), stoutMat())), ks = lin(t, t0 + 0.5, t0 + 0.62); sp.visible = ks > 0 && t < D - 0.2; if (sp.visible) { K.onFloor(em, SPL[j][0], SPL[j][1], sp.position); sp.position.y += 0.003; sp.scale.set(kH * ks * (1 - lin(t, D - 0.5, D - 0.2)), 1, kH * ks * (1 - lin(t, D - 0.5, D - 0.2))); sp.rotation.y = j * 1.7; } }
  const pf = em.prop('puff', () => sparkles(6)); K.late(em, () => drawSparkles(pf, r.grip('lArmR', _v2), lin(t, D - 0.55, D - 0.15), 0.08 * kH, 0.05 * kH, t, 2));
  K.face(em, { jaw: Math.max(K.talk(t, 0.25, 1.2), K.talk(t, 1.6, 1.0), K.talk(t, 2.95, 1.1), K.talk(t, 4.75, 0.4), hic * 0.4, 0.35 * down), shut: 0.45 + 0.25 * Math.sin(t * 0.9) ** 2 - 0.3 * hic, brow: 0.25 * heart - 0.2 });
  const L = ['JUST THE ONE, LADS... *HIC*', 'WHO MOVED THE FLOOR?', 'YOU\'RE ALL MY BEST MATES. ALL OF YOUS.', 'SAME AGAIN?'], at = [0.25, 1.6, 2.95, 4.75];
  for (let i = 0; i < 4; i++) em.at(t, at[i], 'd' + i, () => em.say(L[i], null, i === 3 ? 'clink' : null));
  for (let i = 0; i < 3; i++) em.at(t, hics[i], 'h' + i, () => em.say('*HIC*', null, 'pop'));
  for (let i = 0; i < 3; i++) em.at(t, [1.15, 2.55, 3.75][i], 'l' + i, () => em.say('', null, 'slosh'));
  em.at(t, 4.3, 'gulp', () => em.say('', null, 'gulp'));
  return { hand: { L: heart > 0.5 ? K.GRIP.flat : K.GRIP.cradle, R: 'grip' }, spin: lag * 0.12, bob: -0.035 * kH - Math.abs(side) * 0.02 * kH };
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
  const p = [], R = K.rnd(7), inBite = (x, y) => { for (let b = 0; b < bites; b++) { const cx = [0.0, -0.035, 0.03][b], cy = 0.07 - b * 0.02; if ((x - cx) ** 2 / 0.04 ** 2 + (y - cy) ** 2 / 0.035 ** 2 < 1) return true; } return false; };
  // the pitta: two soft curved leaves (front and back), joined round the bottom, open at the top with a torn edge;
  // golden, toasted darker in patches with a few scorch spots; the soft white inside where it's open
  for (const sz of [-1, 1]) p.push(...pittaLeaf(sz, inBite));
  p.push(K.part(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12, 1, false, Math.PI / 2, Math.PI), KEB.pitta, [0, -0.06, 0], [0, 0, Math.PI / 2], [1, 1, 1]));
  // the meat: thin curled slices packed in and sticking out the top
  for (let i = 0; i < 26; i++) { const x = -0.055 + R() * 0.11, y = 0.0 + R() * 0.075, z = (R() - 0.5) * 0.03; if (inBite(x, y)) continue;
    p.push(K.part(new THREE.CylinderGeometry(0.014 + R() * 0.006, 0.014, 0.003, 8, 1, false, 0, Math.PI * (0.8 + R() * 0.6)), KEB.meat[i % 4], [x, y, z], [R() * 1.2, R() * 3, 1.2 + R() * 0.8])); }
  // salad: shredded lettuce, tomato half-moons, red onion rings
  for (let i = 0; i < 14; i++) { const x = -0.055 + R() * 0.11, y = 0.035 + R() * 0.05; if (inBite(x, y)) continue; p.push(K.part(new THREE.BoxGeometry(0.004, 0.03, 0.002), KEB.lettuce[i % 3], [x, y, (R() - 0.5) * 0.03], [R() - 0.5, R(), R() - 0.5])); }
  for (let i = 0; i < 4; i++) { const x = -0.045 + i * 0.03, y = 0.055 + R() * 0.02; if (inBite(x, y)) continue; p.push(K.part(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 10, 1, false, 0, Math.PI), KEB.tom, [x, y, (R() - 0.5) * 0.02], [Math.PI / 2, 0, R() * 0.6 - 0.3])); }
  for (let i = 0; i < 4; i++) { const x = -0.05 + i * 0.033, y = 0.065 + R() * 0.015; if (inBite(x, y)) continue; p.push(K.part(new THREE.TorusGeometry(0.009, 0.0018, 4, 12), KEB.onion, [x, y, (R() - 0.5) * 0.02], [R() * 3, R() * 3, 0])); }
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
export function kebab(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, D = em.dur || 5.4;
  // three bites: up to the mouth (the head coming down to meet it), teeth in, a tug, back down; chewing after each.
  // Then held up like a trophy for the line.
  let upK = 0, bi = 0, tug = 0, open = 0;
  for (let i = 0; i < 3; i++) { const b = BITES[i], u = ss(lin(t, b - 0.48, b - 0.04)) * (1 - ss(lin(t, b + 0.28, b + 0.7))); if (u > upK) { upK = u; bi = i; }
    tug = Math.max(tug, pulse(t, b + 0.16, 0.11)); open = Math.max(open, ss(lin(t, b - 0.32, b - 0.1)) * (1 - ss(lin(t, b - 0.02, b + 0.05)))); }
  const nB = BITES.filter(b => t > b + 0.03).length, chew = BITES.some(b => t > b + 0.08 && t < b + 0.85);
  const look = ramp(t, 0.2, 0.45) * (1 - ramp(t, 0.7, 0.9)), raise = ramp(t, 3.5, 3.85) * (1 - ramp(t, 4.75, 5.05));
  em.legsStand(0.12, 0.08);
  P.chest.setFromAxisAngle(X, 0.1 + 0.07 * upK - 0.06 * raise);
  P.head.setFromAxisAngle(X, 0.06 + 0.26 * look + 0.14 * upK - 0.12 * tug - 0.14 * raise + (chew ? Math.sin(t * 13.8) * 0.025 : 0)).multiply(_q.setFromAxisAngle(Z, Math.sin(t * 1.4) * 0.06)).multiply(_q.setFromAxisAngle(Y, 0.12 * look));
  // right: the kebab. The arm is worked back from the bite he's going for, so it meets his mouth whatever his size
  const along = mixv(mixv([1, 0.15, 0.2], [1, 0.3, 0.25], upK), [1, 0.45, 0.1], raise), back = mixv(mixv([-0.1, 0.12, 1], [-0.15, 0.25, 1], upK), [-0.25, 0, 1], raise);
  const ref = [BITE[bi][0] * upK, 0.06 + (BITE[bi][1] + 0.018 - 0.06) * upK], at = [KGRIP[0] - ref[1] * KSC / 1.02, KGRIP[1], KGRIP[2] - ref[0] * KSC / 1.02];
  const aim = K.at(em, -0.05, 1.22, 0.3, _v3), mo = K.mouth(em, 0, 0.03, _v4), lift = K.at(em, -0.2, 1.52, 0.45, _v5);
  aim.lerp(mo, upK).addScaledVector(K.facing(em, _v), (0.03 * Math.sin(Math.PI * upK) + 0.03 * tug) * kH); aim.y -= 0.015 * tug * kH; aim.lerp(lift, raise);
  em.standArms('R', -1, [0.3, -0.7, 0.55], [-0.25, 0.05, 0.96]);
  K.reach(em, 'R', aim, at, along, back, K.dirW(em, -0.8, -1, -0.15, _v2), ramp(t, 0.02, 0.3) * (1 - ramp(t, D - 0.45, D - 0.15)));
  // left: the chips, flat on the palm, at the waist (tipping a little on each bite)
  em.standArms('L', 1, [0.2, -0.88, 0.32], mixv([-0.25, 0.0, 0.97], [-0.28, 0.14, 0.95], upK));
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
  dr.visible = dk > 0 && dk < 1; if (dr.visible) { const from = r.grip('lArmR', _v2), to = K.at(em, 0.03, 1.12, 0.14, _v); dr.position.copy(from).lerp(to, dk * dk); dr.scale.set(kH, kH * 1.6, kH); }
  const st = em.prop('stain', () => new THREE.Mesh(splatGeo(), K.lamb('aidan_stain', { color: 0xa8180f }))); st.visible = t > 2.45 && t < D - 0.05;
  st.userData.k = outBack(lin(t, 2.45, 2.6)); if (st.visible) wear(em, st, 'chest', 0.03, -0.03, 0.135, 0, 0, 0, st.userData.k);
  const pf = em.prop('puff', () => sparkles(7)); K.late(em, () => drawSparkles(pf, r.grip('lArmR', _v2), lin(t, D - 0.6, D - 0.2), 0.08 * kH, 0.05 * kH, t, 1));
  K.face(em, { jaw: Math.max(0.62 * open, chew ? 0.22 + 0.18 * Math.sin(t * 13.8) : 0, K.talk(t, 0.3, 0.7), K.talk(t, 3.6, 1.4)), shut: chew ? 0.4 : 0.1 + 0.2 * look, brow: 0.35 * look + 0.25 * raise });
  em.at(t, 0.3, 'a', () => em.say(' 3AM KEBAB')); for (let i = 0; i < 3; i++) em.at(t, BITES[i], 'b' + i, () => em.say('', null, 'chomp'));
  em.at(t, 2.45, 'drip', () => em.say('', null, 'splat')); em.at(t, 3.6, 'c', () => em.say('BEST MEAL OF THE DAY. EVERY DAY.'));
  return { hand: { L: K.GRIP.flat, R: K.GRIP.can }, back: { L: [0, -1, 0], R: back }, along: { L: [0.15, 0.05, 1], R: along } };
}
const _q2 = new THREE.Quaternion();
