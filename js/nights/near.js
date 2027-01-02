// 5 NIGHTS: HOW THEY COME TO YOU (docs/modes/nights.md; the owner, 2027-01-02: bodies that walk, lean and breathe, never a picture getting bigger; and the smirk's for this, not for the jumps).
//   near(where, body, u, o) -> a pose (folk.js) for somebody u seconds into being seen. where: 'gapl', 'gapr' (round the post by your elbow), 'hall' (down the pub, in the torch), 'front' (over the table at you; o.of: how long they stop)
//   drift(t, yaw, calm, in_) -> how far your own head is off where it's pinned (metres): you turn your neck, you breathe, you lean back from whatever's leaning in
import { DEN, TABLE, POST, SEAT } from './plan.js';
import { ARMS, serve } from './folk.js';
import { stride, STRIDE } from './walk.js';
const { PI, sin, cos, min, max, hypot, floor } = Math, MID = (DEN.x0 + DEN.x1) / 2;
const sm = (a, b, t) => { const k = max(0, min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, h1 = (n) => { const x = sin(n * 127.1) * 43758.5; return x - floor(x); };
// (never quite still: breath, a slow tilt, and every few seconds a small catch in it, like something with a tooth gone)
const alive = (t, n) => { const i = floor(t / 2.9 + n), at = t / 2.9 + n - i - 0.2 - 0.5 * h1(i + n * 7), k = at > 0 && at < 0.10 ? sin(at / 0.10 * PI) : 0; return { br: sin(t * 1.75 + n), tilt: sin(t * 0.55 + n * 3), tw: k * (h1(i * 3 + n) > 0.5 ? 1 : -1) }; };
// the smirk: straight-faced to begin with, and the longer they're there the more of it there is
export const smirk = (g) => ({ jaw: 0, lid: -1.02 - 0.12 * g, lip: [0.60 * g * g, 0.05 + 0.72 * g, 0, 0.4 + 0.15 * g] });
// along some points, k of the way: where, and how far it's been
const along = (P, k) => { const L = P.slice(1).map((q, i) => hypot(q[0] - P[i][0], q[1] - P[i][1])), all = L.reduce((a, b) => a + b, 0); let d = k * all; const gone = d; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const f = min(1, d / L[i]); return [mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f), gone]; } d -= L[i]; } };
const PX = (q) => [2 * MID - q[0], q[1], q[2]], flip = (P) => { const fx = (a) => a && [a[0], -a[1], -a[2]]; return { ...P, at: PX(P.at), yaw: -P.yaw, pel: fx(P.pel), che: fx(P.che), hea: fx(P.hea), L: P.R, R: P.L, legs: [P.legs[1], P.legs[0]], fing: [P.fing[1], P.fing[0], P.fing[2]], hold: [P.hold[1], P.hold[0]].map(h => h && { ...h, at: PX(h.at), h: [-h.h[0], h.h[1], h.h[2]], p: [-h.p[0], h.p[1], h.p[2]] }) }; };
const CARRY = { ronnie: [1, ARMS.MIC], aidan: [0, ARMS.TRAY], ben: [1, ARMS.HOOK] };      // (what's in their hand, and which)

function gap(body, t, n, small) {
  const A = alive(t, n), l = sm(-0.25, 0.75, t), w = sm(0.95, 2.9, t), [x, z, d] = along([[1.10, 2.24 + SEAT], [0.92, 1.80 + SEAT], [0.27, 1.40 + SEAT]], w), S = stride(d / STRIDE + 0.55, 0.6 * sm(0, 0.12, w) * (1 - sm(0.88, 1, w))), hk = 1 - sm(1.25, 1.75, t), px = MID + (DEN.x1 - MID) - POST.x, g = sm(1.3, 6.0, t), tr = sm(0.5, 1.3, t);
  return { at: [x + 0.10 * (1 - l), (S.y || 0) * w, z + 0.24 * (1 - l)], yaw: mix(204, 236, sm(0.9, 2.4, t)), legs: S.legs, pel: S.pel, che: [0.06 + 0.13 * sm(2.2, 3.4, t) + 0.14 * sm(3.6, 6.6, t) + 0.012 * A.br, S.che[1], mix(0, -0.30, l) * (1 - w) + S.che[2] - 0.03 * w], hea: [0.02 - 0.05 * sm(2.2, 3.4, t) - 0.10 * sm(3.6, 6.6, t) + 0.03 * A.tw, 0.50 * (1 - tr), mix(0.22 * l, -0.13, w) + 0.05 * A.tilt + 0.08 * A.tw], track: 0.25 + 0.75 * tr, eyes: 0.9,
    L: S.L, R: S.R, hold: [small ? null : { at: [px + 0.10, 1.40 + 0.01 * A.br, POST.z - POST.w - 0.035], h: [-1, 0.25, 0.05], p: [0, 0, 1], k: hk, out: 0.9 }, null], fing: [0.9 * hk + 0.25, 0.3, 0.12], ...smirk(g) };
}
function hall(body, t, n, o) {
  // (down the middle of the pub towards the table: a few steps, a stop, a few more)
  const A = alive(t, n), x0 = o.x ?? -1.05, far = (o.from ?? 6.3) + SEAT, to = (o.to ?? 3.3) + SEAT, go = 0.62 * sm(0, 2.6, t) + 0.38 * sm(3.5, 5.2, t), d = go * (far - to), on = min(1, (sm(0, 0.3, t) - sm(2.1, 2.6, t)) + (sm(3.5, 3.8, t) - sm(4.7, 5.2, t))), S = stride(d / STRIDE + n * 0.37, 0.15 + 0.6 * on), tr = sm(0.7, 1.9, t), c = CARRY[body];
  const P = { at: [x0 + 0.10 * sin(d * 1.3 + n) + (S.x || 0), S.y * on, far - d], yaw: 180 + 16 * (1 - sm(0.6, 2.4, t)) * (n % 2 ? 1 : -1), legs: S.legs, pel: S.pel, che: [0.07 + 0.012 * A.br, S.che[1], S.che[2]], hea: [0.10 * (1 - tr) + 0.03 * A.tw, 0.35 * (1 - tr) * (n % 2 ? 1 : -1), 0.13 * sm(2.4, 3.4, t) + 0.05 * A.tilt + 0.09 * A.tw], track: 0.9 * tr, eyes: 0.8, L: S.L, R: S.R, fing: [0.45, 0.45, 0.05], hold: null, ...smirk(sm(1.6, 6.5, t)) };
  if (c) P[c[0] ? 'R' : 'L'] = c[1]; return P;
}
function front(body, t, n, o) {
  // over the table: one hand down on it, then the other, its weight on them, and then its head comes round to you
  const A = alive(t, n), T = o.of || 3.2, sd = n % 2 ? 1 : -1, a = sm(-0.35, 0.18, t), b = sm(0.30, 0.52, t), l = sm(0.25, 1.5, t), q = sm(1.5, T, t), tr = sm(0.55, 1.25, t), y = TABLE.y + 0.042, z = TABLE.z1 - 0.24, x = MID + 0.03 * sd, pel = 0.14 + 0.12 * l + 0.04 * q, che = 0.34 + 0.44 * l + 0.16 * q + 0.012 * A.br;
  const hand = (s, k, up) => ({ at: [x - s * (0.29 + 0.03 * n % 0.05), y + up, z - 0.05 * (s === sd ? 1 : 0)], h: [-s * 0.22, -0.02 + up * 1.2, -1], p: [0, -1, 0], k, out: 1.1 }), first = hand(sd, a, 0), then = hand(-sd, sm(0.10, 0.42, t), 0.26 * (1 - b));
  return { at: [x, 0, TABLE.z1 + 0.32 - 0.08 * l - 0.10 * q], yaw: 180 - sd * 30 * (1 - sm(0.3, 1.4, t)), legs: [[-pel, 0.02, 0], [-pel, 0.02, 0]], pel: [pel, 0, 0], che: [che, 0, 0.05 * sd * (1 - l) - 0.02 * A.tilt], hea: [-(pel + che) * 0.80 + 0.10 + 0.03 * A.tw, -sd * 0.55 * (1 - tr), sd * (0.06 + 0.12 * q) + 0.05 * A.tilt + 0.08 * A.tw], track: 0.15 + 0.35 * tr, eyes: 0.9, L: body === 'aidan' ? ARMS.TRAY : ARMS.HANG, R: body === 'ben' ? ARMS.HOOK : ARMS.HANG, hold: body === 'aidan' ? [serve([x + 0.315 - 0.02 * q, 1.06 - 0.01 * l + 0.008 * A.br, TABLE.z1 - 0.05 - 0.28 * l - 0.03 * q], [-0.45, 0, -1]), sd > 0 ? then : first] : sd > 0 ? [first, then] : [then, first], fing: [0.12, 0.12, 0.34 * sm(0.9, 1.3, t)], ...smirk(sm(0.9, T * 0.92, t)) };
}
// (what they carry stays in its own hand, the right way up, whichever side they come from; it's the other one that goes round the post)
const carry = (P, body) => { if (body === 'dylan') { P.track *= 0.45; P.che = [P.che[0] * 0.3 - 0.13, P.che[1], P.che[2] * 0.5]; P.hea = [P.hea[0] * 0.5 - 0.05, P.hea[1], P.hea[2] * 0.6]; }      /* (he's no neck to speak of: he leans back to look up at you) */ const c = CARRY[body]; if (c) { P[c[0] ? 'R' : 'L'] = c[1]; if (P.hold && P.hold[c[0]]) P.hold[c[0]] = null; } return P; };
export function near(where, body, t, o = {}) { const n = o.n ?? 1; if (where === 'gapl') return carry(gap(body, t, n, o.small), body); if (where === 'gapr') { const P = flip(gap(body, t, n, o.small)); if (body === 'aidan') { const w = sm(0.6, 2.9, t); P.at[0] += 0.08 * w; P.at[2] += 0.32 * w; P.yaw -= 15 * w; }      /* (the plate's on his far side here: he stops a step back and turned, so that the pint's always in the picture) */ return carry(P, body); } if (where === 'front') return front(body, t, n, o); return hall(body, t, n, o); }
export function drift(t, yaw, calm, in_ = 0) { const a = yaw * PI / 180, k = calm ? 0 : 1; return [-sin(a) * 0.055 + k * 0.006 * sin(t * 0.43), k * 0.004 * sin(t * 1.3) + 0.012 * in_, -0.055 * (1 - cos(a)) + k * 0.004 * sin(t * 0.31) - 0.035 * in_]; }
