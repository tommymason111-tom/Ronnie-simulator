// ETHAN's emotes (group B emote overhaul, 2.31.315): FIFA RAGE, PEPSI MAX PILE, BARGAIN BUCKET, HALA MADRID.
// Every prop is built once for the whole game (kitb.js once/geo/tex: shared shapes, materials and pictures), so a room
// full of Ethans costs a few scene nodes each. All motion is worked out from t alone (multiplayer: everyone plays it
// from the emote's id and start), the controller's flight and the can and the bones thrown included.
import * as THREE from 'three';
import * as K from './kitb.js';
import * as KC from './common.js';
import { part, merge } from '../geo.js';
import * as B from './beats.js';
import { FIST, SPLAY, REST, POINT as AT } from './act.js';
const { ramp, lin, mixv, outBack, hash, X, Y, Z, eq, inHandQ, atFor, atOf, heldAt, dirN, overReach } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _e = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0), _in = new THREE.Quaternion(), _w = new THREE.Vector3(), _w2 = new THREE.Vector3();
const bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d)), pulse = (t, a, d) => (t > a && t < a + d ? Math.sin(Math.PI * (t - a) / d) : 0), lerp = (a, b, k) => a + (b - a) * k;
const arc = (t, a, b, h) => (t > a && t < b ? 4 * h * ((t - a) / (b - a)) * (1 - (t - a) / (b - a)) : 0);      // (off the floor and back, under gravity)
const jump = (F, u) => { F.L.up += u; F.R.up += u; F.bob += u; };
// which way his chest faces, as a turn in his own frame (and more on top: rolled, tipped up)
const facing = (G, x = 0, z = 0) => _in.setFromAxisAngle(Y, G.yaw).multiply(_q.setFromEuler(_e.set(x, 0, z)));

// ---------------------------------------------------------------- FIFA RAGE
// a white games controller: the body and its grips, the black middle round the two sticks, the touch pad, the d-pad,
// the four face buttons (triangle, cross, circle, square), the shoulder buttons, the blue light. Its own frame: x to his
// left, y up out of its face, z away from him
const padGeo = () => K.geo('eth_pad', () => { const p = [], W = 0xeceef2, B = 0x1b1c20, G = 0x2c2e35;
  const add = (g, c, pos, rot) => p.push(part(g, c, pos, rot));
  add(K.rbox(0.13, 0.024, 0.058, 0.011), W, [0, 0, 0.004]);
  add(K.rbox(0.074, 0.008, 0.046, 0.006), B, [0, 0.009, -0.002]);
  for (const sx of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.019, 0.05, 4, 12), W, [sx * 0.056, -0.008, -0.03], [1.15, 0, -sx * 0.32]);
    add(new THREE.CylinderGeometry(0.0105, 0.0125, 0.012, 16), G, [sx * 0.024, 0.016, -0.012]); add(new THREE.CylinderGeometry(0.0115, 0.0115, 0.004, 16), B, [sx * 0.024, 0.023, -0.012]);
    add(K.rbox(0.03, 0.007, 0.012, 0.003), B, [sx * 0.048, 0.009, 0.032]); }
  add(K.rbox(0.056, 0.004, 0.03, 0.0019), W, [0, 0.0135, 0.014]);
  add(new THREE.BoxGeometry(0.02, 0.004, 0.0065), G, [0.047, 0.013, 0.012]); add(new THREE.BoxGeometry(0.0065, 0.004, 0.02), G, [0.047, 0.013, 0.012]);
  for (const [x, z, c] of [[-0.047, 0.022, 0x3fbf6a], [-0.047, 0.002, 0x4f8cf0], [-0.057, 0.012, 0xe8505e], [-0.037, 0.012, 0xe07ac0]]) add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.005, 12), c, [x, 0.013, z]);
  return merge(p); });
const padLight = () => K.geo('eth_padL', () => merge([-1, 1].map(sx => new THREE.BoxGeometry(0.0022, 0.0022, 0.028).translate(sx * 0.0292, 0.0136, 0.014))));
function padMesh() { const g = new THREE.Group(); g.add(K.mesh(padGeo(), K.VCP(60, 0x444444))); g.add(K.mesh(padLight(), K.basic('eth_padLM', { color: 0x3d7bff }))); return g; }
// held: a grip in each hand, the thumbs on the sticks, its face tipped up to him
const PAD_TILT = new THREE.Quaternion().setFromAxisAngle(X, -0.8), PALM = [0, -0.024, -0.07];
const AL_R = [0.4, -0.25, 0.88], BK_R = [-0.6, 0.75, -0.1], AL_L = [-0.4, -0.25, 0.88], BK_L = [0.6, 0.75, -0.1];
const GRIP_R = [-0.058, -0.017, -0.05], GRIP_L = [0.058, -0.017, -0.05];
const PAD_Q = inHandQ(AL_R, BK_R, PAD_TILT), PAD_AT = atFor(PALM, GRIP_R, PAD_Q);
// 0.0 down into it, feet apart, the pad up | 0.3 steers the winger with his whole body, left, then right | 0.9 COME ON: the pad jabbed at the telly, a stamp each time | 1.26 shoots: his own leg goes with
// it | 1.5 sags | 1.8 THAT'S NEVER OFFSIDE: a step at the screen, his finger going | 2.45 THIS GAME IS RIGGED: turned away, the pad up behind his head, a knee up like a pitcher | 2.96 steps through and
// slams it | 3.3 jumps back from it, both hands to his head, looks one way and the other | 4.0 four stamps, fists and all | 4.75 bent over what's left of it: look what you made me do | 5.3 up
const FR = { go: [[0, 0, 0, 0], [0.04, 0, -0.07, 0.02], [0.32, 0.09, -0.06, 0.02], [0.58, -0.09, -0.06, 0.02], [0.84, 0, -0.01, 0.03, 14], [0.94, 0.02, -0.08, 0.04, 16], [1.06, -0.02, -0.01, 0.03, 16], [1.14, -0.03, -0.08, 0.04, 16], [1.26, 0.05, 0, -0.04, 14], [1.5, 0, -0.07, 0.02], [1.78, 0.02, -0.02, 0.1, 12], [2.42, -0.07, -0.01, -0.06, 11], [2.94, 0.03, -0.12, 0.16, 15], [3.3, 0, -0.01, -0.06, 14], [3.66, 0.05, -0.03, -0.08], [3.86, -0.05, -0.03, -0.08], [4.02, 0.03, -0.06, -0.08, 14], [4.19, -0.04, -0.05, -0.08, 14], [4.36, 0.04, -0.06, -0.08, 14], [4.53, -0.04, -0.05, -0.08, 14], [4.72, 0, -0.09, -0.02, 12], [5.3, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [0.04, 14, 0, 0], [0.32, 12, 14, 10], [0.58, 12, -14, -10], [0.84, 2, 0, 0, 14], [0.94, 16, 4, 0, 16], [1.06, 4, 0, 0, 16], [1.14, 18, -4, 0, 16], [1.26, -12, 8, 0, 14], [1.5, 16, 0, 4], [1.78, 8, -18, 0, 13], [2.42, -6, -34, -6, 12], [2.94, 34, 18, 0, 15], [3.3, -8, 8, 0, 14], [3.66, 0, 16, 5], [3.86, 0, -16, -5], [4.02, 12, 6, -6, 14], [4.19, 10, -6, 6, 14], [4.36, 12, 6, -6, 14], [4.53, 10, -6, 6, 14], [4.72, 26, -8, 0, 12], [5.3, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.04, 12, 0, 0], [0.32, 10, 6, 12], [0.58, 10, -6, -12], [0.84, -4, 0, 0, 14], [0.94, 14, 0, 0, 16], [1.06, -2, 0, 0, 16], [1.14, 16, 0, 0, 16], [1.26, -14, 0, -6, 14], [1.5, 22, 0, 0, 9], [1.78, -2, -10, 0, 14], [2.42, -16, -14, 4, 12], [2.94, 26, 12, 0, 15], [3.3, -14, 0, 0, 14], [3.66, 4, 12, 6], [3.86, 4, -12, -6], [4.02, 14, 0, 6, 14], [4.19, 8, 0, -6, 14], [4.36, 14, 0, 6, 14], [4.53, 8, 0, -6, 14], [4.72, 18, 0, 0, 12], [5.3, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.04, 4, 0, 0], [0.32, -6, 6, 10], [0.58, -6, -6, -10], [0.84, -14, 0, 0, 14], [1.14, -10, 0, 0], [1.3, -4, 0, 0], [1.5, 26, 0, 0, 9], [1.76, -6, 20, 0, 13], [2.06, -6, -14, 8], [2.42, -4, 30, 0, 12], [2.94, 0, -6, 0, 15], [3.3, 14, 0, 0, 13], [3.62, -12, 20, 0], [3.86, -12, -22, 0], [4.02, 8, 12, 0, 14], [4.19, 8, -14, 0, 14], [4.36, 8, 14, 0, 14], [4.53, 8, -12, 0, 14], [4.74, -4, 4, 0], [5.02, 0, 8, 12], [5.3, 0, 0, 0]],
  L: [[0.06, 0.2, 0.05, 0, 0.05], [1.74, 1.9, 0, 0.1, 0.07], [2.54, 3.06, 0, 0.14, 0.2], [3.34, 3.5, -0.02, -0.24, 0.03], [4.03, 4.18, 0, 0, 0.19], [4.37, 4.52, 0, 0, 0.19], [5.22, 5.36, -0.03, 0, 0.05]], R: [[0.14, 0.28, -0.05, 0, 0.05], [0.84, 0.95, 0, 0, 0.09], [1.03, 1.14, 0, 0, 0.09], [3.34, 3.5, 0.01, -0.03, 0.03], [4.2, 4.35, 0, 0, 0.19], [4.54, 4.69, 0, 0, 0.19], [5.34, 5.48, 0.04, 0.03, 0.05]] };
const SHAKEN = [[4.0, 46, 22, 104, 0.2, 15], [4.17, 22, 26, 84, 0.1, 15], [4.34, 46, 22, 104, 0.2, 15], [4.51, 22, 26, 84, 0.1, 15], [4.74, 44, 40, 42, -0.5, 13], [4.98, 52, 46, 34, -0.6, 12], [5.3, 3, 8, 12, 0.1]];
const FRL = { a: [[0, 3, 8, 12, 0.1], [0.04, 30, 14, 76, 0.3, 13], [1.74, 92, 30, 14, 0, 16], [1.92, 70, 28, 62, 0, 16], [2.04, 92, 28, 14, 0, 16], [2.18, 72, 26, 60, 0, 16], [2.3, 92, 28, 14, 0, 16], [2.5, 92, 34, 24, 0, 12], [2.94, -44, 34, 40, 0, 15], [3.34, 96, 60, 110, 0.3, 14], ...SHAKEN],
  b: [[0, 1, 0, 0.12], [1.74, 0.5, 0.9, 0], [2.94, 1, 0.3, 0], [4.7, -0.3, -0.5, -1], [5.2, 1, 0, 0.12]], h: [[0, K.GRIP.pad], [1.72, AT], [2.46, SPLAY], [3.96, FIST], [4.7, SPLAY], [5.24, REST]] };
const FRR = { a: [[0, 3, 8, 12, 0.1], [0.04, 30, 14, 76, 0.3, 13], [2.94, 30, 14, 20, 0.1, 15], [3.34, 96, 60, 110, 0.3, 14], ...SHAKEN], b: [[0, 1, 0, 0.12], [4.7, -0.3, -0.5, -1], [5.2, 1, 0, 0.12]], h: [[0, K.GRIP.pad], [3.14, SPLAY], [3.96, FIST], [4.7, SPLAY], [5.24, REST]] };
const STEER = [[0, 0], [0.32, 1], [0.58, -1], [0.84, 0], [1.28, 0.5], [1.5, 0]];
// the pad's grips in his hands (along, back: x out); up behind his head, slammed down in front of him (let go of at T_REL), the arm going on through
const AL = [-0.4, -0.25, 0.88], BK = [0.6, 0.75, -0.1], W_UP = { al: [-0.1, 0.75, -0.65], bk: [0.15, 0.62, 0.75] }, W_REL = { p: [-0.2, 1.04, 0.6], al: [-0.1, -0.55, 0.83], bk: [0.15, 0.83, 0.55] }, W_FOL = { p: [-0.16, 0.66, 0.46], al: [-0.1, -0.95, 0.2], bk: [0.2, 0.3, 0.9] };
const THROW = [-0.3, 0, 0.95];      // (down at the floor by his right foot, where the camera sees it land)
const T_REL = 3.12, PAD_R = 0.1, PAD_REST = 0.042, CHIN = [1, 0.5, 0.1];
export function fifa(em, t) {
  const r = em.c.rag, s = em.kH, D = em.dur || 5.9, yaw = r.yaw, thrown = t >= T_REL;
  const on = ramp(t, 0.02, 0.26), two = on * (1 - ramp(t, 1.62, 1.78)), wind = ramp(t, 2.42, 2.8), whip = ramp(t, 2.94, T_REL), st = B.val(t, STEER, 11, 0.7) * two, jab = pulse(t, 0.86, 0.2) + pulse(t, 1.05, 0.2), shot = bump(t, 1.22, 1.34, 1.42, 1.58), buzz = Math.sin(t * 31) * two;
  const G = B.body(em, t, FR, { cs: 1.2 * buzz, ns: -1.5 * buzz }, (F, g) => { B.swing(em, g, 'R', shot, 66, 12, 6, 24); jump(F, arc(t, 3.32, 3.54, 0.09 * s)); });
  B.arm(em, G, 'L', FRL); B.arm(em, G, 'R', FRR);
  // the pad in front of his belly, a hand on each grip, tipped and turned as he steers; jabbed out; then in his right hand only
  const e = facing(G, -0.25 * shot - 0.2 * jab, -0.7 * st), one = on - two;
  const c = B.near(em, G, 0.07 * st - 0.13 * one, 1.05 + 0.004 * buzz + 0.1 * jab + 0.08 * shot, 0.29 + 0.1 * jab + 0.02 * shot, _v), pq = _q2.setFromAxisAngle(Y, yaw).multiply(e).multiply(PAD_TILT);
  if (wind < 1) B.take(em, G, 'R', _v2.set(...GRIP_R).multiplyScalar(s).applyQuaternion(pq).add(c), PALM, on, CHIN, AL, BK, e);
  B.take(em, G, 'L', _v2.set(...GRIP_L).multiplyScalar(s).applyQuaternion(pq).add(c), PALM, two, CHIN, AL, BK, e);
  if (!thrown) B.take(em, G, 'R', B.near(em, G, -0.24, 1.84, -0.06, _v2), PALM, wind * (1 - whip), [1, -0.1, 0.2], W_UP.al, W_UP.bk, facing(G));
  const fol = ramp(t, T_REL, 3.28); B.take(em, G, 'R', K.at(em, ...mixv(W_REL.p, W_FOL.p, fol), _v2), PALM, thrown ? 1 - ramp(t, 3.24, 3.44) : whip, [1, 0.2, -0.2], dirN(W_REL.al, W_FOL.al, fol), dirN(W_REL.bk, W_FOL.bk, fol));
  // both hands to his head
  const hh = bump(t, 3.38, 3.58, 3.88, 4.02); for (const [S, sx] of [['L', 1], ['R', -1]]) B.touch(em, G, S, B.onHead(em, G, sx * 0.066, 0.105, 0, _v2), hh, [1, 0, 0.35], [-0.85, 0.35, -0.15], [0.4, 0.9, 0.1]);
  // the pad: in his hands, then (from T_REL) flying: from where it left his hand, down onto the floor, a bounce, a skid
  const pad = em.prop('pad', padMesh), u = pad.userData; pad.visible = t < D - 0.2; u.k = Math.max(0.01, outBack(lin(t, 0, 0.25)) * (1 - lin(t, D - 0.45, D - 0.2)));
  const f = K.dirW(em, ...THROW, _v4).normalize(), g = 9.8 * s, vf = 0.5 * s, vy = -2.4 * s, out = (v) => [-v[0], v[1], v[2]], P0 = heldAt(em, K.at(em, ...W_REL.p, _v2), PALM, out(W_REL.al), out(W_REL.bk), PAD_AT, PAD_Q, _v3, _q3);
  const land = K.floorY(P0.x + f.x * 0.35 * s, P0.z + f.z * 0.35 * s) + PAD_R * s, tl = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, P0.y - land))) / g;
  if (!thrown) K.hold(em, pad, 'R', PAD_AT, null, PAD_Q);
  else { u.hold = null; const tau = t - T_REL, pos = pad.position;
    if (tau < tl) { pos.copy(P0).addScaledVector(f, vf * tau); pos.y = P0.y + vy * tau - 0.5 * g * tau * tau; pad.quaternion.copy(_q3).multiply(_q.setFromEuler(_e.set(tau * 9, tau * 3, tau * 6))); }
    else { const w = tau - tl, k = 1 - Math.exp(-w * 4), settle = ramp(w, 0, 0.55);
      pos.copy(P0).addScaledVector(f, vf * tl + 0.16 * s * k); pos.y = land + (PAD_REST - PAD_R) * s * settle + K.bounces(w / 0.7, 3, 0.35) * 0.24 * s;
      pad.quaternion.copy(_q3).multiply(_q.setFromEuler(_e.set(tl * 9 + 4 * k, tl * 3, tl * 6 + 2 * k))).slerp(_q2.setFromAxisAngle(Y, yaw + 2.2), settle); }
    pad.scale.setScalar(s * u.k); }
  const after = ramp(t, 3.25, 3.5); K.face(em, { jaw: Math.max(K.talk(t, 0.9, 0.6, 0.7), K.talk(t, 1.8, 0.9, 0.6), K.talk(t, 2.5, 0.9, 0.9), 0.15 * two, 0.55 * bump(t, 1.5, 1.6, 1.7, 1.8), 0.35 * after), brow: -0.8 * ramp(t, 0.5, 1.2) * (1 - after) + (0.6 * hh + 0.8 * ramp(t, 4.7, 4.9) - 0.7 * bump(t, 3.98, 4.06, 4.62, 4.72)) * after, shut: 0.15 * after + 0.6 * bump(t, 4.0, 4.06, 4.6, 4.7), sad: 0.5 * ramp(t, 4.72, 4.95) });
  em.at(t, 0.9, 'a', () => em.say('COME ON!!')); em.at(t, 1.8, 'b', () => em.say('THAT\'S NEVER OFFSIDE!')); em.at(t, 2.5, 'c', () => em.say('THIS GAME IS RIGGED!'));
  em.at(t, T_REL + tl, 'd', () => em.say('', null, 'smash'));
  if (on > 0.4 && !thrown) G.hand.R = { ...K.GRIP.pad, thumb: 0.2 + 0.22 * Math.abs(Math.sin(t * 17)) * two }; if (two > 0.5) G.hand.L = { ...K.GRIP.pad, thumb: 0.2 + 0.22 * Math.abs(Math.sin(t * 13 + 1)) };
  return B.done(em, G, { full: true });
}

// ---------------------------------------------------------------- PEPSI MAX PILE
// a can of Pepsi Max: one spun shape (the bottom's dome and rim, the side, the neck, the lid) with one picture (the
// side's label round the middle of it: black, the globe, pepsi, MAX; brushed aluminium top and bottom)
const canTex = () => K.tex('eth_pepsi', 512, 256, (g, w, h) => {
  const al = g.createLinearGradient(0, 0, 0, h * 0.12); al.addColorStop(0, '#9da3aa'); al.addColorStop(1, '#dde1e5'); g.fillStyle = al; g.fillRect(0, 0, w, h);
  const y0 = h * 0.12, y1 = h * 0.88, lh = y1 - y0; g.fillStyle = '#07080b'; g.fillRect(0, y0, w, lh);
  const sh = g.createLinearGradient(0, y0, 0, y1); sh.addColorStop(0, 'rgba(255,255,255,0.1)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,0.07)'); g.fillStyle = sh; g.fillRect(0, y0, w, lh);
  for (const cx of [w * 0.25, w * 0.75]) {      // (twice round: one side always shows)
    const cy = y0 + lh * 0.5, R = lh * 0.19; g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    g.fillStyle = '#e4002b'; g.beginPath(); g.moveTo(cx - R, cy - R); g.lineTo(cx + R, cy - R); g.lineTo(cx + R, cy - R * 0.2); g.bezierCurveTo(cx + R * 0.3, cy + R * 0.05, cx - R * 0.3, cy - R * 0.6, cx - R, cy - R * 0.05); g.fill();
    g.fillStyle = '#004b93'; g.beginPath(); g.moveTo(cx - R, cy + R); g.lineTo(cx + R, cy + R); g.lineTo(cx + R, cy + R * 0.2); g.bezierCurveTo(cx + R * 0.2, cy + R * 0.5, cx - R * 0.4, cy - R * 0.15, cx - R, cy + R * 0.3); g.fill(); g.restore();
    K.txt(g, 'pepsi', cx, y0 + lh * 0.16, lh * 0.15, '#ffffff', { font: 'Arial, sans-serif', weight: 700 });
    K.txt(g, 'MAX', cx, y0 + lh * 0.82, lh * 0.18, '#2f7bff', { font: '"Arial Black", Arial, sans-serif' });
    K.txt(g, 'ZERO SUGAR', cx, y0 + lh * 0.95, lh * 0.07, '#ffffff', { font: 'Arial, sans-serif', weight: 700 }); }
});
const CAN = [[0, -0.056], [0.02, -0.053], [0.026, -0.0605], [0.03, -0.059], [0.033, -0.052], [0.033, -0.045], [0.033, 0.045], [0.0315, 0.052], [0.0285, 0.0575], [0.0285, 0.0612], [0.0265, 0.0612], [0.026, 0.0565], [0, 0.0565]];
const canGeo = () => K.geo('eth_can', () => { const g = K.lathe(CAN, 28), U = g.attributes.uv, n = CAN.length;
  for (let i = 0; i < U.count; i++) { const j = i % n; U.setY(i, j === 5 ? 0.12 : j === 6 ? 0.88 : j < 5 ? 0.03 : 0.97); }      // (the label on the side only)
  return g; });
const canMat = () => K.phong('eth_canM', { map: canTex(), shininess: 80, specular: 0x777777 });
const canMesh = () => K.mesh(canGeo(), canMat());
// the pile of empties: a pyramid of 15 cans with crushed ones round the bottom, one shape for the lot
const PILE = [-0.44, 0.3];
const pileGeo = () => K.geo('eth_pile', () => { const parts = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), e = new THREE.Euler(); let i = 0;
  for (let row = 0; row < 5; row++) for (let k = 0; k < 5 - row; k++) { const g = canGeo().clone(); q.setFromAxisAngle(Y, i * 1.3); m.compose(new THREE.Vector3((k - (4 - row) / 2) * 0.068 + Math.sin(i * 7) * 0.003, 0.0606 + row * 0.1222, Math.sin(i * 5) * 0.005), q, sc.set(1, 1, 1)); g.applyMatrix4(m); parts.push(g); i++; }
  for (let k = 0; k < 8; k++) { const g = canGeo().clone(), a = k * 2.3 + 0.4; q.setFromEuler(e.set(0.2 * Math.sin(k), k * 2.1, Math.PI / 2)); m.compose(new THREE.Vector3(Math.sin(a) * 0.22 - 0.05, 0.036, 0.05 + Math.cos(a) * 0.16), q, sc.set(1.1, 0.42, 0.8)); g.applyMatrix4(m); parts.push(g); }
  return merge(parts); });
const PILE_TOP = 0.0606 + 4 * 0.1222 + 0.0612;
// the can in his right hand: its side in his palm, the lid by his thumb; tipped up to his lip by its near rim
const CAN_AT = [-0.005, -0.045, -0.062], CAN_Q = eq([0, 0, Math.PI / 2]), CAN_RIM = atOf(CAN_AT, [0, 0.0612, 0.0255], CAN_Q), HPALM = [0, -0.03, -0.065];
// 0.0 a step at you, the can out: cheers | 0.55 up to his lip | 0.85 down in one: further and further back, his free hand out for balance, a stagger back, and another | 2.3 the last drops shaken out
// of it | 2.45 down, his mouth wiped on the back of his hand | 2.62 CRUNCH, his whole body round it | 2.72 two steps round to face the pile | 2.9 down, the can up by his ear | 3.06 a jump shot, let go
// of at the top | 3.45 up on his toes, his hand still hanging there, leaning it in | 3.76 IN: his fist, a knee up | 3.95 back round to you, arms out: 4,000 | 4.4 his thumbs at himself, twice | 5.0 one at you
const PX = { go: [[0, 0, 0, 0], [0.1, 0.02, -0.02, 0.13], [0.5, 0, 0, 0.03], [0.85, 0, -0.02, 0.06, 8], [1.34, -0.05, -0.05, -0.02, 11], [1.62, 0.07, -0.08, -0.12, 11], [1.96, -0.03, -0.1, -0.1, 9], [2.3, 0.02, -0.02, -0.1], [2.44, 0, -0.03, -0.08, 13], [2.6, 0, -0.1, -0.07, 16], [2.72, 0.09, -0.01, -0.02, 12], [2.88, 0.1, -0.17, 0.02, 12], [3.08, 0.1, 0, 0.04, 16], [3.42, 0.08, -0.07, 0.05, 15], [3.52, 0.02, 0.01, 0.1, 11], [3.76, 0.08, -0.05, 0.02, 14], [3.94, 0, -0.02, 0], [4.1, -0.05, 0, 0], [4.36, 0.05, -0.03, 0.01], [4.64, -0.05, -0.03, 0.01], [4.96, 0.03, -0.02, 0.05, 12], [5.3, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [0.1, 10, 10, 0], [0.5, 0, 0, 0], [0.85, -12, 0, 0, 7], [1.34, -12, -8, -7, 11], [1.62, -14, 8, 8, 11], [1.96, -18, -4, -5, 9], [2.3, -12, 0, 4, 12], [2.44, 12, 0, 0, 14], [2.6, 22, 0, 0, 16], [2.72, 4, -34, 0, 11], [2.88, 16, -52, 0, 12], [3.08, -6, -44, 0, 16], [3.42, 8, -46, 0, 14], [3.52, 8, -44, -6, 11], [3.76, 14, -30, 0, 14], [3.94, -4, 0, 0, 11], [4.1, -4, 8, -7], [4.36, 2, -8, 7], [4.64, 2, 8, -7], [4.96, 8, 12, 0, 12], [5.3, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.1, 6, 14, 0], [0.5, 0, 0, 0], [0.85, -10, 0, 0, 6], [1.34, -14, 0, 5, 10], [1.62, -16, 0, -6, 10], [1.96, -22, 0, 4, 8], [2.3, -14, 0, -4, 12], [2.44, 10, 0, 0, 14], [2.6, 24, 0, 0, 16], [2.72, 0, -8, 0, 12], [2.88, 8, -10, 0, 12], [3.08, -12, 10, 0, 16], [3.42, 4, 10, 0, 13], [3.52, 8, 6, -8, 11], [3.76, 12, 8, 0, 14], [3.94, -14, 0, 0, 11], [4.1, -10, 0, 7], [4.36, -4, 0, -7], [4.64, -4, 0, 7], [4.96, 8, 10, 0, 12], [5.3, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.1, 2, -6, 8], [0.5, -4, 0, 0], [0.85, -16, 0, 0, 7], [1.6, -22, 0, 0, 7], [2.0, -28, 0, 0, 7], [2.3, -30, 0, 0], [2.44, 10, 0, 0, 14], [2.62, -6, 0, 0, 14], [2.74, 0, -14, 0], [3.08, -14, -8, 0, 14], [3.52, 6, -10, -10, 11], [3.76, 6, 10, 0, 14], [3.94, -8, 0, 0], [4.1, -4, 6, 8], [4.36, -4, -6, -8], [4.64, -4, 6, 8], [4.96, 4, -8, 6], [5.3, 0, 0, 0]],
  L: [[0.1, 0.26, 0, 0.14, 0.06], [1.64, 1.84, 0.02, -0.28, 0.06], [2.7, 2.86, 0.13, 0.1, 0.07, -40], [3.86, 4.02, -0.08, 0.02, 0.07, 40], [4.34, 4.48, 0, 0, 0.06], [4.92, 5.08, 0, 0.1, 0.06], [5.3, 5.46, -0.07, -0.08, 0.05]], R: [[1.34, 1.54, -0.03, -0.16, 0.06], [2.82, 2.98, 0.15, 0.14, 0.07, -40], [4.0, 4.16, -0.09, 0.02, 0.07, 40], [4.6, 4.74, 0, 0, 0.06], [5.18, 5.34, -0.03, 0, 0.05]] };
const PXL = { a: [[0, 3, 8, 12, 0.1], [0.1, 12, 24, 40, 0.2], [0.85, 20, 44, 40, -0.2, 7], [1.34, 30, 76, 24, -0.3, 10], [1.62, -10, 62, 30, 0, 11], [1.96, 34, 86, 20, -0.3, 9], [2.3, 14, 40, 60, 0.1], [2.4, 62, 44, 96, 0.9, 12], [2.72, 16, 24, 60, 0.2], [2.88, 92, 34, 60, 0, 12], [3.08, 104, 44, 30, 0, 15], [3.34, 44, 34, 40, 0, 11], [3.74, 90, 24, 90, 0.2, 14], [3.96, 30, 82, 22, -0.3, 12], [4.34, 42, 40, 122, 0.4, 14], [4.5, 30, 36, 112, 0.3, 15], [4.64, 42, 40, 122, 0.4, 15], [4.8, 30, 34, 108, 0.3], [5.24, 3, 8, 12, 0.1]],
  b: [[0, 1, 0, 0.12], [0.85, 0.3, 1, 0], [2.44, 1, 0.1, 0.1], [3.94, 0, -0.4, -1], [4.34, 0.2, 0.3, 1], [5.2, 1, 0, 0.12]], h: [[0, REST], [0.85, SPLAY], [2.58, FIST], [2.84, SPLAY], [3.7, FIST], [3.92, SPLAY], [4.3, { thumb: 0, index: 1, middle: 1, ring: 1, pinky: 1 }], [5.2, REST]] };
const PXR = { a: [[0, 3, 8, 12, 0.1], [0.04, 40, 10, 70, 0.2, 13], [2.88, 110, 22, 110, 0, 12], [3.08, 160, 4, 10, 0, 16], [3.5, 150, 2, 16, 0], [3.76, 62, 14, 118, 0.2, 16], [3.96, 30, 82, 22, -0.3, 12], [4.34, 42, 40, 122, 0.4, 14], [4.5, 30, 36, 112, 0.3, 15], [4.64, 42, 40, 122, 0.4, 15], [4.94, 96, 10, 22, 0, 14], [5.24, 3, 8, 12, 0.1]],
  b: [[0, 1, 0, 0.12], [3.2, 0, 0.9, 0.5], [3.76, 1, 0, 0.1], [3.94, 0, -0.4, -1], [4.34, 0.2, 0.3, 1], [4.92, 1, 0.1, 0], [5.2, 1, 0, 0.12]], h: [[0, K.GRIP.can], [3.2, SPLAY], [3.34, REST], [3.72, FIST], [3.92, SPLAY], [4.3, { thumb: 0, index: 1, middle: 1, ring: 1, pinky: 1 }], [5.2, REST]] };
// the can held up in front of him (along, back: x out); by his ear; let go of (his own frame: he's turned to face the pile)
const C_CH = { al: [-0.25, 0.05, 0.97], bk: [0.97, 0, 0.25] }, C_UP = { al: [-0.1, 0.9, -0.3], bk: [0.3, 0, -1] }, C_REL = { p: [0.0, 1.94, 0.24], al: [0.1, 0.96, 0.25], bk: [0.2, 0.25, -0.95] }, FACE_IT = new THREE.Quaternion().setFromAxisAngle(Y, -0.84);
const T_LOB = 3.2, LOB = 0.55, CAN_E = [0.9, 0.9, 0];
export function pepsi(em, t) {
  const r = em.c.rag, s = em.kH, D = em.dur || 5.8, yaw = r.yaw, gone = t >= T_LOB;
  const on = ramp(t, 0.02, 0.24), cheers = bump(t, 0.06, 0.24, 0.42, 0.62), up = bump(t, 0.52, 0.84, 2.42, 2.58), glug = ramp(t, 0.85, 2.2), crush = ramp(t, 2.6, 2.7), cock = ramp(t, 2.74, 2.92), shot = ramp(t, 3.06, T_LOB);
  const gulp = Math.max(0, Math.sin((t - 0.9) * 13.5)) * bump(t, 0.9, 1.0, 2.1, 2.26), drops = Math.sin((t - 2.28) * 44) * bump(t, 2.26, 2.3, 2.38, 2.44), squeeze = bump(t, 2.58, 2.66, 2.7, 2.78), watch = bump(t, 3.5, 3.6, 3.7, 3.76);
  const G = B.body(em, t, PX, { y: 0.012 * gulp, nf: -3.5 * gulp + 4 * drops, cf: -1.5 * gulp }, (F) => { jump(F, arc(t, 3.08, 3.42, 0.13 * s) + arc(t, 3.8, 4.02, 0.07 * s)); for (const S of ['L', 'R']) F[S].th = Math.max(F[S].th, 0.42 * watch); F.bob += 0.055 * s * watch;
    F.R.up += 0.24 * s * bump(t, 3.76, 3.84, 3.86, 3.98); F.R.th += 0.3 * bump(t, 3.76, 3.84, 3.86, 3.98); });
  B.arm(em, G, 'L', PXL, { f: 7 * gulp, e: 8 * gulp }); B.arm(em, G, 'R', PXR);
  // the can: out to you, up to his lip, in front of his chest and crushed, by his ear, up and away
  const q = facing(G), A = 0.35 + 1.55 * glug, drink = [0, Math.sin(A), Math.cos(A)];
  if (!gone) { B.take(em, G, 'R', B.near(em, G, lerp(-0.13, -0.08, cheers), 1.22 + 0.14 * cheers - 0.03 * squeeze, 0.32 + 0.16 * cheers - 0.05 * squeeze, _v), HPALM, on * (1 - shot), CAN_E, C_CH.al, C_CH.bk, q);
    B.take(em, G, 'R', K.mouth(em, -0.004 + 0.03 * ramp(t, 2.24, 2.3) + 0.012 * drops, 0.003, _v, G.bob), CAN_RIM, up, CAN_E, drink, [1, 0, 0], q);
    B.take(em, G, 'R', B.near(em, G, -0.17, 1.62, 0.12, _v), HPALM, cock * (1 - shot), [1, 0.35, 0.3], C_UP.al, C_UP.bk, q); }
  B.take(em, G, 'R', K.at(em, ...C_REL.p, _v), HPALM, gone ? 1 - ramp(t, T_LOB, 3.36) : shot, [1, 0.2, 0.3], C_REL.al, C_REL.bk, FACE_IT);
  // his mouth on the back of his left hand
  const wipe = bump(t, 2.44, 2.58, 2.64, 2.8); B.touch(em, G, 'L', K.mouth(em, 0, 0.02, _v, G.bob).addScaledVector(B.way(em, G, 1, 0, 0, _w), (0.05 - 0.1 * ramp(t, 2.54, 2.68)) * s), wipe, [1, 0.1, 0.3], [-0.95, 0.1, 0.25], [0.1, 0.1, -1], -0.014);
  // the pile by his right foot, there from the start
  const pile = em.prop('pile', () => K.mesh(pileGeo(), canMat())), pk = Math.max(0.01, outBack(lin(t, 0, 0.35)) * (1 - lin(t, D - 0.4, D - 0.15)));
  K.onFloor(em, PILE[0], PILE[1], pile.position); pile.rotation.set(0, yaw, 0); pile.scale.setScalar(s * pk); pile.visible = t < D - 0.15;
  const can = em.prop('can', canMesh), ck = Math.max(0.01, outBack(lin(t, 0, 0.25)) * (1 - lin(t, D - 0.4, D - 0.15))); can.visible = t < D - 0.15;
  const cs = (k) => can.scale.set(s * k * (1 + 0.12 * crush), s * k * (1 - 0.55 * crush), s * k * (1 - 0.18 * crush));
  if (!gone) { K.hold(em, can, 'R', CAN_AT, null, CAN_Q); K.late(em, () => cs(ck)); }
  else { // (lobbed: from where it left his hand, an arc onto the top of the pile, turning over twice; then it lies there)
    const own = (v) => _w2.set(-v[0], v[1], v[2]).applyQuaternion(FACE_IT).toArray();
    can.userData.hold = null; const P0 = heldAt(em, K.at(em, ...C_REL.p, _v2), HPALM, own(C_REL.al), own(C_REL.bk), CAN_AT, CAN_Q, _v3, _q3);
    const top = K.onFloor(em, PILE[0], PILE[1], _v); top.y += (PILE_TOP + 0.037) * s; const k = lin(t, T_LOB, T_LOB + LOB);
    can.position.lerpVectors(P0, top, k).addScaledVector(UP, Math.sin(Math.PI * k) * 0.72 * s);
    can.quaternion.slerpQuaternions(_q3, _q2.setFromAxisAngle(Y, yaw + 0.4).multiply(_q.setFromAxisAngle(Z, Math.PI / 2)), ramp(k, 0, 1)).multiply(_q.setFromAxisAngle(X, Math.PI * 4 * k)); cs(ck); }
  K.face(em, { jaw: Math.max(0.3 * up * (1 - 0.4 * glug), K.talk(t, 2.62, 0.3, 0.4), K.talk(t, 3.85, 1.0), 0.3 * cheers, 0.5 * ramp(t, 2.24, 2.3) * up), shut: 0.7 * glug * up + 0.7 * squeeze, brow: 0.3 * glug * up - 0.5 * squeeze + 0.3 * bump(t, 3.2, 3.3, 3.7, 3.76) + 0.5 * ramp(t, 3.76, 3.85), smile: 0.5 * cheers + 0.7 * ramp(t, 3.76, 3.85) });
  em.at(t, 0.9, 'g', () => em.say('', null, 'slurp')); em.at(t, 2.62, 'c', () => em.say('CRUNCH!', null, 'crunch'));
  em.at(t, T_LOB + LOB, 'l', () => em.say('', null, 'clack')); em.at(t, 3.85, 'p', () => em.say('THAT\'S 4,000, LADS', null, 'coin'));
  if (!gone) G.hand.R = crush > 0.5 ? K.GRIP.fist : K.GRIP.can;
  return B.done(em, G, { full: true });
}

// ---------------------------------------------------------------- BARGAIN BUCKET
// the bucket: red and white stripes, a white band top and bottom, KFC and BARGAIN BUCKET on a red badge each side;
// piled up with fried chicken
const bucketTex = () => K.tex('eth_bucket', 768, 256, (c, w, h) => { for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#c8102e'; c.fillRect(i * w / 32, 0, w / 32 + 1, h); }
  c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.04, w, h * 0.07); c.fillRect(0, h * 0.89, w, h * 0.11);
  for (const cx of [w * 0.25, w * 0.75]) { K.rrect(c, cx - 104, h * 0.25, 208, h * 0.5, 20); c.fillStyle = '#c8102e'; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.stroke();
    K.txt(c, 'KFC', cx, h * 0.42, 62, '#ffffff'); K.txt(c, 'BARGAIN BUCKET', cx, h * 0.62, 24, '#ffffff', { max: 184 }); } });
const BKT = [[0.0001, -0.11], [0.094, -0.11], [0.096, -0.105], [0.128, 0.105], [0.134, 0.112], [0.131, 0.114], [0.124, 0.108], [0.092, -0.1], [0.0001, -0.1]];
const bucketGeo = () => K.geo('eth_bkt', () => { const g = K.lathe(BKT, 32), U = g.attributes.uv, n = BKT.length;
  for (let i = 0; i < U.count; i++) { const j = i % n; U.setY(i, j === 2 ? 0 : j === 3 ? 1 : 0.92); }      // (the print on the outside, white elsewhere)
  return g; });
// fried chicken: a crumbed, lumpy drumstick (the meat narrowing to the bone, crumbs all over) and its bone and
// knuckle; bitten once, twice (the meat inside showing). Meat at the origin, the bone up +y
const CRUST = 0xb8692a, MEAT_IN = 0xf0d9b5;
function meatParts(bite) { const R = K.rnd(3), cut = [-9, -0.026, -0.004][bite], sl = [0, 0.25, 0.3][bite], thin = [1, 1, 0.86][bite], parts = [];
  const m = new THREE.SphereGeometry(0.034, 16, 12); m.scale(1, 1.4, 1); const P = m.attributes.position, col = new Float32Array(P.count * 3), cr = new THREE.Color(CRUST), ci = new THREE.Color(MEAT_IN);
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const n = 1 + 0.07 * Math.sin(x * 210 + y * 130) * Math.cos(z * 190 - y * 80), tp = y > 0 ? 1 - 0.5 * Math.pow(y / 0.0476, 1.5) : 1;
    x *= n * tp * thin; z *= n * tp * thin; const yc = cut + sl * x, c = y < yc ? ci : cr; if (y < yc) y = yc; P.setXYZ(i, x, y, z); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  m.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.deleteAttribute('uv'); m.computeVertexNormals(); parts.push(m.toNonIndexed()); m.dispose();
  for (let i = 0; i < 16; i++) { const a = R() * 7, y = (R() - 0.5) * 0.075, rad = 0.031 * (y > 0 ? 1 - 0.5 * Math.pow(y / 0.0476, 1.5) : 1) * thin, x = Math.cos(a) * rad, sz = 0.008 + R() * 0.006;
    if (y - sz < cut + sl * x + 0.004) continue; parts.push(part(new THREE.SphereGeometry(sz, 6, 4), R() > 0.5 ? 0xc9802f : 0x9a531c, [x, y, Math.sin(a) * rad])); }
  return parts; }
const boneParts = () => [part(new THREE.CylinderGeometry(0.0062, 0.0085, 0.052, 8), 0xf1e6d2, [0, 0.062, 0]), part(new THREE.SphereGeometry(0.0115, 8, 6), 0xf4ead8, [-0.004, 0.091, 0]), part(new THREE.SphereGeometry(0.0095, 8, 6), 0xf4ead8, [0.006, 0.094, 0])];
const meatGeo = (b) => K.geo('eth_meat' + b, () => merge(meatParts(b)));
const boneGeo = () => K.geo('eth_boneG', () => merge(boneParts()));
const drumGeo = () => K.geo('eth_drum', () => merge([...meatParts(0), ...boneParts()]));
const gnawedGeo = () => K.geo('eth_gnawed', () => merge([...boneParts(), part(new THREE.SphereGeometry(0.014, 8, 6), 0xa86a3a, [0, 0.03, 0], [0, 0, 0], [1, 1.3, 1]), part(new THREE.SphereGeometry(0.009, 6, 4), 0xe8cfa6, [0.006, 0.022, 0.006])]));
const N_PIECE = 9;
function bucketMesh() { const g = new THREE.Group(); g.add(K.mesh(bucketGeo(), K.lamb('eth_bktM', { map: bucketTex() })));
  for (let i = 0; i < N_PIECE; i++) { const d = K.mesh(drumGeo(), K.VC()), rad = i % 3 ? 0.06 : 0.02; d.position.set(Math.cos(i * 2.4) * rad, 0.1 + (i % 3) * 0.02, Math.sin(i * 2.4) * rad); d.rotation.set(Math.sin(i) * 1.1 + 0.4, i * 1.7, Math.cos(i) * 1.1); d.name = 'piece' + i; g.add(d); }
  return g; }
function drumMesh() { const g = new THREE.Group(), m = K.mesh(meatGeo(0), K.VC()); m.name = 'meat'; g.add(m); g.add(K.mesh(boneGeo(), K.VC())); return g; }
// held: the bucket on his left palm (palm up, a badge to the front); a drumstick by its bone in his right fist, the
// meat out by his thumb, bitten at its tip
const B_PALM = [0, -0.025, -0.07], BKT_Q = eq([Math.PI, Math.PI / 2, 0]), BKT_AT = atFor(B_PALM, [0, -0.11, 0], BKT_Q), B_AL = [-0.2, 0.05, 0.98], B_BK = [0, -1, 0.05], B_PT = [0.1, 1.0, 0.32];
const DRUM_Q = eq([0, 0, -Math.PI / 2]), DRUM_AT = atFor([0, -0.02, -0.065], [0, 0.075, 0], DRUM_Q), BITE_AT = atOf(DRUM_AT, [0, -0.044, 0], DRUM_Q);
const K_IN = { al: [-0.2, -0.7, 0.68], bk: [0.3, 0.65, 0.7] }, K_EAT = { al: [-0.8, 0.55, 0.25], bk: [-0.1, 0.25, 0.96] }, K_TOSS = { p: [-0.34, 1.7, -0.06], al: [-0.1, 0.85, -0.5], bk: [0.4, 0.4, 0.8] };
const K_LICK = { al: [-0.15, 0.75, -0.6], bk: [-0.05, 0.6, 0.8] }, POINT = { thumb: 0.65, index: 0.05, middle: 0.95, ring: 1, pinky: 1 };
const T0 = 0.2, CYC = 1.2, NC = 4, T_TOSS = 0.88;
// four drumsticks, a bit over a second each: in up to the wrist, his whole weight down with it; the meat torn off against his own teeth, twice, his head going back as the hand goes out; chewed on the
// move, one foot and the other; the bone slung back over his shoulder with a twist, up on that toe. The first stood there; BARGAIN BUCKET | 1.4 FOR ONE: a step at you with it | 2.6 ANOTHER ONE: two
// little hops of joy | 3.8 SAVE SOME? NO: round away from you with the bucket hugged to him, shaking his head | 5.0 back round, his finger licked, leaning into it | 5.55 a kiss of his fingers, flung away
const KX = { go: [[0, 0, 0, 0], [1.36, 0, 0, 0.1], [2.5, 0, 0, 0.02], [3.74, 0.06, -0.03, -0.06, 11], [4.96, 0, -0.02, 0, 11], [5.12, 0.03, -0.05, 0.02], [5.5, -0.03, -0.03, -0.03, 12], [5.72, 0, 0.01, 0.06, 14], [6.0, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [1.36, 0, 12, 0], [2.5, 0, 0, 0], [3.74, 0, 40, 0, 11], [4.96, 0, 0, 0, 11], [5.12, 10, -10, 5], [5.5, -6, 10, -6, 12], [5.72, 8, -6, 0, 14], [6.0, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.1, 6, 0, 0], [3.74, 8, 12, 4, 11], [4.96, 4, 0, 0, 11], [5.12, 12, -4, -6], [5.5, -12, 4, 6, 12], [5.72, 10, -12, 0, 15], [6.0, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.1, 12, 0, 0], [3.74, 4, -14, 0, 11], [4.96, 6, 0, 0], [5.12, 8, 0, 8], [5.5, -14, -6, 0, 11], [5.72, 4, 8, -6, 14], [6.0, 0, 0, 0]],
  L: [[0.1, 0.24, 0.04, 0, 0.05], [1.34, 1.5, 0, 0.14, 0.07], [2.42, 2.58, 0, -0.14, 0.06], [3.66, 3.84, 0.04, -0.06, 0.07, 36], [4.9, 5.08, -0.04, 0.06, 0.07, -36], [5.66, 5.8, 0, 0.1, 0.07], [5.98, 6.12, -0.04, -0.1, 0.05]], R: [[0.3, 0.42, -0.03, 0, 0.05], [1.52, 1.68, 0, 0.1, 0.06], [2.56, 2.7, 0, -0.1, 0.06], [3.8, 3.96, 0.1, 0.06, 0.07, 36], [5.04, 5.2, -0.1, -0.06, 0.07, -36], [6.1, 6.24, 0.03, 0, 0.05]] };
const KXR = { a: [[0, 3, 8, 12, 0.1], [0.06, 40, 20, 84, 0.3, 13], [5.06, 40, 20, 100, 0.2, 12], [5.6, 60, 30, 110, 0.4, 14], [5.74, 78, 46, 24, -0.3, 16], [6.0, 3, 8, 12, 0.1]], b: [[0, 1, 0, 0.12], [5.68, -0.2, -0.3, -1], [6.0, 1, 0, 0.12]], h: [[0, REST], [5.66, SPLAY], [6.0, REST]] };
const KXL = { a: [[0, 3, 8, 12, 0.1], [0.04, 34, 12, 78, 0.5, 13], [6.0, 3, 8, 12, 0.1]], h: [[0, K.GRIP.cradle], [6.1, REST]] };
export function kfc(em, t) {
  const r = em.c.rag, s = em.kH, D = em.dur || 6.5, yaw = r.yaw, tc = t - T0, n = Math.max(0, Math.min(NC - 1, Math.floor(tc / CYC))), live = tc >= 0 && tc < NC * CYC, c = live ? (tc - n * CYC) / CYC : 0;
  const wB = live ? ramp(c, 0, 0.14) * (1 - ramp(c, 0.2, 0.32)) : 0, wM = live ? ramp(c, 0.21, 0.35) * (1 - ramp(c, 0.74, 0.84)) : 0, wT = live ? ramp(c, 0.78, T_TOSS) * (1 - ramp(c, 0.93, 1)) : 0;
  const bites = c < 0.44 ? 0 : c < 0.6 ? 1 : 2, chew = live && c > 0.44 && c < 0.8 ? Math.abs(Math.sin((c - 0.44) * CYC * Math.PI * 4.5)) : 0;
  const lick = bump(t, 5.02, 5.22, 5.5, 5.64), drag = ramp(t, 5.24, 5.5), on = ramp(t, 0.02, 0.26) * (1 - ramp(t, D - 0.45, D - 0.18)), no = Math.sin((t - 4.3) * 21) * bump(t, 4.3, 4.4, 4.9, 5.0), hug = bump(t, 3.72, 3.94, 4.9, 5.1);
  // the dig, the two tugs, the sling (each on the same beat of every round), and his feet going as he chews: one hip and the other
  const dig = live ? pulse(c, 0.02, 0.26) : 0, tug = live ? pulse(c, 0.45, 0.13) + pulse(c, 0.61, 0.15) : 0, fling = live ? bump(c, 0.76, 0.87, 0.9, 1.02) : 0, rock = B.sway(t, 1 / CYC, T0 + 0.1, 4.95), rk2 = B.sway(t, 1 / CYC, T0 + 0.1, 4.95, 0.08);
  const G = B.body(em, t, KX, { x: 0.055 * rock + 0.03 * fling * -1, y: -0.085 * dig - 0.02 * tug, hf: 12 * dig - 5 * tug, hs: 7 * rock, hy: 7 * rk2 - 14 * fling, cf: 12 * dig - 11 * tug - 9 * fling, cs: -7 * rk2, cy: 6 * dig - 20 * fling, nf: 12 * dig - 15 * tug * 1, ny: -16 * fling + 20 * no, ns: 6 * rk2 * (1 - dig) },
    (F) => { jump(F, (arc(t, 3.02, 3.24, 0.07) + arc(t, 3.3, 3.54, 0.08)) * s); F.L.up += 0.045 * s * fling; F.L.th += 0.45 * fling; const k = Math.max(0, -Math.sin(2 * Math.PI * (t - T0 - 0.1) / CYC)) * (live ? 1 : 0) * (n === 3 || n === 0 ? 1 : 0); F.L.up += 0.05 * s * Math.max(0, k - 0.45); });
  B.arm(em, G, 'L', KXL); B.arm(em, G, 'R', KXR);
  const q = facing(G);
  // the bucket on his left palm, out in front of his belly; up to meet his hand; hugged in, away from you
  const bp = B.near(em, G, B_PT[0] - 0.02 * hug, B_PT[1] + 0.035 * dig + 0.03 * hug - 0.02 * Math.abs(rock), B_PT[2] + 0.02 + 0.05 * dig, _v5).clone(); B.take(em, G, 'L', bp, B_PALM, on, [1, 0.6, -0.2], [0.2, 0.05, 0.98], [0, -1, 0.05], q);
  const top = _v.copy(bp).addScaledVector(UP, (0.235 - 0.03 * dig) * s);
  B.take(em, G, 'R', top, DRUM_AT, wB * on, [1, 0.3, -0.2], K_IN.al, K_IN.bk, q);
  // (torn off: the hand goes one way and his head the other)
  B.take(em, G, 'R', K.mouth(em, 0.016 - 0.05 * tug, -0.006 + 0.05 * tug, _v2, G.bob), BITE_AT, wM, [0.9, 0.8, 0.1], K_EAT.al, K_EAT.bk, q);
  B.take(em, G, 'R', K.at(em, K_TOSS.p[0] + (n === 3 ? 0.08 : 0), K_TOSS.p[1], K_TOSS.p[2] + (n === 1 ? 0.1 : n === 3 ? 0.14 : 0), _v2), DRUM_AT, wT, [1, 0.2, -0.3], K_TOSS.al, K_TOSS.bk, q);
  B.take(em, G, 'R', K.mouth(em, 0.01 - 0.012 * drag, -0.004 + 0.05 * drag, _v2, G.bob), [-0.024, -0.006, -0.165 + 0.03 * drag], lick, [0.9, 0.9, 0.1], K_LICK.al, K_LICK.bk, q);
  const b = em.prop('bucket', bucketMesh); b.visible = t < D - 0.15; b.userData.k = Math.max(0.01, outBack(lin(t, 0, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15)));
  K.hold(em, b, 'L', BKT_AT, null, BKT_Q);
  const taken = !live ? (tc < 0 ? 0 : NC) : n + (c > 0.17 ? 1 : 0); for (let i = 0; i < N_PIECE; i++) { const p = b.getObjectByName && b.getObjectByName('piece' + i); if (p) p.visible = i >= taken; }
  // the drumstick in his hand (bitten), out of the bucket at 0.17 of each round, gone at the flick
  const d = em.prop('drum', drumMesh); d.visible = live && c > 0.17 && c < T_TOSS; const meat = d.getObjectByName && d.getObjectByName('meat'); if (meat) meat.geometry = meatGeo(bites);
  K.hold(em, d, 'R', DRUM_AT, null, DRUM_Q);
  // the bones flicked away, landing in a heap by his right foot
  for (let i = 0; i < NC; i++) { const bn = em.prop('bone' + i, () => K.mesh(gnawedGeo(), K.VC())), tb = T0 + (i + T_TOSS) * CYC; bn.visible = t > tb && t < D - 0.15; if (!bn.visible) continue;
    const k = lin(t, tb, tb + 0.5), to = K.onFloor(em, -0.32 - 0.08 * Math.sin(i * 2.1), 0.3 + 0.16 * hash(i), _v2), from = K.at(em, K_TOSS.p[0] + (i === 3 ? 0.08 : 0) - 0.04, K_TOSS.p[1] + 0.05, K_TOSS.p[2] + (i === 1 ? 0.1 : i === 3 ? 0.14 : 0), _v3);
    bn.position.lerpVectors(from, to, k).addScaledVector(UP, Math.sin(Math.PI * k) * 0.3 * s + 0.015 * s * k);
    bn.rotation.set(Math.PI / 2 * k + (1 - k) * 7, i * 1.7 + yaw, (1 - k) * 4); bn.scale.setScalar(s * Math.max(0.01, 1 - lin(t, D - 0.4, D - 0.15))); }
  K.face(em, { jaw: Math.max(0.6 * wM * (bites === 0 ? ramp(c, 0.36, 0.43) : 0.25 + 0.4 * chew), 0.35 * lick, 0.5 * bump(t, 5.6, 5.7, 5.8, 5.95)), shut: 0.5 * wM * tug + 0.3 * wM * chew + 0.6 * lick, brow: 0.25 + 0.2 * lick - 0.7 * hug, smile: 0.3 + 0.5 * ramp(t, 5.0, 5.3) });
  for (let i = 0; i < NC; i++) { const tb = T0 + i * CYC; em.at(t, tb + 0.44 * CYC, 'b' + i, () => em.say([' BARGAIN BUCKET', 'FOR ONE.', 'ANOTHER ONE', 'SAVE SOME? NO.'][i], null, 'crunch')); em.at(t, tb + 0.6 * CYC, 'c' + i, () => em.say('', null, 'crunch')); }
  em.at(t, T0 + NC * CYC + 0.15, 'l', () => em.say('FINGER LICKIN\''));
  if (lick > 0.3) G.hand.R = POINT; else if (d.visible || wB > 0.5) G.hand.R = K.GRIP.pinch;
  return B.done(em, G, { full: true });
}

// ---------------------------------------------------------------- HALA MADRID
// the scarf: white, purple and gold stripes along its edges, HALA MADRID, a fringe at each end (cut out of the picture)
const scarfTex = () => K.tex('eth_scarf', 1024, 128, (c, w, h) => { c.clearRect(0, 0, w, h); const fx = 40;
  c.fillStyle = '#ffffff'; c.fillRect(fx, 0, w - 2 * fx, h); c.fillStyle = '#5b2a86'; c.fillRect(fx, 0, w - 2 * fx, 16); c.fillRect(fx, h - 16, w - 2 * fx, 16); c.fillStyle = '#d4af37'; c.fillRect(fx, 16, w - 2 * fx, 6); c.fillRect(fx, h - 22, w - 2 * fx, 6);
  for (const x of [fx + 26, w - fx - 46]) { c.fillStyle = '#5b2a86'; c.fillRect(x, 22, 20, h - 44); c.fillStyle = '#d4af37'; c.fillRect(x + 24, 22, 6, h - 44); c.fillRect(x - 10, 22, 6, h - 44); }
  K.txt(c, 'HALA MADRID', w / 2, h / 2 + 2, 66, '#5b2a86', { max: w - 2 * fx - 170 });
  for (const x0 of [0, w - fx]) for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#5b2a86' : '#ffffff'; c.fillRect(x0 + (x0 ? 2 : 6), 6 + i * 10, fx - 8, 5); } });
const scarfGeo = () => K.geo('eth_scarfG', () => { const g = new THREE.PlaneGeometry(1.0, 0.13, 24, 1), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setY(i, P.getY(i) - 0.045 * (1 - (2 * x) ** 2)); P.setZ(i, 0.018 * Math.sin(x * 9)); } g.computeVertexNormals(); return g; });      // (sagging a little between his hands)
// the shirt: white, purple at the collar, the cuffs and down the sides, the airline across it, a crest of our own, ETHAN 15 on his back
const RMF = 'Arial Black, Arial, sans-serif', PURP = '#5b2a86', alongArm = (p, J, E) => { const x = E.x - J.x, y = E.y - J.y, z = E.z - J.z; return ((p.x - J.x) * x + (p.y - J.y) * y + (p.z - J.z) * z) / (x * x + y * y + z * z); };
function rmShirt(rag) {
  const D2 = Object.fromEntries(rag.defs.map((d) => [d.name, d])), kH = rag.height / 1.68, neck = D2.head.a.y, nz = D2.head.a.z, hem = D2.uLegL.a.y - 0.07 * kH, elbow = Math.min(Math.abs(D2.uArmL.b.x), Math.abs(D2.uArmR.b.x)) + 0.02 * kH;
  return {
    cut: (p, w) => { const arm = w.uArmL + w.uArmR, fore = w.lArmL + w.lArmR + (w.hand || 0), S = Math.sign(p.x) === Math.sign(D2.uArmL.a.x) ? 'L' : 'R', sleeve = Math.min(arm > 0.35 ? (0.8 - alongArm(p, D2['uArm' + S].a, D2['uArm' + S].b)) * 0.25 : 1, elbow - Math.abs(p.x));
      return Math.min(p.y - hem, sleeve, Math.max(Math.hypot(p.x, p.z - nz) - 0.092 * kH, neck - 0.055 * kH - p.y), (0.35 - fore) * 0.2, (0.3 - w.head) * 0.2); },
    off: 0.017, press: [0.014 * kH, 1.33 * kH, 0.062 * kH, 0.09 * kH], seam: 'back', size: 512, color: '#f1f1ee', inner: '#cfcfcb', shininess: 14, specular: 0x202020, bumpScale: 0.6,
    rim: { r: 0.003, w: 0.009, color: PURP, stitch: '#d4af37' },
    paint: (g, P2) => {
      const m = P2.ppm; g.fillStyle = 'rgba(40,40,70,0.05)'; for (let y = 0; y < P2.h; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < P2.w; x += 4) g.fillRect(x, y, 2, 2);      // (the knit)
      const word = (txt, cx, cy, cap, maxW, col, wt = 900) => { let px = cap * m / 0.72; g.font = `${wt} ${px}px ${RMF}`; const ww = g.measureText(txt).width; if (ww > maxW * m) { px *= maxW * m / ww; g.font = `${wt} ${px}px ${RMF}`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(txt, cx, P2.y(cy)); };
      // a thin purple and gold band round him low down
      for (const [y, h, c] of [[hem + 0.055 * kH, 0.016, PURP], [hem + 0.037 * kH, 0.005, '#d4af37']]) { g.fillStyle = c; g.fillRect(0, P2.y(y), P2.w, h * kH * m); }
      word('Emirates', P2.frontX(0), neck - 0.25 * kH, 0.046 * kH, 0.29 * kH, '#1d2352', 700); word('FLY BETTER', P2.frontX(0), neck - 0.298 * kH, 0.018 * kH, 0.15 * kH, '#1d2352', 700);
      // the crest over his heart: a round one with a crown on
      const cx = P2.frontX(0.1 * kH), cy = P2.y(neck - 0.145 * kH), s = 0.034 * kH * m; g.fillStyle = '#d4af37'; g.beginPath(); g.arc(cx, cy, s, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, s * 0.8, 0, 7); g.fill();
      g.save(); g.beginPath(); g.arc(cx, cy, s * 0.8, 0, 7); g.clip(); g.translate(cx, cy); g.rotate(-0.7); g.fillStyle = PURP; g.fillRect(-s, -s * 0.17, 2 * s, s * 0.34); g.restore(); g.fillStyle = '#d4af37'; g.beginPath(); g.moveTo(cx - 0.5 * s, cy - 0.95 * s); g.lineTo(cx - 0.62 * s, cy - 1.6 * s); g.lineTo(cx - 0.28 * s, cy - 1.25 * s); g.lineTo(cx, cy - 1.75 * s); g.lineTo(cx + 0.28 * s, cy - 1.25 * s); g.lineTo(cx + 0.62 * s, cy - 1.6 * s); g.lineTo(cx + 0.5 * s, cy - 0.95 * s); g.fill();
      for (const bx of [P2.backX(0), P2.backX(0) - 2 * P2.Href * m]) { word('ETHAN', bx, neck - 0.12 * kH, 0.046 * kH, 0.28 * kH, PURP); word('15', bx, neck - 0.3 * kH, 0.2 * kH, 0.26 * kH, PURP); }
    } };
}
// the big-eared cup: a stepped base, the stem, the bowl, two huge handles; polished silver. Its base at the origin
const cupGeo = () => K.geo('eth_cup', () => { const parts = [K.lathe([[0.0001, 0], [0.105, 0], [0.105, 0.03], [0.09, 0.035], [0.088, 0.07], [0.07, 0.075], [0.065, 0.1], [0.04, 0.12], [0.03, 0.2], [0.028, 0.26], [0.045, 0.28], [0.08, 0.31], [0.13, 0.37], [0.155, 0.45], [0.16, 0.5], [0.152, 0.505], [0.0001, 0.48]], 36)];
  for (const sx of [-1, 1]) parts.push(K.tube([[sx * 0.09, 0.32, 0], [sx * 0.17, 0.235, 0], [sx * 0.26, 0.22, 0], [sx * 0.31, 0.3, 0], [sx * 0.31, 0.44, 0], [sx * 0.27, 0.56, 0], [sx * 0.2, 0.6, 0], [sx * 0.155, 0.5, 0]], 0.0135, 48, 8));
  for (const p of parts) p.deleteAttribute('uv'); return merge(parts); });
const EAR = [0.287, 0.245, 0];      // (held low on its ears: lifted high, the base clears his head)
const confGeo = () => K.geo('eth_conf', () => new THREE.PlaneGeometry(0.03, 0.045));
const confMat = (i) => K.lamb('eth_conf' + (i % 3), { color: [0xffffff, 0xd4af37, 0x5b2a86][i % 3], side: THREE.DoubleSide });
// 0.1 the scarf up, stretched tight, and he's off: one side and the other, each foot off the floor in turn, the scarf tipping the other way | 1.2 jumping with it | 1.95 it's gone: down to the floor for
// the cup, both ears | 2.1 makes them wait: shaken low, once, twice, three times | 2.4 UP with a leap | 2.8 shown to that side, and that side, another jump | 3.7 THE KINGS OF EUROPE: down to his chest,
// a kiss | 4.25 back up, marching with it, knees high, round one way and the other | 5.5 a last big pump | 5.75 down
const HX = { go: [[0, 0, 0, 0], [0.06, 0, -0.05, 0.02], [0.3, 0, 0, 0.02], [1.94, 0, -0.34, -0.06, 12], [2.3, 0, -0.37, -0.04, 15], [2.37, 0, 0, 0.02, 18], [2.84, 0.07, -0.04, 0, 13], [3.2, -0.07, -0.04, 0], [3.62, 0, -0.03, 0.02], [3.96, 0, -0.06, 0.02], [4.2, 0, -0.14, 0, 13], [4.32, 0, 0, 0.02, 16], [5.4, 0, -0.14, 0, 13], [5.54, 0, 0, 0.03, 16], [5.9, 0, 0, 0]],
  hips: [[0, 0, 0, 0], [0.06, 8, 0, 0], [0.3, -4, 0, 0], [1.94, 48, 0, 0, 12], [2.36, -3, 0, 0, 17], [2.84, -4, 22, 6, 12], [3.2, -4, -22, -6, 12], [3.62, 4, 0, 0], [3.84, 10, 0, 0, 12], [4.2, 16, 0, 0, 13], [4.32, -3, 0, 0, 15], [4.5, -3, 22, 0], [5.0, -3, -22, 0], [5.4, 14, 0, 0, 13], [5.54, -4, 0, 0, 15], [5.9, 0, 0, 0]],
  chest: [[0, 0, 0, 0], [0.06, 8, 0, 0], [0.3, -8, 0, 0], [1.94, 16, 0, 0, 12], [2.38, -5, 0, 0, 16], [2.84, -5, 14, -6, 12], [3.2, -5, -14, 6, 12], [3.62, 6, 0, 0], [3.84, 22, 0, 0, 13], [4.08, 2, 0, 0], [4.2, 14, 0, 0, 13], [4.32, -6, 0, 0, 15], [4.5, -4, 10, 0], [5.0, -4, -10, 0], [5.4, 12, 0, 0, 13], [5.54, -7, 0, 0, 15], [5.9, 0, 0, 0]],
  head: [[0, 0, 0, 0], [0.06, 4, 0, 0], [0.3, -14, 0, 0], [1.94, -26, 0, 0, 12], [2.16, -34, 10, 0], [2.28, -34, -10, 0], [2.42, -18, 0, 0, 14], [2.84, -8, 16, 6], [3.2, -8, -16, -6], [3.66, 8, 0, 8], [3.86, 32, 0, 0, 13], [4.08, -4, 0, 0, 13], [4.32, -16, 0, 0, 14], [4.5, -8, 12, 4], [5.0, -8, -12, -4], [5.54, -18, 0, 0, 14], [5.9, 0, 0, 0]],
  L: [[0.06, 0.2, 0.06, 0, 0.05], [2.74, 2.9, 0, 0, 0.1], [5.9, 6.04, -0.06, 0, 0.05]], R: [[0.14, 0.28, -0.06, 0, 0.05], [3.1, 3.26, 0, 0, 0.1], [5.98, 6.12, 0.06, 0, 0.05]], heels: 0.6 };
const HXA = { a: [[0, 3, 8, 12, 0.1], [0.04, 120, 34, 50, 0, 12], [1.94, 60, 20, 30, 0.1, 13], [2.42, 120, 30, 40, 0, 14], [5.8, 50, 30, 50, 0], [5.95, 3, 8, 12, 0.1]], h: [[0, REST], [0.1, K.GRIP.pole], [5.86, REST]] };
const H_SC = { al: [0.15, 0.95, 0.25], bk: [0, 0.1, -1] }, H_UP = { al: [-0.25, 0.9, 0.2], bk: [0.95, 0.25, -0.05] }, H_LOW = { al: [-0.4, 0.15, 0.9], bk: [0.95, 0.2, 0.25] };
// how high the cup's base is (metres on a 1.68m body), how far in front of him and to his left (up past his face at arm's length, then in over his head)
const CUP_Y = [[0, 0.5], [2.0, 0.44], [2.42, 1.84, 14], [3.62, 0.94, 11], [4.2, 0.9, 12], [4.32, 1.84, 14], [5.32, 1.3, 13], [5.5, 1.86, 15], [5.84, 1.04, 12]];
const CUP_Z = [[0, 0.4, 0], [2.0, 0.42, 0], [2.3, 0.5, 0, 14], [2.56, 0.08, 0, 15], [3.58, 0.42, 0, 15], [3.8, 0.28, 0, 13], [4.16, 0.46, 0, 13], [4.44, 0.08, 0, 15], [5.2, 0.48, 0, 15], [5.48, 0.1, 0, 15], [5.8, 0.48, 0, 15]], _cp = [0, 0];
export function hala(em, t) {
  const r = em.c.rag, s = em.kH, D = em.dur || 6.2, yaw = r.yaw;
  const scarfK = ramp(t, 0.08, 0.36) * (1 - ramp(t, 1.86, 2.04)), cupIn = ramp(t, 1.98, 2.2), lift = ramp(t, 2.36, 2.6), gone = 1 - ramp(t, D - 0.42, D - 0.14), S1 = B.sway(t, 1.25, 0.4, 1.95), S2 = B.sway(t, 1.25, 0.4, 1.95, 0.07);
  const tease = Math.sin((t - 2.06) * 2 * Math.PI / 0.115) * bump(t, 2.06, 2.12, 2.32, 2.4), m = (t - 4.44) / 0.24, mar = bump(t, 4.4, 4.5, 5.28, 5.4), M1 = Math.sin(Math.PI * m) * mar, pump = Math.abs(Math.sin(Math.PI * m)) * mar;
  const G = B.body(em, t, HX, { x: 0.075 * S1 + 0.045 * M1 - 0.012 * tease, y: -0.045 * (1 - Math.abs(S1)) * scarfK - 0.03 * (1 - pump) * mar, hs: 10 * S1 + 5 * M1, hy: 5 * S2, cs: -12 * S2 - 5 * M1, cy: -6 * S2, cf: 3 * tease, nf: 3 * tease, ns: 9 * S2 }, (F) => {
    for (const [S, k, l] of [['R', S1, M1], ['L', -S1, -M1]]) { const u = Math.max(0, k - 0.4) * 1.6, v = Math.max(0, l - 0.1); F[S].up += (0.085 * u + 0.25 * v) * s; F[S].th += 0.35 * u + 0.5 * v; F[S].z += 0.05 * v * s; }
    jump(F, (arc(t, 1.2, 1.44, 0.07) + arc(t, 1.56, 1.84, 0.09) + arc(t, 2.44, 2.82, 0.17) + arc(t, 3.36, 3.6, 0.07) + arc(t, 4.32, 4.44, 0.02) + arc(t, 5.54, 5.84, 0.12)) * s); });
  for (const S of ['L', 'R']) B.arm(em, G, S, HXA);
  KC.wear(em, em.prop('rm_shirt', () => KC.garment(em, 'rm_shirt', rmShirt(r))), ramp(t, 0, 0.3) * (1 - ramp(t, D - 0.28, D)));
  // the scarf: stretched between his hands above his head (held by its top edge, his fingers over it), tipped against his sway
  const sc = em.prop('scarf', () => K.mesh(scarfGeo(), K.lamb('eth_scarfM', { map: scarfTex(), side: THREE.DoubleSide, alphaTest: 0.5 }))), roll = 0.3 * B.sway(t, 1.25, 0.4, 1.95, 0.11), q = facing(G);
  const sq = _q2.setFromAxisAngle(Y, yaw).multiply(q).multiply(_q.setFromAxisAngle(Z, roll)), sp = B.near(em, G, -0.05 * S2, 1.85 + G.bob / s - G.y, 0.11, _v);
  sc.visible = scarfK > 0.02; sc.position.copy(sp); sc.quaternion.copy(sq); sc.scale.setScalar(s * Math.max(0.01, scarfK));
  for (const [S, sx] of [['L', 1], ['R', -1]]) B.take(em, G, S, _v2.set(sx * 0.44 * scarfK, 0.043, 0.004).multiplyScalar(s).applyQuaternion(sq).add(sp), [0, -0.03, -0.065], Math.min(1, scarfK * 1.5), [1, 0.2, -0.1], H_SC.al, H_SC.bk, q);
  // the cup: up off the floor by its ears, shaken, lifted high as his arms go, down for a kiss, and up again
  const cup = em.prop('cup', () => K.mesh(cupGeo(), K.phong('eth_silver', { color: 0xd9dee4, shininess: 140, specular: 0xffffff }))); const cy = B.val(t, CUP_Y, 13, 0.74); B.track(t, CUP_Z, 2, _cp, 13, 0.85);
  const low = ramp(cy, 1.5, 1.0), rollC = 0.16 * tease + 0.12 * M1, cq = _q3.setFromAxisAngle(Y, yaw).multiply(facing(G, 0.1 * low * lift, rollC)), ck = Math.max(0.01, outBack(cupIn) * gone), cp = B.near(em, G, 0.02 * tease + _cp[1], 0, _cp[0], _v3); cp.y = K.floorY(r.root.x, r.root.z) + (cy + 0.03 * tease + 0.05 * pump) * s + Math.max(0, G.bob);
  const earW = (sx, o) => o.set(sx * EAR[0] * ck, EAR[1] * ck, EAR[2]).multiplyScalar(s).applyQuaternion(cq).add(cp), al = dirN(H_UP.al, H_LOW.al, low), bk = dirN(H_UP.bk, H_LOW.bk, low), e = facing(G), own = (v, sx) => _w2.set(sx * v[0], v[1], v[2]).applyQuaternion(e).toArray();
  for (let i = 0; i < 3 && cupIn > 0; i++) { let ex = 0; for (const [S, sx] of [['L', 1], ['R', -1]]) ex = Math.max(ex, overReach(em, S, earW(sx, _v2), [0, -0.02, -0.062], own(al, sx), own(bk, sx), G.bob)); if (cy > 1.2) cp.y -= Math.max(0, ex - 0.09 * s) * 1.05; else { cp.y += ex * 0.8; cp.addScaledVector(B.way(em, G, 0, 0, 1, _w), -ex * 0.5); } }      // (as far as his arms go: and his shoulders come up with them)
  cup.visible = cupIn > 0.02 && gone > 0.02; cup.position.copy(cp); cup.quaternion.copy(cq); cup.scale.setScalar(s * ck);
  for (const [S, sx] of [['L', 1], ['R', -1]]) B.take(em, G, S, earW(sx, _v2), [0, -0.02, -0.062], cupIn * gone, [1, 0.4, -0.1], al, bk, e);
  for (let i = 0; i < 24; i++) { const cf = em.prop('cf' + i, () => K.mesh(confGeo(), confMat(i))), k = (t * 0.45 + hash(i)) % 1, a = hash(i + 40) * Math.PI * 2, rad = 0.4 + 0.75 * hash(i + 60);
    cf.visible = lift > 0.5 && gone > 0.5; if (!cf.visible) continue; em.L(Math.sin(a) * rad + Math.sin(k * 8 + i) * 0.06, 0, Math.cos(a) * rad * 0.7 - 0.1, cf.position); cf.position.y = K.floorY(cf.position.x, cf.position.z) + (2.6 - k * 2.45) * s; cf.rotation.set(t * 3 + i, t * 2 + i, i); cf.scale.setScalar(s); }
  const kiss = bump(t, 3.86, 3.98, 4.06, 4.16); K.face(em, { jaw: Math.max(K.talk(t, 0.3, 1.6, 0.7), K.talk(t, 2.4, 0.9, 0.85), K.talk(t, 3.7, 1.2)) * (1 - kiss), shut: 0.85 * kiss, brow: 0.35 + 0.35 * lift, smile: 0.4 + 0.3 * lift });
  em.at(t, 0.3, 'a', () => em.say(' HALA MADRID... Y NADA MÁS! ')); em.at(t, 2.4, 'b', () => em.say(' NUMBER FIFTEEN!', null, 'cheer')); em.at(t, 3.7, 'c', () => em.say('THE KINGS OF EUROPE, RON. THE KINGS.'));
  return B.done(em, G, { full: true });
}
