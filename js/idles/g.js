// THE LOBBY'S IDLES, FOUR MORE EACH (js/idles.js says how; js/idles/kit.js what they're made with): Dylan, Connor, Ethan, Ian
//   DYLAN   his round shades on, pushed up his nose, off again | a tambourine shaken by his shoulder, not a flicker on his face | drums that aren't there, and the crash | a swagger, stood still
//   CONNOR  heads or tails: a coin flicked, caught, slapped on the back of his hand | a tune on a tin whistle | his heart patted, a kiss blown up to the sky | his trousers hitched up
//   ETHAN   a sniff: a pasty, somewhere over there; his nose tapped | a drumstick | calm down, calm down | that nose blown, and a look in the tissue
//   IAN     a mug of tea, blown on first | a float held up to the light | it was this big. Bigger | a hand up over his eyes: rain, is that?
import * as THREE from 'three';
import * as K from '../emotekit/common.js';
import * as B from '../emotekit/kitb.js';
import * as I from './kit.js';
import { part, merge } from '../geo.js';
import { roundShades, shadeAt } from '../emotekit/dylan.js';
import { floatModel } from '../emotekit/ian.js';

const { ramp, lerp, pulse, span, turn, at, v3, onHead, onBody, mouth, face, atRest, go, both, fetch, fetched, shown, front, prop, grab, carry, settle, drink, late, wide, SIDES, PALM, TIPS, INDEX, LOOSE, OPEN, FIST, POINT, PINCH, CUP, ONTO } = I;
const D2 = Math.PI / 2, NONE = [0, 0, 0], _F = { wr: v3(), along: v3(), back: v3(), x: v3(), q: new THREE.Quaternion(), s: 1 }, _q = new THREE.Quaternion(), _t = v3();

// ===================================================================== DYLAN
// the shades: on, pushed up with a finger, chin up for a bit; off
const HG = [-0.0635, 0.0045, -0.0065], specs = () => { const g = new THREE.Group(), s = roundShades(); s.position.set(-HG[0], -HG[1], -HG[2]); g.add(s); return g; };
function shades(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em, 0.12), D = em.dur, ON = 1.98, OFF = 4.5, worn = t > ON && t < OFF, g = prop(em, 'shades', specs, shown(t, D)); if (em.warm) return H;
  const out = fetched(t, D), a = span(t, 1.2, 1.85, 2.1, 2.55), b = span(t, 3.85, 4.4, 4.6, 5.0), rest = span(t, 2.1, 2.5, 3.9, 4.3), push = span(t, 2.55, 2.95, 3.15, 3.55), cool = span(t, 2.0, 2.4, 4.0, 4.3), nod = Math.sin((t - 3.1) * 7) * span(t, 3.1, 3.25, 3.8, 4.0);
  turn(P, 'chest', -0.07 * cool); turn(P, 'head', 0.22 * out * (1 - a) * (1 - b) * (1 - cool) - 0.15 * cool + 0.07 * nod, 0.2 * cool * Math.sin((t - 2.2) * 1.6), 0.05 * cool);
  fetch(em, H, 'R', t, D, PINCH); const w = shadeAt(em.c.rag), hinge = _t.set(w.x + HG[0] * s, w.y + HG[1] * s, w.z + HG[2] * s).clone(), to = K.onPart(em, 'head', hinge, 0, v3());
  const home = em.marks.home || (em.marks.home = g.parent); if (!worn && g.parent !== home) home.add(g);      // (off his face again)
  const h = worn ? em.marks.hR : grab(em, H, 'R', g, 'idl_specs', 'idl_specs#shades');
  if (worn) { K.letGo(em, 'R'); K.pin(em, g, 'head', hinge, _q.identity()); g.scale.setScalar(s); }
  if (h) { carry(em, H, 'R', out, h, { to: at(em, -0.14 - 0.03 * rest, 1.2 - 0.1 * rest, 0.32), ax: [1, 0, 0], dir: [0.55, 0.8, 0.1], bk: [-0.6, 0.1, 0.75], pole: [-0.9, -1, 0] });
    for (const k of [a, b]) carry(em, H, 'R', k, h, { to: worn ? to : settle(em, g, NONE, to, k), q: P.head, pole: [-1, -0.75, 0.15] }); }
  go(em, H, 'R', push, onHead(em, (w.x - em.c.rag.parts.head.def.center.x) / s, 0.02, 0.128 + 0.02 * (1 - span(t, 2.85, 2.95, 3.1, 3.2)), v3()), INDEX('R'), [0.5, 0.8, -0.32], [-0.35, 0.25, 0.9], [-0.9, -1, 0.15], POINT);
  face(em, { brow: 0.1 * cool, smile: 0, jaw: 0.05, shut: 0.15 * cool });
  return H;
}
// a tambourine up by his shoulder, his other hand behind his back; he's not here to smile
const TR = 0.1, tamb = () => B.mesh(K.geo('idl_tamb', () => { const p = [part(B.lathe([[TR - 0.006, -0.0165], [TR, -0.0165], [TR, 0.0165], [TR - 0.006, 0.0165], [TR - 0.006, -0.0165]], 40).rotateX(D2), 0xb5793a)]; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.35; if (Math.cos(a) > 0.86) continue; for (const z of [-0.0035, 0.0035]) p.push(part(new THREE.CylinderGeometry(0.0125, 0.0125, 0.0012, 14).rotateX(D2), 0xe0d3a0, [Math.cos(a) * (TR + 0.003), Math.sin(a) * (TR + 0.003), z])); } return merge(p); }), B.phong('idl_tambM', { vertexColors: true, side: THREE.DoubleSide, shininess: 60, specular: 0x666655 }));
function shaken(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.14), D = em.dur, g = prop(em, 'tamb', tamb, shown(t, D)), out = fetched(t, D), sh = span(t, 1.15, 1.4, D - 1.5, D - 1.3), w = Math.sin((t - 1.2) * 15) * sh, sw = Math.sin((t - 1.2) * 3.75) * sh, look = span(t, 3.0, 3.3, 3.9, 4.2); if (em.warm) return H;
  turn(P, 'chest', -0.03 * out, 0, 0.035 * sw); turn(P, 'head', -0.13 * out, 0.4 * look, -0.05 * out - 0.03 * sw);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'tamb', 'tamb#idl');
  carry(em, H, 'R', out, h, { p: [TR, 0, 0], to: at(em, -(wide(em) + 0.09) + 0.012 * w, 1.33 + 0.02 * w, 0.28), ax: [1, 0, 0], dir: [-0.35 - 0.05 * w, -0.94, 0.1 + 0.22 * w], bk: [-0.75, 0.3, -0.45], pole: [-0.6, -1, 0.1] });
  go(em, H, 'L', span(t, 0.3, 0.95, D - 1.0, D - 0.3), onBody(em, 'pelvis', 0.03, 0.05, -0.2, v3()), PALM, [-0.8, -0.5, -0.1], [0.1, 0.05, -1], [1, -0.2, -0.7], CUP);
  face(em, { shut: 0.28 * out, brow: -0.1 * out, smile: 0, jaw: 0.03 });
  return H;
}
// drums that aren't there: round the kit, and the crash at the end left ringing
function drums(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.14), D = em.dur, on = span(t, 0.15, 0.7, D - 0.9, D - 0.25), BT = 0.34, b = (t - 0.75) / BT, play = span(t, 0.7, 0.8, 3.2, 3.35), st = (o) => play * Math.pow(Math.max(0, Math.sin((b + o) * Math.PI)), 1.2), l = st(0), r = st(1), rnd = 0.12 * Math.sin((t - 0.75) * 1.85) * play, up1 = span(t, 3.1, 3.4, 3.44, 3.66), crash = span(t, 3.44, 3.66, 4.3, 4.75);
  turn(P, 'chest', 0.05 * on + 0.03 * (l + r) * play - 0.05 * crash, rnd * 1.4 - 0.12 * crash); turn(P, 'head', 0.1 * on + 0.07 * Math.sin(b * Math.PI * 2) * play - 0.1 * crash, rnd - 0.3 * crash, -0.05 * on); if (em.warm) return H;
  go(em, H, 'L', on, at(em, 0.13 + rnd, 1.05 + 0.11 * l, 0.36), PALM, [-0.3, -0.28 + 0.7 * l, 0.9], [0.45, 0.85, 0.2], [0.9, -0.8, -0.2], FISTY);
  go(em, H, 'R', on, at(em, -0.13 + rnd, 1.05 + 0.11 * r, 0.36), PALM, [0.3, -0.28 + 0.7 * r, 0.9], [-0.45, 0.85, 0.2], [-0.9, -0.8, -0.2], FISTY);
  go(em, H, 'R', Math.max(up1, crash), at(em, -0.36, 1.42 - 0.09 * crash + 0.09 * up1, 0.38), PALM, [-0.15, 0.55 - 0.7 * crash, 0.8], [-0.5, 0.8, 0.1], [-0.9, -0.8, -0.1], FISTY);
  face(em, { shut: 0.4 * play, brow: -0.2 * play + 0.45 * crash, jaw: 0.16 * play + 0.25 * crash, smile: 0.35 * crash, angry: 0.1 * play });
  return H;
}
const FISTY = { thumb: 0.6, index: 0.7, middle: 0.8, ring: 0.86, pinky: 0.9 };
// that walk, without going anywhere: his shoulders rolling, his arms out from his sides, his chin up
function swagger(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.15), D = em.dur, on = span(t, 0.1, 0.8, D - 0.95, D - 0.2), a = (t - 0.3) * 3.3, s = Math.sin(a) * on, c = Math.sin(a - 0.7) * on, look = Math.sin((t - 0.6) * 1.45) * on;
  P.pelvis.setFromAxisAngle(I.Z, -0.03 * s); turn(P, 'chest', -0.05 * on, 0.17 * s, 0.075 * c); turn(P, 'head', -0.14 * on, 0.32 * look - 0.1 * s, -0.05 * c - 0.03 * on); if (em.warm) return H;
  for (const [S, sx] of SIDES) go(em, H, S, on, at(em, sx * (wide(em) + 0.13 - 0.02 * sx * c), 0.93 + 0.03 * sx * c, 0.1 - sx * 0.13 * s), PALM, [-sx * 0.12, -0.9, 0.35 - sx * 0.2 * s], [sx * 0.75, 0.05, 0.6], [sx, 0.1, -0.7], { thumb: 0.4, index: 0.5, middle: 0.56, ring: 0.6, pinky: 0.64 });
  face(em, { shut: 0.25 * on, brow: 0.12 * on, jaw: 0.1 * on, smile: 0 });
  return H;
}

// ===================================================================== CONNOR
// heads or tails: up off his thumb, back into his hand, over onto the other one; and?
const coin = () => B.mesh(K.geo('idl_coin', () => merge([part(new THREE.CylinderGeometry(0.0145, 0.0145, 0.0022, 26), 0xe2b93f), part(new THREE.TorusGeometry(0.0132, 0.0009, 5, 26).rotateX(D2), 0xc99a28, [0, 0.0012, 0]), part(new THREE.TorusGeometry(0.0132, 0.0009, 5, 26).rotateX(D2), 0xc99a28, [0, -0.0012, 0]), part(new THREE.CylinderGeometry(0.006, 0.006, 0.0032, 6), 0xc99a28)])), B.VCP(90, 0x998855));
function toss(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em, 0.11), D = em.dur, T0 = 1.42, T1 = 2.12, SL = 2.72, held = t < T0, g = prop(em, 'coin', coin, t < T1 || t > SL ? span(t, 0.36, 0.55, D - 0.8, D - 0.6) : 0); if (em.warm) return H;
  const rdy = span(t, 0.62, 1.1, D - 1.3, D - 0.8), fl = pulse(t, T0 + 0.02, 0.09), u = Math.max(0, Math.min(1, (t - T0) / (T1 - T0))), L = span(t, 1.95, 2.45, D - 1.15, D - 0.5), slap = span(t, 2.35, 2.68, 3.25, 3.65), hit = pulse(t, SL, 0.07), see = span(t, 3.3, 3.6, D - 0.9, D - 0.5), y = 4 * u * (1 - u);
  turn(P, 'chest', 0.04 * L); turn(P, 'head', 0.2 * rdy * (1 - L) - 0.32 * y + 0.36 * L * (1 - 0.6 * span(t, 4.1, 4.4, 5, 5.3)), 0, 0.09 * see);
  fetch(em, H, 'R', t, D, PINCH); const h = held ? grab(em, H, 'R', g, 'idl_bit', 'idl_bit#coin') : null; if (!held) K.letGo(em, 'R');
  const R0 = at(em, -0.08, 1.13 + 0.03 * fl - 0.02 * pulse(t, T1 + 0.03, 0.09), 0.37);
  go(em, H, 'R', rdy, R0, h ? h.at(NONE) : [0, -0.03, -0.09], [0.42, 0.12, 0.9], [-0.55, -0.8, 0], [-0.9, -1, 0], held ? PINCH : t > T1 - 0.06 && t < SL ? FIST : OPEN);
  const lA = [-0.93, 0.1, 0.35], lB = [0.05, 1, 0], c = at(em, 0.03, 1.1 - 0.012 * hit, 0.35, v3()); go(em, H, 'L', L, c, [0, 0, -0.07], lA, lB, [0.9, -0.8, -0.1], { thumb: 0.35, index: 0.42, middle: 0.45, ring: 0.48, pinky: 0.5 });
  go(em, H, 'R', slap, c.clone().add(B.dirW(em, 0, (0.045 + 0.08 * (1 - ramp(t, 2.6, SL))) * s, 0.0, v3())), [0, -0.022, -0.085], [0.9, 0.05, 0.42], [0, 1, 0.05], [-0.9, -0.5, 0], OPEN);
  if (t >= T0 && t < T1) { const m = em.marks.coin || (em.marks.coin = g.position.clone()); g.position.copy(m).lerp(R0, u); g.position.y += 0.36 * s * y; g.rotation.set(t * 27, em.c.rag.yaw, 0); }
  else if (t >= SL) late(em, () => { if (!g.parent) return; const F = B.handFrame(em, 'L', _F); g.position.set(0, 0.0185, -0.045).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); g.quaternion.copy(F.q); });
  face(em, { brow: 0.4 * y + 0.7 * see, smile: 0.35 * rdy * (1 - see) + 0.75 * span(t, 3.9, 4.2, D - 0.6, D - 0.2), shut: 0.1 * L, surprise: 0.2 * see, jaw: 0.12 * see });
  return H;
}
// a tune on a tin whistle, his fingers going, his eyes shut (you'll have to imagine it)
const WL = 0.145, whistle = () => B.mesh(K.geo('idl_whistle', () => { const p = [part(new THREE.CylinderGeometry(0.0062, 0.0056, 0.25, 16), 0xd6b25a, [0, -0.02, 0]), part(new THREE.CylinderGeometry(0.0085, 0.0085, 0.034, 14), 0x1f7a45, [0, 0.112, 0]), part(new THREE.BoxGeometry(0.013, 0.02, 0.0075), 0x1f7a45, [0, 0.136, -0.002])]; for (let i = 0; i < 6; i++) p.push(part(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0008, 10).rotateX(D2), 0x3a2d10, [0, 0.055 - i * 0.021 - (i > 2 ? 0.008 : 0), 0.0061])); return merge(p); }), B.VCP(80, 0x888866));
K.defineGrip('idl_whistle', 'pinch', { pf: [1, 2, 3], pre: [30, 35, 15], face: '+z', into: '+x', abs: [0, -0.045, 0], depth: 0 });
function tune(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em, 0.11), D = em.dur, g = prop(em, 'whistle', whistle, shown(t, D)), out = fetched(t, D), pl = span(t, 1.15, 1.75, 4.6, 5.1), sw = Math.sin((t - 1.6) * 3.4) * pl, n = Math.floor((t - 1.6) / 0.19), f = (i) => 0.5 - 0.16 * pl * (Math.sin(n * (2.3 + i) + i * 1.7) > 0.1 ? 1 : 0); if (em.warm) return H;
  turn(P, 'chest', -0.02 * pl, 0.05 * sw, 0.03 * sw); turn(P, 'head', 0.06 * pl, 0.05 * sw, -0.07 * sw);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_whistle', 'idl_whistle#tin'), dir = [0, 0.72, -0.69], top = [0, WL, -0.002], lip = mouth(em, -0.002, 0.006, v3());
  carry(em, H, 'R', out, h, { to: at(em, -0.1, 1.13, 0.33), dir: [0.45, 0.85, -0.2], bk: [-0.45, 0.1, 0.9], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', pl, h, { p: top, to: settle(em, g, top, lip, pl), dir, bk: [-0.35, 0.45, 0.8], pole: [-1, -0.7, 0] });
  const hp = lip.clone().add(B.dirW(em, 0, -dir[1] * 0.115 * s, -dir[2] * 0.115 * s, v3()));      // (his left hand above the right one on it)
  go(em, H, 'L', span(t, 1.2, 1.85, 4.45, 5.2), hp, [0.004, -0.032, -0.108], [-0.86, 0.32, 0.3], [0.3, 0.55, 0.78], [1, -0.75, 0.05], { thumb: 0.45, index: f(0), middle: f(1), ring: f(2), pinky: 0.32 });
  face(em, { shut: 0.8 * pl, brow: 0.35 * pl + 0.2 * Math.max(0, sw), smile: 0.6 * span(t, 4.8, 5.1, D - 0.6, D - 0.2), jaw: 0.03 });
  return H;
}
// his heart, patted twice; a kiss off his fingertips, and that one's for up there
function heart(em, t) {
  const P = em.c.rag.pose, H = atRest(em), D = em.dur, a = span(t, 0.2, 0.75, 1.75, 2.15), pat = Math.max(pulse(t, 0.95, 0.07), pulse(t, 1.3, 0.07)), k = span(t, 1.85, 2.35, 2.55, 2.95), up1 = span(t, 2.6, 3.15, D - 1.05, D - 0.45), sd = span(t, 2.35, 2.9, D - 0.85, D - 0.2), on = span(t, 0.2, 0.75, 2.95, 3.0);      // (his hand goes from his heart straight to his lips)
  turn(P, 'chest', -0.03 * a - 0.07 * up1, -0.05 * a); turn(P, 'head', 0.12 * a + 0.05 * k - 0.36 * up1, -0.1 * up1 + 0.06 * a, 0.04 * a); if (em.warm) return H;
  go(em, H, 'R', on, front(em, 0.07, 0.4, 0.028 + 0.035 * (1 - Math.max(pat, span(t, 1.3, 1.36, 1.7, 1.9)))), PALM, [0.8, 0.5, 0.1], [-0.15, 0.1, 1], [-0.9, -0.7, 0.2], OPEN);
  go(em, H, 'R', sd, at(em, -0.27, 1.42, 0.36), TIPS, [0.1, 0.95, 0.2], [-0.8, 0, 0.55], [-1, -0.7, 0.1], PINCH);
  go(em, H, 'R', k, mouth(em, 0, 0.01, v3()), TIPS, [0.6, 0.74, -0.25], [-0.5, 0.2, 0.85], [-0.9, -1, 0.1], PINCH);
  go(em, H, 'R', up1, at(em, -0.27, 1.78, 0.3), PALM, [0.1, 1, 0.1], [-0.6, 0.05, -0.7], [-1, -0.5, 0.2], POINT);
  face(em, { shut: 0.55 * a + 0.4 * k, jaw: 0.1 * k, smile: 0.25 * a + 0.55 * up1, brow: 0.2 * a + 0.45 * up1 });
  return H;
}
// his trousers hitched up: a good heave, a wriggle, a sniff. Better
function hitch(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.13), D = em.dur, on = span(t, 0.15, 0.7, 2.55, 3.15), hv = span(t, 0.85, 1.05, 1.2, 1.35) + span(t, 1.45, 1.65, 2.4, 2.6), wr = Math.sin((t - 1.7) * 13) * span(t, 1.65, 1.75, 2.25, 2.4), sn = pulse(t, 2.95, 0.12), done = span(t, 2.7, 3.0, D - 0.7, D - 0.2);
  P.pelvis.setFromAxisAngle(I.Y, 0.07 * wr); turn(P, 'chest', 0.06 * on - 0.07 * hv - 0.04 * done, -0.05 * wr); turn(P, 'head', 0.3 * on * (1 - 0.6 * hv) - 0.05 * done - 0.08 * sn, 0, 0.03 * wr); if (em.warm) return H;
  for (const [S, sx] of SIDES) go(em, H, S, on, onBody(em, 'pelvis', sx * (wide(em) - 0.03), 0.09 + 0.028 * hv, 0.105, v3()), [0, -0.02, -0.095], [-sx * 0.35, -0.82, 0.12], [sx * 0.62, 0.05, 0.75], [sx, -0.1, -0.5], FISTY);
  face(em, { brow: 0.35 * hv + 0.3 * done, jaw: 0.06, shut: 0.25 * hv + 0.3 * sn, smile: 0.45 * done });
  return H;
}

// ===================================================================== ETHAN
// three postcodes away: up goes his nose, round it goes after it; got it. He taps it
function sniff(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, on = span(t, 0.2, 0.8, 3.0, 3.5), s = Math.max(0, Math.sin((t - 0.7) * 11)) * (span(t, 0.7, 0.8, 1.35, 1.5) + span(t, 1.9, 2.0, 2.8, 2.95)), y = 0.45 * span(t, 0.8, 1.5, 1.7, 2.3) - 0.5 * span(t, 1.8, 2.7, 3.3, 4.0), tap = span(t, 3.1, 3.7, D - 1.0, D - 0.35), tp = Math.max(pulse(t, 3.95, 0.07), pulse(t, 4.25, 0.07));
  turn(P, 'chest', 0.09 * on, 0.35 * y); turn(P, 'head', -0.18 * on - 0.045 * s + 0.05 * tap, y, 0.05 * on * Math.sign(y) * Math.min(1, Math.abs(y) * 4) + 0.08 * tap); if (em.warm) return H;
  go(em, H, 'R', tap, onHead(em, -0.024 - 0.022 * (1 - tp), -0.002, 0.118 + 0.006 * (1 - tp), v3()), INDEX('R'), [0.6, 0.74, -0.3], [-0.6, 0.25, 0.75], [-0.9, -1, 0.15], POINT);
  face(em, { shut: 0.5 * on + 0.1 * s, brow: 0.35 * on + 0.55 * tap, smile: 0.15 * on + 0.75 * tap, jaw: 0.02 });
  return H;
}
// a drumstick out of the bucket: a bite, a pull at it, a good chew
const legGeo = (bit) => K.geo('idl_leg' + bit, () => { const g = B.lathe([[0, 0.02], [0.0095, 0.022], [0.0135, 0.034], [0.022, 0.052], [0.0275, 0.07], [0.0285, 0.085], [0.0235, 0.1], [0.012, 0.109], [0, 0.111]], 20), P = g.attributes.position, c = v3(0.006, 0.106, 0.016), v = v3(), col = new Float32Array(P.count * 3), a = new THREE.Color(0xa85a1c), b = new THREE.Color(0xd8903a), w = new THREE.Color(0xf4dcb4), k = new THREE.Color();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = Math.sin(v.x * 420) * Math.sin(v.y * 380 + 1) * Math.sin(v.z * 400 + 2); v.x *= 1 + 0.09 * n; v.z *= 1 + 0.09 * n; k.copy(a).lerp(b, 0.5 + 0.5 * n); if (bit) { const d = v.distanceTo(c); if (d < 0.029) { v.sub(c).setLength(0.029 + 0.0016 * Math.sin(v.x * 800)).add(c); k.copy(w); } } P.setXYZ(i, v.x, v.y, v.z); col.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); g.computeVertexNormals(); return g; });
const leg = () => { const g = new THREE.Group(), m = B.lamb('idl_legM', { vertexColors: true, side: THREE.DoubleSide }); g.add(B.mesh(legGeo(0), m), B.mesh(legGeo(1), m), B.mesh(K.geo('idl_bone', () => merge([part(new THREE.CylinderGeometry(0.0058, 0.0062, 0.075, 12), 0xf3ead6, [0, -0.008, 0]), part(new THREE.SphereGeometry(0.0088, 10, 8), 0xf3ead6, [0.0045, -0.046, 0]), part(new THREE.SphereGeometry(0.0088, 10, 8), 0xf3ead6, [-0.0045, -0.046, 0])])), B.VC())); return g; };
function drumstick(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, g = prop(em, 'leg', leg, shown(t, D)), out = fetched(t, D), eat = span(t, 1.35, 1.85, 2.35, 2.75), bit = t > 2.2, pull = span(t, 2.0, 2.2, 2.25, 2.4), chew = span(t, 2.6, 2.8, 4.8, 5.1), yes = span(t, 3.0, 3.3, 4.6, 5.0); if (em.warm) return H;
  const [whole, had] = g.userData.in.children; whole.visible = !bit; had.visible = bit;
  turn(P, 'chest', 0.05 * eat); turn(P, 'head', 0.24 * out * (1 - eat) * (1 - yes) + 0.08 * eat - 0.08 * pull + 0.06 * Math.sin((t - 3.2) * 7) * yes, -0.12 * eat - 0.1 * pull, -0.06 * chew);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_round', 'idl_round#leg');
  carry(em, H, 'R', out, h, { to: at(em, -0.12, 1.16, 0.33), dir: [0.3, 0.9, 0.15], bk: [-0.8, -0.1, 0.6], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', eat, h, { p: [0, 0.094, 0], to: settle(em, g, [0, 0.094, 0], mouth(em, 0, 0.012 + 0.03 * pull, v3()), eat), dir: [0.72, 0.62, -0.3], bk: [-0.45, -0.15, 0.9], pole: [-0.9, -0.8, 0.1] });
  face(em, { jaw: 0.95 * span(t, 1.6, 1.82, 1.95, 2.1) + 0.2 * chew * Math.abs(Math.sin(t * 8.5)), shut: 0.45 * eat + 0.3 * chew, smile: 0.55 * chew, brow: 0.4 * out * (1 - eat) + 0.4 * yes });
  return H;
}
// calm down: both palms pressing it all down, twice; and he's right here
function calma(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.12), D = em.dur, on = span(t, 0.2, 0.75, 2.7, 3.15), p = span(t, 0.9, 1.3, 1.45, 1.75) + span(t, 1.85, 2.25, 2.55, 2.8), pt = span(t, 2.75, 3.25, D - 0.95, D - 0.35), jab = Math.max(pulse(t, 3.4, 0.09), pulse(t, 3.75, 0.09));
  turn(P, 'chest', -0.05 * on - 0.06 * pt); turn(P, 'head', -0.09 * on + 0.09 * p - 0.08 * pt + 0.07 * jab, 0.06 * Math.sin(t * 2) * on, 0.05 * pt); if (em.warm) return H;
  both(em, H, on, [0.21, 1.17 - 0.085 * p, 0.36], PALM, [-0.12, 0.2 + 0.12 * p, 1], [0.05, 1, -0.15], [0.95, -0.75, -0.2], OPEN);
  go(em, H, 'R', pt, at(em, -0.17, 1.02 - 0.05 * jab, 0.37), PALM, [0.1, -1, 0.22], [-0.35, 0.25, 0.95], [-1, 0.05, -0.2], POINT);
  go(em, H, 'L', pt, front(em, 0.02, 0.38, 0.03), PALM, [-0.8, 0.5, 0.1], [0.15, 0.1, 1], [0.9, -0.7, 0.2], OPEN);
  face(em, { shut: 0.4 * on, brow: 0.25 * on + 0.4 * pt, smile: 0.3 * on + 0.55 * pt, jaw: 0.1 * p });
  return H;
}
// that nose, blown: some honk. A look in the tissue, and he wishes he hadn't
const tissue = () => B.mesh(K.geo('idl_tissue', () => { const g = new THREE.SphereGeometry(0.03, 18, 12), P = g.attributes.position, v = v3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const a = Math.atan2(v.z, v.x), h = v.y / 0.03; v.multiplyScalar(1 + 0.16 * Math.sin(a * 5 + h * 4) + 0.1 * Math.sin(a * 9 - h * 6)); if (h > 0) { v.x *= 1 + 0.75 * h; v.y *= 1.25 + 0.2 * Math.sin(a * 4); } P.setXYZ(i, v.x, v.y + 0.012, v.z * 0.8); } g.computeVertexNormals(); return part(g, 0xffffff); }), B.lamb('idl_tissueM', { vertexColors: true, side: THREE.DoubleSide }));
function blow(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, g = prop(em, 'tissue', tissue, shown(t, D)), out = fetched(t, D), on = span(t, 1.15, 1.7, 2.85, 3.3), hk = (span(t, 1.8, 1.86, 2.1, 2.2) + span(t, 2.35, 2.41, 2.7, 2.8)), sh = Math.sin(t * 41) * hk, see = span(t, 3.1, 3.5, 4.2, 4.5), ew = span(t, 3.75, 3.9, 4.4, 4.7); if (em.warm) return H;
  turn(P, 'chest', 0.09 * on + 0.06 * hk); turn(P, 'head', 0.1 * on + 0.1 * hk + 0.34 * see * (1 - ew) - 0.1 * ew, 0.012 * sh + 0.16 * ew, 0.02 * sh);
  fetch(em, H, 'R', t, D, PINCH); const h = grab(em, H, 'R', g, 'idl_card', 'idl_card#tissue');
  carry(em, H, 'R', out, h, { to: at(em, -0.06, 1.22, 0.31), dir: [0.3, 0.75, 0.55 - 0.6 * see], bk: [-0.55, -0.5, 0.55], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', on, h, { p: [0, 0.03, 0], to: mouth(em, 0.026, 0.032, v3()), dir: [0.25, 0.72, -0.6], bk: [-0.65, 0.1, 0.75], pole: [-0.95, -0.9, 0.1] });
  go(em, H, 'L', span(t, 1.05, 1.75, 2.85, 3.55), mouth(em, 0.018, 0.045, v3()).add(B.dirW(em, 0.032 * em.kH, 0, 0, v3())), [0, -0.018, -0.12], [-0.45, 0.85, -0.25], [0.7, 0.05, 0.7], [0.95, -0.9, 0.1], CUP);
  face(em, { shut: 0.95 * on, brow: -0.3 * hk + 0.3 * see + 0.4 * ew, sad: 0.45 * ew, jaw: 0.05 + 0.12 * ew, smile: 0 });
  return H;
}

// ===================================================================== IAN
// a mug of tea: blown on, sipped at. Lovely
const mug = () => { const g = new THREE.Group(); g.add(B.mesh(K.geo('idl_mug', () => merge([part(B.lathe([[0, -0.045], [0.034, -0.045], [0.0375, -0.042], [0.039, 0.044], [0.0375, 0.0465], [0.0355, 0.044], [0.0345, 0.03]], 28), 0xf2efe6), part(new THREE.CylinderGeometry(0.0392, 0.0388, 0.014, 28, 1, true), 0x5f7434, [0, 0.012, 0]), part(new THREE.CylinderGeometry(0.0385, 0.0383, 0.004, 28, 1, true), 0x5f7434, [0, -0.008, 0]), part(new THREE.CylinderGeometry(0.0348, 0.0348, 0.001, 24), 0xa5652c, [0, 0.032, 0]), part(new THREE.TorusGeometry(0.0235, 0.0056, 10, 20, Math.PI * 1.12).rotateZ(-D2 - 0.19), 0xf2efe6, [0.0375, 0.0, 0], NONE, [1, 1.1, 1])])), B.phong('idl_mugM', { vertexColors: true, side: THREE.DoubleSide, shininess: 60, specular: 0x444444 }))); return g; };
// (a hand round the mug itself, its handle on the far side)
K.defineGrip('idl_mug', 'wrap', { abs: [0, -0.004, 0], m1: ['+y', 'w'], m2: ['+x', 'n'], spread: [0, 0, 2, 4] });
function tea(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, g = prop(em, 'mug', mug, shown(t, D)), out = fetched(t, D), near = span(t, 1.1, 1.6, 2.7, 3.0), bl = span(t, 1.65, 1.8, 2.0, 2.15) + span(t, 2.25, 2.4, 2.6, 2.75), sip = span(t, 2.75, 3.2, 3.95, 4.4), a = sip * (0.3 + 0.35 * ramp(t, 3.2, 3.8)), ah = span(t, 4.4, 4.65, D - 0.8, D - 0.4); if (em.warm) return H;
  turn(P, 'chest', 0.03 * near - 0.04 * sip); turn(P, 'head', 0.36 * near + 0.05 * out - 0.09 * sip - 0.04 * ah, 0, 0.07 * ah);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_mug', 'idl_mug#tea');
  carry(em, H, 'R', out, h, { to: at(em, -0.1, 1.17, 0.33), bk: [-1, 0, 0.15], pole: [-0.9, -0.9, 0] });
  carry(em, H, 'R', near, h, { to: at(em, -0.045, 1.3, 0.31), bk: [-1, 0, 0.1], pole: [-0.9, -0.9, 0.1] });
  drink(em, H, 'R', sip, h, g, 0.046, 0.036, a, [-0.9, -0.8, 0.1]);
  go(em, H, 'L', span(t, 0.75, 1.4, 2.7, 3.35), at(em, -0.1, 1.17, 0.33).lerp(at(em, -0.045, 1.3, 0.31, v3()), Math.max(near, ramp(t, 2.6, 2.7))).add(B.dirW(em, 0.012 * em.kH, -0.05 * em.kH, 0, v3())), [0, -0.018, -0.08], [-0.75, 0.12, 0.65], [0.1, -1, 0.1], [0.9, -1, 0], { thumb: 0.1, index: 0.2, middle: 0.2, ring: 0.22, pinky: 0.26 });      // (his other hand under it, for the warm)
  face(em, { shut: 0.3 * near + 0.6 * sip + 0.55 * ah * span(t, 4.4, 4.55, 5.0, 5.2), jaw: 0.14 * bl + 0.1 * sip + 0.2 * pulse(t, 4.6, 0.14), surprise: 0.3 * bl, brow: 0.2 * near + 0.35 * ah, smile: 0.65 * ah });
  return H;
}
// one of his floats, held up to the light and turned round; blown clean
const bung = () => { const g = new THREE.Group(), f = floatModel(); f.position.y = -0.008; f.scale.setScalar(1.25); g.add(f); return g; };
function float(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, g = prop(em, 'float', bung, shown(t, D)), out = fetched(t, D), upk = span(t, 1.1, 1.7, 3.0, 3.5), tw = Math.sin((t - 1.7) * 2.7) * upk, bl = span(t, 3.4, 3.6, 3.95, 4.15), ok = span(t, 4.1, 4.4, D - 0.9, D - 0.4); if (em.warm) return H;
  turn(P, 'chest', -0.03 * upk + 0.04 * bl); turn(P, 'head', -0.12 * upk + 0.24 * out * (1 - upk) + 0.02 * bl + 0.05 * Math.sin((t - 4.2) * 8) * ok, -0.08 * out, 0.1 * upk);
  fetch(em, H, 'R', t, D, PINCH); const h = grab(em, H, 'R', g, 'idl_card', 'idl_card#float');
  carry(em, H, 'R', out, h, { to: at(em, -0.05, 1.27, 0.32), dir: [0.12, 1, 0.05], bk: [-0.7, -0.2, 0.6], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', upk, h, { to: at(em, -0.17, 1.52, 0.42), dir: [0.12 + 0.12 * tw, 1, 0.05], bk: [-0.75 + 0.2 * tw, -0.1, 0.65 + 0.35 * tw], pole: [-0.9, -1, 0.1] });
  face(em, { shut: 0.5 * upk, brow: 0.15 * upk + 0.4 * ok, jaw: 0.12 * bl + 0.05 * upk, surprise: 0.3 * bl, smile: 0.55 * ok });
  return H;
}
// it was this big. No: this big. No word of a lie
function thisBig(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.12), D = em.dur, on = span(t, 0.2, 0.8, D - 0.95, D - 0.25), x = 0.11 + 0.085 * ramp(t, 1.4, 1.65) + 0.11 * ramp(t, 2.2, 2.5) + 0.05 * ramp(t, 2.95, 3.2), hit = pulse(t, 0.95, 0.09) + pulse(t, 1.7, 0.08) + pulse(t, 2.55, 0.08), nod = Math.sin((t - 3.2) * 8.5) * span(t, 3.2, 3.35, 4.0, 4.2);
  turn(P, 'chest', 0.03 * on - 0.05 * ramp(t, 2.2, 2.6) * on); turn(P, 'head', 0.16 * on * (1 - ramp(t, 1.2, 1.5)) + 0.08 * nod, 0.16 * (span(t, 1.4, 1.6, 1.9, 2.1) - span(t, 2.2, 2.4, 2.7, 2.9)), 0.07 * ramp(t, 2.9, 3.2) * on); if (em.warm) return H;
  both(em, H, on, [x, 1.14 - 0.02 * hit, 0.38], PALM, [0, 0.12, 1], [1, 0.05, 0.05], [0.9, -1, -0.1], OPEN);
  face(em, { brow: 0.3 * on + 0.5 * ramp(t, 2.2, 2.5) * on, smile: 0.3 * on + 0.3 * ramp(t, 3, 3.3) * on, jaw: 0.2 * on * Math.abs(Math.sin(t * 8)) * (1 - ramp(t, 3.1, 3.3)), shut: 0.05 });
  return H;
}
// is that rain? a hand over his eyes, the other one out for it; typical
function weather(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.12), D = em.dur, v = span(t, 0.2, 0.9, 3.3, 3.9), y = 0.4 * span(t, 0.9, 1.4, 1.7, 2.2) - 0.35 * span(t, 1.9, 2.5, 2.9, 3.4), pl = span(t, 1.8, 2.4, D - 1.1, D - 0.4), no = Math.sin((t - 3.9) * 7) * span(t, 3.8, 3.95, 4.6, 4.8), dn = span(t, 3.4, 3.8, 4.7, 5.1);
  turn(P, 'chest', -0.05 * v, 0.3 * y); turn(P, 'head', -0.2 * v + 0.16 * dn, y + 0.13 * no, 0.04 * v); if (em.warm) return H;
  go(em, H, 'R', v, onHead(em, -0.015, 0.062, 0.15, v3()), [0, -0.012, -0.1], [0.95, 0.12, 0.12], [-0.1, 0.92, 0.3], [-1, -0.45, 0.25], OPEN);
  go(em, H, 'L', pl, at(em, 0.27, 1.13, 0.42), PALM, [0.12, 0.06, 1], [0.12, -1, 0], [0.9, -1, -0.1], { thumb: 0.1, index: 0.14, middle: 0.17, ring: 0.2, pinky: 0.24 });
  face(em, { shut: 0.4 * v + 0.1, brow: -0.4 * v - 0.2 * dn, angry: 0.2 * v, sad: 0.4 * dn, jaw: 0.1 * dn * Math.abs(Math.sin(t * 7)), smile: 0 });
  return H;
}

export const G = {
  dylan: [{ id: 'i_dylan_shades', dur: 6.3, f: shades }, { id: 'i_dylan_tamb', dur: 5.8, f: shaken }, { id: 'i_dylan_drums', dur: 5, f: drums }, { id: 'i_dylan_swagger', dur: 5.4, f: swagger }],
  connor: [{ id: 'i_connor_coin', dur: 5.7, f: toss }, { id: 'i_connor_whistle', dur: 6.4, f: tune }, { id: 'i_connor_heart', dur: 5, f: heart }, { id: 'i_connor_hitch', dur: 3.9, f: hitch }],
  ethan: [{ id: 'i_ethan_sniff', dur: 5.4, f: sniff }, { id: 'i_ethan_drumstick', dur: 6.4, f: drumstick }, { id: 'i_ethan_calma', dur: 4.8, f: calma }, { id: 'i_ethan_tissue', dur: 6, f: blow }],
  ian: [{ id: 'i_ian_tea', dur: 6.5, f: tea }, { id: 'i_ian_float', dur: 6, f: float }, { id: 'i_ian_size', dur: 5, f: thisBig }, { id: 'i_ian_rain', dur: 5.6, f: weather }],
};
