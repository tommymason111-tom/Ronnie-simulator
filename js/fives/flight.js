// THE FLIGHT IN, for KICK ABOUT's opening (js/fives/opening.js), all one move: from over the main road, past the WATERSIDE FARM sign with a car turning in, down in front of the sports
// centre, through the car park to the cafe's queue, by the huts, along the skatepark and the grey walkway, over the green fence and down to the two passing. Never in a hurry, never a cut.
//   const T = flyAt(t, tall, p, l)     where it is, what it's looking at; -> how wide the lens is
//   FLY.T how long; FLY.IN where the short one joins it; FLY.NEAR when the blades of grass are wanted, FLY.THERE the twelve on the pitch (it's turned away from them just then), FLY.LEFT the car park's behind it for good; FLY.cues when it gets to each lot of people (js/levels/outplay.js)
// tests/flight.test.mjs says how fast it goes and turns, and how long each place is in the middle of the picture.
import * as THREE from 'three';
const { min } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// [x, y, z,  metres a second there,  what it's looking at there (none: on its way from the last to the next),  a name]
export const WAY = [
  [185.6, 3.0, 79, 5.2, [174.0, 2.6, 61.6], 'doors'],
  [184.5, 3.3, 88.5, 6.4, [173.4, 2.4, 61.7]],
  [180.9, 3.7, 105, 9.6, [164.2, 2.2, 87.7]],
  [172, 4.5, 120.3, 8.6, [153.5, 2.0, 112.8], 'gate'],
  [165.6, 4.2, 119.9, 5.4, [152.9, 1.9, 114.0]],
  [159.6, 3.8, 118.8, 5.6, [147.4, 1.9, 112.0]],
  [152.6, 3.6, 117.4, 8.9, [136.9, 1.6, 108.5]],
  [144.4, 3.5, 115, 9.5, [124.5, 1.6, 101.6]],
  [136, 3.4, 111.7, 8.8, [117.9, 1.8, 93.0]],
  [129, 3.4, 106.6, 6.2, [117.4, 2.3, 74.3], 'centre'],
  [123.4, 3.4, 100.8, 6.2, [117, 2.2, 73.3]],
  [115.8, 3.7, 93, 9.8, [103, 1.7, 72.5]],
  [104, 3.3, 85, 9.8, [84.5, 1.5, 66]],
  [95, 3.1, 78.8, 6.2, [78.3, 1.5, 62.6], 'cafe'],
  [88.8, 2.9, 74, 6.1, [75.5, 1.5, 63.8]],
  [81.5, 3.0, 70, 8.6, [61.5, 1.5, 63.5], 'huts'],
  [73.2, 2.8, 67.8, 9.4, [55.5, 1.3, 54]],
  [64.5, 2.8, 60.5, 8.6, [54, 1.2, 37], 'skate'],
  [57.5, 3.6, 49.5, 6, [54.5, 1.1, 28]],
  [51.5, 4.5, 39, 6.2, [48.5, 1.2, 21]],
  [46.4, 6.2, 29.5, 9.2, [36, 1.3, 11.5]],
  [40.6, 8.0, 20.5, 6, [30, 1.3, 7], 'walk'],
  [34.2, 8.3, 13, 6.2, [22, 1.2, 3.4]],
  [26.5, 7.0, 9, 9.4, [8, 0.8, 0.5]],
  [18, 4.6, 7, 8, [0, 0.6, -0.8], 'near'],
  [10.8, 2.9, 7, 2.6, [-1.6, 0.6, -1.4]]];

const N = 1200, n = WAY.length, line = new THREE.CatmullRomCurve3(WAY.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'); line.arcLengthDivisions = 1800;
const L = line.getLengths(), len = L[1800], S = WAY.map((p, i) => { const k = i / (n - 1) * 1800, a = min(1799, k | 0); return L[a] + (L[a + 1] - L[a]) * (k - a); });      // (how far along each of them is)
const speed = (s) => { let i = 0; while (i < n - 2 && s > S[i + 1]) i++; return WAY[i][3] + (WAY[i + 1][3] - WAY[i][3]) * sm((s - S[i]) / (S[i + 1] - S[i])); };
// how far along by each moment: N steps of the whole, the same in time
const AT = new Float32Array(N + 1), M = 6000, D = new Float64Array(M + 1); for (let i = 1; i <= M; i++) D[i] = D[i - 1] + len / M / speed((i - 0.5) / M * len);
const when = (s) => { const k = clamp(s / len, 0, 1) * M, a = min(M - 1, k | 0); return D[a] + (D[a + 1] - D[a]) * (k - a); }, T = D[M];
for (let i = 1, j = 0; i <= N; i++) { const t = i / N * T; while (j < M - 1 && D[j + 1] < t) j++; AT[i] = min(len, (j + (t - D[j]) / (D[j + 1] - D[j])) / M * len); }
const LOOK = WAY.map((p, i) => p[4] && [when(S[i]), ...p[4]]).filter(Boolean), named = {}; WAY.forEach((p, i) => { if (p[5]) named[p[5]] = when(S[i]); });
export const FLY = { T, IN: named.skate - 0.6, NEAR: named.near - 1.5, THERE: named.skate + 0.6, LEFT: named.walk - 1, named, cues: { doors: 0.4, gate: named.gate - 7.5, centre: named.centre - 1.2, cafe: named.cafe - 0.3, huts: named.huts - 1, skate: named.skate + 0.3 } };
// numbers with times on, joined up smoothly (each keeps the slope of its neighbours)
export function keyed(K, t, out) { const n = K.length; if (t <= K[0][0]) return out.set(K[0][1], K[0][2], K[0][3]); if (t >= K[n - 1][0]) return out.set(K[n - 1][1], K[n - 1][2], K[n - 1][3]); let i = 0; while (t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, s = (j, k) => (j <= 0 || j >= n - 1 ? 0 : (K[j + 1][k] - K[j - 1][k]) / (K[j + 1][0] - K[j - 1][0])), f = (k) => { const m0 = s(i, k) * h, m1 = s(i + 1, k) * h, p = a[k], q = b[k]; return (((2 * p - 2 * q + m0 + m1) * u + 3 * q - 3 * p - 2 * m0 - m1) * u + m0) * u + p; }; return out.set(f(1), f(2), f(3)); }
// which way it's facing, a picture at a time, with the corners rubbed off: a head that turns, not one that's snapped round
const F = 60, Q = Math.ceil(T * F) + 1, yaw = new Float32Array(Q), pit = new Float32Array(Q), far = new Float32Array(Q);
const place = (t, p) => { const x = clamp(t / T, 0, 1) * N, i = min(N - 1, x | 0); return line.getPointAt(clamp((AT[i] + (AT[i + 1] - AT[i]) * (x - i)) / len, 0, 1), p); };
{ const p = new THREE.Vector3(), l = new THREE.Vector3(); for (let i = 0; i < Q; i++) { place(i / F, p); keyed(LOOK, i / F, l).sub(p); const h = Math.hypot(l.x, l.z); let y = Math.atan2(l.x, l.z); if (i) y += 2 * Math.PI * Math.round((yaw[i - 1] - y) / (2 * Math.PI)); yaw[i] = y; pit[i] = Math.atan2(l.y, h); far[i] = l.length(); }
  for (const A of [yaw, pit, far]) for (const r of [26, 20, 14]) { const B = A.slice(); for (let i = 0; i < Q; i++) { const w = min(r, i, Q - 1 - i); let s = 0; for (let j = -w; j <= w; j++) s += B[i + j]; A[i] = s / (2 * w + 1); } } }
export function flyAt(t, tall, p, l) { place(t, p); const x = clamp(t, 0, T) * F, i = min(Q - 2, x | 0), u = min(1, x - i), q = (A) => A[i] + (A[i + 1] - A[i]) * u, y = q(yaw), e = q(pit), d = q(far); l.set(p.x + Math.sin(y) * Math.cos(e) * d, p.y + Math.sin(e) * d, p.z + Math.cos(y) * Math.cos(e) * d); const k = sm((t - named.walk) / 3.5); return tall ? 57 - 3 * k : 44 - 5 * k; }
