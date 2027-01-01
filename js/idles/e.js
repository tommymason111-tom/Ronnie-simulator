// THE LOBBY'S IDLES, FOUR OR FIVE MORE EACH (js/idles.js says how; js/idles/kit.js what they're made with): Ronnie, Tommy, Chloe, Lewis
//   TOMMY   a cupcake with one candle (a whole day older), blown out | hands on his hips and a slow shake of the head | a hand through his hair | a stone scuffed about, hands behind him |
//           a leaflet, 5 A DAY, held out to nobody
//   CHLOE   lip balm | an apple polished up on her hip, and a bite | one hand on her hip, a finger wagged at you | a long stretch, over to one side and the other
//   LEWIS   his shaker, shaken and swigged | three curls of a little dumbbell | an arm pulled across his chest, then the other | a small quiet SIU
//   RONNIE  a great big yawn | a crumb found on his shirt, and eaten | his cheek in his hand, bored, his foot tapping | the last of a bag of crisps | a swig and a burp
import * as THREE from 'three';
import * as K from '../emotekit/common.js';
import * as B from '../emotekit/kitb.js';
import * as I from './kit.js';
import { part, merge } from '../geo.js';

const { ramp, lerp, ss, pulse, span, turn, at, v3, onHead, onBody, mouth, face, atRest, go, both, pocket, fetch, fetched, shown, front, prop, grab, carry, settle, drink, foot, pin, curls, wide, SIDES, PALM, TIPS, INDEX, LOOSE, OPEN, FIST, POINT, PINCH, CUP, ONTO, THUMB, HOOK } = I;
const D2 = Math.PI / 2, up = [0, 1, 0];

// ===================================================================== RONNIE
// a yawn that goes right through him: a fist stretched up by his ear, his other hand patting at his mouth
function yawn(em, t) {
  const P = em.c.rag.pose, H = atRest(em), D = em.dur, y = span(t, 0.5, 1.5, 3.1, 3.8), st = span(t, 0.6, 1.6, 3.2, 4.2), h = span(t, 0.7, 1.3, 3.2, 3.9), pat = Math.max(0, Math.sin((t - 1.7) * 11)) * span(t, 1.7, 1.8, 2.7, 2.9), smack = span(t, 3.8, 4.0, 4.7, 4.9);
  turn(P, 'chest', -0.1 * st, 0, -0.05 * st); turn(P, 'head', -0.2 * y + 0.08 * smack, 0.05 * st, 0.09 * st);
  if (em.warm) return H;
  go(em, H, 'R', st, at(em, -wide(em) - 0.19, 1.62 + 0.03 * y, 0.02), PALM, [0.25, 0.95, -0.1], [-0.75, 0.2, 0.6], [-1, -0.35, 0.25], FIST);
  go(em, H, 'L', h, mouth(em, 0.004, 0.055 + 0.03 * pat, v3()), PALM, [-0.75, 0.62, 0.1], [0.1, -0.05, 1], [0.8, -1, 0.1], OPEN);
  face(em, { jaw: 1.1 * y + 0.22 * smack * Math.abs(Math.sin(t * 9)), shut: 0.95 * y + 0.35 * smack, brow: 0.3 * y, sad: 0.2 * y, smile: 0 });
  return H;
}
// a crumb of pastry on his shirt: picked off, held up to the light, no sense wasting it; then his front brushed down
const crumb = () => B.mesh(K.geo('idl_crumb', () => { const g = K.lump(0.0095, 1, 4); return part(g, 0xd9953f, [0, 0, 0], [0, 0, 0], [1, 0.8, 1]); }), B.VC());
function crumbs(em, t) {
  const P = em.c.rag.pose, H = atRest(em), look = span(t, 0.15, 0.6, 1.1, 1.5), r = span(t, 0.35, 0.95, 4.5, 5.1), up1 = ramp(t, 1.25, 1.85), eat = span(t, 2.5, 2.95, 3.05, 3.5), chew = span(t, 3.1, 3.3, 4.6, 4.8), br = span(t, 3.4, 3.8, 5.0, 5.5), b = Math.max(0, Math.sin((t - 3.8) * 7.5)) * span(t, 3.8, 3.9, 4.8, 4.95);
  const g = prop(em, 'crumb', crumb, t < 3.02 ? 1 : 0); if (em.warm) return H;
  turn(P, 'chest', 0.05 * look + 0.05 * br); turn(P, 'head', 0.42 * look + 0.06 * up1 * (1 - eat) + 0.34 * br, -0.12 * span(t, 1.4, 1.8, 2.5, 2.8), 0);
  const spot = front(em, -0.05, 0.17, 0.014);
  if (t < 3.02) { const h = grab(em, H, 'R', g, 'idl_bit', 'idl_bit#crumb'); if (t < 1.0) { g.position.copy(spot); K.letGo(em, 'R'); }
    H.hand.R = PINCH; const p = [0, 0, 0], bk = [-0.45, 0.35, 0.85];
    if (h.b) { go(em, H, 'R', r, spot, h.at(p), [0.6, -0.55, -0.35], bk, [-1, -0.3, 0.2], PINCH); go(em, H, 'R', up1, at(em, -0.07, 1.4, 0.33), h.at(p), [0.35, 0.9, 0.2], [-0.75, 0.1, 0.6], [-0.7, -1, 0.1], PINCH); go(em, H, 'R', eat, settle(em, g, p, mouth(em, 0, 0.004, v3()), eat), h.at(p), [0.6, 0.72, -0.3], [-0.55, 0.2, 0.8], [-0.7, -1, 0.1], PINCH); } }
  else { const o = eat; go(em, H, 'R', o, mouth(em, 0, 0.02, v3()), TIPS, [0.6, 0.72, -0.3], [-0.55, 0.2, 0.8], [-0.7, -1, 0.1], PINCH); }
  for (const [S, sx] of SIDES) go(em, H, S, br, front(em, sx * (0.07 + 0.05 * b), 0.2 - 0.06 * b, 0.03 + 0.012 * (1 - b)), PALM, [-sx * 0.75, -0.5, 0.25], [sx * 0.2, 0.15, 1], [sx * 1, -0.2, 0.3], OPEN);
  face(em, { jaw: 0.5 * span(t, 2.6, 2.9, 3.0, 3.15) + 0.18 * chew * Math.abs(Math.sin(t * 8)), smile: 0.4 * up1 * (1 - eat) + 0.45 * chew, brow: 0.6 * span(t, 1.4, 1.7, 2.4, 2.6), shut: 0.3 * chew });
  return H;
}
// BORED: his cheek in his hand, that elbow in the other one, a long breath out, his foot tapping
function bored(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em), D = em.dur, on = span(t, 0.2, 1.0, D - 1.1, D - 0.35), sigh = span(t, 1.4, 2.2, 2.4, 3.3), out = span(t, 2.3, 2.6, 3.2, 3.6), tap = span(t, 3.2, 3.4, 5.0, 5.2) * Math.max(0, Math.sin((t - 3.3) * 10.5)), roll = span(t, 3.6, 4.0, 4.5, 4.9);
  turn(P, 'chest', 0.03 * on - 0.05 * sigh + 0.05 * out, 0, -0.03 * on); turn(P, 'head', 0.06 * on - 0.12 * roll, 0.3 * roll, 0.2 * on);
  if (em.warm) return H;
  foot(em, 'L', 0.004 * tap, 0, 0, -0.3 * tap);
  go(em, H, 'R', on, onHead(em, -0.088, -0.075, 0.045, v3()), PALM, [0.22, 0.93, -0.2], [-0.95, 0.2, 0.3], [-0.35, -1, 0.5], CUP);
  const el = K.endAt(em, 'lArmR', 'a', 0, v3()); el.y -= 0.062 * s; el.add(B.dirW(em, 0.015 * s, 0, 0.01 * s, v3()));
  go(em, H, 'L', span(t, 0.2, 0.7, D - 0.9, D - 0.3), at(em, 0.26, 1.05, 0.36), PALM, [-0.4, 0, 0.9], [0.3, -0.9, 0], [0.9, -0.8, -0.2], OPEN);
  go(em, H, 'L', span(t, 0.5, 1.15, D - 1.3, D - 0.7), el, PALM, [-0.95, -0.02, 0.3], [0.05, -1, 0.1], [0.9, -0.8, -0.1], OPEN);
  face(em, { shut: 0.42 * on + 0.3 * sigh, brow: -0.1 * on, sad: 0.3 * on, jaw: 0.25 * out, smile: 0 });
  return H;
}
// the last of a bag of crisps: one, a rummage for another, and the crumbs tipped out: none
const crisp = () => B.mesh(K.geo('idl_crisp', () => { const g = new THREE.SphereGeometry(0.04, 12, 5, 0, Math.PI * 2, 0, 0.55); g.translate(0, -0.036, 0); g.rotateX(D2); return part(g, 0xf0c04a, [0, 0.012, 0], [0, 0, 0], [0.85, 1, 1]); }), B.lamb('idl_crispM', { vertexColors: true, side: THREE.DoubleSide }));
function crisps(em, t) {
  const P = em.c.rag.pose, H = atRest(em), D = em.dur, bag = prop(em, 'bag', () => I.bagModel('ron', 'CRISPS', '#c8102e', '#ffd84a'), shown(t, D)), cr = prop(em, 'crisp', crisp, t > 1.75 && t < 2.42 ? 1 : 0); if (em.warm) return H;
  const out = fetched(t, D), dip1 = span(t, 1.1, 1.55, 1.75, 2.05), eat = span(t, 1.9, 2.32, 2.45, 2.85), dip2 = span(t, 2.75, 3.2, 3.95, 4.25), rum = span(t, 3.15, 3.3, 3.8, 3.9), tip = span(t, 4.1, 4.5, 4.8, 5.3), chew = span(t, 2.45, 2.6, 3.6, 3.8), peer = span(t, 3.3, 3.6, 4.2, 4.5);
  turn(P, 'chest', 0.05 * peer - 0.05 * tip); turn(P, 'head', 0.3 * out * (1 - eat) * (1 - tip) + 0.12 * peer + 0.03 * tip, 0.1 * out * (1 - eat), 0.08 * peer);
  fetch(em, H, 'L', t, D); const hb = grab(em, H, 'L', bag, 'crisps', 'crisps#idl'), c0 = at(em, 0.07, 1.16, 0.31), sh = 0.012 * Math.sin(t * 26) * tip;
  carry(em, H, 'L', out, hb, { to: c0, bk: [0.55, -0.35, 0.75], pole: [0.8, -1, -0.1] });
  if (tip > 0) carry(em, H, 'L', tip, hb, { p: [0, 0.08, 0], to: mouth(em, 0.045 + sh, 0.05, v3()), dir: [-0.6, -0.7, -0.3], bk: [0.3, 0.5, 0.8], pole: [1, -0.5, 0.1] });
  const top = c0.clone().add(B.dirW(em, -0.005 + 0.012 * Math.sin(t * 13) * rum, (0.115 + 0.012 * Math.sin(t * 17) * rum) * em.kH, 0.0, v3()));
  const hc = cr.visible ? grab(em, H, 'R', cr, 'idl_bit', 'idl_bit#crisp') : null; if (!cr.visible) K.letGo(em, 'R');
  go(em, H, 'R', span(t, 0.9, 1.35, 4.05, 4.7), at(em, -0.17, 1.2, 0.32), PALM, [0.45, 0.5, 0.75], [-0.75, 0.2, 0.6], [-0.9, -1, 0], PINCH);
  for (const k of [dip1, dip2]) go(em, H, 'R', k, top, TIPS, [0.35, -0.88, 0.3], [-0.55, 0.15, 0.8], [-1, 0.1, 0.1], PINCH);
  go(em, H, 'R', eat, hc ? settle(em, cr, [0, 0.03, 0], mouth(em, 0, 0.002, v3()), eat) : mouth(em, 0, 0.02, v3()), hc ? hc.at([0, 0.03, 0]) : TIPS, [0.62, 0.72, -0.25], [-0.55, 0.2, 0.8], [-0.7, -1, 0.1], PINCH);
  face(em, { jaw: 0.6 * span(t, 2.1, 2.3, 2.38, 2.5) + 0.2 * chew * Math.abs(Math.sin(t * 9)) + 0.7 * tip, shut: 0.25 * chew + 0.3 * tip, brow: 0.5 * peer, sad: 0.6 * Math.max(peer, span(t, 5.0, 5.3, D - 0.4, D)), smile: 0.4 * chew * (1 - peer) });
  return H;
}
// his can of mango (as his emote's, js/emotekit/ronnie.js, but small and cheap: one shape, a 256 picture)
const mangoCan = () => B.mesh(K.geo('idl_mango', () => { const C = [[0, -0.079], [0.026, -0.083], [0.033, -0.074], [0.033, -0.068], [0.033, 0.066], [0.0315, 0.073], [0.0265, 0.081], [0.0265, 0.084], [0.0245, 0.084], [0.024, 0.08], [0, 0.08]], g = B.lathe(C, 24), U = g.attributes.uv, n = C.length; for (let i = 0; i < U.count; i++) { const j = i % n; U.setY(i, j === 3 ? 0.08 : j === 4 ? 0.92 : j < 3 ? 0.02 : 0.98); } return g; }),
  B.phong('idl_mangoM', { shininess: 80, specular: 0x777777, map: K.tex('idl_mango', 256, 256, (g, w, h) => { g.fillStyle = '#ccd1d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#4fb3df'; g.fillRect(0, h * 0.07, w, h * 0.86);
    for (const x of [w * 0.25, w * 0.75]) { g.fillStyle = '#ffb020'; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(x + i * 17 - 5, h * 0.2); g.lineTo(x + i * 17 + 7, h * 0.18); g.lineTo(x + i * 14 + 2, h * 0.56); g.lineTo(x + i * 14 - 4, h * 0.5); g.fill(); } B.txt(g, 'MANGO', x, h * 0.66, 27, '#3a1c0c'); B.txt(g, 'LOCO', x, h * 0.78, 27, '#fff0a0', { stroke: '#3a1c0c', sw: 4 }); } }) }), 'can');
// a good swig of his can; then a burp behind his fist, and sorry about that
function swig(em, t) {
  const P = em.c.rag.pose, H = atRest(em), D = em.dur, can = prop(em, 'can', mangoCan, shown(t, D)); if (em.warm) return H;
  const out = fetched(t, D), sip = span(t, 1.15, 1.7, 2.6, 3.05), a = sip * (0.55 + 0.55 * ramp(t, 1.6, 2.4)), burp = span(t, 3.2, 3.6, 4.1, 4.5), b = pulse(t, 3.8, 0.11), sorry = span(t, 4.1, 4.4, 5.2, 5.6);
  turn(P, 'chest', -0.05 * sip + 0.07 * b, 0, 0); turn(P, 'head', -0.24 * sip + 0.1 * burp + 0.12 * b, 0.12 * burp, 0.08 * sorry);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', can, 'can', 'can#idl');
  carry(em, H, 'R', out, h, { to: at(em, -0.15, 1.13, 0.31), bk: [-0.95, 0, 0.3], pole: [-0.8, -0.9, -0.1] });
  drink(em, H, 'R', sip, h, can, 0.082, 0.024, a, [-0.8, -0.8, 0.1]);
  go(em, H, 'L', burp, mouth(em, -0.012, 0.045, v3()), [0.02, -0.03, -0.085], [-0.88, 0.42, -0.1], [0.42, 0.35, 0.85], [0.8, -0.9, 0.2], FIST);
  face(em, { shut: 0.75 * sip + 0.5 * b, jaw: 0.14 * sip + 0.3 * b, brow: 0.5 * b + 0.5 * sorry, smile: 0.65 * sorry, surprise: 0.3 * b });
  return H;
}

// ===================================================================== TOMMY
// ONE DAY OLDER: a cupcake with the one candle; his eyes shut, a wish, and out it goes
const CK = 0.115;      // (the flame's middle above the hold point)
const cake = () => { const g = new THREE.Group(); g.add(B.mesh(K.geo('idl_cake', () => { const p = [part(new THREE.CylinderGeometry(0.031, 0.022, 0.036, 20), 0x3f6fd0, [0, 0, 0])]; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; p.push(part(new THREE.CylinderGeometry(0.0022, 0.0018, 0.036, 5), 0x86aaf2, [Math.cos(a) * 0.0265, 0, Math.sin(a) * 0.0265], [Math.sin(a) * 0.24, 0, -Math.cos(a) * 0.24])); }
  for (const [y, r, h] of [[0.021, 0.033, 0.017], [0.032, 0.025, 0.016], [0.042, 0.016, 0.015]]) p.push(part(new THREE.TorusGeometry(r * 0.62, h * 0.62, 8, 20).rotateX(D2), 0xfff1f4, [0, y, 0])); p.push(part(new THREE.SphereGeometry(0.0115, 10, 8), 0xfff1f4, [0, 0.05, 0]), part(new THREE.CylinderGeometry(0.0032, 0.0032, 0.045, 10), 0xf4c430, [0, 0.077, 0]), part(new THREE.CylinderGeometry(0.0006, 0.0006, 0.008, 4), 0x222222, [0, 0.103, 0]));
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.012 + 0.0016 * i; p.push(part(new THREE.CapsuleGeometry(0.0011, 0.004, 2, 5), [0xe23b4a, 0x37b24d, 0xf4c430, 0x4f8cf0][i % 4], [Math.cos(a) * r, 0.05 - 0.0014 * i, Math.sin(a) * r], [a, a, 0])); } return merge(p); }), B.VC()));
  const f = B.mesh(K.geo('idl_flame', () => B.lathe([[0, -0.009], [0.0035, -0.005], [0.0042, -0.001], [0.0022, 0.006], [0, 0.013]], 10)), B.basic('idl_flameM', { color: 0xffc04a }), 'flame'); f.position.y = CK; g.add(f); return g; };
function birthday(em, t) {
  pin(em); const P = em.c.rag.pose, H = atRest(em), D = em.dur, g = prop(em, 'cake', cake, shown(t, D)), out = fetched(t, D), wish = span(t, 1.8, 2.05, 2.7, 2.85), blow = span(t, 2.85, 3.0, 3.35, 3.5), f = g.userData.in.children[1], lit = 1 - ramp(t, 3.05, 3.12), smug = span(t, 3.5, 3.8, D - 0.8, D - 0.4); if (em.warm) return H;
  f.visible = lit > 0.02; f.scale.set(1, lit * (1 + 0.14 * Math.sin(t * 23) + 0.1 * Math.sin(t * 37)), 1); f.rotation.x = -0.5 * blow;
  turn(P, 'chest', 0.05 * wish + 0.08 * blow - 0.05 * smug); turn(P, 'head', 0.26 * out * (1 - smug) - 0.12 * pulse(t, 2.8, 0.1) + 0.02 * blow - 0.05 * smug, 0, 0.07 * smug);
  fetch(em, H, 'R', t, D, CUP); const h = grab(em, H, 'R', g, 'cupcake', 'cupcake#idl');
  carry(em, H, 'R', out, h, { to: at(em, -0.02, 1.33 - 0.06 * smug, 0.29 + 0.09 * smug), bk: [-0.75, -0.7, 0.05], pole: [-0.9, -1, 0] });
  go(em, H, 'L', span(t, 0.8, 1.35, 3.6, 4.2), at(em, 0.075, 1.33, 0.29), PALM, [-0.12, 0.8, 0.55], [1, -0.1, 0.1], [0.9, -0.9, 0], CUP);      // (his other hand up beside it, out of the draught)
  face(em, { shut: 0.95 * wish + 0.3 * blow, jaw: 0.2 * blow + 0.1 * pulse(t, 2.8, 0.1), surprise: 0.35 * blow, smile: 0.4 * wish + 0.85 * smug, brow: 0.25 * wish + 0.5 * smug });
  return H;
}
// hands on his hips; he looks you up and down, breathes out, and shakes his head at you. He isn't angry
function hips(em, t) {
  pin(em); const P = em.c.rag.pose, H = atRest(em, 0.11), D = em.dur, on = span(t, 0.15, 0.85, D - 0.9, D - 0.25), dn = span(t, 1.0, 1.4, 1.7, 2.1), sigh = span(t, 2.0, 2.5, 2.6, 3.2), no = span(t, 2.7, 2.9, 3.9, 4.2) * Math.sin((t - 2.8) * 5.6);
  turn(P, 'chest', -0.03 * on - 0.04 * sigh, 0.05 * no); turn(P, 'head', 0.04 * on + 0.24 * dn - 0.05 * sigh + 0.06 * Math.abs(no), 0.24 * no, 0.05 * on); if (em.warm) return H;
  for (const [S, sx] of SIDES) go(em, H, S, on, onBody(em, 'pelvis', sx * (wide(em) + 0.005), 0.12, 0.03, v3()), PALM, [-sx * 0.42, -0.42, 0.8], [sx * 0.88, 0.1, 0.45], [sx, 0.05, -0.55], ONTO);
  face(em, { shut: 0.25 * on + 0.5 * sigh, brow: -0.15 * on, sad: 0.35 * on, jaw: 0.15 * span(t, 2.5, 2.7, 3.0, 3.2), smile: 0 });
  return H;
}
// a hand through his hair, front to back, and a shake of it into place
function quiff(em, t) {
  pin(em); const P = em.c.rag.pose, H = atRest(em), D = em.dur, u = ramp(t, 0.95, 1.95), on = span(t, 0.3, 0.95, 1.95, 2.45), by = span(t, 0.12, 0.55, 2.3, 2.95), shake = span(t, 2.4, 2.6, 3.1, 3.4) * Math.sin((t - 2.4) * 11), nod = span(t, 3.3, 3.5, D - 0.8, D - 0.4);
  turn(P, 'chest', -0.03 * on - 0.04 * nod, 0.06 * nod); turn(P, 'head', 0.2 * on * (1 - u) - 0.14 * on * u - 0.06 * nod, 0.15 * shake + 0.1 * nod, -0.1 * on + 0.07 * shake); if (em.warm) return H;
  const a = -0.95 + 2.2 * u;      // (over the top of his head: how far round it, front to back)
  go(em, H, 'R', by, at(em, -0.36, 1.36, 0.34), PALM, [0.15, 0.95, 0.1], [-0.8, 0, 0.5], [-1, -0.7, 0], CUP);
  go(em, H, 'R', on, onHead(em, -0.045, 0.045 + 0.112 * Math.cos(a), -0.128 * Math.sin(a), v3()), [0, -0.02, -0.12], [0.45, 0.55 * Math.cos(a), -0.8 * Math.max(0.15, Math.cos(a) * 0.6 + 0.4)], [-0.25, Math.cos(a), 0.75 - 0.5 * u], [-1, -0.35, 0.35 - 0.1 * u], { thumb: 0.2, index: 0.2, middle: 0.22, ring: 0.26, pinky: 0.3 });
  face(em, { shut: 0.35 * on + 0.5 * Math.abs(shake), smile: 0.25 * on + 0.7 * nod, brow: 0.5 * nod });
  return H;
}
// a stone by his foot: his hands behind his back, it's rolled about under his toe and flicked away; he watches it go
const stone = () => B.mesh(K.geo('idl_stone', () => { const g = K.lump(0.024, 1, 7); return part(g, 0x9a958c, [0, 0, 0], [0, 0, 0], [1.15, 0.72, 1]); }), B.VC());
function scuff(em, t) {
  pin(em); const P = em.c.rag.pose, s = em.kH, H = atRest(em), D = em.dur, on = span(t, 0.15, 0.85, D - 0.95, D - 0.25), dn = span(t, 0.4, 0.9, 3.15, 3.6), lift = span(t, 0.8, 1.15, 3.5, 3.95), roll = span(t, 1.2, 1.4, 2.3, 2.5), sw = Math.sin((t - 1.2) * 5.6) * roll, back = span(t, 2.5, 2.85, 2.95, 3.1), fl = ramp(t, 2.95, 3.12) * (1 - ramp(t, 3.5, 3.95)), fly = Math.max(0, t - 3.05), up2 = span(t, 3.3, 3.7, D - 0.9, D - 0.4);
  const g = prop(em, 'stone', stone, span(t, 0.3, 0.5, 4.0, 4.15)); if (em.warm) return H;
  turn(P, 'chest', 0.05 * dn); turn(P, 'head', 0.5 * dn - 0.06 * up2, -0.14 * dn - 0.34 * up2 * ramp(t, 3.2, 3.8), 0);
  const fx = -0.03, z0 = 0.16; foot(em, 'R', 0.035 * lift + 0.01 * back, (z0 - 0.09) * lift - 0.1 * back + 0.05 * fl + 0.02 * sw, fx * lift, 0.16 * lift + 0.1 * back - 0.22 * fl);
  const n = B.ankleRest(em, 'R'); em.L(-0.135 + 0.015 * Math.sin(t * 5.6) * roll - 0.5 * fly, 0, 0.3 + 0.024 * sw + 2.6 * fly, g.position); g.position.y = B.floorY(em.c.rag.root.x, em.c.rag.root.z) + (0.016 + Math.max(0, 0.9 * fly - 2.4 * fly * fly)) * s; g.rotation.set(sw * 0.9 + fly * 14, 0.4, 0);
  for (const [S, sx, y] of [['L', 1, 0.03], ['R', -1, 0.005]]) go(em, H, S, on, onBody(em, 'pelvis', sx * 0.04, y, -0.2, v3()), PALM, [-sx * 0.8, -0.5, -0.1], [sx * 0.1, 0.05, -1], [sx, -0.2, -0.7], CUP);
  face(em, { brow: 0.35 * up2, smile: 0.4 * roll + 0.45 * up2, shut: 0.1 * dn });
  return H;
}
// JUST TRYING TO HELP: a leaflet read, thought about, held out to you. No takers; it goes back
const leaflet = () => { const g = new THREE.Group(), t = K.tex('idl_leaf', 128, 180, (c, w, h) => { c.fillStyle = '#f7fbef'; c.fillRect(0, 0, w, h); c.fillStyle = '#3f9b3a'; c.fillRect(0, 0, w, 50); B.txt(c, '5 A DAY', w / 2, 26, 27, '#fff', { max: w - 10 }); const col = ['#e23b3b', '#f08a24', '#f4cf2a', '#58b04a', '#8a4fc0']; col.forEach((x, i) => { c.fillStyle = x; c.beginPath(); c.arc(20 + i * 22, 76, 10, 0, 7); c.fill(); }); B.txt(c, 'NOT PASTIES', w / 2, 106, 15, '#2b2b2b', { max: w - 14 }); c.fillStyle = '#9db39a'; for (let i = 0; i < 6; i++) c.fillRect(12, 122 + i * 9, i === 5 ? 56 : 104, 3); });
  const m = B.lamb('idl_leafM', { map: t, side: THREE.DoubleSide }), bend = K.geo('idl_leafG', () => { const p = new THREE.PlaneGeometry(0.1, 0.142, 8, 1).translate(0, 0.071, 0), P = p.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, 0.006 * Math.cos(P.getX(i) / 0.05 * 1.4)); p.computeVertexNormals(); return p; }); g.add(B.mesh(bend, m)); return g; };
function leaf(em, t) {
  pin(em); const P = em.c.rag.pose, H = atRest(em), D = em.dur, g = prop(em, 'leaf', leaflet, shown(t, D)), out = fetched(t, D), give = span(t, 2.5, 3.0, 4.2, 4.6), jig = span(t, 3.3, 3.45, 3.8, 3.95) * Math.sin((t - 3.3) * 17), oh = span(t, 4.1, 4.4, D - 0.7, D - 0.3); if (em.warm) return H;
  turn(P, 'chest', 0.04 * out + 0.04 * give); turn(P, 'head', 0.34 * out * (1 - give) + 0.04 * give + 0.12 * oh + 0.06 * Math.sin((t - 1.7) * 7) * span(t, 1.6, 1.8, 2.2, 2.4), 0.03 * Math.sin(t * 4) * out * (1 - give), 0.12 * give);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_card', 'idl_card#leaf');
  carry(em, H, 'R', out, h, { p: [0, 0.07, 0], to: at(em, -0.06, 1.25, 0.31), dir: [0, 0.85, 0.5], bk: [-0.5, -0.4, 0.7], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', give, h, { p: [0, 0.07, 0], to: at(em, -0.12, 1.26 + 0.008 * jig, 0.5), dir: [0.02 * jig, 1, 0.12], bk: [-0.6, -0.5, -0.4], pole: [-0.9, -1, 0] });
  face(em, { brow: 0.3 * out * (1 - give) + 0.75 * give * (1 - oh), smile: 0.7 * give * (1 - oh), sad: 0.55 * oh, shut: 0.12 * out * (1 - give) });
  return H;
}

// ===================================================================== CHLOE
// her lip balm: along the bottom, along the top, a press of the lips
const balm = () => B.mesh(K.geo('idl_balm', () => merge([part(new THREE.CylinderGeometry(0.0078, 0.0078, 0.046, 18).rotateX(D2), 0xf06a9a, [0, 0, -0.012]), part(new THREE.CylinderGeometry(0.0068, 0.0068, 0.012, 18).rotateX(D2), 0xffffff, [0, 0, 0.016]), part(new THREE.CylinderGeometry(0.0052, 0.0056, 0.012, 16).rotateX(D2), 0xffc4d6, [0, 0, 0.027]), part(new THREE.SphereGeometry(0.0052, 12, 6), 0xffc4d6, [0, 0, 0.033], [0, 0, 0], [1, 1, 0.45])])), B.VCP(60, 0x666666));
function lipbalm(em, t) {
  const P = em.c.rag.pose, H = atRest(em), D = em.dur, g = prop(em, 'balm', balm, shown(t, D)), out = fetched(t, D), on = span(t, 1.15, 1.6, 3.15, 3.55), press = span(t, 3.4, 3.55, 4.1, 4.25), x = 0.021 * Math.sin((t - 1.65) * 4.3) * span(t, 1.6, 1.8, 3.0, 3.15), smile = span(t, 4.1, 4.4, D - 0.7, D - 0.3); if (em.warm) return H;
  turn(P, 'chest', 0, -0.03 * on); turn(P, 'head', -0.05 * on - 0.03 * smile, 0.09 * on - x * 2, -0.08 * on + 0.1 * smile);
  fetch(em, H, 'R', t, D, PINCH); const h = grab(em, H, 'R', g, 'idl_stick', 'idl_stick#balm');
  carry(em, H, 'R', out, h, { to: at(em, -0.1, 1.25, 0.32), ax: [0, 0, 1], dir: [0.3, 0.9, -0.2], bk: [-0.4, 0.1, 0.9], pole: [-0.8, -1, 0] });
  carry(em, H, 'R', on, h, { p: [0, 0, 0.034], to: settle(em, g, [0, 0, 0.034], mouth(em, -0.004 + 0.008 * ramp(t, 2.3, 2.5), 0.006, v3()).add(B.dirW(em, x * em.kH, 0, -6 * x * x * em.kH, v3())), on), ax: [0, 0, 1], dir: [0.62, 0.3, -0.72], bk: [-0.35, 0.35, 0.87], pole: [-0.9, -0.9, 0.1] });
  face(em, { jaw: 0.2 * on + 0.16 * press * Math.abs(Math.sin((t - 3.5) * 7)), shut: 0.2 * on, brow: 0.3 * on + 0.4 * smile, smile: 0.75 * smile });
  return H;
}
// an apple, shined up on her hip, looked over, bitten
const AR = 0.038, appleGeo = (bit) => K.geo('idl_apple' + bit, () => { const g = new THREE.SphereGeometry(AR, 26, 18), P = g.attributes.position, c = v3(0, 0.008, AR * 1.25), v = v3(), col = new Float32Array(P.count * 3), R = new THREE.Color(0xb7172b), Y2 = new THREE.Color(0xd9b13c), W = new THREE.Color(0xfbf2cf), k = new THREE.Color();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = v.y / AR, r = Math.hypot(v.x, v.z) / AR; v.multiplyScalar(1 + 0.05 * n - 0.02); v.y -= 0.012 * Math.exp(-r * r * 9) * Math.sign(n) - 0; k.copy(R).lerp(Y2, Math.max(0, 0.75 * Math.exp(-r * r * 7) + 0.18 * Math.sin(Math.atan2(v.z, v.x) * 13) * (1 - r)));
    if (bit) { const d = v.distanceTo(c); if (d < 0.0265) { v.sub(c).setLength(0.0265 + 0.0012 * Math.sin(v.x * 900)).add(c); k.copy(W); } } P.setXYZ(i, v.x, v.y, v.z); col.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; });
const apple = () => { const g = new THREE.Group(), m = B.VCP(70, 0x555555); g.add(B.mesh(appleGeo(0), m), B.mesh(appleGeo(1), m), B.mesh(K.geo('idl_astalk', () => merge([part(new THREE.CylinderGeometry(0.0013, 0.0018, 0.02, 6), 0x5b3a1c, [0.002, AR + 0.001, 0], [0, 0, -0.2])])), B.VC())); return g; };
function appleBite(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em), D = em.dur, g = prop(em, 'apple', apple, shown(t, D)), out = fetched(t, D), rub = span(t, 1.0, 1.4, 2.3, 2.7), r = Math.sin((t - 1.4) * 13) * span(t, 1.4, 1.5, 2.2, 2.35), eat = span(t, 3.35, 3.8, 4.0, 4.4), bit = t > 3.95, chew = span(t, 4.05, 4.25, 5.5, 5.8); if (em.warm) return H;
  const [whole, had] = g.userData.in.children; whole.visible = !bit; had.visible = bit;
  turn(P, 'chest', 0.03 * eat, -0.06 * rub); turn(P, 'head', 0.36 * rub + 0.12 * out * (1 - rub) * (1 - eat) * (1 - chew) + 0.04 * eat, -0.18 * rub, -0.08 * chew);
  fetch(em, H, 'R', t, D, CUP); const h = grab(em, H, 'R', g, 'apple', 'apple#idl');
  carry(em, H, 'R', out, h, { to: at(em, -0.13, 1.24, 0.33), dir: [0.15, 1, -0.1], bk: [-0.85, -0.45, -0.2], pole: [-0.9, -1, 0] });
  if (rub > 0) carry(em, H, 'R', rub, h, { to: onBody(em, 'pelvis', -(wide(em) - 0.01 + 0.028), 0.1 + 0.03 * r, 0.075, v3()), dir: [0.2, 0.9, 0.35], bk: [-1, 0, 0.45], pole: [-1, 0, -0.6] });
  carry(em, H, 'R', eat, h, { to: settle(em, g, [0, 0, 0], mouth(em, 0.0, 0.026 + 0.006 * (1 - ramp(t, 3.75, 3.9)), v3()), eat), dir: [0.1, 1, 0], bk: [-0.75, -0.72, 0.1], pole: [-0.9, -0.9, 0.1] });
  face(em, { jaw: 1.0 * span(t, 3.5, 3.72, 3.84, 3.95) + 0.18 * chew * Math.abs(Math.sin(t * 8)), brow: 0.45 * span(t, 2.6, 2.9, 3.3, 3.5) + 0.3 * chew, smile: 0.35 * span(t, 2.6, 2.9, 3.3, 3.5) + 0.45 * chew, shut: 0.25 * chew + 0.2 * eat });
  return H;
}
// NAME THE FOOD: a hand on her hip and a finger wagged; no
function wag(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, on = span(t, 0.15, 0.8, D - 0.9, D - 0.25), up1 = span(t, 0.45, 1.05, D - 1.1, D - 0.45), w = Math.sin((t - 1.1) * 8.2) * span(t, 1.05, 1.25, 2.9, 3.15);
  P.pelvis.setFromAxisAngle(Z3, 0.035 * on); turn(P, 'chest', 0, -0.06 * on, -0.05 * on); turn(P, 'head', 0.03 * on, -0.05 * on - 0.1 * w, 0.1 * on + 0.03 * w); if (em.warm) return H;
  go(em, H, 'L', on, onBody(em, 'pelvis', wide(em) + 0.005, 0.1, 0.02, v3()), PALM, [-0.42, -0.42, 0.8], [0.88, 0.1, 0.45], [1, 0.05, -0.55], ONTO);
  go(em, H, 'R', up1, at(em, -0.2, 1.26, 0.3), PALM, [0.28 * w, 1, 0.12], [-0.25, 0.1, -0.95], [-0.8, -1, -0.1], POINT);
  face(em, { brow: 0.55 * on, shut: 0.22 * on, smile: 0.25 * on + 0.35 * span(t, 3.0, 3.3, D - 0.8, D - 0.4), jaw: 0.08 * Math.abs(w) });
  return H;
}
// her arms up and over: a long lean to one side, then the other
function reachUp(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.12), D = em.dur, on = span(t, 0.4, 1.2, D - 1.35, D - 0.65), l = span(t, 1.2, 1.9, 2.3, 2.9) - span(t, 2.5, 3.2, 3.7, 4.3);
  turn(P, 'chest', -0.05 * on, 0, 0.2 * l); turn(P, 'head', -0.08 * on, 0, 0.16 * l); if (em.warm) return H;
  const c = K.onPart(em, 'chest', _t.copy(em.c.rag.parts.chest.def.center).add(_t2.set(0, 0.62 * em.kH, 0.05 * em.kH)), 0, v3());
  both(em, H, span(t, 0.1, 0.65, D - 0.95, D - 0.2), [0.3, 1.38, 0.38], PALM, [-0.2, 0.95, 0.1], [0.7, 0, 0.6], [1, -0.7, 0], CUP);
  for (const [S, sx] of SIDES) go(em, H, S, on, v3().copy(c).add(B.dirW(em, sx * 0.05 * em.kH, (S === 'R' ? 0.03 : 0) * em.kH, 0, _t2)), PALM, [-sx * 0.75, 0.62, -0.1], [sx * 0.55, 0.65, -0.35], [sx * 1, 0.05, 0.25], CUP);
  face(em, { shut: 0.7 * on, smile: 0.3 * on, brow: 0.2 * on, jaw: 0.12 * on });
  return H;
}
const Z3 = new THREE.Vector3(0, 0, 1), _t = v3(), _t2 = v3();

// ===================================================================== LEWIS
// his protein shake: a good shake of it, a swig
const shaker = () => B.mesh(K.geo('idl_shaker', () => merge([part(B.lathe([[0, -0.085], [0.031, -0.085], [0.034, -0.08], [0.0405, 0.05], [0, 0.05]], 26), 0xd5dae0), part(B.lathe([[0.0425, 0.044], [0.0435, 0.047], [0.0435, 0.07], [0.04, 0.077], [0, 0.077]], 26), 0xe8303a), part(new THREE.CylinderGeometry(0.0125, 0.0135, 0.022, 16), 0xe8303a, [0, 0.086, 0.021]), part(new THREE.CylinderGeometry(0.0085, 0.0085, 0.002, 14), 0x7d1218, [0, 0.0975, 0.021]), part(new THREE.TorusGeometry(0.018, 0.0036, 8, 18, Math.PI), 0xe8303a, [0, 0.077, -0.014], [0, D2, 0]),
  ...[0, 1, 2, 3, 4].map(i => part(new THREE.TorusGeometry(0.0362 + 0.0013 * i + 0.0004, 0.0006, 4, 12, 1.1).rotateX(D2), 0x4a4f57, [0, -0.05 + 0.02 * i, 0], [0, -0.3, 0]))])), B.VCP(50, 0x444444));
function shake(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.11), D = em.dur, g = prop(em, 'shaker', shaker, shown(t, D)), out = fetched(t, D), sh = span(t, 1.05, 1.3, 2.3, 2.5), w = Math.sin((t - 1.1) * 21) * sh, sip = span(t, 2.7, 3.2, 4.0, 4.45), a = sip * (0.5 + 0.5 * ramp(t, 3.1, 3.9)), ah = span(t, 4.3, 4.6, D - 0.8, D - 0.4); if (em.warm) return H;
  turn(P, 'chest', -0.05 * sip, 0.012 * w); turn(P, 'head', -0.22 * sip + 0.05 * out * (1 - sip), -0.1 * sh, 0.06 * ah);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_round', 'idl_round#shaker');
  carry(em, H, 'R', out, h, { to: at(em, -0.21, 1.17 + 0.03 * sh + 0.028 * w, 0.31 + 0.012 * w), dir: [0.35 * sh, 1, 0.12 * w], bk: [-0.95, 0, 0.3], pole: [-0.9, -0.9, -0.1] });
  // (the spout's on its rim, away from his palm's heel: that on his lip)
  drink(em, H, 'R', sip, h, g, 0.096, 0.016, a, [-0.8, -0.8, 0.1]);
  face(em, { shut: 0.6 * sip, jaw: 0.14 * sip + 0.3 * pulse(t, 4.5, 0.12), brow: -0.15 * sh + 0.4 * ah, smile: 0.65 * ah, angry: 0.12 * sh });
  return H;
}
// a little dumbbell out of his pocket: three slow ones, his eyes on it
const bell = () => B.mesh(K.geo('idl_bell', () => { const p = [part(new THREE.CylinderGeometry(0.0125, 0.0125, 0.1, 16).rotateZ(D2), 0xb9bdc4)]; for (const s of [-1, 1]) p.push(part(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 6).rotateZ(D2), 0xc22a33, [s * 0.064, 0, 0]), part(new THREE.CylinderGeometry(0.02, 0.02, 0.003, 18).rotateZ(D2), 0xe9ebee, [s * 0.0802, 0, 0])); return merge(p); }), B.VCP(60, 0x555555));
function curl(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.12), D = em.dur, g = prop(em, 'bell', bell, shown(t, D)), out = fetched(t, D); if (em.warm) return H;
  let c = 0; for (const a of [1.15, 2.35, 3.55]) c += span(t, a, a + 0.5, a + 0.65, a + 1.1); const hard = c * ramp(t, 3.4, 3.8), done = span(t, 4.55, 4.8, D - 0.7, D - 0.3);
  turn(P, 'chest', -0.04 * c, -0.06 * out); turn(P, 'head', 0.3 * out * (1 - 0.5 * c) * (1 - done), -0.42 * out * (1 - done), 0.03 * hard);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_bar', 'idl_bar#bell'), th = 0.35 + 1.75 * c, L = 0.33;      // (his elbow by his side, his forearm swung up from it)
  const el = B.shoulder(em, 'R', 0, v3()).add(B.dirW(em, -0.045, -0.285, 0.05, v3()).multiplyScalar(em.kH)); el.add(B.dirW(em, 0.02 * Math.sin(th) * em.kH, -Math.cos(th) * L * em.kH, Math.sin(th) * L * em.kH, v3()));
  carry(em, H, 'R', out, h, { to: el, ax: [1, 0, 0], dir: [-1, 0, 0.08], bk: [0, -Math.sin(th), -Math.cos(th)], pole: [-0.2, -1, -0.6] });
  face(em, { shut: 0.15 * c + 0.45 * hard, brow: -0.2 * c - 0.2 * hard + 0.4 * done, angry: 0.25 * hard, smile: 0.6 * done, jaw: 0.12 * hard });
  return H;
}
// one arm pulled across his chest by the other; then the other way about
function across(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.11), D = em.dur, a = span(t, 0.2, 0.95, 2.3, 2.85), b = span(t, 2.75, 3.45, D - 1.15, D - 0.4), y = a - b;
  turn(P, 'chest', 0, 0.14 * y); turn(P, 'head', 0.03, -0.32 * y, -0.04 * y); if (em.warm) return H;
  for (const [S, O, sx, k] of [['R', 'L', -1, a], ['L', 'R', 1, b]]) if (k > 0) { const pull = 0.012 * Math.sin(t * 5) * k;
    go(em, H, S, k, at(em, -sx * 0.36, 1.29, 0.3 - pull), PALM, [-sx * 0.95, 0.02, 0.25], [sx * 0.2, 0.2, 0.95], [sx * 0.4, -0.75, 0.6], LOOSE);
    const e = K.endAt(em, 'lArm' + S, 'a', 0, v3()).lerp(K.endAt(em, 'lArm' + S, 'b', 0, v3()), 0.22).add(B.dirW(em, 0, -0.01 * em.kH, (0.06 - pull) * em.kH, v3()));
    go(em, H, O, k, e, PALM, [sx * 0.45, 0.85, -0.05], [-sx * 0.1, -0.25, 1], [-sx * 0.9, -0.9, 0.2], CUP); }
  face(em, { shut: 0.25 * (a + b), brow: -0.2 * (a + b), jaw: 0.06, smile: 0.1 });
  return H;
}
// SIU, but only a small one: his hands up in front of him, down and out; his chest out, his chin up, a nod
function siu(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.13), D = em.dur, up1 = span(t, 0.35, 0.85, 0.95, 1.2), dn = span(t, 0.98, 1.22, D - 1.0, D - 0.35), hit = pulse(t, 1.26, 0.09), nod = span(t, 2.0, 2.2, 3.0, 3.2) * Math.sin((t - 2.0) * 6.3);
  turn(P, 'chest', 0.08 * up1 - 0.1 * dn + 0.05 * hit); turn(P, 'head', 0.1 * up1 - 0.12 * dn + 0.09 * nod, 0.08 * dn, 0.05 * dn); if (em.warm) return H;
  for (const [S, sx] of SIDES) { go(em, H, S, up1, at(em, sx * 0.12, 1.2, 0.36), PALM, [-sx * 0.55, 0.72, 0.35], [sx * 0.5, 0.1, 0.8], [sx, -0.8, 0], FIST);
    go(em, H, S, dn, at(em, sx * (wide(em) + 0.3 + 0.02 * hit), 0.93 - 0.02 * hit, 0.03), PALM, [sx * 0.42, -0.9, 0.12], [sx * 0.75, 0.42, -0.45], [sx * 0.6, 0, -1], { thumb: 0.15, index: 0.12, middle: 0.12, ring: 0.14, pinky: 0.18 }); }
  face(em, { jaw: 0.4 * span(t, 1.1, 1.25, 1.6, 1.8), brow: 0.35 * dn, smile: 0.6 * dn, shut: 0.15 * dn, angry: 0.2 * hit });
  return H;
}

export const E = {
  ronnie: [{ id: 'i_ronnie_yawn', dur: 5.3, f: yawn }, { id: 'i_ronnie_crumb', dur: 5.7, f: crumbs }, { id: 'i_ronnie_bored', dur: 6.3, f: bored }, { id: 'i_ronnie_crisps', dur: 6.6, f: crisps }, { id: 'i_ronnie_can', dur: 6.1, f: swig }],
  tommy: [{ id: 'i_tommy_cake', dur: 5.8, f: birthday }, { id: 'i_tommy_hips', dur: 5.4, f: hips }, { id: 'i_tommy_quiff', dur: 4.6, f: quiff }, { id: 'i_tommy_stone', dur: 5.4, f: scuff }, { id: 'i_tommy_leaflet', dur: 6.2, f: leaf }],
  chloe: [{ id: 'i_chloe_balm', dur: 5.8, f: lipbalm }, { id: 'i_chloe_apple', dur: 6.8, f: appleBite }, { id: 'i_chloe_wag', dur: 4.6, f: wag }, { id: 'i_chloe_stretch', dur: 5.8, f: reachUp }],
  lewis: [{ id: 'i_lewis_shaker', dur: 6, f: shake }, { id: 'i_lewis_curl', dur: 6.4, f: curl }, { id: 'i_lewis_across', dur: 5.4, f: across }, { id: 'i_lewis_siu', dur: 4.6, f: siu }],
};
