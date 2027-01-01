// EVERYONE'S EMOTES (group A): MIDDLE FINGER, THE GRIDDY, BACKFLIP and SIX SEVEN, for every character (js/emotes.js hands
// each its turn: finger(em, t) ...). Any build plays them: his own leg lengths, his feet kept on the floor (common.js
// squat), the goggles round his own eyes.
// MIDDLE FINGER (3.4s): a look round (anyone watching?), both hands snapped up, BLEEP; jabbed at you three times, a BLEEP
// each, leaning in with his eyebrows up; a last little waggle.
// THE GRIDDY (6.5s): the dance, keyed limb by limb (below; Tommy's is made again from the dance itself, griddy.js); his heels tapping the floor on every step.
// BACKFLIP (2.6s): the dip (arms swung back), the drive (arms up, chest and head back), off the floor under gravity,
// tucked (hands on his shins) and over, opened out, landed into a deep bend (stomp), and up: arms in a V.
// SIX SEVEN (4.0s): palms up, weighing it up (six on the right, seven on the left), his shoulders, head and knees going
// with it.
import * as THREE from 'three';
import * as K from './common.js';
import { griddy2 } from './griddy.js';      // (THE GRIDDY made again from the dance itself: whoever's in NEW_GRIDDY has it)

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), TAU = Math.PI * 2;
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const clamp01 = (x) => Math.max(0, Math.min(1, x)), pulse = (t, at, w) => Math.exp(-(((t - at) / w) ** 2)), mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const SIDES = [['L', 1], ['R', -1]], LEGS = ['uLegL', 'lLegL', 'uLegR', 'lLegR'];
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _sq = LEGS.map(() => new THREE.Quaternion());

// ---- his legs
// (their own lengths, hip to knee and knee to ankle: every build's are its own)
function legLen(r) { let L = r._kitLegLen; if (!L) { const U = r.parts.uLegL.def, D = r.parts.lLegL.def; L = [U.a.distanceTo(U.b), D.a.distanceTo(D.b)]; try { r._kitLegLen = L; } catch (e) {} } return L; }
// (both legs: the thigh a forward of straight down, the knee bent b (radians), splayed o)
function legsAB(r, a, b, o) { for (const [S, sx] of SIDES) { r.aim('uLeg' + S, sx * o, -Math.cos(a), Math.sin(a)); r.aim('lLeg' + S, sx * o * 0.6, -Math.cos(a - b), Math.sin(a - b)); } }
// (legs aimed [[thigh, shin] left, [thigh, shin] right]: aimed so, and the hips brought down so the lower foot's on the floor)
function legsOn(r, legs) {
  const [T1, T2] = legLen(r); let reach = 0;
  legs.forEach(([u, l], i) => { const S = i ? 'R' : 'L'; r.aim('uLeg' + S, ...u); r.aim('lLeg' + S, ...l); reach = Math.max(reach, -T1 * u[1] / Math.hypot(...u) - T2 * l[1] / Math.hypot(...l)); });
  return reach - (T1 + T2);
}
// a smooth curve through keyed values ([t, [values]] ...): Catmull-Rom, so a swing carries on through each key, no stops
function curve(keys, t) {
  const n = keys.length; if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const p0 = keys[Math.max(0, i - 1)][1], p1 = keys[i][1], p2 = keys[i + 1][1], p3 = keys[Math.min(n - 1, i + 2)][1], u = (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]), u2 = u * u, u3 = u2 * u;
  return p1.map((v, c) => 0.5 * (2 * v + (p2[c] - p0[c]) * u + (2 * p0[c] - 5 * v + 4 * p2[c] - p3[c]) * u2 + (3 * v - p0[c] - 3 * p2[c] + p3[c]) * u3));
}

// ===================================================================== MIDDLE FINGER
const FINGER_BLEEPS = [0.5, 1.2, 1.86, 2.5];
export function finger(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH;
  const peek = bump(t, 0.0, 0.08, 0.3, 0.42), up = ramp(t, 0.38, 0.56), snap = 0.16 * Math.sin(Math.PI * clamp01((t - 0.5) / 0.26)) * (t > 0.5 ? 1 : 0);
  const jab = pulse(t, 1.22, 0.1) + pulse(t, 1.88, 0.1) * 1.1 + pulse(t, 2.52, 0.12) * 1.3, wag = Math.sin((t - 2.78) * 22) * bump(t, 2.78, 2.86, 3.02, 3.14);
  // his arms: hanging by his sides, then both hands snapped up beside his face (swung up through the front), jabbed out
  // at you on each
  const u = mixv([0.12, -1, 0.06], [0.26, -0.3 + jab * 0.1 + snap * 0.2, 0.75 + jab * 0.32], up), l = mixv([0.1, -1, 0.18], [0.04 + 0.06 * wag, 0.95 + snap, 0.32 + jab * 0.6], up);
  for (const [S, sx] of SIDES) em.standArms(S, sx, u, l);
  // weight on one leg, the other knee in
  const bob = legsOn(r, [[[0.14, -1, 0.05], [0.1, -1, -0.1]], [[-0.05, -1, 0.0], [-0.03, -1, 0.0]]]);
  P.pelvis.setFromAxisAngle(Z, -0.07).multiply(_q.setFromAxisAngle(Y, 0.08));
  // leaning in on each jab; a look round first, head tipped, chin up
  P.chest.setFromAxisAngle(X, 0.05 + jab * 0.16 - snap * 0.1).multiply(_q.setFromAxisAngle(Z, 0.05));
  P.head.setFromAxisAngle(Y, -0.08 + 0.4 * peek * Math.sin(t * 15)).multiply(_q.setFromAxisAngle(X, -0.2 * up + jab * 0.24)).multiply(_q.setFromAxisAngle(Z, 0.14 * up));
  K.face(em, { brow: 0.75 * up, jaw: 0.4 * Math.min(1, jab), blink: 0.25 * peek });
  FINGER_BLEEPS.forEach((at, i) => em.at(t, at, 'bleep' + i, () => em.say('', null, 'bleep')));
  return { hand: up > 0.4 ? { L: 'finger', R: 'finger' } : null, back: { L: [0, 0, 1], R: [0, 0, 1] }, bob };
}

// ===================================================================== THE GRIDDY
// keyed limb by limb from the dance (one 6.15 s loop):
//   0.0-2.5 s  the shuffle: a step every 0.4 s, the right heel strikes at 0.2 s. The standing leg is bent (so the other
//              heel reaches the floor) and springs a little hop every step; the other leg kicks its heel back (knee bent
//              ~80°) then swings through to land HEEL FIRST out in front, leg nearly straight, in line, on the spot. Both
//              arms move TOGETHER: flared out wide (upper arms ~70° out, elbows bent ~90°, fists forward) as the right heel
//              lands, tucked in to the ribs as the left lands. Loose fists. The body leans ~20° forward, the hips sway and
//              twist with the lead leg, the head keeps looking ahead and nods on every hop.
//   2.5-2.9 s  the hunch: a quick dip, knees bent, the chest down to ~45°, head dipping
//   2.9-3.6 s  the goggles: pop upright, both hands up over the eyes in the OK sign (thumb and first finger in a ring round
//              each eye, the other three fingers up and fanned), palms to the face, elbows out wide; the feet keep hopping
//   3.6-6.15 s the shuffle again
// [q, thigh angle forward from straight down, knee bend] (radians); q = 0: this leg's heel strike out in front, 0.5: the
// other's (this one under him, bent so that heel reaches the floor too)
const GRIDDY = [[0, 0.5, 0.06], [0.22, 0.42, 0.1], [0.4, 0.14, 0.5], [0.5, 0.06, 0.72], [0.64, 0.0, 0.46], [0.76, -0.04, 0.42], [0.86, 0.3, 1.4], [0.95, 0.52, 0.55], [1, 0.5, 0.06]];
const griddyLeg = (q) => { let k = 0; while (k < GRIDDY.length - 2 && q > GRIDDY[k + 1][0]) k++; const [q0, a0, b0] = GRIDDY[k], [q1, a1, b1] = GRIDDY[k + 1], u = ss((q - q0) / (q1 - q0)); return [a0 + (a1 - a0) * u, b0 + (b1 - b0) * u]; };
const G_UOUT = [0.95, -0.27, 0.16], G_LOUT = [0.5, -0.12, 0.86], G_UIN = [0.2, -0.95, 0.24], G_LIN = [-0.5, 0.14, 0.86], G_UHUN = [0.28, -0.9, 0.35], G_LHUN = [-0.2, -0.1, 0.97];
const G_UGOG = [0.63, 0.33, 0.7], G_LGOG = [-0.94, 0.3, -0.16];      // (elbows out wide at shoulder height, forearms in across to the cheeks: the OK rings over the eyes)
// (made again for Tommy first, js/emotekit/griddy.js: everyone else keeps this one until the owner's approved his)
const NEW_GRIDDY = new Set(['tommy']);
export function griddy(em, t) {
  if (NEW_GRIDDY.has(em.c.id)) return griddy2(em, t);
  const r = em.c.rag, P = r.pose, kH = em.kH, [T1, T2] = legLen(r);
  const hunch = ramp(t, 2.45, 2.66) * (1 - ramp(t, 2.84, 3.0)), gog = ramp(t, 2.86, 3.04) * (1 - ramp(t, 3.48, 3.68));
  // ---- legs: each its own 0.8 s cycle; the body down onto the lower foot, a little hop off it once a step
  const qR = (((t - 0.2) / 0.8) % 1 + 1) % 1, qL = (qR + 0.5) % 1;
  let lowest = 0;
  for (const [S, sx, q] of [['L', 1, qL], ['R', -1, qR]]) {
    let [a, b] = griddyLeg(q); a = a + (0.5 - a) * hunch * 0.6; b = b + (1.15 - b) * hunch;      // (the hunch: both knees well bent)
    r.aim('uLeg' + S, sx * 0.045, -Math.cos(a), Math.sin(a)); r.aim('lLeg' + S, sx * 0.03, -Math.cos(a - b), Math.sin(a - b));
    lowest = Math.max(lowest, T1 * Math.cos(a) + T2 * Math.cos(a - b));      // (how far down this foot reaches)
  }
  const sp = (((t - 0.2) / 0.4) % 1 + 1) % 1, hop = Math.sin(Math.PI * sp) * 0.022 * kH * (1 - hunch);
  const bob = lowest - (T1 + T2) + hop;
  // ---- arms: together, out wide as the right heel lands, in to the ribs as the left lands
  const o = 0.5 + 0.5 * Math.cos(TAU * qR);
  for (const [S, sx] of SIDES) {
    let u = mixv(G_UIN, G_UOUT, o), l = mixv(G_LIN, G_LOUT, o), ug = G_UGOG, lg = G_LGOG;
    // (the goggles reach for this character's own eyes, whatever their build: the wrist just under and outside each eye)
    if (gog > 0) { const got = em.reachLocal(S, r.parts.head.def.center.clone().add(_v.set(sx * 0.088, -0.07, 0.15).multiplyScalar(kH)), em.armsDownBind(S) ? [sx * 0.55, -1, 0.35] : [sx, -0.5, 0.1]); if (got) [ug, lg] = got.map(v => [v[0] * sx, v[1], v[2]]); }
    u = mixv(u, G_UHUN, hunch); l = mixv(l, G_LHUN, hunch); u = mixv(u, ug, gog); l = mixv(l, lg, gog);
    em.standArms(S, sx, u, l);
  }
  // ---- body: leant forward ~20°, down to ~45° in the hunch, upright for the goggles; hips sway and twist with the lead
  // leg; the head looks ahead, nods on each hop, dips with the hunch and snaps up for the goggles
  const lead = Math.cos(TAU * qR), land = Math.pow(Math.cos(Math.PI * sp), 8), lean = 0.35 + (0.8 - 0.35) * hunch - 0.27 * gog;
  P.pelvis.setFromAxisAngle(Y, -lead * 0.12).multiply(_q.setFromAxisAngle(Z, lead * 0.06));
  P.chest.setFromAxisAngle(X, lean).multiply(_q.setFromAxisAngle(Y, lead * 0.1));
  P.head.setFromAxisAngle(X, 0.06 + land * 0.1 * (1 - gog) + hunch * 0.35 - gog * 0.16).multiply(_q.setFromAxisAngle(Y, lead * 0.04));
  em.at(t, 0.2, 'a', () => em.say(' THE GRIDDY', null, 'drum')); em.at(t, 2.95, 'b', () => em.say(' ', null, 'clap'));
  // ---- his heels on the floor: a tap each step (not in the hunch, nor as it ends)
  for (let n = 0, at = 0.2; at < 6.1; n++, at += 0.4) if (at < 2.4 || at > 3.1) em.at(t, at, 'step' + n, () => em.say('', null, 'sd_step'));
  const G = gog > 0.5;      // goggles: fingers straight up (fanned), the backs of the hands out (palms to the face)
  return { hand: { L: G ? 'ok' : 'grip', R: G ? 'ok' : 'grip' }, back: G ? { L: [0, 0, 1], R: [0, 0, 1] } : null, along: G ? { L: [-0.1, 1, 0.04], R: [0.1, 1, 0.04] } : null, bob };
}

// ===================================================================== BACKFLIP
// off the floor at BF0, back on it at BF1 (0.66 s in the air: up about half a metre, under gravity); his thighs' angle
// as his feet touch down
const BF0 = 0.56, BF1 = 1.22, A_TOUCH = 0.38;
const bfTuck = (t) => ramp(t, 0.6, 0.76) * (1 - ramp(t, 1.0, 1.15));
// the turn over, worked out once: quicker tucked up (half as hard to turn), easing as he opens out for the floor
const BF_N = 96, BF_TURN = (() => { const a = new Float32Array(BF_N + 1); let s = 0;
  for (let i = 1; i <= BF_N; i++) { const t = BF0 + (BF1 - BF0) * (i - 0.5) / BF_N; s += (1 - 0.65 * ramp(t, BF1 - 0.14, BF1)) / (1 - 0.6 * bfTuck(t)); a[i] = s; }
  for (let i = 1; i <= BF_N; i++) a[i] /= s; return a; })();
const bfTurn = (t) => { const u = clamp01((t - BF0) / (BF1 - BF0)) * BF_N, i = Math.min(BF_N - 1, Math.floor(u)); return BF_TURN[i] + (BF_TURN[i + 1] - BF_TURN[i]) * (u - i); };
// his arms (upper arm, forearm; x out from his side): by his sides; swung back as he dips; through and up over his head as
// he leaves the floor; down for his shins (his hands put on them, below); out in front for the landing; down; up in a V
const BF_ARMS = [[0.0, [0.12, -1, 0.05, 0.1, -1, 0.12]], [0.34, [0.14, -0.55, -0.82, 0.1, -0.62, -0.78]], [0.46, [0.16, -0.1, 1, 0.1, 0.2, 0.97]],
  [0.56, [0.18, 0.97, -0.12, 0.12, 0.99, -0.05]], [0.68, [0.3, 0.45, 0.85, 0.2, -0.3, 0.9]], [1.04, [0.3, 0.45, 0.85, 0.2, -0.3, 0.9]],
  [1.2, [0.5, -0.05, 0.86, 0.35, 0.1, 0.93]], [1.55, [0.45, -0.3, 0.84, 0.3, -0.05, 0.95]], [1.9, [0.22, -0.92, 0.25, 0.18, -0.85, 0.45]],
  [2.16, [0.55, 0.83, 0.08, 0.45, 0.89, 0.05]]];
// [chest, head] tipped forward: the dip; back for the drive; curled up in the tuck; opened; over the landing; up; chin up
const BF_BODY = [[0.0, [0, 0]], [0.34, [0.5, 0.2]], [0.48, [0.05, -0.2]], [0.58, [-0.22, -0.5]], [0.72, [0.6, 0.45]], [1.02, [0.6, 0.45]],
  [1.18, [0.28, 0.08]], [1.32, [0.55, 0.15]], [1.55, [0.45, 0.1]], [1.95, [0.0, -0.05]], [2.2, [-0.08, -0.18]]];
// his thighs on the floor (his feet kept where they are, common.js squat): the dip, the drive; landed into a deep bend, up
const BF_DIP = [[0.0, [0]], [0.12, [0.05]], [0.34, [1.05]], [0.46, [0.75]], [0.56, [0.0]]];
const BF_LAND = [[BF1, [A_TOUCH]], [BF1 + 0.12, [1.2]], [BF1 + 0.24, [1.04]], [BF1 + 0.36, [1.1]], [1.95, [0.0]], [2.6, [0.0]]];
export function backflip(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, air = t >= BF0 && t < BF1, tk = bfTuck(t);
  let bob, flip = 0;
  // ---- legs and hips
  if (!air) bob = K.squat(r, Math.max(0, curve(t < BF0 ? BF_DIP : BF_LAND, t)[0]), 0.12);
  else {
    // up and over: tucked (knees to his chest), then opening out into how his legs meet the floor; his hips on a throw
    // under gravity from where they left it to where they land
    const b0 = K.squat(r, 0, 0.12), bT = K.squat(r, A_TOUCH, 0.12); LEGS.forEach((k, i) => _sq[i].copy(r.pose[k]));
    legsAB(r, 1.95 * tk, 2.25 * tk, 0.05 + 0.08 * tk);
    const bl = ramp(t, 1.0, 1.17); if (bl > 0) LEGS.forEach((k, i) => r.pose[k].slerp(_sq[i], bl));
    const T = BF1 - BF0, tau = t - BF0, v0 = (bT - b0 + 4.9 * T * T) / T;
    bob = b0 + v0 * tau - 4.9 * tau * tau; flip = -TAU * bfTurn(t);
  }
  P.pelvis.identity();
  const [ch, hd] = curve(BF_BODY, t);
  P.chest.setFromAxisAngle(X, ch); P.head.setFromAxisAngle(X, hd);
  // ---- arms (keyed), and in the tuck his hands on his shins
  const A = curve(BF_ARMS, t);
  for (const [S, sx] of SIDES) em.standArms(S, sx, A.slice(0, 3), A.slice(3));
  const grab = bump(t, 0.62, 0.74, 0.98, 1.1);
  if (grab > 0.01 && !em.warm) for (const [S, sx] of SIDES) {
    const D = r.parts['lLeg' + S].def, shin = _w.copy(D.a).lerp(D.b, 0.3).add(_v.set(0, 0, 0.055 * kH));
    K.reach(em, S, K.onPart(em, 'lLeg' + S, shin, bob, _v), 0.07, grab, [0.55, 0.35], bob);
  }
  K.face(em, { jaw: 0.35 * bump(t, 1.22, 1.3, 1.5, 1.7) + 0.5 * ramp(t, 2.0, 2.15), brow: 0.7 * ramp(t, 2.0, 2.15) + 0.4 * bump(t, 0.42, 0.52, 0.6, 0.7), blink: 0.8 * tk });
  em.at(t, BF0 - 0.04, 'go', () => em.say('', null, 'whoosh')); em.at(t, BF1, 'land', () => em.say('', null, 'stomp'));
  const hand = grab > 0.5 ? { L: 'grip', R: 'grip' } : t > 1.15 && t < 1.7 ? { L: 'palm', R: 'palm' } : t > 2.0 ? { L: 'fist', R: 'fist' } : null;
  return { hand, bob, flip, full: true };
}

// ===================================================================== SIX SEVEN
export function sixseven(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH;
  const f = 2.3, ph = TAU * f * (t - 0.2), s = Math.sin(ph), c = Math.cos(ph), go = ramp(t, 0.05, 0.3), k = Math.abs(s);
  // his hands: palms up out in front, one up as the other goes down, in little loops (weighing it up); the elbow by his
  // side lifting with its hand. "Six" on the right, "seven" on the left
  for (const [S, sx, sg] of [['L', 1, -1], ['R', -1, 1]]) {
    const h = sg * s * go;
    r.aim('uArm' + S, sx * (0.24 + 0.04 * h), -1, 0.12 + 0.1 * h * (h > 0 ? 1 : 0.4));
    r.aim('lArm' + S, sx * 0.1, 0.05 + 0.62 * h, 1 + 0.22 * sg * c * go);
  }
  // shoulders rocking with it, the head tipping to each side, knees bouncing on each beat (feet down)
  P.chest.setFromAxisAngle(Z, -0.07 * s).multiply(_q.setFromAxisAngle(X, -0.04 + 0.03 * k)).multiply(_q.setFromAxisAngle(Y, -0.05 * s));
  P.pelvis.setFromAxisAngle(Z, 0.035 * s);
  P.head.setFromAxisAngle(X, 0.1 * k - 0.04).multiply(_q.setFromAxisAngle(Z, 0.13 * s)).multiply(_q.setFromAxisAngle(Y, -0.08 * s));
  const bob = K.squat(r, (0.05 + 0.14 * k) * go, 0.1);
  K.face(em, { brow: 0.45 * go, jaw: 0.32 * Math.pow(k, 6) * go });
  const beat = Math.floor(f * (t - 0.2) * 2 + 0.5);
  if (t > 0.3 && beat !== em.lastBeat) { em.lastBeat = beat; const six = beat % 2 === 0, S = six ? 'R' : 'L'; em.say(six ? '6' : '7', r.tip('lArm' + S, new THREE.Vector3())); }
  return { hand: { L: 'palm', R: 'palm' }, back: { L: [0, -1, 0], R: [0, -1, 0] }, bob };
}
