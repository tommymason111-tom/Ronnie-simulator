// HOW SOMEBODY GOES DOWN (the owner's pick: "people go down differently depending on where they're hit, and how fast").
// ONE place turns a hit into a fall, for every game that knocks people over (KICK ABOUT's own falls, js/fives/sim.js, apart):
//   the head      snaps back and they go over stiff, like a plank, from the feet
//   the chest     folds them up and shoves them back onto their backside
//   a shoulder    spins them round on the way down
//   the legs      go from under them: hit from the front onto their face, from behind onto their backside
//   from behind   pitched forward, hands out to save themselves
//   a tap         a stumble, a step or two, and they sit down
//   a big one     off their feet, over and over, a roll
// None of those is a separate animation: each is a set of numbers (how fast they're shoved, tipped, spun and lifted; what
// shape their joints are trying to hold and how hard; how long they try to stay up), and a hit is a mix of them by how high
// up the body it lands, how far to one side, which way it pushes and how hard. So a slightly different hit is a slightly
// different fall. The body itself is the same limp ragdoll as ever (js/ragdoll.js): these are weak muscles in it for the
// first second, then it's as limp as it always was, and settles.
//   hit = { part: 'head' | 'chest' | 'uArmL' ... or at: {x,y,z} (where it landed), x, z (which way it pushes, the world's),
//           k (how hard: 0 a tap, 1 a proper thump, 2 blown off their feet), h, s, yaw (as sent: fallSent), dead (stays down) }
// The dice (a few per cent on everything, which foot goes first) come from the hit's own numbers, so two phones told the
// same hit see the same fall. Tests: tests/floppy.test.mjs (tests/lib/floppylab.mjs: in plain Node, no page).
import * as THREE from 'three';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const K_MAX = 2;
// how hard a hit is from its speed: lo is only just enough to knock them over, hi as hard as they come
export const hardness = (v, lo, hi) => clamp((v - lo) / Math.max(1e-6, hi - lo), 0, 1) * K_MAX;

// thrown food, by how many times over what knocks them out it is (food hits far harder than it has to: twice over is still a tap or so, ten times a cannonball)
export const thrown = (times) => K_MAX * (1 - Math.exp(-Math.max(0, times - 1) / 4));
// a shot in Search & Destroy (snd.js fall): from what the gun does at that range, and where on them the host says it landed (o: from their feet; an
// older host's says nothing, nor a bot's shot: then it's by the dice, n the numbers everybody in the room has)
export function shotHow(G, far, o, n) {
  const dmg = G ? (Number(G.dmg) || 26) * (Number(G.pellets) || 1) : 26, f = G && Array.isArray(G.fall) ? mix(1, G.fall[2], ss(Number(far) || 0, G.fall[0], G.fall[1])) : 1, r = dice(n || 0, dmg / 50, (Number(far) || 0) / 20, 1);
  return { k: clamp(0.4 + dmg * f / 90, 0.4, 1.9), o: Array.isArray(o) && o.length === 3 && o.every(v => typeof v === 'number' && Math.abs(v) < 3) ? o : null, s: r() < 0.45 ? (r() < 0.5 ? -1 : 1) : 0 };
}

// ---------------------------------------------------------------- the shapes
// What each joint is trying to do, bent from its parent (nothing here is ever past what the joint can do: ragdoll.js):
//   the back and the neck: [forward (+) / back, twist to their left (+), over to their right (+)]
//   an arm or a leg: which way it points, in the chest's (the hips') own frame [out to its own side, up, forward], and how far the elbow or knee bends
const SHAPE = {
  //          back              neck              arm on the right               the left                       leg R                          L
  brace:   [[0.16, 0, 0],     [-0.05, 0, 0],    [0.95, -0.05, 0.45, 0.65],     [0.95, 0.2, 0.3, 0.5],         [0.16, -1, 0.1, 0.35],         [0.16, -1, 0.1, 0.35]],
  plankB:  [[-0.12, 0, 0],    [-0.45, 0, 0],    [0.85, -0.05, 0.5, 0.3],       [0.8, 0.25, 0.45, 0.35],       [0.06, -1, 0.06, 0.05],        [0.1, -1, 0.0, 0.08]],
  plankF:  [[-0.1, 0, 0],     [-0.4, 0, 0],     [0.4, 0.3, 1, 0.55],           [0.45, 0.45, 1, 0.5],          [0.06, -1, -0.05, 0.12],       [0.1, -1, -0.1, 0.2]],
  fold:    [[0.42, 0, 0],     [0.5, 0, 0],      [0.35, -0.3, 1, 0.45],         [0.3, -0.15, 1, 0.55],         [0.2, -0.62, 0.8, 0.45],       [0.22, -0.68, 0.76, 0.6]],
  spin:    [[0.05, 0.38, 0],  [0, 0.5, 0],      [0.7, 0.05, 0.75, 0.5],        [0.95, 0.2, -0.45, 0.35],      [0.12, -1, 0.3, 0.45],         [0.16, -1, -0.25, 0.4]],
  face:    [[-0.3, 0, 0],     [-0.45, 0, 0],    [0.4, 0.4, 1, 0.6],            [0.5, 0.55, 0.95, 0.5],        [0.1, -0.85, -0.5, 0.55],      [0.12, -0.8, -0.6, 0.75]],
  seat:    [[0.32, 0, 0],     [0.35, 0, 0],     [0.8, -0.1, -0.55, 0.35],      [0.85, 0.1, -0.4, 0.45],       [0.14, -0.55, 0.83, 0.25],     [0.2, -0.62, 0.78, 0.45]],
  tumble:  [[0.3, 0.1, 0],    [0.35, 0, 0],     [0.9, 0.45, 0.25, 0.5],        [0.9, 0.2, 0.5, 0.8],          [0.3, -0.75, 0.6, 1.0],        [0.35, -0.85, 0.2, 0.7]],
  sit:     [[0.4, 0, 0],      [0.05, 0, 0],     [0.5, -0.8, -0.35, 0.15],      [0.35, -0.75, 0.45, 0.5],      [0.22, -0.52, 0.86, 0.55],     [0.24, -0.52, 0.86, 0.85]],
};
const KEYS = Object.keys(SHAPE), ARMS = ['uArmR', 'uArmL'], BACK = ['chest', 'head'], LEGS = ['uLegR', 'uLegL'], JN = ['chest', 'head', 'uArmR', 'uArmL', 'uLegR', 'uLegL'], LOW = { uArmR: 'lArmR', uArmL: 'lArmL', uLegR: 'lLegR', uLegL: 'lLegL' };

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _w = new THREE.Vector3(), _x = new THREE.Vector3();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- where it landed
const PARTS = { __proto__: null, head: [0.93, 0], chest: [0.7, 0], pelvis: [0.54, 0], uArm: [0.74, 1], lArm: [0.6, 1], uLeg: [0.36, 0.35], lLeg: [0.15, 0.35] };
// how high up the body (0 the floor, 1 the top of the head) and how far to their left (1) or right (-1)
export function whereOn(rag, hit, out = {}) {
  const P = rag.parts, n = String(hit.part || ''), side = /L$/.test(n) ? 1 : /R$/.test(n) ? -1 : 0, a = PARTS[n.replace(/[LR]$/, '')] || PARTS.chest;
  out.h = a[0]; out.s = a[1] * side;
  const at = hit.at, c = P.chest && P.chest.body.position;
  if (at && c && Number.isFinite(at.x) && Number.isFinite(at.y) && Number.isFinite(at.z)) {
    const y = yawOf(rag, hit), dx = at.x - c.x, dz = at.z - c.z, wide = 0.21 * (rag.height || 1.68) / 1.68;
    if (Math.hypot(dx, dz) < 1.2) { out.s = clamp((dx * Math.cos(y) - dz * Math.sin(y)) / wide, -1, 1); if (!hit.part) out.h = clamp((at.y - lowOf(rag)) / (rag.height || 1.68), 0, 1); }
    if (n === 'head' || (!hit.part && out.h > 0.88)) out.s *= 0.4; }
  if (Number.isFinite(hit.h)) out.h = clamp(hit.h, 0, 1); if (Number.isFinite(hit.s)) out.s = clamp(hit.s, -1, 1);
  return out;
}
const lowOf = (rag) => { let lo = Infinity; for (const p of rag.list) { const b = p.body; lo = Math.min(lo, b.position.y - (p.def.half ? p.def.half[1] : p.radius)); } return Number.isFinite(lo) ? lo : 0; };
const facing = (b, or) => { const q = b.quaternion; _v.set(0, 0, 1).applyQuaternion(_q.set(q.x, q.y, q.z, q.w)); return Math.hypot(_v.x, _v.z) > 0.3 ? Math.atan2(_v.x, _v.z) : or; };
const yawOf = (rag, hit) => (Number.isFinite(hit.yaw) ? hit.yaw : facing(rag.parts.pelvis.body, rag.yaw || 0));
// for the room: the hit as whoever landed it saw it, three numbers (how high, which side, which way they faced), and back again with
// nothing taken on trust (null: an older game's message, or a mangled one: worked out here from the rest of it)
export function fallSend(rag, hit) { const w = whereOn(rag, hit), r = (v) => Math.round(v * 100) / 100; return [r(w.h), r(w.s), r(wrap(yawOf(rag, hit)))]; }
export function fallSent(b) { return Array.isArray(b) && b.length === 3 && b.every(n => typeof n === 'number' && Number.isFinite(n)) ? { h: clamp(b[0], 0, 1), s: clamp(b[1], -1, 1), yaw: wrap(clamp(b[2], -10, 10)) } : null; }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------------------------------------------------------------- the hit -> the fall
// (dice off the hit's own numbers: a tiny generator, the same everywhere)
function dice(a, b, c, d) { let s = (Math.imul(Math.round(a * 50) | 0, 73856093) ^ Math.imul(Math.round(b * 50) | 0, 19349663) ^ Math.imul(Math.round(c * 20) | 0, 83492791) ^ Math.imul(Math.round(d * 20) | 0, 2654435761)) >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// how much of each kind of fall a hit is, and its numbers. fb: which way it pushes them (-1 back, 1 forward), lr: to their left (1)
export function planFall({ h, s, fb, lr, k }, F = {}) {
  k = clamp(k, 0, K_MAX); const r = dice(h, s, fb, k + lr * 3); k += (r() - 0.5) * 0.7 * k * (K_MAX - k);      // (the same punch isn't always as clean: most in the middle, a tap's always a tap and a big one big)
  const j = (a) => 1 + (r() - 0.5) * 2 * a, W = F.w || (F.w = {});
  const tap = 1 - ss(k, 0.12, 0.5), big = ss(k, 1.25, 1.85), rest = 1 - Math.max(tap, big), back = ss(-fb, -0.35, 0.35);
  const hd = ss(h, 0.8, 0.9), lg = 1 - ss(h, 0.42, 0.54), md = 1 - hd - lg, sh = md * ss(Math.abs(s), 0.35, 0.8), ch = md - sh;
  for (const n of KEYS) W[n] = 0;
  W.plankB = rest * hd * back; W.plankF = rest * (hd + ch) * (1 - back); W.fold = rest * ch * back; W.spin = rest * sh; W.face = rest * lg * back; W.seat = rest * lg * (1 - back); W.tumble = big; W.sit = tap;
  const M = (o) => { let t = 0; for (const n in o) t += W[n] * o[n]; return t; }, kk = Math.min(k, 1.4);
  F.k = k; F.tap = tap; F.big = big; F.leg = rest * lg;
  // the shove along the way it pushes (the feet), and how fast they tip over (the head's faster than the feet; the legs swept: the other way, about the middle)
  F.v = M({ plankB: 0.35 + 0.35 * kk, plankF: 0.7 + 0.45 * kk, fold: 1.5 + 1.0 * kk, spin: 0.75 + 0.6 * kk, face: 1.0 + 0.5 * kk, seat: 1.1 + 0.5 * kk, tumble: 2.3 + 0.8 * (k - 1), sit: 1.0 }) * j(0.12);
  F.tip = M({ plankB: 1.15 + 0.9 * kk, plankF: 0.9 + 0.7 * kk, fold: 0.5, spin: 0.7 + 0.5 * kk, face: -2.3 - 1.4 * kk, seat: -2.4 - 1.5 * kk, tumble: (lg > 0.5 ? -1 : 1) * (2.0 + 1.1 * (k - 1)), sit: 0.35 }) * j(0.12);
  F.pivot = 0.92 * (W.face + W.seat) + 0.75 * W.tumble;      // (how far up them they turn about, of their middle's height: 0 the feet)
  // spun round (to their left: +): a shoulder knocked back turns them that way
  F.spin = clamp(-s * fb * 1.0 + (Math.abs(fb) < 0.5 ? s * 0.4 * Math.sign(lr || 1) : 0), -1, 1) * (rest * (hd * 1.2 + ch * 1.5 + sh * (5.2 + 2.2 * kk)) + big * 3.0 + tap * 1.2) + (r() - 0.5) * (0.5 + big);
  F.up = M({ fold: 0.35 + 0.5 * kk, spin: 0.3, face: 1.0 + 0.55 * kk, seat: 1.1 + 0.55 * kk, tumble: 1.9 + 0.8 * (k - 1), plankF: 0.15 }) * j(0.1);
  // how long they try to stay up, and how hard the shape's held on the way down
  F.stay = M({ plankB: 0.24, plankF: 0.3, fold: 0.11, spin: 0.26, sit: 0.42 }) * j(0.15) * (1 - 0.25 * kk / 1.4);
  F.hold = M({ plankB: 0.34, plankF: 0.26, fold: 0.26, spin: 0.2, face: 0.22, seat: 0.24, tumble: 0.1, sit: 0.3 });
  F.snap = rest * hd * (5 + 3 * kk) + big * 3;      // (the head, whipped back by itself)
  F.foot = r() < 0.5 ? -1 : 1; F.wind = (8.5 + 3 * r()) * (r() < 0.5 ? -1 : 1); F.lop = (r() - 0.5) * 0.35;
  F.fb = fb; F.lr = lr; F.s = s; F.h = h;
  return F;
}

// a joint's turn from its parent, from a shape's numbers (t0..t3 mixed already)
const aimQ = (d, side, a, out) => out.setFromUnitVectors(d.dir, _v.set(side * a[0], a[1], a[2]).normalize());

// ---------------------------------------------------------------- down they go
// the body's limp from here (rag.setMode('ragdoll') has been called, or is now)
const HIT = {};
export function fell(rag, hit) {
  if (!rag || !rag.parts || !rag.parts.pelvis || !rag.list.length) return false;
  if (rag.mode !== 'ragdoll') rag.setMode('ragdoll', 0); else rag.stir();
  let x = Number(hit.x) || 0, z = Number(hit.z) || 0, l = Math.hypot(x, z); if (!(l > 1e-6) || !Number.isFinite(l)) { x = -Math.sin(rag.yaw || 0); z = -Math.cos(rag.yaw || 0); l = 1; } x /= l; z /= l;
  const F = rag.fall || (rag.fall = { q: {}, bend: {}, a: {} }), yaw = yawOf(rag, hit), w = whereOn(rag, hit, HIT), sy = Math.sin(yaw), cy = Math.cos(yaw), k = Number.isFinite(hit.k) ? hit.k : 1;
  planFall({ h: w.h, s: w.s, fb: x * sy + z * cy, lr: x * cy - z * sy, k }, F);
  // (a counter or a fence in the way: into it, not over it. They'd be stood behind the bar, or out in the canal, with no way back)
  if (F.up > 0.4 && rag.physics && rag.physics.ahead && rag.physics.ahead(rag.parts.pelvis.body.position.x, rag.parts.pelvis.body.position.z, x, z, 2.5, 0.55, 1.9)) { F.up = 0.3; F.v *= 0.8 - 0.2 * F.big; F.tip *= 1 - 0.75 * F.big; }
  F.on = true; F.t = 0; F.land = -1; F.x = x; F.z = z; F.dead = !!hit.dead; F.yaw = yaw; F.low = lowOf(rag); F.vp = F.vc = 0; F.hipT = F.chT = 0; F.sat = F.legs = false; F.calm = F.quiet = F.hush = 0;
  F.stand = rag.standHeight || 0.9; F.size = (rag.height || 1.68) / 1.68;
  // the shape they're after, mixed once: each joint's turn from its parent
  shapeOf(rag, F);
  // the way they were going carries on a bit, never back at whatever hit them
  const P = rag.parts.pelvis.body, a0 = P.velocity.x * x + P.velocity.z * z; let ox = P.velocity.x - a0 * x, oz = P.velocity.z - a0 * z; { const o = Math.hypot(ox, oz), c = 0.5 * Math.min(1, 1.6 / Math.max(o, 1e-6)); ox *= Number.isFinite(c) ? c : 0; oz *= Number.isFinite(c) ? c : 0; }
  const v0 = F.v * F.size ** 0.5 + clamp(a0, 0, 1.6) * 0.5, py = F.low + F.pivot * (P.position.y - F.low), wx = z * F.tip, wz = -x * F.tip, wy = F.spin;
  for (const p of rag.list) { const b = p.body, rx = b.position.x - P.position.x, ry = b.position.y - py, rz = b.position.z - P.position.z;
    b.angularVelocity.set(wx, wy, wz);
    b.velocity.set(x * v0 + ox + wy * rz - wz * ry, F.up + wz * rx - wx * rz, z * v0 + oz + wx * ry - wy * rx); }
  // shot dead: over from the feet, away from whoever shot them, every bit of them and the top the most. Never on to them, whatever stride they were on
  // (tests/snd "mid-stride"). The legs swept from under them go their own way
  if (F.dead && F.leg < 0.5) for (const p of rag.list) { const b = p.body, v = b.velocity, a = v.x * x + v.z * z, least = 1.3 + 0.6 * (b.position.y - F.low) + (p.def.name === 'head' ? 0.7 : 0); if (a < least) { v.x += x * (least - a); v.z += z * (least - a); } if (v.y < -0.3) v.y = -0.3; }
  // the part that was hit gets it first
  if (F.snap) { const b = rag.parts.head.body.angularVelocity; b.x += z * F.snap; b.z -= x * F.snap; }
  return true;
}
function shapeOf(rag, F) {
  const W = F.w; let tw = 0; for (const n of KEYS) tw += W[n]; tw = tw || 1;
  JN.forEach((n, i) => { const p = rag.parts[n], a = F.a[n] || (F.a[n] = [0, 0, 0, 0]); if (!p) return; a[0] = a[1] = a[2] = a[3] = 0;
    // (the spin's shape is for a turn to their left: the other way round for one to their right; and which side leads, by the dice)
    for (const m of KEYS) { if (!W[m]) continue; const flip = m === 'spin' ? F.spin < 0 : m !== 'brace' && F.foot < 0, c = SHAPE[m][i < 2 || !flip ? i : i ^ 1], f = i < 2 && m === 'spin' && F.spin < 0 ? -1 : 1; for (let t = 0; t < c.length; t++) a[t] += W[m] / tw * c[t] * (t && t < 3 && i < 2 ? f : 1); }
    if (i < 2) { a[2] += -F.lr * 0.28 * (1 - F.tap) * (i ? 1.2 : 1); a[1] += F.lop * (i ? 1 : 0.5); }      // (knocked sideways: bent that way)
    else if (i < 4) { const side = i === 2 ? -1 : 1, to = F.lr * side; a[1] += (to > 0 ? -0.1 : 0.35) * Math.abs(F.lr) * (1 - F.tap); a[0] += 0.4 * Math.max(0, to); }      // (the arm on the side they're going down on reaches for the floor, the other's flung up)
    setJoint(rag, F, n, a); });
}
function setJoint(rag, F, n, a) {
  const d = rag.parts[n].def, q = F.q[n] || (F.q[n] = new THREE.Quaternion());
  if (n === 'chest' || n === 'head') q.setFromEuler(_e.set(a[0], a[1], a[2], 'YXZ'));
  else { aimQ(d, /L$/.test(n) ? 1 : -1, a, q); const lo = LOW[n], g = rag.parts[lo] && rag.parts[lo].def.hinge; if (g) (F.q[lo] || (F.q[lo] = new THREE.Quaternion())).setFromAxisAngle(_v.set(g[0][0], g[0][1], g[0][2]), clamp(a[3], g[1] + 0.02, g[2] - 0.05)); }
}

// ---------------------------------------------------------------- every step of the physics (ragdoll.js control), while they're going down
const DT = 1 / 90, TMP = [0, 0, 0, 0];
export function fallStep(rag) {
  const F = rag.fall, t = (F.t += DT), P = rag.parts, pel = P.pelvis.body, ch = P.chest.body, kH = F.size, up = pel.position.y - F.low;
  // have they landed? (the hips or the chest down near the floor, or nothing left to fall)
  // (each of the hips and the chest thumps down once, a bit of it coming back up. Landed: the chest's down, or the hips have been a while: folded
  // up onto their backside they roll on back, legs in the air, before they go limp)
  if (t > F.stay && t > 0.12) {
    if (!F.hipT && (up < 0.27 * kH || (F.sat && t - F.stay > 0.34))) {      // (or squatting on their heels: the legs go out from under them)
      F.hipT = t; thud(pel, F.vp, 0.24 * (1 - 0.7 * F.tap)); }
    if (!F.chT && ch.position.y - F.low < 0.3 * kH) { F.chT = t; thud(ch, F.vc, 0.22); thud(P.head.body, F.vc, 0.3); }
    if (F.land < 0 && (F.chT || (F.hipT && t - F.hipT > (F.tap > 0.5 ? 0.12 : 0.4)) || t > 1.5)) F.land = t; }
  // (stood on their head, balanced: over they go, the way their hips are leaning. One in a few hundred stayed there till it was time to get up)
  if (F.land < 0 && t > 0.8 && up > 0.4 * kH && Math.abs(pel.velocity.y) < 1.2) { let lx = pel.position.x - ch.position.x, lz = pel.position.z - ch.position.z; const l = Math.hypot(lx, lz); if (l < 0.02) { lx = F.x; lz = F.z; } else { lx /= l; lz /= l; } pel.velocity.x += lx * 9 * DT; pel.velocity.z += lz * 9 * DT; }
  F.vp = pel.velocity.y; F.vc = ch.velocity.y;
  const since = F.land < 0 ? 0 : t - F.land, staying = t < F.stay && F.land < 0;
  // the muscles: the shape on the way down, let go of over a moment once they've landed (sat down after a tap: they sit there, a bit dazed, then
  // slump if they're staying down)
  const sit = F.tap * (F.dead ? 1 - ss(t, 1.0, 1.5) : 1), g = F.hold * Math.max(1 - ss(since, 0.02, 0.24), F.land < 0 ? 0 : 0.75 * sit);
  if (g > 0.004) {
    const wob = F.land < 0 ? 1 - ss(t, F.stay + 0.1, F.stay + 0.35) : 0, st = staying ? 1 - ss(t, F.stay * 0.75, F.stay) : 0;
    if (wob > 0 || (F.tap > 0.05 && !F.hipT)) flail(rag, F, t, wob, st, F.sat && !F.hipT ? F.tap : 0);
    else if (F.hipT && F.tap > 0.05 && !F.legs) { F.legs = true; for (const n of LEGS) if (F.a[n]) setJoint(rag, F, n, F.a[n]); }
    for (const j of rag.joints) { const n = j.def.name, T = F.q[n]; if (T) muscle(j, T, n === 'head' || n[1] === 'A' ? 11 : 13, g * (n === 'head' ? 0.7 : 1)); }
  }
  // trying to stay up: the hips held up and the body's lean kept in hand, less and less of both
  if (staying) { const u = t / F.stay, c = (1 - u * u) * 0.5, want = F.low + F.stand * (1 - 0.1 * u); const dv = clamp((want - pel.position.y) * 14 - pel.velocity.y, -0.6, 0.9) * c;
    pel.velocity.y += dv; ch.velocity.y += dv * 0.8; const m = c * 0.35 * (0.35 + F.tap), e = F.tap * 0.25 * u + 0.1; balance(pel, F.x * F.tap * 0.1 * u, F.z * F.tap * 0.1 * u, m); balance(ch, F.x * e, F.z * e, m); }
  else if (F.tap > 0.05 && !F.sat) { F.sat = true; F.yaw = facing(pel, F.yaw); const fx = Math.sin(F.yaw), fz = Math.cos(F.yaw), c = F.tap, g = 0.7 + 0.3 * F.fb;      // (had their go at staying up: the feet slip out in front of them and down they sit)
    for (const n of ['lLegL', 'lLegR', 'uLegL', 'uLegR']) { const v = P[n].body.velocity, m = (n[0] === 'l' ? 2.4 : 1.1) * g; v.x += (fx * m - v.x) * c; v.z += (fz * m - v.z) * c; v.y += 0.5 * c; }
    for (const b of [pel, ch]) { b.velocity.x += (-fx * 0.6 - b.velocity.x) * c * 0.85; b.velocity.z += (-fz * 0.6 - b.velocity.z) * c * 0.85; } }
  else if (sit > 0.01 && F.land < 0) { const v = -2.3; if (pel.velocity.y < v) pel.velocity.y += (v - pel.velocity.y) * 0.3 * sit; if (ch.velocity.y < v) ch.velocity.y += (v - ch.velocity.y) * 0.3 * sit; upright(F, pel, ch, 0.2 * sit); }      // (down onto their backside, not dropped)
  else if (sit > 0.01) upright(F, pel, ch, 0.2 * sit);
  // landed: they slow down and lie still (no sliding on, no twitching)
  for (const p of rag.list) { const v = p.body.velocity, l = v.x * v.x + v.y * v.y + v.z * v.z; if (l > 64) { const f = 8 / Math.sqrt(l); v.x *= f; v.y *= f; v.z *= f; } }      // (nothing's flung faster than an arm goes)
  if (F.land >= 0 && since > 0.15) { const v = Math.hypot(pel.velocity.x, pel.velocity.y, pel.velocity.z); if ((v < 1.2 || since > 0.6) && (Math.max(up, ch.position.y - F.low) < 0.42 * kH || F.tap > 0.5 || since > 0.7)) F.calm = Math.min(1, F.calm + DT * (v < 0.6 ? 3 : 1.6)); else if (t > 1.35) F.calm = Math.min(1, F.calm + DT * 1.8); if (F.calm > 0) settle(rag, F.calm); }
  // (what's still creeping after that, an arm sliding off a knee, is eased to a stop over a third of a second)
  if (F.calm >= 1 && (!F.dead || t > 2.4 || F.tap < 0.05)) { F.hush = Math.min(0.5, F.hush + DT * 1.5); const f = 1 - F.hush; for (const p of rag.list) { const v = p.body.velocity, w = p.body.angularVelocity; v.x *= f; v.y *= f; v.z *= f; w.x *= f; w.y *= f; w.z *= f; } drawIn(rag); }
  // and once nothing of them's moving, nothing's worked out for them till they get up or something hits them (ragdoll.js rest): no joints, no skin. (Those
  // staying down are left as they lie by restWhenStill: they've a slump to do first)
  if (F.calm >= 1 && !F.dead) { let m = 0; for (const p of rag.list) { const v = p.body.velocity, w = p.body.angularVelocity; m = Math.max(m, v.x * v.x + v.y * v.y + v.z * v.z, (w.x * w.x + w.y * w.y + w.z * w.z) * 0.02); } F.quiet = m < 0.03 ? F.quiet + 4 : F.hush >= 0.5 ? F.quiet + 1 : 0; if (F.quiet > 36) rag.restNow(); }      // (an arm trapped under them, still fidgeting after all that, is let be too)
  if (t > 6) F.on = false;
}
// arms going round for balance, a step or two under them (buckle: their knees giving, on the way down to sit)
function flail(rag, F, t, k, st, buckle) {
  const ph = t * F.wind + F.lop * 9;
  for (const n of ARMS) { const a = F.a[n], L = n === 'uArmL', p = ph + (L ? 2.2 : 0), b = SHAPE.brace[L ? 3 : 2]; if (!a) continue; for (let i = 0; i < 4; i++) TMP[i] = mix(a[i], b[i], k * 0.7);
    TMP[1] += Math.sin(p) * 0.75 * k; TMP[2] += Math.cos(p) * 0.75 * k; setJoint(rag, F, n, TMP); }
  if (st > 0) for (const n of BACK) { const a = F.a[n], b = SHAPE.brace[n === 'head' ? 1 : 0]; for (let i = 0; i < 3; i++) TMP[i] = mix(a[i], b[i], st); setJoint(rag, F, n, TMP); }
  for (const n of LEGS) { const a = F.a[n], L = n === 'uLegL', side = L ? 1 : -1, b = SHAPE.brace[L ? 5 : 4], p = Math.sin(t * 12.5 + (side === F.foot ? 0 : Math.PI)); if (!a) continue; for (let i = 0; i < 4; i++) TMP[i] = mix(a[i], b[i], Math.max(st, 0));
    TMP[2] += F.fb * p * 0.5 * st; TMP[0] += side * F.lr * p * 0.4 * st; TMP[3] += Math.max(0, Math.cos(t * 12.5 + (side === F.foot ? 0 : Math.PI))) * 0.7 * st + 1.3 * buckle; setJoint(rag, F, n, TMP); }
}
// one joint's muscle: turns the two parts towards how the shape has them bent, each by its weight (as ragdoll.js limits does)
function muscle(j, T, G, c) {
  const A = j.A, B = j.B, qa = A.quaternion, qb = B.quaternion; _q.set(qa.x, qa.y, qa.z, qa.w); _q2.copy(_q).multiply(T); _q3.set(qb.x, qb.y, qb.z, qb.w).invert(); _q2.multiply(_q3); if (_q2.w < 0) { _q2.x = -_q2.x; _q2.y = -_q2.y; _q2.z = -_q2.z; _q2.w = -_q2.w; }
  const s = Math.sqrt(_q2.x * _q2.x + _q2.y * _q2.y + _q2.z * _q2.z), f = s > 1e-5 ? Math.min(2 * Math.atan2(s, _q2.w) * G, 9) / s : 0, wa = A.angularVelocity, wb = B.angularVelocity, ia = 1 / A.mass, ib = 1 / B.mass, sum = ia + ib;
  const dx = (_q2.x * f - (wb.x - wa.x)) * c, dy = (_q2.y * f - (wb.y - wa.y)) * c, dz = (_q2.z * f - (wb.z - wa.z)) * c;
  const bx = dx * ib / sum, by = dy * ib / sum, bz = dz * ib / sum;
  wb.x += bx; wb.y += by; wb.z += bz; wa.x -= dx * ia / sum; wa.y -= dy * ia / sum; wa.z -= dz * ia / sum;
  swing(j, bx, by, bz);
}
// A limb turned by (x, y, z) more a second swings about its joint, not about its own middle: its middle goes with it, and the part it hangs from is
// pushed back by as much. Turned on the spot, the joint holds most of it back: an arm took half a second to get out from their side, and a knee
// went a good way past straight before its limit stopped it
export function swing(j, x, y, z) {
  const d = j.def, q = j.B.quaternion; _v2.set(d.center.x - d.a.x, d.center.y - d.a.y, d.center.z - d.a.z).applyQuaternion(_q3.set(q.x, q.y, q.z, q.w));
  const vx = y * _v2.z - z * _v2.y, vy = z * _v2.x - x * _v2.z, vz = x * _v2.y - y * _v2.x, m = j.B.mass / j.A.mass, va = j.A.velocity, vb = j.B.velocity;
  vb.x += vx; vb.y += vy; vb.z += vz; va.x -= vx * m; va.y -= vy * m; va.z -= vz * m;
}
// a part's up turned towards (x, up, z), a lean the way it says (their feet doing their best)
function balance(b, x, z, c) {
  const q = b.quaternion; _w.set(0, 1, 0).applyQuaternion(_q.set(q.x, q.y, q.z, q.w)); _v.crossVectors(_w, _x.set(x, Math.sqrt(Math.max(0, 1 - x * x - z * z)), z));
  b.angularVelocity.x += (_v.x * 8 - b.angularVelocity.x) * c; b.angularVelocity.z += (_v.z * 8 - b.angularVelocity.z) * c;
}
// sat on the floor: the hips tipped back, the back up straight over them (gone over already, they're left there)
function upright(F, pel, ch, c) { c *= ss((ch.position.y - pel.position.y) / F.size, 0.1, 0.22); if (c < 0.004) return; const x = Math.sin(F.yaw), z = Math.cos(F.yaw), to = facing(ch, F.yaw), off = wrap(F.yaw - to); pel.angularVelocity.y += (off * 6 - pel.angularVelocity.y) * c; ch.angularVelocity.y += (off * 6 - ch.angularVelocity.y) * c;      // (facing the way they were: they'd swivel round on their backside)
  balance(pel, -x * 0.4, -z * 0.4, c); balance(ch, -x * 0.06, -z * 0.06, c);
  const a = ch.position, b = pel.position, v = ch.velocity, u = pel.velocity, m = c * 1.5; v.x += (((b.x - x * 0.07) - a.x) * 7 - (v.x - u.x)) * m; v.z += (((b.z - z * 0.07) - a.z) * 7 - (v.z - u.z)) * m; u.x *= 1 - c * 0.5; u.z *= 1 - c * 0.5; }
// a part hits the floor: a bit of it comes back up (v: how fast it was coming down)
function thud(b, v, k) { v = clamp(-v, 0, 5); if (v > 0.8) b.velocity.y = Math.max(b.velocity.y, v * k); }
// (what's twitching or creeping is stopped; a leg still on its way down is left to flop)
function settle(rag, k) { k *= k; for (const p of rag.list) { const v = p.body.velocity, w = p.body.angularVelocity, l = v.x * v.x + v.y * v.y + v.z * v.z, f = 1 - k * (0.03 + 0.11 * (1 - Math.min(1, l * 1.8))); v.x *= f; v.z *= f; if (v.y > 0) v.y *= f; w.x *= f; w.y *= f; w.z *= f; } }

// (a joint that what they've landed on has pulled apart, an arm shut tight under them, is drawn together again as they're eased to a stop: that
// stopped the joint pulling itself together too, and it stayed as it was, an elbow 4 cm from its forearm)
const _ja = new THREE.Vector3(), _jb = new THREE.Vector3();
function drawIn(rag) { for (const j of rag.joints) { const a = j.A.position, b = j.B.position, pa = j.c.pivotA, pb = j.c.pivotB; _ja.set(pa.x, pa.y, pa.z).applyQuaternion(j.A.quaternion).add(a); _jb.set(pb.x, pb.y, pb.z).applyQuaternion(j.B.quaternion).add(b).sub(_ja);
  const l = _jb.length(); if (l < 0.012) continue; const k = 0.25 * (l - 0.01) / l, m = j.A.mass / (j.A.mass + j.B.mass), n = (1 - m) * k; b.x -= _jb.x * m * k; b.z -= _jb.z * m * k; a.x += _jb.x * n; a.z += _jb.z * n; if (_jb.y < 0) b.y -= _jb.y * k; else a.y += _jb.y * k; } }      // (up, never down: there's the floor)

// ---------------------------------------------------------------- and up again (ragdoll.js getUp, blendFK)
// From how they lay to stood up they go through two shapes a person really would. The first is by which way up they are:
//   on their back   sat up, knees bent, a hand on the floor behind them (they'll face their feet)
//   on their front  hands and knees (they'll face where their head was)
//   on their side   up on that hand, knees tucked in
//   sat there       leant forward over their knees
// and the second's the same for all: crouched over their feet, a hand on a knee, pushing up.
// hips: how the hips are, from facing the way they'll get up [forward (+) / back, over to their right (+)]; the joints as SHAPE's
const UP = {
  back:  { hips: [-0.85, 0], j: [[0.42, 0.12, 0], [0.35, 0, 0], [0.5, -1, -0.5, 0.1], [0.2, -0.3, 1, 0.4], [0.16, -0.5, 0.87, 1.7], [0.26, -0.55, 0.84, 1.35]] },
  front: { hips: [1.05, 0],  j: [[0.1, 0, 0], [-0.5, 0, 0], [0.22, -0.12, 1, 0.12], [0.22, -0.2, 1, 0.2], [0.1, -0.86, 0.5, 1.5], [0.18, -0.5, 0.87, 1.7]] },
  side:  { hips: [0.1, 0.75], j: [[0.3, -0.1, -0.3], [0.05, 0, -0.35], [0.75, -0.75, 0.35, 0.12], [0.2, -0.45, 1, 0.5], [0.12, -0.52, 0.85, 1.6], [0.2, -0.62, 0.78, 1.35]] },
  sit:   { hips: [-0.3, 0],  j: [[0.44, 0, 0], [0, 0, 0], [0.15, -0.5, 0.86, 0.3], [0.15, -0.4, 0.92, 0.3], [0.16, -0.5, 0.87, 1.75], [0.24, -0.55, 0.84, 1.5]] },
  rise:  { hips: [0.5, 0],   j: [[0.36, 0.05, 0], [-0.3, 0, 0], [0.16, -0.75, 0.6, 0.25], [0.3, -0.85, 0.2, 0.4], [0.14, -0.52, 0.85, 1.6], [0.22, -0.62, 0.78, 1.45]] },
};
// which way up they are, which way they'd face getting up, and the shapes on the way (kept on the body: nothing's made twice)
export function wayUp(rag) {
  const b = rag.parts.pelvis.body.quaternion, set = () => ({ q: rag.defs.map(() => new THREE.Quaternion()), has: rag.defs.map(() => false) }), U = rag.up || (rag.up = { a: set(), b: set(), tmp: { q: {} } });
  _q.set(b.x, b.y, b.z, b.w); _v.set(0, 0, 1).applyQuaternion(_q); _w.set(0, 1, 0).applyQuaternion(_q); _x.set(1, 0, 0).applyQuaternion(_q);
  const c = rag.parts.chest.body.quaternion, sat = 1 - 2 * (c.x * c.x + c.z * c.z) > 0.6 && _v.y > -0.4, f = Math.abs(_v.y), l = Math.abs(_x.y), kind = sat || _w.y > 0.8 ? 'sit' : f >= l * 0.8 ? (_v.y > 0 ? 'back' : 'front') : 'side', low = _x.y < 0;      // (low: it's their left side that's lower)
  U.kind = kind; U.yaw = kind === 'back' ? Math.atan2(-_w.x, -_w.z) : kind === 'front' ? Math.atan2(_w.x, _w.z) : Math.hypot(_v.x, _v.z) > 0.15 ? Math.atan2(_v.x, _v.z) : rag.yaw || 0;
  upSet(rag, U, U.a, UP[kind], low); upSet(rag, U, U.b, UP.rise, low);
  return U;
}
function upSet(rag, U, to, S, flip) {
  const m = flip ? -1 : 1; to.q[0].setFromEuler(_e.set(S.hips[0], U.yaw, S.hips[1] * m, 'YXZ')); to.has[0] = true;
  JN.forEach((n, i) => { const c = S.j[i < 2 || !flip ? i : i ^ 1]; for (let t = 0; t < 4; t++) TMP[t] = (c[t] || 0) * (i < 2 && t ? m : 1); if (rag.parts[n]) setJoint(rag, U.tmp, n, TMP); });
  rag.defs.forEach((d, i) => { const q = U.tmp.q[d.name]; if (i && q) { to.q[i].copy(q); to.has[i] = true; } });
}
// how much of each there is, t 0..1 of the way up
export const upFirst = (t) => ss(t, 0, 0.34) * (1 - ss(t, 0.34, 0.62)), upNext = (t) => 0.9 * ss(t, 0.34, 0.62) * (1 - ss(t, 0.6, 1));
