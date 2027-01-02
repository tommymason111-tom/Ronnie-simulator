// WHAT EACH OF THE SIXTEEN DOES AS THEY'RE PICKED (js/walkups.js plays them; docs/walkups.md says who does what and how to change one).
//   move: whose turn (js/walkups/moves.js), flip: the other way round, speed; z, x: how far back and to the side they start (metres); late: over 1, more of the coming up is at the end
//   lead: when the eyes go (at), how quickly (s) and how far over the shoulder (deg); arms: how much of the recorded arms' swing
//   at: when they start to do their own thing, dur: all of it, f(em, H, s, n): the thing, s seconds in, n long (H: js/idles/kit.js), face(s, t): what their face does
import * as THREE from 'three';
import * as K from '../idles/kit.js';
const { ramp, span, go, both, front, onBody, onHead, mouth, at, wide, v3, lerp, curls, SIDES, FIST, POINT, OPEN, CUP, PINCH, ONTO, PALM, INDEX } = K, NIP = [0, -0.02, -0.125], { THUMB } = K, _q = new THREE.Quaternion();
const nod = (em, part, p, y = 0, r = 0) => em.c.rag.pose[part].premultiply(_q.setFromEuler(new THREE.Euler(p, y, r, 'YXZ')));
// how much of the hands is this (the rest is how they hang): in as it starts, out as it ends
const hands = (s, n) => ({ hw: span(s, 0, 0.22, n - 0.24, n) }), beat = (s, a, b) => Math.sin(Math.PI * ramp(s, a, b));

// RONNIE: caught at it. A look over his shoulder, round he strolls, the last of it wiped off his mouth with one hand, and the other's thumb at himself: the man himself
function ronnie(em, H, s, n) {
  const up = ramp(s, 0, 0.74), wp = ramp(s, 0.6, 1.0), me = ramp(s, 0.98, 1.5), tap = 0.02 * beat(s, 1.56, 1.84), off = 1 - ramp(s, n - 0.85, n - 0.04), down = span(s, 0.15, 0.6, 0.95, 1.35), chin = span(s, 1.1, 1.55, n - 0.75, n);
  nod(em, 'chest', -0.05 * chin, 0.05 * down - 0.05 * chin); nod(em, 'head', 0.08 * down - 0.1 * chin + 0.09 * beat(s, 1.52, 1.92), 0.08 * down * (1 - 2 * wp), 0.05 * chin);
  const m = mouth(em, 0.012, 0.014, v3()).add(at(em, lerp(0.05, -0.03, wp), 0, 0).sub(at(em, 0, 0, 0)));
  go(em, H, 'R', up * (1 - ramp(s, 1.0, 1.6)), m, [0, -0.02, -0.105], [0.82, 0.52, -0.22], [-0.2, 0.35, 0.9], [-0.9, -0.8, 0.2], CUP);
  go(em, H, 'L', me * off, front(em, 0.14, 0.36, 0.11 + tap), [0, 0, -0.03], [-0.62, 0.5, 0.58], [0.4, 0.6, -0.68], [1, -0.8, 0], THUMB);
  return hands(s, n);
}
// TOMMY: weighs you up. A hand to his chin, a stroke of it, and a slow nod: you'll do
function tommy(em, H, s, n) {
  const on = span(s, 0, 0.75, n - 0.9, n - 0.04), st = beat(s, 0.85, 1.5), ok = beat(s, 1.45, 2), th = span(s, 0.3, 0.9, 1.3, 1.7);
  nod(em, 'chest', -0.02 * on, -0.05 * th, 0.02 * th); nod(em, 'head', 0.03 * on + 0.13 * ok, -0.12 * th, 0.09 * th);
  go(em, H, 'R', on, mouth(em, 0.022 - 0.022 * st, 0.016 + 0.006 * st, v3()), [0, -0.012, -0.135], [0.5, 0.82, -0.3], [-0.35, 0.35, 0.87], [-0.55, -1, 0.1], { thumb: 0.45, index: 0.4, middle: 0.55, ring: 0.66, pinky: 0.72 });
  return hands(s, n);
}
// CHLOE: a hand on her hip, a finger under her own eye, and then at you: she's watching what you eat
// (one finger, and from the side: two of them with the back of her hand to you is something else)
function chloe(em, H, s, n) {
  const hip = span(s, 0, 0.6, n - 0.72, n - 0.04), on = span(s, 0, 0.72, n - 0.85, n - 0.04), you = ramp(s, 1.02, 1.5), lean = span(s, 1.05, 1.5, n - 0.8, n - 0.2), tap = beat(s, 0.72, 0.98), p = onHead(em, -0.05 - 0.008 * (1 - tap), -0.012, 0.1 + 0.01 * (1 - tap), v3()).lerp(at(em, -0.15, 1.33, 0.48), you);
  nod(em, 'chest', 0.05 * lean, 0.1 * lean, 0.02 * hip); nod(em, 'head', 0.07 * lean, -0.08 * lean, 0.06 * span(s, 0.4, 0.7, 1, 1.3) - 0.05 * lean);
  go(em, H, 'L', hip, onBody(em, 'pelvis', wide(em) + 0.005, 0.12, 0.03, v3()), PALM, [-0.42, -0.42, 0.8], [0.88, 0.1, 0.45], [1, 0.05, -0.55], ONTO);
  go(em, H, 'R', on, p, INDEX('R'), [lerp(0.62, 0.06, you), lerp(0.68, 0.34, you), lerp(-0.4, 1, you)], [lerp(-0.45, 0.05, you), lerp(0.75, 1, you), lerp(0.5, 0, you)], [lerp(-0.45, -0.85, you), -1, lerp(0.35, 0.1, you)], POINT); return hands(s, n);
}
// LEWIS: jumps round, lands it, and both fists pulled in: come on!
function lewis(em, H, s, n) {
  const on = span(s, 0, 0.62, n - 0.8, n - 0.04), hit = Math.pow(ramp(s, 0.58, 0.82), 1.4), up = span(s, 0.85, 1.2, n - 0.8, n - 0.1), k = hit - 0.12 * ramp(s, 0.82, 1.2);
  nod(em, 'chest', -0.05 * on * (1 - hit) + 0.09 * hit * on - 0.13 * up); nod(em, 'head', -0.04 * on + 0.11 * hit * on - 0.17 * up);
  both(em, H, on, [0.23, 1.33 - 0.23 * k, 0.36 - 0.1 * k], PALM, [-0.16, 0.75 - 0.2 * k, 0.55 + 0.2 * k], [0.55, 0.45, 0.7], [1, -0.7, -0.35], FIST); return hands(s, n);
}
// HARRY: the cuff seen to, then the chin up and the one eyebrow
function harry(em, H, s, n) {
  const on = span(s, 0, 0.7, n - 0.8, n - 0.04), r = span(s, 0.12, 0.8, n - 0.95, n - 0.14), tug = beat(s, 0.85, 1.12) + beat(s, 1.16, 1.42), look = span(s, 0.25, 0.65, 1.2, 1.55), ch = span(s, 1.3, 1.65, n - 0.7, n - 0.1), w = front(em, 0.055, 0.27, 0.12);
  nod(em, 'chest', 0.03 * look - 0.05 * ch, -0.05 * ch); nod(em, 'head', 0.2 * look - 0.08 * ch, 0.14 * look - 0.07 * ch, 0.08 * ch);
  go(em, H, 'L', on, w, [0, 0, 0.0], [-0.94, 0.12, 0.3], [0.1, 0.5, 0.86], [0.9, -0.6, 0], ONTO);
  go(em, H, 'R', r, front(em, 0.1 + 0.026 * tug, 0.285, 0.165), NIP, [0.9, -0.12, -0.38], [0.2, 0.75, 0.62], [-0.9, -0.55, 0.1], PINCH); return hands(s, n);
}
// AIDAN O: goes round a bit too far, comes back, and a hand up: he's fine. He's fine
function aidan(em, H, s, n) {
  const on = span(s, 0.1, 0.7, n - 0.8, n - 0.04), pat = beat(s, 0.85, 1.15) + beat(s, 1.2, 1.5), bal = span(s, 0, 0.45, 0.8, 1.5), n2 = beat(s, 1, 1.5);
  nod(em, 'chest', 0.03 * on, 0, 0.05 * bal); nod(em, 'head', 0.1 * n2 * on, 0, -0.07 * bal + 0.06 * span(s, 1, 1.5, n - 0.8, n - 0.1));
  go(em, H, 'L', bal * 0.8, at(em, 0.5, 1.02, 0.12), PALM, [0.8, -0.4, 0.3], [0.2, 1, 0], [0.6, -0.6, -0.5], OPEN);
  go(em, H, 'R', on, at(em, -0.2, 1.27, 0.4 + 0.035 * pat), PALM, [0.08, 1, 0.12], [0.1, 0.1, -1], [-0.7, -1, 0], OPEN); return hands(s, n);
}
// NOAH: stops, squares up, folds his arms. That's it. That's the line-up
function noah(em, H, s, n) {
  const l = span(s, 0, 0.75, n - 0.85, n - 0.1), r = span(s, 0.1, 0.85, n - 0.95, n - 0.04), up = span(s, 0.9, 1.25, n - 0.95, n - 0.3), jut = beat(s, 1.15, 1.6);
  nod(em, 'chest', -0.05 * l); nod(em, 'head', -0.03 * up - 0.11 * jut, 0, 0.03 * up);
  go(em, H, 'L', l, front(em, -0.1, 0.33, 0.035), [0, -0.012, -0.08], [-0.97, 0.1, -0.12], [0.05, 0.25, 1], [0.9, -0.8, 0.1], ONTO);
  go(em, H, 'R', r, front(em, 0.13, 0.375, 0.085), [0, -0.012, -0.08], [0.96, 0.05, -0.22], [0.2, 0.25, 0.95], [-0.9, -0.8, 0.1], ONTO); return hands(s, n);
}
// OLIVER: sees the camera, looks again, claps the clapperboard shut and points down the lens: we're rolling
function oliver(em, H, s, n) {
  const open = ramp(s, 0, 0.62), shut = Math.pow(ramp(s, 0.62, 0.86), 1.5), pt = ramp(s, 1.05, 1.5), off = 1 - ramp(s, n - 0.8, n - 0.04), l = open * (1 - ramp(s, 1.15, 1.85)), c = at(em, 0.02, 1.16, 0.36), bump = beat(s, 0.78, 1);
  nod(em, 'chest', 0.03 * open * off, 0.1 * pt * off); nod(em, 'head', 0.07 * bump, -0.06 * pt * off, 0.07 * pt * off);
  go(em, H, 'L', l, v3().copy(c).add(at(em, 0, -0.012 * bump, 0).sub(at(em, 0, 0, 0))), PALM, [-0.75, 0.05, 0.66], [0.05, -1, 0.02], [0.9, -0.7, 0], OPEN);
  const up = v3().copy(c).add(at(em, 0, lerp(0.2, 0.012, shut), 0).sub(at(em, 0, 0, 0)));
  go(em, H, 'R', open * off, up.lerp(at(em, -0.17, 1.36, 0.5), pt), PALM, [lerp(0.75, 0.06, pt), lerp(lerp(0.35, 0, shut), 0.34, pt), lerp(0.66, 1, pt)], [lerp(-0.1, -0.5, pt), 1, lerp(lerp(-0.3, 0, shut), 0, pt)], [-0.9, -0.5, 0], curls(OPEN, { thumb: 0.2, index: 0, middle: 0.88, ring: 0.94, pinky: 0.98 }, pt)); return hands(s, n);
}
// DYLAN: arms out low, chin up, lets them have a look at him: the front man
function dylan(em, H, s, n) {
  const on = span(s, 0, 0.85, n - 0.95, n - 0.04), up = span(s, 0.35, 0.95, n - 0.85, n - 0.1);
  nod(em, 'chest', -0.08 * on); nod(em, 'head', -0.13 * up, 0.06 * up, 0.05 * up);
  both(em, H, on, [0.56, 1.06, 0.14], PALM, [0.86, -0.42, 0.28], [0.12, -0.25, -0.96], [0.3, -0.8, -0.75], OPEN); return hands(s, n);
}
// CONNOR: kisses his fingers and sends it up to the sky, then back to you with a grin
function connor(em, H, s, n) {
  const on = ramp(s, 0, 0.74), sky = ramp(s, 0.85, 1.3), off = 1 - ramp(s, n - 0.95, n - 0.04), turned = ramp(s, 0.95, 1.35), look = span(s, 0.9, 1.25, 1.65, 2), k = beat(s, 0.5, 0.95);
  nod(em, 'chest', -0.05 * sky * off); nod(em, 'head', 0.06 * k - 0.3 * look, -0.06 * look, 0.03 * look);
  go(em, H, 'R', on * off, mouth(em, 0.024, 0.014, v3()).lerp(at(em, -0.25, 1.72, 0.25), sky), NIP, [lerp(0.3, 0.03, sky), lerp(0.75, 1, sky), lerp(-0.6, 0.08, sky)], [lerp(-0.25, -0.9 + 0.95 * turned, sky), lerp(0.5, 0, sky), lerp(0.8, 0.5 - 1.4 * turned, sky)], [-0.7, lerp(-1, -0.5, sky), 0.25], curls(PINCH, POINT, sky)); return hands(s, n);
}
// ETHAN: a look at his own shoulder, two flicks: crumbs, mostly
function ethan(em, H, s, n) {
  const on = span(s, 0, 0.72, n - 0.85, n - 0.04), fl = beat(s, 0.72, 1.02) + beat(s, 1.06, 1.36), look = span(s, 0.2, 0.6, 1.2, 1.6), y = span(s, 1.35, 1.75, n - 0.7, n - 0.1);
  nod(em, 'chest', -0.04 * y, 0.05 * look); nod(em, 'head', 0.14 * look - 0.06 * y, 0.5 * look, -0.05 * look + 0.05 * y);
  go(em, H, 'R', on, onBody(em, 'chest', wide(em) - 0.035 + 0.1 * fl, 0.21 - 0.02 * fl, 0.065 + 0.02 * fl, v3()), [0, -0.02, -0.11], [0.82, 0.42, -0.25], [-0.1, 0.55, 0.8], [-0.35, -0.9, 0.5], ONTO); return hands(s, n);
}
// IAN: backs up into it as if the van's behind him, comes round, and a hand out: come on then
function ian(em, H, s, n) {
  const on = span(s, 0, 0.6, n - 0.75, n - 0.04), c = beat(s, 0.62, 0.98) + beat(s, 1.02, 1.38), j = span(s, 0.3, 0.7, n - 0.7, n - 0.1);
  nod(em, 'chest', 0.05 * j, 0.1 * j); nod(em, 'head', 0.06 * j - 0.08 * c * on, -0.1 * j, -0.05 * j);
  go(em, H, 'R', on, at(em, -0.15, 1.1 + 0.02 * c, 0.42 - 0.03 * c), PALM, [0.14, 0.22 + 0.3 * c, 1], [-0.1, -1, 0.2 + 0.3 * c], [-0.8, -0.9, -0.2], curls(OPEN, { thumb: 0.15, index: 0.62, middle: 0.66, ring: 0.7, pinky: 0.72 }, c)); return hands(s, n);
}
// ALFIE: a breath on his knuckles and a polish of them on his chest. No bother
function alfie(em, H, s, n) {
  const on = ramp(s, 0, 0.7), ch = ramp(s, 0.9, 1.3), off = 1 - ramp(s, n - 0.85, n - 0.04), rub = Math.sin(Math.PI * 2 * ramp(s, 1.25, 1.95)), bl = span(s, 0.25, 0.55, 0.85, 1.15), c = span(s, 1.1, 1.5, n - 0.75, n - 0.1);
  nod(em, 'chest', -0.05 * c); nod(em, 'head', 0.12 * bl - 0.07 * c, -0.05 * bl + 0.09 * c, 0.08 * c);
  go(em, H, 'R', on * off, mouth(em, -0.012, 0.045, v3()).lerp(front(em, 0.06 + 0.032 * rub, 0.4, 0.05), ch), [0, lerp(0, -0.02, ch), lerp(-0.1, -0.07, ch)], [lerp(0.62, 0.95, ch), lerp(0.72, 0.22, ch), lerp(-0.3, -0.05, ch)], [lerp(-0.5, 0, ch), lerp(0.2, 0.1, ch), 0.85], [-0.8, -0.9, 0.15], FIST); return hands(s, n);
}
// AIDAN W: round on the good knee, and two thumbs up, more hope than anything: could be our year
function aidanw(em, H, s, n) {
  const on = span(s, 0, 0.68, n - 0.8, n - 0.04), p = beat(s, 0.7, 1.05), w = span(s, 0.5, 0.9, n - 0.8, n - 0.1);
  nod(em, 'chest', 0.03 * w); nod(em, 'head', 0.05 * w + 0.07 * beat(s, 0.95, 1.4), 0, -0.1 * w);
  both(em, H, on, [0.19, 1.22 + 0.03 * p, 0.37], PALM, [-0.45, 0.05, 0.9], [0.88, 0, 0.45], [0.9, -1, 0], THUMB); return hands(s, n);
}
// BEN: round he comes, slow, the head last of all; hands on his hips, a big breath in, everything held in... and out
function ben(em, H, s, n) {
  const on = span(s, 0, 0.6, 1.5, 2.15), big = span(s, 0.5, 1.1, 1.5, 1.8), so = span(s, 1.5, 1.85, 1.95, 2.55);      // (in: his chest up and out, his chin in. Out: all of it goes at once)
  nod(em, 'pelvis', -0.05 * big); nod(em, 'chest', -0.17 * big + 0.24 * so); nod(em, 'head', 0.13 * big + 0.1 * so, 0, 0.05 * so);
  for (const [S, q] of SIDES) go(em, H, S, on, onBody(em, 'pelvis', q * (wide(em) + 0.005), 0.12, 0.03, v3()), PALM, [-q * 0.42, -0.42, 0.8], [q * 0.88, 0.1, 0.45], [q, 0.05, -0.55], ONTO); return hands(s, n);
}
// JOE: three smart paces, heels together, and a bow: how can he help?
function joe(em, H, s, n) {
  const on = span(s, 0, 0.65, n - 0.8, n - 0.04), bow = span(s, 0.5, 1.05, 1.3, 1.9);
  nod(em, 'pelvis', 0.24 * bow); nod(em, 'chest', 0.58 * bow); nod(em, 'head', 0.66 * bow);
  go(em, H, 'R', on, front(em, 0.05, 0.2, 0.035), PALM, [0.97, 0.1, 0.05], [0.05, 0.1, 1], [-1, -0.45, -0.1], ONTO); return hands(s, n);
}

export const ACTS = {
  ronnie: { move: 'cool', z: 0.36, at: 1.45, dur: 4.4, lead: { at: 0.05, s: 0.4, deg: 64 }, f: ronnie, face: (s) => ({ smile: 0.55 * span(s, 1.1, 1.6, 2.5, 2.95), brow: 0.35 * span(s, 1.35, 1.6, 2, 2.4) }) },
  tommy: { move: 'slow', speed: 1.35, z: 0.36, at: 1.9, dur: 4.5, f: tommy, face: (s) => ({ shut: 0.22 * span(s, 0.5, 0.9, 1.3, 1.6), brow: -0.25 * span(s, 0.4, 0.8, 1.2, 1.5) + 0.35 * span(s, 1.4, 1.7, 2.1, 2.5), angry: 0, smile: 0.45 * span(s, 1.4, 1.75, 2.1, 2.6) }) },
  chloe: { move: 'swagger', arms: 0.62, z: 0.36, at: 1.75, dur: 4.4, f: chloe, face: (s) => ({ shut: 0.2 * span(s, 0.9, 1.3, 1.8, 2.3), brow: -0.3 * span(s, 0.6, 0.9, 1.3, 1.5) + 0.4 * span(s, 1.4, 1.7, 2, 2.4), angry: 0, smile: 0.4 * span(s, 1.35, 1.7, 2.1, 2.6) }) },
  lewis: { move: 'jump', z: 0.36, at: 1.75, dur: 4.1, f: lewis, face: (s) => ({ brow: -0.4 * span(s, 0.1, 0.5, 1.2, 1.5), angry: 0.2 * span(s, 0.1, 0.5, 1.1, 1.4), smile: 0.6 * span(s, 1.2, 1.5, 1.9, 2.3) }) },
  harry: { move: 'swivel', speed: 1.1, brake: 0.3, z: 0.36, at: 2.2, dur: 4.5, f: harry, face: (s) => ({ brow: 0.7 * span(s, 1.3, 1.5, 2, 2.4), smile: 0.45 * span(s, 1.25, 1.6, 2.1, 2.5) }) },
  aidan: { move: 'casual', z: 0.25, at: 1.7, dur: 4.3, over: 16, f: aidan, face: (s) => ({ surprise: 0.3 * span(s, 0, 0.2, 0.5, 0.9), shut: 0.25 * span(s, 0.9, 1.3, 2, 2.5), smile: 0.5 * span(s, 0.8, 1.2, 2, 2.5) }) },
  noah: { move: 'macho', lean: 0.55, z: 0.08, at: 1.85, dur: 4.5, f: noah, face: (s) => ({ brow: -0.45 * span(s, 0.3, 0.8, 1.7, 2.2), angry: 0.15 * span(s, 0.3, 0.8, 1.7, 2.2), shut: 0.12 * span(s, 0.8, 1.2, 1.7, 2.2) }) },
  oliver: { move: 'normal', flip: true, z: 0.36, at: 1.8, dur: 4.4, look: (t) => 1 - 0.55 * span(t, 0.62, 0.82, 0.92, 1.1), f: oliver, face: (s, t) => ({ surprise: 0.5 * span(t, 0.95, 1.1, 1.5, 1.9), smile: 0.65 * span(s, 0.7, 1, 2, 2.5), brow: 0.5 * span(s, 1, 1.3, 1.8, 2.3) }) },
  dylan: { move: 'lavish', arms: 0.66, z: 0.25, at: 1.5, dur: 4.3, f: dylan, face: (s) => ({ shut: 0.2 * span(s, 0.5, 1, 1.9, 2.4), smile: 0.2 * span(s, 0.9, 1.4, 1.9, 2.4) }) },
  connor: { move: 'brisk', brake: 0.3, z: 0.36, at: 1.95, dur: 4.5, f: connor, face: (s) => ({ shut: 0.85 * span(s, 0.45, 0.62, 0.78, 0.95), smile: 0.7 * span(s, 1.2, 1.6, 2, 2.5), brow: 0.4 * span(s, 1.5, 1.8, 2.1, 2.5) }) },
  ethan: { move: 'sad', z: 0.12, at: 1.75, dur: 4.3, f: ethan, face: (s) => ({ brow: 0.4 * span(s, 1.3, 1.6, 2, 2.4), smile: 0.4 * span(s, 1.3, 1.65, 2, 2.5) }) },
  ian: { move: 'backin', speed: 1.4, z: 0.36, at: 2.1, dur: 4.4, f: ian, face: (s) => ({ brow: -0.5 * span(s, 0.2, 0.6, 1.5, 2), angry: 0.25 * span(s, 0.2, 0.6, 1.4, 1.9), smile: 0.3 * span(s, 1.2, 1.5, 1.8, 2.2) }) },
  alfie: { move: 'quick', z: 0.36, at: 1.35, dur: 4.1, f: alfie, face: (s) => ({ jaw: 0.28 * span(s, 0.45, 0.6, 0.8, 0.95), surprise: 0.2 * span(s, 0.45, 0.6, 0.8, 0.95), brow: 0.5 * span(s, 1.2, 1.5, 2, 2.5), smile: 0.55 * span(s, 1.2, 1.5, 2.1, 2.6) }) },
  aidanw: { move: 'careful', z: 0.25, at: 1.75, dur: 4.2, f: aidanw, face: (s) => ({ brow: 0.5 * span(s, 0.4, 0.8, 1.6, 2.1), sad: 0.25 * span(s, 0.4, 0.8, 1.6, 2.1), smile: 0.5 * span(s, 0.5, 0.9, 1.7, 2.2) }) },
  ben: { move: 'shy', z: 0.1, at: 1.8, dur: 4.5, lead: { at: 0.45, s: 0.8, deg: 45 }, f: ben, face: (s) => ({ shut: 0.3 * span(s, 0.6, 1, 1.5, 1.8), jaw: 0.5 * span(s, 1.5, 1.65, 1.9, 2.2), smile: 0.4 * span(s, 0.7, 1.1, 1.6, 2), brow: 0.55 * span(s, 0.5, 1, 1.5, 1.8) }) },
  joe: { move: 'stepup', speed: 1.5, z: 0.36, at: 2.15, dur: 4.5, f: joe, face: (s) => ({ shut: 0.5 * span(s, 0.6, 1, 1.25, 1.6), smile: 0.5 * span(s, 0.2, 0.6, 1.9, 2.3) }) },
};
