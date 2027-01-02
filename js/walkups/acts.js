// WHAT EACH OF THE SIXTEEN DOES AS THEY'RE PICKED (js/walkups.js plays them; docs/walkups.md says who does what and how to change one).
//   move: whose turn (js/walkups/moves.js), flip: the other way round, turn: how long till they're facing you (0.6 s), cut: which seconds of the recording; z, x: how far back and to the side they start (metres)
//   lead: when the eyes go (at), how quickly (s) and how far over the shoulder (deg); arms: how much of the recorded arms' swing
// The owner, of the first go (4.4 s): "should be quicker". So: one idea each, 2.5 s in all. The hand's on its way while they're still turning, and drops as their weight settles.
//   at: when they start to do their own thing, dur: all of it, f(em, H, s, n): the thing, s seconds in, n long (H: js/idles/kit.js), face(s, t): what their face does
import * as THREE from 'three';
import * as K from '../idles/kit.js';
const { ramp, span, go, both, front, onBody, onHead, mouth, at, wide, v3, lerp, curls, SIDES, FIST, POINT, OPEN, LOOSE, CUP, PINCH, ONTO, PALM, INDEX } = K, NIP = [0, -0.02, -0.125], { THUMB } = K, FLAT = { thumb: 0.1, index: 0.05, middle: 0.05, ring: 0.06, pinky: 0.08 }, _q = new THREE.Quaternion();
const lerp3 = (a, b, k) => [0, 1, 2].map(i => lerp(a[i], b[i], k));
const nod = (em, part, p, y = 0, r = 0) => em.c.rag.pose[part].premultiply(_q.setFromEuler(new THREE.Euler(p, y, r, 'YXZ')));
// how much of the hands is this (the rest is how they hang): in as it starts, out as it ends
const hands = (s, n) => ({ hw: span(s, 0, 0.22, n - 0.24, n) }), beat = (s, a, b) => Math.sin(Math.PI * ramp(s, a, b));

// how much of their thing there is: up (by 0.8 s from the start), held, and let go of
const UP = 0.46, LET = 0.6, held = (s, n, a = 0, z = 0) => span(s, a, a + UP, n - LET - z, n - 0.05 - z);

// RONNIE: caught at it: the last of it wiped off his mouth, and a grin
function ronnie(em, H, s, n) {
  const on = ramp(s, 0, 0.42) * (1 - ramp(s, 1.0, 1.6)), wp = ramp(s, 0.42, 0.98), c = span(s, 0.95, 1.35, n - 0.6, n - 0.05);
  nod(em, 'chest', -0.05 * c); nod(em, 'head', 0.07 * on - 0.09 * c, 0.1 * on * (1 - 2 * wp), 0.06 * c);
  go(em, H, 'R', on, mouth(em, 0.014, 0.016, v3()).add(at(em, lerp(0.045, -0.05, wp), 0, 0).sub(at(em, 0, 0, 0))), [0, -0.02, -0.105], [0.68, 0.7, -0.2], [-0.25, 0.3, 0.9], [-0.45, -1, 0.2], CUP); return hands(s, n);
}
// TOMMY: weighs you up, a hand to his chin, and a nod: you'll do
function tommy(em, H, s, n) {
  const on = held(s, n), ok = beat(s, 0.8, 1.3), th = span(s, 0.15, 0.5, 0.75, 1.05);
  nod(em, 'chest', -0.02 * on, -0.05 * th); nod(em, 'head', 0.03 * on + 0.15 * ok, -0.12 * th, 0.09 * th);
  go(em, H, 'R', on, mouth(em, 0.016, 0.014, v3()).add(at(em, 0.012, -0.018, 0).sub(at(em, 0, 0, 0))), [0, -0.015, -0.15], [0.6, 0.76, -0.25], [-0.3, 0.3, 0.9], [-0.55, -1, 0.1], { thumb: 0.1, index: 0.16, middle: 0.5, ring: 0.64, pinky: 0.72 }); return hands(s, n);
}
// CHLOE: a finger under her own eye, and then it's at you: she's watching what you eat
// (one finger, and from the side: two of them with the back of her hand to you is something else)
function chloe(em, H, s, n) {
  const on = held(s, n), you = ramp(s, 0.68, 1.02), lean = span(s, 0.7, 1.05, n - 0.65, n - 0.05), p = onHead(em, -0.052, -0.012, 0.1, v3()).lerp(at(em, -0.15, 1.33, 0.48), you);
  nod(em, 'chest', 0.05 * lean, 0.1 * lean); nod(em, 'head', 0.07 * lean, -0.08 * lean, 0.06 * span(s, 0.2, 0.45, 0.65, 0.9) - 0.05 * lean);
  go(em, H, 'R', on, p, INDEX('R'), [lerp(0.62, 0.06, you), lerp(0.68, 0.34, you), lerp(-0.4, 1, you)], [lerp(-0.45, 0.05, you), lerp(0.75, 1, you), lerp(0.5, 0, you)], [lerp(-0.45, -0.85, you), -1, lerp(0.35, 0.1, you)], POINT); return hands(s, n);
}
// LEWIS: jumps round, lands it, both fists pulled in: come on!
function lewis(em, H, s, n) {
  const on = held(s, n), hit = Math.pow(ramp(s, 0.42, 0.62), 1.4), up = span(s, 0.66, 0.95, n - 0.65, n - 0.1), k = hit - 0.12 * ramp(s, 0.62, 0.95);
  nod(em, 'chest', -0.05 * on * (1 - hit) + 0.09 * hit * on - 0.13 * up); nod(em, 'head', -0.04 * on + 0.11 * hit * on - 0.17 * up);
  both(em, H, on, [0.23, 1.36 - 0.13 * k, 0.34 - 0.05 * k], PALM, [-0.2, 0.85 - 0.1 * k, 0.5], [0.55, 0.45, 0.7], [1, -0.7, -0.35], FIST); return hands(s, n);
}
// HARRY: sees to his cuff, eyes on you the whole time, one eyebrow
function harry(em, H, s, n) {
  const on = held(s, n), r = held(s, n, 0.06, 0.04), tug = beat(s, 0.62, 1.05), ch = span(s, 0.6, 0.95, n - 0.6, n - 0.05), w = front(em, 0.055, 0.27, 0.12);
  nod(em, 'chest', -0.05 * ch, -0.05 * ch); nod(em, 'head', -0.03 * ch, -0.07 * ch, 0.08 * ch);
  go(em, H, 'L', on, w, [0, 0, 0.0], [-0.94, 0.12, 0.3], [0.1, 0.5, 0.86], [0.9, -0.6, 0], ONTO);
  go(em, H, 'R', r, front(em, 0.1 + 0.03 * tug, 0.262, 0.16), NIP, [0.9, -0.12, -0.38], [0.2, 0.75, 0.62], [-0.9, -0.55, 0.1], PINCH); return hands(s, n);
}
// AIDAN O: goes round a bit too far, and a hand up as he comes back: he's fine. He's fine
function aidan(em, H, s, n) {
  const on = held(s, n), pat = beat(s, 0.55, 0.85) + beat(s, 0.88, 1.18), n2 = beat(s, 0.7, 1.15);
  nod(em, 'chest', 0.03 * on); nod(em, 'head', 0.1 * n2 * on, 0, 0.05 * span(s, 0.5, 0.9, n - 0.65, n - 0.1));
  go(em, H, 'R', on, at(em, -0.2, 1.27, 0.38 + 0.035 * pat), PALM, [0.08, 1, 0.12], [0.1, 0.1, -1], [-0.7, -1, 0], OPEN); return hands(s, n);
}
// NOAH: round, and his arms folded. That's it. That's the line-up
function noah(em, H, s, n) {
  const l = held(s, n, 0, 0), r = held(s, n, 0.05, 0.05), up = span(s, 0.55, 0.85, n - 0.7, n - 0.15);
  nod(em, 'chest', -0.05 * l); nod(em, 'head', -0.1 * up, 0, 0.03 * up);
  go(em, H, 'L', l, front(em, -0.1, 0.33, 0.035), [0, -0.012, -0.08], [-0.97, 0.1, -0.12], [0.05, 0.25, 1], [0.9, -0.8, 0.1], ONTO);
  go(em, H, 'R', r, front(em, 0.13, 0.375, 0.085), [0, -0.012, -0.08], [0.96, 0.05, -0.22], [0.2, 0.25, 0.95], [-0.9, -0.8, 0.1], ONTO); return hands(s, n);
}
// OLIVER: his two hands are the clapperboard, and it claps: we're rolling
function oliver(em, H, s, n) {
  const on = held(s, n), shut = Math.pow(ramp(s, 0.5, 0.68), 1.5), c = at(em, 0.02, 1.16, 0.34), bump = beat(s, 0.62, 0.84), up = v3().copy(c).add(at(em, 0, lerp(0.2, 0.014, shut), 0).sub(at(em, 0, 0, 0)));
  nod(em, 'chest', 0.03 * on); nod(em, 'head', 0.09 * bump, 0, 0.06 * span(s, 0.75, 1.05, n - 0.65, n - 0.1));
  go(em, H, 'L', on, v3().copy(c).add(at(em, 0, -0.012 * bump, 0).sub(at(em, 0, 0, 0))), PALM, [-0.75, 0.05, 0.66], [0.05, -1, 0.02], [0.9, -0.7, 0], FLAT);
  go(em, H, 'R', on, up, PALM, [0.75, lerp(0.35, 0, shut), 0.66], [-0.1, 1, lerp(-0.3, 0, shut)], [-0.9, -0.5, 0], FLAT); return hands(s, n);
}
// DYLAN: chin up, and a thumb at himself: that's who you want. The front man
function dylan(em, H, s, n) {
  const on = held(s, n), up = span(s, 0.25, 0.65, n - 0.65, n - 0.1), tap = beat(s, 0.52, 0.76) + beat(s, 0.78, 1.02);
  nod(em, 'chest', -0.07 * up); nod(em, 'head', -0.1 * up + 0.05 * tap, 0.05 * up, 0.06 * up);
  go(em, H, 'L', on, front(em, 0.14, 0.36, 0.125 - 0.025 * tap), [0, 0, -0.03], [-0.62, 0.5, 0.58], [0.4, 0.6, -0.68], [1, -0.8, 0], THUMB); return hands(s, n);
}
// CONNOR: kisses his fingers, and it's for you
function connor(em, H, s, n) {
  const on = held(s, n), you = ramp(s, 0.58, 0.95), k = beat(s, 0.3, 0.75), up = span(s, 0.65, 1, n - 0.65, n - 0.1);
  nod(em, 'chest', 0.03 * k - 0.04 * up, 0.06 * up); nod(em, 'head', 0.08 * k - 0.07 * up, -0.05 * up, 0.05 * up);
  go(em, H, 'R', on, mouth(em, 0.024, 0.014, v3()).lerp(at(em, -0.27, 1.36, 0.46), you), lerp3(NIP, PALM, you), [lerp(0.35, -0.12, you), lerp(0.8, 0.5, you), lerp(-0.5, 0.8, you)], [lerp(-0.25, -0.3, you), lerp(0.5, -0.9, you), lerp(0.8, 0.5, you)], [-0.5, -1, 0.15], curls(PINCH, LOOSE, you)); return hands(s, n);
}
// ETHAN: crumbs, on his shoulder. Flicked off
function ethan(em, H, s, n) {
  const on = held(s, n), fl = beat(s, 0.55, 0.8) + beat(s, 0.84, 1.09), look = span(s, 0.15, 0.45, 0.85, 1.15), y = span(s, 0.95, 1.25, n - 0.6, n - 0.05);
  nod(em, 'chest', -0.04 * y, 0.05 * look); nod(em, 'head', 0.14 * look - 0.06 * y, 0.5 * look, -0.05 * look + 0.05 * y);
  go(em, H, 'R', on, onBody(em, 'chest', wide(em) - 0.035 + 0.1 * fl, 0.21 - 0.02 * fl, 0.065 + 0.02 * fl, v3()), [0, -0.02, -0.11], [0.82, 0.42, -0.25], [-0.1, 0.55, 0.8], [-0.35, -0.9, 0.5], ONTO); return hands(s, n);
}
// IAN: round, and a hand out: come on then
function ian(em, H, s, n) {
  const on = held(s, n), c = beat(s, 0.48, 0.78) + beat(s, 0.82, 1.12), j = span(s, 0.2, 0.5, n - 0.6, n - 0.05);
  nod(em, 'chest', 0.05 * j, 0.1 * j); nod(em, 'head', 0.06 * j - 0.08 * c * on, -0.1 * j, -0.05 * j);
  go(em, H, 'R', on, at(em, -0.15, 1.1 + 0.02 * c, 0.42 - 0.03 * c), PALM, [0.14, 0.22 + 0.3 * c, 1], [-0.1, -1, 0.2 + 0.3 * c], [-0.8, -0.9, -0.2], curls(LOOSE, { thumb: 0.15, index: 0.62, middle: 0.66, ring: 0.7, pinky: 0.72 }, c)); return hands(s, n);
}
// ALFIE: his knuckles polished on his chest. No bother
function alfie(em, H, s, n) {
  const on = held(s, n), rub = Math.sin(Math.PI * 2 * ramp(s, 0.48, 1.2)), c = span(s, 0.4, 0.8, n - 0.6, n - 0.05);
  nod(em, 'chest', -0.05 * c); nod(em, 'head', -0.07 * c, 0.09 * c, 0.08 * c);
  go(em, H, 'R', on, front(em, 0.06 + 0.035 * rub, 0.4, 0.05), [0, -0.02, -0.07], [0.95, 0.22, -0.05], [0, 0.1, 0.85], [-0.8, -0.9, 0.15], FIST); return hands(s, n);
}
// AIDAN W: two thumbs up, more hope than anything: could be our year
function aidanw(em, H, s, n) {
  const on = held(s, n), p = beat(s, 0.5, 0.8), w = span(s, 0.35, 0.7, n - 0.65, n - 0.05);
  nod(em, 'chest', 0.03 * w); nod(em, 'head', 0.05 * w + 0.07 * beat(s, 0.7, 1.1), 0, -0.1 * w);
  both(em, H, on, [0.19, 1.22 + 0.03 * p, 0.37], PALM, [-0.45, 0.05, 0.9], [0.88, 0, 0.45], [0.9, -1, 0], THUMB); return hands(s, n);
}
// BEN: hands on his hips and everything held in... and it all goes
function ben(em, H, s, n) {
  const on = span(s, 0, UP, 1.15, 1.7), big = span(s, 0.3, 0.7, 1.05, 1.3), so = span(s, 1.05, 1.32, 1.4, n - 0.05);      // (in: his chest up and out, his chin in. Out: all of it goes at once)
  nod(em, 'pelvis', -0.05 * big); nod(em, 'chest', -0.17 * big + 0.24 * so); nod(em, 'head', 0.13 * big + 0.1 * so, 0, 0.05 * so);
  for (const [S, q] of SIDES) go(em, H, S, on, onBody(em, 'pelvis', q * (wide(em) + 0.005), 0.12, 0.03, v3()), PALM, [-q * 0.42, -0.42, 0.8], [q * 0.88, 0.1, 0.45], [q, 0.05, -0.55], ONTO); return hands(s, n);
}
// JOE: heels together, and a bow: how can he help?
function joe(em, H, s, n) {
  const on = held(s, n), bow = span(s, 0.3, 0.75, 0.95, 1.45);
  nod(em, 'pelvis', 0.24 * bow); nod(em, 'chest', 0.58 * bow); nod(em, 'head', 0.66 * bow);
  go(em, H, 'R', on, front(em, 0.05, 0.2, 0.035), PALM, [0.97, 0.1, 0.05], [0.05, 0.1, 1], [-1, -0.45, -0.1], ONTO); return hands(s, n);
}

const mid = (s, a, b, c, d) => span(s, a, b, c, d), all = { at: 0.34, dur: 2.5, z: 0.3 };
export const ACTS = {
  ronnie: { ...all, move: 'cool', dur: 2.4, f: ronnie, face: (s) => ({ smile: 0.65 * mid(s, 0.85, 1.2, 1.7, 2.1), brow: 0.35 * mid(s, 0.9, 1.1, 1.4, 1.8) }) },
  tommy: { ...all, move: 'smart', f: tommy, face: (s) => ({ shut: 0.22 * mid(s, 0.25, 0.5, 0.75, 1), brow: -0.25 * mid(s, 0.2, 0.45, 0.7, 0.9) + 0.35 * mid(s, 0.8, 1, 1.4, 1.8), angry: 0, smile: 0.45 * mid(s, 0.8, 1.1, 1.5, 1.95) }) },
  chloe: { ...all, move: 'swagger', arms: 0.5, f: chloe, face: (s) => ({ shut: 0.2 * mid(s, 0.5, 0.8, 1.3, 1.7), brow: -0.3 * mid(s, 0.3, 0.5, 0.8, 1) + 0.4 * mid(s, 0.9, 1.1, 1.4, 1.8), angry: 0, smile: 0.4 * mid(s, 0.8, 1.1, 1.5, 1.95) }) },
  lewis: { ...all, move: 'jump', turn: 0.5, f: lewis, face: (s) => ({ brow: -0.4 * mid(s, 0.1, 0.4, 0.9, 1.1), angry: 0.2 * mid(s, 0.1, 0.4, 0.8, 1), smile: 0.6 * mid(s, 0.85, 1.1, 1.5, 1.9) }) },
  harry: { ...all, move: 'swivel', turn: 0.66, f: harry, face: (s) => ({ brow: 0.7 * mid(s, 0.7, 0.9, 1.4, 1.8), smile: 0.45 * mid(s, 0.7, 1, 1.5, 1.9) }) },
  aidan: { ...all, move: 'casual', z: 0.25, over: 14, f: aidan, face: (s) => ({ surprise: 0.3 * mid(s, 0, 0.15, 0.4, 0.6), smile: 0.5 * mid(s, 0.5, 0.8, 1.5, 1.9) }) },
  noah: { ...all, move: 'macho', lean: 0.5, z: 0.12, turn: 0.66, f: noah, face: (s) => ({ brow: -0.45 * mid(s, 0.2, 0.5, 1.3, 1.8), angry: 0.15 * mid(s, 0.2, 0.5, 1.3, 1.8), shut: 0.12 * mid(s, 0.5, 0.8, 1.3, 1.8) }) },
  oliver: { ...all, move: 'normal', flip: true, f: oliver, face: (s) => ({ surprise: 0.3 * mid(s, 0.5, 0.62, 0.75, 1), smile: 0.65 * mid(s, 0.7, 0.95, 1.5, 1.9), brow: 0.5 * mid(s, 0.7, 0.9, 1.3, 1.7) }) },
  dylan: { ...all, move: 'lavish', arms: 0.55, z: 0.25, f: dylan, face: (s) => ({ shut: 0.2 * mid(s, 0.3, 0.6, 1.4, 1.8), smile: 0.25 * mid(s, 0.5, 0.9, 1.4, 1.9) }) },
  connor: { ...all, move: 'brisk', brake: 0.15, f: connor, face: (s) => ({ smile: 0.7 * mid(s, 0.8, 1.1, 1.5, 1.95), brow: 0.4 * mid(s, 0.9, 1.1, 1.5, 1.9) }) },
  ethan: { ...all, move: 'sad', z: 0.15, f: ethan, face: (s) => ({ brow: 0.4 * mid(s, 0.9, 1.1, 1.5, 1.9), smile: 0.45 * mid(s, 0.9, 1.2, 1.5, 1.95) }) },
  ian: { ...all, move: 'backin', cut: [2.25, 3.66], f: ian, face: (s) => ({ brow: -0.5 * mid(s, 0.1, 0.4, 1.1, 1.5), angry: 0.25 * mid(s, 0.1, 0.4, 1, 1.4), smile: 0.35 * mid(s, 0.9, 1.15, 1.5, 1.9) }) },
  alfie: { ...all, move: 'quick', f: alfie, face: (s) => ({ brow: 0.5 * mid(s, 0.6, 0.85, 1.4, 1.9), smile: 0.55 * mid(s, 0.6, 0.9, 1.5, 1.9) }) },
  aidanw: { ...all, move: 'careful', z: 0.25, f: aidanw, face: (s) => ({ brow: 0.5 * mid(s, 0.3, 0.6, 1.2, 1.7), sad: 0.25 * mid(s, 0.3, 0.6, 1.2, 1.7), smile: 0.55 * mid(s, 0.4, 0.7, 1.4, 1.9) }) },
  ben: { ...all, move: 'shy', z: 0.15, turn: 0.66, lead: { at: 0.1, s: 0.34, deg: 45 }, f: ben, face: (s) => ({ shut: 0.25 * mid(s, 0.35, 0.6, 1, 1.15), jaw: 0.5 * mid(s, 1.05, 1.18, 1.4, 1.7), smile: 0.4 * mid(s, 1.3, 1.5, 1.7, 2.05), brow: 0.55 * mid(s, 0.35, 0.65, 1, 1.2) }) },
  joe: { ...all, move: 'steady', f: joe, face: (s) => ({ shut: 0.5 * mid(s, 0.4, 0.7, 0.9, 1.2), smile: 0.5 * mid(s, 0.1, 0.4, 1.5, 1.9) }) },
};
