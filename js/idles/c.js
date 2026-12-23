// THE LOBBY'S IDLES, THEIR OWN (js/idles.js says how): group C (Dylan, Connor, Ethan, Ian)
// Small, silent, feet where they stand. Built with js/emotekit/kitb.js: a hand is put somewhere by the point of what it
// holds, turned by which way its fingers and its back face (the character's own frame: x their left, y up, z ahead)
import * as THREE from 'three';
import * as K from '../emotekit/kitb.js';
import { part, merge } from '../geo.js';
import { pintModel, pintRadius, setPintLevel, PINT } from '../pint.js';
import { spatulaModel, SPAT_AT } from '../emotekit/ian.js';

const { X, Y, Z, ramp, mixv, dirN, eq, atOf, atFor, inHandQ } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const PALM = [0, -0.025, -0.07];
// a body part turned: nod (about X, + forward), turn (about Y, + to their left), tilt (about Z)
const turn = (P, nm, nod, yaw = 0, tilt = 0) => { P[nm].setFromAxisAngle(X, nod); if (yaw) P[nm].premultiply(_q.setFromAxisAngle(Y, yaw)); if (tilt) P[nm].premultiply(_q.setFromAxisAngle(Z, tilt)); };
// both arms hanging (what every reach starts from and goes back to)
const hang = (em) => { em.standArms('L', 1, [0.2, -1, 0.05], [0.12, -1, 0.15]); em.standArms('R', -1, [0.2, -1, 0.05], [0.12, -1, 0.15]); };
const HANG = { L: { al: [0.05, -0.95, 0.2], bk: [1, 0, 0.1] }, R: { al: [-0.05, -0.95, 0.2], bk: [-1, 0, 0.1] } };
// a prop out (grown as the hand comes up from their side) and away again
const outK = (t, D) => Math.max(0.01, ramp(t, 0.05, 0.4) * (1 - ramp(t, D - 0.42, D - 0.12)));

// ===================================================================== DYLAN
// AIR GUITAR: his left hand up the neck, changing chord, the right one strumming across his belly; eyes half shut, his
// head going with it; one last big strum, his chin up
const CHORD = [[0.55, 0.9, 0.85, 0.6], [0.9, 0.55, 0.6, 0.95], [0.6, 0.62, 0.95, 0.9]];
function guitar(em, t) {
  const P = em.c.rag.pose, D = em.dur, on = bump(t, 0.05, 0.5, D - 0.5, D - 0.1), BT = 0.42, b = (t - 0.6) / BT, go = bump(t, 0.6, 0.8, D - 1.5, D - 1.35), fin = bump(t, D - 1.35, D - 1.15, D - 0.7, D - 0.4);
  const s = go * Math.sin(b * Math.PI) + fin * (1 - 2 * ramp(t, D - 1.15, D - 0.98)), sway = Math.sin(b * Math.PI / 2) * go;
  em.legsStand(0.13);
  turn(P, 'chest', 0.05 - 0.08 * fin, 0.12 * on, 0.03 * sway); turn(P, 'head', 0.16 * on * (1 - fin) + 0.05 * go * Math.sin(b * Math.PI) - 0.2 * fin, 0.3 * on * (1 - fin) * (Math.sin(t * 0.9) > -0.2 ? 1 : 0.6), -0.05 * sway);
  hang(em);
  const nk = Math.sin(Math.floor(b / 4) * 2.1) * 0.03, alL = [-0.25, 0.75, 0.6], bkL = [0.75, -0.1, 0.65];
  K.reach(em, 'L', K.at(em, 0.36 + nk, 1.17 + nk * 0.5, 0.3, _v), PALM, alL, bkL, K.dirW(em, 0.7, -1, -0.2, _v2), on);
  const alR = [0.86, -0.38 - 0.25 * s, 0.2], bkR = [0.1, 0.3, 0.95];
  K.reach(em, 'R', K.at(em, -0.03 + 0.012 * s, 1.0 + 0.055 * s, 0.25, _v), [0, -0.02, -0.12], alR, bkR, K.dirW(em, -1, -0.45, -0.25, _v2), on);
  const c = CHORD[Math.max(0, Math.floor(b / 4)) % 3];
  K.face(em, { shut: 0.45 * on, brow: -0.2 * on + 0.5 * fin, jaw: 0.08 + 0.12 * fin, smile: 0.25 * fin });
  return { hand: { L: { thumb: 0.45, index: c[0], middle: c[1], ring: c[2], pinky: c[3] }, R: K.GRIP.pinch },
    along: { L: dirN(HANG.L.al, alL, on), R: dirN(HANG.R.al, alR, on) }, back: { L: dirN(HANG.L.bk, bkL, on), R: dirN(HANG.R.bk, bkR, on) } };
}
// THE FRONTMAN: hands behind his back, leant in, chin up at a microphone that isn't there; not a sound out of him
function frontman(em, t) {
  const P = em.c.rag.pose, D = em.dur, on = bump(t, 0.05, 0.6, D - 0.6, D - 0.1), sw = Math.sin(t * 1.9) * on, sing = Math.max(bump(t, 0.9, 1.1, 2.2, 2.4), bump(t, 2.75, 2.9, 4.1, 4.4)), look = bump(t, 4.35, 4.6, 5.0, 5.3);
  em.legsStand(0.15);
  turn(P, 'pelvis', 0.03 * on, 0, 0.02 * sw); turn(P, 'chest', 0.17 * on, 0.05 * sw, 0.025 * sw); turn(P, 'head', -0.4 * on - 0.06 * sing, 0.4 * look, -0.09 * on - 0.03 * sw);
  hang(em);
  const T = { L: { al: [-0.8, -0.5, -0.1], bk: [0.1, 0.05, 1] }, R: { al: [0.8, -0.5, -0.1], bk: [-0.1, 0.05, 1] } }, H = { along: {}, back: {} };
  for (const [S, sx, y, z] of [['L', 1, 0.055, -0.185], ['R', -1, 0.03, -0.215]]) {
    K.reach(em, S, K.onBody(em, 'pelvis', sx * 0.02, y, z, _v), [0, -0.01, -0.08], T[S].al, T[S].bk, K.dirW(em, sx * 1, -0.2, -0.7, _v2), on);
    H.along[S] = dirN(HANG[S].al, T[S].al, on); H.back[S] = dirN(HANG[S].bk, T[S].bk, on); }
  K.face(em, { shut: 0.4 * on * (1 - look), brow: 0.1 * on, jaw: sing * (0.25 + 0.4 * Math.abs(Math.sin(t * 5.2)) * Math.abs(Math.sin(t * 2.3 + 1))), smile: 0 });
  return { hand: { L: K.GRIP.cradle, R: K.GRIP.claw }, ...H };
}

// ===================================================================== CONNOR
// A PINT: a sip of his stout, the foam it leaves on his lip, wiped off with the back of his other hand
// (held as the can is, its side in his palm: CAN_Q below)
const CAN_Q = eq([0, 0, Math.PI / 2]), CAN_P = [0, -0.03, -0.065], PINT_AT = [-0.012, -0.012 - pintRadius(PINT.gY), -0.062], PINT_RIM = atOf(PINT_AT, [0, PINT.top, pintRadius(PINT.top)], CAN_Q);
const foam = () => K.mesh(K.geo('id_foam', () => merge([-1, 0, 1].map(i => part(new THREE.SphereGeometry(0.0085, 10, 6), 0xf6ead2, [i * 0.0115, -0.0018 * Math.abs(i), -0.002 * Math.abs(i)], [0, 0, 0], [1, 0.62, 0.55])))), K.VC(), 'foam');
function stout(em, t) {
  const P = em.c.rag.pose, D = em.dur, on = bump(t, 0.05, 0.6, D - 0.55, D - 0.05), sip = bump(t, 0.9, 1.45, 2.5, 3.0), wipe = bump(t, 3.45, 3.85, 4.25, 4.65), w = ramp(t, 3.85, 4.2), tilt = sip * (0.75 + 0.3 * ramp(t, 1.4, 2.4));
  em.legsStand(0.11);
  turn(P, 'chest', -0.05 * sip); turn(P, 'head', -0.26 * sip + 0.08 * wipe, -0.12 * wipe);
  hang(em);
  const pole = K.dirW(em, -0.8, -0.8, -0.1, _v2), cAl = [0.3, 0.05, 0.95], cBk = [-0.95, 0, 0.3], d = [0, Math.sin(tilt), Math.cos(tilt)], db = [-1, 0, 0];
  K.reach(em, 'R', K.at(em, -0.2, 1.13, 0.34, _v), CAN_P, cAl, cBk, pole, on); if (sip > 0) K.reach(em, 'R', K.mouth(em, -0.006, 0.002, _v), PINT_RIM, d, db, pole, sip);
  const p = em.prop('pint', pintModel); p.userData.k = outK(t, D); p.visible = t > 0.05 && t < D - 0.12; if (!em.warm) setPintLevel(p, 1 - 0.18 * ramp(t, 1.4, 2.5), tilt); K.hold(em, p, 'R', PINT_AT, null, CAN_Q);
  // the foam: there when the glass comes away, gone as the hand goes across
  const f = em.prop('foam', foam), fk = ramp(t, 2.3, 2.45) * (1 - ramp(w, 0.3, 0.75)); f.visible = fk > 0.02; f.userData.k = Math.max(0.01, fk);
  K.late(em, () => { if (!f.parent) return; K.mouthNow(em, 0.012, 0.001, f.position, f.quaternion); f.scale.setScalar(em.kH * f.userData.k); });
  // the wipe: the back of his left hand, across his lip from his right to his left
  const al = [-0.93, 0.3, 0.12], bk = [-0.1, 0.1, -1];
  if (wipe > 0) K.reach(em, 'L', K.mouth(em, 0.006, 0.006, _v).add(K.dirW(em, (0.03 + 0.05 * w) * em.kH, 0, 0, _v2)), [0, 0.016, -0.1], al, bk, K.dirW(em, 0.9, -0.7, 0.3, _v2), wipe);
  K.face(em, { shut: 0.65 * sip + 0.3 * wipe, jaw: 0.14 * sip, brow: 0.35 * bump(t, 2.9, 3.1, 3.4, 3.7), smile: 0.5 * bump(t, 4.3, 4.6, D - 0.4, D) });
  return { hand: { L: wipe > 0.4 ? { thumb: 0.4, index: 0.35, middle: 0.4, ring: 0.45, pinky: 0.5 } : undefined, R: on > 0.3 ? K.GRIP.can : undefined },
    along: { R: dirN(dirN(HANG.R.al, cAl, on), d, sip), ...(wipe > 0 ? { L: dirN(HANG.L.al, al, wipe) } : null) }, back: { R: dirN(dirN(HANG.R.bk, cBk, on), db, sip), ...(wipe > 0 ? { L: dirN(HANG.L.bk, bk, wipe) } : null) } };
}
// TRYING NOT TO: bolt upright, arms pinned to his sides, and his right foot starts tapping. He catches it, stops it,
// looks up as if nothing happened... and out it goes again, the toe pointed this time
function ankle(em, S, up, fwd, out) { const r = em.c.rag, a = K.ankleRest(em, S), k = em.kH; em.L(a.x / k + out, 0, a.z / k + fwd, _v3); _v3.y = K.floorY(r.root.x, r.root.z) + 0.02 + (r.bob || 0) + a.y + up * k; return _v3; }
function foot(em, S, a) { const r = em.c.rag, fp = r.footPose && r.footPose['lLeg' + S]; if (!fp) return;
  if (!em._idF) { em._idF = true; em.onStop(() => { em._idF = false; if (r.footPose) for (const n in r.footPose) r.footPose[n].q.identity(); }); } fp.q.setFromAxisAngle(X, a * (r.legIK ? 1.25 : 1)); }
function itchy(em, t) {
  const r = em.c.rag, P = r.pose, D = em.dur, on = bump(t, 0.05, 0.45, D - 0.4, D - 0.05), B = 0.3, a = bump(t, 0.7, 0.85, 2.3, 2.42), pt = bump(t, 3.7, 3.95, 4.95, 5.2);
  const tap = a * Math.pow(Math.max(0, Math.sin((t - 0.7) / B * Math.PI)), 1.0) * (0.5 + 0.5 * ramp(t, 0.8, 1.8)), tp = pt * Math.max(0, Math.sin((t - 3.95) / B * Math.PI)), down = bump(t, 1.75, 2.0, 2.6, 2.85), away = bump(t, 2.95, 3.2, 3.7, 4.0);
  em.legsStand(0.06);
  for (const [S, sx] of [['L', 1], ['R', -1]]) { r.aim('uArm' + S, sx * 0.2, -1, 0.05 - 0.07 * on); r.aim('lArm' + S, sx * 0.13, -1, 0.15 - 0.13 * on); }
  turn(P, 'chest', -0.06 * on); turn(P, 'head', -0.1 * on + 0.5 * down, 0.5 * away - 0.16 * down, 0);
  // tapping: on the heel, the toes up and down; then the foot out in front, its toe tapping
  if (!em.warm) { K.legTo(em, 'R', ankle(em, 'R', 0.012 * tap + 0.03 * pt + 0.035 * tp, 0.17 * pt, 0.02 * pt), K.dirW(em, -0.15, 0.1, 1, _v2)); foot(em, 'R', -0.34 * tap + 0.42 * pt); }
  K.face(em, { brow: 0.6 * down + 0.45 * away - 0.1 * on, surprise: 0.4 * down, jaw: 0.04, smile: 0.4 * away + 0.45 * pt, shut: 0.05 });
  return { hand: { L: 'fist', R: 'fist' } };
}

// ===================================================================== ETHAN
// the can (as his emote's, js/emotekit/ethan.js: it keeps its own to itself): black, the globe, pepsi MAX
const canTex = () => K.tex('id_can', 512, 256, (g, w, h) => { g.fillStyle = '#ccd1d6'; g.fillRect(0, 0, w, h); const y0 = h * 0.12, lh = h * 0.76; g.fillStyle = '#07080b'; g.fillRect(0, y0, w, lh);
  for (const cx of [w * 0.25, w * 0.75]) { const cy = y0 + lh * 0.5, R = lh * 0.19; g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.fillStyle = '#fff'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    g.fillStyle = '#e4002b'; g.beginPath(); g.moveTo(cx - R, cy - R); g.lineTo(cx + R, cy - R); g.lineTo(cx + R, cy - R * 0.2); g.bezierCurveTo(cx + R * 0.3, cy + R * 0.05, cx - R * 0.3, cy - R * 0.6, cx - R, cy - R * 0.05); g.fill();
    g.fillStyle = '#004b93'; g.beginPath(); g.moveTo(cx - R, cy + R); g.lineTo(cx + R, cy + R); g.lineTo(cx + R, cy + R * 0.2); g.bezierCurveTo(cx + R * 0.2, cy + R * 0.5, cx - R * 0.4, cy - R * 0.15, cx - R, cy + R * 0.3); g.fill(); g.restore();
    K.txt(g, 'pepsi', cx, y0 + lh * 0.16, lh * 0.15, '#fff', { font: 'Arial, sans-serif', weight: 700 }); K.txt(g, 'MAX', cx, y0 + lh * 0.83, lh * 0.18, '#2f7bff', { font: '"Arial Black", Arial, sans-serif' }); } });
const CAN = [[0, -0.056], [0.026, -0.0605], [0.033, -0.052], [0.033, -0.045], [0.033, 0.045], [0.0315, 0.052], [0.0285, 0.0575], [0.0285, 0.0612], [0.0265, 0.0612], [0.026, 0.0565], [0, 0.0565]];
const canGeo = () => K.geo('id_can', () => { const g = K.lathe(CAN, 24), U = g.attributes.uv, n = CAN.length; for (let i = 0; i < U.count; i++) { const j = i % n; U.setY(i, j === 3 ? 0.12 : j === 4 ? 0.88 : j < 3 ? 0.03 : 0.97); } return g; });
const canMesh = () => K.mesh(canGeo(), K.phong('id_canM', { map: canTex(), shininess: 80, specular: 0x777777 }), 'can');
const CANG = { thumb: 0.55, index: 0.64, middle: 0.67, ring: 0.7, pinky: 0.74 }, CAN_AT = [-0.005, -0.045, -0.062], CAN_RIM = atOf(CAN_AT, [0, 0.0612, 0.0255], CAN_Q);
// ONE LEFT?: a swig of his Pepsi Max; not much came out: shaken by his ear, then a look down the hole. Gone
function can(em, t) {
  const P = em.c.rag.pose, D = em.dur, on = bump(t, 0.05, 0.55, D - 0.55, D - 0.05), up = bump(t, 0.75, 1.2, 2.15, 2.5), a = 0.35 + 1.0 * ramp(t, 1.1, 2.0), ear = bump(t, 2.5, 2.9, 3.95, 4.3), sh = bump(t, 2.95, 3.05, 3.75, 3.9) * Math.sin((t - 2.95) * 27), peer = bump(t, 4.2, 4.55, 5.35, 5.6);
  em.legsStand(0.12);
  turn(P, 'chest', -0.05 * up); turn(P, 'head', -0.36 * up * ramp(t, 1.0, 2.0) + 0.06 * ear + 0.36 * peer, -0.1 * ear - 0.16 * peer, 0.16 * ear);
  hang(em);
  const pole = K.dirW(em, -0.8, -0.8, -0.1, _v2), C = [{ k: on * (1 - up) * (1 - ear), al: [0.3, 0.05, 0.95], bk: [-0.95, 0, 0.3] }];
  let al = dirN(HANG.R.al, C[0].al, on), bk = dirN(HANG.R.bk, C[0].bk, on);
  K.reach(em, 'R', K.at(em, -0.13, 1.16 + 0.08 * peer, 0.3, _v), CAN_P, C[0].al, C[0].bk, pole, on);
  if (up > 0) { const d = [0, Math.sin(a), Math.cos(a)], b = [-1, 0, 0]; K.reach(em, 'R', K.mouth(em, -0.004, 0.003, _v), CAN_RIM, d, b, pole, up); al = dirN(al, d, up); bk = dirN(bk, b, up); }
  if (ear > 0) { const d = [0.1, 0.55, 0.8], b = [-0.95, 0, 0.12]; K.reach(em, 'R', K.onHead(em, -0.165, -0.03, 0.1, _v).add(_v3.set(0, 0.022 * sh * em.kH, 0)), CAN_P, d, b, K.dirW(em, -0.7, -1, 0.2, _v2), ear); al = dirN(al, d, ear); bk = dirN(bk, b, ear); }
  if (peer > 0) { const d = [0.3, 0.25, 0.92]; al = dirN(al, d, peer * 0.6); }
  const c = em.prop('can', canMesh); c.userData.k = outK(t, D); c.visible = t > 0.05 && t < D - 0.12; K.hold(em, c, 'R', CAN_AT, null, CAN_Q);
  K.face(em, { jaw: 0.22 * up, shut: 0.6 * up * ramp(t, 1.0, 1.5) + 0.3 * ear, brow: -0.35 * ear + 0.3 * peer, sad: 0.6 * bump(t, 4.6, 4.9, D - 0.3, D) });
  return { hand: { R: on > 0.3 ? CANG : undefined }, along: { R: al }, back: { R: bk } };
}
// ONE MORE GAME: thumbs going on a controller, steering the thing with his whole top half; a near miss, then he's in
const padGeo = () => K.geo('id_pad', () => { const p = [], W = 0xeceef2, B = 0x1b1c20, G = 0x2c2e35, add = (g, c, pos, rot) => p.push(part(g, c, pos, rot));
  add(K.rbox(0.13, 0.024, 0.058, 0.011), W, [0, 0, 0.004]); add(K.rbox(0.074, 0.008, 0.046, 0.006), B, [0, 0.009, -0.002]); add(K.rbox(0.056, 0.004, 0.03, 0.0019), W, [0, 0.0135, 0.014]);
  for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(0.019, 0.05, 4, 10), W, [s * 0.056, -0.008, -0.03], [1.15, 0, -s * 0.32]); add(new THREE.CylinderGeometry(0.0115, 0.0125, 0.014, 12), G, [s * 0.024, 0.018, -0.012]); add(K.rbox(0.03, 0.007, 0.012, 0.003), B, [s * 0.048, 0.009, 0.032]); }
  add(new THREE.BoxGeometry(0.02, 0.004, 0.0065), G, [0.047, 0.013, 0.012]); add(new THREE.BoxGeometry(0.0065, 0.004, 0.02), G, [0.047, 0.013, 0.012]);
  for (const [x, z, c] of [[-0.047, 0.022, 0x3fbf6a], [-0.047, 0.002, 0x4f8cf0], [-0.057, 0.012, 0xe8505e], [-0.037, 0.012, 0xe07ac0]]) add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.005, 8), c, [x, 0.013, z]);
  return merge(p); });
const padMesh = () => K.mesh(padGeo(), K.VCP(60, 0x444444), 'pad');
const PT = new THREE.Quaternion().setFromAxisAngle(X, -0.8), GR = [-0.058, -0.017, -0.05], GL = [0.058, -0.017, -0.05], AR = [0.4, -0.25, 0.88], BR = [-0.6, 0.75, -0.1], AL = [-0.4, -0.25, 0.88], BL = [0.6, 0.75, -0.1], PAD_P = [0, -0.024, -0.07], PAD_Q = inHandQ(AR, BR, PT), PAD_AT = atFor(PAD_P, GR, PAD_Q);
function pad(em, t) {
  const r = em.c.rag, P = r.pose, D = em.dur, on = bump(t, 0.05, 0.5, D - 0.55, D - 0.05), play = bump(t, 0.5, 0.8, D - 1.5, D - 1.3), st = play * (0.6 * Math.sin(t * 2.3) + 0.5 * bump(t, 2.3, 2.5, 3.1, 3.4)), yes = bump(t, D - 1.4, D - 1.2, D - 0.7, D - 0.45);
  em.legsStand(0.13);
  turn(P, 'chest', 0.12 * on - 0.08 * yes, 0, -0.07 * st); turn(P, 'head', 0.3 * on - 0.14 * yes, 0.05 * Math.sin(t * 3.1) * play, -0.1 * st);
  hang(em);
  const c = K.at(em, 0.035 * st, 1.06 + 0.03 * yes, 0.3, _v), q = _q2.setFromAxisAngle(Y, r.yaw).multiply(_q.setFromAxisAngle(Z, -0.22 * st)).multiply(PT), s = em.kH;
  const rl = (d) => { const a = -0.22 * st, x = d[0], y = d[1]; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), d[2]]; };
  const ar = rl(AR), br = rl(BR), al = rl(AL), bl = rl(BL);
  K.reach(em, 'R', _v3.set(...GR).multiplyScalar(s).applyQuaternion(q).add(c), PAD_P, ar, br, K.dirW(em, -0.8, -0.5, -0.2, _v2), on);
  K.reach(em, 'L', _v3.set(...GL).multiplyScalar(s).applyQuaternion(q).add(c), PAD_P, al, bl, K.dirW(em, 0.8, -0.5, -0.2, _v2), on);
  const p = em.prop('pad', padMesh); p.userData.k = outK(t, D); p.visible = t > 0.05 && t < D - 0.12; K.hold(em, p, 'R', PAD_AT, null, PAD_Q);
  K.face(em, { brow: -0.45 * play + 0.5 * yes, jaw: 0.1 * play + 0.2 * yes, smile: 0.6 * yes, shut: 0.12 * play });
  const th = (w, o) => 0.2 + 0.24 * play * Math.abs(Math.sin(t * w + o));
  return { hand: { R: on > 0.3 ? { ...K.GRIP.pad, thumb: th(15, 0) } : undefined, L: on > 0.3 ? { ...K.GRIP.pad, thumb: th(9, 1) } : undefined },
    along: { R: dirN(HANG.R.al, ar, on), L: dirN(HANG.L.al, al, on) }, back: { R: dirN(HANG.R.bk, br, on), L: dirN(HANG.L.bk, bl, on) } };
}

// ===================================================================== IAN
// NOT IMPRESSED: arms folded, a slow shake of the head, muttering to himself; a look off to the side, and another shake
const FOLD = { L: { p: [-0.14, 1.13, 0.24], al: [-0.95, 0.05, -0.1], bk: [0, 0.2, 1] }, R: { p: [0.16, 1.19, 0.29], al: [0.95, 0, -0.22], bk: [0.25, 0.15, 1] } };
function folded(em, t) {
  const r = em.c.rag, P = r.pose, D = em.dur, on = bump(t, 0.05, 0.6, D - 0.6, D - 0.05), s1 = bump(t, 0.9, 1.2, 2.5, 2.9), away = bump(t, 2.9, 3.3, 4.0, 4.3), s2 = bump(t, 4.2, 4.4, 5.2, 5.5), sh = Math.sin(t * 5.4) * (s1 + 0.7 * s2);
  em.legsStand(0.14);
  turn(P, 'chest', -0.04 * on, 0.05 * away, 0.02 * Math.sin(t * 0.9) * on); turn(P, 'head', 0.1 * on + 0.05 * (s1 + s2), 0.22 * sh - 0.45 * away, 0.05 * away);
  hang(em);
  // the left forearm across the top of his belly, the right one over it, its hand on his left arm
  const H = { along: {}, back: {} };
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const h = FOLD[S]; K.reach(em, S, K.at(em, ...h.p, _v), [0, -0.012, -0.08], h.al, h.bk, K.dirW(em, sx * 0.9, -0.8, 0.1, _v2), on); H.along[S] = dirN(HANG[S].al, h.al, on); H.back[S] = dirN(HANG[S].bk, h.bk, on); }
  K.face(em, { brow: -0.6 * on, angry: 0.3 * on, sad: 0.2 * on, shut: 0.15 * on + 0.3 * s1, jaw: Math.max(K.talk(t, 1.1, 0.5, 0.2), K.talk(t, 1.8, 0.7, 0.24), K.talk(t, 3.4, 0.4, 0.18), K.talk(t, 4.5, 0.6, 0.22)) });
  return { hand: { L: K.GRIP.cradle, R: K.GRIP.cradle }, ...H };
}
// THE SPATULA: turned over in his hand, one side then the other, looked over like a man who takes his barbecue seriously; a nod
const SP_AX = [0.3, 0.8, 0.5], SP_R = new THREE.Quaternion().setFromAxisAngle(Z, Math.PI / 2);
function spatula(em, t) {
  const r = em.c.rag, P = r.pose, D = em.dur, on = bump(t, 0.05, 0.6, D - 0.55, D - 0.05), roll = Math.PI * (ramp(t, 1.2, 1.7) + ramp(t, 2.5, 3.0) + ramp(t, 3.35, 3.75)), rolling = Math.max(bump(t, 1.15, 1.25, 1.65, 1.75), bump(t, 2.45, 2.55, 2.95, 3.05), bump(t, 3.3, 3.4, 3.7, 3.8)), nod = bump(t, 4.2, 4.4, 4.5, 4.75);
  em.legsStand(0.14);
  turn(P, 'chest', 0.03 * on); turn(P, 'head', 0.2 * on + 0.16 * nod, -0.2 * on, 0.1 * Math.sin(t * 1.6) * on);
  hang(em);
  // (the fist round the handle: the stick out past his thumb (the hand's -x), so along x back = the stick's way)
  const a = _v3.set(...SP_AX).normalize(), al = [0.35, -0.5, 0.75], d = al[0] * a.x + al[1] * a.y + al[2] * a.z, f = new THREE.Vector3(al[0] - a.x * d, al[1] - a.y * d, al[2] - a.z * d).normalize(), b = new THREE.Vector3().crossVectors(f, a), fa = [f.x, f.y, f.z], ba = [b.x, b.y, b.z];
  K.reach(em, 'R', K.at(em, -0.17, 1.12, 0.33, _v), SPAT_AT, fa, ba, K.dirW(em, -0.75, -0.9, -0.3, _v2), on);
  const hp = { al: [-0.25, -0.85, -0.35], bk: [0.95, 0, -0.3] };
  K.reach(em, 'L', K.at(em, 0.21, 0.97, -0.02, _v), [0, -0.02, -0.07], hp.al, hp.bk, K.dirW(em, 1, -0.1, -0.4, _v2), on);
  const sp = em.prop('spatula', spatulaModel); sp.userData.k = outK(t, D); sp.visible = t > 0.05 && t < D - 0.12; K.hold(em, sp, 'R', SPAT_AT, null, _q2.copy(SP_R).multiply(_q.setFromAxisAngle(Y, roll)).clone());
  K.face(em, { brow: -0.3 * on + 0.6 * nod, shut: 0.18 * on, jaw: 0.05, smile: 0.35 * nod });
  const g = 0.84 - 0.26 * rolling;
  return { hand: { L: 'fist', R: { thumb: 0.48, index: g, middle: g + 0.04, ring: g + 0.06, pinky: g + 0.08 } }, along: { R: dirN(HANG.R.al, fa, on), L: dirN(HANG.L.al, hp.al, on) }, back: { R: dirN(HANG.R.bk, ba, on), L: dirN(HANG.L.bk, hp.bk, on) } };
}

export const C = {
  dylan: [{ id: 'i_dylan_guitar', dur: 6, f: guitar }, { id: 'i_dylan_mic', dur: 6, f: frontman }],
  connor: [{ id: 'i_connor_pint', dur: 5.8, f: stout }, { id: 'i_connor_tap', dur: 5.8, f: itchy }],
  ethan: [{ id: 'i_ethan_can', dur: 6.2, f: can }, { id: 'i_ethan_pad', dur: 5.6, f: pad }],
  ian: [{ id: 'i_ian_arms', dur: 6, f: folded }, { id: 'i_ian_spatula', dur: 5.4, f: spatula }],
};
