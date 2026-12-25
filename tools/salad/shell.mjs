// THE SALAD BOWL's inside: exactly what the match says it is (js/salad/sim.js room() and out()), walked round and felt for, never retyped, so what's drawn is what
// a car drives on. tools/salad/bowl.mjs puts it in the file
import { BOWL, room, out } from '../../js/salad/sim.js';
import { lerp, add, norm, sub, clamp } from './solid.mjs';
const { abs, max, min, sqrt, sin, cos, PI, hypot, SQRT2, round } = Math, N = [0, 0, 0], way = (p) => [...out(p[0], p[1], p[2], N)];
const { L, H, GW, GH, GD } = BOWL;
// how far along `d` from p till the bowl's edge (p is outside it, or inside: going out)
const feel = (p, d, far, inside) => { let a = 0, b = far; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, q = add(p, d, m); if ((room(...q) > 0) === inside) a = m; else b = m; } return (a + b) / 2; };
// put it on the wall it's nearest
export const settle = (p) => { for (let i = 0; i < 12; i++) { const d = room(...p); if (abs(d) < 1e-6) break; p = add(p, way(p), -d); } return p; };

export function shell({ ribs = 40 } = {}) {
  // round the outside, half way up: a step at a time along the wall, back on to it each time
  const y = H / 2, line = []; { let p = settle([BOWL.W, y, 0]); const p0 = p, ds = 0.05; for (let i = 0; i < 20000; i++) { const n = way(p); line.push({ p, n: norm([n[0], 0, n[2]]) }); p = settle(add(p, [n[2], 0, -n[0]], ds)); if (i > 100 && hypot(...sub(p, p0)) < ds * 0.8) break; } }
  let s = 0; line.forEach((c, i) => { if (i) s += hypot(...sub(c.p, line[i - 1].p)); c.s = s; }); const LEN = s + hypot(...sub(line[0].p, line[line.length - 1].p));
  // the columns: never more than 2.1 m or 9 degrees apart (closer by the posts, where the curve flattens out), one at each rib, and one exactly at each post
  const want = new Set([0]); for (let i = 0; i < ribs; i++) want.add(round((i + 0.5) / ribs * line.length) % line.length); line.forEach((c, i) => { const q = line[(i + 1) % line.length]; if (abs(c.p[2]) > L - 0.01) for (const x of [-GW, GW]) if ((c.p[0] - x) * (q.p[0] - x) <= 0 && c.p[0] !== q.p[0]) { c.p = [x, y, c.p[2]]; c.post = 1; want.add(i); } });
  const keep = [...want].sort((a, b) => a - b), cols = []; keep.forEach((a, k) => { const b = k + 1 < keep.length ? keep[k + 1] : line.length; cols.push(line[a]); let last = a; for (let i = a + 1; i < b; i++) { const c = line[i], q = line[last], left = (b === line.length ? LEN : line[b].s) - c.s; const near = abs(c.p[2]) > L - 0.01 && abs(c.p[0]) < GW + 3.6 && abs(c.p[0]) > GW; if (left > (near ? 0.2 : 0.5) && (c.s - q.s > (near ? 0.42 : 2.1) || c.n[0] * q.n[0] + c.n[2] * q.n[2] < cos(9 * PI / 180))) { cols.push(c); last = i; } } });
  cols.push({ ...cols[0], s: LEN });
  // how round it is where the wall meets the floor there (or the roof): felt from the corner, slantwise
  const round0 = (c, yy, up) => { const k = [c.p[0], yy, c.p[2]], d = norm([c.n[0], up, c.n[2]]), q = add(k, d, 1e-4); if (room(...q) > 0) return 0; return feel(k, d, 4, false) / (SQRT2 - 1); };
  // each column from the floor up: rows of { p, h (how far up the wall it is, along it), k (0 the curve at the bottom, 1 the glass, 2 the curve at the top) }
  const A = 9, B = 6, rows = []; for (const c of cols) {
    const mouth = abs(c.p[2]) > L - 0.01 && abs(c.p[0]) < GW - 1e-6, r = mouth ? 0 : round0(c, 0, 1), R = round0(c, H, -1), col = [], at = (d, yy) => add([c.p[0], yy, c.p[2]], c.n, d);
    for (let j = 0; j <= A; j++) { const f = j / A * PI / 2, p = at(r * (1 - sin(f)), r * (1 - cos(f))); col.push({ p: r > 0.02 ? settle(p) : p, h: 4.712 * j / A, k: 0 }); }
    for (let j = 1; j <= 3; j++) col.push({ p: at(0, lerp(r, GH, j / 3)), h: 4.712 + (GH - 3) * j / 3, k: 1 }); for (let j = 1; j <= 4; j++) { const yy = lerp(GH, H - R, j / 4); col.push({ p: at(0, yy), h: yy + 1.712, k: 1 }); }
    for (let j = 1; j <= B; j++) { const f = j / B * PI / 2; col.push({ p: settle(at(R * (1 - cos(f)), H - R + R * sin(f))), h: H - R + 1.712 + R * f, k: 2 }); }
    col.r = r; col.mouth = mouth; rows.push(col); }
  const pt = (c, j) => rows[c][j].p;
  // the wall as triangles: { p, n, s, h, half }
  const wall = { v: [], i: [] }, J = rows[0].length; for (let c = 0; c < rows.length; c++) for (let j = 0; j < J; j++) { const q = rows[c][j], g = way(add(q.p, rows[c].r < 0.3 && j <= A ? cols[c].n : way(q.p), 0.03)); wall.v.push({ p: q.p, n: g, s: cols[c].s, h: q.h, k: q.k, j }); }
  const GHROW = A + 3; for (let c = 0; c + 1 < rows.length; c++) { const mouth = abs(cols[c].p[2]) > L - 0.01 && abs(cols[c + 1].p[2]) > L - 0.01 && abs((cols[c].p[0] + cols[c + 1].p[0]) / 2) < GW; for (let j = mouth ? GHROW : 0; j + 1 < J; j++) { const a = c * J + j, b = a + J; if (hypot(...sub(pt(c, j), pt(c, j + 1))) + hypot(...sub(pt(c + 1, j), pt(c + 1, j + 1))) < 1e-3) continue; wall.i.push(a, b + 1, b, a, a + 1, b + 1); } }
  // a flat bit inside a ring of spots, in rings towards the middle line
  const flat = (ring, up) => { const v = [], i = [], T = [0, 0.05, 0.16, 0.4, 0.7, 1], n = ring.length; for (const t of T) for (const p of ring) v.push({ p: [lerp(p[0], 0, t), p[1], lerp(p[2], clamp(p[2], -14, 14), t)], n: [0, up, 0], e: t }); for (let k = 0; k + 1 < T.length; k++) for (let a = 0; a + 1 < n; a++) { const q = k * n + a; up > 0 ? i.push(q, q + 1, q + n + 1, q, q + n + 1, q + n) : i.push(q, q + n + 1, q + 1, q, q + n, q + n + 1); } return { v, i }; };
  const floor = flat(rows.map(c => c[0].p.slice()), 1), roof = flat(rows.map(c => c[J - 1].p.slice()), -1);
  // the goals: a box each, felt from inside
  const goals = { v: [], i: [] }; for (const e of [-1, 1]) {
    const o = [0, 2, e * (L + GD / 2)], x = feel(o, [1, 0, 0], 20, true), top = 2 + feel(o, [0, 1, 0], 20, true), z = e * (L + GD / 2 + feel(o, [0, 0, e], 20, true)), z0 = e * L, q = (a, b, c, d, n, w, h, f) => { const k = goals.v.length, U = max(1, round(w / 1.2)), V = max(1, round(h / 1.2)); for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) goals.v.push({ p: add(add(a, sub(b, a), i / U), sub(d, a), j / V), n, u: [w * i / U, h * j / V], f, e }); for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const m = k + j * (U + 1) + i; goals.i.push(m, m + 1, m + U + 2, m, m + U + 2, m + U + 1); } void c; };
    q([-e * -x, 0, z], [-e * x, 0, z], 0, [-e * -x, top, z], [0, 0, -e], 2 * x, top, 0); for (const s of [-1, 1]) { const a = [s * x, 0, s * e > 0 ? z0 : z], b = [s * x, 0, s * e > 0 ? z : z0]; q(a, b, 0, [a[0], top, a[2]], [-s, 0, 0], abs(z - z0), top, 1); }
    { const a = [-x, top, e > 0 ? z0 : z], b = [x, top, a[2]]; q(a, b, 0, [-x, top, e > 0 ? z : z0], [0, -1, 0], 2 * x, abs(z - z0), 2); }
    { const k = floor.v.length; for (const [X, Z] of [[-x, z0], [x, z0], [x, z], [-x, z]]) floor.v.push({ p: [X, 0, Z], n: [0, 1, 0], e: 0 }); e > 0 ? floor.i.push(k, k + 2, k + 1, k, k + 3, k + 2) : floor.i.push(k, k + 1, k + 2, k, k + 2, k + 3); } }
  // which way round it all is: facing in
  for (const m of [wall, floor, roof, goals]) for (let i = 0; i < m.i.length; i += 3) { const [a, b, c] = [m.v[m.i[i]], m.v[m.i[i + 1]], m.v[m.i[i + 2]]], u = sub(b.p, a.p), w = sub(c.p, a.p), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], g = [0, 1, 2].map(k => a.n[k] + b.n[k] + c.n[k]); if (n[0] * g[0] + n[1] * g[1] + n[2] * g[2] < 0) { const t = m.i[i + 1]; m.i[i + 1] = m.i[i + 2]; m.i[i + 2] = t; } }
  return { wall, floor, roof, goals, cols, rows, LEN, ribs: cols.filter(c => 1) };
}
// how far out what's drawn is from what's hit: at the corners and in the middle of every triangle, m
export function check(m) { let a = 0, b = 0, at = null; for (const i of m.i) a = max(a, abs(room(...m.v[i].p))); for (let i = 0; i < m.i.length; i += 3) { const q = [0, 1, 2].map(k => (m.v[m.i[i]].p[k] + m.v[m.i[i + 1]].p[k] + m.v[m.i[i + 2]].p[k]) / 3), d = abs(room(...q)); if (d > b) { b = d; at = q.map(x => +x.toFixed(2)); } } return { corners: +a.toFixed(5), middles: +b.toFixed(4), at }; }
void min; void sqrt;
