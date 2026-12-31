// EVERYONE'S EMOTES (group A): MIDDLE FINGER, THE GRIDDY, BACKFLIP and SIX SEVEN, for every character (js/emotes.js hands
// each its turn: finger(em, t) ...). Made again on 31 December 2026 to move like people do (the owner: "look better and more human like ... arms should
// move normally and not distort at all"):
//   - his feet stay where he's stood, his legs worked back from them (moves.js plant), so nothing slides or floats
//   - an arm is a real one: how far the shoulder's forward and out, how far the elbow bends, and that's all (armAt): it can't fold a way an arm doesn't
//   - nothing moves all at once: the hips go first, then the chest, the shoulder, the elbow, the wrist, the fingers, each a few hundredths of a second
//     behind the last, and what's thrown up goes a little past and settles (spring)
//   - what he was doing stood there (breathing, his weight) carries on underneath
// MIDDLE FINGER (3.4s): a look to the side; his right hand up, BLEEP; his left, BLEEP; both pushed at you, BLEEP; both held up wide, chin up, BLEEP.
// THE GRIDDY (6.5s): the dance itself, step by step, off the real one: griddy.js.
// BACKFLIP (2.6s): a real one, recorded: below.
// SIX SEVEN (4.0s): palms up, weighing it up (six on the right, seven on the left), his weight, shoulders and head going with it.
import * as THREE from 'three';
import * as K from './common.js';
import { stood, plant, play } from './moves.js';
import { FLIP } from './flipdata.js';
export { griddy2 as griddy } from './griddy.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), TAU = Math.PI * 2, DEG = Math.PI / 180, { sin, cos, exp, max, min } = Math;
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d)), lerp = (a, b, k) => a + (b - a) * k;
const SIDES = [['L', 1], ['R', -1]], _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), _l = new THREE.Vector3(), _p = new THREE.Vector3();
// thrown somewhere and settling there: 0 before t0, a little past 1, then 1 (how quick: w; how much it's held back: z, 1 none past)
const spring = (t, t0, w = 17, z = 0.62) => { const x = t - t0; if (x <= 0) return 0; const d = w * Math.sqrt(1 - z * z); return 1 - exp(-z * w * x) * (cos(d * x) + (z * w / d) * sin(d * x)); };
// turned from how he already is: forward, about his own spine (to his left), over to his left, degrees
const turnBy = (q, fwd, yaw, side) => q.multiply(_q.setFromAxisAngle(Y, yaw * DEG)).multiply(_q.setFromAxisAngle(X, fwd * DEG)).multiply(_q.setFromAxisAngle(Z, -side * DEG));
// ---- AN ARM: the upper arm f forward of hanging and o out from his side, the elbow bent e (degrees), the forearm folding up to the front, `inn` in across him.
// Leaves which way each half points in _u and _l and aims them
function armAt(em, S, sx, f, o, e, inn) {
  f *= DEG; o *= DEG; e = max(4, e) * DEG; _u.set(sx * sin(o), -cos(o) * cos(f), cos(o) * sin(f)); _p.set(-sx * inn, 0.25, 1); _p.addScaledVector(_u, -_p.dot(_u)).normalize(); _l.copy(_u).multiplyScalar(cos(e)).addScaledVector(_p, sin(e));
  const r = em.c.rag; r.aim('uArm' + S, _u.x, _u.y, _u.z); r.aim('lArm' + S, _l.x, _l.y, _l.z); return _l;
}
// ---- HIS HANDS: each finger's curl part way from one shape to another; which way the fingers point and the back of the hand faces
const REST = { thumb: 0.3, index: 0.26, middle: 0.32, ring: 0.36, pinky: 0.4 }, HOOK = { thumb: 0.35, index: 0.5, middle: 0.52, ring: 0.54, pinky: 0.56 }, SPLAY = { thumb: 0.1, index: 0.1, middle: 0.09, ring: 0.12, pinky: 0.16 }, FIST = { thumb: 1, index: 1, middle: 1, ring: 1, pinky: 1 }, SCOOP = { thumb: 0.12, index: 0.14, middle: 0.2, ring: 0.26, pinky: 0.3 };
const _hand = { L: {}, R: {} }, _al = { L: [0, 0, 0], R: [0, 0, 0] }, _bk = { L: [0, 0, 0], R: [0, 0, 0] }, put3 = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; return a; };
function shape(S, a, b, k) { const o = _hand[S]; k = max(0, min(1, k)); for (const d in REST) o[d] = a[d] + (b[d] - a[d]) * k; return o; }
const _feet = { L: { x: 0, z: 0, up: 0, th: 0, yaw: null, air: 0, knee: null }, R: { x: 0, z: 0, up: 0, th: 0, yaw: null, air: 0, knee: null }, sway: 0, bob: 0, shift: 0 };

// ===================================================================== MIDDLE FINGER
const FINGER_BLEEPS = [0.5, 1.2, 1.86, 2.5];
export function finger(em, t) {
  const r = em.c.rag, P = r.pose, k = em.kH, s = stood(em), out = ramp(t, 3.0, 3.45);
  // both pushed at you (and back), then up wide with his chin up; a last little waggle
  const push = (d) => (spring(t, 1.8 + d, 19, 0.7) - spring(t, 2.06 + d, 13, 0.8)), wide = (d) => spring(t, 2.4 + d, 13, 0.62), wag = sin((t - 2.68) * 17) * bump(t, 2.66, 2.76, 2.92, 3.08);
  // ---- his weight: over on his right leg for the first one, across for the second, into the push, back for the last
  const over = -spring(t, 0.24, 9, 0.8) * (1 - ramp(t, 0.98, 1.3)) * 0.9 + ramp(t, 0.98, 1.32) * (1 - ramp(t, 1.7, 1.9)) * 0.8, lean = push(-0.05), back = wide(-0.06) * (1 - out);
  _feet.sway = 0.026 * k * over * (1 - out); _feet.shift = (0.035 * lean - 0.012 * back) * k; _feet.bob = (-0.012 * Math.abs(over) - 0.02 * lean - 0.004) * k;
  turnBy(P.pelvis, 4 * lean - 1.5 * back, 3 * over, -2.6 * over * (1 - out));
  turnBy(P.chest, 9 * push(-0.02) - 5 * back + 1.5 * sin(t * 2.1), 7 * over * (1 - out) + 2 * wag, 3 * over * (1 - out));
  const look = bump(t, 0.02, 0.2, 0.34, 0.52); turnBy(P.head, 6 * push(0.03) - 9 * back + 2.5 * bump(t, 0.4, 0.5, 0.56, 0.7) + 2.5 * bump(t, 1.12, 1.2, 1.26, 1.4), -30 * look + 4 * over, 7 * (spring(t, 0.42, 10, 0.8) * (1 - ramp(t, 1.05, 1.35)) - spring(t, 1.14, 10, 0.8) * (1 - ramp(t, 1.7, 1.9))) + 8 * back);
  const bob = plant(em, s, _feet);
  // ---- each arm: the shoulder lifts it, the elbow folds after, the wrist flicks over last and the finger comes up with it
  // (and down the way they came: the upper arm drops, the elbow opens after it, the fist lets go on the way. Left to the emote's own fade they folded in through the chest)
  for (const [S, sx] of SIDES) { const t0 = S === 'R' ? 0.3 : 1.0, z = S === 'R' ? 3.0 : 3.05, dn = 1 - ramp(t, z, z + 0.42), de = 1 - ramp(t, z + 0.03, z + 0.5), df = 1 - ramp(t, z + 0.02, z + 0.26);
    const sh = spring(t, t0, 15, 0.72) * dn, el = spring(t, t0 + 0.045, 17, 0.66) * de, wr = spring(t, t0 + 0.11, 21, 0.5) * de, fi = ramp(t, t0 + 0.13, t0 + 0.2) * df, pu = push(0.02), pe = push(0.05), wd = wide(S === 'R' ? 0 : 0.05) * dn, we = wide(S === 'R' ? 0.04 : 0.09) * de, idle = 1.6 * sin(t * 3.1 + sx) * sh;
    const l = armAt(em, S, sx, 6 + sh * 26 + pu * 34 + wd * 15 + idle, 9 + sh * 5 + wd * 25 - pu * 4, 10 + el * 118 - pe * 48 - we * 6 + 1.4 * sin(t * 3.7) * sh, lerp(0.12, -0.06, sh) - 0.12 * wd);
    // (the hand: hung by his leg, the back of it out; up, the back of it to you, thrown back as it arrives, then stood straight up)
    const flick = (wr - el) * 0.9 - 0.12 * sh + 0.05 * push(0.09) * -1, tw = max(0, min(1, el)); put3(_al[S], l.x + sx * (0.1 * wag * sh - 0.05 * sh), l.y, l.z + flick * 0.8); put3(_bk[S], sx * (1 - tw) + 0.12 * sx * tw, 0.05, tw);
    const h = shape(S, REST, FIST, ramp(t, t0 + 0.02, t0 + 0.12) * df); h.middle = lerp(h.middle, 0, fi); }
  K.face(em, { brow: 0.35 * ramp(t, 0.4, 0.55) + 0.4 * back, jaw: 0.35 * min(1, max(0, push(0))) + 0.12 * back, smile: 0.5 * ramp(t, 0.55, 0.9), blink: 0.3 * bump(t, 0.02, 0.08, 0.12, 0.2) });
  FINGER_BLEEPS.forEach((at, i) => em.at(t, at, 'bleep' + i, () => em.say('', null, 'bleep')));
  return { hand: _hand, along: _al, back: _bk, bob };
}

// ===================================================================== BACKFLIP
// a real one, recorded (flipdata.js, tools/anim/flip.py): up on his toes with his arms swinging out and behind, down into the dip, arms through and up as his
// legs drive, off the floor under gravity (0.6 s, his weight up about half a metre), tucked, his hands to his shins, opened out for the floor, down on the balls of
// his feet into a deep bend, and up. Then his arms go up and out to the sides, the forearms a moment behind. In leg lengths, so everyone clears the floor by as
// much of themselves, and takes off and lands on the two spots he was stood on.
const BF = { L: {}, R: {}, o0: null, o1: null }, _pm = new THREE.Vector3(), _bm = new THREE.Vector3(), _kn = { L: new THREE.Vector3(), R: new THREE.Vector3() };
export function backflip(em, t) {
  const r = em.c.rag, P = r.pose, s = stood(em), D = play(FLIP, t), OFF = FLIP.off, ON = FLIP.on, air = t > OFF && t < ON, pa = r.parts.pelvis.def.a, leg = s.leg;
  const o0 = BF.o0 || (BF.o0 = play(FLIP, OFF, {})), o1 = BF.o1 || (BF.o1 = play(FLIP, ON, {})), k0 = 1 - ramp(t, OFF, OFF + 0.2), k1 = ramp(t, ON - 0.22, ON);
  P.pelvis.copy(D.pelvis); P.chest.copy(D.chest); P.head.copy(D.head);
  // his hips: the middle of the two hip joints goes where the recorded one does
  _bm.copy(s.G.leg.L.hip).add(s.G.leg.R.hip).multiplyScalar(0.5).sub(pa); _pm.copy(_bm).applyQuaternion(P.pelvis);
  const o = BF; o.sway = D.hip.x * leg + _bm.x - _pm.x; o.bob = D.hip.y * leg + _bm.y - _pm.y; o.shift = D.hip.z * leg + _bm.z - _pm.z;
  for (const [S] of SIDES) { const F = o[S], L = s.G.leg[S], a = D['a' + S], th = D['th' + S]; F.yaw = null; F.x = F.z = 0; F.up = 0; F.knee = _kn[S].copy(D['k' + S]);
    F.th = air ? th : t >= ON ? max(0, th + TAU) : max(0, th);
    if (!air) { F.air = 0; continue; }
    // (in the air: the recorded path, led from where this foot really left the floor and to where it's really coming down)
    const e = (t0, D0, d) => { const h = max(0, t0 < 1 ? D0['th' + S] : D0['th' + S] + TAU), f = L.foot; _w.set(0, f.A0 * (cos(h) - 1) + f.ball * sin(h), f.ball + f.A0 * sin(h) - f.ball * cos(h)); return d === 0 ? -D0['a' + S].x * leg : d === 1 ? _w.y - D0['a' + S].y * leg : _w.z - D0['a' + S].z * leg; };
    F.air = 1; F.ax = s[S].x + a.x * leg + e(0, o0, 0) * k0 + e(1, o1, 0) * k1; F.ay = L.sole + L.foot.A0 + a.y * leg + e(0, o0, 1) * k0 + e(1, o1, 1) * k1; F.az = s[S].z + a.z * leg + e(0, o0, 2) * k0 + e(1, o1, 2) * k1; }
  const bob = plant(em, s, o);
  // ---- his arms: as recorded, his hands on his shins in the tuck; then up and out, a moment's lag in the forearm
  const up = ramp(t, 1.72, 2.1), upL = ramp(t, 1.79, 2.18), A = (k, out, z) => { const a = (12 + 134 * k) * DEG; return out.set(sin(a), -cos(a), z); };
  for (const [S, sx] of SIDES) { const u = D['u' + S], l = D['l' + S];
    if (up > 0) { A(up, _v, 0.12 * sin(Math.PI * up)); _v.x *= sx; u.normalize().lerp(_v, ramp(t, 1.7, 1.86)); }
    if (upL > 0) { A(upL * 1.04 - 0.02, _v, 0.2 + 0.1 * sin(Math.PI * upL)); _v.x *= sx * 0.92; l.normalize().lerp(_v, ramp(t, 1.72, 1.9)); }
    r.aim('uArm' + S, u.x, u.y, u.z); r.aim('lArm' + S, l.x, l.y, l.z); }
  const grab = bump(t, OFF + 0.16, OFF + 0.27, ON - 0.24, ON - 0.12);
  if (grab > 0.01 && !em.warm) for (const [S] of SIDES) { const B = r.parts['lLeg' + S].def, shin = _w.copy(B.a).lerp(B.b, 0.28).add(_v.set(0, 0, 0.055 * em.kH)); K.reach(em, S, K.onPart(em, 'lLeg' + S, shin, bob, _v), 0.07, grab * 0.85, [0.6, 0.2], bob); }
  if (up > 0) P.chest.multiply(_q.setFromAxisAngle(X, -0.1 * up)), P.head.multiply(_q.setFromAxisAngle(X, -0.16 * ramp(t, 1.8, 2.15)));
  K.face(em, { jaw: 0.3 * bump(t, ON, ON + 0.06, 1.5, 1.7) + 0.45 * ramp(t, 1.9, 2.1), brow: 0.6 * ramp(t, 1.9, 2.1) + 0.4 * bump(t, OFF - 0.2, OFF - 0.08, OFF, OFF + 0.1), blink: 0.8 * grab });
  em.at(t, OFF - 0.04, 'go', () => em.say('', null, 'whoosh')); em.at(t, ON, 'land', () => em.say('', null, 'stomp'));
  // (his hands: open as he swings, hooked on his shins, spread for the floor. The backs of them outwards, or up when an arm's straight out to the side)
  const hook = bump(t, OFF + 0.1, OFF + 0.24, ON - 0.24, ON - 0.1), sp = max(bump(t, ON - 0.12, ON, ON + 0.2, ON + 0.45), 0.7 * ramp(t, 1.8, 2.15));
  for (const [S, sx] of SIDES) { shape(S, REST, hook > sp ? HOOK : SPLAY, max(hook, sp)); const u = Math.abs(D['l' + S].x) / (D['l' + S].length() || 1), q = u * u; _v.set(0, 1, 0).applyQuaternion(P.chest).multiplyScalar(q); put3(_bk[S], sx * (1 - q) + _v.x, _v.y, _v.z + 0.001); }
  return { hand: _hand, back: _bk, bob, full: true };
}

// ===================================================================== SIX SEVEN
// a hand up as the other goes down, a bit over two and a half a second. All of it's one swing, told later and later down the chain
const SIX = { f: 1.32, t0: 0.32 }, AMP = [1, 0.86, 1.08, 0.92, 1.1, 0.9];      // (no two the same size)
export function sixseven(em, t) {
  const r = em.c.rag, P = r.pose, k = em.kH, s = stood(em), { f, t0 } = SIX, on = (x) => ramp(x, 0.2, 0.55);
  const w = (d) => { const x = t - d, c = max(0, (x - t0) * f), i = Math.floor(c), a = lerp(AMP[i % 6], AMP[(i + 1) % 6], ss(c - i)); return sin(TAU * f * (x - t0)) * a * on(x); }, dip = (d) => (0.5 - 0.5 * cos(2 * TAU * f * (t - d - t0))) * on(t - d);      // (w: + his right hand up; dip: once each beat)
  // ---- his weight goes over to the hand that's down, knees giving a little on each; his chest tips the other way, his head after it
  _feet.sway = 0.018 * k * w(0); _feet.shift = 0; _feet.bob = (-0.012 - 0.02 * dip(0.04)) * k * on(t + 0.1);
  turnBy(P.pelvis, 1, -2.5 * w(0.02), 2.2 * w(0.01)); turnBy(P.chest, 2 * on(t) + 1.6 * dip(0.06), -4 * w(0.05), 4.2 * w(0.05)); turnBy(P.head, 1 + 3 * dip(0.1), -6 * w(0.11), 5.5 * w(0.12));
  const bob = plant(em, s, _feet), up = (d) => spring(t, 0.06 + d, 13, 0.75);
  for (const [S, sx] of SIDES) { const h = S === 'R' ? 1 : -1, a = h * w(0.03), b = h * w(0.07), c = h * w(0.13);
    // (the elbow stays by his side: it comes forward and out a touch as the hand lifts, and the forearm does the rest)
    const l = armAt(em, S, sx, 5 + 3 * up(0) + 7 * a, 9 + 7 * up(0) + 2.5 * a, 10 + 74 * up(0.04) + 19 * b, lerp(0.1, -0.24, up(0.04)));
    // (the hand's a little late: it hangs back as the forearm lifts, and floats as it drops. The palm's up and a little in, as far as a forearm turns:
    // asked for flat, Tommy's elbow swung up in front of his chest to give it (js/joints.js))
    const g = min(1, up(0.08)), late = (c - b) * 0.55; put3(_al[S], l.x, l.y + late + 0.06 * g, l.z); put3(_bk[S], sx * (1 - 0.5 * g), -g, 0.1 * (1 - g)); shape(S, REST, SCOOP, g); _hand[S].thumb = lerp(_hand[S].thumb, 0.02, 0.5 * g * (0.5 + 0.5 * c)); }
  K.face(em, { brow: 0.35 * on(t) + 0.15 * dip(0.08), jaw: 0.3 * Math.pow(dip(0.02), 3), smile: 0.4 * on(t) });
  const beat = Math.floor(f * (t - t0) * 2 + 0.5);
  if (t > t0 + 0.1 && t < 3.75 && beat !== em.lastBeat) { em.lastBeat = beat; const seven = beat % 2 === 0, S = seven ? 'L' : 'R'; em.say(seven ? '7' : '6', r.tip('lArm' + S, new THREE.Vector3())); }
  return { hand: _hand, along: _al, back: _bk, bob };
}
