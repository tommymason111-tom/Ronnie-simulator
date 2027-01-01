// WHAT'S ONLY SEEN FROM CLOSE TO, outside the Astro: the front of the cafe, the kerb of the car park, grass at the edges of the paths. For KICK ABOUT's opening, which
// comes in low over the car park, past the cafe and the huts. Not in the match at all: a file of its own, assets/cage/outside.bin (build.mjs writes it, js/levels/outside.js puts it up).
import { rnd, reseed } from './shapes.mjs'; import { curve } from './heap.mjs';
import { P, V, far, lerp } from './plan.mjs'; import { onWall, sides } from './place.mjs'; import { closeUp } from './grounds.mjs'; import { KINDS } from './motor.mjs';
import { wayin, LEFT, RIGHT } from './wayin.mjs'; import { front, mine, SIZE, at as centreAt } from './centre.mjs';
const { sin, cos, PI, abs, min, max, hypot, round } = Math, R = (a, b) => a + (b - a) * rnd(), r2 = (v) => +v.toFixed(2);
// where the camera goes (js/fives/flight.js on the opening's branch), near enough
export const WAY = [[185.6, 79], [184.5, 88.5], [180.9, 105], [172, 120.3], [165.6, 119.9], [159.6, 118.8], [152.6, 117.4], [144.4, 115], [136, 111.7], [129, 106.6], [123.4, 100.8], [115.8, 93], [104, 85], [95, 78.8], [88.8, 74], [81.5, 70], [73.2, 67.8], [64.5, 60.5], [57.5, 49.5], [51.5, 39], [46.4, 29.5]];
const offLine = (L, p) => { let d = 1e9; for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], x = b[0] - a[0], z = b[1] - a[1], t = max(0, min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / (x * x + z * z || 1))); d = min(d, hypot(p[0] - a[0] - x * t, p[1] - a[1] - z * t)); } return d; };
const within = (q, x, z) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) !== (q[j][1] > z) && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };

const THROAT = (p) => offLine([LEFT[0], RIGHT[0]], p) < 1.6;      // (THROAT: where it meets the car park: no kerb across that)
export function outside({ w, g, bulb, land, built, play, leaf, hung, panes }) {
  reseed(77);
  const q = P.cafe, F = sides(q).map(s => onWall(...s)).sort((a, b) => b.l - a.l).find(s => s.n[0] * V[0] + s.n[1] * V[1] > 0.8), L = F.l, h0 = L * 0.18, mid = h0 + 0.95;      // (where the old hatch was: who stands there still asks)
  const near = closeUp({ w, g, bulb }), yard = near.spots;
  const way = wayin({ w, g, bulb }), fr = front({ w: built, p: play, l: leaf, h: hung, k: panes, g, bulb }); land = [...land, ...g.list];
  // ---- grass: tufts of it where it meets something, and here and there; what's on top there says if it's grass at all (the land's own list)
  const top = (x, z) => { for (let i = land.length - 1; i >= 0; i--) { const e = land[i]; if (e.of === 'shade') continue; if (e.w ? (e.c_ = e.c_ || curve(e.q), offLine(e.c_, [x, z]) < e.w / 2) : within(e.q, x, z)) return e; } return null; }, GREEN = { meadow: 1, rough: 1, mown: 1, lawn: 1 }, grass = (x, z) => { const e = top(x, z); return !!e && !!GREEN[e.of]; }, blds = [P.cafe, P.hut1, P.hut2, [[-SIZE.white, 0], [SIZE.front, 0], [SIZE.front, SIZE.back], [-SIZE.white, SIZE.back]].map(p => centreAt(...p))], tufts = [];
  for (let x = 36; x < 176; x += 0.36) for (let z = 36; z < 156; z += 0.36) { const X = x + R(-0.17, 0.17), Z = z + R(-0.17, 0.17), d = offLine(WAY, [X, Z]); if (d > (x > 100 ? 11 : 13) || blds.some(b => within(b, X, Z)) || THROAT([X, Z]) || !grass(X, Z)) continue; let edge = false; for (let k = 0; k < 6 && !edge; k++) { const t = k / 6 * 2 * PI; edge = !grass(X + cos(t) * 0.3, Z + sin(t) * 0.3) || blds.some(b => within(b, X + cos(t) * 0.35, Z + sin(t) * 0.35)); } if (!edge && rnd() > (x > 100 ? 0.42 : 0.5) * max(0, 1 - d / 13)) continue; tufts.push([r2(X), r2(Z), rnd() * 6.28, edge ? R(0.05, 0.12) : R(0.03, 0.07), rnd()]); }
  tufts.push(...near.weeds);
  // ---- where things are, for whoever's out there
  return { tufts, spots: { way: WAY, yard, entrance: way.spots, centre: fr.spots, hatch: { front: F.at(mid, 0, 0.75).map(r2), yaw: r2(F.ry + PI), inside: F.at(mid, 0, -0.55).map(r2), counter: F.at(mid, 1.03, 0.3).map(r2) }, door: F.at(L * 0.72 + 0.5, 0, 1.2).map(r2), walks: Object.fromEntries(['path1', 'path2', 'path3', 'path4', 'track'].map(k => [k, P[k].map(p => p.map(r2))])) } };
}
// the driver's door of each car, where you'd stand to open it, and its boot: [x, z, which way the car faces, boot x, boot z]
// which cars the camera goes close by, in the order it comes to them; and the ones a little further off. (The rest are the ground's own)
export const closeBy = (cars) => { const L = cars.map((c, i) => { let d = 1e9, t = 0, s = 0; for (let k = 0; k + 1 < WAY.length; k++) { const [a, b] = [WAY[k], WAY[k + 1]], l = far(a, b), u = max(0, min(1, ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / l / l)), e = far(c, lerp(a, b, u)); if (e < d) { d = e; t = s + u * l; } s += l; } const e = P.hallwhite; return { i, d: d * (offLine([e[3], e[0]], c) < 9 || offLine([e[2], e[3]], c) < 9 ? 0.5 : 1), t }; }).sort((a, b) => a.d - b.d); return { near: L.slice(0, 38).sort((a, b) => a.t - b.t), mid: L.slice(38, 74).sort((a, b) => a.t - b.t) }; };
export const doors = (cars) => cars.map(([x, z, ry, , , k]) => { const s = sin(ry), o = cos(ry), at = (u, v) => [r2(x + u * o + v * s), r2(z - u * s + v * o)]; return [...at(-KINDS[k].W / 2 - 0.45, 0.1), r2(ry), ...at(0, -KINDS[k].L / 2 - 0.5)]; });
void abs; void round;
