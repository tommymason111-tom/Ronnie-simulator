// What's a long way off from Waterside Farm (docs/kickabout/astro.md), for tools/cage/build.mjs: flat shapes, coloured once for the early evening and once for
// night, paler the further off. South (-z): fields, hedges, the town's roofs, the estuary, hills. North: golf, woods, low hills. West (+x): the refinery
import { hex, rnd, reseed, mix } from './shapes.mjs';
const { PI, sin, cos, min, max, round } = Math, R = (a, b) => a + (b - a) * rnd(), D = PI / 180;
// az: degrees round from the far end (-z), towards the skatepark's side (+x)
export const at = (az, r, y) => [sin(az * D) * r, y, -cos(az * D) * r];
export function farOff({ A }) {
  reseed(67); const far = { v: [], i: [] }, glow = { v: [], i: [] }, HAZE = [0.52, 0.56, 0.64], NH = [0.016, 0.022, 0.038];
  const put = (p, c, uv, em = 0) => (far.v.push({ p, c, d: c.map((v, i) => em ? v : NH[i] * 0.6 + v * 0.06), uv: uv || null, em }), far.v.length - 1), tone = (c, r) => mix(hex(c), HAZE, min(0.86, 1 - Math.exp(-r / 820)));
  const bulb = (p, s, c, kind = 0) => { const k = glow.v.length; for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) glow.v.push({ p, q, s: [s, s], c: hex(c), kind }); glow.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  // hills: a line of them along the sky
  const ridge = (a0, a1, r, h, c, step = 2.5) => { const n = round((a1 - a0) / step), k = far.v.length; for (let i = 0; i <= n; i++) { const az = a0 + (a1 - a0) * i / n, y = h(az); put(at(az, r, -3), tone(c, r * 1.25)); put(at(az, r, y), tone(c, r)); } for (let i = 0; i < n; i++) { const q = k + i * 2; far.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } };
  const wob = (az, a, b, c) => a * sin(az * 0.05 + b) + c * sin(az * 0.17 + b * 2) + c * 0.5 * sin(az * 0.43 + b);
  ridge(-75, 75, 980, (az) => 15 + wob(az, 5, 0.6, 2.4), 0x6f8a92); ridge(95, 265, 980, (az) => 30 + wob(az, 11, 2, 4), 0x5c7a5c); ridge(112, 236, 820, (az) => 15 + wob(az, 6, 3.3, 4) + 9 * Math.exp(-(((az - 205) / 26) ** 2)), 0x4e7048);
  // the estuary: a bright strip between the town and the hills
  { const k = far.v.length; for (let i = 0; i <= 20; i++) { const az = -66 + 132 * i / 20; put(at(az, 940, 1.2), [0.62, 0.68, 0.76]); put(at(az, 940, 5.2), [0.74, 0.76, 0.8]); } for (let i = 0; i < 20; i++) { const q = k + i * 2; far.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } }
  // trees in lines, off the one picture: [from az, to, how far, how tall, colour]
  const LN = A.leaves.line, line = (a0, a1, r, h, c, r1 = r) => { const n = max(2, round((a1 - a0) / 5)), k = far.v.length; let u = R(0, 1); for (let i = 0; i <= n; i++) { const t = i / n, az = a0 + (a1 - a0) * t, q = r + (r1 - r) * t; u += i ? (a1 - a0) / n * D * q / (h * 5.3) : 0; put(at(az, q, -1), mix(tone(c, q), [0, 0, 0], 0.3), [u, 1]); put(at(az, q, h), tone(c, q), [u, 0]); } for (let i = 0; i < n; i++) { const q = k + i * 2; far.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } void LN; };
  // the town: little houses in rows, roofs red and grey, a few flats among them. Then trees in front of them
  const house = (az, r, w, h, c, roof, em) => { const a = at(az, r, 0), t = [cos(az * D), 0, sin(az * D)], P = (u, y) => [a[0] + t[0] * u, y, a[2] + t[2] * u], k = far.v.length, W = tone(c, r), Q = tone(roof, r), rh = h > 11 ? 0 : h * 0.55; for (const u of [-w / 2, w / 2]) { put(P(u, -1), W); put(P(u, h), W); } far.i.push(k, k + 2, k + 3, k, k + 3, k + 1); if (rh) { const e = far.v.length; put(P(-w / 2 - 0.4, h), Q); put(P(w / 2 + 0.4, h), Q); put(P(w / 2 - w * 0.12, h + rh), mix(Q, [1, 1, 1], 0.08)); put(P(-w / 2 + w * 0.12, h + rh), mix(Q, [1, 1, 1], 0.08)); far.i.push(e, e + 1, e + 2, e, e + 2, e + 3); } if (em) bulb(P(R(-w / 3, w / 3), h * 0.55), 2.4, 0xffc888, 9); };
  const WALL = [0xe8dccb, 0xd8cdbd, 0xc9a68c, 0xb98a70, 0xf0eadf, 0xd6c0a6], ROOF = [0x9a5a48, 0x84504a, 0x6c6468, 0x7c5a50, 0x5e6068, 0xa86a50];
  for (const [r, n, a0, a1] of [[860, 74, -64, 62], [760, 70, -58, 58], [660, 58, -52, 50]]) { for (let i = 0; i < n; i++) house(a0 + (a1 - a0) * (i + R(-0.3, 0.3)) / n, r + R(-20, 20), R(11, 22), rnd() < 0.06 ? R(14, 24) : R(5, 7), WALL[i % 6], ROOF[(i * 5) % 6], rnd() < 0.34); line(a0 - 3, a1 + 3, r - 34, R(6.5, 8.5), 0x5d7350); }
  line(-120, 78, 470, 7.5, 0x66784e, 540); line(-62, 34, 380, 6.5, 0x7c8a66, 330); line(20, 84, 300, 6, 0x7a8862, 420); line(-150, -70, 420, 9, 0x6a7a56); line(70, 120, 520, 8, 0x64764e);
  line(104, 250, 690, 16, 0x4c6440); line(120, 262, 560, 11, 0x536b42); line(150, 238, 420, 9, 0x5b7344); for (let i = 0; i < 46; i++) house(R(118, 232), R(700, 790), R(10, 20), R(5, 7) + (i % 3) * 3, WALL[i % 6], ROOF[(i * 5) % 6], rnd() < 0.5);
  // the refinery, far off to the west: tanks, chimneys, its lights, and the flare
  for (let i = 0; i < 9; i++) house(79 + i * 2.1, 890, R(20, 34), R(10, 15), 0xb9bdc2, 0x8d9298, false); for (const [az, h, w] of [[81, 46, 3.4], [84.6, 58, 4], [86, 40, 3], [90, 66, 4.2], [93.4, 50, 3.4], [96, 36, 3]]) { house(az, 880, w, h, 0xaeb2b8, 0, false); bulb(at(az, 878, h + 1), 5, 0xff4030, 8); for (let k = 1; k < 4; k++) bulb(at(az, 878, h * k / 4), 2.6, 0xffc070, 0); } bulb(at(90, 876, 70), 13, 0xff9040, 5); for (let i = 0; i < 26; i++) bulb(at(R(78, 99), 876, R(3, 18)), 2.6, i % 4 ? 0xffd090 : 0xe8f0ff, 0);
  // street lights along the road, over by the trees; stars, for night
  for (const [x, z] of [[62, 216], [92, 188], [122, 160], [156, 130], [190, 102], [224, 76], [258, 50]]) bulb([x + 2, 8.1, z + 2.4], 2.6, 0xffe2b0, 10); for (let i = 0; i < 90; i++) { const az = R(-180, 180), el = R(6, 64), r = 900; bulb([sin(az * D) * r * cos(el * D), r * sin(el * D), -cos(az * D) * r * cos(el * D)], R(1.6, 3), i % 5 ? 0x9ab0d8 : 0xffe0b8, 6); }
  return { far, glow, bulb };
}
