// THE LOBBY'S IDLES, FOUR MORE EACH (js/idles.js says how; js/idles/kit.js what they're made with): Alfie, Aidan W, Ben, Joe
//   ALFIE    a bubble blown, bigger, bigger... pop | you're booked: the yellow card | a bit of shadow boxing | top corner: the ball's way there drawn in the air; and shh
//   AIDAN W  the Spurs trophy (it's a small one), breathed on, rubbed, admired | his beard combed | a prayer for Spurs | a hand dragged down his face: Spurs
//   BEN      a little fan on the hairline | tea in a tulip glass, off its saucer | salt, off his elbow | notice anything? The hairline
//   JOE      his own hand reduced to clear | his Scouts compass: that way. No, that way | a wave, in at one hand and out at the other | aisle there, aisle there, aisle four
import * as THREE from 'three';
import * as K from '../emotekit/common.js';
import * as B from '../emotekit/kitb.js';
import * as I from './kit.js';
import { part, merge } from '../geo.js';

const { ramp, lerp, pulse, span, turn, at, v3, onHead, onBody, mouth, face, atRest, go, both, pocket, fetch, fetched, shown, prop, grab, carry, settle, drink, late, wide, SIDES, PALM, INDEX, LOOSE, OPEN, FIST, POINT, PINCH, CUP, ONTO } = I;
const D2 = Math.PI / 2, NONE = [0, 0, 0], _F = { wr: v3(), along: v3(), back: v3(), x: v3(), q: new THREE.Quaternion(), s: 1 }, _q = new THREE.Quaternion(), _t = v3();

// ===================================================================== ALFIE
// gum, his hands in his back pockets: a chew, a bubble, bigger, bigger... pop; and a chew
function gum(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.12), D = em.dur, T1 = 3.5, on = span(t, 0.1, 0.8, D - 0.8, D - 0.1), bl = ramp(t, 1.55, 3.35), pop = pulse(t, T1 + 0.05, 0.12), chew = span(t, 0.2, 0.4, 1.3, 1.45) + span(t, 3.8, 4.0, D - 0.5, D - 0.3);
  const b = em.prop('bubble', () => B.mesh(K.geo('idl_bubble', () => new THREE.SphereGeometry(1, 26, 18)), B.phong('idl_bubbleM', { color: 0xff7fb4, transparent: true, opacity: 0.86, shininess: 90, specular: 0xffffff }))), sp = em.prop('splat', () => B.mesh(K.geo('idl_splat', () => { const g = new THREE.SphereGeometry(0.03, 20, 8, 0, Math.PI * 2, 0, 0.75).rotateX(D2).translate(0, 0, -0.022), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const a = Math.atan2(A.getY(i), A.getX(i)), k = 1 + 0.22 * Math.sin(a * 5) + 0.13 * Math.sin(a * 8 + 1); A.setXY(i, A.getX(i) * k, A.getY(i) * k); } g.computeVertexNormals(); return g; }), B.phong('idl_splatM', { color: 0xff7fb4, shininess: 60, specular: 0x886677, side: THREE.DoubleSide }))); if (em.warm) return H;
  turn(P, 'chest', -0.04 * on, 0, 0.03 * Math.sin(t * 1.6) * on); turn(P, 'head', -0.05 * bl * (1 - ramp(t, T1, T1 + 0.3)) - 0.12 * pop + 0.02 * chew * Math.sin(t * 11), 0.14 * Math.sin((t - 0.4) * 2) * (1 - bl) * on, 0.03 * chew * Math.sin(t * 5.5));
  for (const [S] of SIDES) pocket(em, H, S, on);
  const r = lerp(0.006, 0.047, bl) * (1 + 0.03 * Math.sin(t * 9) * bl); b.visible = t > 1.55 && t < T1; sp.visible = t >= T1 && t < T1 + 0.42;
  if (b.visible) late(em, () => { if (!b.parent) return; B.mouthNow(em, 0, 0, b.position, b.quaternion); b.position.add(_t.set(0, 0, (r * 0.93 + 0.002) * em.kH).applyQuaternion(b.quaternion)); b.scale.setScalar(r * em.kH); });
  if (sp.visible) late(em, () => { if (!sp.parent) return; B.mouthNow(em, 0, 0.004, sp.position, sp.quaternion); sp.scale.setScalar(em.kH * (1 - 0.75 * ramp(t, T1 + 0.15, T1 + 0.42))); });
  face(em, { jaw: 0.24 * chew * Math.abs(Math.sin(t * 5.5)) + 0.14 * span(t, 1.45, 1.6, 3.4, 3.5), brow: 0.65 * bl * (1 - ramp(t, 3.7, 4.0)), surprise: 0.45 * pop + 0.35 * bl * (1 - ramp(t, T1, T1 + 0.2)), shut: 0.85 * pop, smile: 0.5 * span(t, 3.85, 4.1, D - 0.5, D - 0.1) });
  return H;
}
// that's a yellow: out of his back pocket, straight up; a finger at you; off you go
const bookIt = () => B.mesh(K.geo('idl_yellow', () => part(B.rbox(0.068, 0.1, 0.0016, 0.0007, 1), 0xffd800, [0, 0.043, 0])), B.VCP(40, 0x444422));
function booked(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.12), D = em.dur, g = prop(em, 'card', bookIt, shown(t, D)), out = fetched(t, D), hi = span(t, 0.8, 1.3, 3.0, 3.6), pt = span(t, 1.3, 1.75, 2.6, 3.1), jab = Math.max(pulse(t, 1.9, 0.1), pulse(t, 2.3, 0.1)); if (em.warm) return H;
  turn(P, 'chest', -0.08 * hi, 0.05 * hi, 0.04 * hi); turn(P, 'head', -0.08 * hi + 0.08 * jab, 0.05 * hi, 0);
  fetch(em, H, 'R', t, D, PINCH); const h = grab(em, H, 'R', g, 'idl_card', 'idl_card#yellow');
  carry(em, H, 'R', out, h, { to: at(em, -0.27, 1.3, 0.3), dir: [0, 1, 0.15], bk: [-0.55, 0, -0.8], pole: [-0.9, -0.9, -0.1] });
  carry(em, H, 'R', hi, h, { to: at(em, -0.27, 1.8, 0.18), dir: [0, 1, 0.05], bk: [-0.35, 0.05, -0.92], pole: [-1, -0.1, 0.35] });
  go(em, H, 'L', pt, at(em, 0.12, 1.28 - 0.03 * jab, 0.45 + 0.03 * jab), PALM, [-0.12, 0.05, 1], [0.35, 0.9, 0], [0.95, -0.8, 0], POINT);
  face(em, { brow: 0.35 * hi, angry: 0.3 * hi, jaw: 0.25 * jab, shut: 0.1 * hi, smile: 0.5 * span(t, 3.2, 3.6, D - 0.6, D - 0.2) });
  return H;
}
// a bit of shadow boxing: two jabs and a cross, a slip of his head, his guard back up
const punches = [['L', 1.05], ['L', 1.6], ['R', 2.05], ['L', 3.05], ['R', 3.45]];
function boxing(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.15), D = em.dur, on = span(t, 0.15, 0.7, D - 0.9, D - 0.25), j = { L: 0, R: 0 }, slip = span(t, 2.35, 2.55, 2.7, 2.95), sw = Math.sin(t * 4.3) * on; for (const [S, a] of punches) j[S] = Math.max(j[S], span(t, a - 0.2, a, a + 0.03, a + 0.27));
  turn(P, 'chest', 0.09 * on + 0.05 * slip, -0.2 * j.L + 0.32 * j.R, 0.05 * sw + 0.16 * slip); turn(P, 'head', 0.1 * on, 0.14 * j.L - 0.26 * j.R, -0.03 * sw + 0.1 * slip); if (em.warm) return H;
  for (const [S, sx] of SIDES) { go(em, H, S, on, at(em, sx * 0.105, 1.39 + 0.012 * sw * sx, 0.31), [0, 0, -0.07], [-sx * 0.3, 0.88, 0.35], [sx * 0.72, 0.1, 0.65], [sx * 0.55, -1, 0], FIST);
    go(em, H, S, j[S], at(em, sx * 0.05, 1.43, 0.63), [0, 0, -0.07], [-sx * 0.08, 0.02, 1], [sx * 0.25, 0.95, 0], [sx, -0.45, 0], FIST); }
  face(em, { angry: 0.35 * on, brow: -0.25 * on, jaw: 0.2 * Math.max(j.L, j.R), shut: 0.15 * on, smile: 0.5 * span(t, 3.8, 4.1, D - 0.6, D - 0.2) });
  return H;
}
// where he put it: up, round and into the top corner. And you lot can be quiet
function corner(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.11), D = em.dur, a = span(t, 0.2, 0.75, 2.5, 3.0), u = ramp(t, 0.8, 1.75), hit = Math.max(pulse(t, 1.8, 0.1), pulse(t, 2.15, 0.1)), sh = span(t, 2.45, 3.25, D - 1.2, D - 0.3);
  turn(P, 'chest', -0.05 * u * a, 0.22 * u * a); turn(P, 'head', -0.26 * u * a + 0.12 * a * (1 - u), (0.55 * u - 0.12) * a, -0.03 * sh + 0.05 * a * hit); if (em.warm) return H;
  go(em, H, 'L', a, at(em, 0.06 + 0.4 * u * u + 0.1 * Math.sin(u * Math.PI) + 0.02 * hit, 1.12 + 0.58 * u + 0.02 * hit, 0.44 - 0.12 * u), PALM, [0.1 + 0.45 * u, 0.15 + 0.65 * u, 0.95 - 0.6 * u], [0.75, 0.3 - 0.5 * u, -0.35], [1, -0.8 + 0.2 * u, -0.1], POINT);
  go(em, H, 'R', sh, mouth(em, 0.004, 0.014, v3()), [-0.022, -0.014, -0.135], [0.2, 0.97, -0.12], [-0.92, 0.18, 0.35], [-0.8, -1, 0.1], POINT);
  face(em, { brow: 0.45 * a + 0.35 * sh, smile: 0.6 * a * u + 0.35 * sh, shut: 0.3 * sh, jaw: 0.1 * a * hit + 0.04 * sh, surprise: 0.3 * sh });
  return H;
}

// ===================================================================== AIDAN W
// the trophy cabinet, all of it: breathed on, rubbed up, held out to look at
const trophy = () => B.mesh(K.geo('idl_trophy', () => { const g = 0xe3b53c, s = 0xcfd6de, p = [part(B.lathe([[0, 0.012], [0.006, 0.013], [0.0065, 0.022], [0.012, 0.029], [0.023, 0.044], [0.0285, 0.064], [0.0295, 0.083], [0.0315, 0.0855], [0.0285, 0.086], [0.0265, 0.066], [0.012, 0.038], [0, 0.034]], 28), g), part(B.lathe([[0, -0.02], [0.012, -0.02], [0.0065, -0.012], [0.0058, 0.0], [0.0085, 0.007], [0.006, 0.013], [0, 0.013]], 20), g), part(B.lathe([[0, -0.046], [0.023, -0.046], [0.023, -0.022], [0.019, -0.019], [0, -0.019]], 24), 0x14204a), part(new THREE.CylinderGeometry(0.0233, 0.0233, 0.009, 24, 1, true, -0.5, 1), s, [0, -0.034, 0])];
  for (const x of [-1, 1]) p.push(part(new THREE.TorusGeometry(0.0135, 0.0024, 7, 16, Math.PI * 1.2).rotateZ(-D2 - 0.3).scale(1, 1.15, 1), g, [0.0265, 0.063, 0], [0, x < 0 ? Math.PI : 0, 0]).applyMatrix4(new THREE.Matrix4().makeTranslation(x < 0 ? -0.053 : 0, 0, 0))); return merge(p); }), B.phong('idl_trophyM', { vertexColors: true, side: THREE.DoubleSide, shininess: 100, specular: 0x998866 }));
function polish(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em, 0.1), D = em.dur, g = prop(em, 'cup', trophy, shown(t, D)), out = fetched(t, D), br = span(t, 1.1, 1.5, 1.95, 2.3), rub = span(t, 2.2, 2.65, 3.9, 4.3), a = t * 10.5, up1 = span(t, 4.1, 4.6, D - 1.35, D - 0.95), mist = em.prop('mist', () => B.makePuff(5)); if (em.warm) return H;
  turn(P, 'chest', 0.05 * out); turn(P, 'head', 0.32 * out * (1 - br) * (1 - up1) + 0.24 * br, 0.05 * Math.sin(t * 1.5), 0.1 * up1 + 0.04 * rub);
  const c = at(em, 0.05, lerp(1.17, 1.33, Math.max(br, 0.8 * up1)), 0.32 + 0.04 * up1);
  fetch(em, H, 'L', t, D); const h = grab(em, H, 'L', g, 'idl_round', 'idl_round#cup');
  carry(em, H, 'L', out, h, { to: c, dir: [-0.12, 1, 0.08], bk: [0.75, -0.1, 0.65], pole: [0.9, -0.9, 0] });
  go(em, H, 'R', rub, at(em, 0.005 + 0.004 * Math.cos(a), 1.245 + 0.013 * Math.sin(a), 0.336 + 0.012 * Math.cos(a)), [0, -0.022, -0.115], [0.8, 0.12, 0.5], [-0.6, 0.15, 0.78], [-0.95, -0.7, 0], CUP);
  const q = (t - 1.5) / 0.6; mist.visible = q > 0 && q < 1; if (mist.visible) B.drawPuff(mist, mouth(em, -0.015 - 0.03 * q, 0.03 + 0.09 * q, _t), 0.1 + 0.85 * q, 0.05 * s);
  face(em, { jaw: 0.6 * span(t, 1.4, 1.55, 1.95, 2.1), brow: 0.2 * br + 0.35 * up1, shut: 0.25 * rub + 0.2 * br, smile: 0.3 * rub + 0.8 * up1 });
  return H;
}
// his beard, combed: the cheek, the chin, and again; a turn of his jaw to see it
const comb = () => B.mesh(K.geo('idl_comb', () => { const c = 0xe0b469, p = [part(B.rbox(0.0035, 0.066, 0.013, 0.0012, 1), c, [0, 0.008, 0.0045]), part(B.rbox(0.0035, 0.085, 0.007, 0.0012, 1), c, [0, 0.075, 0.0015])]; for (let i = 0; i < 21; i++) p.push(part(new THREE.BoxGeometry(0.0018, 0.0018, 0.015), c, [0, 0.0375 + i * 0.0038, 0.0115])); return merge(p); }), B.VCP(30, 0x443322));
function combing(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, g = prop(em, 'comb', comb, shown(t, D)), out = fetched(t, D), on = span(t, 1.05, 1.6, 4.15, 4.65), n = Math.max(0, Math.min(3.999, (t - 1.65) / 0.62)), i = Math.floor(n), f = n - i, dn = f < 0.62 ? B.ss(f / 0.62) : 1 - B.ss((f - 0.62) / 0.38), off = f < 0.62 ? 0 : Math.sin((f - 0.62) / 0.38 * Math.PI), x = [0.05, 0.022, 0.05, 0.022][i], show = span(t, 4.4, 4.75, D - 1.0, D - 0.5); if (em.warm) return H;
  const X = em.marks.x = em.marks.x === undefined ? x : em.marks.x + (x - em.marks.x) * 0.16;
  turn(P, 'chest', -0.02 * on); turn(P, 'head', -0.13 * on - 0.04 * show, -2.6 * X * on + 0.28 * show * Math.sin((t - 4.5) * 4.5), 0.05 * on);
  fetch(em, H, 'R', t, D, PINCH); const h = grab(em, H, 'R', g, 'idl_card', 'idl_card#comb');
  carry(em, H, 'R', out, h, { to: at(em, -0.14, 1.2, 0.33), dir: [0.55, 0.8, 0.1], bk: [-0.5, 0.2, 0.8], pole: [-0.9, -1, 0] });
  const to = onHead(em, X, -0.045 - 0.05 * dn, 0.144 - 0.6 * Math.abs(X) + 0.03 * off, v3());
  carry(em, H, 'R', on, h, { p: [0, 0.075, 0.019], to: settle(em, g, [0, 0.075, 0.019], to, on), dir: [0.9, 0.36, -0.1 - 3 * (X - 0.01)], bk: [0.05, 0.3 - 0.3 * dn, 0.95], pole: [-1, -0.3, 0.4] });
  face(em, { shut: 0.35 * on, brow: 0.2 * on + 0.5 * show, jaw: 0.04, smile: 0.15 * on + 0.65 * show });
  return H;
}
// a word with whoever looks after Spurs: palms together, eyes shut, an eye up to see if anyone's there; amen
function prayer(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, on = span(t, 0.2, 0.95, D - 1.0, D - 0.25), sk = Math.sin((t - 1.3) * 9) * span(t, 1.3, 1.5, 2.5, 2.8), lk = span(t, 2.8, 3.3, 4.0, 4.4);
  turn(P, 'chest', 0.08 * on - 0.06 * lk); turn(P, 'head', 0.3 * on - 0.52 * lk, 0.04 * lk, 0.05 * lk); if (em.warm) return H;
  both(em, H, on, [0.0125, 1.25 + 0.012 * sk + 0.02 * lk, 0.31], [0, -0.024, -0.08], [-0.02, 0.93, 0.33], [1, 0, 0.02], [0.95, -0.55, -0.1], { thumb: 0.15, index: 0.02, middle: 0.02, ring: 0.03, pinky: 0.05 });
  face(em, { shut: 0.97 * on * (1 - 0.85 * lk), brow: 0.35 * on + 0.35 * lk, sad: 0.5 * on, jaw: 0.13 * Math.abs(Math.sin(t * 8)) * span(t, 1.0, 1.2, 2.6, 2.8), smile: 0 });
  return H;
}
// Spurs. A hand over his eyes, a shake of his head, and all the way down his face
function despair(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.09), D = em.dur, on = span(t, 0.2, 0.85, 3.25, 3.85), no = Math.sin((t - 1.05) * 6.5) * span(t, 1.05, 1.25, 1.95, 2.2), dn = ramp(t, 2.2, 3.15), aft = span(t, 3.0, 3.5, D - 0.8, D - 0.2);
  turn(P, 'chest', 0.12 * on); turn(P, 'head', 0.3 * on * (1 - 0.75 * dn) + 0.1 * aft, 0.15 * no, 0.06 * aft); if (em.warm) return H;
  go(em, H, 'R', on, onHead(em, 0.0, lerp(0.03, -0.075, dn), lerp(0.114, 0.128, Math.sin(dn * Math.PI)), v3()), [0, -0.026, -0.1], [0.5, 0.85, -0.12], [-0.12, 0.08, 1], [-0.95, -0.9, 0.2], { thumb: 0.2, index: 0.14, middle: 0.15, ring: 0.17, pinky: 0.2 });
  face(em, { shut: 0.95 * on * (1 - 0.6 * dn), sad: 0.65 * Math.max(on, aft), brow: -0.1 * on + 0.2 * aft, jaw: 0.32 * dn * on, smile: 0 });
  return H;
}

// ===================================================================== BEN
// a little fan, held up to the new hairline: it needs the air
const fanModel = () => { const g = new THREE.Group(), w = 0xf6f7f8, bl = 0x4aa7d8, r = B.mesh(K.geo('idl_fanB', () => { const p = [part(B.lathe([[0, -0.062], [0.0125, -0.062], [0.0145, -0.058], [0.0145, 0.03], [0.011, 0.042], [0, 0.044]], 20), w), part(new THREE.BoxGeometry(0.007, 0.012, 0.003), bl, [0, 0.022, -0.0145]), part(new THREE.CylinderGeometry(0.011, 0.012, 0.018, 16).rotateX(D2), w, [0, 0.09, -0.006])]; for (const z of [-0.009, 0.009]) p.push(part(new THREE.TorusGeometry(0.046, 0.0024, 7, 34), w, [0, 0.09, z]), part(new THREE.TorusGeometry(0.03, 0.0011, 5, 28), w, [0, 0.09, z * 1.25])); for (let i = 0; i < 8; i++) for (const z of [-1, 1]) p.push(part(new THREE.BoxGeometry(0.035, 0.0016, 0.0016), w, [Math.cos(i * 0.7854) * 0.0285, 0.09 + Math.sin(i * 0.7854) * 0.0285, z * 0.0108], [0, 0, i * 0.7854])); return merge(p); }), B.VCP(50, 0x555555));
  const b = B.mesh(K.geo('idl_fanS', () => { const p = [part(new THREE.SphereGeometry(0.0085, 12, 8), 0x2c82b4)]; for (let i = 0; i < 4; i++) { const q = part(new THREE.SphereGeometry(0.0165, 12, 6), bl, [0.0245, 0, 0], [0.55, 0, 0], [1, 0.75, 0.07]); q.rotateZ(i * D2); p.push(q); } return merge(p); }), B.VCP(40, 0x444444)); b.position.set(0, 0.09, 0); g.add(r, b); g.userData.b = b; return g; };
K.defineGrip('idl_fan', 'wrap', { abs: [0, -0.012, 0], m1: ['+y', 'w'], m2: ['+z', 'n'], spread: [0, 0, 2, 3] });      // (it blows the way his palm faces)
function fan(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, g = prop(em, 'fan', fanModel, shown(t, D)), out = fetched(t, D), on = span(t, 1.1, 1.7, 4.3, 4.85), x = Math.sin((t - 1.7) * 1.9) * on, ah = span(t, 1.7, 2.1, 4.2, 4.5); if (em.warm) return H;
  g.userData.in.userData.b.rotation.z = t * 38 * ramp(t, 0.9, 1.5);
  turn(P, 'chest', -0.05 * on, -0.05 * x); turn(P, 'head', -0.09 * on, -0.16 * on - 0.2 * x, 0.06 * x);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'idl_fan', 'idl_fan#ben');
  carry(em, H, 'R', out, h, { to: at(em, -0.13, 1.2, 0.33), dir: [0.1, 1, 0.1], bk: [-0.6, 0, 0.8], pole: [-0.9, -1, 0] });
  carry(em, H, 'R', on, h, { p: [0, 0.09, 0], to: at(em, -0.125 + 0.05 * x, 1.6, 0.37), dir: [0.03, 1, 0.12], bk: [-0.55, 0.12, 0.8], pole: [-0.95, -0.9, 0] });
  face(em, { shut: 0.85 * ah, smile: 0.55 * ah, brow: 0.35 * ah + 0.2 * out, jaw: 0.05 });
  return H;
}
// tea like they do it over there: a tulip glass, off its saucer; and how good was that
const glass = () => { const g = new THREE.Group(); g.add(B.mesh(K.geo('idl_teaL', () => part(B.lathe([[0, -0.031], [0.0165, -0.03], [0.0195, -0.022], [0.0195, -0.012], [0.0148, 0.004], [0.0155, 0.014], [0.0185, 0.0245], [0, 0.0245]], 24), 0xb2360f)), B.phong('idl_teaM', { vertexColors: true, shininess: 80, specular: 0x885533, transparent: true, opacity: 0.93 }))),
  g.add(B.mesh(K.geo('idl_tulip', () => merge([part(B.lathe([[0, -0.036], [0.0185, -0.035], [0.0215, -0.024], [0.0215, -0.012], [0.0168, 0.004], [0.0175, 0.014], [0.0215, 0.029], [0.0232, 0.038]], 26), 0xffffff)])), B.phong('idl_tulipM', { color: 0xf3fbff, transparent: true, opacity: 0.32, shininess: 120, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false })), B.mesh(K.geo('idl_tulipR', () => new THREE.TorusGeometry(0.0232, 0.0011, 6, 28).rotateX(D2).translate(0, 0.038, 0)), B.phong('idl_tulipG', { color: 0xe2b84a, shininess: 90, specular: 0x998855 }))); return g; };
const saucer = () => { const g = new THREE.Group(); g.add(B.mesh(K.geo('idl_saucer', () => merge([part(B.lathe([[0, 0.0], [0.02, 0.0], [0.028, 0.003], [0.047, 0.0095], [0.0475, 0.0112], [0.027, 0.0055], [0, 0.0035]], 30), 0xf7f4ee), part(new THREE.TorusGeometry(0.0435, 0.0014, 5, 34).rotateX(D2), 0xc0202a, [0, 0.0098, 0]), part(B.rbox(0.011, 0.008, 0.011, 0.001, 1), 0xffffff, [0.033, 0.011, 0.006], [0, 0.5, 0.2])])), B.VCP(60, 0x555555))); return g; };
function cay(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em, 0.1), D = em.dur, g = prop(em, 'glass', glass, shown(t, D)), sc = prop(em, 'saucer', saucer, shown(t, D)), out = fetched(t, D), sip = span(t, 1.5, 2.1, 2.95, 3.5), a = sip * (0.25 + 0.4 * ramp(t, 2.1, 2.8)), ah = span(t, 3.4, 3.7, 4.6, 5.0); if (em.warm) return H;
  turn(P, 'chest', -0.03 * sip); turn(P, 'head', 0.24 * out * (1 - sip) * (1 - ah) - 0.07 * sip, -0.03 * out, -0.07 * ah);
  fetch(em, H, 'L', t, D, ONTO); fetch(em, H, 'R', t, D); const hs = grab(em, H, 'L', sc, 'idl_flat', 'idl_flat#saucer'), h = grab(em, H, 'R', g, 'idl_round', 'idl_round#tulip'), c = at(em, 0.05, 1.13, 0.34);
  go(em, H, 'L', out, c, hs.at(NONE), [-0.55, 0.02, 0.83], [0, -1, 0], [0.9, -0.95, -0.1], null);
  carry(em, H, 'R', out, h, { p: [0, -0.036, 0], to: c.clone().add(B.dirW(em, 0, (0.006 + 0.05 * (1 - ramp(t, 0.95, 1.25)) + 0.05 * ramp(t, D - 1.5, D - 1.25)) * s, 0, v3())), bk: [-1, 0, 0.05], pole: [-0.95, -0.8, 0] });
  drink(em, H, 'R', sip, h, g, 0.038, 0.023, a, [-0.9, -0.85, 0.1]);
  face(em, { shut: 0.55 * sip + 0.65 * ah * span(t, 3.4, 3.6, 4.1, 4.3), jaw: 0.12 * sip + 0.16 * pulse(t, 3.6, 0.14), brow: 0.2 * sip + 0.45 * ah, smile: 0.7 * ah });
  return H;
}
// salt: from up here, down his forearm, off his elbow. Chef
const GR = 24, salt = () => { const g = new THREE.Group(), m = B.basic('idl_saltM', { color: 0xffffff }), q = K.geo('idl_grain', () => new THREE.BoxGeometry(0.0052, 0.0052, 0.0052)); for (let i = 0; i < GR; i++) g.add(new THREE.Mesh(q, m)); return g; };
function salting(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em, 0.12), D = em.dur, on = span(t, 0.2, 0.95, D - 1.15, D - 0.35), rub = Math.sin(t * 17) * span(t, 1.05, 1.2, 3.2, 3.4), g = em.prop('salt', salt), done = span(t, 3.4, 3.7, D - 0.7, D - 0.2); if (em.warm) return H;
  turn(P, 'chest', -0.04 * on, 0.16 * on, -0.05 * on); turn(P, 'head', 0.13 * on * (1 - done), -0.3 * on * (1 - done) - 0.06, -0.12 * on * (1 - done) + 0.05 * done);
  go(em, H, 'R', on, at(em, -0.2, 1.62, 0.36), [-0.012, -0.03, -0.12], [0.22, -0.88, 0.42], [-0.35, 0.35, 0.85], [-0.8, 0.12, 0.5], { thumb: 0.5 + 0.1 * rub, index: 0.5 - 0.09 * rub, middle: 0.55 + 0.07 * rub, ring: 0.5, pinky: 0.4 });
  g.visible = t > 1.1 && t < 3.9; if (g.visible) late(em, () => { if (!g.parent) return; const F = B.handFrame(em, 'R', _F), e = em.c.rag.pos('lArmR', _t); _p0.set(-0.012, -0.035, -0.125).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); const ty = lerp(_p0.y, e.y, 0.75) + 0.03 * s;
    for (let i = 0; i < GR; i++) { const o = g.children[i], a0 = 1.12 + i * 0.088, u = (t - a0) / 0.62 % 1.35, alive = t > a0 && t - a0 < 2.7 - (i % 5) * 0.2 && u < 1; o.visible = alive; if (!alive) continue; const r = Math.sin(i * 12.9) * 0.012, z = Math.cos(i * 7.3) * 0.012, fall = 0.5 * 9.8 * (u * 0.62) ** 2 * 0.55 * s, y = _p0.y - fall, b = Math.max(0, ty - y); o.position.set(_p0.x + r * (1 + u) + (r > 0 ? 1 : -1) * b * 0.1, b > 0 ? ty - b * 0.7 : y, _p0.z + z * (1 + u) + b * 0.12); o.rotation.set(i + t * 9, i * 2 + t * 7, 0); o.scale.setScalar(s); } });
  face(em, { shut: 0.35 * on, brow: 0.2 * on + 0.45 * done, jaw: 0.03, smile: 0.15 * on + 0.65 * done });
  return H;
}
const _p0 = v3();
// notice anything? both fingers along it, middle to edge; ta-da
function hairline(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, on = span(t, 0.2, 0.95, 2.95, 3.4), a = t < 2.05 ? ramp(t, 1.05, 1.65) * (1 - ramp(t, 1.75, 2.05)) : ramp(t, 2.15, 2.75), off = 0.012 * span(t, 1.65, 1.75, 2.0, 2.1), td = span(t, 2.9, 3.45, D - 1.0, D - 0.3);
  turn(P, 'chest', 0.05 * on - 0.06 * td); turn(P, 'head', 0.17 * on - 0.05 * td, 0.12 * td * Math.sin((t - 3.2) * 4), 0.05 * td); if (em.warm) return H;
  for (const [S, sx] of SIDES) { go(em, H, S, on, onHead(em, sx * lerp(0.02, 0.07, a), 0.092 - 0.012 * a, 0.123 - 0.03 * a + off, v3()), INDEX(S), [-sx * 0.72, 0.35, -0.6], [sx * 0.1, 0.8, 0.5], [sx, -0.55, 0.3], POINT);
    go(em, H, S, td, at(em, sx * 0.24, 1.5, 0.27), PALM, [sx * 0.35, 0.92, 0.1], [-sx * 0.1, 0.05, -1], [sx * 0.9, -1, 0], OPEN); }
  face(em, { brow: 0.55 * on + 0.75 * td, smile: 0.4 * on + 0.85 * td, jaw: 0.16 * td, shut: 0 });
  return H;
}

// ===================================================================== JOE
// yellow sticker time: one on his own hand; held up for you to see
const pricer = () => B.mesh(K.geo('idl_pricer', () => { const b = 0x1b4fa0, y = 0xf6c800, d = 0x17181b; return merge([part(new THREE.CapsuleGeometry(0.0145, 0.075, 5, 12), b, [0, -0.004, 0], [0.12, 0, 0]), part(B.rbox(0.032, 0.034, 0.115, 0.004, 1), b, [0, 0.058, 0.042]), part(new THREE.CylinderGeometry(0.027, 0.027, 0.022, 22).rotateZ(D2), y, [0, 0.088, 0.026]), part(new THREE.CylinderGeometry(0.008, 0.008, 0.027, 12).rotateZ(D2), d, [0, 0.088, 0.026]), part(new THREE.BoxGeometry(0.028, 0.013, 0.026), y, [0, 0.036, 0.094]), part(new THREE.BoxGeometry(0.009, 0.044, 0.008), d, [0, 0.014, 0.037], [-0.2, 0, 0])]); }), B.VCP(40, 0x333333));
const label = () => B.mesh(K.geo('idl_ylabel', () => new THREE.PlaneGeometry(0.052, 0.036)), B.lamb('idl_ylabelM', { side: THREE.DoubleSide, map: K.tex('idl_ylabel', 128, 88, (c, w, h) => { c.fillStyle = '#ffd900'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c21a1a'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8); B.txt(c, 'REDUCED', w / 2, 25, 24, '#c21a1a', { font: 'Arial Black, Arial', max: w - 18 }); B.txt(c, '4p', w / 2, 60, 40, '#111', { font: 'Arial Black, Arial', max: w - 20 }); }) })), PQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(-1, 0, 0), v3(0, 0, -1), v3(0, -1, 0)));
function reduced(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em, 0.1), D = em.dur, TC = 2.0, g = prop(em, 'gun', pricer, shown(t, D)), lb = em.prop('label', label), out = fetched(t, D), L = span(t, 0.75, 1.35, D - 1.2, D - 0.4), ap = span(t, 1.3, 1.85, 2.2, 2.6), press = pulse(t, TC, 0.1), show = span(t, 2.75, 3.3, D - 1.35, D - 0.75), read = span(t, 2.2, 2.4, 2.7, 2.95); if (em.warm) return H;
  turn(P, 'chest', 0.05 * L * (1 - show)); turn(P, 'head', 0.33 * L * (1 - show) + 0.04 * show, 0.08 * L * (1 - show), 0.1 * show);
  const c = at(em, 0.09, 1.17 - 0.012 * press, 0.35), n = [-0.1, 0.8, -0.55];
  go(em, H, 'L', L, c, PALM, [-0.75, 0.32, 0.58], [-n[0], -n[1], -n[2]], [0.9, -0.95, 0], OPEN);
  go(em, H, 'L', show, at(em, 0.2, 1.37, 0.36), PALM, [0.05, 1, 0.08], [0.1, 0.05, -1], [0.9, -1, 0], OPEN);
  fetch(em, H, 'R', t, D); const h = grab(em, H, 'R', g, 'pricegunR', 'pricegunR#idl');
  carry(em, H, 'R', out, h, { to: at(em, -0.19, 1.13, 0.27), ax: [0, 0, 1], dir: [0.4, 0.15, 0.9], bk: [-0.95, 0.1, 0.2], pole: [-0.9, -0.9, -0.1] });
  carry(em, H, 'R', ap, h, { p: [0, 0.03, 0.107], to: c.clone().add(B.dirW(em, n[0], n[1], n[2], v3()).multiplyScalar((0.012 + 0.05 * (1 - press)) * s)), ax: [0, 0, 1], dir: [0.55, -0.72, 0.4], bk: [-0.75, -0.2, 0.6], pole: [-0.95, -0.35, 0] });
  lb.visible = t > TC && t < D - 0.45; if (lb.visible) late(em, () => { if (!lb.parent) return; const F = B.handFrame(em, 'L', _F); lb.quaternion.copy(F.q).multiply(PQ); lb.position.set(0.002, -0.027, -0.072).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); lb.scale.setScalar(s * (1 - ramp(t, D - 0.7, D - 0.45))); });
  face(em, { brow: 0.3 * read + 0.6 * show, surprise: 0.4 * read, smile: 0.75 * show, jaw: 0.1 * read + 0.08 * show, shut: 0.25 * press });
  return H;
}
// Be prepared: which way's north? That way. The needle comes round. That way
const compass = () => { const g = new THREE.Group(), tx = K.tex('idl_compass', 128, 128, (c, w) => { const m = w / 2; c.fillStyle = '#f6f1df'; c.beginPath(); c.arc(m, m, m, 0, 7); c.fill(); c.strokeStyle = '#444'; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r = i % 6 ? 0.86 : 0.8; c.lineWidth = i % 6 ? 2 : 4; c.beginPath(); c.moveTo(m + Math.cos(a) * m * r, m + Math.sin(a) * m * r); c.lineTo(m + Math.cos(a) * m * 0.95, m + Math.sin(a) * m * 0.95); c.stroke(); } for (const [w1, x, y] of [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]]) B.txt(c, w1, m + x * m * 0.62, m + y * m * 0.62, 26, w1 === 'N' ? '#c21a1a' : '#222', { font: 'Georgia, serif', max: 40 }); });
  g.add(B.mesh(K.geo('idl_compassB', () => merge([part(B.lathe([[0, 0], [0.031, 0], [0.034, 0.003], [0.034, 0.012], [0.031, 0.0142], [0.0295, 0.0125], [0, 0.009]], 34), 0xcda349), part(new THREE.TorusGeometry(0.0075, 0.0016, 6, 16).rotateX(D2), 0xcda349, [0, 0.007, -0.041])])), B.VCP(80, 0x887755)));
  const f = B.mesh(K.geo('idl_compassF', () => new THREE.CircleGeometry(0.0292, 32).rotateX(-D2).translate(0, 0.0098, 0)), B.lamb('idl_compassM', { map: tx })), n = B.mesh(K.geo('idl_compassN', () => { const q = (z, c) => part(new THREE.ConeGeometry(0.0042, 0.023, 4).scale(1, 1, 0.3).rotateX(z > 0 ? D2 : -D2), c, [0, 0.0122, z * 0.0115]); return merge([q(-1, 0xd21f1f), q(1, 0x30343c), part(new THREE.CylinderGeometry(0.002, 0.002, 0.003, 10), 0xcda349, [0, 0.0128, 0])]); }), B.VC()); g.add(f, n); g.userData.n = n; return g; };
function north(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.11), D = em.dur, g = prop(em, 'compass', compass, shown(t, D)), out = fetched(t, D), a = span(t, 1.6, 2.1, 2.75, 3.2), b = span(t, 3.15, 3.65, 4.4, 4.9), tap = Math.max(pulse(t, 1.25, 0.07), pulse(t, 1.5, 0.07)), tp = span(t, 0.65, 1.15, 1.6, 2.0), eh = span(t, 2.6, 2.8, 3.0, 3.3); if (em.warm) return H;
  g.userData.in.userData.n.rotation.y = 0.9 + 0.4 * Math.sin(t * 5) * Math.exp(-Math.max(0, t - 1.5)) - 2.4 * ramp(t, 2.3, 3.0) + 0.25 * Math.sin((t - 3.0) * 9) * Math.exp(-3 * Math.max(0, t - 3.0)) * ramp(t, 2.9, 3.0);
  turn(P, 'chest', 0.04 * out, 0.2 * a - 0.26 * b); turn(P, 'head', 0.36 * out * (1 - a) * (1 - b) - 0.02 * (a + b), 0.42 * a - 0.42 * b, 0.05 * eh);
  fetch(em, H, 'R', t, D, ONTO); const h = grab(em, H, 'R', g, 'idl_flat', 'idl_flat#compass'), c = at(em, -0.07, 1.15, 0.35);
  go(em, H, 'R', out, c, h.at(NONE), [0.5, 0.05, 0.86], [0, -1, 0], [-0.9, -0.95, -0.1], null);
  go(em, H, 'L', tp, c.clone().add(B.dirW(em, 0.012, 0.03 + 0.028 * (1 - tap), 0.004, v3()).multiplyScalar(em.kH)), INDEX('L'), [-0.72, -0.55, 0.4], [0.2, 0.75, 0.6], [1, -0.35, 0], POINT);
  go(em, H, 'L', a, at(em, 0.4, 1.36, 0.42), PALM, [0.62, 0.12, 0.78], [0.25, 0.95, -0.2], [0.9, -1, -0.1], POINT);
  go(em, H, 'L', b, at(em, 0.0, 1.38, 0.47), PALM, [-0.68, 0.12, 0.72], [0.2, 0.95, 0.1], [1, -0.6, 0], POINT);
  face(em, { brow: 0.25 * a + 0.55 * b - 0.25 * eh, smile: 0.55 * a * (1 - eh) + 0.75 * b, surprise: 0.35 * eh, shut: 0.12 * tp, jaw: 0.08 * (a + b) });
  return H;
}
// a wave: in at his right hand, up over his shoulders, out at his left; and back again
const BW = 0.34, slope = (x, c) => { const u = (x - c) / BW; return -2 * 0.25 / BW * u * Math.exp(-u * u); };
function ripple(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.13), D = em.dur, on = span(t, 0.1, 0.85, D - 0.95, D - 0.15), c = lerp(-1.5, 1.5, B.ss(ramp(t, 0.7, 2.7))) * (t < 2.75 ? 1 : 0) + (t < 2.75 ? 0 : lerp(1.5, -1.5, B.ss(ramp(t, 2.8, 4.8)))), k0 = slope(0, c) * on;
  turn(P, 'chest', 0, 0, -0.16 * k0); turn(P, 'head', 0.03 * on, 0.4 * Math.max(-1, Math.min(1, c)) * on, 0.1 * k0); if (em.warm) return H;
  for (const [S, sx] of SIDES) { const u = sx * slope(sx * 0.33, c), l = sx * slope(sx * 0.6, c), h = sx * slope(sx * 0.86, c); em.standArms(S, sx, [lerp(0.2, 1, on), lerp(-1, -0.04 + 0.62 * u, on), lerp(0.03, 0.12, on)], [lerp(0.13, 1, on), lerp(-1, 0.04 + 0.9 * l, on), lerp(0.13, 0.2, on)]);
    H.along[S] = [sx * lerp(0.05, 1, on), lerp(-1, 0.04 + 1.0 * h, on), lerp(0.14, 0.2, on)]; H.back[S] = [sx * lerp(1, 0, on), on, 0.12 * (1 - on)]; H.hand[S] = I.curls(LOOSE, OPEN, on); }
  face(em, { brow: 0.4 * on, smile: 0.7 * on, jaw: 0.08 * on, shut: 0.25 * on * Math.abs(Math.sin(t * 1.7)) });
  return H;
}
// aisle one, there; bakery, there; and aisle four, clean-up
const FOUR = { thumb: 0.95, index: 0, middle: 0, ring: 0, pinky: 0 };
function aisles(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), D = em.dur, l = span(t, 0.2, 0.75, 1.25, 1.75), r = span(t, 1.3, 1.85, 2.3, 2.75), f = span(t, 2.45, 3.0, D - 1.05, D - 0.4), jab = Math.max(pulse(t, 3.2, 0.1), pulse(t, 3.55, 0.1));
  turn(P, 'chest', -0.03 * f, 0.16 * l - 0.16 * r); turn(P, 'head', 0.03 * jab, 0.5 * l - 0.5 * r, 0.1 * f); if (em.warm) return H;
  go(em, H, 'L', l, at(em, 0.5, 1.3, 0.33), PALM, [0.88, 0.05, 0.42], [0.1, 0.5, -0.85], [0.7, -1, -0.2], OPEN);
  go(em, H, 'R', r, at(em, -0.5, 1.3, 0.33), PALM, [-0.88, 0.05, 0.42], [-0.1, 0.5, -0.85], [-0.7, -1, -0.2], OPEN);
  go(em, H, 'R', f, at(em, -0.2, 1.42 - 0.012 * jab, 0.34 + 0.02 * jab), PALM, [-0.02, 1, 0.08], [-0.08, 0.05, -1], [-0.9, -1, 0], FOUR);
  face(em, { brow: 0.25 * (l + r) + 0.5 * f, smile: 0.45 * (l + r) + 0.6 * f, jaw: 0.16 * Math.abs(Math.sin(t * 8)) * Math.max(l, r, 0.7 * f), shut: 0.03 });
  return H;
}

export const H = {
  alfie: [{ id: 'i_alfie_gum', dur: 5.6, f: gum }, { id: 'i_alfie_card', dur: 4.8, f: booked }, { id: 'i_alfie_boxing', dur: 5, f: boxing }, { id: 'i_alfie_corner', dur: 5, f: corner }],
  aidanw: [{ id: 'i_aidanw_trophy', dur: 6.6, f: polish }, { id: 'i_aidanw_comb', dur: 6.4, f: combing }, { id: 'i_aidanw_pray', dur: 5.5, f: prayer }, { id: 'i_aidanw_despair', dur: 4.6, f: despair }],
  ben: [{ id: 'i_ben_fan', dur: 6.2, f: fan }, { id: 'i_ben_tea', dur: 6, f: cay }, { id: 'i_ben_salt', dur: 5, f: salting }, { id: 'i_ben_hairline', dur: 5.2, f: hairline }],
  joe: [{ id: 'i_joe_sticker', dur: 6, f: reduced }, { id: 'i_joe_compass', dur: 6.2, f: north }, { id: 'i_joe_wave', dur: 5.8, f: ripple }, { id: 'i_joe_aisles', dur: 4.8, f: aisles }],
};
