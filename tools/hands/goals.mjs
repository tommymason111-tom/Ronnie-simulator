// WHAT EACH HOLD SHOULD LOOK LIKE, for tools/hands/solve.mjs: where the palm goes and which way, and what each finger and the thumb lie on.
// In the gun's own space: metres, -z the barrel's way, +x its right, +y up. K: what the solver knows of the hand as it's posed (S.J joints, low(points) how far off in mm,
// seg(digit, bone) its pad side's points, gap(...) between two bones' skin in mm); K.r(weight, mm off) says how wrong something is.
import { baseFrom, unit, add, sub, dot, cross } from './solve.mjs';
const DEG = Math.PI / 180, D0 = 11;      // (the first finger's numbers begin at 11, four a finger)
const curl = (th, ...f) => { const x = new Array(27).fill(0); th.forEach((v, i) => x[6 + i] = v); f.forEach((a, d) => a.forEach((v, k) => x[D0 + d * 4 + k] = v)); return x; };
// side by side, touching: the middle and end bones of each pair (from, to)
const together = (K, w, a = 1, b = 4, ks = [1, 2]) => { for (let d = a; d < b; d++) for (const k of ks) K.r(w, K.gap(d, k, d + 1, k) + 0.3); for (let d = a; d < b; d++) for (const k of [2, 3]) { const u = sub(K.S.J[d][k], K.S.J[d + 1][k]), v = unit(sub(K.S.J[d][3], K.S.J[d][1])), t = dot(u, v); K.r(w * 0.5, (Math.sqrt(Math.max(1e-9, dot(u, u) - t * t)) - K.rad(d, 2) / 1000 - K.rad(d + 1, 2) / 1000) * 1000 - 0.3); } };      // (and their ends no further apart than that, measured across them)
const facing = (K, w, along, palm) => { const a = K.S.along, p = K.S.palm; for (let k = 0; k < 3; k++) { K.r(w, (a[k] - along[k]) * 57); K.r(w, (p[k] - palm[k]) * 57); } };
const onto = (K, w, d, ks) => { for (const k of ks) K.r(w, K.low(K.seg(d, k), 3) - 0.1); };

// (where a firing hand starts from: a good one, Ronnie's round the SMG's. From an open hand, one in three came in behind the grip or with the thumb on the wrong side)
const GRIP0 = [3.8, 1.3, 1.8, -2.5, 0.9, -1.6, -3.2, 1.0, -6, -1, 1.3, -0.5, 1.5, -0.1, 0, -2, 5.3, 4.5, 3.5, -2, 7.4, 1.3, 5.6, -2, 6.7, 3.5, 0];
// THE FIRING HAND round a grip raked by `a`: the web up under the back of the gun (tang), the palm's side on the grip's right and back, three fingers round its front and
// flat across its left side, the thumb over and down the left; the first finger on the trigger (trig: the middle of its front), or straight along the gun above the guard (along)
export function firing(G) {
  const a = G.a, U = [0, Math.cos(a), -Math.sin(a)], F = [0, -Math.sin(a), -Math.cos(a)], ph = (G.phi ?? 24) * DEG, tip = (G.tip ?? 0) * DEG;
  const al0 = [Math.sin(ph), F[1] * Math.cos(ph), F[2] * Math.cos(ph)], along = unit(add(al0, U, Math.tan(tip))), palm0 = [-Math.cos(ph), F[1] * Math.sin(ph), F[2] * Math.sin(ph)], palm = unit(add(palm0, along, -dot(palm0, along)));
  return { base: H => baseFrom(H, along, palm, [0.03 + 0.012 * Math.cos(ph), G.tang[1] - 0.05, G.tang[2] - 0.005 + 0.03 * Math.sin(ph)]),
    starts: [0, 0.6].map(k => GRIP0.map((v, i) => i < 6 ? v * (1 - k) : v)),
    want(K) { const S = K.S, H = K.H; facing(K, G.face ?? 0.3, along, palm);
      // the web: on the gun, and as high as the tang
      K.r(1, K.low(H.web, 3)); let w = [0, 0, 0]; for (const i of H.web) for (let k = 0; k < 3; k++) w[k] += S.P[i * 3 + k] / H.web.length; K.r(0.5, (w[1] - G.tang[1]) * 1000 + 2); K.r(0.5, (w[0] - 0.003) * 1000);
      K.r(0.9, K.low(H.palmPts, 10)); K.r(0.7, K.low(H.heel, 6)); K.r(0.5, K.low(H.ball, 5));
      for (let d = 2; d < 5; d++) { onto(K, 1, d, [1, 2]); K.r(0.45, K.low(K.seg(d, 0), 3)); const u = unit(sub(S.J[d][3], S.J[d][2])); K.r(0.12, dot(u, U) * 57); K.r(0.1, Math.max(0, u[0] + 0.2) * 57); K.r(G.fold ?? 0.25, Math.max(0, dot(u, F) + 0.45) * 57); K.r(0.6, Math.max(0, S.J[d][3][0] + 0.012) * 1000); const fr = p => (dot(sub(p, G.o), F) - G.half) * 1000; K.r(0.6, Math.max(0, 7 - fr(S.J[d][2]))); K.r(0.3, Math.max(0, S.J[d][2][0] - 0.004) * 1000); K.r(0.3, Math.max(0, 3 - fr(S.J[d][1]))); }      // (round the front of it: never in between it and the palm)
      together(K, 0.8, 2, 4);
      // the middle finger tight up under the guard
      if (G.guard != null) K.r(0.4, (S.J[2][1][1] + H.rad[7] - G.guard - 0.001) * 1000);
      if (G.trig) { K.pt(0.8, K.skin(1, 2, 0.55), G.trig); const u = unit(sub(S.J[1][3], S.J[1][2])); K.r(0.12, (u[1]) * 57); K.r(0.08, (u[2] + 0.15) * 57); }
      if (G.along) { const u = unit(sub(S.J[1][3], S.J[1][0])); K.r(0.25, (u[1] - G.along.up) * 57); onto(K, 0.8, 1, [1, 2]); K.r(0.3, (S.J[1][2][1] - G.along.y) * 1000); K.r(0.15, S.J[1][3][0] < 0 ? 20 : 0); for (const k of [2, 3]) K.r(0.35, [0, 0, K.S.q ? 0 : 0, 0][k]); }
      // the thumb: down the left, on the gun, its tip just above the middle finger's end
      const tt = S.J[0][3], m = S.J[2][3]; onto(K, 0.8, 0, [1, 2]); K.r(0.35, K.gap(0, 2, 2, 2)); K.r(0.06, (tt[2] - m[2]) * 1000); for (const [p, x] of [[tt, 0.016], [S.J[0][2], 0.018]]) K.r(0.6, Math.max(0, p[0] + x) * 1000);      // (round the back of it to the left, not along the right)
      const td = unit(sub(tt, S.J[0][2])); K.r(0.05, (td[1] + 0.35) * 57); K.r(0.05, (td[2] + 0.85) * 57); } };
}
// THE OTHER HAND UNDER A HANDGUARD: the palm flat up against its underside, the heel on its left, the four fingers up its right side together, the thumb along its left, pointing forwards;
// its back edge against what's behind (back: the magazine's front), or as near z (at)
export function under(G) {
  const yaw = (G.yaw ?? 26) * DEG, rl = (G.roll ?? 12) * DEG, along = [Math.cos(yaw) * Math.cos(rl), Math.sin(rl), -Math.sin(yaw) * Math.cos(rl)], p0 = [-Math.sin(rl), Math.cos(rl), 0], palm = unit(add(p0, along, -dot(p0, along)));
  return { base: H => baseFrom(H, along, palm, [-0.01, G.bottom - 0.02, G.back - 0.045]),
    starts: [curl([0, 1, 0, 1, 1], [0, 5, 6, 3], [0, 5, 6, 3], [0, 5, 6, 3], [0, 5, 6, 3]), curl([0, 1, 0, 1, 1], [0, 4, 4, 2], [0, 4, 4, 2], [0, 4, 4, 2], [0, 4, 4, 2]), curl([0, 1, 0, 1, 1], [0, 7, 3, 2], [0, 7, 3, 2], [0, 7, 3, 2], [0, 7, 3, 2]),
      // (and a narrow or a round one: the palm further to the near side, so the fingers come up its far side)
      ...[[-1.5, 5, 5], [-2.5, 7, 4], [-3.5, 3, 6], [-1.5, 8, 2]].map(([v, k, m]) => { const x = curl([0, 1, 0, 1, 1], [0, k, m, 3], [0, k, m, 3], [0, k, m, 3], [0, k, m, 3]); x[3] = v; return x; })],
    want(K) { const S = K.S, H = K.H; facing(K, G.face ?? 0.3, along, palm); K.r(1, K.low(H.palmPts, 12)); K.r(0.5, K.low(H.ball, 4));
      // (its back edge: on the magazine)
      let bz = -9; for (const i of H.out) bz = Math.max(bz, S.P[i * 3 + 2]); for (const i of H.side[12]) bz = Math.max(bz, S.P[i * 3 + 2]); K.r(0.6, (bz - G.back) * 1000 + 0.5);
      for (let d = 1; d < 5; d++) { onto(K, 1, d, [1, 2]); K.r(0.4, K.low(K.seg(d, 0), 3)); const u = unit(sub(S.J[d][3], S.J[d][1])); K.r(0.1, (u[2] + (G.lean ?? 0)) * 57);
        // (up the far side of it: never folded beneath)
        const sd = (G.half ?? 0.022) + 0.5 * H.rad[d * 3 + 2]; for (const k of [2, 3]) K.r(0.7, Math.max(0, sd - S.J[d][k][0]) * 1000); K.r(0.25, Math.max(0, 0.75 - u[1]) * 57); }
      together(K, 1, 1, 4); const top = (d, y, w) => K.r(w, (S.J[d][3][1] - y) * 1000); top(2, G.top, 0.12); top(3, G.top, 0.12); top(1, G.top - (G.top - G.bottom) * (G.first ?? 0.3), G.first === 0 ? 0.3 : 0.08); for (let d = 1; d < 5; d++) K.r(1, Math.max(0, S.J[d][3][1] - G.top) * 1000);
      // the thumb along the left side, forwards
      onto(K, 0.9, 0, [1, 2]); const t = unit(sub(S.J[0][3], S.J[0][1])); K.r(0.12, (t[2] + 0.97) * 57); K.r(0.1, (t[1] - 0.2) * 57); K.r(0.4, Math.max(0, S.J[0][3][0] + 0.02) * 1000); K.r(0.35, Math.max(0, G.bottom + (G.thumb ?? 0.018) - S.J[0][3][1]) * 1000); K.r(0.25, Math.max(0, G.bottom + 0.006 - S.J[0][2][1]) * 1000); } };
}
// A PISTOL'S OTHER HAND, cupped under the firing one like a saucer (o: the firing hand as it's posed, its skin in the field already): the palm up under the grip and the little
// finger, the fingers together up round the outside of it, the thumb straight across the front below the little finger
export function cup(G, o) {
  const along = unit([0.94, G.up ?? 0.12, G.in ?? 0.3]), p0 = [G.tip ?? 0, 1, 0.05], palm = unit(add(p0, along, -dot(p0, along))), L = o.J[4], ring = o.J[3][0];
  return { base: H => baseFrom(H, along, palm, [G.x ?? -0.01, G.bottom - 0.02, G.z ?? 0.012]),
    starts: [[-1, 1, 1, 5], [2, 2, 2, 5], [-3, 0, 0, 7], [0, 3, 3, 5]].map(([th, c, k, m]) => curl([th, c, 0, 1, 1], [0, k, m, 2], [0, k, m, 2], [0, k, m, 2], [0, k, m, 2])),
    want(K) { const S = K.S, H = K.H; facing(K, G.face ?? 0.3, along, palm); K.r(1, K.low(H.palmPts, 12)); K.r(0.6, K.low(H.ball, 4)); K.r(0.5, K.low(H.heel, 5));
      for (let d = 1; d < 5; d++) { onto(K, 1, d, [1, 2]); K.r(0.5, K.low(K.seg(d, 0), 3)); K.r(0.5, Math.max(0, S.J[d][3][1] - ring[1] - 0.004) * 1000);
        // (beneath it, then up outside it: never up between it and the grip)
        K.r(0.5, Math.max(0, L[0][0] + 0.014 - S.J[d][3][0]) * 1000); K.r(0.5, Math.max(0, L[0][0] + 0.006 - S.J[d][2][0]) * 1000); K.r(0.5, Math.max(0, S.J[d][1][1] - L[0][1] + 0.014) * 1000); K.r(0.5, Math.max(0, S.J[d][0][1] - G.bottom + 0.008) * 1000); K.r(0.15, Math.max(0, ring[1] - 0.012 - S.J[d][3][1]) * 1000); }
      together(K, 1, 1, 4);
      const t = unit(sub(S.J[0][3], S.J[0][1])); onto(K, 0.9, 0, [1, 2]); K.r(0.15, (t[1] - 0.05) * 57); K.r(0.12, (t[0] - 0.9) * 57); const y = (L[1][1] + L[2][1]) / 2 - 0.017; K.r(0.3, (S.J[0][2][1] - y) * 1000); K.r(0.2, Math.max(0, S.J[0][3][2] - G.front) * 1000); } };
}
// A FIST ROUND A FRONT GRIP standing under the gun (o: its middle, half: how thick, top: the gun's underside, end: its bottom): the left palm on its left and back, the fingers round
// its front to the right, together, the first one up against the gun; the thumb round its back to meet them. A finger below its end keeps in line with the one above
// (phi: how far round to the gun's right the wrist is. 35 had the arm coming from the wrong side: Ronnie's palm lay under the MACHINE PISTOL's trigger and his forearm went through its magazine)
export function fist(G) {
  const ph = (G.phi ?? 35) * DEG, along = [-Math.sin(ph), 0, -Math.cos(ph)], palm = [Math.cos(ph), 0, -Math.sin(ph)], yaw = (G.up ?? 8) * DEG, al = unit(add(along, [0, 1, 0], Math.tan(yaw))), pa = unit(add(palm, al, -dot(palm, al))), [ox, , oz] = G.o;
  return { base: H => baseFrom(H, al, pa, [ox - (G.half + 0.02) * Math.cos(ph) + 0.01, G.top - 0.045, oz + (G.half + 0.02) * Math.sin(ph) + 0.01]),
    starts: [[0, 1, 1, 1, 1], [-3, 3, 0, 1, 1], [3, 3, 2, 1, 1]].flatMap(t => [[3, 5, 3], [6, 6, 3]].map(c => curl(t, [0, ...c], [0, ...c], [0, ...c], [0, ...c]))),
    want(K) { const S = K.S, H = K.H; facing(K, 0.07, al, pa); K.r(0.8, K.low(H.palmPts, 8)); K.r(0.5, K.low(H.ball, 4)); K.r(0.5, (S.J[1][1][1] + H.rad[4] - G.top) * 1000);
      for (let d = 1; d < 5; d++) { const y = S.J[d][2][1], on = Math.min(1, Math.max(0, (y - G.end) / 0.008)); for (const k of [1, 2]) K.r(on, K.low(K.seg(d, k), 3) - 0.1); K.r(0.4 * on, K.low(K.seg(d, 0), 3)); const f = (S.J[d][2][2] - oz + G.half) * 1000; K.r(0.5, Math.max(0, f + 4)); K.r(0.3, Math.max(0, ox + 0.006 - S.J[d][3][0]) * 1000); if (d > 1) { K.r(0.35 * (1 - on), (S.J[d][3][0] - S.J[d - 1][3][0]) * 1000); K.r(0.35 * (1 - on), (S.J[d][3][2] - S.J[d - 1][3][2]) * 1000); } }
      together(K, 0.8, 1, 4); const t = S.J[0][3]; K.r(0.8, K.low(K.seg(0, 1), 3)); K.r(0.5, K.low(K.seg(0, 2), 3)); K.r(0.3, Math.max(0, oz - t[2]) * 1000); K.r(0.15, Math.max(0, ox + 0.002 - t[0]) * 1000); K.r(0.2, Math.max(0, t[1] - G.top + 0.006) * 1000); } };
}
// ---- the guns (loose: its `mag` is the spare one a hand brings, modelled at the gun's own middle, not in its place: left out. pull: the front of the trigger, where the first finger goes as it fires, if it lies along the gun till then)
const RIFLE = { o: [0, 0, 0], half: 0.021, phi: 36, a: 0.44, tang: [0, 0.022, 0.014], guard: 0.004, along: { y: 0.036, up: 0.05 }, pull: [0, 0.019, -0.057] };
export const GUNS = {
  monstor: { R: RIFLE, L: { bottom: 0.037, top: 0.09, back: -0.160 } },
  baguette: { R: RIFLE, L: { bottom: 0.038, top: 0.09, back: -0.164 } },
  sausage: { R: RIFLE, L: { half: 0.025, bottom: 0.037, top: 0.09, back: -0.163 } },
  xbow: { loose: 1, R: { ...RIFLE, tang: [0, 0.018, 0.014] }, L: { roll: 2, bottom: -0.002, top: 0.026, half: 0.019, back: -0.180 } },
  gravy: { loose: 1, R: { ...RIFLE, along: null, pull: null, trig: [0, 0.019, -0.057] }, L: { grip: 1, phi: 5, up: 10, o: [0, -0.015, -0.115], half: 0.014, top: 0.027, end: -0.06 } },
  scotch: { loose: 1, R: RIFLE, L: { grip: 1, o: [0, -0.012, -0.322], half: 0.014, top: 0.033, end: -0.055 } },
  rpg: { loose: 1, R: RIFLE, L: { grip: 1, o: [0, -0.008, -0.261], half: 0.014, top: 0.031, end: -0.05 } },
  flamer: { R: RIFLE, L: { grip: 1, phi: 8, o: [0, -0.004, -0.291], half: 0.014, top: 0.036, end: -0.043 } },
  beans: { R: { o: [0, -0.03, 0], half: 0.02, phi: 45, a: 0.2, tang: [0, -0.01, 0.034], guard: -0.022, along: { y: 0.016, up: 0.05 }, pull: [0, -0.007, -0.043] }, L: { roll: 2, rise: 31, bottom: 0.007, top: 0.042, back: -0.262 } },
  cheese: { R: { o: [0, 0, 0], half: 0.021, phi: 36, a: 0.28, tang: [0, 0.014, 0.018], guard: -0.003, along: { y: 0.03, up: 0.05 }, pull: [0, 0.014, -0.057] }, L: { bottom: 0.03, top: 0.066, back: -0.16, half: 0.021, first: 0, yaw: 30, rise: 27 } },
  ketchup: { R: { o: [0, -0.025, 0.012], half: 0.022, phi: 30, a: 0.255, tang: [0, 0.017, 0.016], guard: -0.003, trig: [0, 0.012, -0.0375] }, C: { bottom: -0.073, front: -0.02, in: -0.5, tip: 0.6, up: 0.1 } },
  brown: { R: { o: [0, -0.025, 0.012], half: 0.022, phi: 30, a: 0.255, tang: [0, 0.017, 0.022], guard: -0.006, trig: [0, 0.012, -0.0375] }, L: { grip: 1, phi: 5, up: 10, o: [0, -0.006, -0.105], half: 0.011, top: 0.018, end: -0.028 } },
  mustard: { loose: 1, R: { o: [0, -0.03, 0.024], half: 0.02, phi: 45, a: 0.5, tang: [0, 0.01, 0.036], guard: -0.02, trig: [0, -0.004, -0.034] }, C: { bottom: -0.081, front: 0, in: -0.7, tip: 0.6, face: 0.8, up: 0.1, z: 0.03 } },
};
// THE SAME HAND IN YOUR OWN VIEW (key :V): turned along the barrel and its front a little up, in line with the forearm, which comes up to the gun from below and behind (about 0.3, 0.6, -0.73
// in the gun's space on everybody). Square across, as the others see it, the wrist had to make up 49 to 69 degrees of it, a sharp corner right in front of you; so, 28 to 39
// (rise: how far up its front goes: more for the SHOTGUN and the SMG, whose arm comes up steeper)
// (RISE, FACE: for somebody the sum leaves off the slant: RISE=27 FACE=0.7, as Connor, Ben and Aidan W were for the crossbow. 40 degrees of wrist at most: tests/fparms.test.mjs)
const EV = globalThis.process ? process.env : {}; export const own = (L) => ({ ...L, yaw: 66, roll: +(EV.RISE || L.rise || 22), face: +(EV.FACE || 0.3), lean: 0.45 });
