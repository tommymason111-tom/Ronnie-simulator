// LEWIS's emotes (group B emote overhaul, 2.31.320): SIUUU, TOO TALL, LEG DAY, GLAD ALL OVER. Every prop is built
// once and shared by every Lewis (the flag's cloth alone is each body's own: it ripples); all motion is worked out from
// t alone (multiplayer: everyone plays it from the emote's id and start).
import * as THREE from 'three';
import * as K from './kitb.js';
import * as C from './common.js';
import { part, merge } from '../geo.js';
import * as A from './act.js';
import { step, still, feet, hands, REST, SPLAY, FIST, POINT } from './act.js';
import { stood } from './moves.js';
import { keys, bodyKeys, armKeys, HANG, FLAT, body, arm, turned, spun, spunHand } from './keys.js';
const { ramp, lin, ss, mixv, outBack, pulse, lerp, X, Y, Z } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3();
const _c = new THREE.Color(), _e = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);
const FIST_AT = [0, -0.03, -0.075], PALM = [0, -0.025, -0.07];
const LR = [['L', 1], ['R', -1]];
const hash = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// a merged part's colours from where each corner is: f(colour, x, y, z)
function paint(g, f) { const P = g.attributes.position, A = g.attributes.color, c = new THREE.Color(); for (let i = 0; i < P.count; i++) { c.setRGB(A.getX(i), A.getY(i), A.getZ(i)); f(c, P.getX(i), P.getY(i), P.getZ(i)); A.setXYZ(i, c.r, c.g, c.b); } return g; }
// a shape made along +y, turned to lie along `dir`
const along = (g, dir) => { g.applyQuaternion(_q.setFromUnitVectors(Y, _v.set(dir[0], dir[1], dir[2]).normalize())); return g; };
// something turned so its +z points along `fwd` and its +y as near `up` as it can (world)
function aimObj(o, fwd, up) { _bz.copy(fwd).normalize(); _bx.crossVectors(up, _bz); if (_bx.lengthSq() < 1e-8) _bx.set(1, 0, 0); _bx.normalize(); _by.crossVectors(_bz, _bx); o.quaternion.setFromRotationMatrix(_m.makeBasis(_bx, _by, _bz)); }
// the body drawn bigger (a player's stage) or stretched (TOO TALL): drawProps moves every prop out with it and grows it
// evenly. A creature on him keeps its own size, its feet where that point of him is drawn (set up here so drawProps'
// move lands it there)
const _gs = (em) => { const g = em.c.rag.group; return g && (g.scale.x !== 1 || g.scale.y !== 1) ? g.scale : null; };
const _of = new THREE.Vector3(), _oF = new THREE.Vector3();
function ownSize(em, b, B) { K.late(em, () => { const g = _gs(em); if (!g) return; const r = em.c.rag;
  _of.set(B.feet[0], B.feet[1], B.feet[2]).multiplyScalar(B.k * b.scale.x).applyQuaternion(b.quaternion); r.drawn(_oF.copy(b.position).add(_of)).sub(_of);
  b.position.set(r.root.x + (_oF.x - r.root.x) / g.x, _oF.y / g.y, r.root.z + (_oF.z - r.root.z) / g.z); b.scale.multiplyScalar(2 / (g.x + g.y)); }); }
const fatOf = (r) => (r.mesh && r.mesh.morphTargetInfluences && r.mesh.morphTargetInfluences[0]) || 0;
const bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d)), HL = hands(), FL4 = feet();
// a spot in front of him (metres from where he's stood, on a 1.68m body) that goes with his chest wherever it goes
const near = (em, x, y, z, bob, out) => { const k = em.kH; return em.warm ? K.at(em, x, y, z, out) : C.onPart(em, 'chest', out.set(x * k, y * k, z * k), bob, out); };
// a world point from one in his own frame (x to his left, y up from the floor, z ahead; per 1.68m)
const P3 = (em, p, out) => K.at(em, p[0], p[1], p[2], out);

// ================================================================ SIUUU
// RONALDO 7 across his back: a print on his own shirt, cut from his model's back (so it lies on it: no card floating
// behind him), moving with his chest and his belly's swell
const PR = { x0: -0.14, x1: 0.14, y0: -0.165, y1: 0.185 };      // (where on his back: the chest's frame, per 1.68m)
const printTex = () => K.tex('lw_print7', 256, 320, (g, w) => {
  g.clearRect(0, 0, w, 320); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ink = (draw, lw) => { g.lineWidth = lw + 9; g.strokeStyle = '#13233f'; draw(true); g.lineWidth = lw; g.strokeStyle = '#c8102e'; draw(true); g.fillStyle = '#ffffff'; draw(false); };
  g.font = '900 35px "Arial Black", Arial'; const name = 'RONALDO', R = 620, ws = [...name].map(ch => g.measureText(ch).width + 3), tot = ws.reduce((a, b) => a + b, 0);
  ink((st) => { let a = -tot / 2 / R; for (let i = 0; i < name.length; i++) { const am = a + ws[i] / 2 / R; g.save(); g.translate(w / 2 + R * Math.sin(am), 42 + R - R * Math.cos(am)); g.rotate(am); st ? g.strokeText(name[i], 0, 0) : g.fillText(name[i], 0, 0); g.restore(); a += ws[i] / R; } }, 5);
  g.font = '900 248px "Arial Black", Arial'; ink((st) => st ? g.strokeText('7', w / 2, 204) : g.fillText('7', w / 2, 204), 12);
});
const printMat = () => K.lamb('lw_printM', { map: printTex(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
// The print is skinned like the shirt under it (his own skin's weights, bound to his skeleton): it bends with his back
// and his belly's swell exactly, so it can sit 2.6mm off it. Every back-facing triangle that reaches the print's patch is
// in it; the picture (laid on flat from behind) is clear round its edges, so the rest of each shows nothing
function printGeo(em) { const r = em.c.rag, src = r.mesh && r.mesh.geometry; if (!src || !src.index || !r.parts || !r.parts.chest || !src.attributes.skinIndex) return null;
  return K.geo('lw_print_' + src.attributes.position.count, () => {      // (every body of his has its own copy of his model: keyed by the model, not the copy)
    const P = src.attributes.position, N = src.attributes.normal, I = src.index, n = P.count, cd = r.parts.chest.def, k = (r.height || 1.68) / 1.68;
    const M = src.morphAttributes.position && src.morphAttributes.position[0], rl = src.morphTargetsRelative;
    const si = src.attributes.skinIndex, sw = src.attributes.skinWeight, back = new Uint8Array(n), near = new Uint8Array(n), mg = 0.02;
    for (let i = 0; i < n; i++) { const x = (P.getX(i) - cd.center.x) / k, y = (P.getY(i) - cd.center.y) / k, z = (P.getZ(i) - cd.center.z) / k;
      if (z > -0.04 || N.getZ(i) > -0.1 || Math.abs(x) > 0.24) continue; back[i] = 1; near[i] = x > PR.x0 - mg && x < PR.x1 + mg && y > PR.y0 - mg && y < PR.y1 + mg ? 1 : 0; }
    const map = new Int32Array(n).fill(-1), tri = []; let nv = 0;
    for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (!back[a] || !back[b] || !back[c] || !(near[a] || near[b] || near[c])) continue; for (const q of [a, b, c]) { if (map[q] < 0) map[q] = nv++; tri.push(map[q]); } }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), sI = new Uint16Array(nv * 4), sW = new Float32Array(nv * 4), mp = M ? new Float32Array(nv * 3) : null, off = 0.0026 * k;
    for (let i = 0; i < n; i++) { const j = map[i]; if (j < 0) continue; const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), x = (P.getX(i) - cd.center.x) / k, y = (P.getY(i) - cd.center.y) / k;
      pos.set([P.getX(i) + nx * off, P.getY(i) + ny * off, P.getZ(i) + nz * off], j * 3); nor.set([nx, ny, nz], j * 3); uv.set([(PR.x1 - x) / (PR.x1 - PR.x0), (y - PR.y0) / (PR.y1 - PR.y0)], j * 2);
      for (let c = 0; c < 4; c++) { sI[j * 4 + c] = si.getComponent(i, c); sW[j * 4 + c] = sw.getComponent(i, c); }
      if (mp) mp.set(rl ? [M.getX(i), M.getY(i), M.getZ(i)] : [M.getX(i) - P.getX(i), M.getY(i) - P.getY(i), M.getZ(i) - P.getZ(i)], j * 3); }
    const g = new THREE.BufferGeometry(); g.setIndex(tri); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(sI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sW, 4));
    if (mp) { g.morphAttributes.position = [new THREE.BufferAttribute(mp, 3)]; g.morphTargetsRelative = true; } g.computeBoundingSphere(); precompilePrint(g); return g; }); }
// (its shader made with the rest beforehand, as common.js does its garments': drawing it the first time doesn't stall)
let _pc = null;
function precompilePrint(g) { const RS = typeof window !== 'undefined' && window.RS, R = RS && RS.renderer; if (!R || !R.compile || !RS.scene) return;
  try { if (!_pc) { const bone = new THREE.Bone(); _pc = { sk: new THREE.Skeleton([bone]), cam: new THREE.PerspectiveCamera(), root: new THREE.Group() }; _pc.root.add(bone); }
    const m = new THREE.SkinnedMesh(g, printMat()); m.bind(_pc.sk); m.frustumCulled = false; _pc.root.add(m); R.compile(_pc.root, _pc.cam, RS.scene); m.removeFromParent(); if (R.initTexture) R.initTexture(printTex());
  } catch (e) { /* (not ready to draw yet: made the first time it's drawn instead) */ } }
// on his back (in his group, bound to his skeleton) for the emote; off again when it stops
function wearPrint(em, t, D) { const r = em.c.rag, g = printGeo(em); if (em.warm || !g || !r.group || !r.mesh.skeleton) return null;
  let pr = em._lwPrint; if (!pr || pr.geometry !== g) { pr = em._lwPrint = new THREE.SkinnedMesh(g, printMat()); pr.frustumCulled = false; pr.name = 'print7'; }
  if (pr.parent !== r.group || pr.skeleton !== r.mesh.skeleton) { r.group.add(pr); pr.bind(r.mesh.skeleton, r.mesh.bindMatrix); pr.receiveShadow = !!r.mesh.receiveShadow; em.onStop(() => pr.removeFromParent()); }
  if (pr.morphTargetInfluences) pr.morphTargetInfluences[0] = fatOf(r); pr.visible = t < D - 0.04; return pr; }

// THE BEATS: off he goes: round and away from you, six quick steps, knees up, arms going (RONALDO 7 on his back); both feet down, right down, his arms behind him; UP, arms over his head, half
// a turn in the air, his heels tucked, back to where he started; and DOWN: feet wide, arms flung down and out, his knees taking it, his chest up out of it, his chin up: SIUUUU, and again, and
// again with his whole chest; then a nod (that's how it's done), a look each way, and he struts back in.
const SU = { turn: 0.36, up: 0.98, land: 1.5, jump: 0.38, out: 2.98 };
const LOOSE = { thumb: 0.45, index: 0.55, middle: 0.6, ring: 0.65, pinky: 0.7 };
const SI_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.13,   0,   0,  -8,   7, 14,  0,  15, 24,  3,   6,-30,  0,  0],      // (a last look at you)
  [0.24,   0,   0,  -4,   8,  6,  0,  18, 10,  0,   6,-26,  0,  0],
  [0.33,   0,   1,  -9,  10,-12, -3,  22, 12, -2,   4,  0,  0,  0],      // (away: a step)
  [0.41,   0,   1,  -3,   8,  0,  0,  17,  0,  0,   0,  0,  0,  0],
  [0.49,   0,   1,  -9,  10, 12,  3,  22,-12,  2,   4,  0,  0,  0],      // (and another)
  [0.57,   0,   1,  -3,   8,  0,  0,  17,  0,  0,   0,  0,  0,  0],
  [0.65,   0,   0,  -9,  10,-12, -3,  20, 12, -2,   4,  0,  0,  0],
  [0.73,   0,   0,  -4,   8,  0,  0,  16,  0,  0,   0,  0,  0,  0],
  [0.90,   0,  -3, -24,  24,  0,  0,  40,  0,  0,  10,  0,  0,  0],      // (right down)
  [0.99,   0,   1,   1,  -2,  0,  0,  -8,  0,  0, -22,  0,  0, 24],      // (UP)
  [1.14,   0,   0,   0,  -8,  8,  0, -16, 14,  0, -18, 30,  0, 20],      // (his head round first)
  [1.34,   0,   0,   0,   4,  6,  0,   6,  8,  0,   6, 20,  0, 10],
  [1.50,   0,   0,  -5,   6,  0,  0,  12,  0,  0,   8,  0,  0,  0],      // (DOWN)
  [1.58,   0,   2, -21,  16,  0,  0,  26,  0,  0,  12,  0,  0,  0],
  [1.76,   0,  -4,  -7,  -9,  0,  0, -20,  0,  0, -24,  0,  0,  0],      // (SIUUUU)
  [1.96,   0,   1, -14,   2,  0,  0,  -6,  0,  0, -12,  0,  0,  0],
  [2.14,   0,  -5,  -6, -11,  0,  0, -25,  0,  0, -32,  0,  0,  0],      // (again)
  [2.34,   2,   0, -14,   1,  4,  2,  -8,  6,  2, -14,  4,  4,  0],
  [2.54,  -1,  -6,  -5, -12, -2, -1, -28, -3, -1, -36, -3, -3,  0],      // (and again)
  [2.80,   0,  -2, -10,  -3,  0,  0, -14,  0,  0, -22,  0,  0,  0],
  [3.02,  -6,   1,  -8,   4, -4, -5,   8, -8, -4,  10,-10, -6,  0],      // (that's how it's done)
  [3.20,   7,   0,  -4,  -2,  8,  6,  -5, 12,  5,  -6, 26,  8,  0],
  [3.40,  -7,   0,  -6,  -2, -9, -6,  -4,-13, -5,  -6,-28, -8,  0],      // (and the strut)
  [3.60,   6,   1,  -4,  -2,  8,  5,  -5, 11,  4, -10, 12,  6,  0],
  [3.80,  -2,  -1,  -6,   2, -3, -2,   4, -4, -2,  10,  0, -3,  0],
  [3.98,   1,  -1,  -2,  -2,  1,  1,  -4,  2,  0,  -6,  0,  2,  0],
  [4.18,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
const SI_A = (o) => armKeys([[0.00, ...HANG], [0.16, 10 + 30 * o, 16, 96, 10, 0, 0], [0.33, -44 * o, 14, 96, 12, 0, 0], [0.49, 52 * o, 14, 98, 12, 0, 0], [0.65, -44 * o, 14, 96, 12, 0, 0], [0.76, 10, 18, 70, 0, 0, 0], [0.87, -60, 20, 18, 0, 20, 10], [1.05, 112, 26, 26, 0, 0, 0], [1.16, 160, 26, 12, 0, 0, -6], [1.32, 92, 80, 18, -10, 30, -10], [1.49, -26, 42, 8, 0, 60, -26], [1.6, -18, 48, 16, 0, 60, -14],
  [1.78, -34, 40, 5, 0, 60, -30], [1.97, -16, 50, 20, 0, 60, -14], [2.15, -36, 42, 5, 0, 60, -32], [2.35, -18, 50, 20, 0, 60, -14], [2.55, -38, 42, 5, 0, 60, -34], [2.8, -24, 44, 12, 0, 50, -20], [3.02, 10, 34, 50, 0, 0, 6], [3.2, 14 - 26 * o, 26, 46, 0, 0, 6], [3.4, 10 + 26 * o, 26, 48, 0, 0, 6], [3.6, 10 - 22 * o, 24, 44, 0, 0, 6], [3.84, 8, 18, 30, 6, 0, 6], [4.16, ...HANG]]), SI_L = SI_A(1), SI_R = SI_A(-1);
// (his hips' way over the floor, metres behind where he's stood; his feet, each where it's put down)
const SI_GO = keys([[0, 0], [0.16, -0.05], [0.33, -0.2], [0.49, -0.34], [0.65, -0.41], [0.9, -0.42], [0.99, -0.42], [1.5, 0], [4.2, 0]]), W_L = { x: 0, z: 0, yaw: 0, up: 0, th: 0 }, W_R = { x: 0, z: 0, yaw: 0, up: 0, th: 0 };
// a foot put down somewhere else: off (z, behind where he's stood), turned so far round with him
function goTo(W, p, t, t0, t1, z, yaw, up) { if (t <= t0) return; const u = Math.min(1, (t - t0) / (t1 - t0)), k = ss(u), c = Math.cos(yaw), n = Math.sin(yaw), x1 = p.x * c + p.z * n, z1 = p.z * c - p.x * n + z; W.x += (x1 - W.x) * k; W.z += (z1 - W.z) * k; W.yaw += (yaw - W.yaw) * k; if (u < 1) { W.up += up * Math.sin(Math.PI * u); W.th += 0.9 * Math.sin(Math.PI * Math.min(1, u * 1.25)); } }
export function siu(em, t) {
  const k = em.kH, D = em.dur || 4.2, w = em.w ?? 1, s = stood(em), F = still(FL4);
  wearPrint(em, t, D); const dust = C.puff(em, 'siuDust', 10);
  const air = lin(t, SU.up, SU.land), flying = t > SU.up && t < SU.land;
  // turning round: away from you as he sets off, then in the air the rest of the way round (π and -π are the same turn)
  const spin = t < SU.up ? Math.PI * ramp(t, 0.02, SU.turn) : -Math.PI + Math.PI * (0.4 * air + 0.6 * ss(air)), a = spin * w, go = SI_GO(t)[0] * k, c = Math.cos(a), n = Math.sin(a), ox = -go * n, oz = go * c;      // (ox, oz: that way over the floor, in his own turned frame)
  F.sway += ox; F.shift += oz;
  if (t < SU.up) { for (const [S, W] of [['L', W_L], ['R', W_R]]) { const p = s[S]; W.x = p.x; W.z = p.z; W.yaw = W.up = W.th = 0;
      if (S === 'L') { goTo(W, p, t, 0.02, 0.17, -0.07 * k, 1.9, 0.09 * k); goTo(W, p, t, 0.33, 0.49, -0.38 * k, Math.PI, 0.2 * k); goTo(W, p, t, 0.64, 0.79, -0.42 * k, Math.PI, 0.15 * k); }
      else { goTo(W, p, t, 0.15, 0.33, -0.24 * k, Math.PI, 0.18 * k); goTo(W, p, t, 0.49, 0.65, -0.44 * k, Math.PI, 0.2 * k); goTo(W, p, t, 0.76, 0.88, -0.42 * k, Math.PI, 0.07 * k); }
      const f = F[S]; f.x = W.x * c - W.z * n - p.x; f.z = W.z * c + W.x * n - p.z; f.yaw = p.yaw - (W.yaw - a); f.up = W.up; f.th = W.th; } }
  else for (const [S, sx] of LR) { const f = F[S], wide = ramp(t, SU.up + 0.24, SU.land - 0.04), tuck = bump(t, SU.up + 0.03, SU.up + 0.22, SU.land - 0.24, SU.land - 0.03); f.x = ox + sx * 0.15 * k * wide; f.z = oz - 0.16 * k * tuck + 0.03 * k * wide; f.yaw = s[S].yaw - sx * 0.1 * wide;
      if (flying) { const h = SU.jump * k * 4 * air * (1 - air); f.up = h + 0.2 * k * tuck; f.th = 0.7 * tuck + 0.5 * (1 - wide); } }
  if (flying) F.bob += SU.jump * k * 4 * air * (1 - air);
  step(F.R, t, 3.02, 3.2, 0.08 * k, 0.06 * k, 0.06 * k); step(F.L, t, 3.22, 3.4, -0.13 * k, 0.02 * k, 0.06 * k); step(F.R, t, 3.42, 3.6, 0.07 * k, -0.09 * k, 0.06 * k); step(F.L, t, 3.66, 3.82, -0.02 * k, -0.05 * k, 0.05 * k);
  const bob = body(em, t, SI_B, F, s); spun(em, s, a);
  arm(em, HL, 'L', 1, SI_L(t)); arm(em, HL, 'R', -1, SI_R(t)); spunHand(HL, 'L', a); spunHand(HL, 'R', a);
  // the face: set, then the S and the long IUUUU (the sound's own timing: audio.js siu, from 0.55s before he lands)
  const run = bump(t, 0.04, 0.22, 0.76, 0.88), scream = ramp(t, SU.land + 0.08, SU.land + 0.16) * (1 - ramp(t, 3.0, 3.18)), relax = ramp(t, SU.out, SU.out + 0.3);
  K.face(em, { jaw: Math.max(0.08 * run, 0.2 * pulse(t, SU.land + 0.02, 0.04), scream * (0.86 + 0.06 * Math.sin(t * 9))), shut: 0.3 * scream, brow: -0.55 * scream + 0.4 * relax * (1 - ramp(t, 3.9, 4.15)) + 0.2 * run, smile: 0.5 * relax * (1 - ramp(t, 3.9, 4.15)) });
  em.at(t, SU.land - 0.55, 'r', () => em.say('', null, 'siu')); em.at(t, SU.land, 's', () => em.say('SIUUUUU!', null, 'land'));
  C.puffAt(dust, K.onFloor(em, 0, -0.08, _v3), 0.55 * k, lin(t, SU.land, SU.land + 0.55));
  for (const S of ['L', 'R']) { A.shape(HL.hand[S], REST, LOOSE, bump(t, 0.04, 0.16, 0.8, 0.94)); A.shape(HL.hand[S], HL.hand[S], SPLAY, bump(t, 1.3, 1.46, 2.8, 3.0)); }
  return { hand: HL.hand, along: HL.along, back: HL.back, bob, spin };
}

// ================================================================ BIRDS: Kayla (Palace's bald eagle) and a pigeon
// Made of feathers: each wing two jointed halves (the arm and the hand) that beat, glide, flare and fold along the body;
// the head turns, the beak opens, the legs tuck up in flight and reach out to land. Its own frame: ahead +z, up +y.
// a feather: a long flat leaf from `at`, out along `a` (its angle round from straight back towards the wingtip)
function feather(p, len, wid, col, at, a, th = 0.0045) { const g = part(new THREE.SphereGeometry(1, 7, 4), col, [at[0] + Math.sin(a) * len / 2, at[1], at[2] - Math.cos(a) * len / 2], [0, -a, 0], [wid / 2, th, len / 2]);
  const f = 0.9 + 0.18 * hash(at[0] * 91, at[2] * 57, len * 13); paint(g, (c) => c.multiplyScalar(f)); p.push(g); }
const shade = (amt) => (c, x, y, z) => c.multiplyScalar(1 - amt / 2 + amt * hash(x * 70, y * 70, z * 70));
function birdGeos(B) {
  const k = B.k, sc = (a) => a.map(v => v * k);
  const body = K.geo(B.key + '_body', () => { const p = [];
    p.push(paint(part(K.lathe(B.body.map(([rr, y]) => [rr * k, y * k]), 18), B.col.body, [0, 0, 0], [Math.PI / 2, 0, 0], B.bodyS), (c, x, y, z) => { B.bodyPaint(c, x / k, y / k, z / k); c.multiplyScalar(0.9 + 0.2 * hash(x * 50, y * 50, z * 50)); }));
    for (let i = 0; i < B.tail.n; i++) { const a = (i - (B.tail.n - 1) / 2) * B.tail.fan; feather(p, B.tail.len * k, B.tail.wid * k, B.col.tail, sc([Math.sin(a) * 0.012, 0.006 - Math.abs(a) * 0.01, B.tail.z]), a, 0.004 * k); }
    const g = merge(p); if (B.tailPaint) paint(g, (c, x, y, z) => B.tailPaint(c, x / k, y / k, z / k)); return g; });
  const head = K.geo(B.key + '_head', () => B.head(k));
  const jaw = K.geo(B.key + '_jaw', () => { const g = new THREE.ConeGeometry(B.jaw[0] * k, B.jaw[1] * k, 10, 3); g.rotateX(Math.PI / 2); g.translate(0, 0, B.jaw[1] * k / 2); g.scale(0.72, 0.55, 1); return merge([part(g, B.col.beak)]); });
  const legs = K.geo(B.key + '_legs', () => B.legs(k));
  const inner = K.geo(B.key + '_wing', () => { const p = [], W = B.wing;
    p.push(part(K.tube(W.edge.map(sc), W.edgeR * k, 10, 8), B.col.cov));
    for (let i = 0; i < W.sec.n; i++) { const x = 0.012 * W.span / 0.27 + i * W.span / W.sec.n, a = -0.06 + i * 0.022; feather(p, W.sec.len * (1 + 0.05 * Math.sin(i * 1.7)) * k, W.sec.wid * k, B.col.flight, sc([x, -0.002, 0.004]), a); }
    for (const [row, len, wid, y, z, col] of W.cov) for (let i = 0; i < row; i++) feather(p, len * k, wid * k, col, sc([0.06 * W.span + i * W.span * 0.92 / row, y, z]), 0.06 + 0.03 * Math.sin(i));
    const g = merge(p); if (W.paint) paint(g, (c, x, y, z) => W.paint(c, x / k, y / k, z / k)); return g; });
  const outer = K.geo(B.key + '_tip', () => { const p = [], W = B.wing;
    p.push(part(K.tube(W.tipEdge.map(sc), W.edgeR * 0.85 * k, 8, 8), B.col.cov));
    W.prim.forEach(([len, a], i) => feather(p, len * k, W.primW * k, B.col.flight, sc([W.primAt[0] + i * W.primAt[1], -0.003 - i * 0.0008, 0.012 * W.span / 0.27 - i * 0.004 * W.span / 0.27]), a));
    for (let i = 0; i < W.pcov; i++) feather(p, W.pcovLen * k, W.primW * k, B.col.cov, sc([0.01 + i * W.primAt[1] * 1.6, 0.004, 0.02 * W.span / 0.27]), 0.3 + i * 0.13);
    const g = merge(p); if (W.tipPaint) paint(g, (c, x, y, z) => W.tipPaint(c, x / k, y / k, z / k)); return g; });
  return { body, head, jaw, legs, inner, outer };
}
function birdNode(B) { const G = birdGeos(B), m = K.VC(), root = new THREE.Group(); root.name = B.key;
  const body = K.mesh(G.body, m, 'body'), head = K.mesh(G.head, m, 'head'), jaw = K.mesh(G.jaw, m, 'jaw'), legs = K.mesh(G.legs, m, 'legs'), W = {};
  head.position.set(...B.neck.map(v => v * B.k)); jaw.position.set(...B.hinge.map(v => v * B.k)); head.add(jaw); legs.position.set(...B.hip.map(v => v * B.k)); root.add(body, head, legs);
  for (const sx of [1, -1]) { const w = K.mesh(G.inner, m, 'wing' + sx), o = K.mesh(G.outer, m, 'tip' + sx); w.rotation.order = 'YZX'; o.rotation.order = 'YZX'; w.scale.x = sx;
    w.position.set(sx * B.shoulder[0] * B.k, B.shoulder[1] * B.k, B.shoulder[2] * B.k); o.position.x = B.wing.span * B.k; w.add(o); root.add(w); W[sx] = [w, o]; }
  root.userData.bird = { head, jaw, legs, W, sh: B.shoulder[0] * B.k, fold: B.fold * B.k }; return root; }
// flap: the wings' beat (+ up); spread 1 open .. 0 folded (each wing laid back along its flank, its feathers down over
// its back and side); o: sweep (+ back), tip (the hand's own beat), pitch/yaw/tilt (the head), beak (open), legs (+ tucked back,
// - reaching forward)
function poseBird(b, flap = 0, spread = 1, o = {}) { const u = b.userData && b.userData.bird; if (!u) return;
  const f = 1 - spread, sweep = f * 1.45 + (o.sweep || 0), roll = -f * 0.75, tipSw = f * 0.35 + (o.tipSweep || 0), tipFl = (o.tip ?? -0.45 * flap) * spread - f * 0.1;
  for (const sx of [1, -1]) { const [w, tp] = u.W[sx]; w.rotation.set(roll, sx * sweep, sx * (flap * spread - f * 0.22)); w.position.x = sx * (u.sh + f * u.fold); tp.rotation.set(0, tipSw, tipFl); }
  u.head.rotation.set(o.pitch || 0, o.yaw || 0, o.tilt || 0); u.jaw.rotation.x = o.beak || 0; u.legs.rotation.x = o.legs || 0; }
// placed so its feet (its own frame) stand on `p` (world), turned by q, at size sc
function perch(b, B, p, q, sc) { b.quaternion.copy(q); b.scale.setScalar(sc); b.position.copy(p).sub(_v6.set(B.feet[0], B.feet[1], B.feet[2]).multiplyScalar(B.k * sc).applyQuaternion(q)); }
// along a flight path (world points) at u (0..1): facing the way it goes, banked into the turns
const _tg = new THREE.Vector3();
function flyAlong(b, curve, u, sc, pitch = 0) { const uu = Math.max(0, Math.min(1, u)); curve.getPointAt(uu, b.position); curve.getTangentAt(uu, _v4); curve.getTangentAt(Math.min(1, uu + 0.04), _v5);
  const turn = Math.atan2(_v4.x * _v5.z - _v4.z * _v5.x, _v4.x * _v5.x + _v4.z * _v5.z), bank = Math.max(-0.7, Math.min(0.7, -turn * 9));
  _v3.copy(UP).applyAxisAngle(_tg.copy(_v4).normalize(), bank); aimObj(b, _v4, _v3); if (pitch) b.quaternion.multiply(_q.setFromAxisAngle(X, pitch)); b.scale.setScalar(sc); }

const EAGLE = { key: 'lw_kayla', k: 1, fold: 0.036, neck: [0, 0.07, 0.125], hinge: [0, 0.024, 0.1], hip: [0, -0.055, 0.015], shoulder: [0.052, 0.045, 0.06], feet: [0, -0.205, 0.02],
  col: { body: 0x3b2414, tail: 0xf3f0e8, beak: 0xefb21e, flight: 0x23150b, cov: 0x3d2615 },
  body: [[0, -0.2], [0.035, -0.185], [0.068, -0.135], [0.092, -0.065], [0.1, 0.0], [0.094, 0.06], [0.078, 0.11], [0.06, 0.145], [0.045, 0.165], [0, 0.175]], bodyS: [0.86, 1, 1.02],
  bodyPaint: (c, x, y, z) => { c.lerp(_c.set(0xf2eee4), ramp(z, 0.095, 0.15)); },
  tail: { n: 7, fan: 0.12, len: 0.2, wid: 0.055, z: -0.16 },
  wing: { span: 0.27, edge: [[0, 0, 0.03], [0.1, 0.004, 0.038], [0.2, 0.004, 0.036], [0.27, 0, 0.03]], edgeR: 0.018, sec: { n: 9, len: 0.17, wid: 0.046 },
    cov: [[8, 0.1, 0.04, 0.004, 0.026, 0x40281a], [8, 0.062, 0.036, 0.008, 0.04, 0x4c3220]], tipEdge: [[0, 0, 0.03], [0.07, 0.003, 0.028], [0.13, 0, 0.02]],
    prim: [[0.25, 1.25], [0.29, 1.1], [0.31, 0.95], [0.3, 0.8], [0.27, 0.66], [0.24, 0.52]], primW: 0.042, primAt: [0.06, 0.016], pcov: 5, pcovLen: 0.09 },
  jaw: [0.016, 0.06],
  head: (k) => { const p = [], wh = 0xf2eee4;
    p.push(paint(part(new THREE.SphereGeometry(0.072 * k, 16, 12), wh, [0, 0.035 * k, 0.035 * k], [0, 0, 0], [0.8, 0.82, 1.12]), shade(0.1)), paint(part(new THREE.SphereGeometry(0.058 * k, 12, 8), wh, [0, -0.015 * k, 0], [0, 0, 0], [0.95, 1.1, 0.95]), shade(0.12)));
    for (const sx of [1, -1]) p.push(part(new THREE.SphereGeometry(0.02 * k, 10, 6), wh, [sx * 0.031 * k, 0.067 * k, 0.083 * k], [0, sx * 0.25, 0], [1.1, 0.5, 1.35]),
      part(new THREE.SphereGeometry(0.0105 * k, 10, 8), 0xf3d34a, [sx * 0.04 * k, 0.053 * k, 0.08 * k]), part(new THREE.SphereGeometry(0.0058 * k, 8, 6), 0x0b0b0b, [sx * 0.0468 * k, 0.053 * k, 0.0855 * k]));
    const bk = new THREE.ConeGeometry(0.024 * k, 0.09 * k, 14, 6); bk.rotateX(Math.PI / 2); bk.translate(0, 0, 0.045 * k); bk.scale(0.7, 1.15, 1);
    { const P = bk.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i) / k; P.setY(i, P.getY(i) - 8 * Math.max(0, z - 0.035) ** 2 * k); } bk.computeVertexNormals(); }
    p.push(paint(part(bk, 0xefb21e, [0, 0.034 * k, 0.098 * k]), (c, x, y, z) => c.lerp(_c.set(0xe8cf86), ramp(z / k, 0.16, 0.19))), part(new THREE.SphereGeometry(0.019 * k, 10, 8), 0xf3c24a, [0, 0.038 * k, 0.1 * k], [0, 0, 0], [1.05, 0.95, 0.8]));
    return merge(p); },
  legs: (k) => { const p = [], yel = 0xe9b42a;
    for (const sx of [1, -1]) { p.push(paint(part(new THREE.SphereGeometry(0.036 * k, 10, 8), 0x46301c, [sx * 0.04 * k, -0.035 * k, 0], [0, 0, 0], [0.9, 1.4, 1]), shade(0.25)), part(new THREE.CylinderGeometry(0.0115 * k, 0.0125 * k, 0.08 * k, 10), yel, [sx * 0.045 * k, -0.1 * k, 0.005 * k]));
      for (const [a, l] of [[-0.4, 0.052], [0, 0.058], [0.4, 0.052], [Math.PI, 0.036]]) { const d = [Math.sin(a), 0, Math.cos(a)];
        p.push(part(along(new THREE.CylinderGeometry(0.0072 * k, 0.0085 * k, l * k, 8), d), yel, [sx * 0.045 * k + d[0] * l * k / 2, -0.142 * k, 0.005 * k + d[2] * l * k / 2]));
        p.push(part(along(new THREE.ConeGeometry(0.0058 * k, 0.026 * k, 8), [d[0], -0.9, d[2]]), 0x151515, [sx * 0.045 * k + d[0] * (l + 0.006) * k, -0.152 * k, 0.005 * k + d[2] * (l + 0.006) * k])); } }
    return merge(p); } };

const PIGEON = { key: 'lw_pigeon', k: 1, fold: 0.027, neck: [0, 0.04, 0.072], hinge: [0, 0.03, 0.046], hip: [0, -0.04, 0.008], shoulder: [0.032, 0.028, 0.03], feet: [0, -0.098, 0.01],
  col: { body: 0x8e98a7, tail: 0x7d8694, beak: 0x3a3330, flight: 0x6c7482, cov: 0x9aa3b1 },
  body: [[0, -0.115], [0.02, -0.105], [0.045, -0.072], [0.06, -0.03], [0.064, 0.01], [0.06, 0.045], [0.05, 0.072], [0.035, 0.09], [0, 0.1]], bodyS: [0.92, 1, 1.05],
  bodyPaint: (c, x, y, z) => { const ir = ramp(z, 0.035, 0.07) * ramp(y, -0.03, 0.02); c.lerp(_c.setRGB(0.25 + 0.25 * Math.sin(x * 60 + 1), 0.42, 0.36 + 0.2 * Math.cos(x * 50)), ir * 0.8); },
  tail: { n: 8, fan: 0.09, len: 0.11, wid: 0.03, z: -0.1 }, tailPaint: (c, x, y, z) => { if (z < -0.17 && y > -0.03) c.lerp(_c.set(0x24262b), 0.85); },
  wing: { span: 0.1, edge: [[0, 0, 0.016], [0.05, 0.002, 0.02], [0.1, 0, 0.016]], edgeR: 0.0095, sec: { n: 7, len: 0.085, wid: 0.024 },
    cov: [[6, 0.05, 0.022, 0.003, 0.012, 0x98a1af], [6, 0.032, 0.02, 0.005, 0.02, 0xa9b2bf]], tipEdge: [[0, 0, 0.016], [0.04, 0.002, 0.014], [0.07, 0, 0.01]],
    prim: [[0.12, 1.0], [0.135, 0.86], [0.14, 0.73], [0.135, 0.61], [0.125, 0.5], [0.11, 0.4]], primW: 0.024, primAt: [0.03, 0.008], pcov: 4, pcovLen: 0.045,
    paint: (c, x, y, z) => { if ((z < -0.035 && z > -0.05 && y > 0) || (z < -0.062 && z > -0.082)) c.lerp(_c.set(0x2a2c31), 0.85); },
    tipPaint: (c, x, y, z) => { if (Math.hypot(x, z) > 0.09) c.lerp(_c.set(0x30333a), 0.7); } },
  jaw: [0.0045, 0.016],
  head: (k) => { const p = [], gr = 0x7e8796;
    p.push(paint(part(new THREE.SphereGeometry(0.03 * k, 14, 10), gr, [0, 0.03 * k, 0.012 * k], [0, 0, 0], [0.85, 0.9, 1.05]), shade(0.08)), paint(part(new THREE.SphereGeometry(0.034 * k, 12, 8), 0x5b8a72, [0, -0.002 * k, -0.006 * k], [0, 0, 0], [0.95, 1.05, 0.95]), (c, x) => c.lerp(_c.set(0x7a5a92), 0.5 + 0.5 * Math.sin(x * 160))));
    for (const sx of [1, -1]) p.push(part(new THREE.SphereGeometry(0.0062 * k, 10, 8), 0xe8742a, [sx * 0.019 * k, 0.038 * k, 0.03 * k]), part(new THREE.SphereGeometry(0.0034 * k, 8, 6), 0x0b0b0b, [sx * 0.0228 * k, 0.038 * k, 0.0322 * k]));
    const bk = new THREE.ConeGeometry(0.0062 * k, 0.022 * k, 10, 2); bk.rotateX(Math.PI / 2); bk.translate(0, 0, 0.011 * k);
    p.push(part(bk, 0x3a3330, [0, 0.032 * k, 0.04 * k]), part(new THREE.SphereGeometry(0.0062 * k, 8, 6), 0xe6e0d6, [0, 0.036 * k, 0.043 * k], [0, 0, 0], [1, 0.7, 1.2]));
    return merge(p); },
  legs: (k) => { const p = [], pk = 0xc9545a;
    for (const sx of [1, -1]) { p.push(part(new THREE.CylinderGeometry(0.0045 * k, 0.005 * k, 0.04 * k, 8), pk, [sx * 0.018 * k, -0.035 * k, 0.004 * k]));
      for (const [a, l] of [[-0.45, 0.026], [0, 0.03], [0.45, 0.026], [Math.PI, 0.016]]) { const d = [Math.sin(a), 0, Math.cos(a)];
        p.push(part(along(new THREE.CylinderGeometry(0.0028 * k, 0.0032 * k, l * k, 6), d), pk, [sx * 0.018 * k + d[0] * l * k / 2, -0.056 * k, 0.004 * k + d[2] * l * k / 2])); } }
    return merge(p); } };
// a flight path in his frame (per 1.68m), its last point wherever it's landing this frame: one curve per body, moved
const _cv = new THREE.Vector3();
function pathOf(em, key, pts, end) { const n = pts.length + (end ? 1 : 0), c = em[key] || (em[key] = new THREE.CatmullRomCurve3(Array.from({ length: n }, () => new THREE.Vector3()), false, 'centripetal'));
  pts.forEach((p, i) => P3(em, p, c.points[i])); if (end) c.points[pts.length].copy(end); c.updateArcLengths(); return c; }

// ================================================================ TOO TALL
// up he goes (tall and thin, from the floor, with a wobble), cracks his head on the ceiling (stars), it's cold up there
// (arms round himself, shivering, his breath steaming) and a pigeon lands on his head for a peck; back down with a boing
const starGeo = () => K.geo('lw_stars', () => { const sh = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, rr = i % 2 ? 0.0105 : 0.026, x = Math.sin(a) * rr, y = Math.cos(a) * rr; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const p = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, g = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1 }); g.translate(0, 0, -0.004);
    p.push(part(g, i % 2 ? 0xffe36b : 0xffc21a, [Math.cos(a) * 0.12, Math.sin(a * 2) * 0.012, Math.sin(a) * 0.12], [0, Math.PI / 2 - a, 0])); }
  return merge(p); });
const TT = { bonk: 1.5, pig: [2.85, 3.32, 3.98, 4.45] }, HUG = { thumb: 0.35, index: 0.42, middle: 0.46, ring: 0.5, pinky: 0.55 };
const PIG_IN = [[-1.35, 1.8, 0.95], [-0.8, 1.86, 0.62], [-0.3, 1.8, 0.22]], PIG_OUT = [[0.45, 1.86, 0.45], [1.2, 1.98, 1.0], [2.0, 2.05, 1.6]];
// THE BEATS: down, his arms back, and UP; oh, that's a long way down: teetering, one foot and then the other, his arms out for balance; he gets the hang of it, chin up, ever so proud: BONK. His
// knees go, he reels, one way and the other, a hand to his head; is it cold up here? hugging himself, stamping, one foot to the other; something's landed on his head: stock-still, all but his
// eyes (a wince at every peck); off it goes and he's after it with a hand; then down with a boing, flat on his feet, his arms flying; a look down: all there; a hand across his brow: phew.
const TA_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.24,   0,   1, -15,  13,  0,  0,  26,  0,  0,  14,  0,  0,  0],      // (down...)
  [0.42,   0,  -1,   2,  -5,  0,  0, -11,  0,  0, -14,  0,  0, 16],      // (and UP)
  [0.64,   7,   1,  -5,   4, -4,  5,  12, -6, -8,  36,  8, -8,  0],      // (that's a long way down)
  [0.84,  -8,  -1,  -6,  -3,  6, -6,   2,  8,  9,  30, -6, 10,  0],
  [1.04,   7,   2,  -5,   5, -5,  5,  11, -7, -8,  32,  6, -9,  0],
  [1.24,  -4,  -2,  -3,  -2,  3, -3,  -4,  4,  4,   4, -4,  4,  0],
  [1.46,   0,  -1,   2,  -7,  0,  0, -16,  0,  0, -30,  0,  0,  6],      // (ever so proud)
  [1.56,   2,   3, -17,  15,  4,  2,  28,  6,  4,  34,  6,  6,  0],      // (BONK)
  [1.76,  -8,  -4,  -8,   0, -8, -6,   6,-12, -9,   8,-12,-14,  0],      // (reeling)
  [1.98,   9,  -3, -11,   5,  8,  7,  14, 12,  9,  14, 12, 15,  0],
  [2.22,  -7,   1,  -8,   3, -6, -5,  12, -9, -7,  10,-10,-12,  0],
  [2.46,   3,   0,  -5,   2,  4,  3,   6,  4,  3,   4,  0,  6,  0],
  [2.66,   0,  -3,  -3,  -3,  0,  0,  -7,  0,  0, -14, 20,  0,  0],      // (is there a draught?)
  [2.84,  -6,   1,  -9,   9, -4, -4,  19, -6, -4,  10, -8, -6,  0],      // (hugging himself)
  [2.98,   6,   1,  -6,   7,  4,  4,  16,  6,  4,   8,  8,  6,  0],
  [3.12,  -6,   1,  -9,   9, -4, -4,  19, -6, -4,  10, -8, -6,  0],
  [3.26,   5,   0,  -6,   6,  4,  3,  14,  5,  3,   4,  6,  4,  0],
  [3.37,   0,   1, -13,  10,  0,  0,  18,  0,  0,   2,  0,  0,  0],      // (what's that?)
  [3.48,  -2,   0,  -9,   5, -2, -2,   9, -3, -2,  -6, -4, -5,  0],
  [3.64,   2,   0, -11,   7,  2,  2,  12,  3,  2,   0,  4,  4,  0],
  [3.82,  -2,   0,  -8,   5, -2, -2,   9, -3, -2,  -6, -4, -4,  0],
  [4.02,   2,  -3,  -3,  -4,  4,  3, -10,  8,  4, -20, 20,  6,  0],      // (off it goes)
  [4.16,   4,   1,  -4,  -1,  6,  4,  -4, 12,  4, -14, 28,  6,  6],
  [4.34,   0,   2, -22,  18,  0,  0,  30,  0,  0,  16,  0,  0,  0],      // (boing)
  [4.54,   0,  -3,   2,  -7,  0,  0, -14,  0,  0, -14,  0,  0, 14],
  [4.74,   2,   1,  -8,   5,  4,  2,  11,  6,  2,  22,  4,  4,  0],
  [4.94,  -4,   0,  -4,   2, -6, -3,   8, -8, -3,  28,-12, -4,  0],      // (all there)
  [5.14,   5,  -1,  -5,   0,  6,  4,   2,  8,  4,  14, 14,  6,  0],
  [5.34,  -5,  -4,  -3,  -6, -6, -4, -13, -8, -4, -14, -8,-10,  0],      // (phew)
  [5.54,  -1,   0,  -5,   2,  0,  0,   4,  0,  0,   6,  0,  0,  0],
  [5.78,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
const TA_L = armKeys([[0.00, ...HANG], [0.24, -44, 20, 24, 0, 0, 10], [0.44, 50, 50, 20, -10, 30, -10], [0.64, 20, 96, 22, -20, 50, -14], [0.84, 30, 58, 34, -20, 50, 6], [1.04, 10, 98, 20, -20, 50, -14], [1.26, 10, 46, 40, 0, 20, 0], [1.46, 0, 40, 60, 0, 0, 0], [1.58, 50, 60, 70, -20, 20, 10], [1.78, 30, 84, 26, -20, 40, -14], [2.0, 20, 50, 50, -10, 40, 6], [2.22, 26, 80, 30, -20, 40, -12], [2.5, 20, 36, 60, 10, 20, 0], [2.7, 40, 20, 90, 40, 0, 0], [3.94, 40, 20, 90, 40, 0, 0], [4.1, 60, 40, 60, 0, 0, 0], [4.3, 110, 50, 30, -10, 20, -10], [4.42, 30, 74, 34, -20, 30, -14], [4.6, 20, 40, 60, -10, 0, 0], [4.86, 24, 24, 76, 30, 20, 10], [5.0, 30, 26, 60, 24, 20, 0], [5.12, 24, 24, 78, 30, 20, 10], [5.34, 8, 30, 50, 0, 0, 0], [5.76, ...HANG]]);
const TA_R = armKeys([[0.00, ...HANG], [0.24, -44, 20, 24, 0, 0, 10], [0.46, 50, 50, 20, -10, 30, -10], [0.64, 30, 56, 36, -20, 50, 6], [0.84, 10, 98, 20, -20, 50, -14], [1.04, 30, 58, 34, -20, 50, 6], [1.26, 10, 46, 40, 0, 20, 0], [1.46, 0, 40, 60, 0, 0, 0], [1.57, 60, 84, 84, -10, 0, 0], [1.7, 110, 70, 90, 0, 0, 0], [2.42, 110, 60, 90, 0, 0, 0], [2.6, 60, 40, 100, 10, 0, 0], [2.74, 40, 20, 90, 40, 0, 0], [3.94, 60, 30, 90, 20, 0, 0], [4.08, 140, 30, 40, 0, 20, -10], [4.2, 120, 10, 56, 30, 30, 16], [4.32, 110, 50, 30, -10, 20, -10], [4.44, 30, 74, 34, -20, 30, -14], [4.62, 20, 40, 60, -10, 0, 0], [4.9, 24, 24, 76, 30, 20, 10], [5.06, 34, 26, 62, 24, 20, 0], [5.2, 70, 40, 110, 0, 20, 0], [5.48, 60, 50, 90, -20, 20, 0], [5.77, ...HANG]]);
const RUB_A = [0.85, -0.05, 0.5], RUB_B = [0.05, 1, 0];
export function tall(em, t) {
  const r = em.c.rag, s = em.kH;
  const stars = em.prop('lwStars', () => K.mesh(starGeo(), K.VC())), pig = em.prop('lwPigeon', () => birdNode(PIGEON)), breath = C.puff(em, 'lwBreath', 6);
  // how far up: an overshoot, the knock on the ceiling (a squash), and back down past normal and up again
  const G = outBack(lin(t, 0.35, 1.45), 1.3) - 0.07 * Math.sin(Math.PI * lin(t, 1.5, 1.72)) - outBack(lin(t, 4.0, 4.55), 1.8);
  const kb = ramp(t, TT.bonk + 0.02, TT.bonk + 0.2) * (1 - ramp(t, 2.42, 2.66)), kc = ramp(t, 2.62, 2.85) * (1 - ramp(t, 3.95, 4.15)), ant = Math.sin(Math.PI * lin(t, 0, 0.4));
  const knock = pulse(t, TT.bonk + 0.05, 0.07), rub = Math.sin(t * 9) * 0.035 * kc, brow = bump(t, 5.12, 5.28, 5.36, 5.54);
  // his feet: one and then the other as he teeters; a stagger from the knock; stamping to keep warm; after the pigeon; and flat down again
  const s0 = stood(em), F = still(FL4), tap = (S, a, b, up) => step(F[S], t, a, b, 0, 0, up * s);
  tap('R', 0.52, 0.66, 0.07); tap('L', 0.72, 0.86, 0.08); tap('R', 0.92, 1.06, 0.07); step(F.R, t, 1.6, 1.76, -0.07 * s, -0.12 * s, 0.05 * s); step(F.L, t, 1.82, 1.98, 0.08 * s, -0.08 * s, 0.05 * s); step(F.R, t, 2.06, 2.22, 0, 0.08 * s, 0.05 * s); step(F.L, t, 2.46, 2.62, -0.08 * s, 0.05 * s, 0.05 * s);
  tap('R', 2.84, 2.98, 0.08); tap('L', 2.98, 3.12, 0.08); tap('R', 3.12, 3.26, 0.08); tap('L', 3.24, 3.36, 0.06); step(F.L, t, 4.02, 4.18, 0.03 * s, 0.1 * s, 0.05 * s); step(F.L, t, 4.56, 4.72, -0.03 * s, -0.07 * s, 0.05 * s); step(F.R, t, 4.96, 5.12, 0.07 * s, 0.04 * s, 0.05 * s);
  const bob = body(em, t, TA_B, F, s0);
  arm(em, HL, 'L', 1, TA_L(t)); arm(em, HL, 'R', -1, TA_R(t));
  // a hand rubbing the top of his head; then round himself, rubbing his arms; the back of one across his brow
  if (kb > 0) { K.reach(em, 'R', K.onHead(em, -0.01 + 0.028 * Math.sin(t * 13), 0.112, 0.03 + 0.022 * Math.cos(t * 13), _v, bob), PALM, RUB_A, RUB_B, K.dirW(em, -1, 0.3, 0.35, _v2), kb, bob); turned(HL, 'R', RUB_A, RUB_B, kb); }
  if (kc > 0) for (const [S, sx] of LR) { const al = [-sx * 0.55, -0.15, -0.8], bk = [-sx * 0.35, 0.1, 0.93]; K.reach(em, S, K.onBody(em, 'chest', -sx * 0.165, -0.035 + sx * rub, 0.105 + (sx > 0 ? 0.03 : 0), _v, bob), PALM, al, bk, K.dirW(em, sx * 0.35, -1, 0.45, _v2), kc, bob); turned(HL, S, al, bk, kc); }
  if (brow > 0) { K.reach(em, 'R', K.onHead(em, -0.02 + 0.07 * (1 - ramp(t, 5.26, 5.4)), 0.05, 0.13, _v, bob), PALM, [0.9, 0.2, 0.25], [0.1, 0.3, 0.95], K.dirW(em, -1, 0.1, 0.3, _v2), brow, bob); turned(HL, 'R', [0.9, 0.2, 0.25], [0.1, 0.3, 0.95], brow); }
  // the stars round his head; his breath steaming
  const sk = outBack(lin(t, TT.bonk + 0.02, TT.bonk + 0.2)) * (1 - lin(t, 2.4, 2.62)); stars.visible = sk > 0.01;
  if (stars.visible) { K.onHead(em, 0, 0.21, 0, stars.position, bob); stars.rotation.set(0.15 * Math.sin(t * 5), t * 5, 0); stars.scale.setScalar(s * sk); }
  { const bu = t < 3.59 ? lin(t, 2.98, 3.58) : lin(t, 3.6, 4.2), go = 1 - (1 - bu) ** 2; K.mouth(em, 0, 0.02, _v, bob).addScaledVector(K.facing(em, _v4), (0.07 + 0.22 * go) * s).addScaledVector(K.dirW(em, 1, -0.25, 0, _v4), (0.06 + 0.17 * go) * s); C.puffAt(breath, _v, 0.09 * s, bu); }
  // the pigeon: in from his right, lands on his head, has a peck about, off again
  const [p0, p1, p2, p3] = TT.pig, pk = ramp(t, p0 - 0.05, p0 + 0.1) * (1 - ramp(t, p3 - 0.15, p3)); pig.visible = pk > 0.01 && t < p3;
  if (pig.visible) { const sc = s * 0.95 * (0.3 + 0.7 * pk), hy = r.yaw + 0.35 * Math.sin(t * 2.3) * ramp(t, p1, p1 + 0.2);
    perch(pig, PIGEON, K.onHead(em, 0, 0.093, -0.01, _v, bob), _q2.setFromAxisAngle(UP, hy), sc); const top = _v5.copy(pig.position);
    if (t < p1) { const u = lin(t, p0, p1), uu = 1 - (1 - u) ** 1.6; flyAlong(pig, pathOf(em, '_lwPin', PIG_IN, top), uu, sc, -0.5 * ramp(u, 0.6, 1));
      poseBird(pig, 0.95 * Math.sin(t * 50) * (1 - 0.4 * ramp(u, 0.7, 1)), 1, { sweep: -0.35 * ramp(u, 0.6, 1), legs: 1.1 - 1.7 * ramp(u, 0.55, 0.95), pitch: -0.2 }); }
    else if (t < p2) { const peck = Math.max(pulse(t, 3.45, 0.05), pulse(t, 3.62, 0.05), pulse(t, 3.8, 0.05)); poseBird(pig, 0.4 * Math.sin(t * 40) * (1 - ramp(t, p1, p1 + 0.12)), 1 - ramp(t, p1, p1 + 0.14), { pitch: 0.95 * peck, yaw: 0.3 * Math.sin(t * 6) }); }
    else { const u = lin(t, p2, p3); flyAlong(pig, pathOf(em, '_lwPout', [[0, 1.75, 0]].concat(PIG_OUT), null), 0.0001 + u * 0.999, sc, 0); pig.position.lerp(top, 1 - ramp(u, 0, 0.12));
      poseBird(pig, 0.95 * Math.sin(t * 50), ramp(t, p2, p2 + 0.08), { legs: 1.1 * ramp(u, 0.1, 0.4) }); }
    ownSize(em, pig, PIGEON); }
  K.face(em, { jaw: Math.max(0.1 * ant, 0.35 * ramp(t, 0.5, 0.7) * (1 - ramp(t, 1.3, 1.5)), K.talk(t, 1.55, 1.0, 0.55), K.talk(t, 2.7, 0.95, 0.5), t > 3.65 ? kc * (0.1 + 0.1 * Math.abs(Math.sin(t * 38))) : 0),
    shut: 0.75 * knock + 0.4 * kb + 0.2 * kc, brow: 0.5 * ant + 0.8 * ramp(t, 0.45, 0.7) * (1 - kb) - 0.8 * kb + 0.2 * kc });
  em.at(t, 0.35, 'g', () => em.say('', null, 'grow')); em.at(t, TT.bonk, 'a', () => em.say('MIND YOUR HEAD, LEWY!', null, 'thud')); em.at(t, 2.7, 'b', () => em.say('IS IT COLD UP HERE?')); em.at(t, 4.0, 'c', () => em.say('', null, 'boing'));
  A.shape(HL.hand.L, REST, SPLAY, bump(t, 0.5, 0.64, 2.3, 2.6)); A.shape(HL.hand.R, REST, SPLAY, bump(t, 0.5, 0.64, 1.1, 1.3)); A.shape(HL.hand.R, HL.hand.R, FLAT, Math.max(kb, brow)); A.shape(HL.hand.L, HL.hand.L, HUG, kc); A.shape(HL.hand.R, HL.hand.R, HUG, kc);
  return { hand: HL.hand, along: HL.along, back: HL.back, bob, stretch: [1 + 0.42 * G, 1 - 0.08 * G] };
}

// ================================================================ LEG DAY
// a proper back squat: an Olympic bar (knurled grips, chrome sleeves, two red 25kg bumpers a side, lock collars) across
// his upper back, hands just wider than his shoulders; chalk clapped off first; four reps, hips back and down, knees out
// over his toes, heels down; the last one a grind
// a part with its own corner of a texture (uvf: its u, v -> the atlas'), or none (the atlas' white corner: its colour alone)
function partUV(geo, color, pos, rot, uvf = null) { const g = geo.index ? geo.toNonIndexed() : geo; _m.compose(_v.set(pos[0], pos[1], pos[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _v2.set(1, 1, 1)); g.applyMatrix4(_m);
  const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), src = g.attributes.uv;
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; if (uvf && src) { const o = uvf(src.getX(i), src.getY(i)); uv[i * 2] = o[0]; uv[i * 2 + 1] = o[1]; } else { uv[i * 2] = 0.97; uv[i * 2 + 1] = 0.03; } }
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
const BAR = { y: 0.207, z: -0.119, grip: 0.580 };      // (on his traps: the chest's frame, per 1.68m; his hands either side)
const barTex = () => K.tex('lw_bar', 512, 512, (g) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
  // the bar (the top strip, along it): smooth chrome; the knurled grips darker and cross-hatched; the ring marks
  const X = (x) => (x + 0.655) / 1.31 * 512; g.fillStyle = '#d3d7dc'; g.fillRect(0, 0, 512, 32);
  for (const [a, b] of [[-0.08, 0.08], [0.21, 0.6], [-0.6, -0.21]]) { const x0 = X(a), x1 = X(b); g.fillStyle = '#9aa0a7'; g.fillRect(x0, 0, x1 - x0, 32);
    g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, 32); g.clip(); g.strokeStyle = 'rgba(60,66,74,0.85)'; g.lineWidth = 1; g.beginPath(); for (let x = x0 - 34; x < x1 + 2; x += 3) { g.moveTo(x, 0); g.lineTo(x + 32, 32); g.moveTo(x + 32, 0); g.lineTo(x, 32); } g.stroke(); g.restore(); }
  g.fillStyle = '#d3d7dc'; for (const m of [-0.455, 0.455]) g.fillRect(X(m) - 1.5, 0, 3, 32);
  // a 25kg bumper's face (a disc, 256 across from (0, 64)): red rubber, the raised ring, its weight top and bottom
  g.fillStyle = '#c62828'; g.fillRect(0, 64, 256, 256); const cx = 128, cy = 192;
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 104, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 30px "Arial Black", Arial';
  for (const [y, a] of [[cy - 76, 0], [cy + 76, Math.PI]]) { g.save(); g.translate(cx, y); g.rotate(a); g.fillText('25 KG', 0, 0); g.restore(); }
  g.font = '700 15px Arial'; for (const [x, a] of [[cx - 78, -Math.PI / 2], [cx + 78, Math.PI / 2]]) { g.save(); g.translate(x, cy); g.rotate(a); g.fillText('55 LB', 0, 0); g.restore(); }
});
const barGeo = () => K.geo('lw_barbell', () => { const p = [], chrome = 0xd5d9de, steel = 0xbfc4ca, red = 0xc62828, blk = 0x1c1e21, dark = 0x2b2e33, X0 = 0.655;
  p.push(partUV(new THREE.CylinderGeometry(0.014, 0.014, 1.31, 20, 1, true), 0xffffff, [0, 0, 0], [0, 0, -Math.PI / 2], (u, v) => [v, 1 - (2 + u * 28) / 512]));
  const PL = [[0.026, -0.0275], [0.058, -0.0275], [0.062, -0.0245], [0.195, -0.0245], [0.205, -0.0275], [0.219, -0.0275], [0.225, -0.022], [0.225, 0.022], [0.219, 0.0275], [0.205, 0.0275], [0.195, 0.0245], [0.062, 0.0245], [0.058, 0.0275], [0.026, 0.0275], [0.026, -0.0275]];
  for (const sx of [1, -1]) { const rz = [0, 0, -sx * Math.PI / 2];      // (each end's +y out along the bar)
    p.push(partUV(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 24), steel, [sx * (X0 + 0.006), 0, 0], rz));      // the sleeve's shoulder
    p.push(partUV(new THREE.CylinderGeometry(0.025, 0.025, 0.95 - X0 - 0.012, 22), chrome, [sx * (X0 + 0.012 + (0.95 - X0 - 0.012) / 2), 0, 0], rz));      // the sleeve
    p.push(partUV(new THREE.CylinderGeometry(0.027, 0.026, 0.012, 22), steel, [sx * 0.956, 0, 0], rz), partUV(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 12), dark, [sx * 0.965, 0, 0], rz));      // its end cap, the bolt
    for (let i = 0; i < 2; i++) { const cx = X0 + 0.012 + 0.055 * (i + 0.5);
      p.push(partUV(K.lathe(PL, 40), red, [sx * cx, 0, 0], rz), partUV(K.lathe([[0.0255, -0.0282], [0.05, -0.0282], [0.05, 0.0282], [0.0255, 0.0282], [0.0255, -0.0282]], 28), chrome, [sx * cx, 0, 0], rz));      // a bumper, its steel hub
      if (i === 1) { p.push(partUV(new THREE.RingGeometry(0.0585, 0.205, 48, 1), 0xffffff, [sx * (cx + 0.0249), 0, 0], [0, sx * Math.PI / 2, 0], (u, v) => [u * 0.5, 0.375 + v * 0.5]));      // its face
        for (let b = 0; b < 6; b++) { const a = b / 6 * Math.PI * 2; p.push(partUV(new THREE.CylinderGeometry(0.0042, 0.0042, 0.005, 8), steel, [sx * (cx + 0.029), Math.cos(a) * 0.04, Math.sin(a) * 0.04], rz)); } } }
    const cc = X0 + 0.012 + 0.11 + 0.019;      // the lock collar: a black clamp, its red lever
    p.push(partUV(new THREE.CylinderGeometry(0.043, 0.043, 0.036, 26), blk, [sx * cc, 0, 0], rz), partUV(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 20), dark, [sx * cc, 0, 0], rz));
    p.push(partUV(new THREE.BoxGeometry(0.014, 0.05, 0.012), 0xd32f2f, [sx * cc, 0.062, 0.012], [0.2, 0, 0])); }
  return merge(p); });
const barMat = () => K.phong('lw_barM', { map: barTex(), vertexColors: true, shininess: 70, specular: 0x5a5a5a });
const LD = { reps: [0.9, 1.62, 2.34, 3.06], down: 0.33, pause: 0.04, up: 0.3, upLast: 0.62, line: 4.3 };
function squat(t) { let q = 0, grind = 0;
  for (let j = 0; j < LD.reps.length; j++) { const u = t - LD.reps[j]; if (u < 0) break; const last = j === LD.reps.length - 1, up = last ? LD.upLast : LD.up;
    if (u < LD.down) q = ss(u / LD.down); else if (u < LD.down + LD.pause) q = 1;
    else if (u < LD.down + LD.pause + up) { const a = (u - LD.down - LD.pause) / up; q = 1 - (last ? 0.42 * ss(a / 0.36) + 0.58 * ss((a - 0.56) / 0.44) : ss(a)); if (last) grind = Math.sin(Math.PI * a); }
    else q = 0; }
  return { q, grind }; }
const repTop = (j) => LD.reps[j] + LD.down + LD.pause + (j === LD.reps.length - 1 ? LD.upLast : LD.up);
// HIS HANDS ON THE BAR: each really holds a short length of bar (never drawn), its palm and fingers fitted round it (grips.js), and the arm's put right till that length lies along the real one:
// palms forward behind it, the fingers over the top, the thumbs under, whatever size of hand. All told in his chest's frame, which the bar rides on, so once it's right it stays right.
// (a shoulder rolls out only so far (joints.js): with the bar behind his neck and his elbows down his hands have to be wide and lie slantwise on it. These angles were looked for with the limits on:
// the ones that leave it nearest square in a closed hand, the wrist straight, the elbow below; 13 mm up from the heel of the hand, where his fingertips come round the front of it)
for (const [S, m] of [['L', '-x'], ['R', '+x']]) C.defineGrip('lwbar' + S, 'wrap', { abs: [0, 0, 0], m1: [m, 'w'], m2: ['-z', '-n'], spread: [0, 0, 2, 4], tilt: -23 });
const HB_C = [-0.026, 0.034, -0.029], HB_AL = [0.424, 0.897, 0.127], HB_BK = [-0.133, 0.201, -0.971], HB_EL = [0.061, -0.998, -0.670], _hbc = new THREE.Quaternion(), _hb1 = new THREE.Vector3(), _hb2 = new THREE.Vector3(), _hbA = [0, 0, 0], _hbB = [0, 0, 0], HB_P = { L: new THREE.Vector3(), R: new THREE.Vector3() };
const heldGeo = () => K.geo('lw_barheld', () => { const g = new THREE.CylinderGeometry(0.014, 0.014, 0.16, 20, 1); g.rotateZ(Math.PI / 2); return g; });
const heldBar = (em, S) => { const h = em.prop('lwHeld' + S, () => K.mesh(heldGeo(), barMat())); h.visible = false; return h; };
function onBar(em, S, sx, bar, g, bob) {
  const r = em.c.rag, k = em.kH, st = em._lwHB || (em.onStop(() => { em._lwHB = null; }), em._lwHB = { L: { c: new THREE.Vector3(HB_C[0], HB_C[1], HB_C[2]) }, R: { c: new THREE.Vector3(-HB_C[0], HB_C[1], HB_C[2]) } }), H = st[S], held = heldBar(em, S);
  // which way his hand lies (his chest's frame): up behind the bar, its back to the back of him
  _hb1.set(sx * HB_AL[0], HB_AL[1], HB_AL[2]).applyQuaternion(r.pose.chest).toArray(_hbA); _hb1.set(sx * HB_BK[0], HB_BK[1], HB_BK[2]).applyQuaternion(r.pose.chest).toArray(_hbB);
  const at = HB_P[S].copy(K.onBody(em, 'chest', sx * BAR.grip + H.c.x, BAR.y + H.c.y, BAR.z + H.c.z, _v, bob));
  K.reach(em, S, at, FIST_AT, _hbA, _hbB, _hb2.set(sx * HB_EL[0], HB_EL[1], HB_EL[2]).applyQuaternion(r.pose.chest).applyAxisAngle(Y, r.yaw), g, bob); turned(HL, S, _hbA, _hbB, g);
  if (g < 0.2 || em.warm) return; held.scale.setScalar(k); C.hold(em, S, held, 'lwbar' + S, { key: 'lwbar' });
  if (g > 0.97) C.late(em, () => { bar.updateWorldMatrix(true, false); held.updateWorldMatrix(true, false); _hbc.setFromAxisAngle(Y, r.yaw).multiply(r.pose.chest).invert();
    _hb1.setFromMatrixPosition(held.matrixWorld); _hb2.copy(_hb1); bar.worldToLocal(_hb2); _hb2.x = sx * BAR.grip; _hb2.y = -0.013; _hb2.z = 0; bar.localToWorld(_hb2).sub(_hb1).applyQuaternion(_hbc).divideScalar(k); H.c.addScaledVector(_hb2, 0.6); if (H.c.length() > 0.12) H.c.setLength(0.12); });
}
// THE BEATS: a clap of chalk, a breath, under the bar and up with it, his feet walked out; down, and up, a puff at the top of each, his weight rocked from one foot to the other between them; the
// last one sticks halfway: his knees shake, he goes over one foot and then the other, and it comes: locked out, his head back. A step to keep his feet under it; then in at you, a hand off the
// bar and a finger out: leg day, Ron; the other foot; a leg shaken out, and the other (they've gone).
const LE_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.19,   0,   2,  -7,   6,  0,  0,  14,  0,  0,  18,  0,  0,  0],      // (chalk)
  [0.34,   0,  -4,   1,  -6,  0,  0, -12,  0,  0, -14,  0,  0,  8],      // (a breath)
  [0.56,   0,   2, -11,   8,  0,  0,  12,  0,  0,   4,  0,  0,  0],      // (under it)
  [0.74,   4,   0,  -1,  -3,  0,  3,  -6,  3,  0,  -8,  0,  0,  0],      // (and up)
  [0.89,  -1,   0,  -2,   0,  0,  0,  -3,  0,  0,  -6,  0,  0,  0],
  [1.24,   0,   1,   0,   0,  3,  0,   0,  4,  0,   0,  0,  0,  0],
  [1.57,   4,   0,   1,  -3,  0,  3,  -6,  4,  1, -12,  8,  3,  5],
  [1.64,   2,   0,  -1,   0,  0,  0,  -2,  0,  0,  -4,  0,  0,  0],
  [1.97,   0,   1,   0,   0, -3,  0,   0, -4,  0,   0,  0,  0,  0],
  [2.29,  -5,   0,   1,  -3,  0, -3,  -6, -4, -1, -12,-10, -3,  5],
  [2.36,  -2,   0,  -1,   0,  0,  0,  -2,  0,  0,  -4,  0,  0,  0],
  [2.69,   0,   1,   0,   0,  3,  0,   0,  4,  0,   0,  0,  0,  0],
  [3.01,   0,  -1,   1,  -4,  0,  0,  -8,  0,  0, -18,  0,  0,  5],
  [3.08,   0,   0,  -1,   0,  0,  0,  -2,  0,  0,  -2,  0,  0,  0],
  [3.43,   0,   2,   0,   2,  0,  0,   2,  0,  0,  -4,  0,  0,  0],
  [3.58,  -6,   0,   1,   0, -5, -5,   4, -8, -6,  -8, -6, -8,  0],      // (stuck)
  [3.72,   6,   2,  -2,   3,  6,  5,   8,  8,  6, -14,  6,  8,  0],
  [3.86,  -5,   0,   0,   0, -5, -4,   4, -7, -5, -18, -6, -6,  0],
  [4.07,   0,  -5,   2,  -7,  0,  0, -13,  0,  0, -24,  0,  0,  8],      // (and it comes)
  [4.24,   4,  -6,  -8,   4,  4,  4,   8,  5,  4,  10,  4,  4,  0],
  [4.46,  -4,   6,  -7,   6, -9, -3,  14,-14, -3,  -4,-10, -8,  0],      // (leg day, Ron)
  [4.64,  -2,   4,  -4,   2, -6, -2,   5, -9, -2,  12, -6,  4,  0],
  [4.82,  -4,   7,  -8,   7, -9, -3,  14,-13, -3,  -2,-10, -6,  0],
  [5.02,   7,  -1,  -4,  -2,  6,  5,  -4,  8,  4,   6,  8,  6,  0],
  [5.18,   8,  -1,  -6,   2,  6,  5,   6,  8,  4,  22,  6,  4,  0],      // (they've gone)
  [5.36,  -7,  -1,  -4,  -2, -6, -5,  -3, -8, -4,   4, -8, -6,  0],
  [5.52,  -8,  -1,  -6,   2, -6, -5,   6, -8, -4,  20, -6, -4,  0],
  [5.68,   0,   0,  -3,   1,  0,  0,   3,  0,  0,   6,  0,  0,  0],
  [5.96,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
const LE_R = armKeys([[0.00, ...HANG], [0.2, 50, 20, 80, 10, 0, 0], [0.34, 60, 50, 90, -10, 0, 0], [4.3, 40, 60, 110, -20, 0, 0], [4.46, 80, 10, 14, 0, 40, -6], [4.58, 62, 20, 62, 0, 34, 8], [4.7, 82, 10, 12, 0, 42, -6], [4.8, 66, 20, 54, 0, 34, 8], [4.9, 84, 10, 10, 0, 44, -8], [5.08, 50, 54, 100, -20, 0, 0], [5.5, 30, 46, 80, -10, 0, 0], [5.7, 10, 24, 50, 0, 0, 6], [5.94, ...HANG]]);
const LE_L = armKeys([[0.00, ...HANG], [0.2, 50, 20, 80, 10, 0, 0], [0.34, 60, 50, 90, -10, 0, 0], [5.1, 50, 54, 100, -20, 0, 0], [5.5, 30, 46, 80, -10, 0, 0], [5.72, 10, 24, 50, 0, 0, 6], [5.94, ...HANG]]);
const KN_L = new THREE.Vector3(), KN_R = new THREE.Vector3(), _lb = [];
export function legday(em, t) {
  const s = em.kH, D = em.dur || 6.0;
  const bar = em.prop('lwBar', () => K.mesh(barGeo(), barMat(), 'barbell')), chalk = C.puff(em, 'lwChalk', 9); heldBar(em, 'L'); heldBar(em, 'R');
  const { q, grind } = squat(t), brace = ramp(t, 0.55, 0.8) * (1 - ramp(t, 4.2, 4.5)), shake = grind * Math.sin(t * 41), on = ramp(t, 0.3, 0.58) * (1 - ramp(t, D - 0.5, D - 0.26)), onR = on * (1 - bump(t, 4.3, 4.42, 4.92, 5.1));
  // the hips go back (so the bar stays over his feet) as well as down; his feet out to his squat stance, toes turned out, planted; knees out over them
  const s0 = stood(em), F = still(FL4), st = [ss(lin(t, 0.6, 0.74)), ss(lin(t, 0.76, 0.9))], home = [ss(lin(t, 5.52, 5.68)), ss(lin(t, 5.7, 5.84))];
  step(F.L, t, 0.6, 0.74, 0.09 * s, 0.02 * s, 0.05 * s); step(F.R, t, 0.76, 0.9, -0.09 * s, 0.02 * s, 0.05 * s); step(F.L, t, 4.1, 4.24, 0, -0.1 * s, 0.05 * s); step(F.R, t, 4.3, 4.46, 0, 0.14 * s, 0.06 * s); step(F.L, t, 4.86, 5.0, 0, 0.1 * s, 0.05 * s);
  // (a leg shaken out, and the other)
  for (const [S, a] of [['R', 5.02], ['L', 5.36]]) { const u = bump(t, a, a + 0.08, a + 0.16, a + 0.26), f = F[S]; f.up += 0.17 * s * u; f.z += (0.2 + 0.05 * Math.sin((t - a) * 52)) * s * u; f.x += 0.02 * s * u * Math.sin((t - a) * 44); f.th += 0.35 * u; }
  step(F.R, t, 5.3, 5.36, 0, 0, 0); step(F.L, t, 5.62, 5.76, -0.09 * s, -0.02 * s, 0.05 * s); step(F.R, t, 5.76, 5.9, 0.09 * s, -0.16 * s, 0.05 * s);
  F.L.yaw = s0.L.yaw - 0.24 * st[0] * (1 - home[0]); F.R.yaw = s0.R.yaw + 0.24 * st[1] * (1 - home[1]); F.L.knee = KN_L.set(0.12 + 0.42 * q, 0, 1); F.R.knee = KN_R.set(-0.12 - 0.42 * q, 0, 1);
  const B = (tt) => { const b = LE_B(tt); for (let i = 0; i < 13; i++) _lb[i] = b[i]; _lb[1] -= 25 * q; _lb[2] -= 41 * q - 0.4 * shake; _lb[3] += 26 * q; _lb[6] += 30 * q - 4 * brace; _lb[8] += 0.7 * shake; _lb[9] += 8 * q - 7 * brace; return _lb; };
  const bob = body(em, t, B, F, s0);
  bar.visible = t < D - 0.1; bar.userData.k = Math.max(0.01, outBack(lin(t, 0.28, 0.5)) * (1 - lin(t, D - 0.4, D - 0.12)));
  K.wear(em, bar, 'chest', 0, BAR.y, BAR.z, 0, 0, 0.012 * shake);
  // hands: the chalk clap, then up onto the bar: palms forward, wrists under it, elbows down and back
  const clap = ramp(t, 0.03, 0.15) * (1 - ramp(t, 0.36, 0.5)), apart = 1 - ss(lin(t, 0.05, 0.19)) + ramp(t, 0.34, 0.46);
  arm(em, HL, 'L', 1, LE_L(t)); arm(em, HL, 'R', -1, LE_R(t));
  for (const [S, sx] of LR) { const g = sx > 0 ? on : onR;
    if (clap > 0) { K.reach(em, S, near(em, sx * (0.015 + 0.12 * Math.min(1, apart)), 1.18 + 0.02 * Math.sin(t * 40) * ramp(t, 0.19, 0.22) * (1 - ramp(t, 0.32, 0.36)), 0.27, bob, _v), PALM, [0, 0.45, 1], [sx, 0, 0], K.dirW(em, sx * 0.7, -1, -0.2, _v2), clap, bob); turned(HL, S, [0, 0.45, 1], [sx, 0, 0], clap); }
    A.shape(HL.hand[S], REST, K.GRIP.flat, clap); if (sx < 0) A.shape(HL.hand.R, HL.hand.R, POINT, bump(t, 4.34, 4.44, 4.9, 5.04)); A.shape(HL.hand[S], HL.hand[S], K.GRIP.pole, g); if (g > 0) onBar(em, S, sx, bar, g, bob); }
  C.puffAt(chalk, near(em, 0, 1.18, 0.29, bob, _v3), 0.32 * s, lin(t, 0.19, 0.8));
  // the face: braced; breathing out at the top of each rep as he counts; the last one a grimace (and a grunt)
  const tops = LD.reps.map((_, j) => repTop(j));
  K.face(em, { jaw: Math.max(0, ...tops.map(tp => K.talk(t, tp, 0.32, 0.32)), K.talk(t, LD.line, 1.0, 0.5), 0.12 * grind, 0.3 * pulse(t, 0.6, 0.08)), shut: 0.65 * grind + 0.2 * q, brow: -0.35 * brace - 0.6 * grind + 0.4 * ramp(t, LD.line, LD.line + 0.2) });
  tops.forEach((tp, j) => em.at(t, tp, 'n' + j, () => em.say(`${j + 1}...`, null, 'tick')));
  em.at(t, 0.19, 'cl', () => em.say('', null, 'clap')); em.at(t, LD.reps[3] + LD.down + 0.14, 'gr', () => em.say('', null, 'grunt')); em.at(t, LD.line, 'z', () => em.say('LEG DAY, RON. EVERY DAY.'));
  return { hand: HL.hand, along: HL.along, back: HL.back, bob };
}

// ================================================================ GLAD ALL OVER
// the Palace flag (red and blue stripes, an eagle on a white roundel, EAGLES) waved over his head in big figure-eights,
// its cloth streaming off the way it's swung (worked out from where the pole's tip has just been); Kayla, Palace's bald
// eagle, sweeps past him and lands on his shoulder; the chorus: stomp, stomp, clap (his free hand onto his flag hand),
// three times; then the flag up high and his fist on his heart as she takes off again
const FL = { pole: 0.85, grip: 0.13, top: 0.035, cw: 0.72, ch: 0.46 };      // (metres on a 1.68m body)
// (printed both sides: from behind, the eagle and EAGLES read the right way round too)
const flagTex = (back) => K.tex(back ? 'lw_palaceB' : 'lw_palace', 512, 328, (g, w, h) => {
  for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#c4122e' : '#1b458f'; g.fillRect(Math.floor(i * w / 7), 0, Math.ceil(w / 7) + 1, h); }
  g.fillStyle = '#efe9dc'; g.fillRect(0, 0, 16, h); g.strokeStyle = 'rgba(80,70,60,0.55)'; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(19, 0); g.lineTo(19, h); g.stroke(); g.setLineDash([]);
  const cx = w * 0.53, cy = h * 0.42, R = h * 0.3, NAVY = '#0d2a5c';
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); g.lineWidth = 7; g.strokeStyle = NAVY; g.stroke();
  g.lineWidth = 2.5; g.strokeStyle = '#c4122e'; g.beginPath(); g.arc(cx, cy, R - 9, 0, Math.PI * 2); g.stroke();
  if (back) { g.save(); g.translate(2 * cx, 0); g.scale(-1, 1); }
  // the eagle, wings raised (drawn in a 200-unit box round the roundel's middle)
  g.save(); g.translate(cx, cy + R * 0.04); g.scale(R / 100, R / 100); g.fillStyle = NAVY;
  for (const sx of [1, -1]) { g.save(); g.scale(sx, 1); g.beginPath(); g.moveTo(6, -26); g.quadraticCurveTo(26, -64, 76, -70);
    for (const [x, y] of [[82, -46], [68, -50], [74, -28], [57, -34], [60, -12], [43, -19], [42, 2], [27, -6], [16, 10]]) g.lineTo(x, y);
    g.lineTo(6, 6); g.closePath(); g.fill(); g.restore(); }
  g.beginPath(); g.ellipse(0, 0, 15, 33, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(-11, 26); g.lineTo(11, 26); g.lineTo(21, 60); g.lineTo(7, 54); g.lineTo(0, 64); g.lineTo(-7, 54); g.lineTo(-21, 60); g.closePath(); g.fill();
  g.beginPath(); g.arc(3, -42, 13, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(10, -51); g.quadraticCurveTo(28, -51, 30, -38); g.lineTo(22, -40); g.lineTo(12, -34); g.closePath(); g.fill();
  for (const sx of [1, -1]) { g.beginPath(); g.moveTo(sx * 7, 22); g.lineTo(sx * 20, 40); g.lineTo(sx * 13, 43); g.lineTo(sx * 4, 30); g.closePath(); g.fill(); }
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(7, -45, 2.8, 0, Math.PI * 2); g.fill(); g.restore();
  K.txt(g, 'EAGLES', cx, h * 0.865, 60, '#ffffff', { stroke: NAVY, sw: 10, max: w * 0.8 }); if (back) g.restore();
});
// the pole (navy, a black foam grip, a gold ball-and-spike finial, a gold end cap): shared; the cloth is each body's own
const poleGeo = () => K.geo('lw_pole', () => { const p = [], navy = 0x13254f, gold = 0xd9b44a, L = FL.pole;
  p.push(part(new THREE.CylinderGeometry(0.0105, 0.0115, L, 12), navy, [0, L / 2, 0]), part(new THREE.CylinderGeometry(0.0145, 0.0145, 0.16, 12), 0x161616, [0, FL.grip, 0]));
  for (const y of [FL.grip - 0.08, FL.grip + 0.08]) p.push(part(new THREE.TorusGeometry(0.0145, 0.0022, 6, 14), 0x2a2a2a, [0, y, 0], [Math.PI / 2, 0, 0]));
  p.push(part(new THREE.CylinderGeometry(0.0125, 0.0125, 0.018, 12), gold, [0, 0.009, 0]), part(new THREE.CylinderGeometry(0.009, 0.0125, 0.02, 12), gold, [0, L + 0.006, 0]));
  p.push(part(new THREE.SphereGeometry(0.019, 14, 10), gold, [0, L + 0.03, 0]), part(new THREE.ConeGeometry(0.011, 0.05, 12), gold, [0, L + 0.07, 0]));
  return merge(p); });
const NCOL = 17;
function flagNode() { const g = new THREE.Group(), cg = new THREE.PlaneGeometry(FL.cw, FL.ch, NCOL - 1, 8); g.add(K.mesh(poleGeo(), K.VCP(60, 0x444444), 'pole'));
  g.add(K.mesh(cg, K.lamb('lw_flagF', { map: flagTex(false) }), 'cloth'), K.mesh(cg, K.lamb('lw_flagB', { map: flagTex(true), side: THREE.BackSide }), 'clothB')); return g; }
// the cloth: each upright line of it streams off the pole the way the air goes past it (sd[j]: its angle round the pole in
// the flag's own frame; wd[j]: how hard; the far edge's from a moment earlier, so it trails), waves running out along it
const _sd = new Float32Array(NCOL), _wd = new Float32Array(NCOL);
function rippleCloth(cl, t) {
  const g = cl.geometry, P = g.attributes.position, UV = g.attributes.uv;
  for (let i = 0; i < P.count; i++) { const j = i % NCOL, u = UV.getX(i), v = UV.getY(i), st = Math.min(1, _wd[j]), d = u * FL.cw, th = (1 - st) * 1.2 * (0.3 + 0.35 * u);
    const amp = 0.018 + 0.04 * st, ph = 2 * Math.PI * (1.25 * u - 2.2 * t) + 1.7 * v, wav = amp * u ** 1.1 * Math.sin(ph), out = d * Math.cos(th), c = Math.cos(_sd[j]), sn = Math.sin(_sd[j]);
    P.setXYZ(i, c * out - sn * wav, FL.pole - FL.top - (1 - v) * FL.ch - d * Math.sin(th) + 0.25 * amp * u * Math.sin(ph * 0.8 + 1.1), sn * out + c * wav); }
  P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }
const PW = 2 * Math.PI * 0.95, BARS = [2.4, 3.2, 4.0], STOMPS = [2.4, 2.6, 3.2, 3.4, 4.0, 4.2];
const clapK = (t) => { let k = 0; for (const b of BARS) k = Math.max(k, ramp(t, b + 0.2, b + 0.4) * (1 - ramp(t, b + 0.45, b + 0.68))); return k; };
const stompK = (t) => { let k = 0; for (const b of STOMPS) k = Math.max(k, pulse(t, b, 0.06)); return k; };
const stompLift = (t, ts) => (t < ts - 0.2 || t > ts) ? 0 : t < ts - 0.07 ? ss((t - ts + 0.2) / 0.13) : 1 - ((t - ts + 0.07) / 0.07) ** 2;
const PH = (t) => ({ up: ss(lin(t, 0, 0.32)), amp: ramp(t, 0.3, 0.62) * (1 - ramp(t, 1.95, 2.25)), ch: ramp(t, 2.1, 2.42) * (1 - ramp(t, 4.42, 4.62)), fin: ramp(t, 4.42, 4.68) });
// his flag hand (his frame, per 1.68m) and the way the pole points from it, at t: by his hip; waving over his right
// shoulder (the tip in a figure-eight); at his side for the chorus, upright (in to meet his clapping hand); up high
function flagPose(t, H, U) {
  const k = PH(t), tau = t - 0.3, sa = Math.sin(PW * tau), s2 = Math.sin(2 * PW * tau), a = -0.1 + 0.62 * k.amp * sa, b = 0.12 + 0.28 * k.amp * s2;
  let hx = lerp(-0.2, -0.3 + 0.06 * k.amp * sa, k.up), hy = lerp(0.98, 1.83 + 0.035 * k.amp * s2, k.up), hz = lerp(0.16, 0.17, k.up);
  let ux = lerp(-0.25, Math.sin(a) * Math.cos(b), k.up), uy = lerp(0.9, Math.cos(a) * Math.cos(b), k.up), uz = lerp(0.35, Math.sin(b), k.up);
  if (k.ch > 0) { const cl = clapK(t), pu = stompK(t);
    hx = lerp(hx, -0.3 + 0.1 * cl, k.ch); hy = lerp(hy, 1.42 - 0.03 * cl + 0.04 * pu, k.ch); hz = lerp(hz, 0.24 + 0.02 * cl, k.ch);
    ux = lerp(ux, -0.3 + 0.12 * cl, k.ch); uy = lerp(uy, 1, k.ch); uz = lerp(uz, 0.06, k.ch); }
  if (k.fin > 0) { const sh = 0.16 * Math.sin((t - 4.6) * 8.5) * Math.exp(-Math.max(0, t - 4.6) * 1.4) * ramp(t, 4.55, 4.65) + 0.5 * Math.sin((t - 4.92) * 6.6) * bump(t, 4.94, 5.08, 5.6, 5.8), pu = 0.04 * pulse(t, 4.62, 0.06) + 0.03 * pulse(t, 4.86, 0.06);
    hx = lerp(hx, -0.26, k.fin); hy = lerp(hy, 1.86 + pu, k.fin); hz = lerp(hz, 0.17, k.fin);
    ux = lerp(ux, -0.42 + sh, k.fin); uy = lerp(uy, 1, k.fin); uz = lerp(uz, 0.12, k.fin); }
  const l = Math.hypot(ux, uy, uz) || 1; H[0] = hx; H[1] = hy; H[2] = hz; U[0] = ux / l; U[1] = uy / l; U[2] = uz / l; return k; }
// the air past the flag (his frame): the way its tip's just been going, backwards, and a breeze off to his right
const _fH = [0, 0, 0], _fU = [0, 0, 0], _fW = [0, 0, 0];
function windAt(t, W) { const L = FL.pole - FL.grip, ch = flagPose(t, _fH, _fU).ch; let x = _fH[0] + _fU[0] * L, y = _fH[1] + _fU[1] * L, z = _fH[2] + _fU[2] * L;
  flagPose(t - 0.1, _fH, _fU); x -= _fH[0] + _fU[0] * L; y -= _fH[1] + _fU[1] * L; z -= _fH[2] + _fU[2] * L;
  const gust = 0.95 + 0.25 * Math.sin(t * 1.9); W[0] = -x / 0.1 - (0.9 + 1.5 * ch) * gust; W[1] = -y / 0.1; W[2] = -z / 0.1 - 0.2 * gust; return W; }
// Kayla's flights (his frame, per 1.68m): in from his right, low past his front, up round his left and down onto his
// shoulder; off over his left. Near walls (or anything else up at her height) the whole thing's turned round him (a
// quarter or a half) and/or the other way round, and each point of it drawn in towards him as far as it takes to keep
// her, wings and all, clear of them on the way. Worked out once, as it starts, from the room and where he's stood alone:
// the same for everyone (they all see him in the same place)
const KAY = { in: [0.35, 1.95], out: [4.72, 5.45], sc: 0.8 };
const EAGLE_IN = [[-1.9, 2.0, 0.9], [-0.8, 1.6, 1.25], [0.3, 1.45, 1.2], [1.05, 1.75, 0.5], [0.95, 2.0, -0.4], [0.45, 1.95, -0.3]];
const EAGLE_OUT = [[0.65, 1.85, 0.25], [1.3, 2.0, 0.8], [2.2, 2.05, 1.3], [3.2, 2.1, 1.6]];
const TURNS = [[0, 1], [0, -1], [Math.PI / 2, 1], [Math.PI / 2, -1], [-Math.PI / 2, 1], [-Math.PI / 2, -1], [Math.PI, 1], [Math.PI, -1]];
const DRAW_IN = [1, 0.86, 0.72, 0.6, 0.5, 0.41, 0.33, 0.26, 0.2], LIFT = [0, 0.26, 0.48], _nb = [];
// the walls and things round him up at her height: x0, x1, z0, z1, bottom, top (up from his floor, per 1.68m), once
function nearBoxes(em) { _nb.length = 0; const room = em.c && em.c.room; if (!room) return;
  const r = em.c.rag, x = r.root.x, z = r.root.z, s = em.kH, fy = K.at(em, 0, 0, 0, _v).y, lo = fy + 1.2 * s, hi = fy + 2.7 * s, F = 4.7 * s;
  for (const c of room.colliders || []) if (c.max.y > lo && c.min.y < hi && c.max.x > x - F && c.min.x < x + F && c.max.z > z - F && c.min.z < z + F) _nb.push(c.min.x, c.max.x, c.min.z, c.max.z, (c.min.y - fy) / s, (c.max.y - fy) / s);
  for (const b of room.blockers || []) { const top = b.y1 ?? 2; if (top > lo && b.x1 > x - F && b.x0 < x + F && b.z1 > z - F && b.z0 < z + F) _nb.push(b.x0, b.x1, b.z0, b.z1, -1, (top - fy) / s); } }
// is she clear of them at (x, y, z) (his frame, per 1.68m): R (m) round her, h up and down
function clearAt(em, x, y, z, R, h) { const r = em.c.rag, s = em.kH, c = Math.cos(r.yaw), sn = Math.sin(r.yaw), wx = r.root.x + (x * c + z * sn) * s, wz = r.root.z + (-x * sn + z * c) * s;
  for (let i = 0; i < _nb.length; i += 6) if (_nb[i + 5] > y - h && _nb[i + 4] < y + h && wx > _nb[i] - R && wx < _nb[i + 1] + R && wz > _nb[i + 2] - R && wz < _nb[i + 3] + R) return false; return true; }
// one flight's points, from the end on his shoulder outwards, turned and mirrored (into out[]): each as far out as it'll
// go (else lifted a bit, over something low) with her clear of everything there and on the way from the last one (her
// wings clear, else just her); never through him (below his head, at least 0.36m out from him). How far out they got,
// all told (any lifted a little less; any it couldn't clear at all counting against)
function placeFlight(em, pts, fromEnd, rot, m, out) {
  const c = Math.cos(rot), sn = Math.sin(rot), s = em.kH; let px = 0.19, py = 1.55, pz = -0.02, score = 0;
  const ok = (x, y, z, R, h) => { if (!clearAt(em, x, y, z, R, h)) return false; const n = Math.max(2, Math.ceil(Math.hypot(x - px, z - pz) * s / (1.6 * R)));   // (close enough together on the way that no wall slips between them)
    for (let j = 1; j < n; j++) if (!clearAt(em, lerp(px, x, j / n), lerp(py, y, j / n), lerp(pz, z, j / n), R, h)) return false; return true; };
  for (let n = 0; n < pts.length; n++) { const i = fromEnd ? pts.length - 1 - n : n, p = pts[i], x0 = p[0] * m, z0 = p[2], rx = x0 * c + z0 * sn, rz = -x0 * sn + z0 * c, d = Math.hypot(rx, rz) * s;
    let gf = -1, gy = p[1];
    search: for (const R of [0.4, 0.15]) for (const f0 of DRAW_IN) { let ly = -1;
      for (const l of LIFT) { const y = l ? Math.max(p[1], Math.min(p[1] + l, 2.2)) : p[1]; if (y === ly) continue; ly = y;
        const f = Math.max(f0, y * s > 2.1 ? 0.2 : Math.min(1, 0.36 / d));
        if (ok(rx * f, y, rz * f, R, R > 0.3 ? 0.2 : 0.1)) { gf = f; gy = y; score += (R > 0.3 ? f : 0.5 * f) - 0.3 * (y - p[1]); break search; } } }
    if (gf < 0) { gf = Math.min(1, 0.36 / d); score -= 1; }
    const o = out[i] || (out[i] = [0, 0, 0]); o[0] = rx * gf; o[1] = gy; o[2] = rz * gf; px = o[0]; py = o[1]; pz = o[2]; }
  return score; }
function roomFit(em) { nearBoxes(em); const full = EAGLE_IN.length + EAGLE_OUT.length; let best = null, bestN = -1e9;
  for (const [rot, m] of TURNS) { const f = { in: [], out: [] }, raw = placeFlight(em, EAGLE_IN, true, rot, m, f.in) + placeFlight(em, EAGLE_OUT, false, rot, m, f.out);
    if (!rot && m > 0 && raw >= full - 1e-9) return f; const sc = raw + (rot ? 0 : 1) + (m > 0 ? 0.1 : 0); if (sc > bestN) { bestN = sc; best = f; } }
  return best; }
function flight(em, key, pts, start, end) { const n = pts.length + (start ? 1 : 0) + (end ? 1 : 0);
  let c = em[key]; if (!c) { c = em[key] = new THREE.CatmullRomCurve3(Array.from({ length: n }, () => new THREE.Vector3()), false, 'centripetal'); c.arcLengthDivisions = 64; }
  let i = 0; if (start) c.points[i++].copy(start); for (const p of pts) K.at(em, p[0], p[1], p[2], c.points[i++]); if (end) c.points[i].copy(end); c.updateArcLengths(); return c; }
const _kp = new THREE.Vector3(), _kq = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _yawPitch = (d, out) => { out[0] = Math.max(-0.85, Math.min(0.85, Math.atan2(d.x, Math.max(0.25, d.z)))); out[1] = Math.max(-0.5, Math.min(0.35, -Math.atan2(d.y, Math.hypot(d.x, d.z)))); return out; };
// THE BEATS: down and UP with it: EAGLES! a fist with it; the flag thrown over his head one way and the other, his hips going with it, his weight on the one foot and then the other; round after
// her as she comes past; she lands, and he feels it; stomp, stomp, clap, three times over, his knees right up, his whole body down into every one; then up on his toes, the flag as high as it'll
// go, his fist on his heart and his chin up as she goes; a wave of it after her, a nod, and home.
const PA_B = bodyKeys((() => { const R = [
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.17,   0,   2, -11,   9,  0,  0,  17,  0,  0,  10,  0,  0,  0],
  [0.36,   0,  -3,   2,  -8,  0,  0, -15,  0,  0,   0,  0,  0, 15],      // (EAGLES!)
  [0.58,   9,   0,  -8,   0, 12,  7,  -3, 16,  6,   0,  0,  0,  0],      // (over this way)
  [0.84,   0,  -2,  -3,  -4,  0,  0,  -9,  0,  0,   0,  0,  0,  4],
  [1.10, -10,   0,  -9,   0,-13, -7,  -3,-17, -6,   0,  0,  0,  0],      // (and that)
  [1.36,   0,  -2,  -3,  -4,  4,  0,  -9,  8,  0,   0,  0,  0,  4],
  [1.62,   9,   1,  -8,   1, 14,  7,  -2, 22,  6,   0,  0,  0,  0],
  [1.84,   3,  -1,  -3,  -3, 10,  2,  -7, 16,  0,   0,  0,  0,  0],
  [1.99,   5,   0, -12,   6,  6,  7,   9, 10,  9,   0,  0,  0,  0],      // (she lands)
  [2.14,  -5,  -1,  -3,  -3, -4, -4,  -6, -4, -4,   0,  0,  0,  0]];
  BARS.forEach((b, i) => { const d = i % 2 ? -1 : 1; if (i) R.push([b - 0.1, -7, -2, -2, -4, -4, -4, -8, -5, -4, 0, 0, 0, 0]);
    R.push([b + 0.02, 5, 1, -11, 7, 5, 4, 15, 6, 4, 0, 0, 0, 0], [b + 0.11, 7, -2, -3, -3, 4, 4, -5, 4, 4, 0, 0, 0, 0], [b + 0.22, -4, 2, -13, 9, -5, -4, 18, -6, -4, 0, 0, 0, 0], [b + 0.33, -1, -4, 0, -7, 0, 0, -13, 0, 0, 0, 0, 0, 7], [b + 0.43, 0, 2, -9, 6, 0, 0, 12, 0, 0, 0, 0, 0, 0]); if (i < 2) R.push([b + 0.57, d * 7, -1, -4, -2, d * 9, d * 6, -4, d * 14, d * 4, 0, 0, 0, 0]); });
  R.push([4.64, 0, -4, 3, -9, 0, 0, -20, 0, 0, 0, 0, 0, 17],      // (right up)
  [4.84,  -2,   0,  -7,   0, -4, -2,  -6, -6, -2,   0,  0,  0,  0],
  [5.04,   6,  -3,  -2,  -7,  8,  4, -16, 12,  3,   0,  0,  0,  5],      // (after her)
  [5.28,  -7,  -1,  -7,  -2, -9, -6,  -7,-12, -5,   0,  0,  0,  0],
  [5.52,   6,  -2,  -4,  -5,  8,  5, -11, 11,  4,   0,  0,  0,  0],
  [5.74,  -2,   1,  -7,   4, -2, -1,   9, -2,  0,   0,  0,  0,  0],
  [5.94,   0,  -1,  -2,  -1,  0,  0,  -3,  0,  0,   0,  0,  0,  0],
  [6.17,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]); return R; })());
const PA_L = armKeys([[0.00, ...HANG], [0.2, 50, 40, 90, 0, 0, 0], [0.36, 120, 50, 70, 0, 0, 0], [0.72, 110, 50, 70, 0, 0, 0], [0.88, 80, 50, 50, 0, 0, 0], [1.02, 80, 56, 20, 0, 0, 0], [1.5, 84, 60, 22, 0, 0, 0], [1.68, 56, 50, 44, 0, 20, 0], [1.9, 20, 40, 56, -10, 0, 0], [2.12, 34, 36, 70, -10, 0, 0], [4.4, 40, 36, 80, 0, 0, 0], [4.6, 40, 50, 120, 30, 0, 0], [5.78, 40, 50, 120, 30, 0, 0], [5.96, 20, 30, 70, 10, 0, 0], [6.15, ...HANG]]);
const PA_R = armKeys([[0.00, ...HANG], [0.16, 26, 26, 50, 0, 0, 0], [0.34, 110, 50, 60, 0, 0, 0], [5.78, 120, 46, 50, 0, 0, 0], [5.94, 56, 32, 70, 0, 0, 0], [6.15, ...HANG]]), PA_UP = [[0, 1, 0.15], [0.3, 0, 1]], PA_CL = [[-0.1, 0.25, 1], [1, 0.1, 0.05]], PA_HT = [[-0.85, 0.1, -0.15], [0, 0.1, 1]], PA_PT = [0, 1, 0];
export function palace(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 6.2, put = (1 - ramp(t, D - 0.42, D - 0.1));
  const flag = em.prop('lwFlag', flagNode), kay = em.prop('lwKayla', () => birdNode(EAGLE));
  if (!em._lwES) { em._lwES = roomFit(em); em.onStop(() => { em._lwES = null; }); }
  const fit = em._lwES, H = [0, 0, 0], U = [0, 0, 0], k = flagPose(t, H, U), cl = clapK(t);
  // the stomps (left, right; each bar), the dip as each lands; the body swaying with the flag, leaning in to the claps, proud at the end
  const s0 = stood(em), F = still(FL4); let liftL = 0, liftR = 0; STOMPS.forEach((ts, i) => { const l = stompLift(t, ts); if (i % 2) liftR = Math.max(liftR, l); else liftL = Math.max(liftL, l); });
  step(F.L, t, 0.02, 0.15, 0.06 * s, 0, 0.05 * s); step(F.R, t, 0.66, 0.84, -0.04 * s, 0, 0.07 * s); step(F.L, t, 1.2, 1.38, 0, 0, 0.07 * s); step(F.R, t, 1.7, 1.86, -0.02 * s, 0, 0.06 * s); step(F.R, t, 4.44, 4.6, 0, 0.1 * s, 0.05 * s); step(F.L, t, 5.1, 5.27, 0, 0, 0.06 * s); step(F.R, t, 5.34, 5.5, 0.03 * s, -0.1 * s, 0.06 * s); step(F.L, t, 5.58, 5.74, -0.06 * s, 0, 0.05 * s); step(F.R, t, 5.8, 5.94, 0.03 * s, 0, 0.05 * s);
  for (const [S, lift] of [['L', liftL], ['R', liftR]]) { F[S].up += 0.27 * s * lift; F[S].z += 0.05 * s * lift; F[S].th += 0.3 * lift * (1 - lift) * 4 * 0.5; }      // (each stomp's knee right up, and the foot slammed down flat)
  const bob = body(em, t, PA_B, F, s0);
  // Kayla: where she'd sit (feet on his left shoulder, turned out a little, upright), her flight in, perched, her flight off
  const [i0, i1] = KAY.in, [o0, o1] = KAY.out, ksc = KAY.sc * s;
  kay.visible = t > i0 && t < o1;
  if (kay.visible) {
    K.onBody(em, 'chest', 0.19, 0.205, -0.02, _kp, bob); _kq.setFromAxisAngle(Y, r.yaw).multiply(P.chest).multiply(_q.setFromAxisAngle(Y, 0.35)).multiply(_q3.setFromAxisAngle(X, -0.62));
    perch(kay, EAGLE, _kp, _kq, ksc); _kp.copy(kay.position);
    let flap = 0, spread = 0, o;
    if (t < i1) { const u = lin(t, i0, i1), land = ramp(u, 0.8, 1), glide = ramp(u, 0.3, 0.37) * (1 - ramp(u, 0.52, 0.6));
      flyAlong(kay, flight(em, '_lwKin', fit.in, null, _kp), 1 - (1 - u) ** 1.7, ksc, -0.6 * ramp(u, 0.72, 0.95)); kay.quaternion.slerp(_kq, ramp(u, 0.86, 1));
      spread = 1; flap = lerp(0.85 * Math.sin(t * Math.PI * 5.4) * (1 - 0.85 * glide) + 0.08 * glide, 0.45 + 0.3 * Math.sin(t * Math.PI * 8.4), land);
      o = { sweep: -0.4 * land, legs: lerp(1.1, -0.9, ramp(u, 0.75, 0.95)), pitch: 0.25 * land - 0.1 }; }
    else if (t < o0) { let fl = 0; for (const b of STOMPS) fl = Math.max(fl, pulse(t, b + 0.05, 0.08)); for (const b of BARS) fl = Math.max(fl, 0.7 * pulse(t, b + 0.42, 0.08));
      const settle = 1 - ss(lin(t, i1, i1 + 0.35)), ready = ramp(t, 4.55, 4.66), n = Math.floor(t * 1.8), snap = lerp(Math.sin(n * 2.4 + 0.7), Math.sin(n * 2.4 + 3.1), ss((t * 1.8 - n) / 0.16));
      const scr = Math.max(pulse(t, 2.05, 0.13), pulse(t, 4.66, 0.11));
      spread = Math.max(settle, 0.5 * fl, 0.45 * ready); flap = settle * 0.5 * Math.sin((t - i1) * Math.PI * 7) + 0.55 * fl * Math.sin(t * 34) + 0.25 * ready;
      kay.position.addScaledVector(UP, -0.03 * s * ready); o = { yaw: 0.5 * snap * (1 - scr), pitch: 0.1 - 0.35 * scr, beak: 0.65 * scr, legs: 0 }; }
    else { const u = lin(t, o0, o1), go = ramp(u, 0, 0.25);
      flyAlong(kay, flight(em, '_lwKout', fit.out, _kp, null), Math.max(1e-4, u ** 1.5), ksc * (1 - 0.92 * ss(lin(t, 5.2, 5.45))), -0.25 * (1 - go));
      _kq.slerp(kay.quaternion, go); kay.quaternion.copy(_kq); spread = 1; flap = 0.95 * Math.sin((t - o0) * Math.PI * 6.2 + 1.2); o = { legs: 1.1 * ramp(u, 0.12, 0.45), pitch: -0.1 }; }
    poseBird(kay, flap, spread, o); }
  // where he looks: up at the flag, at her as she flies past and lands, out front for the chorus (nodding to the stomps), up at the flag
  { const yp = [0, 0], yp2 = [0, 0], head = K.at(em, 0, 1.55, -0.1, _v3);
    _yawPitch(_v.set(H[0] + U[0] * 0.72, H[1] + U[1] * 0.72 - 1.55, H[2] + U[2] * 0.72 + 0.1), yp);
    const kk = ramp(t, 0.86, 1.0) * (1 - ramp(t, 2.2, 2.4)); if (kk > 0 && kay.visible) _yawPitch(K.toChar(em, _v.copy(kay.position).sub(head)), yp2); else { yp2[0] = 0.7; yp2[1] = 0.2; }
    let yaw = lerp(yp[0] * k.up, yp2[0], kk), pitch = lerp(yp[1] * k.up, yp2[1], kk); const fr = ramp(t, 2.2, 2.4) * (1 - k.fin);
    yaw = lerp(yaw, 0, fr); pitch = lerp(pitch, 0.04 + 0.12 * stompK(t), fr); yaw = lerp(yaw, -0.15, k.fin); pitch = lerp(pitch, -0.3, k.fin);
    const lk = ramp(t, 0.05, 0.25) * put, af = bump(t, 4.86, 5.02, 5.3, 5.5); yaw += 0.55 * af; pitch += 0.12 * pulse(t, 5.74, 0.07); P.head.setFromAxisAngle(Y, yaw * lk).multiply(_q.setFromAxisAngle(X, pitch * lk)).multiply(_q2.setFromAxisAngle(Z, -0.1 * af * lk)); }      // (and after her as she goes)
  // the flag hand: the fist round the foam grip, the pole out of the top of it
  const F0 = mixv(mixv(mixv([0.3, -0.3, 1], [0.45, 0.6, 0.65], k.up), [0.35, 0.1, 1], k.ch), [0.5, 0.7, 0.4], k.fin), dt = F0[0] * U[0] + F0[1] * U[1] + F0[2] * U[2];
  const AL = norm([F0[0] - dt * U[0], F0[1] - dt * U[1], F0[2] - dt * U[2]]), BK = cross(AL, U);
  arm(em, HL, 'R', -1, PA_R(t)); arm(em, HL, 'L', 1, PA_L(t)); A.shape(HL.hand.R, REST, K.GRIP.pole, ramp(t, 0, 0.06) * put); A.shape(HL.hand.L, REST, REST, 0);
  K.reach(em, 'R', near(em, H[0], H[1], H[2], bob, _v), FIST_AT, AL, BK, K.dirW(em, ...mixv(mixv([-0.9, 0.1, 0.35], [-0.65, -0.75, -0.1], k.ch), [-0.95, 0.05, 0.25], k.fin), _v2), ss(lin(t, 0, 0.24)) * put, bob); turned(HL, 'R', AL, BK, ss(lin(t, 0, 0.14)) * put);
  flag.visible = t < D - 0.06; flag.userData.k = Math.max(0.01, outBack(lin(t, 0.02, 0.3)) * (1 - ss(lin(t, D - 0.35, D - 0.08))));
  K.hold(em, flag, 'R', [FL.grip / 1.02, -0.03, -0.075], [0, 0, Math.PI / 2]);
  for (let j = 0; j < NCOL; j++) { const W = windAt(t - 0.14 * j / (NCOL - 1), _fW), wx = W[0] * BK[0] + W[1] * BK[1] + W[2] * BK[2], wz = -(W[0] * AL[0] + W[1] * AL[1] + W[2] * AL[2]);
    _sd[j] = Math.atan2(wz, wx); _wd[j] = Math.hypot(wx, wz) / 1.5; }
  rippleCloth(flag.getObjectByName('cloth'), t);
  // his other hand: a fist pumped on EAGLES!, pointing her out as she flies past, out and in to clap onto his flag hand, on his heart
  const fp = ramp(t, 0.2, 0.34) * (1 - ramp(t, 0.72, 0.9)), pt = kay.visible ? ramp(t, 0.86, 1.02) * (1 - ramp(t, 1.5, 1.72)) : 0, hf = ramp(t, 4.45, 4.6) * put;
  if (fp > 0) { const [la, lb] = PA_UP; K.reach(em, 'L', near(em, 0.28, 1.76 + 0.07 * Math.sin(Math.max(0, t - 0.36) * Math.PI * 6) * ramp(t, 0.36, 0.4), 0.1, bob, _v), FIST_AT, la, lb, K.dirW(em, 0.8, -0.3, -0.2, _v2), fp, bob); turned(HL, 'L', la, lb, fp); A.shape(HL.hand.L, HL.hand.L, FIST, fp); }
  if (pt > 0) { const sh = K.shoulder(em, 'L', bob, _v3), d = K.toChar(em, _v4.copy(kay.position).sub(sh)); d.x = Math.max(d.x, -0.1); d.z = Math.max(d.z, 0.25); d.normalize();
    const la = [d.x, d.y, d.z]; A.shape(HL.hand.L, HL.hand.L, POINT, pt); K.armTo(em, 'L', _v5.copy(sh).addScaledVector(K.toWorld(em, d), 0.5 * s), K.dirW(em, 0.5, -0.8, -0.2, _v2), bob, pt); turned(HL, 'L', la, PA_PT, pt); }
  if (k.ch > 0) { const [la, lb] = PA_CL; A.shape(HL.hand.L, HL.hand.L, FLAT, k.ch * (0.4 + 0.6 * cl)); turned(HL, 'L', la, lb, k.ch);
    K.reach(em, 'L', near(em, lerp(0.34, H[0] + 0.065, cl), lerp(1.24 + 0.05 * stompK(t), H[1] - 0.005, cl), lerp(0.3, H[2] + 0.01, cl), bob, _v), PALM, la, lb, K.dirW(em, 0.7, -0.7, -0.1, _v2), k.ch, bob); }
  if (hf > 0) { const off = 0.035 * (1 - Math.max(pulse(t, 4.62, 0.06), pulse(t, 4.86, 0.06))) * (1 - ramp(t, 4.9, 5.0)); const [la, lb] = PA_HT; A.shape(HL.hand.L, HL.hand.L, FIST, hf); turned(HL, 'L', la, lb, hf);
    K.reach(em, 'L', K.onBody(em, 'chest', 0.075, 0.06, 0.125 + off, _v, bob), [0, -0.055, -0.07], la, lb, K.dirW(em, 0.9, -0.4, -0.1, _v2), hf, bob); }
  K.face(em, { jaw: Math.max(K.talk(t, 0.3, 0.55, 0.75), K.talk(t, 2.4, 1.15, 0.6), K.talk(t, 3.6, 0.85, 0.55), K.talk(t, 4.6, 0.95, 0.55)), shut: 0.25 * ramp(t, 4.62, 4.75), brow: 0.5 * ramp(t, 0.25, 0.4) * (1 - ramp(t, 0.9, 1.2)) + 0.35 * k.ch + 0.2 * k.fin });
  em.at(t, 0.3, 'a', () => em.say(' EAGLES!')); em.at(t, 2.4, 'b', () => em.say(' I\'M FEELIN\' GLAD ALL OVER...', null, 'stomp'));
  em.at(t, 3.6, 'c', () => em.say('*STOMP STOMP*  *STOMP STOMP* ', null, 'clap')); em.at(t, 4.6, 'd', () => em.say('SOUTH LONDON AND PROUD.'));
  for (const [ts, key, snd] of PAL_FX) em.at(t, ts, key, () => em.say('', null, snd));
  return { hand: HL.hand, along: HL.along, back: HL.back, bob };
}
const PAL_FX = [[1.0, 'w1', 'whoosh'], [1.97, 'k1', 'screech'], [2.6, 's1', 'stomp'], [2.8, 'c1', 'clap'], [3.2, 's2', 'stomp'], [3.4, 's3', 'stomp'], [4.0, 's4', 'stomp'], [4.2, 's5', 'stomp'], [4.4, 'c2', 'clap'], [4.64, 'k2', 'screech'], [4.76, 'w2', 'whoosh']];
