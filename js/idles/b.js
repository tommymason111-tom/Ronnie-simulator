// THE LOBBY'S IDLES, THEIR OWN (js/idles.js says how): group B
//   HARRY    swiping through his dating app: no, no, no, a shake of the head | his breath checked in his hand, his collar put straight
//   AIDAN O  a slow sip of a pint, then held up and admired | the time on his wrist, a shrug, just the one more
//   NOAH     a rugby ball turned over between his hands | his neck rolled, his hands rubbed together
//   OLIVER   a quick selfie and a look at it | two fingers to his ear, listening in, having a scan about
import * as THREE from 'three';
import * as K from '../emotekit/common.js';
import * as KB from '../emotekit/kitb.js';
import { fk as partAt } from '../emotekit/kitc.js';
import { harryPhone, phonePose } from '../emotekit/harry.js';
import { rugbyBall } from '../emotekit/noah.js';
import { phoneModel } from '../emotekit/oliver.js';
import { pintModel } from '../pint.js';
import { thumbOn } from '../anatomy.js';
const { ramp, ss, mixv, lerp, dirN, dirW, at, X, Y, Z } = KB;

const v3 = () => new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _w = v3(), _p = v3(), _pl = v3(), _d = v3();
const bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const EASY = { thumb: 0.2, index: 0.28, middle: 0.32, ring: 0.36, pinky: 0.4 };
const mixh = (a, b, k) => { const o = {}; for (const f in a) o[f] = lerp(a[f], b[f], k); return o; };
const turn = (q, x = 0, y = 0, z = 0) => q.setFromAxisAngle(Y, y).multiply(_q.setFromAxisAngle(X, x)).multiply(_q2.setFromAxisAngle(Z, z));
// stood easy, both arms hanging; and each hand's own turn as it hangs, for go() to turn it from
function stand(em, sp = 0.1) {
  const r = em.c.rag, h = { hand: { L: EASY, R: EASY }, along: {}, back: {}, a0: {}, b0: {} }; em.legsStand(sp);
  for (const [S, sx] of [['L', 1], ['R', -1]]) { em.standArms(S, sx, [0.14, -1, 0.04], [0.1, -1, 0.2]); rest(em, S, h); }
  return h;
}
function rest(em, S, h) { const r = em.c.rag, n = 'lArm' + S, ax = r.handAxes && r.handAxes[n]; h.a0[S] = _d.copy(r.parts[n].def.dir).applyQuaternion(r.pose[n]).toArray(); h.b0[S] = ax ? _d.copy(ax.palm).negate().applyQuaternion(r.pose[n]).toArray() : [S === 'L' ? 1 : -1, 0, 0]; }
// a hand k of the way to where its point `pt` (its own frame: -y out of the palm, -z along the fingers) is on p (world), its fingers
// `along` and its back `back` (the body's frame), its elbow towards `pole`
function go(em, S, h, k, p, pt, along, back, pole) {
  if (k <= 0) return; KB.handQ(em, along, back, _hq); _w.set(pt[0], pt[1], pt[2]).multiplyScalar(em.kH * 1.02).applyQuaternion(_hq); _p.copy(p).sub(_w);
  KB.armTo(em, S, _p, dirW(em, pole[0], pole[1], pole[2], _pl), 0, k);
  h.along[S] = dirN(h.along[S] || h.a0[S], along, k); h.back[S] = dirN(h.back[S] || h.b0[S], back, k);
}

// ===================================================================== HARRY
const CUP = { thumb: 0.2, index: 0.3, middle: 0.32, ring: 0.36, pinky: 0.4 }, NIP = { thumb: 0.5, index: 0.56, middle: 0.62, ring: 0.74, pinky: 0.8 };
const _sw = v3();
function harrySwipe(em, t) {
  const r = em.c.rag, P = r.pose, ph = em.prop('phone', harryPhone); if (em.warm) return {};
  const T0 = 0.85, CY = 1.0, N = 3, TE = T0 + N * CY, out = bump(t, 0.12, 0.65, 4.95, 5.45), h = stand(em);
  const n = Math.max(0, Math.min(N, Math.floor((t - T0) / CY))), cyc = t < T0 || t >= TE ? 0 : ((t - T0) / CY) % 1, k = ss((cyc - 0.14) / 0.4), on = bump(cyc, 0.0, 0.12, 0.56, 0.7);
  // (a little no at each, a proper one at the end)
  const no = Math.sin(cyc * Math.PI * 4) * 0.045 * bump(cyc, 0.45, 0.6, 0.85, 1) + Math.sin((t - TE) * 8.5) * 0.17 * bump(t, TE - 0.05, TE + 0.2, TE + 0.75, TE + 1.05);
  turn(P.chest, 0.07 * out, 0, 0); turn(P.head, (0.46 - 0.1 * ramp(t, TE, TE + 0.3)) * out, no, 0.02 * out);
  K.reach(em, 'R', at(em, lerp(-0.21, -0.07, out), lerp(0.84, 1.17, out), lerp(0.04, 0.3, out), _p), 0.075, 1, [0.55, 0.9]); h.hand.R = null;
  const shown = out > 0.04; ph.visible = shown;
  if (shown) K.hold(em, 'R', ph, 'phoneb', { key: 'phoneb#harry', aim: { at: em.c.headPos(v3()), axis: '+z', up: '+y' } }); else K.letGo(em, 'R');
  // his thumb: down on the card's right, across to the left with it, off
  _sw.set(lerp(0.018, -0.02, k), -0.02 + 0.005 * k, 0.0039 + 0.004 + 0.016 * (1 - on)); thumbOn(r, 'lArmR', _sw, shown ? out : 0);
  if (!em._swOff) { em._swOff = true; em.onStop(() => { thumbOn(r, 'lArmR', null); em._swOff = false; }); }
  phonePose(ph, n, 0); const [a, b] = ph.userData.ph.cards; a.position.x = -0.034 * k; a.position.y = 0.004 - k * 0.004; a.rotation.z = 0.3 * k; a.visible = k < 0.9; b.scale.setScalar(0.94 + 0.06 * k);
  KB.face(em, { brow: -0.25 * out, smile: 0, sad: 0.35 * ramp(t, TE - 0.4, TE) * out, shut: 0.7 * bump(t, TE + 0.1, TE + 0.25, TE + 0.6, TE + 0.8) });
  return h;
}
function harryBreath(em, t) {
  if (em.warm) return {}; const r = em.c.rag, P = r.pose, h = stand(em), D = r.defs, uA = D.find(d => d.name === 'uArmL').a, ch = D.find(d => d.name === 'chest').center;
  const cup = bump(t, 0.12, 0.6, 1.95, 2.35), blow = bump(t, 0.75, 0.9, 1.15, 1.3), sniff = bump(t, 1.35, 1.5, 1.7, 1.9), ok = bump(t, 1.95, 2.2, 5.1, 5.5), col = bump(t, 2.4, 2.9, 4.75, 5.2);
  const tug = bump(t, 3.05, 3.2, 3.3, 3.5) + bump(t, 3.65, 3.8, 3.9, 4.1);
  turn(P.chest, 0.03 * cup - 0.04 * col, 0, 0); turn(P.head, 0.06 * cup + 0.05 * blow - 0.07 * sniff - 0.13 * col + 0.07 * Math.sin((t - 1.95) * 7) * bump(t, 1.95, 2.05, 2.6, 2.8), 0.14 * Math.sin((t - 2.9) * 2.6) * col, 0);
  go(em, 'R', h, cup, KB.mouth(em, 0.004, 0.05, _d), [0, -0.022, -0.09], [0.72, 0.68, 0.12], [0.12, -0.12, 1], [-0.75, -1, 0.05]);
  if (cup > 0.5) h.hand.R = CUP;
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const c = partAt(em, 'chest', _d.set(ch.x + sx * (0.052 + 0.008 * tug) * em.kH, uA.y + (0.085 - 0.016 * tug) * em.kH, ch.z + 0.105 * em.kH), 0, 0, v3());
    go(em, S, h, col, c, [0, -0.045, -0.125], [-sx * 0.62, 0.75, -0.1], [sx * 0.4, 0.05, 1], [sx * 0.8, -1, 0.05]); if (col > 0) h.hand[S] = mixh(EASY, NIP, col); }
  KB.face(em, { jaw: 0.42 * blow, shut: 0.55 * sniff, brow: 0.7 * sniff + 0.45 * ok, smile: 0.55 * ok });
  return h;
}

// ===================================================================== AIDAN O
function aidanSip(em, t) {
  const pint = em.prop('pint', pintModel); if (em.warm) return {};
  const P = em.c.rag.pose, kH = em.kH, h = stand(em), up = bump(t, 0.1, 0.65, 5.9, 6.4), sip = bump(t, 1.0, 1.6, 2.75, 3.2), adm = bump(t, 3.3, 3.85, 5.2, 5.7), size = bump(t, 0.1, 0.5, 6.0, 6.35);
  const u = mixv(mixv([0.2, -1, 0.08], [0.24, -0.74, 0.5], up), [0.26, -0.12, 0.92], adm), l = mixv(mixv([0.12, -1, 0.15], [-0.34, 0.16, 0.92], up), [-0.24, 0.62, 0.72], adm);
  em.standArms('R', -1, u, l);
  turn(P.chest, -0.05 * sip, -0.04 * adm, 0); turn(P.head, -0.24 * sip - 0.05 * adm + 0.12 * up * (1 - sip) * (1 - adm), -0.2 * adm - 0.08 * up * (1 - sip), 0.09 * adm);
  KB.sip(em, 'R', sip, 0.72 * sip);
  em.holdGlass(pint, 'R', { tilt: 0.72 * sip, drink: sip, lvl: 0.97 - 0.13 * ramp(t, 1.5, 2.8), visible: size > 0.02 });
  K.late(em, () => { if (pint.visible) pint.scale.setScalar(kH * Math.max(0.02, size)); });
  h.hand.R = 'grip'; KB.face(em, { shut: 0.85 * bump(t, 1.4, 1.65, 2.8, 3.2), jaw: 0.1 * sip + 0.22 * bump(t, 3.2, 3.35, 3.5, 3.75), brow: 0.4 * adm, smile: 0.7 * Math.max(adm, ramp(t, 3.2, 3.5) * up) });
  return h;
}
const ONE = { thumb: 1, index: 0, middle: 0.95, ring: 0.95, pinky: 0.95 }, LOOSE = { thumb: 0.4, index: 0.55, middle: 0.6, ring: 0.62, pinky: 0.65 }, FLAT = { thumb: 0.08, index: 0.1, middle: 0.12, ring: 0.16, pinky: 0.2 };
function aidanOneMore(em, t) {
  if (em.warm) return {}; const P = em.c.rag.pose, h = stand(em), look = bump(t, 0.15, 0.65, 1.95, 2.35), shr = bump(t, 2.15, 2.55, 3.3, 3.7), one = bump(t, 3.5, 3.95, 5.0, 5.45);
  turn(P.chest, 0.05 * look, 0.05 * look, 0); turn(P.head, 0.42 * look - 0.04 * shr + 0.09 * Math.sin((t - 3.95) * 6.5) * bump(t, 3.95, 4.1, 4.7, 4.95), 0.14 * look, 0.15 * shr - 0.06 * one);
  go(em, 'L', h, look, at(em, 0.05, 1.19, 0.31, _d), [0, 0, 0], [-1, 0.12, 0.12], [0.08, 0.85, -0.5], [0.9, -0.7, 0]); if (look > 0) h.hand.L = mixh(EASY, LOOSE, look);
  for (const [S, sx] of [['L', 1], ['R', -1]]) { go(em, S, h, shr, at(em, sx * 0.33, 1.1, 0.24, _d), [0, 0, 0], [sx * 0.72, 0.2, 0.66], [sx * 0.15, -1, 0.1], [sx * 0.5, -1, -0.35]); if (shr > 0) h.hand[S] = mixh(h.hand[S], FLAT, shr); }
  go(em, 'R', h, one, at(em, -0.25, 1.3, 0.27, _d), [0, 0, 0], [0.04, 1, 0.08], [-1, 0, 0.12], [-0.7, -1, -0.1]); if (one > 0) h.hand.R = mixh(h.hand.R, ONE, one);
  KB.face(em, { brow: 0.9 * shr + 0.5 * one, sad: 0.3 * shr, smile: 0.7 * one, shut: 0.15 * look });
  return h;
}

// ===================================================================== NOAH
const BR = 0.096, HOLD = { thumb: 0.18, index: 0.26, middle: 0.28, ring: 0.32, pinky: 0.36 }, PALM = [0, -0.02, -0.085], HF = { wr: v3(), along: v3(), back: v3(), x: v3(), q: new THREE.Quaternion(), s: 1 };
function noahBall(em, t) {
  const ball = em.prop('rball', rugbyBall); if (em.warm) return {};
  const r = em.c.rag, P = r.pose, kH = em.kH, h = stand(em), up = bump(t, 0.1, 0.65, 5.75, 6.25), size = bump(t, 0.12, 0.55, 5.8, 6.15);
  // (turned over a half at a time, one hand rolling it over as the other comes back under)
  let a = 0.45, roll = 0; for (const [t0, s] of [[1.0, 1], [2.1, -1], [3.2, 1]]) { a += Math.PI * ramp(t, t0, t0 + 0.85); roll += s * bump(t, t0, t0 + 0.4, t0 + 0.4, t0 + 0.85); }
  const end = bump(t, 4.3, 4.6, 5.6, 5.9);
  turn(P.chest, 0.05 * up, 0, 0); turn(P.head, (0.42 - 0.36 * end) * up + 0.07 * Math.sin((t - 4.6) * 6.5) * bump(t, 4.6, 4.75, 5.3, 5.5), 0, 0.03 * roll);
  const B = at(em, 0, lerp(0.98, 1.15, up) + 0.012 * Math.abs(roll), lerp(0.36, 0.42, up), v3());
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const j = roll * sx;
    go(em, S, h, up, _d.copy(B).add(dirW(em, sx * BR * kH * Math.max(0.3, size), 0.03 * j * kH, 0.03 * j * kH, _pl)), PALM, [-sx * 0.1, 0.3 + 0.4 * j, 1], [sx, 0.02, 0.1], [sx * 0.75, -1, -0.15]); h.hand[S] = mixh(EASY, HOLD, up); }
  ball.visible = size > 0.02;
  // (against his right palm all along, so it's never loose in the air as it comes and goes; the left meets it)
  K.late(em, () => { if (!ball.visible) return; const F = KB.handFrame(em, 'R', HF);
    ball.position.set(...PALM).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr).addScaledVector(F.back, -BR * kH * size); ball.quaternion.setFromAxisAngle(Y, r.yaw).multiply(_q.setFromAxisAngle(X, a)); ball.scale.setScalar(kH * size); });
  KB.face(em, { brow: 0.4 * end, smile: 0.6 * end });
  return h;
}
function noahNeck(em, t) {
  if (em.warm) return {}; const P = em.c.rag.pose, h = stand(em, 0.12), e = bump(t, 0.15, 0.6, 2.7, 3.15), a = Math.PI * 2 * ss((t - 0.35) / 2.6), c = Math.cos(a), rub = bump(t, 3.1, 3.6, 5.3, 5.75);
  turn(P.chest, 0.02 * e * c + 0.06 * rub, 0, 0.03 * e * Math.sin(a)); turn(P.head, (c > 0 ? 0.34 : 0.17) * c * e + 0.05 * rub, 0, 0.34 * Math.sin(a) * e);
  const d = Math.sin((t - 3.6) * 9.5) * 0.024 * bump(t, 3.55, 3.75, 5.2, 5.4), C = at(em, 0, 1.13, 0.4, v3());
  for (const [S, sx] of [['L', 1], ['R', -1]]) { go(em, S, h, rub, _d.copy(C).add(dirW(em, 0, 0.45 * sx * d * em.kH, 0.88 * sx * d * em.kH, _pl)), [0, -0.021, -0.085], [0, 0.46, 0.88], [sx, 0, 0], [sx, -0.75, -0.1]); if (rub > 0) h.hand[S] = mixh(EASY, FLAT, rub); }
  KB.face(em, { shut: 0.85 * e, brow: 0.5 * rub, smile: 0.7 * rub });
  return h;
}

// ===================================================================== OLIVER
// the camera on his phone: him in the picture, the shutter button under it
const camTex = () => K.tex('idl_cam', 128, 264, (g, w, h) => { g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, w, h); const bg = g.createLinearGradient(0, 26, 0, 206); bg.addColorStop(0, '#8fb4d6'); bg.addColorStop(1, '#4a5f78'); g.fillStyle = bg; g.fillRect(0, 26, w, 180);
  g.fillStyle = '#2b2f3a'; g.beginPath(); g.ellipse(64, 212, 56, 58, 0, Math.PI, 0); g.fill(); g.fillRect(8, 200, 112, 6); g.fillStyle = '#d9a883'; g.fillRect(54, 132, 20, 28); g.beginPath(); g.ellipse(64, 108, 26, 33, 0, 0, 7); g.fill(); g.fillStyle = '#3a2618'; g.beginPath(); g.ellipse(64, 92, 28, 20, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#0b0b0d'; g.fillRect(0, 206, w, h - 206); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(64, 234, 17, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 234, 13, 0, 7); g.fill(); });
const PEACE = { thumb: 0.8, index: 0, middle: 0, ring: 0.9, pinky: 0.92 }, LISTEN = { thumb: 0.7, index: 0.06, middle: 0.08, ring: 0.92, pinky: 0.95 };
function oliverSelfie(em, t) {
  const ph = em.prop('phone', phoneModel); if (em.warm) return {};
  const P = em.c.rag.pose, h = stand(em, 0.09), up = ramp(t, 0.12, 0.75), look = ramp(t, 3.05, 3.5), away = ramp(t, 5.0, 5.5), pose = bump(t, 0.7, 1.1, 2.75, 3.1), v = bump(t, 1.0, 1.45, 2.6, 3.05), flash = t > 2.2 && t < 2.3, dn = look * (1 - away);
  turn(P.chest, -0.03 * pose + 0.06 * dn, -0.05 * pose, 0); turn(P.head, 0.02 * pose + 0.4 * dn + 0.05 * Math.sin((t - 3.9) * 6.5) * bump(t, 3.9, 4.05, 4.6, 4.8), -0.2 * up * (1 - away) * (1 - 0.6 * look), 0.12 * pose);
  const pocket = at(em, -0.21, 0.84, 0.04, v3()), p = pocket.clone().lerp(at(em, -0.17, 1.47, 0.52, _d), up).lerp(at(em, -0.06, 1.19, 0.3, _d), look).lerp(pocket, away), hi = up * (1 - look);
  K.reach(em, 'R', p, 0.075, 1, [lerp(0.4, 0.6, hi), 1]); h.hand.R = null;
  const shown = t > 0.16 && t < 5.45; ph.visible = shown;
  if (shown) K.hold(em, 'R', ph, 'phoneb', { key: 'phoneb#live', aim: { at: KB.headFK(em, 0, v3()), axis: '+z' } }); else K.letGo(em, 'R');
  if (ph.userData.scr) ph.userData.scr.material = flash ? K.mat.basic(0xffffff) : K.mat.basic(0xffffff, { map: camTex() });
  // (two fingers up by his face for it)
  go(em, 'L', h, v, KB.onHead(em, 0.2, -0.16, 0.1, _d), [0, 0, 0], [0.12, 1, 0.05], [0.2, 0, -1], [0.8, -1, 0]); if (v > 0) h.hand.L = mixh(EASY, PEACE, v);
  KB.face(em, { smile: 0.75 * pose + 0.4 * dn, brow: 0.5 * pose, shut: bump(t, 2.24, 2.3, 2.34, 2.46) });
  return h;
}
function oliverEar(em, t) {
  if (em.warm) return {}; const P = em.c.rag.pose, h = stand(em, 0.11), set = bump(t, 0.05, 0.5, 5.5, 5.95), ear = bump(t, 0.6, 1.1, 4.5, 5.0), br = Math.sin(t * 1.8) * 0.004;
  // (a slow look round, one side then the other; then a nod: received)
  const scan = -0.38 * bump(t, 1.2, 1.7, 2.2, 2.75) + 0.4 * bump(t, 2.3, 2.9, 3.4, 3.8), nod = 0.1 * Math.sin((t - 3.8) * 7) * bump(t, 3.8, 3.95, 4.4, 4.6);
  turn(P.chest, 0.01, 0.25 * scan, 0); turn(P.head, 0.06 * ear + nod, scan, 0.1 * ear);
  K.reach(em, 'L', at(em, 0.03, 0.93 + br, 0.235, _p), 0.07, set, [0.35, 1]); K.reach(em, 'R', at(em, -0.015, 0.945 + br, 0.26, _p), 0.07, set, [0.35, 1]); for (const S of ['L', 'R']) rest(em, S, h);
  h.hand.L = h.hand.R = mixh(EASY, FLAT, set);
  go(em, 'R', h, ear, KB.onHead(em, -0.088, -0.012, 0.012, _d), [0, -0.012, -0.165], [0.5, 0.84, -0.2], [-0.9, 0.35, 0.3], [-0.8, -0.8, 0.15]); if (ear > 0) h.hand.R = mixh(h.hand.R, LISTEN, ear);
  KB.face(em, { shut: 0.28 * ear, brow: -0.25 * ear, smile: 0, angry: 0 });
  return h;
}

export const B = {
  harry: [{ id: 'i_harry_swipe', dur: 5.7, f: harrySwipe }, { id: 'i_harry_breath', dur: 5.7, f: harryBreath }],
  aidan: [{ id: 'i_aidan_sip', dur: 6.6, f: aidanSip }, { id: 'i_aidan_onemore', dur: 5.7, f: aidanOneMore }],
  noah: [{ id: 'i_noah_ball', dur: 6.5, f: noahBall }, { id: 'i_noah_neck', dur: 6, f: noahNeck }],
  oliver: [{ id: 'i_oliver_selfie', dur: 5.8, f: oliverSelfie }, { id: 'i_oliver_ear', dur: 6.1, f: oliverEar }],
};
