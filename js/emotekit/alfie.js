// ALFIE'S EMOTES (group C): js/emotes.js hands each its turn (sugar(em, t), topbins, signing, tattoo). Built on
// common.js (shared shapes, materials and pictures; the dust), kitc.js (the body's own FK, exact reaches), folk.js (the
// club's director, the tattooist), space.js (room for the goal, the run and the bed rolling off), connor.js (the ball
// and the goal: the same shapes as Connor's) and noah.js (over/lift: the lowest point of his own body on the floor, or
// on the bed).
//
// SPECIAL STUFF (5.6s): a little wooden table pops up in front of him: a bag of sugar on it, a teaspoon, and a line of
// sugar, real grains, laid along the arc his nose will take. He leans over it, hands flat on the table, and sweeps his
// nose along the line (bent just as far as puts it over the sugar: his own nose, his own size); the sugar's gone from
// under it as he goes. Then straight up: SUGAR RUSH. (Kept light: it's sugar.)
// TOP BINS (4.6s): a ball on the floor behind him and a goal past it (where there's room: smaller in a smaller room,
// none at all where there's none). He turns, runs up, plants, his boot through the ball; it bends into the top corner
// and the net bulges. He wheels away, runs back at you and goes down into a knee slide that ends where he started
// (his body really travels there and back: ragdoll shiftZ), roars, PUSKAS, CALL ME (the hand to his ear), and gets up.
// HERE WE GO (4.8s): a press desk with the club's cloth, a chair, the contract on a leather pad and a gold pen; the
// club's director (an original character) beside him. WHERE DO I SIGN: the director points to the line, a hand on his
// shoulder while he signs (the pen's nib on the paper, the ink following it, letter by letter), the pen put down; both
// lift the ALFIE 10 shirt off the desk and hold it up between them for the cameras (flashes), HERE WE GO.
// THE BACK PIECE (4.8s): shirt off, a hop up and face down onto a tattoo bed; a dragon's stencil across his whole back;
// the tattooist (an original character) leans in, a hand on his back, the machine buzzing; the needle touches the end
// of the tail and he's straight up off the bed (it rolls away from under him), OWWW: one line of ink. NOPE.
// Everything comes from the emote's clock and where he stood when it started (rounded): the same on every screen.
import * as THREE from 'three';
import * as K from './common.js';
import * as KC from './kitc.js';
import { anyHit, floorAt } from './space.js';
import { folk } from './folk.js';
import { ballModel, goalModel, GW, GH, GD } from './connor.js';
import { over, lift } from './noah.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Vector3();
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const lerp = (a, b, k) => a + (b - a) * k;
const arc = (t, a, b, h) => (t > a && t < b ? 4 * h * ((t - a) / (b - a)) * (1 - (t - a) / (b - a)) : 0);
const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// a value through keyframes [[t, v], ...], eased between
function kf(t, F) { if (t <= F[0][0]) return F[0][1]; for (let i = 1; i < F.length; i++) if (t <= F[i][0]) { const [a, va] = F[i - 1], [b, vb] = F[i]; return lerp(va, vb, ss((t - a) / (b - a))); } return F[F.length - 1][1]; }
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _m = new THREE.Matrix4();
const std = (c, o) => K.mat.std(c, o);

// a point in his own frame, turned by `yaw` (x his left, y up from the floor fy, z ahead; metres for a 1.68m body)
function P(em, yaw, fy, x, y, z, out = new THREE.Vector3()) { const r = em.c.rag, k = em.kH, s = Math.sin(yaw), c = Math.cos(yaw); return out.set(r.root.x + (x * c + z * s) * k, fy + y * k, r.root.z + (-x * s + z * c) * k); }
const D = (yaw, x, y, z, out = new THREE.Vector3()) => { const s = Math.sin(yaw), c = Math.cos(yaw); return out.set(x * c + z * s, y, -x * s + z * c); };
const roomOf = (em) => (em.warm || !em.scene || !em.scene.isScene ? null : em.c.room);
// worked out once a go (em.marks is new each go) from where he stood when it started, rounded: the same on every screen
function plan(em, key, make) {
  const s = em._alfPlan; if (s && s.key === key && s.marks === em.marks) return s.v;
  const r = em.c.rag, x = Math.round(r.root.x * 4) / 4, z = Math.round(r.root.z * 4) / 4, yaw = Math.round(r.yaw / (Math.PI / 12)) * (Math.PI / 12);
  const v = make(roomOf(em), x, z, yaw, floorAt(r.root.x, r.root.z), em.kH); em._alfPlan = { key, marks: em.marks, v }; return v;
}
const MARGIN = 0.18;      // (a plan's from where he stood rounded to 25cm: room for that round everything it places)
const pt2 = (x, z, yaw, k) => (px, pz) => [x + (px * Math.cos(yaw) + pz * Math.sin(yaw)) * k, z + (-px * Math.sin(yaw) + pz * Math.cos(yaw)) * k];
const defs = (r) => r._alfDefs || (r._alfDefs = Object.fromEntries(r.defs.map(d => [d.name, d])));
const aimMix = (r, n, a, b, k) => r.aim(n, lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
// a world point in his own frame ([x, z], metres for a 1.68m body)
const own = (em, p) => { const r = em.c.rag, dx = (p.x - r.root.x) / em.kH, dz = (p.z - r.root.z) / em.kH, c = Math.cos(r.yaw), s = Math.sin(r.yaw); return [dx * c - dz * s, dx * s + dz * c]; };
// a prop's arrival and leaving: a quick grow from nothing (a little overshoot) from a, gone again by b
const backOut = (x) => { x = clamp01(x) - 1; return 1 + 2.2 * x * x * x + 1.2 * x * x; };
function popK(t, a, b, d = 0.26) { if (t <= a || t >= b) return 0; return (t < a + d ? backOut((t - a) / d) : 1) * (t > b - d ? 1 - ss((t - (b - d)) / d) : 1); }
// an arm blended from the pose it has to where `ik` puts it (k 0..1)
const _ua = new THREE.Quaternion(), _la = new THREE.Quaternion();
function armMix(r, S, k, ik) { if (k <= 0) return; _ua.copy(r.pose['uArm' + S]); _la.copy(r.pose['lArm' + S]); const res = ik(); if (k < 1) { r.pose['uArm' + S].copy(_ua.slerp(r.pose['uArm' + S], k)); r.pose['lArm' + S].copy(_la.slerp(r.pose['lArm' + S], k)); } return res; }
// a folk's own-frame direction from a world one
const toOwn = (g, v) => v.clone().applyAxisAngle(Y, -g.rotation.y);
// a few shapes merged into one (position, normal, uv; indexed)
function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of list) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nrm.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.getX(i) + ov; else for (let i = 0; i < c; i++) idx[oi++] = i + ov; ov += c; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere(); return out;
}
const placed = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
let _seed = 1;
const rnd = () => (_seed = (_seed * 16807) % 2147483647) / 2147483647;      // (a fixed pattern for shapes made once: no dice in an emote)
// someone turning up (or going) in a puff of smoke
function poof(em, key, at, t, a, b) {
  const pf = K.puff(em, key, 10), u = t < a + 0.6 ? (t - a + 0.05) / 0.55 : (t - b + 0.3) / 0.55;
  K.puffAt(pf, at, 1.1 * em.kH, u);
}
const _fl = new THREE.Vector3();

// ======================================================================= SPECIAL STUFF
const TB = { w: 0.56, d: 0.42, h: 0.86 };      // (the little table: its top, metres for a 1.68m body)
function woodTex() {
  return K.tex('af_wood', 256, 256, (g, w, h) => { _seed = 11; g.fillStyle = '#7b4b27'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const y = rnd() * h, a = 0.04 + rnd() * 0.12; g.strokeStyle = `rgba(${rnd() < 0.5 ? '58,30,12' : '160,104,58'},${a})`; g.lineWidth = 0.6 + rnd() * 2.2; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.025 + i) * 2.4 + Math.sin(x * 0.11 + i * 3) * 0.6); g.stroke(); }
    g.strokeStyle = 'rgba(50,24,8,0.3)'; for (let k = 1; k < 7; k++) { g.lineWidth = 1.2; g.beginPath(); g.ellipse(w * 0.68, h * 0.42, 4 + k * 5, 2 + k * 2.2, 0.08, 0, Math.PI * 2); g.stroke(); } }, { repeat: true });
}
function tableModel() {
  const g = new THREE.Group(); g.name = 'af_table'; const wood = std(0xffffff, { rough: 0.5, map: woodTex() }), wood2 = std(0xd8c0a8, { rough: 0.6, map: woodTex() });
  const top = K.geo('af_ttop', () => { const s = new THREE.Shape(), W = TB.w / 2, Dd = TB.d / 2, r = 0.035;
    s.moveTo(-W + r, -Dd); s.lineTo(W - r, -Dd); s.quadraticCurveTo(W, -Dd, W, -Dd + r); s.lineTo(W, Dd - r); s.quadraticCurveTo(W, Dd, W - r, Dd); s.lineTo(-W + r, Dd); s.quadraticCurveTo(-W, Dd, -W, Dd - r); s.lineTo(-W, -Dd + r); s.quadraticCurveTo(-W, -Dd, -W + r, -Dd);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.007, bevelSegments: 3, curveSegments: 5 }); e.rotateX(-Math.PI / 2); e.translate(0, TB.h - 0.022, 0); return e; });
  const tm = new THREE.Mesh(top, wood); tm.castShadow = true; g.add(tm);
  const legs = K.geo('af_tlegs', () => { const L = []; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const c = new THREE.CylinderGeometry(0.018, 0.012, TB.h - 0.03, 4, 1); c.rotateY(Math.PI / 4); L.push(placed(c, x * (TB.w / 2 - 0.05), (TB.h - 0.03) / 2, z * (TB.d / 2 - 0.05))); }
    for (const sx of [-1, 1]) L.push(placed(new THREE.BoxGeometry(0.016, 0.07, TB.d - 0.12), sx * (TB.w / 2 - 0.05), TB.h - 0.065, 0)); for (const sz of [-1, 1]) L.push(placed(new THREE.BoxGeometry(TB.w - 0.12, 0.07, 0.016), 0, TB.h - 0.065, sz * (TB.d / 2 - 0.05))); return merge(L); });
  const lm = new THREE.Mesh(legs, wood2); lm.castShadow = true; g.add(lm);
  // the sugar: a 1kg paper bag, its top folded over; a teaspoon; the line (its bits placed along his nose's arc each go)
  const bag = new THREE.Group(); bag.name = 'bag'; const paper = std(0xf6f4ee, { rough: 0.9 });
  const lbl = K.tex('af_bag', 256, 256, (c, w, h) => { c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b4ea6'; c.fillRect(0, h * 0.3, w, h * 0.38); c.fillStyle = '#e4b21c'; c.fillRect(0, h * 0.3, w, 6); c.fillRect(0, h * 0.68 - 6, w, 6);
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 58px Arial, sans-serif'; c.fillText('SUGAR', w / 2, h * 0.49); c.fillStyle = '#1b4ea6'; c.font = '700 21px Arial, sans-serif'; c.fillText('GRANULATED', w / 2, h * 0.79); c.font = '900 26px Arial, sans-serif'; c.fillText('1kg', w / 2, h * 0.9);
    c.font = 'italic 700 20px Georgia, serif'; c.fillText('Pure Cane', w / 2, h * 0.17); });
  const side = K.tex('af_bags', 64, 256, (c, w, h) => { c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b4ea6'; c.fillRect(0, h * 0.3, w, h * 0.38); c.fillStyle = '#e4b21c'; c.fillRect(0, h * 0.3, w, 6); c.fillRect(0, h * 0.68 - 6, w, 6); });
  const sm = std(0xffffff, { rough: 0.85, map: side }), fm = std(0xffffff, { rough: 0.85, map: lbl });
  const body = new THREE.Mesh(K.geo('af_bagb', () => new THREE.BoxGeometry(0.1, 0.15, 0.065)), [sm, sm, paper, paper, fm, fm]); body.position.y = 0.075; bag.add(body);
  const fold = new THREE.Mesh(K.geo('af_bagf', () => new THREE.BoxGeometry(0.102, 0.03, 0.012)), paper); fold.position.set(0, 0.158, -0.012); fold.rotation.x = 0.5; bag.add(fold);
  bag.position.set(0.2, TB.h, 0.13); bag.rotation.y = -0.35; g.add(bag);
  const spoon = new THREE.Mesh(K.geo('af_spoon', () => { const bowl = new THREE.SphereGeometry(0.016, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bowl.scale(0.75, 0.32, 1.15); const h2 = new THREE.BoxGeometry(0.006, 0.003, 0.1); h2.translate(0, 0.004, -0.065); bowl.translate(0, 0.005, 0); return merge([bowl, h2]); }), std(0xd8dade, { rough: 0.22, metal: 0.95 }));
  spoon.position.set(0.05, TB.h + 0.001, 0.13); spoon.rotation.y = 1.1; g.add(spoon);
  const line = new THREE.Group(); line.name = 'line'; g.add(line); const gm = std(0xfcfcf8, { rough: 0.35 }), base = std(0xf4f4f0, { rough: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  for (let i = 0; i < SEG; i++) { const s = new THREE.Group(); s.add(new THREE.Mesh(grainGeo(), gm)); s.add(new THREE.Mesh(K.geo('af_gbase', () => new THREE.PlaneGeometry(0.021, 0.007).rotateX(-Math.PI / 2).translate(0, 0.0006, 0)), base)); line.add(s); }
  // (a few grains spilt by the bag)
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(grainGeo(), gm); s.position.set(0.13 + i * 0.022, TB.h, 0.02 + (i % 2) * 0.012); s.rotation.y = i * 1.3; s.scale.set(0.5, 0.6, 0.8); g.add(s); }
  return g;
}
const SEG = 18;
// a little run of sugar grains, 2cm long: tiny cubes piled up (made once: a fixed pattern)
function grainGeo() {
  return K.geo('af_grain', () => { _seed = 5; const L = [];
    for (let i = 0; i < 70; i++) { const x = (rnd() - 0.5) * 0.021, wz = 0.0042 * (1 - 0.5 * Math.abs(x) / 0.011), z = (rnd() - 0.5) * 2 * wz, y = rnd() * rnd() * 0.0028, s = 0.0008 + rnd() * 0.0007;
      L.push(placed(new THREE.BoxGeometry(s, s, s), x, y + s / 2, z, rnd() * 3, rnd() * 3, rnd() * 3)); }
    return merge(L); });
}
// the tip of his nose: the furthest-forward point of the middle of his face (his own scan, bind pose)
const NOSE = new WeakMap();
function noseTip(em) {
  const r = em.c.rag, geo = r.mesh && r.mesh.geometry; let n = geo && NOSE.get(geo); if (n) return n;
  const D2 = defs(r), kH = em.kH, pos = geo && geo.attributes.position, y0 = D2.head.a.y + 0.05 * kH, y1 = D2.head.center.y + 0.03 * kH; let best = -Infinity; n = D2.head.center.clone().add(_v.set(0, 0, 0.1 * kH));
  if (pos) for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (Math.abs(x) > 0.02 * kH || y < y0 || y > y1) continue; if (z > best) { best = z; n.set(x, y, z); } }
  if (geo) NOSE.set(geo, n); return n;
}
// bent over the table: the knees soft, hips back, the back and the head over, the chest (and head) turned round the
// upright by s: the nose sweeps an arc at one height
const SWEEP = [-0.24, 0.24];
function sugarPose(r, k, s) {
  for (const [S, sx] of [['L', 1], ['R', -1]]) { r.aim('uLeg' + S, sx * 0.15, -1, 0.42 * k); r.aim('lLeg' + S, sx * 0.11, -1, -0.32 * k); }
  r.pose.pelvis.setFromAxisAngle(X, 0.5 * k);
  r.pose.chest.setFromAxisAngle(X, 1.18 * k).premultiply(_q.setFromAxisAngle(Y, s));
  r.pose.head.setFromAxisAngle(X, Math.min(1.46, 1.42 * k)).premultiply(_q.setFromAxisAngle(Y, s * 1.5));      // (face down, no further: his nose the lowest of it)
}
// how far over he bends to put the tip of his nose just over the sugar, and the arc it sweeps (his own frame, metres
// for a 1.68m body): once for his body
const SUG = new WeakMap();
function sugarSolve(em) {
  const r = em.c.rag; let c = SUG.get(r); if (c) return c;
  const kH = em.kH, nose = noseTip(em), fy = floorAt(r.root.x, r.root.z), want = (TB.h + 0.013) * kH;
  const noseAt = (k, s) => { sugarPose(r, k, s); return KC.fk(em, 'head', nose, 0, lift(em, 0), _v); };
  let lo = 0.35, hi = 1.3; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (noseAt(m, 0).y - fy > want) lo = m; else hi = m; }
  const k = (lo + hi) / 2, h = (noseAt(k, 0).y - fy) / kH - 0.013, path = [];
  for (let i = 0; i <= 12; i++) path.push(own(em, noseAt(k, lerp(SWEEP[0], SWEEP[1], i / 12))));
  let cx = 0, cz = 0; for (const p of path) { cx += p[0] / path.length; cz += p[1] / path.length; }
  // his hands: flat on the table either side of the line, as far from his shoulders as a comfortable lean (the arms most
  // of the way straight), all of each hand on the table
  sugarPose(r, k, 0); const b0 = lift(em, 0), D2 = defs(r), hands = {};
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const U = D2['uArm' + S], Lw = D2['lArm' + S], sh = KC.fk(em, 'uArm' + S, U.a, 0, b0, _v2), so = own(em, sh);
    const reach = (U.a.distanceTo(U.b) + Lw.a.distanceTo(Lw.b) - (r.handLen || 0.165 * kH)) * 0.8 / kH, dy = (sh.y - fy) / kH - (h + 0.06), x = cx + sx * 0.22, dx = x - so[0];
    hands[S] = [x, Math.min(cz + 0.04, Math.max(cz - 0.15, so[1] + Math.sqrt(Math.max(0, reach * reach - dy * dy - dx * dx))))]; }
  c = { k, h: Math.max(0.5, h), path, cx, cz, hands }; SUG.set(r, c); return c;
}
const SUG0 = { k: 1, h: TB.h, path: Array.from({ length: 13 }, (_, i) => [lerp(0.13, -0.13, i / 12), 0.62 - 0.05 * Math.sin(Math.PI * i / 12)]), cx: 0, cz: 0.6, hands: { L: [0.22, 0.55], R: [-0.22, 0.55] } };
export function sugar(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, yaw = r.yaw, fy = floorAt(r.root.x, r.root.z);
  const bend = ramp(t, 0.5, 1.2) * (1 - ramp(t, 3.3, 3.6)), along = clamp01((t - 1.3) / 1.8), wild = ramp(t, 3.6, 3.8) * (1 - ramp(t, 5.0, 5.5));
  const S0 = em.warm ? SUG0 : sugarSolve(em);
  sugarPose(r, S0.k * bend, lerp(SWEEP[0], SWEEP[1], along) * bend);
  if (wild > 0) Pz.head.premultiply(_q.setFromAxisAngle(Y, Math.sin(t * 24) * 0.32 * wild));
  const bob = lift(em, 0);
  // the hands: hanging, then flat on the table either side of the line (the body leaning on them), then up in the air
  const plant = ramp(t, 0.7, 1.05) * (1 - ramp(t, 3.25, 3.5)), H = { along: {}, back: {} }, TY = fy + S0.h * kH;
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    em.standArms(S, sx, mix3([0.2, -1, 0.06], [0.62, 0.62, 0.2], wild), mix3([0.16, -1, 0.14], [0.5, 0.9, 0.05], wild));
    armMix(r, S, plant, () => { const p = P(em, yaw, fy, S0.hands[S][0], 0, S0.hands[S][1], _v2); p.y = TY + 0.06 * kH; KC.armTo(em, S, p, D(yaw, sx * 0.7, 0.1, -0.5).normalize(), 0, bob); });
    if (plant > 0.6) { H.along[S] = KC.toBody(em, D(yaw, sx * 0.06, 0, 1).normalize()); H.back[S] = [0, 1, 0]; } }
  K.face(em, { jaw: wild > 0.5 ? 0.85 : bend > 0.8 ? 0.05 : 0.15, brow: wild > 0.5 ? 1 : bend > 0.8 ? -0.2 : 0.25, blink: bend > 0.85 ? 0.55 : 0.05 });
  // the table (it pops up, stays put, goes), the line on it along his nose's arc, gone from under the nose as it passes
  const tbl = em.prop('table', tableModel), pk = popK(t, 0, 5.6, 0.3);
  P(em, yaw, fy, S0.cx, 0, S0.cz + 0.02, tbl.position); tbl.rotation.set(0, yaw, 0); tbl.scale.set(kH * pk, kH * pk * S0.h / TB.h, kH * pk); tbl.visible = pk > 0.001;
  const line = tbl.getObjectByName('line'), path = S0.path, segL = [0]; let tot = 0;
  for (let i = 1; i < path.length; i++) segL.push(tot += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const yk = TB.h / S0.h;      // (a taller table: its bits drawn as tall: undo that for the grains)
  for (let j = 0; j < SEG; j++) { const s = line.children[j], u = (j + 0.5) / SEG, d = u * tot; let i = 1; while (i < segL.length - 1 && segL[i] < d) i++;
    const f = (d - segL[i - 1]) / Math.max(1e-6, segL[i] - segL[i - 1]), x = lerp(path[i - 1][0], path[i][0], f), z = lerp(path[i - 1][1], path[i][1], f);
    s.position.set(x - S0.cx, TB.h, z - S0.cz - 0.02); s.rotation.y = Math.atan2(-(path[i][1] - path[i - 1][1]), path[i][0] - path[i - 1][0]); s.scale.set(tot / SEG / 0.021, yk, 1);
    const left = clamp01((u - along) * SEG + 0.5); s.visible = left > 0.02; s.scale.x *= Math.max(0.05, Math.min(1, left)); }
  em.at(t, 0.3, 'a', () => em.say('JUST A BIT OF SUGAR, LADS')); em.at(t, 1.4, 'b', () => em.say('', null, 'psst')); em.at(t, 3.7, 'c', () => em.say(' SUGAR RUSH ', null, 'zap'));
  const hs = plant > 0.6 ? KC.CURL.flat : wild > 0.5 ? 'fist' : 'open';
  return { hand: { L: hs, R: hs }, along: H.along, back: H.back, bob: bob + Math.abs(Math.sin(t * 20)) * 0.03 * wild * kH, full: true };
}

// ======================================================================= TOP BINS
const TK = 1.0;      // (his boot through the ball)
// the ball's spot (behind him), how far he runs up to it, the goal past it (its mouth to the ball: you see it over his
// shoulder) and the corridors he runs and the ball flies along, all clear of everything
function binsPlan(room, x, z, yaw, fy, k) {
  const pt = pt2(x, z, yaw, k);
  const strip = (a, b, hw, y1) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return !room || !anyHit(room, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(dx, dz), L / 2 + 0.1, hw, fy + 0.05, fy + y1 * k); };
  const runOK = {}, run = (Ds) => (runOK[Ds] ??= strip(pt(0, 0.45), pt(0, -Ds - 0.6), 0.3 + MARGIN, 1.9));
  for (const gs of [1, 0.8, 0.62, 0.48]) for (const Ds of [1.2, 0.9, 0.6, 0.3]) { if (!run(Ds)) continue;
    const B = pt(0, -Ds - 0.3), G = 1.0 + 2.4 * gs;
    for (const gx of [0, -0.45, 0.45, -0.9, 0.9]) {
      const M = pt(gx * gs, -Ds - 0.3 - G), gy = Math.atan2(B[0] - M[0], B[1] - M[1]), hd = GD * gs * k / 2;
      if (room && anyHit(room, M[0] - Math.sin(gy) * hd, M[1] - Math.cos(gy) * hd, gy, hd + 0.05 + MARGIN, GW * gs * k / 2 + 0.08 + MARGIN, fy + 0.05, fy + (GH * gs + 0.1) * k)) continue;
      if (!strip(B, M, 0.25, GH * gs + 0.25)) continue;
      return { goal: true, Ds, gs, mouth: M, gy, face: Math.atan2(gx * gs, -G) };
    } }
  // no goal fits: he still hits it, skied off behind him into what room there is
  let Ds = 0; for (const d of [1.2, 0.9, 0.6, 0.3]) if (run(d)) { Ds = d; break; }
  let fly = 0.5; for (const f of [3.0, 2.2, 1.5, 1.0]) if (strip(pt(0, -Ds - 0.3), pt(0, -Ds - 0.3 - f), 0.3, 2.6)) { fly = f; break; }
  return { goal: false, Ds, gs: 1, fly, face: Math.PI };
}
// how far his body has gone along the way he faced when it started (+: ahead, back towards you), metres for a 1.68m body:
// the run-up away to the ball, the follow-through, then back: the run and the slide, ending where he started
function binsShift(t, st) {
  const back = -st.Ds, ft = -(st.Ds + 0.15);
  if (t < 0.3) return 0; if (t < 0.97) return back * ss((t - 0.3) / 0.67);
  if (t < 1.3) return lerp(back, ft, ss((t - 0.97) / 0.33)); if (t < 1.95) return ft;
  return ft * (1 - ss((t - 1.95) / 1.15));
}
// a running stride at phase ph (one stride: both feet), amp its size -> each leg's [thigh, shin] and the arms' swing
function stride(ph, amp, out) {
  for (const [S, sx, o] of [['L', 1, 0], ['R', -1, 0.5]]) { const q = ((ph + o) % 1 + 1) % 1, sw = Math.cos(q * 2 * Math.PI), swing = q > 0.5 ? Math.sin((q - 0.5) * 2 * Math.PI) : 0;
    const th = 0.58 * amp * sw, kn = (0.12 + 1.3 * swing + (q < 0.5 ? Math.sin(q * 2 * Math.PI) * 0.16 : 0)) * amp;
    out[S] = [[sx * 0.06, -Math.cos(th), Math.sin(th)], [sx * 0.04, -Math.cos(th - kn), Math.sin(th - kn)], -sw * amp]; }
  return out;
}
const STAND = { L: [[0.08, -1, 0.02], [0.06, -1, 0.02]], R: [[-0.08, -1, 0.02], [-0.06, -1, 0.02]] };
// the strike: the right thigh and shin (angles forward from straight down) through the wind-up, the ball, the follow-through
const KTH = [[0.86, 0.1], [0.95, -0.52], [1.0, 0.3], [1.12, 0.95], [1.3, 0.28], [1.45, 0.02]];
const KSH = [[0.86, -0.3], [0.95, -1.55], [1.0, 0.16], [1.12, 0.86], [1.3, -0.05], [1.45, 0.0]];
// kneeling up, sliding: thighs down, shins flat back along the floor
const KNEEL = { L: [[0.13, -1, -0.12], [0.06, -0.16, -1]], R: [[-0.13, -1, -0.12], [-0.06, -0.16, -1]] };
// the get-up, over g (0 on his knees, 1 on one knee, 2 stood): the right knee up and its foot brought through high (clear
// of the floor), planted, then pushed up off it; the right thigh and shin as angles forward from straight down
const GTH = [[0, -0.12], [0.2, 0.3], [0.45, 0.95], [0.62, 1.5], [0.8, 1.72], [1, 1.57], [2, 0.02]], GSH = [[0, -1.41], [0.2, -1.62], [0.45, -1.35], [0.62, -0.8], [0.8, -0.15], [1, 0.35], [2, 0.02]];
function kfl(g, F) { if (g <= F[0][0]) return F[0][1]; for (let i = 1; i < F.length; i++) if (g <= F[i][0]) { const [a, va] = F[i - 1], [b, vb] = F[i]; return lerp(va, vb, (g - a) / (b - a)); } return F[F.length - 1][1]; }
const _st = {};
function binsPose(em, t, st) {
  const r = em.c.rag, Pz = r.pose;
  const turn = ss(t / 0.34), wheel = ramp(t, 1.72, 2.12), wheelTo = st.face >= 0 ? Math.PI * 2 : -Math.PI * 2;
  let spin = st.face * turn + (wheelTo - st.face) * wheel; if (wheel >= 1) spin = 0;
  // legs: stood / running (the run-up, the run back at you), the strike, kneeling, up again
  const runA = t < 0.92 ? lerp(0.32 * ramp(t, 0.02, 0.1), 0.9, ramp(t, 0.28, 0.42)) * (1 - ramp(t, 0.84, 0.92)) : lerp(0.3, 1, ramp(t, 1.9, 2.05)) * bump(t, 1.72, 1.82, 2.34, 2.46);
  const ph = t < 1.5 ? t * 2.3 : (t - 1.72) * 2.6 + 0.5;
  const S = stride(ph, runA, _st), kick = bump(t, 0.84, 0.92, 1.36, 1.52), down = ramp(t, 2.36, 2.5), g = ramp(t, 3.96, 4.28) + ramp(t, 4.28, 4.64);
  const g2 = clamp01(g - 1), kneel = down * (1 - g2), push = bump(t, 4.12, 4.3, 4.46, 4.64);
  const th = kf(t, KTH), sh = kf(t, KSH), strike = { L: [[0.14, -1, 0.12], [0.09, -1, -0.08]], R: [[-0.08, -Math.cos(th), Math.sin(th)], [-0.05, -Math.cos(sh), Math.sin(sh)]] };
  for (const L of ['L', 'R']) { let u = runA > 0.01 ? S[L][0] : STAND[L][0], l = runA > 0.01 ? S[L][1] : STAND[L][1];
    u = mix3(u, strike[L][0], kick); l = mix3(l, strike[L][1], kick); u = mix3(u, KNEEL[L][0], down); l = mix3(l, KNEEL[L][1], down);
    if (g > 0 && L === 'R') { const a = kfl(g, GTH), b = kfl(g, GSH); u = [-0.12, -Math.cos(a), Math.sin(a)]; l = [-0.07, -Math.cos(b), Math.sin(b)]; }
    else if (g2 > 0) { u = mix3(u, STAND[L][0], g2); l = mix3(l, STAND[L][1], g2); }
    r.aim('uLeg' + L, ...u); r.aim('lLeg' + L, ...l); }
  // the feet pointed (laces on the floor) while he's on his knees: the right one flat again as it comes through
  if (r.footPose && !em.warm) for (const L of ['L', 'R']) { const fp = r.footPose['lLeg' + L]; if (fp) fp.q.setFromAxisAngle(X, 1.25 * down * (L === 'R' ? 1 - clamp01(g / 0.7) : 1 - ss(g2 / 0.5))); }
  // the body: leaning into the run, back at the strike, watching it fly, leaning back roaring on his knees, forward as he
  // pushes up off his knee
  const watch = ramp(t, 1.05, 1.4) * (1 - wheel), roar = down * (1 - ramp(t, 3.9, 4.16));
  Pz.pelvis.setFromAxisAngle(X, 0.1 * runA - 0.22 * roar + 0.18 * push);
  Pz.chest.setFromAxisAngle(X, 0.16 * runA - 0.14 * kick - 0.05 * watch - 0.5 * roar + 0.3 * push);
  Pz.head.setFromAxisAngle(X, 0.06 * runA + 0.42 * kick * (1 - ramp(t, 1.02, 1.3)) - 0.18 * watch - 0.72 * roar - 0.25 * push);
  // arms: pumping as he runs, out for balance at the strike, up as it goes in, wide on his knees
  const up = ramp(t, 1.45, 1.62) * (1 - wheel);
  for (const [L, sx] of [['L', 1], ['R', -1]]) { const as = runA > 0.01 ? S[L][2] * 0.85 : 0;
    let u = [sx * 0.12, -Math.cos(as), Math.sin(as)], l = [sx * 0.08, -Math.cos(as + 1.25 * Math.min(1, runA * 2)), Math.sin(as + 1.25 * Math.min(1, runA * 2))];
    u = mix3(u, L === 'L' ? [0.85, -0.2, 0.4] : [-0.55, -0.55, -0.55], kick); l = mix3(l, L === 'L' ? [0.75, -0.1, 0.5] : [-0.4, -0.7, -0.3], kick);
    u = mix3(u, [sx * 0.55, 0.75, 0.25], up); l = mix3(l, [sx * 0.3, 0.95, 0.1], up);
    u = mix3(u, [sx * 0.92, 0.32, 0.05], roar); l = mix3(l, [sx * 0.78, 0.6, 0.1], roar);
    r.aim('uArm' + L, ...u); r.aim('lArm' + L, ...l); }
  return { spin, kneel, roar, runA, kick, up, push };
}
export function topbins(em, t) {
  const r = em.c.rag, kH = em.kH, yaw = r.yaw, fy = floorAt(r.root.x, r.root.z), st = plan(em, 'bins', binsPlan), R0 = 0.11 * kH;
  // where the ball sits: just ahead of his instep at the moment he strikes it (his own body's FK then: worked out once a go)
  const fa = r.footAxes && r.footAxes.lLegR, toe = fa ? new THREE.Vector3(fa.ankle.x, fa.sole + 0.03 * kH, fa.ball) : defs(r).lLegR.b;
  if (!st.B0) { const s0 = r.shiftZ; if (!em.warm) r.shiftZ = binsShift(TK, st) * kH; const p0 = binsPose(em, TK, st), b0 = lift(em, 0);
    const f = KC.fk(em, 'lLegR', toe, p0.spin, b0, new THREE.Vector3()), dir = D(yaw + st.face, 0, 0, 1); f.addScaledVector(dir, R0 + 0.012 * kH); f.y = fy + R0;
    st.B0 = f; st.dir = dir.clone(); if (!em.warm) r.shiftZ = s0; }
  // the body this frame: the pose, his travel (there and back), on the floor (feet, or knees)
  const p = binsPose(em, t, st), bob = lift(em, 0);
  if (!em.warm) { r.shiftZ = binsShift(t, st) * kH * em.w; em.at(t, 0, 'shz', () => em.onStop(() => { r.shiftZ = 0; })); }
  // the call-me: his right hand up by his ear, thumb to it, little finger to his mouth
  const call = bump(t, 3.48, 3.62, 3.86, 3.98), H = { along: {}, back: {} };
  if (call > 0) armMix(r, 'R', call, () => { const hd = KC.fk(em, 'head', defs(r).head.center, 0, bob, _v2).add(D(yaw, -0.17 * kH, 0, 0.1 * kH, _v3)); KC.armTo(em, 'R', hd, D(yaw, -0.6, -0.4, 0.7).normalize(), 0, bob); });      // (he's leaning right back: down his own body's down and ahead)
  if (call > 0.5) { H.along.R = [0.3, 0.84, -0.25]; H.back.R = [-1, 0.2, 0.2]; }      // (knuckles up, from an elbow out to his side: fingers straight ahead took his forearm in from behind his neck)
  // pushing up off his front knee: his right hand on it (the palm over the kneecap, the fingers down its front)
  if (p.push > 0) armMix(r, 'R', p.push, () => { const kn = KC.fk(em, 'lLegR', defs(r).lLegR.a, 0, bob, _v2).add(D(yaw, 0.02 * kH, 0.08 * kH, -0.07 * kH, _v3)); KC.armTo(em, 'R', kn, D(yaw, -0.8, 0.2, -0.3).normalize(), 0, bob); });
  if (p.push > 0.5) { H.along.R = KC.toBody(em, D(yaw, 0, -0.55, 0.85).normalize()); H.back.R = KC.toBody(em, D(yaw, 0, 0.85, 0.55).normalize()); }
  K.face(em, { jaw: p.roar > 0.5 ? 1.0 : t > 1.5 && t < 1.95 ? 0.8 : 0.12, brow: p.roar > 0.5 ? 0.9 : p.kick > 0.5 ? -0.4 : 0.3, blink: p.roar > 0.5 ? 0.5 : 0.05 });
  // the goal (it pops up, stays, goes), the ball: struck, bent into the top corner, the net bulging, down and still
  const gk = popK(t, 0, 4.95, 0.3); let goal = null, C = null, C2 = null, C3 = null;
  if (st.goal) { goal = em.prop('goal', goalModel); goal.position.set(st.mouth[0], floorAt(st.mouth[0], st.mouth[1]), st.mouth[1]); goal.rotation.set(0, st.gy, 0); goal.scale.setScalar(kH * st.gs * gk); goal.visible = gk > 0.001;
    const gl = (x, y, z, out = new THREE.Vector3()) => out.set(x, y, z).multiplyScalar(kH * st.gs).applyAxisAngle(Y, st.gy).add(goal.position);
    C = gl(GW / 2 - 0.3, GH - 0.25, -0.12); C2 = gl(GW / 2 - 0.42, GH - 0.42, -GD * 0.86); C3 = gl(GW / 2 - 0.55, 0.11 / st.gs, -GD * 0.55); C3.y = goal.position.y + R0; }
  else { const e = st.B0.clone().addScaledVector(st.dir, st.fly * kH); C = e.clone(); C.y = fy + 2.1 * kH; C2 = e.clone(); C2.y = fy + R0; C3 = e.clone().addScaledVector(st.dir, 0.3 * kH); C3.y = fy + R0; }
  const ball = em.prop('ball', ballModel), B0 = st.B0, T1 = 1.5, T2 = 1.62, T3 = 1.95;
  if (t < TK) ball.position.copy(B0);
  else if (t < T1) { const u = (t - TK) / (T1 - TK), right = _v4.set(st.dir.z, 0, -st.dir.x).negate(), mid = _v2.copy(B0).lerp(C, 0.5).addScaledVector(right, (st.goal ? 0.75 : 0.2) * kH).add(_v3.set(0, 0.55 * kH, 0));
    ball.position.set(0, 0, 0).addScaledVector(B0, (1 - u) * (1 - u)).addScaledVector(mid, 2 * u * (1 - u)).addScaledVector(C, u * u); }
  else if (t < T2) ball.position.copy(C).lerp(C2, ss((t - T1) / (T2 - T1)));
  else if (t < T3) { const u = (t - T2) / (T3 - T2); ball.position.copy(C2).lerp(C3, u); ball.position.y = lerp(C2.y, C3.y, u * u) + arc(t, T3 - 0.18, T3, 0.02); }
  else { ball.position.copy(C3).addScaledVector(st.dir, -0.12 * kH * ss((t - T3) / 0.8)); }
  ball.position.y = Math.max(ball.position.y, fy + R0);
  ball.quaternion.setFromAxisAngle(_v.set(st.dir.z, 0.45, -st.dir.x).normalize(), t > TK ? -(Math.min(t, 2.6) - TK) * 21 : 0); ball.scale.setScalar(kH);
  if (goal) { const bk = goal.getObjectByName('net'); bk.scale.z = 1 + (t > T2 - 0.04 ? Math.max(0, 0.34 * Math.sin(Math.min(Math.PI, (t - T2 + 0.04) * 7)) * Math.exp(-(t - T2) * 2.2)) : 0); }
  // the dust where his knees hit the floor and slide
  const kn = KC.fk(em, 'lLegL', defs(r).lLegL.a, 0, bob, _v3); kn.y = fy + 0.02;
  K.puffAt(K.puff(em, 'af_dust', 10), kn, 0.8 * kH, (t - 2.46) / 0.7);
  em.at(t, TK, 'a', () => em.say('', null, 'thwack')); em.at(t, 1.85, 'b', () => em.say(' TOP BINS!!', null, 'cheer'));
  em.at(t, 2.4, 'c', () => em.say('*KNEE SLIIIDE*', null, 'whoosh')); em.at(t, 3.6, 'd', () => em.say('PUSKÁS. CALL ME.'));
  const fist = p.runA > 0.3 || p.roar > 0.4 || p.up > 0.5;
  return { hand: { L: fist ? 'fist' : 'open', R: call > 0.5 ? { thumb: 0, index: 1, middle: 1, ring: 1, pinky: 0 } : fist ? 'fist' : 'open' }, along: H.along, back: H.back, bob, spin: p.spin, full: true };
}

// ======================================================================= HERE WE GO
const DK = { w: 1.2, d: 0.8, h: 0.74, x: 0.18, z: 0.7 };      // (the press desk: its middle in his frame, as the plan has it if there's room)
const GLASS_X = -0.33, MIC_X = -0.26;      // (the glass of water and the mic on it: across his frame)
const PAPER = { x: 0.0, z: 0.54, w: 0.21, l: 0.297 };
const PEN0 = { x: -0.2, z: 0.5, a: 0.35 };      // (where the pen lies, which way)
const SHIRT0 = { x: 0.6, z: 0.34 }, SHIRT1 = { x: 0.28, y: 1.47, z: 0.37 };
const DIRX = 0.57, DIRZ = -0.06;      // (the director: his spot beside him)
// the club's director: an original character. Grey hair, navy suit (the shirt, tie and lapels on the jacket's front)
const suit = (g, w, h) => { const cx = w / 2;
  g.fillStyle = '#f4f4f2'; g.beginPath(); g.moveTo(cx - w * 0.085, 0); g.lineTo(cx + w * 0.085, 0); g.lineTo(cx, h * 0.46); g.closePath(); g.fill();
  g.fillStyle = '#7d1020'; g.beginPath(); g.moveTo(cx - w * 0.014, h * 0.03); g.lineTo(cx + w * 0.014, h * 0.03); g.lineTo(cx + w * 0.024, h * 0.38); g.lineTo(cx, h * 0.43); g.lineTo(cx - w * 0.024, h * 0.38); g.closePath(); g.fill();
  g.fillStyle = '#5a0a16'; g.fillRect(cx - w * 0.016, h * 0.025, w * 0.032, h * 0.04);
  g.strokeStyle = '#0e1528'; g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * w * 0.1, 0); g.lineTo(cx + s * w * 0.12, h * 0.18); g.lineTo(cx + s * w * 0.075, h * 0.22); g.lineTo(cx, h * 0.5); g.stroke(); }
  g.fillStyle = '#0b1020'; for (const y of [0.56, 0.7]) { g.beginPath(); g.arc(cx, h * y, 4, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#e8e8f0'; g.beginPath(); g.moveTo(cx + w * 0.13, h * 0.27); g.lineTo(cx + w * 0.17, h * 0.27); g.lineTo(cx + w * 0.155, h * 0.235); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(10,16,32,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + w * 0.11, h * 0.62); g.lineTo(cx + w * 0.19, h * 0.62); g.moveTo(cx - w * 0.11, h * 0.62); g.lineTo(cx - w * 0.19, h * 0.62); g.stroke(); };
const DIRECTOR = { kind: 'adult', h: 1.78, girth: 1.12, skin: 0xe2b394, hair: { style: 'short', color: 0xa9a9a6 }, beard: 'stubble', top: { color: 0x1d2742, sleeves: 'long', print: suit, printKey: 'af_suit', collar: true },
  bottom: { color: 0x1d2742, kind: 'jeans' }, shoes: { color: 0x121212, sole: 0x121212 }, hands: 'relaxed', eyes: 0x4b6b8c, brows: 0x8a8a88 };
const BLUE = '#034694';
function crest(c, x, y, r) { c.save(); c.translate(x, y); c.fillStyle = BLUE; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.lineWidth = r * 0.12; c.strokeStyle = '#d6b14a'; c.stroke();
  c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${Math.round(r * 0.62)}px Arial, sans-serif`; c.fillText('CFC', 0, r * 0.05); c.restore(); }
function deskModel() {
  const g = new THREE.Group(); g.name = 'af_desk';
  const cloth = std(0x0a3478, { rough: 0.85 }), skirt = std(0xffffff, { rough: 0.85, map: K.tex('af_skirt', 512, 256, (c, w, h) => { c.fillStyle = '#0a3478'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = 0; x < w; x += 18) c.fillRect(x, 0, 6, h); c.fillStyle = '#d6b14a'; c.fillRect(0, 10, w, 5); crest(c, w / 2, h * 0.45, 58);
    c.fillStyle = '#ffffff'; c.font = '900 30px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('CHELSEA FOOTBALL CLUB', w / 2, h * 0.86); }) });
  const top = new THREE.Mesh(K.geo('af_dtop', () => new THREE.BoxGeometry(DK.w, 0.03, DK.d)), cloth); top.position.y = DK.h - 0.015; top.castShadow = true; g.add(top);
  const front = new THREE.Mesh(K.geo('af_dfront', () => new THREE.PlaneGeometry(DK.w, DK.h - 0.01)), skirt); front.position.set(0, (DK.h - 0.01) / 2, DK.d / 2 + 0.004); g.add(front);
  for (const sx of [-1, 1]) { const s = new THREE.Mesh(K.geo('af_dside', () => new THREE.PlaneGeometry(DK.d, DK.h - 0.01)), cloth); s.rotation.y = sx * Math.PI / 2; s.position.set(sx * (DK.w / 2 + 0.004), (DK.h - 0.01) / 2, 0); g.add(s); }
  // the leather pad, the contract on it (its words to him), a glass of water, a microphone
  const pad = new THREE.Mesh(K.geo('af_dpad', () => new THREE.BoxGeometry(0.3, 0.008, 0.38)), std(0x1b2238, { rough: 0.45 })); pad.position.set(PAPER.x - DK.x, DK.h + 0.004, PAPER.z - DK.z); g.add(pad);
  const page = new THREE.Mesh(K.geo('af_page', () => new THREE.PlaneGeometry(PAPER.w, PAPER.l).rotateX(-Math.PI / 2)), std(0xffffff, { rough: 0.9, map: K.tex('af_contract', 256, 362, (c, w, h) => { c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h);
    crest(c, w / 2, 30, 18); c.fillStyle = '#111'; c.textAlign = 'center'; c.font = '900 17px Georgia, serif'; c.fillText('PLAYER CONTRACT', w / 2, 68); c.font = '11px Georgia, serif'; c.fillText('Chelsea Football Club Limited  &  Alfie', w / 2, 86);
    c.fillStyle = 'rgba(30,30,30,0.55)'; _seed = 3; for (let y = 104; y < h - 80; y += 9) { const L = (y % 54 === 32) ? 0.5 : 0.82 + rnd() * 0.06; c.fillRect(22, y, (w - 44) * L, 3); }
    c.fillStyle = '#111'; c.textAlign = 'left'; c.font = '700 12px Georgia, serif'; c.fillText('Term: EIGHT (8) YEARS', 22, h - 64); c.font = '12px Georgia, serif'; c.fillText('Signed:', 22, h - 26); c.fillRect(70, h - 24, 150, 1.5);
    c.font = '700 20px Georgia, serif'; c.fillText('x', 62, h - 28); }) })); page.position.set(PAPER.x - DK.x, DK.h + 0.0095, PAPER.z - DK.z); page.rotation.y = Math.PI; g.add(page);
  const ink = inkModel(); ink.position.copy(page.position).add(_v.set(0, 0.0004, 0)); ink.rotation.y = Math.PI; g.add(ink);
  const glass = new THREE.Mesh(K.geo('af_dglass', () => new THREE.CylinderGeometry(0.034, 0.03, 0.11, 18, 1, true)), std(0xdfeaf2, { rough: 0.08, metal: 0.1, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.set(GLASS_X - DK.x, DK.h + 0.055, -0.08); g.add(glass); const water = new THREE.Mesh(K.geo('af_dwater', () => new THREE.CylinderGeometry(0.031, 0.029, 0.08, 18)), std(0xb8d4e6, { rough: 0.1, transparent: true, opacity: 0.4, depthWrite: false })); water.position.set(GLASS_X - DK.x, DK.h + 0.042, -0.08); g.add(water);
  const mic = new THREE.Group(); mic.add(new THREE.Mesh(K.geo('af_mbase', () => new THREE.CylinderGeometry(0.045, 0.05, 0.012, 20)), std(0x161616, { rough: 0.5 }))); const neck = new THREE.Mesh(K.geo('af_mneck', () => new THREE.CylinderGeometry(0.004, 0.004, 0.26, 8).translate(0, 0.13, 0)), std(0x222222, { rough: 0.4, metal: 0.6 })); neck.rotation.x = 0.55; mic.add(neck);
  const head = new THREE.Mesh(K.geo('af_mhead', () => new THREE.CapsuleGeometry(0.011, 0.04, 4, 10)), std(0x101010, { rough: 0.6 })); head.position.set(0, 0.235, -0.125); head.rotation.x = 0.55; mic.add(head); mic.position.set(MIC_X - DK.x, DK.h + 0.006, 0.15); mic.rotation.y = Math.PI; g.add(mic);
  // (what's on it, across his frame: slid along it when the desk itself goes a little to one side, his paper still in front of him)
  g.userData.on = [[pad, PAPER.x], [page, PAPER.x], [ink, PAPER.x], [glass, GLASS_X], [water, GLASS_X], [mic, MIC_X]];
  return g;
}
// his signature: a big A, a run of loops, the pen off and back under it for the flourish (the paper's own metres: x across
// from his left, y up the page; 1 = pen down)
const SIG = (() => { const P2 = [], push = (x, y, d) => P2.push([x, y, d]);
  for (let i = 0; i <= 8; i++) { const u = i / 8; push(-0.055 + 0.013 * u, -0.004 + 0.03 * u, 1); }
  for (let i = 1; i <= 8; i++) { const u = i / 8; push(-0.042 + 0.012 * u, 0.026 - 0.034 * u, 1); }
  for (let i = 1; i <= 48; i++) { const u = i / 48, a = u * Math.PI * 2 * 5.5; push(-0.03 + 0.078 * u + 0.004 * Math.sin(a), -0.006 + 0.0075 * (1 - Math.cos(a)) * (1 - 0.35 * u), 1); }
  push(0.05, -0.014, 0);
  for (let i = 0; i <= 20; i++) { const u = i / 20; push(0.05 - 0.108 * u, -0.014 - 0.006 * Math.sin(Math.PI * u) + 0.005 * u * u, 1); }
  const L = [0]; for (let i = 1; i < P2.length; i++) L.push(L[i - 1] + Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]));
  return { p: P2, L, tot: L[L.length - 1] }; })();
const SIG_Y = -0.11;      // (the signature line: down the page from its middle)
// where the nib is a fraction u of the way through it (paper metres) and whether it's on the paper
function sigAt(u, out) { const d = clamp01(u) * SIG.tot, L = SIG.L, p = SIG.p; let i = 1; while (i < L.length - 1 && L[i] < d) i++;
  const f = (d - L[i - 1]) / Math.max(1e-9, L[i] - L[i - 1]); out[0] = lerp(p[i - 1][0], p[i][0], f); out[1] = lerp(p[i - 1][1], p[i][1], f) + SIG_Y; out[2] = p[i][2]; out[3] = i; return out; }
// the ink: a ribbon along it, drawn as far as the nib has got (its own shape for each desk: setDrawRange)
function inkModel() {
  const p = SIG.p, pos = []; let n = 0; const seg = [];
  for (let i = 1; i < p.length; i++) { if (!p[i][2]) { seg.push(n); continue; } const [x0, y0] = p[i - 1], [x1, y1] = p[i], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, w = 0.0007 * (0.8 + 0.4 * Math.abs(dx / l)), nx = -dy / l * w, ny = dx / l * w, yy = SIG_Y;
    const a = [x0 + nx, 0, -(y0 + yy + ny)], b = [x0 - nx, 0, -(y0 + yy - ny)], c = [x1 + nx, 0, -(y1 + yy + ny)], d = [x1 - nx, 0, -(y1 + yy - ny)];
    pos.push(...a, ...b, ...c, ...b, ...d, ...c); n += 6; seg.push(n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals(); g.setDrawRange(0, 0);
  const m = new THREE.Mesh(g, K.mat.basic(0x0d1b4f, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.name = 'ink'; m.userData.seg = seg; m.frustumCulled = false; return m;
}
function chairModel() {
  const g = new THREE.Group(); g.name = 'af_chair'; const lea = std(0x1c1c20, { rough: 0.42 }), chrome = std(0xcfd3d8, { rough: 0.2, metal: 0.95 });
  const seat = new THREE.Mesh(K.geo('af_cseat', () => { const b = new THREE.BoxGeometry(0.46, 0.07, 0.44, 2, 1, 2); const p = b.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + 0.012 * (1 - Math.abs(p.getX(i)) / 0.23) * (1 - Math.abs(p.getZ(i)) / 0.22)); b.computeVertexNormals(); return b; }), lea);
  seat.position.y = 0.46 - 0.035; g.add(seat);
  const back = new THREE.Mesh(K.geo('af_cback', () => new THREE.BoxGeometry(0.44, 0.46, 0.06)), lea); back.position.set(0, 0.46 + 0.3, -0.2); back.rotation.x = -0.12; g.add(back);
  const frame = new THREE.Mesh(K.geo('af_cframe', () => { const L = []; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.push(placed(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), x * 0.2, 0.21, z * 0.18));
    for (const x of [-1, 1]) L.push(placed(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 8), x * 0.2, 0.68, -0.19, -0.12)); return merge(L); }), chrome); g.add(frame);
  return g;
}
// the gold pen: a black barrel, gold bands and clip, the cap on its end; its nib at -y, its middle at 0
const PEN_L = 0.14;
function penModel() {
  const g = new THREE.Group(); g.name = 'af_pen'; const blk = std(0x0c0c0e, { rough: 0.2, metal: 0.3 }), gold = std(0xd8b04a, { rough: 0.22, metal: 0.95 });
  g.add(new THREE.Mesh(K.geo('af_penb', () => new THREE.CylinderGeometry(0.0058, 0.005, PEN_L * 0.8, 14).translate(0, 0.008, 0)), blk));
  g.add(new THREE.Mesh(K.geo('af_penn', () => new THREE.ConeGeometry(0.0042, PEN_L * 0.13, 12).rotateX(Math.PI).translate(0, -PEN_L * 0.435, 0)), gold));
  g.add(new THREE.Mesh(K.geo('af_peng', () => { const a = new THREE.CylinderGeometry(0.0062, 0.0062, 0.006, 14); a.translate(0, PEN_L * 0.2, 0); const b = new THREE.CylinderGeometry(0.006, 0.006, 0.004, 14); b.translate(0, -PEN_L * 0.31, 0);
    const c = new THREE.BoxGeometry(0.0016, PEN_L * 0.32, 0.003); c.translate(0.0064, PEN_L * 0.3, 0); const e = new THREE.SphereGeometry(0.0058, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); e.translate(0, PEN_L * 0.41, 0); return merge([a, b, c, e]); }), gold));
  return g;
}
// held to write: in the jointed hand's frame (x across the knuckles (thumb -x on the right), -y out of the palm, -z along
// the fingers): from the web of the thumb to past the fingertips, the nib down towards the paper
const PEN_D = new THREE.Vector3(0.25, -0.45, -0.85).normalize(), PEN_AT = [-0.035, -0.005, -0.03];      // (resting in the web of his thumb, the end out over it)
const PEN_TIP = [PEN_AT[0] + PEN_D.x * PEN_L * 0.5, PEN_AT[1] + PEN_D.y * PEN_L * 0.5, PEN_AT[2] + PEN_D.z * PEN_L * 0.5];
const PEN_ROT = (() => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, PEN_D.clone().negate())); return [e.x, e.y, e.z]; })();
// the ALFIE 10 shirt: one flat shape (body, short sleeves, the collar's dip), the back printed with his name and number
function shirtTex(side) {
  return K.tex('af_shirt_' + side, 512, 512, (c, w, h) => { const X2 = (x) => (x + 0.4) / 0.8 * w, Y2 = (y) => (1 - (y + 0.75) / 0.78) * h;
    c.fillStyle = BLUE; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);
    c.fillStyle = '#ffffff'; c.fillRect(0, Y2(-0.012) - 6, w, 14);
    for (const s of [-1, 1]) { c.save(); c.translate(X2(s * 0.36), Y2(-0.17)); c.rotate(s * -1.05); c.fillRect(-40, -5, 80, 10); c.restore(); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (side === 'back') { c.font = '900 70px Arial, sans-serif'; c.fillText('ALFIE', w / 2, Y2(-0.13)); c.font = '900 230px Arial, sans-serif'; c.fillText('10', w / 2, Y2(-0.38));
      c.font = '700 24px Arial, sans-serif'; c.fillStyle = '#d6b14a'; c.fillText('HERE WE GO', w / 2, Y2(-0.62)); }
    else { crest(c, X2(-0.12), Y2(-0.15), 30); c.font = '900 46px Arial, sans-serif'; c.fillText('THE PROJECT', w / 2, Y2(-0.33)); c.font = '700 22px Arial, sans-serif'; c.fillText('BLUE IS THE COLOUR', w / 2, Y2(-0.41)); } });
}
function shirtModel() {
  const g = new THREE.Group(); g.name = 'af_shirt';
  const geo = K.geo('af_shirt', () => { const s = new THREE.Shape(), pts = [[-0.075, 0.012], [-0.2, -0.008], [-0.385, -0.095], [-0.335, -0.245], [-0.245, -0.2], [-0.265, -0.72], [0.265, -0.72], [0.245, -0.2], [0.335, -0.245], [0.385, -0.095], [0.2, -0.008], [0.075, 0.012]];
    s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.quadraticCurveTo(0, -0.07, pts[0][0], pts[0][1]);
    const sg = new THREE.ShapeGeometry(s, 10), uv = sg.attributes.uv, pos = sg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + 0.4) / 0.8, (pos.getY(i) + 0.75) / 0.78); return sg; });
  const back = new THREE.Mesh(geo, std(0xffffff, { rough: 0.75, map: shirtTex('back') })); back.position.z = 0.0015; back.castShadow = true; g.add(back);
  const front = new THREE.Mesh(geo, std(0xffffff, { rough: 0.75, map: shirtTex('front') })); front.rotation.y = Math.PI; front.position.z = -0.0015; g.add(front);
  return g;
}
// a camera flash going off in the crowd of photographers in front
function flashModel() {
  const m = new THREE.SpriteMaterial({ map: K.tex('af_flash', 64, 64, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.5, 'rgba(220,235,255,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(w / 2 - 1, 0, 2, h); c.fillRect(0, h / 2 - 1, w, 2); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const g = new THREE.Group(); g.name = 'af_flashes'; for (let i = 0; i < 6; i++) g.add(new THREE.Sprite(m)); return g;
}
const FLASH = [2.42, 2.55, 2.71, 2.8, 2.97, 3.12, 3.2, 3.38, 3.55, 3.61, 3.8, 3.93, 4.08];
// (the photographers' cameras: just in front of the desk, either side of it as you look)
const FLASH_AT = [[-0.56, 1.02, 1.45], [0.66, 1.5, 1.38], [-0.44, 1.62, 1.55], [0.5, 1.08, 1.6], [-0.6, 1.34, 1.36], [0.72, 1.22, 1.5]];
// the step-and-repeat board behind them (where there's room for it)
function wallModel() {
  const g = new THREE.Group(); g.name = 'af_wall';
  const board = new THREE.Mesh(K.geo('af_wallb', () => new THREE.BoxGeometry(2.6, 2.1, 0.03)), [std(0xe9ecf2, { rough: 0.7 }), std(0xe9ecf2, { rough: 0.7 }), std(0xe9ecf2, { rough: 0.7 }), std(0xe9ecf2, { rough: 0.7 }),
    std(0xffffff, { rough: 0.7, map: K.tex('af_wall', 512, 414, (c, w, h) => { c.fillStyle = '#f6f7fa'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let row = 0; row < 6; row++) for (let col = 0; col < 5; col++) { const x = (col + (row % 2) * 0.5) * w / 4.5 + 30, y = row * h / 5.6 + 34; if ((row + col) % 2) crest(c, x, y, 22); else { c.fillStyle = BLUE; c.font = '900 19px Arial, sans-serif'; c.fillText('CHELSEA FC', x, y); } } }) }), std(0x2a2a2e, { rough: 0.6 })]);
  board.position.y = 0.06 + 1.05; g.add(board);
  const feet = new THREE.Mesh(K.geo('af_wallf', () => merge([placed(new THREE.BoxGeometry(0.06, 0.06, 0.5), -1.2, 0.03, 0), placed(new THREE.BoxGeometry(0.06, 0.06, 0.5), 1.2, 0.03, 0)])), std(0x2a2a2e, { rough: 0.6 })); g.add(feet);
  return g;
}
function signPlan(room, x, z, yaw, fy, k) {
  const pt = pt2(x, z, yaw, k), W = pt(DK.x, -0.66);
  const wall = !room || !anyHit(room, W[0], W[1], yaw, 0.08 + MARGIN * 0.5, 1.3 * k + MARGIN, fy + 0.05, fy + 2.2 * k);
  // the desk: in its own spot, or slid a little to one side, clear of the tables, benches and walls round him
  let dx = DK.x; for (const d of [DK.x, DK.x - 0.06, DK.x + 0.06, DK.x - 0.12, DK.x + 0.12]) { const C = pt(d, DK.z);
    if (!room || !anyHit(room, C[0], C[1], yaw, DK.d / 2 * k + 0.03, DK.w / 2 * k + 0.03, fy + 0.05, fy + DK.h * k)) { dx = d; break; } }
  return { wall, W, dx };
}
// seated at the desk (k 1) or stood (0)
function seatLegs(r, k) { for (const [S, sx] of [['L', 1], ['R', -1]]) { aimMix(r, 'uLeg' + S, [sx * 0.08, -1, 0.02], [sx * 0.13, -0.1, 1], k); aimMix(r, 'lLeg' + S, [sx * 0.06, -1, 0.0], [sx * 0.07, -1, 0.1], k); } }
const SEAT = new WeakMap();
function seatTop(em) { const r = em.c.rag; let s = SEAT.get(r); if (s != null) return s;
  seatLegs(r, 1); r.pose.pelvis.identity(); const bob = lift(em, 0); s = (KC.fk(em, 'uLegL', defs(r).uLegL.a, 0, bob, _v).y - floorAt(r.root.x, r.root.z)) / em.kH - 0.085; SEAT.set(r, s); return s; }
const _sig = [0, 0, 0, 0];
export function signing(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, yaw = r.yaw, fy = floorAt(r.root.x, r.root.z), st = plan(em, 'sign', signPlan);
  const sit = ramp(t, 0.02, 0.38) * (1 - ramp(t, 1.72, 2.06)), seatH = em.warm ? 0.46 : seatTop(em);
  const reach = ramp(t, 0.22, 0.46) * (1 - ramp(t, 1.7, 1.86)), held = t > 0.46 && t < 1.74, write = clamp01((t - 0.72) / 0.8);
  const grab = ramp(t, 1.94, 2.12) * (1 - ramp(t, 4.3, 4.6)), up = ramp(t, 2.12, 2.5), lookUp = bump(t, 0.22, 0.36, 0.6, 0.72), lookDir = bump(t, 1.62, 1.72, 1.86, 1.98), camLook = ramp(t, 2.4, 2.6);
  seatLegs(r, sit); Pz.pelvis.setFromAxisAngle(X, 0.06 * sit);
  Pz.chest.setFromAxisAngle(X, (0.34 - 0.2 * lookUp) * sit * (1 - lookDir * 0.5) + 0.08 * grab * (1 - up)).premultiply(_q.setFromAxisAngle(Y, 0.18 * lookUp + 0.3 * lookDir));
  Pz.head.setFromAxisAngle(X, (0.62 * sit - 0.55 * lookUp - 0.4 * lookDir) * (1 - camLook) + 0.3 * grab * (1 - up)).premultiply(_q.setFromAxisAngle(Y, 0.55 * lookUp + 0.62 * lookDir));
  const bob = lift(em, 0);
  // his right hand: to the pen, picked up, the nib along his signature on the paper, a flick off the end, put back down
  em.standArms('L', 1, [0.22, -0.8, 0.45 * sit], [0.14, -0.35, 0.95 * sit + 0.1]); em.standArms('R', -1, [0.22, -0.8, 0.45 * sit], [0.14, -0.35, 0.95 * sit + 0.1]);
  sigAt(write, _sig); const nibUp = t < 0.72 ? 0.02 + 0.012 * (1 - ramp(t, 0.62, 0.72)) : _sig[2] ? 0.0012 : 0.01, flick = ramp(t, 1.52, 1.62);
  const nibOn = P(em, yaw, fy, PAPER.x - _sig[0], DK.h + 0.0095 + nibUp, PAPER.z + _sig[1], new THREE.Vector3()).addScaledVector(D(yaw, 0, 1, 0.4), flick * 0.04 * kH);
  const penAt = P(em, yaw, fy, PEN0.x, DK.h + 0.0135, PEN0.z, new THREE.Vector3()), penQ = new THREE.Quaternion().setFromAxisAngle(Y, yaw + PEN0.a).multiply(_q.setFromAxisAngle(X, Math.PI / 2));
  const tipLying = penAt.clone().add(_v.set(0, -1, 0).applyQuaternion(penQ).multiplyScalar(PEN_L * 0.5 * kH)).add(_v2.set(0, 0.012 * kH, 0));
  const down = ramp(t, 1.62, 1.74), pick = ramp(t, 0.46, 0.6), tip = tipLying.clone().lerp(nibOn, ramp(t, 0.5, 0.72) * (1 - down));
  const along = D(yaw, 0.35, -0.45, 0.82).normalize(), back = D(yaw, -0.4, 0.9, 0.05).normalize(), H = { along: {}, back: {} };
  armMix(r, 'R', reach, () => { const gr = KC.gripTo(em, 'R', tip, PEN_TIP, along, back, D(yaw, -0.85, -0.35, -0.3).normalize(), 0, bob); if (reach > 0.5) { H.along.R = gr[0]; H.back.R = gr[1]; } });
  const pen = em.prop('pen', penModel); pen.visible = true;
  // (held only once it's all the way in his fingers: till then on its way up off the desk to them, or back down)
  if (held && !em.warm) { const k = Math.min(pick, 1 - down); KC.hold(em, pen, 'R', PEN_AT, PEN_ROT, k < 1 ? (p) => { p.position.lerpVectors(penAt, p.position, k); p.quaternion.slerpQuaternions(penQ, p.quaternion, k); } : null); if (k < 1) KC.release(pen); }
  else { KC.release(pen); pen.position.copy(penAt); pen.quaternion.copy(penQ); pen.scale.setScalar(kH); }
  // the director: points out the line, a hand on his shoulder while he signs, looks him in the eye; the shirt up together
  const desk = em.prop('desk', deskModel), dk = Math.min(1, popK(t, 0, 4.8, 0.28));      // (no bounce past its size: it's in a tight spot often) P(em, yaw, fy, st.dx, 0, DK.z, desk.position); desk.rotation.set(0, yaw, 0); for (const [o, x] of desk.userData.on) o.position.x = Math.max(-0.54, Math.min(0.54, x - st.dx)); desk.scale.setScalar(kH * dk); desk.visible = dk > 0.001;
  const ink = desk.getObjectByName('ink'); ink.geometry.setDrawRange(0, t < 0.72 ? 0 : ink.userData.seg[Math.max(0, Math.min(ink.userData.seg.length - 1, _sig[3] - 1))]);
  const chair = em.prop('chair', chairModel), ck = popK(t, 0, 4.8, 0.2); P(em, yaw, fy, 0, 0, -0.07, chair.position); chair.rotation.set(0, yaw, 0); chair.scale.setScalar(kH * ck * seatH / 0.46); chair.visible = ck > 0.001;
  if (st.wall) { const wl = em.prop('wall', wallModel), wk = popK(t, 0.05, 4.8, 0.3); wl.position.set(st.W[0], fy, st.W[1]); wl.rotation.set(0, yaw, 0); wl.scale.setScalar(kH * wk); wl.visible = wk > 0.001; }
  const dir = em.prop('director', () => folk(DIRECTOR)), F = dir.userData.folk, pk = popK(t, 0, 4.75, 0.22);
  P(em, yaw, fy, DIRX, 0, DIRZ, dir.position); dir.visible = pk > 0.001; dir.scale.setScalar(Math.max(0.001, pk));
  const turnIn = bump(t, 0.25, 0.45, 1.62, 1.95); dir.rotation.set(0, yaw - 0.75 * turnIn, 0); F.stand();
  F.turn('spine', 0.22 * bump(t, 0.3, 0.45, 0.85, 1.0) + 0.12 * bump(t, 0.95, 1.1, 1.5, 1.65) + 0.28 * grab * (1 - up), 0, 0); F.done();
  const sigStart = P(em, yaw, fy, PAPER.x + 0.03, DK.h + 0.07, PAPER.z + SIG_Y, new THREE.Vector3());
  const shTop = KC.fk(em, 'uArmL', defs(r).uArmL.a, 0, bob, new THREE.Vector3()).add(_v.set(0, 0.075 * kH, 0)).addScaledVector(D(yaw, 1, 0, 0), 0.06 * kH);
  // the shirt: off the desk by its shoulders, turned up to hang between them, its back (ALFIE 10) to the cameras
  const shirt = em.prop('shirt', shirtModel), sk = popK(t, 0, 4.7, 0.25), th = -Math.PI / 2 * (1 - up);
  const SL = P(em, yaw, fy, lerp(SHIRT0.x, SHIRT1.x, up), lerp(DK.h + 0.033, SHIRT1.y, ss(up)) + 0.06 * Math.sin(Math.PI * up), lerp(SHIRT0.z, SHIRT1.z, up), new THREE.Vector3());
  shirt.position.copy(SL); shirt.quaternion.setFromAxisAngle(Y, yaw).multiply(_q.setFromAxisAngle(X, th)); shirt.scale.setScalar(kH * Math.max(0.001, sk)); shirt.visible = sk > 0.001;
  const shoulder = (sx, out) => out.set(sx * 0.19, -0.012, 0).multiplyScalar(kH).applyQuaternion(shirt.quaternion).add(SL);
  // the director's right hand: the line, his shoulder, the shirt's far shoulder; his left by his side
  const point = bump(t, 0.3, 0.45, 0.82, 0.95), pat = bump(t, 0.95, 1.12, 1.55, 1.7), hold2 = grab;
  if (point + pat + hold2 > 0.01) { const want = new THREE.Vector3(); let w = 0;
    if (point > 0.01) { want.addScaledVector(P(em, yaw, fy, 0.36, DK.h + 0.22, 0.3, _v2), point); w += point; }      // (an open hand to the contract: go on, then) if (pat > 0.01) { want.addScaledVector(shTop, pat); w += pat; }
    if (hold2 > 0.01) { const s2 = shoulder(1, _v2).add(_v3.set(0, 0.035 * kH, 0)).addScaledVector(D(yaw, 0.6, 0, -0.8), 0.07 * kH); want.addScaledVector(s2, hold2); w += hold2; }
    want.multiplyScalar(1 / Math.max(1e-6, w)); const rest = F.toWorld(F.at('handR')), k = Math.min(1, point + pat + hold2);
    F.reachArm('R', rest.lerp(want, k), [-0.6, -0.5, -0.4]);
    if (pat > 0.5 || hold2 > 0.5) F.aim('handR', toOwn(dir, D(yaw, hold2 > 0.5 ? 0 : -1, -0.8, hold2 > 0.5 ? 1 : 0.2)).toArray()); }
  F.lookAt(camLook > 0.5 ? P(em, yaw, fy, 0.3, 1.6, 3.2, _v4) : lookDir > 0.3 || lookUp > 0.3 ? KC.fk(em, 'head', defs(r).head.center, 0, bob, _v4) : sigStart, 0.85); F.done();
  // his left hand: the shirt's near shoulder; his right: a thumbs up to the cameras
  if (grab > 0) armMix(r, 'L', grab, () => { const g2 = KC.gripTo(em, 'L', shoulder(-1, _v2), [0.0, -0.032, -0.07], D(yaw, -0.25, -0.45 - 0.3 * (1 - up), 0.8).normalize(), D(yaw, 0.35, 0.8, -0.45 + 0.5 * (1 - up)).normalize(), D(yaw, 0.8, -0.5, -0.2).normalize(), 0, bob);
    if (grab > 0.5) { H.along.L = g2[0]; H.back.L = g2[1]; } });
  const thumb = bump(t, 2.55, 2.75, 4.0, 4.25);
  if (thumb > 0) armMix(r, 'R', thumb, () => { KC.armTo(em, 'R', P(em, yaw, fy, -0.2, 1.22, 0.3, _v2).add(_v3.set(0, bob - fy - 0.02, 0).multiplyScalar(0)), D(yaw, -0.8, -0.6, -0.2).normalize(), 0, bob); });
  if (thumb > 0.5) { H.along.R = [1, 0, 0]; H.back.R = [0, 0, 1]; }
  // the flashes
  const fl = em.prop('flashes', flashModel), fs = fl.children;
  for (let i = 0; i < fs.length; i++) { const f = fs[i]; let on = 0; for (let j = i; j < FLASH.length; j += fs.length) { const d = t - FLASH[j]; if (d > 0 && d < 0.09) on = 1 - d / 0.09; }
    f.visible = on > 0; if (on > 0) { const S2 = FLASH_AT[i]; P(em, yaw, fy, S2[0], S2[1], S2[2], f.position); f.scale.setScalar((0.16 + 0.12 * on) * kH); } }
  K.face(em, { jaw: t > 2.0 && t < 2.6 ? 0.85 : camLook > 0.5 ? 0.45 : 0.1, brow: lookUp > 0.5 ? 0.6 : camLook > 0.5 ? 0.5 : 0.1, blink: 0.05 });
  em.at(t, 0.3, 'a', () => em.say(' WHERE DO I SIGN?')); em.at(t, 1.6, 'b', () => em.say('', null, 'ting')); em.at(t, 2.0, 'c', () => em.say(' HERE WE GO! ', null, 'anthem'));
  em.at(t, 3.3, 'd', () => em.say('EIGHT-YEAR CONTRACT. I\'M 47 WHEN IT ENDS.'));
  return { hand: { L: grab > 0.5 ? 'grip' : 'open', R: thumb > 0.5 ? { thumb: 0, index: 1, middle: 1, ring: 1, pinky: 1 } : held && reach > 0.5 ? KC.CURL.pen : 'open' }, along: H.along, back: H.back, bob, full: true };
}

// ======================================================================= THE BACK PIECE
const HB = 0.68;      // (the tattoo bed's top: metres for a 1.68m body)
const BED = { l: 1.9, w: 0.66, z: 0.12 };
function bedModel() {
  const g = new THREE.Group(); g.name = 'af_bed'; const lea = std(0x141416, { rough: 0.38 }), chrome = std(0xd0d4da, { rough: 0.18, metal: 0.95 }), rub = std(0x111111, { rough: 0.8 });
  const pad = new THREE.Mesh(K.geo('af_bpad', () => { const s = new THREE.Shape(), W = BED.w / 2 - 0.02, L = BED.l / 2 - 0.02, r = 0.06;
    s.moveTo(-W + r, -L); s.lineTo(W - r, -L); s.quadraticCurveTo(W, -L, W, -L + r); s.lineTo(W, L - r); s.quadraticCurveTo(W, L, W - r, L); s.lineTo(-W + r, L); s.quadraticCurveTo(-W, L, -W, L - r); s.lineTo(-W, -L + r); s.quadraticCurveTo(-W, -L, -W + r, -L);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4, curveSegments: 6 }); e.rotateX(-Math.PI / 2); e.translate(0, HB - 0.09, 0); return e; }), lea);
  pad.castShadow = true; g.add(pad);
  const sheet = new THREE.Mesh(K.geo('af_bsheet', () => new THREE.PlaneGeometry(0.5, BED.l - 0.25).rotateX(-Math.PI / 2)), std(0xf3f3f0, { rough: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); sheet.position.set(0, HB + 0.002, 0.08); g.add(sheet);
  const roll = new THREE.Mesh(K.geo('af_broll', () => new THREE.CylinderGeometry(0.05, 0.05, 0.52, 18).rotateZ(Math.PI / 2)), std(0xf6f6f2, { rough: 0.95 })); roll.position.set(0, HB - 0.07, BED.l / 2 + 0.06); g.add(roll);
  const frame = new THREE.Mesh(K.geo('af_bframe', () => { const L = [];
    for (const sx of [-1, 1]) L.push(placed(new THREE.BoxGeometry(0.04, 0.05, BED.l - 0.2), sx * 0.24, HB - 0.13, 0));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.push(placed(new THREE.CylinderGeometry(0.022, 0.022, HB - 0.2, 10), x * 0.24, (HB - 0.2) / 2 + 0.07, z * 0.76));
    for (const sz of [-1, 1]) L.push(placed(new THREE.BoxGeometry(0.52, 0.035, 0.035), 0, 0.2, sz * 0.76));
    L.push(placed(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 8), 0, HB - 0.07, BED.l / 2 + 0.06, 0, 0, Math.PI / 2)); for (const sx of [-1, 1]) L.push(placed(new THREE.BoxGeometry(0.02, 0.08, 0.12), sx * 0.27, HB - 0.08, BED.l / 2 + 0.0)); return merge(L); }), chrome); g.add(frame);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const w = new THREE.Mesh(K.geo('af_bwheel', () => new THREE.CylinderGeometry(0.035, 0.035, 0.025, 16).rotateX(Math.PI / 2)), rub); w.position.set(x * 0.24, 0.035, z * 0.76); w.name = 'wheel'; g.add(w); }
  return g;
}
// the trolley: two steel shelves on wheels, the ink caps, the power supply (its cord to the machine), green soap, kitchen roll
function trolleyModel() {
  const g = new THREE.Group(); g.name = 'af_trolley'; const steel = std(0xc8ccd2, { rough: 0.25, metal: 0.9 });
  g.add(new THREE.Mesh(K.geo('af_trol', () => { const L = [placed(new THREE.BoxGeometry(0.46, 0.015, 0.34), 0, 0.82, 0), placed(new THREE.BoxGeometry(0.46, 0.015, 0.34), 0, 0.3, 0)];
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.push(placed(new THREE.CylinderGeometry(0.011, 0.011, 0.8, 8), x * 0.22, 0.43, z * 0.16)); return merge(L); }), steel));
  const ps = new THREE.Mesh(K.geo('af_psu', () => new THREE.BoxGeometry(0.14, 0.06, 0.12)), [std(0x18181a, { rough: 0.5 }), std(0x18181a, { rough: 0.5 }), std(0x18181a, { rough: 0.5 }), std(0x18181a, { rough: 0.5 }),
    std(0xffffff, { rough: 0.4, map: K.tex('af_psu', 128, 64, (c, w, h) => { c.fillStyle = '#18181a'; c.fillRect(0, 0, w, h); c.fillStyle = '#300'; c.fillRect(14, 12, 62, 30); c.fillStyle = '#ff3030'; c.font = '700 24px monospace'; c.fillText('8.5', 22, 37); c.fillStyle = '#888'; c.beginPath(); c.arc(100, 30, 12, 0, 7); c.fill(); }) }), std(0x18181a, { rough: 0.5 })]);
  ps.position.set(-0.1, 0.857, -0.05); ps.name = 'psu'; g.add(ps);
  const cols = [0x111111, 0xc0182a, 0x1d5fd0, 0x1e9e3a, 0xf0c020, 0x7a2fb0];
  for (let i = 0; i < cols.length; i++) { const cup = new THREE.Mesh(K.geo('af_cup', () => new THREE.CylinderGeometry(0.011, 0.009, 0.014, 12)), std(cols[i], { rough: 0.3 })); cup.position.set(0.04 + (i % 3) * 0.03, 0.835, 0.03 + Math.floor(i / 3) * 0.03); g.add(cup); }
  const soap = new THREE.Mesh(K.geo('af_soap', () => merge([placed(new THREE.CylinderGeometry(0.028, 0.03, 0.16, 14), 0, 0.08, 0), placed(new THREE.CylinderGeometry(0.008, 0.012, 0.04, 8), 0, 0.18, 0)])), std(0x3fae4a, { rough: 0.25, transparent: true, opacity: 0.85 })); soap.position.set(0.16, 0.83, -0.08); g.add(soap);
  const towel = new THREE.Mesh(K.geo('af_towel', () => new THREE.CylinderGeometry(0.055, 0.055, 0.22, 18)), std(0xf4f4f0, { rough: 0.95 })); towel.position.set(0, 0.42, 0); towel.rotation.z = Math.PI / 2; g.add(towel);
  return g;
}
// the machine: a rotary, its needle's tip at 0, the rest of it up +y (the grip, the motor, the cord's plug)
function gunModel() {
  const g = new THREE.Group(); g.name = 'af_gun';
  g.add(new THREE.Mesh(K.geo('af_gneedle', () => new THREE.CylinderGeometry(0.0005, 0.0005, 0.012, 6).translate(0, 0.006, 0)), std(0x9aa0a8, { rough: 0.2, metal: 0.9 })));
  g.add(new THREE.Mesh(K.geo('af_gcart', () => new THREE.CylinderGeometry(0.006, 0.0035, 0.034, 14).translate(0, 0.028, 0)), std(0xe0f0f6, { rough: 0.1, transparent: true, opacity: 0.55, depthWrite: false })));
  g.add(new THREE.Mesh(K.geo('af_ggrip', () => new THREE.CylinderGeometry(0.0115, 0.0105, 0.07, 18).translate(0, 0.08, 0)), std(0x161616, { rough: 0.55, metal: 0.3 })));
  g.add(new THREE.Mesh(K.geo('af_gbody', () => merge([placed(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 20), 0, 0.14, 0.004), placed(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 12), 0, 0.172, 0.004)])), std(0x8c1424, { rough: 0.3, metal: 0.7 })));
  return g;
}
const INKTEE = (g, w, h) => { g.fillStyle = '#d8d8d8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 30px Georgia, serif'; g.fillText('INK', w / 2, h * 0.3); g.font = '700 13px Arial, sans-serif'; g.fillText('& IRON', w / 2, h * 0.39);
  g.strokeStyle = '#d8d8d8'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 - 30, h * 0.2); g.quadraticCurveTo(w / 2 - 12, h * 0.13, w / 2, h * 0.2); g.quadraticCurveTo(w / 2 + 12, h * 0.13, w / 2 + 30, h * 0.2); g.stroke();
  g.font = '900 22px Georgia, serif'; g.fillText('INK & IRON', 0, h * 0.28); g.fillText('INK & IRON', w, h * 0.28); g.font = '700 11px Arial, sans-serif'; g.fillText('TATTOO STUDIO', 0, h * 0.36); g.fillText('TATTOO STUDIO', w, h * 0.36); };
const TATTOOIST = { kind: 'adult', h: 1.84, girth: 1.22, skin: 0xd6a582, hair: { style: 'buzz', color: 0x231a12 }, beard: 'full', top: { color: 0x151515, sleeves: 'short', print: INKTEE, printKey: 'af_inktee' },
  bottom: { color: 0x2c303a, kind: 'jeans' }, shoes: { color: 0x1a1a1a, sole: 0x3a3a3a }, hat: 'beanie', hatColor: 0x1d1d1d, hands: 'grip', eyes: 0x3a2a1a };
// his shirt off: his own skin where the shirt was, a layer cut from his own body (his shoulders, back and belly; it moves
// with every bone of him), the dragon's stencil across his back in purple transfer ink. It comes off over his head (wiped
// up from the hem) and goes back on at the end (down from the top)
const along3 = (p, J, E) => { const ex = E.x - J.x, ey = E.y - J.y, ez = E.z - J.z; return ((p.x - J.x) * ex + (p.y - J.y) * ey + (p.z - J.z) * ez) / (ex * ex + ey * ey + ez * ez); };
function backBox(rag) {
  const D2 = defs(rag), kH = rag.height / 1.68, bb = rag.paintBB, hem = bb ? bb.min + bb.h * 0.5 - 0.012 * kH : D2.uLegL.a.y - 0.06 * kH, neck = D2.head.a.y;
  return { kH, hem, neck, lo: hem + 0.075 * kH, hi: neck - 0.06 * kH, hw: 0.16 * kH };
}
const TAIL = [0.74, 0.1];      // (the dragon's tail's tip: u across his back as you look at it, v up)
// the dragon: its head up by his neck, wings out over his shoulder blades, its body down his spine in an S, the tail
// curling off to its tip (U, V: u, v to pixels; k: pixels for a 1.2mm line step)
function dragon(c, U, V, k) {
  c.strokeStyle = 'rgba(92,52,172,0.82)'; c.lineWidth = 2.4 * k; c.lineJoin = 'round'; c.lineCap = 'round';
  for (const o of [-1, 1]) { c.beginPath(); c.moveTo(U(0.4 + 0.035 * o), V(0.84)); c.bezierCurveTo(U(0.2 + 0.04 * o), V(0.66), U(0.78 + 0.04 * o), V(0.52), U(0.5 + 0.03 * o), V(0.34)); c.bezierCurveTo(U(0.3 + 0.02 * o), V(0.2), U(0.6), V(0.06), U(TAIL[0]), V(TAIL[1])); c.stroke(); }
  for (let i = 0; i < 13; i++) { const u = i / 13, x = U(0.4 - 0.18 * Math.sin(u * 3.1) + 0.12 * u), y = V(0.8 - 0.46 * u); c.beginPath(); c.moveTo(x - 5 * k, y); c.lineTo(x - 11 * k, y - 7 * k); c.lineTo(x - 1 * k, y - 3 * k); c.stroke(); }
  for (let i = 0; i < 9; i++) { const u = 0.12 + i * 0.09, x = U(0.42 - 0.12 * Math.sin(u * 3.1) + 0.12 * u), y = V(0.8 - 0.46 * u); c.beginPath(); c.arc(x, y, 3.2 * k, 0.2, Math.PI - 0.2); c.stroke(); }
  c.beginPath(); c.moveTo(U(0.4), V(0.84)); c.lineTo(U(0.3), V(0.93)); c.lineTo(U(0.17), V(0.95)); c.lineTo(U(0.21), V(0.9)); c.lineTo(U(0.32), V(0.88)); c.stroke();
  c.beginPath(); c.arc(U(0.31), V(0.915), 2.6 * k, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(U(0.35), V(0.93)); c.lineTo(U(0.45), V(0.99)); c.moveTo(U(0.37), V(0.91)); c.lineTo(U(0.49), V(0.96)); c.moveTo(U(0.19), V(0.94)); c.quadraticCurveTo(U(0.12), V(0.99), U(0.08), V(0.95)); c.stroke();
  for (const s of [-1, 1]) { const bx = U(0.5), by = V(0.64), tx = U(0.5 + 0.46 * s), ty = V(0.92); c.beginPath(); c.moveTo(bx, by); c.lineTo(tx, ty);
    for (let j = 1; j <= 4; j++) { const ex = U(0.5 + s * (0.46 - j * 0.09)), ey = V(0.68 - j * 0.035); c.quadraticCurveTo((tx + ex) / 2 + s * 4 * k, (ty + ey) / 2 + 14 * k, ex, ey); } c.stroke();
    for (let j = 1; j <= 3; j++) { c.beginPath(); c.moveTo(bx, by); c.lineTo(U(0.5 + s * (0.46 - j * 0.09)), V(0.68 - j * 0.035)); c.stroke(); } }
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(U(0.47 + 0.05 * s), V(0.5)); c.lineTo(U(0.47 + 0.13 * s), V(0.43)); c.lineTo(U(0.47 + 0.11 * s), V(0.4)); c.stroke(); }
  c.beginPath(); c.moveTo(U(TAIL[0]), V(TAIL[1])); c.lineTo(U(TAIL[0] + 0.07), V(TAIL[1] - 0.03)); c.lineTo(U(TAIL[0] + 0.02), V(TAIL[1] - 0.07)); c.closePath(); c.stroke();
}
function softDot(g, x, y, rx, ry, col, a) { g.save(); g.translate(x, y); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore(); }
function bareSpec(rag, col) {
  const B = backBox(rag), kH = B.kH, D2 = defs(rag), JL = D2.uArmL.a, EL = D2.uArmL.b, JR = D2.uArmR.a, ER = D2.uArmR.b;
  return {
    cut: (p, w) => { const arm = w.uArmL + w.uArmR, fore = w.lArmL + w.lArmR + (w.hand || 0), L = Math.sign(p.x) === Math.sign(JL.x);
      const sleeve = arm > 0.35 ? (0.5 - along3(p, L ? JL : JR, L ? EL : ER)) * 0.25 : 1;      // (over his short sleeves)
      const back = p.z < D2.head.a.z - 0.01 * kH;      // (his shirt's collar stands up at the back of his neck: over that too)
      return Math.min(p.y - B.hem, sleeve, B.neck + (back ? 0.075 : 0.03) * kH - p.y, (0.35 - fore) * 0.2, ((back ? 0.97 : 0.8) - w.head) * 0.2); },
    off: 0.005, seam: 'front', size: 1024, color: col, shininess: 10, specular: 0x1e1e1e, rim: false,
    paint: (g, P2) => { const m = P2.ppm, k = 0.0012 * m, Y = P2.y, BX = P2.backX, FX = P2.frontX, sh = '120,62,38';
      _seed = 21; for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '150,90,60' : '255,236,220'},${0.03 + rnd() * 0.04})`; g.fillRect(rnd() * P2.w, rnd() * P2.h, 1 + rnd() * 2, 1 + rnd() * 2); }
      // his back: the spine's groove, the shoulder blades, the dimples low down; the front: his chest, his belly button
      for (let y = B.neck - 0.05 * kH; y > B.hem + 0.03 * kH; y -= 0.004) softDot(g, BX(0), Y(y), 0.012 * kH * m, 0.008 * m, sh, 0.05);
      for (const s of [-1, 1]) { softDot(g, BX(s * 0.07 * kH), Y(B.neck - 0.14 * kH), 0.05 * kH * m, 0.07 * kH * m, '255,236,220', 0.12); softDot(g, BX(s * 0.1 * kH), Y(B.neck - 0.2 * kH), 0.035 * kH * m, 0.02 * kH * m, sh, 0.1);
        softDot(g, BX(s * 0.035 * kH), Y(B.hem + 0.07 * kH), 0.01 * kH * m, 0.012 * kH * m, sh, 0.18);
        softDot(g, FX(s * 0.075 * kH), Y(B.neck - 0.24 * kH), 0.075 * kH * m, 0.022 * kH * m, sh, 0.12); softDot(g, FX(s * 0.075 * kH), Y(B.neck - 0.17 * kH), 0.07 * kH * m, 0.06 * kH * m, '255,236,220', 0.1);
        softDot(g, FX(s * 0.095 * kH), Y(B.neck - 0.205 * kH), 0.011 * kH * m, 0.011 * kH * m, '140,72,62', 0.5); }
      softDot(g, FX(0), Y(B.neck - 0.17 * kH), 0.012 * kH * m, 0.07 * kH * m, sh, 0.07);
      softDot(g, FX(0), Y(B.hem + 0.1 * kH), 0.006 * kH * m, 0.009 * kH * m, '80,40,26', 0.75);
      // the stencil
      dragon(g, (u) => BX((u - 0.5) * 2 * B.hw), (v) => Y(B.lo + (B.hi - B.lo) * v), k); },
  };
}
// where on his back (the layer's own, bind pose) the tail's tip is, and where the tattooist's other hand goes
const MARKS = new WeakMap();
function backMarks(em, bare) {
  const G = bare.userData.G; let c = G && MARKS.get(G); if (c) return c;
  const r = em.c.rag, B = backBox(r), D2 = defs(r), kH = B.kH, fr = (s, y) => { const f = bare.userData.frame(s, y); return f ? { p: f.p.clone(), n: f.n.clone().normalize() } : { p: new THREE.Vector3(s, y, D2.chest.center.z - 0.11 * kH), n: new THREE.Vector3(0, 0, -1) }; };
  c = { tail: fr((TAIL[0] - 0.5) * 2 * B.hw, B.lo + (B.hi - B.lo) * TAIL[1]), handL: fr(-0.075 * kH, B.lo + (B.hi - B.lo) * 0.5), handR: fr(0.075 * kH, B.lo + (B.hi - B.lo) * 0.5) };
  if (G) MARKS.set(G, c); return c;
}
function inkMarkModel() {
  const m = new THREE.Mesh(K.geo('af_inkmark', () => { const g = new THREE.PlaneGeometry(0.013, 0.0024, 4, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - Math.abs(p.getX(i)) / 0.0065 * 0.6)); return g; }),
    K.mat.basic(0x14101c, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
  m.name = 'af_inkmark'; return m;
}
function tatPlan(room, x, z, yaw, fy, k) {
  const pt = pt2(x, z, yaw, k), free = (px, pz, hw, hl) => { const c = pt(px, pz); return !room || !anyHit(room, c[0], c[1], yaw, hl * k + MARGIN * 0.5, hw * k + MARGIN * 0.5, fy + 0.05, fy + 1.0 * k); };
  // the tattooist's side: his left if there's room, or his right; the bed rolls off the other way where there's room for it
  const side = free(0.85, 0.3, 0.3, 0.6) ? 1 : -1, roll = free(-side * 1.15, BED.z, BED.w / 2, BED.l / 2);
  return { side, roll };
}
const _bp = new THREE.Vector3(), _bn = new THREE.Vector3(), _bh = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
export function tattoo(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, yaw = r.yaw, fy = floorAt(r.root.x, r.root.z), st = plan(em, 'tat', tatPlan), side = st.side, touch = 2.6;
  // the shirt off over his head, back on at the end
  const off = ramp(t, 0.04, 0.3) * (1 - ramp(t, 4.4, 4.72)), pull = bump(t, 0.0, 0.08, 0.24, 0.36) + bump(t, 4.3, 4.42, 4.66, 4.8);
  const bare = em.prop('bare', () => K.garment(em, 'af_bare', bareSpec(r, '#' + em.skin().getHexString())));
  K.wear(em, bare, off); const bb = r.paintBB; if (bb) K.under(em, em.skin(), bb.min + bb.h * 0.5, bb.min + bb.h * 0.86, off);
  // a dive onto the bed, face down; up off it (OWWW), NOPE (arms crossed), rubbing the sore spot
  const lie = ramp(t, 0.4, 0.84) * (1 - ramp(t, touch + 0.02, touch + 0.32)), rise = ramp(t, 0.36, 0.64) * (1 - ramp(t, touch + 0.1, touch + 0.4));
  const hop = arc(t, 0.36, 0.88, 0.16 * kH) + arc(t, touch, touch + 0.46, 0.3 * kH), crouch = bump(t, 0.26, 0.34, 0.36, 0.44) + bump(t, 3.0, 3.06, 3.1, 3.25) * 0.6;
  const nope = ramp(t, 3.2, 3.4) * (1 - ramp(t, 3.85, 4.0)), rub = bump(t, 3.9, 4.06, 4.18, 4.32), flail = bump(t, touch, touch + 0.08, touch + 0.35, touch + 0.55);
  const tuck = bump(t, 0.36, 0.46, 0.56, 0.8), reach = bump(t, 0.36, 0.5, 0.62, 0.84);      // (knees up as he jumps, arms out ahead as he dives)
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    aimMix(r, 'uLeg' + S, [sx * 0.08, -1, 0.35 * crouch + 0.55 * tuck], [sx * 0.05, -1, -0.04], lie); aimMix(r, 'lLeg' + S, [sx * 0.06, -1, -0.5 * crouch - 1.2 * tuck], [sx * 0.04, -1, -0.07], lie);
    let ua = mix3([0.2, -1, 0.05], [0.3, 0.92, 0.15], pull), la = mix3([0.15, -1, 0.15], [-0.45, 0.85, 0.2], pull);
    ua = mix3(ua, [0.3, 0.05, 0.95], reach); la = mix3(la, [0.22, 0.15, 0.96], reach);
    ua = mix3(mix3(ua, [0.85, 0.5, 0.1], flail), [0.3, -0.2, 0.9], nope); la = mix3(mix3(la, [0.6, 0.8, 0.1], flail), [-0.8, 0.1, 0.6], nope);
    em.standArms(S, sx, mix3(ua, [0.72, 0.62, 0.32], lie), mix3(la, [-0.85, 0.32, 0.3], lie)); }
  if (r.footPose && !em.warm) for (const S of ['L', 'R']) { const fp = r.footPose['lLeg' + S]; if (fp) fp.q.setFromAxisAngle(X, 1.2 * lie); }
  Pz.pelvis.identity(); Pz.chest.setFromAxisAngle(X, 0.08 * crouch - 0.12 * pull);
  Pz.head.setFromAxisAngle(Y, (side * 1.05 * lie) + Math.sin(t * 17) * 0.45 * nope).multiply(_q.setFromAxisAngle(X, -0.12 * lie - 0.2 * flail + 0.15 * pull));
  over(r, lie * Math.PI / 2);
  const bob = lift(em, HB * kH * rise + hop);
  if (rub > 0) armMix(r, 'R', rub, () => KC.armTo(em, 'R', KC.fk(em, 'uArmL', defs(r).uArmL.a, 0, bob, _v2).add(D(yaw, -0.02 * kH, 0.0, -0.09 * kH, _v3)), D(yaw, -0.6, 0.7, 0.4).normalize(), 0, bob));
  K.face(em, { jaw: t > touch && t < touch + 0.9 ? 1.0 : nope > 0.5 ? 0.45 : t > 1.2 && t < touch ? 0.0 : 0.2, brow: t > touch ? 1.0 : t > 1.2 ? -0.5 : 0.3, blink: t > 1.6 && t < touch ? 0.9 : 0.05 });
  // the bed: rolled in under him while he's in the air, rolled off from under him as he jumps off (where there's room
  // for it beside him; or it pops up under him, and goes)
  const bed = em.prop('bed', bedModel), rollK = st.roll ? 1 - ramp(t, 0.46, 0.72) + ramp(t, touch + 0.02, touch + 0.5) : 0, bk = st.roll ? popK(t, 0, 4.8, 0.22) : popK(t, 0.5, touch + 0.22, 0.2);
  P(em, yaw, fy, -side * 1.15 * rollK, 0, BED.z, bed.position); bed.rotation.set(0, yaw, 0); bed.scale.setScalar(kH * Math.max(0.001, bk)); bed.visible = bk > 0.001;
  for (const w of bed.children) if (w.name === 'wheel') w.rotation.z = side * rollK * 1.15 / 0.035;
  const trol = em.prop('trolley', trolleyModel), tk = popK(t, 0, 4.8, 0.25); P(em, yaw, fy, side * 0.74, 0, 0.86, trol.position); trol.rotation.set(0, yaw + side * 0.25, 0); trol.scale.setScalar(kH * Math.max(0.001, tk)); trol.visible = tk > 0.001;
  // the tattooist: beside the bed; leans in, a hand flat on his back, the needle down onto the tail's tip; jumps back
  const tt = em.prop('tattooist', () => folk(TATTOOIST)), F = tt.userData.folk, pk = popK(t, 0, 4.75, 0.22), jump = ramp(t, touch + 0.02, touch + 0.22), TZ = 0.12;
  P(em, yaw, fy, side * (0.74 + 0.28 * jump), 0, TZ, tt.position); tt.rotation.set(0, yaw - side * Math.PI / 2, 0); tt.visible = pk > 0.001; tt.scale.setScalar(Math.max(0.001, pk));
  poof(em, 'af_tpuff', P(em, yaw, fy, side * 0.74, 0.9, TZ, _v4), t, 0, 4.75);
  const lean = ramp(t, 0.8, 1.3) * (1 - jump), startle = bump(t, touch + 0.02, touch + 0.14, 3.4, 3.8); F.stand(); F.turn('spine', 0.42 * lean - 0.15 * startle, 0, 0); F.turn('chest', 0.12 * lean, 0, 0); F.done();
  const gun = em.prop('gun', gunModel), M = em.warm ? null : backMarks(em, bare);
  const tip = M ? KC.fk(em, 'chest', _v.copy(M.tail.p).addScaledVector(M.tail.n, 0.001 * kH), 0, bob, _bp) : P(em, yaw, fy, 0, 1, 0, _bp);
  const up2 = M ? KC.fk(em, 'chest', _v.copy(M.tail.p).addScaledVector(M.tail.n, 0.1 * kH), 0, bob, _bn).sub(tip).normalize() : _bn.set(0, 1, 0);
  const gap = (0.11 - 0.11 * ramp(t, 1.25, 2.55)) * kH * (1 - jump) + 0.25 * kH * jump, buzz = t > 1.2 && t < touch + 0.1 ? Math.sin(t * 190) * 0.0012 * kH : 0;
  const ax = _v3.copy(up2).multiplyScalar(0.75).addScaledVector(D(yaw, side, 0, 0), 0.6).normalize();
  const needle = _v4.copy(tip).addScaledVector(up2, gap + buzz);
  if (jump > 0) needle.lerp(F.toWorld(new THREE.Vector3(-0.28, 1.6, 0.25)), jump);
  gun.position.copy(needle); gun.quaternion.setFromUnitVectors(Y, ax); gun.scale.setScalar(kH); gun.visible = pk > 0.001; gun.updateMatrixWorld(true);
  // (his right hand round its grip; his left hand flat on Alfie's back by it, the fingers to his head)
  const grip = gun.localToWorld(_v.set(0, 0.085, 0)), hd = ax.clone().negate(), hl = F.len.hand;
  F.reachArm('R', grip.clone().addScaledVector(hd, -hl * 0.42), [-0.7, -0.4, -0.3]); F.aim('handR', toOwn(tt, hd).toArray());
  const flat = bump(t, 1.0, 1.25, touch, touch + 0.06), MH = M && (side > 0 ? M.handL : M.handR);
  if (flat > 0 && MH) { const hp = KC.fk(em, 'chest', _v.copy(MH.p).addScaledVector(MH.n, 0.024 * kH), 0, bob, _bh), fd = D(yaw, 0, 0, 1); const rest = F.toWorld(F.at('handL'));
    F.reachArm('L', rest.lerp(hp.addScaledVector(fd, -hl * 0.45), flat), [0.7, -0.4, -0.3]); if (flat > 0.5) F.aim('handL', toOwn(tt, fd.clone().addScaledVector(up2, -0.25).normalize()).toArray()); }
  if (startle > 0) for (const [S, sx] of [['L', 1], ['R', -1]]) { F.aim('arm' + S, mix3([sx * 0.1, -1, 0.05], [sx * 0.6, 0.6, 0.3], startle)); F.aim('fore' + S, mix3([sx * 0.05, -1, 0.15], [sx * 0.2, 1, 0.2], startle)); }
  F.lookAt(t > touch ? KC.fk(em, 'head', defs(r).head.center, 0, bob, _v2) : tip, 0.85); F.done();
  if (startle > 0.3) { gun.position.copy(F.palm('R', _v2)); gun.updateMatrixWorld(true); }
  // the line he got: one stroke at the tail's tip (on his skin: it moves with him)
  const mark = em.prop('inkmark', inkMarkModel); mark.visible = !!M && t > touch - 0.01 && off > 0.6;
  if (M && mark.visible) { K.pin(em, mark, 'chest', _v.copy(M.tail.p).addScaledVector(M.tail.n, 0.0012 * kH), _q.setFromUnitVectors(Z, M.tail.n).multiply(_q2.setFromAxisAngle(Z, 0.6))); mark.scale.setScalar(kH); }
  // the cord from the machine to the power supply (once everything's where it's drawn)
  const cord = em.prop('cord', () => K.cord({ r: 0.0028, color: 0x111111 })); cord.visible = gun.visible && tk > 0.001;
  if (cord.visible) KC.late(em, () => { gun.updateMatrixWorld(true); trol.updateMatrixWorld(true); const psu = trol.getObjectByName('psu'); cord.userData.set(gun.localToWorld(_v.set(0, 0.18, 0.004)), psu.localToWorld(_v2.set(0.07, 0, 0)), 0.25 * kH); });
  em.at(t, 0.2, 'a', () => em.say('THE BACK PIECE. A DRAGON. THE WHOLE BACK.')); em.at(t, 1.2, 'b', () => em.say('*BZZZZZZZZ*', null, 'buzz')); em.at(t, touch, 'c', () => em.say('OWWWWW!!', null, 'slap'));
  em.at(t, 3.4, 'd', () => em.say('TOO PAINFUL. NOPE. NOPE NOPE NOPE.', null, 'boing'));
  return { hand: { L: lie > 0.5 || flail > 0.5 ? 'open' : nope > 0.5 ? 'fist' : 'open', R: rub > 0.5 ? 'palm' : lie > 0.5 ? 'open' : nope > 0.5 ? 'fist' : 'open' }, bob, full: true };
}
