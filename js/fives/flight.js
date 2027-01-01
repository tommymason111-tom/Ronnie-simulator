// THE FLIGHT IN, for KICK ABOUT's opening (js/fives/opening.js): low over the car park, over the cafe's queue, past the huts and the skatepark, up over the green fence and down to the
// players, all in one. A smooth line through these, in metres; how fast (only against each other) at each moment; what it's looking at when.
//   const T = flyAt(t, tall, p, l)     where it is, what it's looking at; -> how wide the lens is
import * as THREE from 'three';
import { CAFE } from '../levels/outplay.js';
const { min, max } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, by = (a, b, y) => { const [x, z] = CAFE(a, b); return [x, y, z]; }, see = (t, a, b, y) => [t, ...by(a, b, y)];
export const FLY = { T: 7.3, IN: 4.6, NEAR: 5.3,      // (IN: where the short one joins it. NEAR: the blades of grass)
  path: [by(1.5, 29.5, 3.9), by(3.6, 23, 3.1), by(4.7, 16.5, 2.75), by(5.2, 10.5, 2.5), by(7.4, 6.6, 2.75), by(11.3, 2.0, 3.25), [67.4, 3.35, 64.9], [59.5, 3.45, 59.6], [52.3, 3.9, 50.5], [49.8, 4.7, 38.5], [46, 6.4, 26], [39.5, 8.3, 15.5], [31, 8.3, 9.5], [22.5, 6.3, 7], [15, 4.0, 6.6], [10.8, 2.9, 7]],      // (in by halfway: no floodlight's mast in the way)
  speed: [[0, 5], [1.0, 7.5], [2.2, 10], [3.4, 12.5], [4.6, 23], [5.4, 19], [6.3, 9], [7.3, 2]],
  look: [see(0, 7.2, 8, 0.7), see(0.9, 6.0, 4, 0.9), see(1.6, 4.9, 0, 1.15), [2.3, 68, 1.3, 65.5], [2.9, 57, 1.4, 58.5], [3.5, 49.5, 1.4, 47.5], [4.1, 48.5, 1.5, 32], [4.6, 36, 1.4, 15], [5.0, 20, 1.2, 5], [6.0, 2, 0.5, -0.4], [7.3, -1.6, 0.6, -1.4]] };
class Line {      // (a centripetal curve through points, by how far along it)
  constructor(P) { this.c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p)), false, 'centripetal'); this.c.arcLengthDivisions = 400; this.len = this.c.getLength(); }
  at(k, out) { return this.c.getPointAt(clamp(k, 0, 1), out); }
}
// how far along by now: the speeds added up, once
function run(S, T, N = 256) { const v = (t) => { let i = 0; while (i < S.length - 2 && t > S[i + 1][0]) i++; const [a, p] = S[i], [b, q] = S[i + 1]; return p + (q - p) * sm((t - a) / (b - a)); }, D = new Float32Array(N + 1); for (let i = 1; i <= N; i++) D[i] = D[i - 1] + v((i - 0.5) / N * T); const e = D[N]; for (let i = 0; i <= N; i++) D[i] /= e; return (t) => { const x = clamp(t / T, 0, 1) * N, i = min(N - 1, x | 0); return D[i] + (D[i + 1] - D[i]) * (x - i); }; }
// numbers with times on, joined up smoothly (each keeps the slope of its neighbours)
export function keyed(K, t, out) { const n = K.length; if (t <= K[0][0]) return out.set(K[0][1], K[0][2], K[0][3]); if (t >= K[n - 1][0]) return out.set(K[n - 1][1], K[n - 1][2], K[n - 1][3]); let i = 0; while (t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, s = (j, k) => (j <= 0 || j >= n - 1 ? 0 : (K[j + 1][k] - K[j - 1][k]) / (K[j + 1][0] - K[j - 1][0])), f = (k) => { const m0 = s(i, k) * h, m1 = s(i + 1, k) * h, p = a[k], q = b[k]; return (((2 * p - 2 * q + m0 + m1) * u + 3 * q - 3 * p - 2 * m0 - m1) * u + m0) * u + p; }; return out.set(f(1), f(2), f(3)); }
let line = null, along = null;
export function flyAt(t, tall, p, l) { line = line || new Line(FLY.path); along = along || run(FLY.speed, FLY.T); line.at(along(t), p); keyed(FLY.look, t, l); const k = sm((t - 3.5) / 2.5); return tall ? 57 - 3 * k : 44 - 5 * k; }
void max;
