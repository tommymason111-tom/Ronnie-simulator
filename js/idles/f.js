// THE LOBBY'S IDLES, FOUR MORE EACH (js/idles.js says how; js/idles/kit.js what they're made with): Harry, Aidan O, Noah, Oliver
//   HARRY    a rose, sniffed, then held out to you | a spray under one arm, and a check of it | two finger guns | both eyebrows smoothed down
//   AIDAN O  a dart lined up, and thought better of | his temples rubbed: last night | a peanut thrown up and caught in his mouth | his pockets patted: no wallet, what a shame
//   NOAH     his gumshield in, a grin with it, out again | a fist into his palm | tape round his wrist | the kicker's routine: hands clasped, down at the ball, up at the posts
//   OLIVER   you, framed in his fingers | his security torch shone about | a parcel shaken by his ear | subscribe (down there), thumbs up
import * as THREE from 'three';
import * as K from '../emotekit/common.js';
import * as B from '../emotekit/kitb.js';
import * as I from './kit.js';
import { part, merge } from '../geo.js';

const { ramp, lerp, pulse, span, turn, at, v3, onHead, onBody, mouth, face, atRest, go, both, pocket, fetch, fetched, shown, front, prop, grab, carry, settle, late, wide, SIDES, PALM, TIPS, INDEX, LOOSE, OPEN, FIST, POINT, PINCH, CUP, ONTO, THUMB, GUN } = I;
const D2 = Math.PI / 2, NONE = [0, 0, 0];

// ===================================================================== HARRY
// a rose: breathed in, his eyes shut; then held out to you, his eyebrows up
const rose = () => B.mesh(K.geo('idl_rose', () => { const p = [part(new THREE.CylinderGeometry(0.0022, 0.0026, 0.17, 7), 0x3d7a35, [0, 0.05, 0]), part(new THREE.SphereGeometry(0.011, 10, 8), 0x3d7a35, [0, 0.135, 0], NONE, [1, 0.8, 1]), part(new THREE.SphereGeometry(0.0125, 12, 10), 0x9c0f26, [0, 0.153, 0], NONE, [1, 1.25, 1])];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + r * 0.63, d = 0.006 + r * 0.0055; p.push(part(new THREE.SphereGeometry(0.0125, 9, 7, 0, Math.PI * 2, 0, 1.75), [0xb3122c, 0xc81b36, 0xd62a45][r], [Math.cos(a) * d, 0.15 - r * 0.0035, Math.sin(a) * d], [0, -a, -0.35 - r * 0.3], [0.45, 1.15, 0.95])); }
  for (const [y, a] of [[0.075, 0.6], [0.1, 3.4]]) p.push(part(new THREE.SphereGeometry(0.013, 8, 6), 0x4c9142, [Math.cos(a) * 0.014, y, Math.sin(a) * 0.014], [0, -a, 0.5], [1, 0.14, 0.55])); return merge(p); }), B.VC());
function roses(em, t) {
  const P = em.c.rag.pose, H = atRest(em), D = em.dur, g = prop(em, 'rose', rose, shown(t, D)), out = fetched(t, D), sn = span(t, 1.15, 1.65, 2.5, 2.95), give = span(t, 2.8, 3.3, 4.5, 4.95), jig = Math.sin((t - 3.5) * 9) * span(t, 3.5, 3.7, 4.2, 4.4); if (em.warm) return H;
  turn(P, 'chest', -0.05 * sn + 0.06 * give, -0.05 * give); turn(P, 'head', 0.13 * sn - 0.06 * give, -0.05 * sn, -0.05 * sn + 0.13 * give);
  fetch(em, H, 'R', t, D, PINCH); const h = grab(em, H, 'R', g, 'idl_card', 'idl_card#rose');
  carry(em, H, 'R', out, h, { to: at(em, -0.1, 1.2, 0.32), dir: [0.12, 1, 0.1], bk: [-0.75, -0.1, 0.6], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', sn, h, { p: [0, 0.155, 0], to: mouth(em, 0.03, 0.04 + 0.012 * (1 - sn), v3()), dir: [0.15, 0.93, -0.33], bk: [-0.7, -0.1, 0.7], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', give, h, { to: at(em, -0.1 + 0.01 * jig, 1.2, 0.5), dir: [0.08 + 0.1 * jig, 1, 0.3], bk: [-0.85, -0.35, 0.2], pole: [-0.9, -1, 0] });
  face(em, { shut: 0.9 * sn, brow: 0.3 * sn + (0.55 + 0.35 * Math.abs(jig)) * give, smile: 0.35 * sn + 0.75 * give });
  return H;
}
// a night out: under the one arm, a sniff, and that'll do
const sprayCan = () => B.mesh(K.geo('idl_spray', () => merge([part(B.lathe([[0, -0.075], [0.0205, -0.075], [0.022, -0.072], [0.022, 0.05], [0.019, 0.058], [0.0095, 0.063], [0, 0.063]], 22), 0xe4e6ea), part(new THREE.CylinderGeometry(0.0223, 0.0223, 0.05, 22, 1, true), 0x7a1f3d, [0, -0.005, 0]), part(new THREE.CylinderGeometry(0.0224, 0.0224, 0.005, 22, 1, true), 0xd8b45a, [0, 0.022, 0]), part(new THREE.CylinderGeometry(0.0224, 0.0224, 0.005, 22, 1, true), 0xd8b45a, [0, -0.032, 0]), part(new THREE.CylinderGeometry(0.0072, 0.0085, 0.015, 12), 0xeeeeee, [0, 0.07, 0]), part(new THREE.CylinderGeometry(0.0022, 0.0022, 0.004, 8).rotateZ(D2), 0x333333, [-0.0085, 0.072, 0])])), B.VCP(70, 0x777777));
function spray(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em), D = em.dur, g = prop(em, 'can', sprayCan, shown(t, D)), out = fetched(t, D), lift = span(t, 0.75, 1.4, 3.6, 4.2), aim = span(t, 1.1, 1.6, 2.6, 3.0), ps = span(t, 1.7, 1.78, 2.4, 2.5), snf = span(t, 2.7, 3.05, 3.4, 3.75), ok = span(t, 3.8, 4.1, D - 0.8, D - 0.4);
  const mist = em.prop('mist', () => B.makePuff(6)); if (em.warm) return H;
  turn(P, 'chest', 0, 0.05 * aim, -0.1 * lift); turn(P, 'head', 0.2 * aim + 0.3 * snf - 0.04 * ok, 0.55 * Math.max(aim * 0.7, snf), -0.05 * snf + 0.08 * ok);
  go(em, H, 'L', span(t, 0.55, 1.05, 3.9, 4.5), at(em, wide(em) + 0.2, 1.2, 0.28), PALM, [0.1, 0.4, 0.9], [0.9, 0, 0.3], [1, -0.6, -0.2], FIST);
  go(em, H, 'L', lift, at(em, wide(em) + 0.17, 1.63, 0.06), PALM, [-0.3, 0.92, -0.1], [0.75, 0.25, 0.55], [1, -0.2, 0.3], FIST);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_round', 'idl_round#spray'), pit = B.shoulder(em, 'L', 0, v3()).add(B.dirW(em, 0.0, -0.105 * s, 0.075 * s, v3()));
  carry(em, H, 'R', out, h, { to: at(em, -0.16, 1.16, 0.32), bk: [-0.95, 0, 0.3], pole: [-0.9, -1, 0] });
  const noz = pit.clone().add(B.dirW(em, -0.13 * s, 0, 0.075 * s, v3()));
  carry(em, H, 'R', aim, h, { p: [0, 0.072, 0], to: noz, dir: [0.05, 1, 0.1], bk: [-0.86, 0, 0.5], pole: [-0.8, -1, 0.1] });
  const q = (t - 1.72) / 0.36; mist.visible = ps > 0.02 && aim > 0.9; if (mist.visible) B.drawPuff(mist, noz.clone().lerp(pit, 0.15 + 0.7 * (q % 1)), 0.08 + 0.75 * (q % 1), 0.055 * s);
  face(em, { shut: 0.35 * ps + 0.75 * snf, brow: 0.35 * snf + 0.6 * ok, smile: 0.75 * ok, jaw: 0.08 * ps });
  return H;
}
// alright? both finger guns, one and then the other
function guns(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.11), D = em.dur, on = span(t, 0.2, 0.8, D - 0.95, D - 0.3), kl = pulse(t, 1.3, 0.1) + pulse(t, 2.3, 0.1), kr = pulse(t, 1.65, 0.1) + pulse(t, 2.5, 0.1), y = 0.12 * (pulse(t, 1.65, 0.22) - pulse(t, 1.3, 0.22)), cool = span(t, 2.6, 2.9, D - 0.9, D - 0.4);
  turn(P, 'chest', -0.05 * on, y * 0.6); turn(P, 'head', -0.03 * on + 0.08 * cool, y, 0.13 * on - 0.08 * cool); if (em.warm) return H;
  for (const [S, sx, k] of [['L', 1, kl], ['R', -1, kr]]) go(em, H, S, on, at(em, sx * 0.17, 1.17 + 0.045 * k, 0.4 - 0.03 * k), PALM, [-sx * 0.05, 0.1 + 0.55 * k, 1], [sx, 0, 0.04], [sx * 0.9, -1, -0.2], GUN);
  face(em, { brow: 0.35 * on + 0.45 * cool, smile: 0.75 * on, shut: 0.25 * on + 0.35 * Math.max(kl, kr), jaw: 0.12 * Math.min(1, kl + kr) });
  return H;
}
// a lick of his finger, then both eyebrows smoothed down, out to the ends
function brows(em, t) {
  const P = em.c.rag.pose, H = atRest(em), D = em.dur, lick = span(t, 0.2, 0.8, 1.0, 1.4), on = span(t, 1.05, 1.65, 3.15, 3.75), a = t < 2.35 ? ramp(t, 1.7, 2.2) : ramp(t, 2.6, 3.1), off = span(t, 2.2, 2.35, 2.45, 2.6), done = span(t, 3.5, 3.8, D - 0.7, D - 0.3);
  turn(P, 'chest', -0.03 * done, 0.05 * done); turn(P, 'head', 0.07 * (lick + on) - 0.06 * done, 0.12 * done, 0.09 * done); if (em.warm) return H;
  go(em, H, 'R', lick, mouth(em, 0.002, 0.004, v3()), INDEX('R'), [0.55, 0.76, -0.35], [-0.3, 0.3, 0.9], [-0.9, -1, 0.15], POINT);
  for (const [S, sx] of SIDES) go(em, H, S, on, onHead(em, sx * lerp(0.014, 0.056, a), 0.05 - 0.008 * a + 0.014 * off, 0.115 - 0.017 * a + 0.022 * off, v3()), INDEX(S), [-sx * 0.72, 0.62, -0.32], [sx * 0.25, 0.4, 0.88], [sx, -0.8, 0.15], POINT);
  face(em, { brow: 0.45 * on + 0.65 * done, jaw: 0.25 * lick, shut: 0.3 * on * (1 - off), smile: 0.75 * done });
  return H;
}

// ===================================================================== AIDAN O
// one hundred and eighty: the dart up by his eye, lined up, lined up again... better not, in here
const dart = () => B.mesh(K.geo('idl_dart', () => { const p = [part(new THREE.CylinderGeometry(0.0009, 0.0002, 0.03, 6).rotateX(-D2), 0xc9ced6, [0, 0, 0.045]), part(new THREE.CylinderGeometry(0.0034, 0.0034, 0.054, 12).rotateX(D2), 0xb08a3a, [0, 0, 0.003]), part(new THREE.CylinderGeometry(0.0022, 0.0026, 0.04, 8).rotateX(D2), 0x1c1c20, [0, 0, -0.043])]; for (let i = -2; i < 3; i++) p.push(part(new THREE.TorusGeometry(0.0035, 0.0005, 4, 12), 0x8a6a26, [0, 0, i * 0.009]));
  for (let i = 0; i < 4; i++) { const f = new THREE.PlaneGeometry(0.017, 0.034).rotateX(D2).translate(0.009, 0, -0.074).rotateZ(i * D2); p.push(part(f, i % 2 ? 0xffffff : 0x2e7d32), part(f.clone().scale(1, 1, 1).rotateZ(0.0001), i % 2 ? 0xffffff : 0x2e7d32)); } return merge(p); }), B.phong('idl_dartM', { vertexColors: true, side: THREE.DoubleSide, shininess: 50, specular: 0x444444 }));
function darts(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, g = prop(em, 'dart', dart, shown(t, D)), out = fetched(t, D), aim = span(t, 1.1, 1.6, 3.85, 4.3), th = span(t, 1.6, 1.8, 3.4, 3.6) * (0.5 - 0.5 * Math.cos((t - 1.7) * 7.0)), no = span(t, 3.95, 4.15, 4.9, 5.1); if (em.warm) return H;
  turn(P, 'chest', 0.04 * aim, 0.14 * aim); turn(P, 'head', 0.03 * aim + 0.1 * no, -0.02 * aim + 0.13 * no * Math.sin((t - 4) * 8), -0.09 * aim);
  fetch(em, H, 'R', t, D, PINCH); const h = grab(em, H, 'R', g, 'idl_stick', 'idl_stick#dart');
  carry(em, H, 'R', out, h, { to: at(em, -0.13, 1.18, 0.33), ax: [0, 0, 1], dir: [0.25, 0.35, 0.9], bk: [-0.8, 0.3, -0.2], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', aim, h, { to: at(em, -0.19, 1.5 - 0.01 * th, 0.35 + 0.09 * th), ax: [0, 0, 1], dir: [0.06, 0.12 - 0.1 * th, 1], bk: [-0.85, 0.2, -0.5], pole: [-0.35, -1, 0.35] });
  face(em, { shut: 0.55 * aim, brow: -0.25 * aim + 0.5 * no, smile: 0.55 * no, jaw: 0.1 * aim });
  return H;
}
// last night: two fingers to each temple, round and round; then the light's too bright as well
function head(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em), D = em.dur, on = span(t, 0.2, 0.9, 2.9, 3.5), a = t * 6.2, sh = span(t, 3.1, 3.7, D - 1.0, D - 0.35), sq = span(t, 3.6, 3.9, 4.7, 5.0);
  turn(P, 'chest', 0.07 * on, 0.05 * sh); turn(P, 'head', 0.26 * on - 0.05 * sh, 0.12 * sh * Math.sin((t - 3.6) * 2), 0.03 * Math.sin(t * 1.5) * on); if (em.warm) return H;
  for (const [S, sx] of SIDES) go(em, H, S, on, onHead(em, sx * 0.093, 0.032 + 0.009 * Math.sin(a), 0.052 + 0.009 * Math.cos(a), v3()), [0, -0.012, -0.16], [-sx * 0.42, 0.78, -0.46], [sx * 0.85, 0.3, 0.42], [sx, -0.9, 0.3], { thumb: 0.5, index: 0.12, middle: 0.14, ring: 0.75, pinky: 0.8 });
  go(em, H, 'R', sh, onHead(em, -0.015, 0.052, 0.155, v3()), [0, -0.012, -0.1], [0.95, 0.12, 0.12], [-0.1, 0.9, 0.35], [-1, -0.45, 0.25], OPEN);
  face(em, { shut: 0.95 * on + (0.6 + 0.3 * sq * Math.abs(Math.sin(t * 5))) * sh, brow: -0.4 * on - 0.3 * sh, sad: 0.5 * Math.max(on, sh), jaw: 0.12 * on, smile: 0 });
  return H;
}
// a peanut: up it goes, and he's under it
const nut = () => B.mesh(K.geo('idl_nut', () => merge([part(new THREE.SphereGeometry(0.0072, 10, 8), 0xd9a55c, [0, 0.004, 0], NONE, [1, 0.95, 0.9]), part(new THREE.SphereGeometry(0.0066, 10, 8), 0xcf9849, [0, 0.0125, 0], NONE, [1, 0.95, 0.9])])), B.VC());
function peanut(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, bag = prop(em, 'bag', () => I.bagModel('nuts', 'NUTS', '#2e5d34', '#f3d37a', 0.09, 0.12), shown(t, D)), T0 = 2.72, T1 = 3.42, n = prop(em, 'nut', nut, t > 1.78 && t < T1 ? 1 : 0); if (em.warm) return H;
  const out = fetched(t, D), dip = span(t, 1.15, 1.6, 1.85, 2.2), rdy = span(t, 0.95, 1.4, 4.0, 4.6), fl = span(t, 2.5, 2.7, 2.8, 3.15), back = span(t, 2.55, 2.85, 3.45, 3.7), chew = span(t, 3.5, 3.65, 4.8, 5.0), yes = span(t, 3.6, 3.9, 5.2, 5.6);
  turn(P, 'chest', -0.1 * back); turn(P, 'head', 0.3 * span(t, 0.9, 1.3, 1.9, 2.3) - 0.42 * back + 0.05 * yes * Math.sin((t - 3.8) * 8), 0.08 * span(t, 0.9, 1.3, 1.9, 2.3), 0.09 * yes);
  fetch(em, H, 'L', t, D); const hb = grab(em, H, 'L', bag, 'crisps', 'crisps#nuts'), c0 = at(em, 0.1, 1.12, 0.32), top = c0.clone().add(B.dirW(em, 0, 0.085 * em.kH, 0, v3())), held = t < T0 && n.visible, hn = held ? grab(em, H, 'R', n, 'idl_bit', 'idl_bit#nut') : null; if (!held) K.letGo(em, 'R');
  carry(em, H, 'L', out, hb, { to: c0, dir: [0, 1, 0], bk: [0.55, -0.35, 0.75], pole: [0.8, -1, -0.1] });
  const hand = at(em, -0.11, 1.14 + 0.16 * fl - 0.02 * pulse(t, 2.5, 0.12), 0.36 - 0.02 * fl, v3());
  go(em, H, 'R', rdy, hand, TIPS, [0.35, 0.35 + 0.6 * fl, 0.85], [-0.6, -0.6, 0.3], [-0.9, -1, 0], t < T0 ? PINCH : OPEN); go(em, H, 'R', dip, top, TIPS, [0.35, -0.85, 0.4], [-0.5, 0.2, 0.8], [-1, 0.05, 0.05], PINCH);
  // (thrown from his fingers, up over his nose, down into his mouth)
  if (n.visible && !held) { const m = em.marks.nut || (em.marks.nut = n.position.clone()), u = (t - T0) / (T1 - T0), to = mouth(em, 0.0, -0.004, v3()); n.position.lerpVectors(m, to, u); n.position.y += 4 * 0.27 * em.kH * u * (1 - u); n.rotation.set(t * 14, t * 5, 0); }
  face(em, { jaw: 1.0 * span(t, 2.75, 3.05, T1 - 0.03, T1 + 0.08) + 0.18 * chew * Math.abs(Math.sin(t * 9)), brow: 0.4 * back + 0.5 * yes, smile: 0.7 * yes, shut: 0.12 * chew });
  return H;
}
// his round, is it? his chest, his hips, his back pocket... and there it stays, a look about to see who saw
function wallet(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, a = span(t, 0.15, 0.65, 1.15, 1.6), b = span(t, 1.3, 1.75, 2.15, 2.6), c = span(t, 2.3, 2.85, D - 1.2, D - 0.45), pa = Math.max(pulse(t, 0.75, 0.07), pulse(t, 1.05, 0.07)), pb = Math.max(pulse(t, 1.85, 0.07), pulse(t, 2.1, 0.07)), got = span(t, 3.0, 3.1, 4.3, 4.6), look = Math.sin((t - 3.1) * 4.2) * got;
  turn(P, 'chest', 0.05 * (a + b), -0.1 * c); turn(P, 'head', 0.24 * (a + b) * (1 - c) + 0.05 * c, 0.42 * look - 0.1 * c, 0.05 * c); if (em.warm) return H;
  for (const [S, sx] of SIDES) { go(em, H, S, a, front(em, sx * 0.085, 0.38, 0.03 + 0.035 * (1 - pa)), PALM, [-sx * 0.72, 0.62, 0.2], [sx * 0.2, 0.1, 1], [sx, -0.6, 0.1], OPEN); go(em, H, S, b, onBody(em, 'pelvis', sx * (wide(em) + 0.005 + 0.035 * (1 - pb)), -0.06, 0.05, v3()), PALM, [-sx * 0.05, -0.95, 0.3], [sx, 0.05, 0.15], [sx, 0, -0.6], OPEN); }
  pocket(em, H, 'R', c);
  face(em, { brow: 0.3 * (a + b) + 0.55 * c, surprise: 0.55 * span(t, 2.95, 3.05, 3.3, 3.6), smile: 0.75 * span(t, 3.7, 4.1, D - 0.8, D - 0.3), shut: 0.08 * c });
  return H;
}

// ===================================================================== NOAH
// his gumshield: in, bitten down on, shown off; out again
const shield = () => B.mesh(K.geo('idl_shield', () => { const g = new THREE.TorusGeometry(0.02, 0.0052, 8, 22, Math.PI).scale(1, 1.45, 1.35).rotateZ(Math.PI).translate(0, 0.029, 0); return part(g, 0x2a62d0); }), B.VCP(60, 0x777777)), biteGeo = () => K.geo('idl_bitegum', () => part(new THREE.CylinderGeometry(0.029, 0.029, 0.0075, 14, 1, true, -0.62, 1.24).translate(0, 0, -0.029), 0x2f6be0));
function gumshield(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.12), D = em.dur, IN = 1.95, OUT = 4.15, held = t < IN || t > OUT, g = prop(em, 'shield', shield, shown(t, D) * (held ? 1 : 0)), bit = em.prop('bite', () => B.mesh(biteGeo(), B.lamb('idl_biteM', { vertexColors: true, side: THREE.DoubleSide }))); if (em.warm) return H;
  const out = fetched(t, D), a = span(t, 1.1, 1.75, 2.05, 2.55), b = span(t, 3.65, 4.1, 4.2, 4.75), lips = Math.max(a, b), rest = span(t, 2.2, 2.7, 3.4, 3.9), grin = span(t, 2.3, 2.55, 3.8, 4.05), chomp = span(t, 2.0, 2.1, 2.5, 2.6) * Math.abs(Math.sin((t - 2.0) * 10));
  turn(P, 'chest', -0.05 * grin); turn(P, 'head', 0.05 * lips - 0.07 * grin, 0.16 * Math.sin((t - 2.5) * 3.6) * grin, 0);
  fetch(em, H, 'R', t, D, PINCH); const h = grab(em, H, 'R', g, 'idl_card', 'idl_card#shield'), to = mouth(em, -0.001, 0.016 - 0.024 * Math.max(ramp(t, 1.75, IN) * (1 - ramp(t, IN, 2.1)), ramp(t, 4.05, 4.12) * (1 - ramp(t, OUT, 4.35))), v3());
  carry(em, H, 'R', out, h, { to: at(em, -0.13 - 0.04 * rest, 1.22 - 0.1 * rest, 0.32), dir: [0.2, 0.9, 0.1], bk: [-0.7, -0.1, 0.7], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', lips, h, { p: [0, 0.012, 0], to: held ? settle(em, g, [0, 0.012, 0], to, lips) : to, dir: [0.25, 0.3, -0.92], bk: [-0.55, 0.35, 0.75], pole: [-0.9, -1, 0.1] });
  bit.visible = !held && t > IN + 0.02; if (bit.visible) late(em, () => { if (!bit.parent) return; B.mouthNow(em, 0.0, 0.0015, bit.position, bit.quaternion); bit.scale.set(em.kH, em.kH * (0.35 + 0.65 * grin), em.kH); });
  face(em, { jaw: 0.55 * span(t, 1.55, 1.75, 1.88, 2.0) + 0.22 * chomp + 0.14 * grin + 0.45 * span(t, 3.95, 4.1, 4.2, 4.35), smile: 0.95 * grin, brow: 0.45 * grin, angry: 0.15 * grin });
  return H;
}
// a fist smacked into his palm, twice, then ground into it. Ready when you are
function smack(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.14), D = em.dur, on = span(t, 0.15, 0.75, D - 0.95, D - 0.25), h1 = 1.15, h2 = 1.75, hit = Math.max(pulse(t, h1, 0.07), pulse(t, h2, 0.07)), wind = span(t, 0.75, 0.98, h1 - 0.1, h1) + span(t, h1 + 0.12, h1 + 0.4, h2 - 0.1, h2), grind = span(t, h2 + 0.1, h2 + 0.4, 3.4, 3.7), w = Math.sin((t - 1.9) * 5.5) * grind;
  turn(P, 'chest', 0.05 * on, -0.09 * wind + 0.04 * hit); turn(P, 'head', 0.1 * on - 0.04 * grind, 0.02 * w, 0.06 * grind); if (em.warm) return H;
  const c = at(em, 0.03 + 0.012 * hit, 1.16 - 0.004 * hit, 0.35);
  go(em, H, 'L', on, c, [0, -0.012, -0.08], [-0.18, 0.42, 0.88], [1, 0.12, 0.2], [0.9, -0.9, -0.1], { thumb: 0.15, index: lerp(0.1, 0.5, grind), middle: lerp(0.12, 0.52, grind), ring: lerp(0.14, 0.55, grind), pinky: lerp(0.18, 0.58, grind) });
  go(em, H, 'R', on, c.clone().add(B.dirW(em, (-0.024 - 0.17 * wind) * em.kH, 0, -0.03 * wind * em.kH, v3())), [0, 0, -0.098], [0.93, 0.06 + 0.16 * w, 0.35], [-0.3, 0.35 + 0.5 * w, 0.9], [-1, -0.55, -0.15], FIST);
  face(em, { brow: -0.35 * on, angry: 0.35 * on * (1 - grind), smile: 0.6 * span(t, 2.4, 2.8, D - 0.6, D - 0.2), shut: 0.2 * hit + 0.12 * on });
  return H;
}
// strapping his wrist: round and round it, a pat, a squeeze of the fist
const TP = 0.044, roll = () => B.mesh(K.geo('idl_tape', () => merge([part(B.lathe([[0.026, -0.016], [TP, -0.016], [TP, 0.016], [0.026, 0.016], [0.026, -0.016]], 28), 0x2f74d8), part(new THREE.CylinderGeometry(0.0262, 0.0262, 0.0324, 24, 1, true), 0xb8925c), part(new THREE.CylinderGeometry(TP + 0.0003, TP + 0.0003, 0.001, 28, 1, true), 0x1f55a8, [0, 0.004, 0])])), B.lamb('idl_tapeM', { vertexColors: true, side: THREE.DoubleSide })), bandGeo = () => K.geo('idl_band', () => part(B.lathe([[0.95, -0.5], [1, -0.46], [1, -0.1], [1.012, -0.09], [1.012, 0.1], [1, 0.12], [1, 0.46], [0.95, 0.5]], 30).rotateX(D2), 0x2f74d8));
function strap(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em, 0.13), D = em.dur, g = prop(em, 'tape', roll, shown(t, D)), out = fetched(t, D), arm = span(t, 0.55, 1.2, D - 1.25, D - 0.5), T0 = 1.4, N = 3, T1 = 4.0, on = span(t, 1.05, T0, T1, T1 + 0.4), u = ramp(t, T0 - 0.1, T1 + 0.1), a = u * N * Math.PI * 2, sq = span(t, 4.3, 4.5, 5.1, 5.4); if (em.warm) return H;
  const band = em.prop('band', () => B.mesh(bandGeo(), B.lamb('idl_bandM', { vertexColors: true })));
  turn(P, 'chest', 0.05 * arm); turn(P, 'head', 0.36 * arm * (1 - 0.8 * sq), 0.05 * arm, 0.03 * Math.sin(a) * on);
  const w = at(em, -0.0, 1.13, 0.36), lA = [-0.93, 0.12, 0.35], lB = [0.05, 0.95, -0.25]; go(em, H, 'L', arm, w, PALM, lA, lB, [0.9, -0.8, -0.1], sq > 0.5 ? FIST : { thumb: 0.5, index: 0.7, middle: 0.75, ring: 0.78, pinky: 0.8 });
  const wr = w.clone().add(B.dirW(em, 0.095 * s, 0.012 * s, -0.036 * s, v3()));
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_round', 'idl_round#tape');
  carry(em, H, 'R', out, h, { to: at(em, -0.16, 1.16, 0.34), bk: [-0.85, 0.2, 0.5], pole: [-0.9, -0.9, 0] });
  carry(em, H, 'R', on, h, { to: wr.add(B.dirW(em, 0.018 * (u - 0.5) * s, Math.cos(a) * 0.1 * s, (0.03 + Math.sin(a) * 0.095) * s, v3())), dir: [0.85, 0.25, 0.35], bk: [-0.3, 0.35 + 0.35 * Math.cos(a), 0.9], pole: [-0.9, -0.55, 0.1] });
  const k = ramp(u, 0.02, 0.3), z = lerp(0.35, 1, u); band.visible = u > 0.02 && arm > 0.05; band.userData.k = 1; if (band.visible) late(em, () => { if (!band.parent) return; const F = B.handFrame(em, 'L', _F), W = wristSize(em); band.quaternion.copy(F.q); band.position.set(-0.006, W[2], 0.03).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); band.scale.set(W[0] * k, W[1] * k, 0.046 * z).multiplyScalar(F.s * (0.02 + 0.98 * arm)); });
  face(em, { brow: -0.15 * on + 0.4 * sq, smile: 0.55 * sq, shut: 0.12 * on, angry: 0 });
  return H;
}
const _F = { wr: v3(), along: v3(), back: v3(), x: v3(), q: new THREE.Quaternion(), s: 1 }, wristSize = () => [0.049, 0.04, 0];
// the kicker's routine: hands together in front of him, down at the ball, up at the posts; the same again, a breath out
function kicker(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.13), D = em.dur, on = span(t, 0.15, 0.85, D - 0.9, D - 0.2), dn = span(t, 0.5, 0.95, 1.5, 1.95) + span(t, 2.6, 3.05, 3.5, 3.95), up1 = span(t, 1.6, 2.0, 2.5, 2.9) + span(t, 3.6, 4.0, D - 0.9, D - 0.4), wig = Math.sin(t * 11) * span(t, 0.9, 1.2, 4.0, 4.3), br = span(t, 4.1, 4.4, 4.5, 5.0);
  P.pelvis.setFromAxisAngle(I.X, 0.05 * on); turn(P, 'chest', 0.2 * on - 0.06 * br); turn(P, 'head', -0.12 * on + 0.5 * dn - 0.1 * up1, -0.22 * up1, 0); if (em.warm) return H;
  const c = [0, 1.03, 0.37]; go(em, H, 'L', on, at(em, 0.028, c[1], c[2] - 0.022), PALM, [-0.85, -0.3, 0.42], [0.42, 0.2, 0.88], [0.9, -0.9, 0], { thumb: 0.35, index: 0.42 + 0.06 * wig, middle: 0.46, ring: 0.5, pinky: 0.54 });
  go(em, H, 'R', on, at(em, -0.03, c[1] + 0.004, c[2] + 0.026), PALM, [0.85, -0.22, 0.42], [-0.42, 0.25, 0.88], [-0.9, -0.9, 0], { thumb: 0.35, index: 0.42 - 0.06 * wig, middle: 0.46 + 0.05 * wig, ring: 0.5, pinky: 0.54 });
  face(em, { brow: -0.3 * on, angry: 0.1 * on, shut: 0.12 * on, jaw: 0.22 * span(t, 4.4, 4.55, 4.8, 5.0), smile: 0 });
  return H;
}

// ===================================================================== OLIVER
// that's the shot: his fingers square round you, moved along a bit, in a bit
function frame(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.11), D = em.dur, on = span(t, 0.2, 0.9, D - 1.15, D - 0.45), x = 0.075 * Math.sin((t - 1.0) * 2.1) * span(t, 1.0, 1.3, 3.4, 3.7), z = 0.05 * span(t, 2.6, 3.0, 3.4, 3.8), nod = span(t, 3.5, 3.7, 4.2, 4.4) * Math.sin((t - 3.5) * 9);
  turn(P, 'chest', 0.03 * on, 0.6 * x, -0.04 * on); turn(P, 'head', 0.03 * on + 0.08 * nod, x * 1.4, 0.07 * on); if (em.warm) return H;
  for (const [S, sx] of SIDES) go(em, H, S, on, at(em, sx * 0.128 + x, 1.52, 0.38 + z), PALM, [sx * 0.04, 1, 0.12], [0, 0.12, -1], [sx, -1, 0], { thumb: -0.05, index: 0, middle: 0.85, ring: 0.9, pinky: 0.92 });
  face(em, { shut: 0.45 * on, brow: 0.25 * on + 0.35 * Math.abs(nod), smile: 0.35 * on + 0.35 * span(t, 3.4, 3.8, D - 0.5, D - 0.1), jaw: 0.06 });
  return H;
}
// his security torch (Lidl's finest): over there, over here, and off
const torch = () => B.mesh(K.geo('idl_torch', () => merge([part(new THREE.CylinderGeometry(0.0145, 0.0145, 0.12, 18).rotateX(D2), 0x1c1d21, [0, 0, 0]), part(new THREE.CylinderGeometry(0.0245, 0.0155, 0.035, 20).rotateX(D2), 0x26282d, [0, 0, 0.076]), part(new THREE.CylinderGeometry(0.0255, 0.0255, 0.014, 20).rotateX(D2), 0x303238, [0, 0, 0.1]), part(new THREE.CylinderGeometry(0.0222, 0.0222, 0.001, 20).rotateX(D2), 0xfff7d8, [0, 0, 0.1072]), part(new THREE.CylinderGeometry(0.0152, 0.0152, 0.007, 18).rotateX(D2), 0xf4c400, [0, 0, 0.052]), part(new THREE.CylinderGeometry(0.0158, 0.0158, 0.012, 18).rotateX(D2), 0x26282d, [0, 0, -0.062]), part(new THREE.BoxGeometry(0.009, 0.004, 0.014), 0xc22a2a, [0, 0.0155, 0.035])])), B.VCP(50, 0x555555));
K.defineGrip('idl_tube', 'wrap', { abs: [0, 0, 0], m1: ['+z', 'w'], m2: ['-y', '-n'] });
const beam = () => { const m = B.mesh(K.geo('idl_beam', () => { const g = new THREE.CylinderGeometry(0.12, 0.021, 0.5, 26, 6, true).rotateX(D2).translate(0, 0, 0.25), P = g.attributes.position, c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const v = (1 - P.getZ(i) / 0.5) ** 1.6; c.set([v, v * 0.95, v * 0.72], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }), B.basic('idl_beamM', { vertexColors: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); return m; };
function patrol(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.13), D = em.dur, g = prop(em, 'torch', torch, shown(t, D)), bm = em.prop('beam', beam), out = fetched(t, D), y = -0.55 * span(t, 1.3, 1.8, 2.2, 2.8) + 0.5 * span(t, 2.4, 3.0, 3.5, 4.0), lit = ramp(t, 1.15, 1.2) * (1 - ramp(t, 4.35, 4.4)), hm = span(t, 3.0, 3.2, 3.6, 3.9); if (em.warm) return H;
  turn(P, 'chest', 0.03 * out, 0.3 * y); turn(P, 'head', 0.07 * out, y, -0.05 * hm);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_tube', 'idl_tube#torch');
  carry(em, H, 'R', out, h, { to: at(em, -0.19 + 0.09 * y, 1.27, 0.3), ax: [0, 0, 1], dir: [Math.sin(y * 1.1), -0.12, Math.cos(y * 1.1)], bk: [-0.75, 0.55, -0.2], pole: [-0.9, -0.8, -0.1] });
  go(em, H, 'L', span(t, 0.7, 1.3, D - 1.2, D - 0.5), onBody(em, 'pelvis', wide(em) + 0.005, 0.1, 0.02, v3()), PALM, [-0.42, -0.42, 0.8], [0.88, 0.1, 0.45], [1, 0.05, -0.55], ONTO);
  bm.visible = lit > 0.5; if (bm.visible) late(em, () => { if (!bm.parent) return; bm.quaternion.copy(g.quaternion); bm.position.set(0, 0, 0.108).applyQuaternion(g.quaternion).multiplyScalar(em.kH).add(g.position); bm.scale.setScalar(em.kH); });
  face(em, { shut: 0.32 * out, brow: -0.3 * out + 0.6 * hm, angry: 0.1 * out, smile: 0.4 * span(t, 4.3, 4.6, D - 0.5, D - 0.1) });
  return H;
}
// a parcel: what's in it? shaken by his ear, once more, and a look at you
const parcel = () => { const t = K.tex('idl_label', 64, 48, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; for (let i = 0; i < 15; i++) c.fillRect(5 + i * 3.6, 6, 1 + (i * 7 % 3), 17); c.fillStyle = '#777'; c.fillRect(5, 29, 46, 4); c.fillRect(5, 37, 32, 4); }), g = new THREE.Group();
  g.add(B.mesh(K.geo('idl_parcel', () => merge([part(B.rbox(0.072, 0.088, 0.115, 0.003, 1), 0xb98a54), part(new THREE.BoxGeometry(0.0735, 0.0895, 0.022), 0xdec48c), part(new THREE.BoxGeometry(0.0732, 0.006, 0.1155), 0xa5773f, [0, 0.03, 0])])), B.VC()));
  const l = B.mesh(K.geo('idl_labelG', () => new THREE.PlaneGeometry(0.04, 0.03)), B.lamb('idl_labelM', { map: t })); l.position.set(0.014, -0.012, 0.0585); g.add(l); return g; };
function unbox(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em, 0.1), D = em.dur, g = prop(em, 'parcel', parcel, shown(t, D)), out = fetched(t, D), ear = span(t, 1.5, 2.05, 3.7, 4.2), sh = span(t, 2.1, 2.2, 2.6, 2.7) + span(t, 3.0, 3.1, 3.4, 3.5), w = Math.sin(t * 25) * sh, ooh = span(t, 3.6, 3.9, D - 0.9, D - 0.4); if (em.warm) return H;
  turn(P, 'chest', 0, 0.04 * ear); turn(P, 'head', 0.28 * out * (1 - ear) * (1 - ooh), 0.14 * ear, 0.15 * ear - 0.05 * ooh);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_round', 'idl_round#parcel');
  carry(em, H, 'R', out, h, { to: at(em, -0.1, 1.22, 0.34), bk: [-0.55, -0.85, -0.1], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', ear, h, { to: onHead(em, -0.185, 0.0 + 0.018 * w, 0.065, v3()), dir: [-0.12 + 0.1 * w, 1, 0.05], bk: [-0.8, -0.3, 0.45], pole: [-0.7, -1, 0.25] });
  face(em, { brow: 0.35 * ear + 0.75 * ooh, shut: 0.35 * ear * (1 - sh), surprise: 0.35 * ooh, smile: 0.75 * ooh, jaw: 0.14 * ooh });
  return H;
}
// like, comment and subscribe: it's down there; both thumbs up
function subscribe(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, a = span(t, 0.2, 0.8, 2.1, 2.6), jab = Math.max(0, Math.sin((t - 0.85) * 9.5)) * span(t, 0.85, 0.95, 2.0, 2.15), b = span(t, 2.2, 2.8, D - 1.0, D - 0.3), pop = pulse(t, 2.85, 0.1);
  turn(P, 'chest', 0.04 * a - 0.04 * b); turn(P, 'head', 0.1 * a + 0.05 * jab - 0.03 * b, 0, 0.09 * a - 0.11 * b); if (em.warm) return H;
  both(em, H, a, [0.15, 1.1 - 0.035 * jab, 0.38], PALM, [-0.12, -1, 0.3], [0.25, 0.35, 0.95], [1, 0.1, -0.1], POINT);
  both(em, H, b, [0.19, 1.2 + 0.02 * pop, 0.4], PALM, [-0.45, 0.05, 0.9], [0.88, 0, 0.45], [0.9, -1, 0], THUMB);
  face(em, { brow: 0.5 * a + 0.4 * b, smile: 0.7 * Math.max(a, b), jaw: 0.14 * a * Math.abs(Math.sin(t * 8)), shut: 0.05 });
  return H;
}

export const F = {
  harry: [{ id: 'i_harry_rose', dur: 5.9, f: roses }, { id: 'i_harry_spray', dur: 5.8, f: spray }, { id: 'i_harry_guns', dur: 4.2, f: guns }, { id: 'i_harry_brows', dur: 4.9, f: brows }],
  aidan: [{ id: 'i_aidan_dart', dur: 6, f: darts }, { id: 'i_aidan_head', dur: 5.8, f: head }, { id: 'i_aidan_peanut', dur: 6.4, f: peanut }, { id: 'i_aidan_wallet', dur: 5.4, f: wallet }],
  noah: [{ id: 'i_noah_gumshield', dur: 6, f: gumshield }, { id: 'i_noah_smack', dur: 4.6, f: smack }, { id: 'i_noah_strap', dur: 6.6, f: strap }, { id: 'i_noah_kicker', dur: 6, f: kicker }],
  oliver: [{ id: 'i_oliver_frame', dur: 5.4, f: frame }, { id: 'i_oliver_torch', dur: 5.8, f: patrol }, { id: 'i_oliver_parcel', dur: 6, f: unbox }, { id: 'i_oliver_subscribe', dur: 4.6, f: subscribe }],
};
