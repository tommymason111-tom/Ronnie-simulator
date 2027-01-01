// RONNIE'S EMOTES (group A): js/emotes.js hands each its turn (drum(em, t) ...). Built with js/emotekit/common.js.
//
// BELLY DRUM (4.4s): feet planted wide, leant back with his belly out, both palms landing flat on the front of it (the
// spots found on his own body, so they land on it, never in it), his belly wobbling with each one: BOM . BOM .
// BOM-BOM-BOM, a groove, a drum roll that builds, both hands together for the big finish and a TA-DAA.
// MANGO LOCO (4.6s): a 500ml Monster Mango Loco at its real size (its can shape, the ring-pull, its print) out of his
// pocket, a flick of the ring-pull (the hiss), necked in one go (head back, the can tipped up as it empties, gulp by
// gulp), AHHH, crushed in his fist, a burp, lobbed over his shoulder (it clanks down behind him)... MANGO LOCO MODE.
// FRIDGE RAID (5.5s): a fridge-freezer on his right, facing him: he turns right round to it, feet and all, yanks the door (hung on
// the far side: it swings open to his right, the light coming on; glass shelves, the door's bottles), a cold drumstick,
// a slice of cake and a wedge of cheese one after the other into him (a look round to see who's watching), the milk necked
// from the bottle, IS THERE MORE?, the door pushed shut.
// STUTTERING ATTACK (9.7s): squared up, a finger out at Tommy (OI! TOMMY!), he starts the roast and sticks on the B, jabbing it
// out, a red letter B bursting off his lips for every one; HANG ON, a breath; again, his fist in his palm for each, more and
// more worked up; what comes out is BURGER!; a wave of the hand, and now he's hungry. The beats are his own voice's.
import * as THREE from 'three';
import * as K from './common.js';
import { anyHit } from './space.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const FONT = '"Arial Black", "Arial Bold", Arial, sans-serif';
const lam = (c, o) => K.mat.lam(c, o), phong = (c, o) => K.mat.phong(c, o);
const plane = (w, h) => K.geo('pl|' + w + '|' + h, () => new THREE.PlaneGeometry(w, h));
const mesh = (g, m) => new THREE.Mesh(g, m), mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// ---- on his body: a spot on the front of him (bind pose) where it is this frame, between his hips and chest; his lips
function bodyAt(em, p, bob, out) { const a = K.onPart(em, 'pelvis', p, bob, _c), b = K.onPart(em, 'chest', p, bob, _d); return out.copy(a).lerp(b, 0.5); }
function lipsBind(r) { const L = r._rnLips || (r._rnLips = K.nose(r).p.clone().add(new THREE.Vector3(0, -0.042 * r.height / 1.8, -0.012))); return L; }
const lipsFK = (em, bob, out) => K.onPart(em, 'head', lipsBind(em.c.rag), bob, out);
function lipsNow(r, out) { const h = r.parts.head, b = h.body; return out.copy(lipsBind(r)).sub(h.def.center).applyQuaternion(_q2.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)).add(_d.set(b.position.x, b.position.y, b.position.z)); }
// a held thing's end (its own frame) brought to his lips: aimed for from where the arm would put it, then put right each
// frame by how far it landed from them (it settles in a few frames); c: this go's correction (em.marks)
const ENDS = new WeakMap();
function toLips(em, c, obj, end, k) {
  if (em.warm || k <= 0.001) return; const r = em.c.rag, e = ENDS.get(c) || new THREE.Vector3(); ENDS.set(c, e.copy(end));      // (its own copy: used in the late step)
  K.late(em, () => { obj.updateWorldMatrix(true, false); const p = obj.localToWorld(_a.copy(e)), m = lipsNow(r, _b); c.addScaledVector(m.sub(p), 0.7 * k); if (c.length() > 0.32) c.setLength(0.32); });
}
const state = (em, key) => (em.marks[key] || (em.marks[key] = {}));

// ===================================================================== BELLY DRUM
// each hit: [time, hand (L, R, or B: both), how big]; the roll (both hands in turn, quick and light); the big finish
const HITS = (() => { const h = [[0.55, 'L', 1], [0.85, 'R', 1], [1.15, 'L', 0.8], [1.3, 'R', 0.8], [1.45, 'L', 1], [1.75, 'R', 0.7], [1.9, 'L', 0.7], [2.05, 'R', 1], [2.3, 'L', 0.7], [2.45, 'R', 0.8]];
  for (let i = 0; i < 18; i++) h.push([2.72 + i * 0.062, i % 2 ? 'L' : 'R', 0.3]);
  h.push([3.84, 'B', 1.4]); return h; })();
const HAND_HITS = { L: HITS.filter(h => h[1] !== 'R'), R: HITS.filter(h => h[1] !== 'L') };
// how far the hand's off his belly: up off it after a hit, the slowest at the top, quickest as it lands
function lift(S, t) {
  const H = HAND_HITS[S]; let j = -1; while (j + 1 < H.length && H[j + 1][0] <= t) j++;
  const a = j >= 0 ? H[j][0] : 0.15, n = H[j + 1], b = n ? n[0] : a + 0.8, gap = b - a, u = Math.min(1, Math.max(0, (t - a) / gap));
  const A = Math.min(0.16, 0.3 * gap) * (n ? Math.max(0.55, Math.min(1.2, n[2])) : 1);
  return A * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.3)), 0.85);
}
export function drum(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm;
  const set = ramp(t, 0.05, 0.42), tada = ramp(t, 3.95, 4.18), on = set * (1 - tada), roll = bump(t, 2.66, 2.74, 3.78, 3.86);
  // the wobble: every hit sets his belly going, the big ones more (the latest few counted)
  let wob = 0, pulse = 0; for (const [ht, , sz] of HITS) { const d = t - ht; if (d < 0 || d > 0.7) continue; wob += sz * Math.exp(-6.5 * d) * Math.sin(Math.PI * 2 * 6.5 * d); pulse = Math.max(pulse, sz * Math.exp(-11 * d)); }
  // ---- his body: feet planted wide, knees soft, leant back with the belly pushed out; nodding along, eyes shut in the groove
  em.legsStand(0.09 + 0.09 * set, 0.16 * set + 0.12 * pulse * on);
  P.pelvis.setFromAxisAngle(X, -0.06 * set).multiply(_q.setFromAxisAngle(Z, 0.04 * Math.sin(t * 7.3) * on));
  P.chest.setFromAxisAngle(X, (-0.22 - 0.06 * pulse) * set + 0.1 * tada).multiply(_q.setFromAxisAngle(Z, -0.07 * Math.sin(t * 7.3) * on + 0.05 * roll * Math.sin(t * 29)));
  P.head.setFromAxisAngle(X, (0.3 + 0.16 * pulse - 0.08 * roll) * on - 0.2 * tada).multiply(_q.setFromAxisAngle(Z, (0.09 * Math.sin(t * 7.3 + 0.6) + 0.07 * roll * Math.sin(t * 31)) * on));
  K.face(em, { jaw: Math.max(0.32 * pulse * on, 0.42 * tada, 0.15 * roll), blink: 0.55 * on * (1 - roll * 0.6), brow: 0.25 * roll + 0.5 * tada });
  // ---- his hands: flat on his belly at each hit (a spot each side of his belly button: found on his own body), lifted between
  const b = (-0.012 * set - 0.022 * pulse * on) * kH;
  if (!warm) {
    const yB = r.parts.uLegL.def.a.y + 0.17 * kH;
    for (const [S, sx] of [['L', 1], ['R', -1]]) {
      const B = K.surface(r, sx * 0.085 * kH, yB, 0.03 * kH), p = bodyAt(em, B.p, b, _a), q = K.fk(em, 'pelvis', b).q, n = _b.copy(B.n).applyQuaternion(q);
      const h = lift(S, t), at = p.addScaledVector(n, 0.024 * kH + h * kH).addScaledVector(Y, 0.35 * h * kH);
      em.standArms(S, sx, [0.25, -0.85, 0.35], [0.0, -0.75, 0.6]);
      if (tada > 0) em.standArms(S, sx, mixv([0.25, -0.85, 0.35], [0.85, 0.1, 0.3], tada), mixv([0.0, -0.75, 0.6], [0.85, 0.45, 0.25], tada));
      K.reach(em, S, at, 0.075, on, [0.9, 0.5], b);
    }
  }
  // ---- the beats: a drum on every hit (the roll its own: it builds, then the finish lands with the last hit)
  HITS.forEach(([ht, , sz], i) => { if (sz >= 0.5 && ht < 3.8) em.at(t, ht, 'h' + i, () => em.say(i === 0 ? 'BOM' : i === 2 ? 'BOM BOM BOM!' : '', null, 'drum')); });
  em.at(t, 2.68, 'roll', () => em.say('', null, 'drumroll'));
  em.at(t, 3.9, 'tada', () => em.say('\uE06E TA-DAAA!'));
  const nB = K.surface(r, 0.085 * kH, r.parts.uLegL.def.a.y + 0.17 * kH, 0.03 * kH).n, back = [n3(nB.x), n3(nB.y), n3(nB.z)];
  return { hand: { L: tada > 0.5 ? 'open' : 'palm', R: tada > 0.5 ? 'open' : 'palm' }, back: tada > 0.5 ? undefined : { L: back, R: [-back[0], back[1], back[2]] },
    along: tada > 0.5 ? undefined : { L: [-0.85, -0.3, 0.1], R: [0.85, -0.3, 0.1] }, bob: b, stretch: [1 - 0.006 * wob, 1 + 0.018 * wob] };
}
const n3 = (v) => Math.round(v * 1000) / 1000;

// ===================================================================== MANGO LOCO
// the can: 500ml, 168mm tall and 66mm across, necked in to its lid; the print round its body, aluminium top and bottom;
// its middle (where his hand goes round it) at its origin, so crushing it squashes it into his fist
const CAN = { H: 0.168, R: 0.033, y0: 0.014, y1: 0.15, mid: 0.077 };
function sugarSkull(g, cx, cy, s) {      // (the Day of the Dead skull on the can: a flower on its brow, flowers round its eyes)
  const petals = (x, y, r, n, c, c2) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.62, r * 0.42, a, 0, Math.PI * 2); g.fill(); } g.fillStyle = c2; g.beginPath(); g.arc(x, y, r * 0.55, 0, Math.PI * 2); g.fill(); };
  g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(cx, cy, 50 * s, 46 * s, 0, 0, Math.PI * 2); g.fill(); K.rrect(g, cx - 31 * s, cy + 22 * s, 62 * s, 36 * s, 12 * s); g.fill();
  for (const sx of [-1, 1]) { petals(cx + sx * 21 * s, cy + 4 * s, 13 * s, 8, sx < 0 ? '#ff4fa3' : '#ff8a1e', '#111'); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(cx + sx * 21 * s, cy + 4 * s, 3 * s, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#21b5c9'; g.lineWidth = 3 * s; g.beginPath(); g.arc(cx + sx * 36 * s, cy + 26 * s, 6 * s, 0, Math.PI * 1.6); g.stroke(); }
  petals(cx, cy - 30 * s, 9 * s, 7, '#ff8a1e', '#ffd23a'); petals(cx - 18 * s, cy - 24 * s, 6 * s, 6, '#ff4fa3', '#fffaf0'); petals(cx + 18 * s, cy - 24 * s, 6 * s, 6, '#a3e635', '#fffaf0');
  g.fillStyle = '#111'; g.beginPath(); g.moveTo(cx, cy + 25 * s); g.lineTo(cx - 6 * s, cy + 15 * s); g.arc(cx - 3 * s, cy + 15 * s, 3 * s, Math.PI, 0); g.arc(cx + 3 * s, cy + 15 * s, 3 * s, Math.PI, 0); g.closePath(); g.fill();
  g.lineWidth = 1.6 * s; g.strokeStyle = '#111'; g.beginPath(); g.moveTo(cx - 24 * s, cy + 42 * s); g.lineTo(cx + 24 * s, cy + 42 * s); g.stroke();
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(cx + i * 7 * s, cy + 34 * s); g.lineTo(cx + i * 7 * s, cy + 50 * s); g.stroke(); }
}
const canTex = () => K.tex('rn-loco', 512, 336, (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#3cc6e6'); bg.addColorStop(0.55, '#1a9fd0'); bg.addColorStop(1, '#0c6fa6'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const x = K.rnd(i) * w, y = K.rnd(i + 99) * h, r = 4 + K.rnd(i + 7) * 9; g.fillStyle = ['rgba(255,79,163,0.5)', 'rgba(255,138,30,0.5)', 'rgba(255,210,58,0.5)', 'rgba(163,230,53,0.45)'][i % 4];
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.45, 0, Math.PI * 2); g.fill(); } }
  for (const cx of [w * 0.25, w * 0.75]) {
    // the claw, JUICE MONSTER, the skull, then MANGO LOCO big
    g.strokeStyle = '#8be04e'; g.lineWidth = 7; g.lineCap = 'round'; for (const dx of [-14, 0, 14]) { g.beginPath(); g.moveTo(cx + dx - 3, 14); g.lineTo(cx + dx + 2, 30); g.lineTo(cx + dx - 2, 38); g.lineTo(cx + dx + 3, 54); g.stroke(); }
    g.font = '900 22px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('JUICE MONSTER', cx, 72);
    sugarSkull(g, cx, 134, 0.95);
    for (const [txt, y, sz] of [['MANGO', 222, 58], ['LOCO', 278, 66]]) { g.font = '900 ' + sz + 'px ' + FONT; g.lineWidth = 9; g.strokeStyle = '#0b3d66'; g.lineJoin = 'round'; g.strokeText(txt, cx, y, 236);
      const tg = g.createLinearGradient(0, y - sz / 2, 0, y + sz / 2); tg.addColorStop(0, '#ffe14a'); tg.addColorStop(1, '#ff7a1a'); g.fillStyle = tg; g.fillText(txt, cx, y, 236); }
  }
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = '700 11px Arial'; g.textAlign = 'center'; g.fillText('500ml', w * 0.5, h - 12); g.fillText('500ml', 18, h - 12);
});
const lidTex = () => K.tex('rn-lid', 128, 128, (g, w) => { const c = w / 2; g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, w, w); g.strokeStyle = '#9da1a7'; g.lineWidth = 3;
  for (const r of [60, 50]) { g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke(); }
  g.lineWidth = 2; g.beginPath(); g.moveTo(c - 13, c + 20); g.quadraticCurveTo(c, c + 52, c + 13, c + 20); g.quadraticCurveTo(c, c + 12, c - 13, c + 20); g.stroke();      // (the score round the opening)
  g.fillStyle = '#8f939a'; g.beginPath(); g.arc(c, c, 6, 0, Math.PI * 2); g.fill(); });
const canGeo = () => K.bake('rn-can', () => { const lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y - CAN.mid)), n);
  return [[new THREE.CylinderGeometry(CAN.R, CAN.R, CAN.y1 - CAN.y0, 40, 1, true).translate(0, (CAN.y0 + CAN.y1) / 2 - CAN.mid, 0), 0],
    [lathe([[0.0001, 0.0062], [0.02, 0.0024], [0.0262, 0.0], [0.0302, 0.0022], [0.0327, 0.008], [CAN.R, CAN.y0]]), 1],
    [lathe([[CAN.R, CAN.y1], [0.0319, 0.1558], [0.0298, 0.1612], [0.0288, 0.165], [0.0293, 0.1674], [0.0288, CAN.H], [0.0279, 0.1673], [0.0276, 0.1655]]), 1],
    [new THREE.CircleGeometry(0.0277, 32).rotateX(-Math.PI / 2).translate(0, 0.1655 - CAN.mid, 0), 2]]; });
const tabGeo = () => K.geo('rn-tab', () => { const s = new THREE.Shape(); s.absellipse(0, -0.006, 0.0068, 0.0105, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path(); hole.absellipse(0, -0.0105, 0.0042, 0.0048, 0, Math.PI * 2, true, 0); s.holes.push(hole);
  return new THREE.ExtrudeGeometry(s, { depth: 0.0007, bevelEnabled: false, curveSegments: 10 }).rotateX(Math.PI / 2).translate(0, 0.0007, 0); });
const holeGeo = () => K.geo('rn-hole', () => { const s = new THREE.Shape(); s.moveTo(-0.0055, -0.0045); s.quadraticCurveTo(0, -0.0015, 0.0055, -0.0045); s.quadraticCurveTo(0, -0.019, -0.0055, -0.0045); return new THREE.ShapeGeometry(s, 6).rotateX(-Math.PI / 2); });      // (towards +z, facing up)
export function locoCan() {
  const g = new THREE.Group(); g.name = 'mango';
  const alu = phong(0xc4c8ce, { shininess: 90, specular: 0x9a9a9a });
  g.add(mesh(canGeo(), [phong(0xffffff, { map: canTex(), shininess: 70, specular: 0x555555 }), alu, phong(0xffffff, { map: lidTex(), shininess: 90, specular: 0x8a8a8a })]));
  const top = 0.1656 - CAN.mid, hole = mesh(holeGeo(), K.mat.basic(0x0d0d0d)); hole.position.set(0, top + 0.0002, 0.006); hole.name = 'hole'; hole.visible = false; g.add(hole);
  const tab = new THREE.Group(); tab.name = 'tab'; tab.position.set(0, top + 0.0001, 0.003); tab.add(mesh(tabGeo(), alu)); g.add(tab);
  return g;
}
export function loco(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm;
  const can = em.prop('mango', locoCan), mist = K.puff(em, 'mist', 7);
  const M = warm ? {} : state(em, 'loco'), c = M.c || (M.c = new THREE.Vector3());
  // ---- the beats
  const out = ramp(t, 0.05, 0.3), upC = ramp(t, 0.3, 0.62), flick = bump(t, 0.55, 0.76, 0.9, 1.1), chug = ramp(t, 1.05, 1.4) * (1 - ramp(t, 2.5, 2.75));
  const drained = ramp(t, 1.3, 2.5), wipe = bump(t, 2.62, 2.75, 2.85, 3.0), crush = ramp(t, 2.86, 2.98), burp = bump(t, 3.02, 3.08, 3.22, 3.36);
  const wind = ramp(t, 3.18, 3.36), REL = 3.42, mode = ramp(t, 3.4, 3.62), hip = ramp(t, 1.0, 1.3) * (1 - ramp(t, 2.58, 2.7));
  const shown = t > 0.26, held = shown && t < REL, fwd = K.fwdOf(r), jit = mode * (Math.sin(t * 61) * 0.6 + Math.sin(t * 47 + 1) * 0.4);
  // ---- his body: stood easy; head back as it goes down; a burp; then MANGO LOCO MODE, shaking with it and bouncing on his toes
  em.legsStand(0.1 + 0.03 * mode, 0.06 * mode); const hop = mode * Math.abs(Math.sin(t * 13)) * 0.025 * kH;
  P.pelvis.setFromAxisAngle(Z, 0.03 * jit);
  P.chest.setFromAxisAngle(X, -0.12 * chug + 0.05 * crush * (1 - mode) - 0.1 * burp - 0.08 * mode + 0.04 * jit).multiply(_q.setFromAxisAngle(Z, 0.05 * jit));
  P.head.setFromAxisAngle(X, -(0.22 + 0.5 * drained) * chug + 0.16 * flick + 0.1 * burp - 0.15 * mode + 0.06 * jit).multiply(_q.setFromAxisAngle(Y, 0.06 * jit)).multiply(_q2.setFromAxisAngle(Z, 0.05 * Math.sin(t * 9) * mode));
  K.face(em, { jaw: Math.max(0.12 * chug, 0.45 * burp, 0.3 * mode, 0.3 * bump(t, 2.58, 2.64, 2.72, 2.85)), blink: 0.8 * chug + 0.3 * crush * (1 - mode), brow: 0.8 * mode + 0.3 * flick - 0.3 * burp });
  // ---- the can: tipped to his lips and further up as it empties (from upright to 150 degrees); upright otherwise
  const tilt = (1.25 + 1.37 * drained) * chug, axis = new THREE.Vector3(0, Math.cos(tilt), 0).addScaledVector(fwd, -Math.sin(tilt));
  if (!warm) {
    const lips = lipsFK(em, -hop, new THREE.Vector3());
    const pocket = K.onFloor(em, -0.2, 0.93, 0.04), chest = K.onFloor(em, -0.07, 1.2, 0.3), drink = lips.clone().addScaledVector(axis, -0.095 * kH).add(c);
    const over = K.onFloor(em, -0.27, 1.78, -0.12), R = pocket.clone().lerp(chest, upC).lerp(drink, chug).lerp(over, wind);
    em.standArms('R', -1, mode > 0 ? [0.35, 0.95, 0.1] : [0.2, -1, 0.1], mode > 0 ? [0.25, 0.97, 0] : [0.1, -1, 0.2]);
    if (t < REL + 0.05) K.reach(em, 'R', R, 0.075, out * (1 - ramp(t, REL, REL + 0.05)), chug > 0.5 ? [0.85, -0.1] : [0.7, 0.4], -hop);
    // the other hand: a finger under the ring-pull; on his hip while he necks it; the back of it across his mouth; then up
    em.standArms('L', 1, mode > 0 ? [0.35 + 0.05 * jit, 0.95, 0.1] : [0.2, -1, 0.05], mode > 0 ? [0.25, 0.97, 0] : [0.12, -1, 0.15]);
    can.updateWorldMatrix(true, false); const ring = can.localToWorld(_a.set(0, 0.1 - 0.025 * flick, -0.012));
    K.reach(em, 'L', ring, 0.02, flick, [0.6, 0.6], -hop);
    K.reach(em, 'L', K.onFloor(em, 0.25, 1.02, -0.03), 0.075, hip, [1, -0.4], -hop);
    K.reach(em, 'L', lips.clone().addScaledVector(fwd, 0.05 * kH).addScaledVector(K.leftOf(r, _b), 0.04 * kH * Math.sin((t - 2.7) * 9)), 0.07, wipe, [0.6, 0.5], -hop);
  }
  // ---- held, the ring-pull flicked up (and the hole there), squashed in his fist, let go over his shoulder; it lands behind him
  can.visible = shown;
  const tab = can.getObjectByName('tab'), hole = can.getObjectByName('hole'); tab.rotation.x = t < 0.84 ? 0 : t < 0.9 ? 1.25 * ramp(t, 0.84, 0.88) : 1.25 - 0.85 * ramp(t, 0.9, 1.05); hole.visible = t > 0.86;
  can.scale.set(1 + 0.12 * crush, 1 - 0.55 * crush, 1 - 0.1 * crush);
  if (!warm) {
    if (held) { M.inHand = K.hold(em, 'R', can, 'can', { key: 'can#loco', aim: { at: K.endAt(em, 'lArmR', 'b', -hop, _b).addScaledVector(chug > 0.02 ? axis : Y, 1), axis: '+y' } }); toLips(em, c, can, _d.set(0, CAN.H - CAN.mid, 0.022), crush < 0.01 ? chug : 0); }
    else if (shown) {
      if (!M.rel) { K.letGo(em, 'R'); if (can.parent !== em.scene) em.scene.attach(can); M.rel = { t, p: can.position.clone(), q: can.quaternion.clone() }; }
      const a = Math.min(1, (t - M.rel.t) / 0.45), to = K.onFloor(em, -0.42, 0.03, -1.15, _b);
      can.position.lerpVectors(M.rel.p, to, a).y += 0.55 * kH * 4 * a * (1 - a);
      can.quaternion.copy(M.rel.q).slerp(_q.setFromAxisAngle(Y, r.yaw + 0.6).multiply(_q2.setFromAxisAngle(Z, Math.PI / 2)), ss(a)).multiply(_q2.setFromAxisAngle(X, 7 * (1 - a) * a));
    }
    if (t > 0.84 && t < 1.4) { can.updateWorldMatrix(true, false); K.puffAt(mist, can.localToWorld(_a.set(0, CAN.H - CAN.mid + 0.01, 0.006)), 0.05 * kH, (t - 0.86) / 0.5); } else mist.visible = false;
  }
  em.at(t, 0.86, 'crack', () => em.say('', null, 'psst'));
  [1.48, 1.82, 2.14, 2.42].forEach((g, i) => em.at(t, g, 'g' + i, () => em.say('', null, 'glug')));
  em.at(t, 2.62, 'ahh', () => em.say('AHHHH', null, 'ahh')); em.at(t, 2.88, 'crush', () => em.say('', null, 'crunch'));
  em.at(t, 3.06, 'burp', () => em.say('', null, 'burp')); em.at(t, REL + 0.45, 'clank', () => em.say('', null, 'can'));
  em.at(t, 3.45, 'mode', () => em.say('\uE043 MANGO LOCO MODE! \uE043', null, 'fanfare'));
  return { hand: { L: mode > 0.3 ? 'fist' : flick > 0.3 ? 'point' : wipe > 0.3 ? 'open' : hip > 0.3 ? 'fist' : 'open', R: mode > 0.3 ? 'fist' : held && M.inHand ? undefined : 'grip' }, bob: -hop };
}

// ===================================================================== FRIDGE RAID
// a fridge-freezer (60 wide, 178 tall, 60 deep): the white cabinet, the freezer's drawer below, the fridge's door hung
// on the side away from him (its seal, its bins: the ketchup, the juice, the eggs), inside: the lit lining and its lamp,
// three glass shelves (a plate of drumsticks, the cake with a slice cut, the cheese), the salad drawer. Front: +z
const FR = { W: 0.6, H: 1.78, D: 0.6, door: 0.05, split: 0.62 };
// the food: a drumstick (crumbed meat, its bone and knuckle, along +z: the meat end first), a slice of cake (sponge, jam,
// pink icing, a cherry: its point at -z), a wedge of cheese (its point at -z), a two-pint milk bottle
function drumParts(m0, m1, a = 0, x = 0, y = 0, z = 0) {
  const meat = new THREE.SphereGeometry(0.03, 14, 10).scale(1, 0.82, 1.55), p = meat.attributes.position;
  for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), n = 1 + 0.06 * Math.sin(vx * 260 + vz * 170) * Math.cos(vy * 230 - vz * 90); p.setXYZ(i, vx * n, vy * n, vz * n + 0.02); }
  meat.computeVertexNormals();
  const bone = new THREE.CylinderGeometry(0.007, 0.009, 0.06, 8).rotateX(Math.PI / 2).translate(0, 0, -0.055), knuckle = new THREE.SphereGeometry(0.012, 10, 8).scale(1.2, 1, 1).translate(0, 0, -0.085);
  return [[meat, m0], [bone, m1], [knuckle, m1]].map(([g, m]) => [g.rotateY(a).translate(x, y, z), m]);
}
const cakeBody = (arc) => new THREE.CylinderGeometry(0.13, 0.13, 0.07, 28, 1, false, 0, arc).translate(0, 0.035, 0);
const cakeTop = (arc) => new THREE.CylinderGeometry(0.132, 0.132, 0.012, 28, 1, false, 0, arc).translate(0, 0.076, 0);
const frGeo = () => K.bake('rn-fridge', () => { const { W, H, D } = FR, P = [], zb = -D / 2, zf = D / 2;
  const box = (w, h, d, x, y, z, m, r = 0) => P.push([r ? K.slab(w, h, d, r, Math.min(r, 0.004)).translate(x, y, z) : new THREE.BoxGeometry(w, h, d).translate(x, y, z), m]);
  box(0.022, H - 0.06, D, -W / 2 + 0.011, H / 2 + 0.03, 0, 0); box(0.022, H - 0.06, D, W / 2 - 0.011, H / 2 + 0.03, 0, 0); box(W, 0.024, D, 0, H - 0.012, 0, 0); box(W, H - 0.06, 0.02, 0, H / 2 + 0.03, zb + 0.01, 0);
  box(W - 0.01, 0.05, D - 0.06, 0, 0.025, -0.02, 3);      // (the plinth)
  box(W, FR.split - 0.07, 0.05, 0, (FR.split + 0.06) / 2, zf + 0.025, 0, 0.012); box(0.32, 0.024, 0.03, 0, FR.split - 0.07, zf + 0.06, 2, 0.01); box(W - 0.04, 0.03, D - 0.04, 0, FR.split, 0, 0);
  // the lining (lit), the lamp
  box(W - 0.046, H - FR.split - 0.05, 0.004, 0, (H + FR.split) / 2 - 0.01, zb + 0.022, 1); for (const s of [-1, 1]) box(0.004, H - FR.split - 0.05, D - 0.05, s * (W / 2 - 0.024), (H + FR.split) / 2 - 0.01, 0, 1);
  box(W - 0.046, 0.004, D - 0.05, 0, H - 0.026, 0, 1); box(0.12, 0.018, 0.04, 0, H - 0.038, zf - 0.08, 4, 0.006);
  for (const y of [0.95, 1.22, 1.48]) { box(W - 0.05, 0.006, D - 0.08, 0, y, -0.02, 5); box(W - 0.05, 0.016, 0.01, 0, y - 0.004, zf - 0.065, 1); }
  box(W - 0.06, 0.2, 0.008, 0, FR.split + 0.12, zf - 0.07, 5); box(W - 0.06, 0.012, 0.012, 0, FR.split + 0.215, zf - 0.07, 1);
  // a plate of drumsticks, the cake with its slice gone (towards the front), the cheese
  P.push([new THREE.CylinderGeometry(0.1, 0.085, 0.014, 28).translate(-0.12, 1.23, 0.1), 1]);
  P.push(...drumParts(6, 7, 0.5, -0.1, 1.262, 0.1), ...drumParts(6, 7, 2.4, -0.15, 1.262, 0.06));
  P.push([new THREE.CylinderGeometry(0.14, 0.14, 0.008, 32).translate(-0.08, 1.488, 0.05), 1]);
  P.push([cakeBody(Math.PI * 2 - 0.75).rotateY(0.375).translate(-0.08, 1.492, 0.05), 8], [cakeTop(Math.PI * 2 - 0.75).rotateY(0.375).translate(-0.08, 1.492, 0.05), 9]);
  P.push([new THREE.BoxGeometry(0.13, 0.055, 0.08).translate(0.06, 0.981, 0.06), 10]);
  return P; });
// the door, round its hinge (at its +x edge): the panel, the seal, two bins (the ketchup, the juice; the eggs), the handle up its free edge
const frDoorGeo = () => K.bake('rn-fdoor', () => { const { W, H } = FR, P = [], h = H - FR.split - 0.02, y = FR.split + 0.01 + h / 2;
  P.push([K.slab(W, h, FR.door, 0.014, 0.005).translate(-W / 2, y, FR.door / 2), 0], [new THREE.BoxGeometry(W - 0.03, h - 0.03, 0.012).translate(-W / 2, y, -0.004), 3], [K.slab(W - 0.075, h - 0.075, 0.014, 0.02, 0.004).translate(-W / 2, y, -0.008), 0]);
  for (const by of [1.05, 1.36]) P.push([new THREE.BoxGeometry(W - 0.08, 0.008, 0.09).translate(-W / 2, by, -0.06), 1], [new THREE.BoxGeometry(W - 0.08, 0.07, 0.006).translate(-W / 2, by + 0.03, -0.105), 5]);
  P.push([new THREE.CylinderGeometry(0.024, 0.026, 0.16, 14).translate(-0.17, 1.135, -0.06), 11], [new THREE.CylinderGeometry(0.012, 0.02, 0.03, 12).translate(-0.17, 1.23, -0.06), 11]);
  P.push([new THREE.BoxGeometry(0.07, 0.19, 0.07).translate(-0.4, 1.15, -0.06), 12]);
  for (let i = 0; i < 4; i++) P.push([new THREE.SphereGeometry(0.022, 12, 10).scale(1, 1.3, 1).translate(-0.12 - i * 0.05, 1.39, -0.06), 13]);
  P.push([K.slab(0.024, 0.34, 0.03, 0.01, 0.006).translate(-W + 0.03, 1.2, FR.door + 0.03), 2]);
  return P; });
const frMats = () => [phong(0xf4f5f6, { shininess: 70, specular: 0x444444 }), K.mat.basic(0xeef3f7), phong(0xb9bec4, { shininess: 100, specular: 0xaaaaaa }), lam(0x3a3d42),
  K.mat.basic(0xfffbe8), phong(0xcfe8f0, { transparent: true, opacity: 0.32, shininess: 120, specular: 0xffffff, depthWrite: false }), lam(0xb8692a), lam(0xf1e6cf), lam(0xf3d9a4), lam(0xfff3f6), lam(0xf2c230),
  phong(0xc8102e, { shininess: 60 }), lam(0xff9a1f), lam(0xf3e3c8)];
const meatGeo = () => K.bake('rn-meat', () => drumParts(0, 1).filter(([, m]) => m === 0)), boneGeo = () => K.bake('rn-bone', () => drumParts(0, 1).filter(([, m]) => m === 1).map(([g]) => [g, 0]));
const sliceGeo = () => K.bake('rn-slice', () => { const a = 0.75, o = (g) => g.rotateY(-a / 2).translate(0, -0.035, -0.065);
  return [[o(cakeBody(a)), 0], [o(new THREE.CylinderGeometry(0.128, 0.128, 0.008, 6, 1, false, 0, a).translate(0, 0.035, 0)), 2], [o(cakeTop(a)), 1], [new THREE.SphereGeometry(0.011, 10, 8).translate(0, 0.058, 0.03), 3]]; });
const cheeseGeo = () => K.geo('rn-cheese', () => { const s = new THREE.Shape(); s.moveTo(0, -0.07); s.lineTo(0.042, 0.035); s.quadraticCurveTo(0, 0.045, -0.042, 0.035); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, 0.0225, 0); });
const milkTex = () => K.tex('rn-milk', 256, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f9d55'; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16);
  g.font = '900 34px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const cx of [w * 0.25, w * 0.75]) { g.font = '900 34px ' + FONT; g.fillText('MILK', cx, h / 2 - 8); g.font = '700 13px Arial'; g.fillText('SEMI SKIMMED', cx, h / 2 + 22); } });
const milkGeo = () => K.bake('rn-milk', () => { const prof = [[0.0001, 0], [0.046, 0], [0.05, 0.008], [0.05, 0.15], [0.042, 0.175], [0.02, 0.2], [0.017, 0.205], [0.017, 0.214]].map(([x, y]) => new THREE.Vector2(x, y));
  return [[new THREE.LatheGeometry(prof, 24).scale(1, 1, 0.82), 0], [new THREE.CylinderGeometry(0.0505, 0.0505, 0.08, 24, 1, true).scale(1, 1, 0.82).translate(0, 0.085, 0), 1],
    [new THREE.TorusGeometry(0.03, 0.009, 8, 16, Math.PI).rotateZ(-Math.PI / 2).translate(0.048, 0.13, 0), 0], [new THREE.CylinderGeometry(0.019, 0.019, 0.016, 16).translate(0, 0.219, 0), 2]]; });
let _fg = null; const frGlowMat = () => _fg || (_fg = K.keepMat(new THREE.SpriteMaterial({ map: K.tex('rn-glow', 64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,250,225,0.8)'); gr.addColorStop(0.4, 'rgba(255,246,210,0.3)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
export function fridgeModel() { const g = new THREE.Group(); g.name = 'fridge'; const M = frMats(); g.add(mesh(frGeo(), M));
  const piv = new THREE.Group(); piv.name = 'door'; piv.position.set(FR.W / 2, 0, FR.D / 2); piv.add(mesh(frDoorGeo(), M)); g.add(piv);
  const glow = new THREE.Sprite(frGlowMat()); glow.name = 'glow'; glow.position.set(0, FR.H - 0.14, FR.D / 2 - 0.14); glow.scale.setScalar(0.85); glow.visible = false; g.add(glow); return g; }
const foodModel = (key) => () => { const g = new THREE.Group(); g.name = key;
  const named = (m, n) => { m.name = n; return m; };      // ('bite': the part that's eaten)
  if (key === 'drumstick') g.add(named(mesh(meatGeo(), lam(0xb8692a)), 'bite'), mesh(boneGeo(), lam(0xf1e6cf)));
  else if (key === 'cake') g.add(named(mesh(sliceGeo(), [lam(0xf3d9a4), lam(0xfff3f6), lam(0xd23a5a), phong(0xc8102e, { shininess: 90 })]), 'bite'));
  else if (key === 'cheese') g.add(named(mesh(cheeseGeo(), lam(0xf2c230)), 'bite'));
  else g.add(mesh(milkGeo(), [phong(0xfbfbf8, { shininess: 50, transparent: true, opacity: 0.94 }), lam(0xffffff, { map: milkTex() }), lam(0x1f9d55)]));
  return g; };
// each bitten thing: how much is left of it after 0, 1, 2 bites, eaten back to z (its own frame) from the end in his mouth:
// the meat down to the bone (all of it, shrunk onto the bone); the cake and the cheese from their points back to the crust and
// the rind. Only that part changes: the thing itself stays put in his fingers (scaled whole, it slid in them)
const BITES = { drumstick: { k: [1, 0.55, 0], z: -0.03, all: 1 }, cake: { k: [1, 0.6, 0.25], z: 0.066 }, cheese: { k: [1, 0.5, 0.5], z: 0.042 } };
function bite(fd, key, k) { const B = BITES[key], m = B && fd.getObjectByName('bite'); if (!m) return; const s = Math.max(k, 0.001); m.visible = k > 0.01;
  if (B.all) m.scale.setScalar(s); else m.scale.set(1, 1, s); m.position.set(0, 0, B.z * (1 - s)); }
const biteEnd = (key, end, k, out) => { const B = BITES[key]; if (!B) return out.set(...end); const a = B.all ? k : 1; return out.set(end[0] * a, end[1] * a, B.z + (end[2] - B.z) * k); };
// where it goes: on his right, its front to him (turned a little to whoever's watching, so they see in), its door hung on the far
// side so it opens out of the way, to his right as he faces it; furniture there: on his left (all of it mirrored)
const FA = { x: 0.81, z: -0.36, yaw: 1.3, turn: 1.6 }, FT = 0.4;      // (from where he stands (1.68m bodies); how far he turns to it; everything at the fridge waits for the turn)
function fridgePlan(em) {
  if (em.warm) return { side: -1 }; const M = state(em, 'fridge'); if (M.plan) return M.plan;
  const r = em.c.rag, kH = em.kH, room = em.scene && em.scene.isScene ? em.c.room : null; let side = -1;
  if (room) for (const s of [-1, 1]) { const p = K.onFloor(em, s * FA.x, 0, FA.z); if (!anyHit(room, p.x, p.z, r.yaw - s * FA.yaw, FR.D / 2 * kH, FR.W / 2 * kH, 0.1, 1.7)) { side = s; break; } }
  return (M.plan = { side });
}
// each thing: [prop, its grip, its spot in the fridge (the fridge's frame), its turn there, the end that goes in his mouth,
// in his hand, in his mouth (a bite), gone (after a second bite)]
const FOOD = [['drumstick', 'chicken', [-0.17, 1.262, 0.16], -0.6, [0, 0, 0.06], 1.02, 1.42, 1.76], ['cake', 'pizza', [-0.08, 1.527, 0.115], 0, [0, 0.01, -0.06], 2.04, 2.45, 2.76],
  ['cheese', 'pizza', [-0.1, 0.977, 0.17], 0.5, [0, 0, -0.06], 3.05, 3.34, 3.42], ['milk', 'bottle2l', [-0.19, 0.955, 0.05], 0.4, [0, 0.214, 0], 3.7, 4.0, 99]];
export function fridge(em, t0) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm, D = em.dur || 5.5, t = t0 - FT;      // (t: from when he's facing it)
  const fr = em.prop('fridge', fridgeModel), food = FOOD.map(([k]) => em.prop(k, foodModel(k))), puff = K.puff(em, 'fpuff', 10), crumbs = K.puff(em, 'crumbs', 6);
  const { side } = fridgePlan(em), sx = side, G = side < 0 ? 'R' : 'L', O = side < 0 ? 'L' : 'R', st = warm ? {} : state(em, 'fridge'), c = st.c || (st.c = new THREE.Vector3());
  // ---- the beats: it's there; he turns right round to it, feet and all; the door yanked open (the light flickers on); each thing
  // taken, eaten, with a look round to see who's watching; the milk necked and put back; IS THERE MORE?; the door pushed to; he turns back
  const there = ramp(t0, 0.02, 0.2) * (1 - ramp(t0, D - 0.3, D - 0.1)), turn = ramp(t0, 0.08, 0.62) * (1 - ramp(t, 4.62, 5.02)), pull = ramp(t, 0.42, 0.62);
  const lean = ramp(t, 0.86, 1.08) * (1 - ramp(t, 4.45, 4.62)), look = bump(t, 4.3, 4.42, 4.55, 4.66), handle = bump(t, 0.2, 0.4, 0.7, 0.9), back = bump(t, 0.42, 0.6, 0.78, 0.95), shut = bump(t, 4.44, 4.56, 4.7, 4.86);
  let cur = -1; for (let i = 0; i < FOOD.length; i++) if (t >= FOOD[i][5] - 0.3 && t < Math.min(FOOD[i][7], 4.62)) cur = i;
  if (st.cur !== cur) { st.cur = cur; c.set(0, 0, 0); }
  // ---- the fridge: popped in and out with a puff
  const at = K.onFloor(em, sx * FA.x, 0, FA.z), sc = kH * (0.85 + 0.15 * there); fr.position.copy(at); fr.rotation.set(0, r.yaw - sx * FA.yaw, 0); fr.scale.set(-sx * sc, sc, sc); fr.visible = there > 0.01;
  const door = fr.getObjectByName('door'), glow = fr.getObjectByName('glow');
  door.rotation.y = (0.6 * pull + 1.5 * ramp(t, 0.62, 1.0)) * (1 - ramp(t, 4.56, 4.76));
  glow.visible = door.rotation.y > 0.3 && !(t > 0.62 && t < 0.72 && Math.sin(t * 150) > 0);
  fr.updateWorldMatrix(true, true);
  if (!warm) { const p0 = _a.copy(at); p0.y += 0.5 * kH; K.puffAt(puff, p0, 0.9 * kH, t0 < 1 ? t0 / 0.45 : (t0 - (D - 0.3)) / 0.45); }
  // ---- him: turned to it, stepping round (one foot, then the other); worked out as if he'd always faced it (his heading put right
  // at the end), leant back as he yanks the door, then in; looking in for more at the end
  const yaw0 = r.yaw, spin = sx * FA.turn * turn; if (!warm) r.yaw = yaw0 + spin;
  em.legsStand(0.1, 0.06 * lean);
  for (const [S, s, a] of [[G, G === 'L' ? 1 : -1, 0.06], [O, G === 'L' ? -1 : 1, 0.3]]) { const up = Math.max(bump(t0, a, a + 0.1, a + 0.18, a + 0.3), bump(t, 4.6 + a - 0.06, 4.66 + a, 4.74 + a, 4.84 + a)); if (up > 0) { r.aim('uLeg' + S, s * 0.1, -1, 0.42 * up); r.aim('lLeg' + S, s * 0.07, -1, -0.42 * up); } }
  P.pelvis.setFromAxisAngle(X, 0.12 * lean - 0.05 * back);
  const f = cur >= 0 ? FOOD[cur] : null, mouth = f ? ramp(t, f[6] - 0.3, f[6] - 0.05) : 0, drinking = cur === 3 ? mouth * (1 - ramp(t, 4.3, 4.42)) : 0;
  // (caught at it: his mouth full, a look round at whoever's there)
  const peek = f && cur < 2 ? bump(t, f[6] + 0.05, f[6] + 0.2, f[7] + 0.02, f[7] + 0.2) : 0, lead = bump(t0, 0.02, 0.16, 0.3, 0.6);
  P.chest.setFromAxisAngle(Y, -sx * 0.16 * peek).multiply(_q.setFromAxisAngle(X, 0.34 * lean * (1 - 0.45 * mouth) + 0.16 * look - 0.14 * back));
  P.head.setFromAxisAngle(Y, sx * (0.45 * lead - 0.62 * peek)).multiply(_q.setFromAxisAngle(X, (0.18 - 0.2 * mouth) * turn - 0.4 * drinking + 0.22 * look));
  // (the milk: tipped up to his lips, further as it goes down: from upright to 125 degrees, towards his face)
  const hf = warm ? _d.set(0, 0, 1) : _d.set(0, 0, 1).applyQuaternion(K.fk(em, 'head', 0).q), milkAx = new THREE.Vector3(hf.x, 0, hf.z).normalize().multiplyScalar(-Math.sin(2.2 * drinking)).add(_a.set(0, Math.cos(2.2 * drinking), 0));
  const chew = f && cur < 3 && t > f[6] ? Math.max(0, Math.sin((t - f[6]) * 16)) * 0.28 : 0;
  K.face(em, { jaw: Math.max(chew, f && cur < 3 ? 0.4 * bump(t, f[6] - 0.15, f[6] - 0.05, f[6], f[6] + 0.06) : 0, 0.3 * look), blink: 0.8 * drinking + 0.1, brow: 0.5 * look + 0.5 * peek + 0.4 * bump(t, 0.6, 0.66, 0.9, 1.0) });
  // ---- his hands: the door's handle, yanked; into the fridge for each thing and to his mouth; the other rubbing his belly; the
  // door pushed shut
  if (!warm) {
    em.standArms(G, G === 'L' ? 1 : -1, [0.2, -1, 0.1], [0.1, -1, 0.2]); em.standArms(O, G === 'L' ? -1 : 1, [0.2, -1, 0.05], [0.12, -1, 0.15]);
    if (f) { const item = fr.localToWorld(_b.set(...f[2])), lips = cur === 3 ? lipsFK(em, 0, _c).addScaledVector(milkAx, -0.12 * kH).add(c) : lipsFK(em, 0, _c).addScaledVector(K.fwdOf(r, _d), 0.08 * kH).add(c);
      // (straight from his mouth to the next thing: let drop to his side between them, his hand went through his ribs)
      const put = cur === 3 ? ramp(t, 4.28, 4.45) : 0, out = ramp(t, f[5] - 0.3, f[5] - 0.02), w = item.clone().lerp(lips, t < f[5] ? (cur > 0 ? 1 - out : 0) : ramp(t, f[5] + 0.06, f[6] - 0.06) * (1 - put));
      K.reach(em, G, w, 0.07, (cur > 0 ? 1 : out) * (1 - ramp(t, cur === 3 ? 4.45 : f[7] - 0.05, cur === 3 ? 4.55 : f[7] + 0.25)), [0.6, 0.3]); }
    if (shut > 0) K.reach(em, G, door.localToWorld(_a.set(-FR.W + 0.08, 1.16, -0.02)), 0.04, shut, [0.6, 0.4]);
    const yB = r.parts.uLegL.def.a.y + 0.17 * kH, B = K.surface(r, -sx * 0.02 * kH, yB, 0.03 * kH), bp = bodyAt(em, B.p, 0, _a), rub = 0.035 * kH, side2 = K.leftOf(r, new THREE.Vector3());
    bp.addScaledVector(_b.copy(B.n).applyQuaternion(K.fk(em, 'pelvis', 0).q), 0.03 * kH).addScaledVector(side2, Math.cos(t * 7) * rub).addScaledVector(Y, Math.sin(t * 7) * rub * 0.8);
    K.reach(em, O, bp, 0.075, ramp(t, 0.9, 1.2) * (1 - ramp(t, 4.6, 4.9)), [0.8, 0.6]);
    K.reach(em, O, door.localToWorld(_a.set(-FR.W + 0.03, 1.2, FR.door + 0.05)), 0.06, handle, [0.7, 0.5]);
  }
  // ---- the food: on its shelf till he takes it (eased into his hand), bitten into his mouth (crumbs), gone; the milk put back
  let held = false;
  food.forEach((fd, i) => { const [key, grip, spot, rot, end, tr, tm, tg] = FOOD[i], took = t >= tr && t < tg && !(i === 3 && t > 4.45), s = st[key] || (st[key] = {});
    const bites = i < 3 && took ? (t > tm ? 1 : 0) + (t > tm + 0.24 ? 1 : 0) : 0, k = BITES[key] ? BITES[key].k[bites] : 1, dropped = i === 0 && t >= tg;
    fd.visible = there > 0.01 && (t < tg || dropped); bite(fd, key, dropped ? 0 : k);
    if (warm) return;
    // (the drumstick's bone, eaten clean: let go of, onto the floor, where it stays (shrunk away with the fridge))
    if (dropped) { if (s.held) { K.letGo(em, G); s.held = false; } if (fd.parent !== em.scene) em.scene.attach(fd);
      if (!s.fall) s.fall = { p: fd.position.clone(), v: K.fwdOf(r, new THREE.Vector3()).multiplyScalar(0.05).addScaledVector(K.leftOf(r, _b), -sx * 0.4).setY(0.4), q: fd.quaternion.clone(), qL: new THREE.Quaternion().setFromAxisAngle(Y, r.yaw + 2.2), lie: 0.011 * kH, w: 16, ax: X };
      K.fall(fd, s.fall, t - tg); fd.scale.setScalar(kH * Math.max(0.001, there)); em.at(t, tg + s.fall.t1, 'bone', () => em.say('', null, 'clack')); return; }
    if (!took) { if (s.held) { K.letGo(em, G); s.held = false; }
      if (fd.visible) { if (fd.parent !== em.scene) em.scene.attach(fd); fr.localToWorld(fd.position.set(...spot)); fd.quaternion.copy(fr.quaternion).multiply(_q.setFromAxisAngle(Y, -sx * rot)); fd.scale.setScalar(sc); } return; }
    if (!s.held) { s.p0 = fd.position.clone(); s.q0 = fd.quaternion.clone(); s.t0 = t; }
    s.held = K.hold(em, G, fd, grip, i === 3 ? { key: grip + '#fr' + i, aim: { at: K.endAt(em, 'lArm' + G, 'b', 0, _b).add(milkAx), axis: '+y' } } : { key: grip + '#fr' + i, eat: mouth * 0.8, level: i > 0, lips: i > 0 ? lipsFK(em, 0, s.lips || (s.lips = new THREE.Vector3())) : null }); held = held || s.held;
    K.late(em, () => { const e = ramp(t, s.t0, s.t0 + 0.12); if (e < 1) { fd.position.lerpVectors(s.p0, fd.position, e); fd.quaternion.slerpQuaternions(s.q0, _q2.copy(fd.quaternion), e); } fd.scale.setScalar(kH); });
    if (i === 0 || i === 3) toLips(em, c, fd, biteEnd(key, end, k, _d), mouth * (i === 3 && t > 4.3 ? 0 : 1));      // (what's left of it to his lips)
    if (i < 3 && t > tm && t < tm + 0.5) K.late(em, () => { fd.updateWorldMatrix(true, false); K.puffAt(crumbs, fd.localToWorld(biteEnd(key, end, k, _a)), 0.12 * kH, (t - tm) / 0.45); });
  });
  if (!warm && !(f && cur < 3 && t > f[6] && t < f[6] + 0.5)) crumbs.visible = false;
  em.at(t, 0.62, 'light', () => em.say('', null, 'lightswitch'));
  em.at(t, 1.42, 'a', () => em.say('\uE084 MIDNIGHT SNACK', null, 'chomp')); em.at(t, 1.66, 'a2', () => em.say('', null, 'munch'));
  em.at(t, 2.45, 'b', () => em.say('AND THAT', null, 'chomp')); em.at(t, 2.69, 'b2', () => em.say('', null, 'munch'));
  em.at(t, 3.34, 'c', () => em.say('AND THAT ONE', null, 'chomp'));
  em.at(t, 4.1, 'd', () => em.say('', null, 'glug')); em.at(t, 4.26, 'd2', () => em.say('', null, 'glug'));
  em.at(t, 4.4, 'e', () => em.say('IS THERE MORE?')); em.at(t, 4.76, 'shut', () => em.say('', null, 'thud'));
  if (!warm) r.yaw = yaw0;
  const face = (x, y, z) => [x * Math.cos(spin) + z * Math.sin(spin), y, -x * Math.sin(spin) + z * Math.cos(spin)], rubs = handle < 0.3 && t > 0.9 && t < 4.8;      // (a way as he's turned)
  return { hand: { [G]: held ? undefined : shut > 0.3 ? 'palm' : 'open', [O]: handle > 0.3 ? 'grip' : 'palm' }, back: rubs ? { [O]: face(0, 0.25, 1) } : undefined, along: rubs ? { [O]: face(sx * 0.85, -0.35, 0.1) } : undefined, spin };
}

// ===================================================================== STUTTERING ATTACK
// the words, and when each stuck B lands in them (measured off his own recordings, so his fist, his head and the letters go
// with the voice): the first go, then the worked-up one
const ST_SAY = [[0.35, 'OI! TOMMY!'], [1.55, 'YOU\'RE A BUH-BUH-B-B... B-B-B-B...'], [3.75, 'HANG ON. H-HANG ON.'], [5.25, 'YOU\'RE A BIG B-B-B-B-B-B...'], [6.95, 'BURGER!'], [8.0, '...NOW I\'M HUNGRY.']];
const ST_B1 = [2.03, 2.19, 2.33, 2.47, 2.95, 3.09, 3.21, 3.33], ST_B2 = [5.75, 6.01, 6.25, 6.49, 6.7], ST_B = [...ST_B1, ...ST_B2];
// how lately one of them landed (1 on it, dying away), and how near the next one is (0 just gone .. 1 landing)
const hitOf = (B, t, d) => { let v = 0; for (const b of B) if (t >= b) v = Math.max(v, Math.exp(-(t - b) / d)); return v; };
const nextOf = (B, t) => { for (let i = 0; i < B.length; i++) if (t < B[i]) return ss(1 - Math.min(1, (B[i] - t) / Math.min(0.24, i ? B[i] - B[i - 1] : 0.24))); return 0; };
// a chunky red B, off his lips and onto the floor (one shape, one pair of materials, for all of them)
const beeGeo = () => K.bake('rn-bee', () => { const s = new THREE.Shape(); s.moveTo(-0.36, -0.5); s.lineTo(0.1, -0.5); s.bezierCurveTo(0.5, -0.5, 0.5, 0.02, 0.18, 0.04); s.bezierCurveTo(0.42, 0.08, 0.4, 0.5, 0.06, 0.5); s.lineTo(-0.36, 0.5); s.closePath();
  for (const [y0, y1, x] of [[-0.32, -0.08, 0.2], [0.13, 0.33, 0.13]]) { const h = new THREE.Path(), r = (y1 - y0) / 2; h.moveTo(-0.13, y0); h.lineTo(-0.13, y1); h.lineTo(x - r, y1); h.absarc(x - r, (y0 + y1) / 2, r, Math.PI / 2, -Math.PI / 2, true); h.closePath(); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.1), n = g.groups[0].count, cut = (from, to) => { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const A = g.attributes[k]; o.setAttribute(k, new THREE.BufferAttribute(A.array.slice(from * A.itemSize, to * A.itemSize), A.itemSize)); } return o; };
  return [[cut(0, n), 0], [cut(n, g.attributes.position.count), 1]]; });
const beesModel = () => { const g = new THREE.Group(), M = [phong(0xffd21e, { shininess: 60 }), phong(0xd8232a, { shininess: 50 })]; g.name = 'bees'; for (let i = 0; i < ST_B.length; i++) { const m = mesh(beeGeo(), M); m.visible = false; g.add(m); } return g; };
export function stutter(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm, D = em.dur || 9.7, bees = em.prop('bees', beesModel), st = warm ? {} : state(em, 'stutter');
  // ---- the beats: squared up, a finger out at Tommy; stuck on the B, jabbing it out; hang on, a breath; again, his fist in his palm for
  // every one, more and more worked up; the wrong word, arms wide; oh; never mind; now he's hungry
  const cocky = ramp(t, 0.02, 0.35) * (1 - ramp(t, 3.5, 3.8)), calm = bump(t, 3.55, 3.85, 4.95, 5.2), beat = ramp(t, 5.05, 5.35) * (1 - ramp(t, 6.8, 6.95)), out = ramp(t, 6.86, 7.02) * (1 - ramp(t, 7.62, 7.95));
  const wave = bump(t, 7.8, 7.98, 8.04, 8.24), hungry = ramp(t, 8.15, 8.45) * (1 - ramp(t, D - 0.4, D - 0.1)), oh = bump(t, 7.45, 7.6, 7.85, 8.05), wild = ramp(t, 5.3, 6.7) * beat;
  const h1 = hitOf(ST_B1, t, 0.07), h2 = hitOf(ST_B2, t, 0.08), hit = Math.max(h1 * cocky, h2 * beat), stuck = Math.max(bump(t, 1.95, 2.05, 3.4, 3.55), bump(t, 5.68, 5.78, 6.8, 6.9)), shake = Math.sin(t * 71) * 0.6 + Math.sin(t * 53 + 1) * 0.4;
  const breath = calm * Math.sin((t - 3.75) * 4.4);
  // ---- his body: his weight dropping into every one of them, his head jerking with it; a deep breath in between
  // (his legs are the emote's own from the floor up, so his hips are too: started as he's still stepping back to his place, the walk's drop
  // in his hips (up to 10 cm) stayed on under the emote's legs and put his feet through the floor)
  const sq = K.squat(r, 0.05 * cocky + (0.12 + 0.05 * wild) * beat + 0.2 * hit * (0.5 + 0.5 * beat) + 0.1 * out, 0.25), b = sq - (r.bob || 0);
  P.pelvis.setFromAxisAngle(Y, -0.12 * cocky);
  P.chest.setFromAxisAngle(Y, -0.3 * cocky + 0.03 * shake * wild).multiply(_q.setFromAxisAngle(X, -0.05 * cocky + 0.1 * h1 * cocky - 0.09 * Math.max(0, breath) + (0.1 + 0.12 * wild + 0.1 * h2) * beat - 0.16 * out + 0.05 * hungry)).multiply(_q2.setFromAxisAngle(Z, 0.04 * shake * wild));
  P.head.setFromAxisAngle(Y, -0.42 * cocky + 0.05 * shake * wild + 0.1 * Math.sin(t * 9) * calm).multiply(_q.setFromAxisAngle(X, -0.08 * cocky + 0.2 * h1 * cocky - 0.1 * Math.max(0, breath) + (0.24 * h2 - 0.1) * beat - 0.24 * out + 0.12 * oh + 0.3 * hungry)).multiply(_q2.setFromAxisAngle(Z, 0.1 * cocky + 0.05 * shake * stuck + 0.12 * oh));
  // (stuck: his lips pressed shut and his eyes screwed up, then the B bursts out)
  const talk = (t > 0.4 && t < 1.3) || (t > 1.6 && t < 1.95) || (t > 3.8 && t < 5.1) || (t > 5.3 && t < 5.7) || (t > 8.1 && t < 9.2) ? 0.9 : 0;
  K.face(em, { jaw: Math.max(0.55 * h1 * cocky, 0.85 * h2 * beat, 1.7 * bump(t, 6.92, 7.0, 7.35, 7.6), 0.25 * oh), talk, blink: Math.max(0.75 * stuck * (1 - 0.4 * hit), 0.85 * calm * (t < 4.7 ? 1 : 0), 0.3 * hungry), brow: 0.5 * cocky * (1 - stuck) - 0.6 * stuck * cocky - 0.9 * beat + 0.9 * oh + 0.5 * out + 0.2 * hungry, surprise: 0.5 * oh, smile: 0.7 * hungry + 0.4 * cocky * (1 - stuck) });
  // ---- his arms: the finger jabbed at Tommy, the other hand on his hip; palms pressed down (hang on); fist into palm; thrown wide; a
  // wave of the hand (forget it); both on his belly
  const jab = nextOf(ST_B1, t) * (t > 1.7 ? 1 : 0) * cocky;
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    let u = [0.2, -1, 0.08], l = [0.14, -1, 0.2]; const go = (a, c, k) => { if (k > 0) { u = mixv(u, a, k); l = mixv(l, c, k); } };
    if (S === 'R') go([0.72, -0.08 - 0.5 * jab, 0.66 - 0.25 * jab], [0.6, 0.06 + 0.35 * jab, 0.78], cocky);
    go([0.32, -0.85, 0.35], [0.12, 0.02 - 0.28 * breath, 1], calm); go([0.92, 0.28, 0.28], [0.72, 0.66, 0.3], out); go([0.3, -0.7, 0.45], [0.3, -0.05, 0.9], oh * 0.6);
    if (S === 'R') go([0.7, -0.25, 0.6], [0.5, 0.75 - 1.1 * ramp(t, 8.0, 8.16), 0.6], wave);
    em.standArms(S, s, u, l);
  }
  if (!warm) {
    K.reach(em, 'L', K.onFloor(em, 0.25, 1.02, -0.03), 0.075, cocky, [1, -0.4], b);
    if (beat > 0) { const up = nextOf(ST_B2, t), lift = Math.max(0, 1 - h2 * 1.4) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, up))), palm = K.onFloor(em, 0.05, 1.1, 0.36, new THREE.Vector3()); palm.y += sq - 0.03 * h2 * kH;
      K.reach(em, 'L', palm, 0.06, beat, [0.8, 0.6], b); K.reach(em, 'R', _a.copy(palm).addScaledVector(Y, (0.055 + (0.16 + 0.08 * wild) * lift) * kH).addScaledVector(K.leftOf(r, _b), -0.02 * kH), 0.045, beat, [0.9, 0.5], b); }
    if (hungry > 0) { const yB = r.parts.uLegL.def.a.y + 0.17 * kH, rub = 0.03 * kH;
      for (const [S, s] of [['L', 1], ['R', -1]]) { const B = K.surface(r, s * 0.075 * kH, yB, 0.03 * kH), p = bodyAt(em, B.p, b, _a); p.addScaledVector(_b.copy(B.n).applyQuaternion(K.fk(em, 'pelvis', b).q), 0.026 * kH).addScaledVector(K.leftOf(r, _c), Math.cos(t * 7) * rub * s).addScaledVector(Y, Math.sin(t * 7) * rub * 0.8);
        K.reach(em, S, p, 0.075, hungry, [0.9, 0.5], b); } }
    // ---- the letters: each one bursts off his lips and drops to the floor in front of him, where they lie till he's done
    const F = st.F || (st.F = []); bees.position.set(0, 0, 0);
    ST_B.forEach((bt, i) => { const m = bees.children[i], big = (i < ST_B1.length ? 0.085 + 0.004 * i : 0.13 + 0.012 * (i - ST_B1.length)) * kH; m.visible = t >= bt && t < D - 0.12; if (!m.visible) return;
      if (!F[i]) { const a = r.yaw + (i < ST_B1.length ? -0.75 + (K.rnd(i * 3 + 1) - 0.5) * 1.2 : (i % 2 ? 1 : -1) * (0.7 + 0.5 * K.rnd(i * 3 + 1))), v = 0.3 + 0.4 * K.rnd(i * 5 + 2); F[i] = { p: lipsFK(em, b, new THREE.Vector3()).addScaledVector(K.fwdOf(r, _b), 0.05 * kH), v: new THREE.Vector3(Math.sin(a) * v, 1.0 + 0.7 * K.rnd(i + 9), Math.cos(a) * v), q: new THREE.Quaternion().setFromAxisAngle(Y, r.yaw),
          qL: new THREE.Quaternion().setFromAxisAngle(Y, r.yaw + (K.rnd(i + 21) - 0.5) * 1.6).multiply(_q.setFromAxisAngle(X, -Math.PI / 2)), lie: 0.15 * big, w: 5 + 5 * K.rnd(i + 4), ax: X }; }
      K.fall(m, F[i], t - bt); m.scale.setScalar(big * Math.max(0.001, Math.min(1, 0.25 + (t - bt) * 9) * (1 - ramp(t, D - 0.35, D - 0.15)))); });
  }
  ST_SAY.forEach(([at, w], i) => em.at(t, at, 's' + i, () => em.say(w)));
  const nB = K.surface(r, 0.085 * kH, r.parts.uLegL.def.a.y + 0.17 * kH, 0.03 * kH).n, bk = [n3(nB.x), n3(nB.y), n3(nB.z)];
  const pose = beat > 0.4 ? { hand: { L: 'palm', R: 'fist' }, back: { L: [0.1, -1, 0.15], R: [-0.9, 0.35, 0.3] }, along: { L: [-0.75, 0.05, 0.65] } } : hungry > 0.4 ? { hand: { L: 'palm', R: 'palm' }, back: { L: bk, R: [-bk[0], bk[1], bk[2]] }, along: { L: [-0.85, -0.3, 0.1], R: [0.85, -0.3, 0.1] } }
    : calm > 0.4 ? { hand: { L: 'palm', R: 'palm' }, back: { L: [0, 0.95, 0.3], R: [0, 0.95, 0.3] } } : { hand: { L: cocky > 0.4 ? 'fist' : 'open', R: cocky > 0.4 ? 'point' : 'open' } };
  return { ...pose, bob: b };
}
