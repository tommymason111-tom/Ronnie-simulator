// FEWER TRIANGLES WHERE NOBODY'D SEE IT: node thin.mjs <in> <out> (make.py runs it)
// <in>.json { nv, nt, want } with <in>.bin: places (nv x 3 f32, metres), picture places in metres (nv x 2 f32: how far apart two
// points are on the cloth), weight (nv f32: how much a millimetre matters here; 0 or less: never touched), longest edge (nv f32, metres),
// triangles (nt x 3 u32). Only ever takes points away (a point slides onto a neighbour), so whoever's left keeps their picture place, bones
// and shares exactly, and a seam in the picture or the edge of a sleeve is only ever shortened along itself. <out>.bin: the triangles left.
import fs from 'fs';
const [inp, out] = process.argv.slice(2), H = JSON.parse(fs.readFileSync(inp + '.json', 'utf8')), raw = fs.readFileSync(inp + '.bin'), { nv, nt, want } = H, buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
let o = 0; const f32 = (n) => { const a = new Float32Array(buf, o, n); o += n * 4; return a; }, P = f32(nv * 3), U = f32(nv * 2), K = f32(nv), LEN = f32(nv), T = new Uint32Array(buf, o, nt * 3).slice();
// ---- points that are one place (a seam's two sides): "spots"
const spot = new Int32Array(nv), at = new Map(); let ns = 0; { for (let v = 0; v < nv; v++) { const k = H.part[v] + ':' + Math.round(P[v * 3] * 1e5) + ',' + Math.round(P[v * 3 + 1] * 1e5) + ',' + Math.round(P[v * 3 + 2] * 1e5); let s = at.get(k); if (s === undefined) at.set(k, s = ns++); spot[v] = s; } }
const X = new Float64Array(ns * 3), lock = new Uint8Array(ns), wt = new Float64Array(ns).fill(0), len = new Float64Array(ns).fill(9); for (let v = 0; v < nv; v++) { const s = spot[v]; for (let c = 0; c < 3; c++) X[s * 3 + c] = P[v * 3 + c]; if (!(K[v] > 0)) lock[s] = 1; wt[s] = Math.max(wt[s], K[v]); len[s] = Math.min(len[s], LEN[v]); }
const live = new Uint8Array(nt).fill(1), fan = Array.from({ length: ns }, () => []); let left = nt;
for (let t = 0; t < nt; t++) { const a = spot[T[t * 3]], b = spot[T[t * 3 + 1]], c = spot[T[t * 3 + 2]]; if (a === b || b === c || a === c) { live[t] = 0; left--; continue; } fan[a].push(t); fan[b].push(t); fan[c].push(t); }
// ---- how far off the surface a point would be (each spot's planes, by their area), and off its open edges
const Q = new Float64Array(ns * 10), A = new Float64Array(ns), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (i, j) => [X[i * 3] - X[j * 3], X[i * 3 + 1] - X[j * 3 + 1], X[i * 3 + 2] - X[j * 3 + 2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const plane = (s, n, d, w) => { const q = s * 10; Q[q] += w * n[0] * n[0]; Q[q + 1] += w * n[0] * n[1]; Q[q + 2] += w * n[0] * n[2]; Q[q + 3] += w * n[0] * d; Q[q + 4] += w * n[1] * n[1]; Q[q + 5] += w * n[1] * n[2]; Q[q + 6] += w * n[1] * d; Q[q + 7] += w * n[2] * n[2]; Q[q + 8] += w * n[2] * d; Q[q + 9] += w * d * d; };
const edges = new Map(), ek = (a, b) => (a < b ? a * ns + b : b * ns + a);
for (let t = 0; t < nt; t++) { if (!live[t]) continue; const s = [0, 1, 2].map(c => spot[T[t * 3 + c]]), n = cross(sub(s[1], s[0]), sub(s[2], s[0])), l = Math.hypot(...n); if (l < 1e-14) continue; const u = n.map(x => x / l), d = -dot(u, [X[s[0] * 3], X[s[0] * 3 + 1], X[s[0] * 3 + 2]]); for (const q of s) { plane(q, u, d, l / 6); A[q] += l / 6; }
  for (let c = 0; c < 3; c++) { const k = ek(s[c], s[(c + 1) % 3]), e = edges.get(k); if (e) e.n++; else edges.set(k, { n: 1, a: s[c], b: s[(c + 1) % 3], u }); } }
for (const e of edges.values()) if (e.n === 1) { const d0 = sub(e.b, e.a), l = Math.hypot(...d0), n = cross(d0, e.u), m = Math.hypot(...n) || 1, u = n.map(x => x / m), d = -dot(u, [X[e.a * 3], X[e.a * 3 + 1], X[e.a * 3 + 2]]); for (const s of [e.a, e.b]) plane(s, u, d, l * l * 1.5); }
const off = (q, s) => { const x = X[s * 3], y = X[s * 3 + 1], z = X[s * 3 + 2]; q *= 10; return Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9]; };
// ---- can i slide onto j, and what would it cost (metres off)?
const has = (t, s) => spot[T[t * 3]] === s || spot[T[t * 3 + 1]] === s || spot[T[t * 3 + 2]] === s, tidy = (s) => (fan[s] = fan[s].filter(t => live[t]));
function plan(i, j) {
  if (lock[i]) return null; const fi = fan[i].filter(t => live[t]), both = fi.filter(t => has(t, j)); if (!both.length || both.length > 2) return null; const map = new Map();
  for (const t of both) { let wi = -1, wj = -1; for (let c = 0; c < 3; c++) { const v = T[t * 3 + c]; if (spot[v] === i) wi = v; else if (spot[v] === j) wj = v; } if (map.has(wi) && map.get(wi) !== wj) return null; map.set(wi, wj); }
  // (the same neighbours on both sides, or the skin would pinch; an edge only along itself)
  const ring = (s, f) => { const r = new Map(); for (const t of f) for (let c = 0; c < 3; c++) { const q = spot[T[t * 3 + c]]; if (q !== s) r.set(q, (r.get(q) || 0) + 1); } return r; }, ri = ring(i, fi), rj = ring(j, fan[j].filter(t => live[t])), open = [...ri.values()].some(n => n === 1);
  if (open && both.length !== 1) return null; if (!open && both.length !== 2) return null; let share = 0; for (const q of ri.keys()) if (rj.has(q)) share++; if (share !== both.length) return null;
  let uv = 0; const L = Math.min(len[i], len[j]), xj = [X[j * 3], X[j * 3 + 1], X[j * 3 + 2]], xi = [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]]; let best = 1e9;
  for (const t of fi) { if (both.includes(t)) continue; let c = 0; while (spot[T[t * 3 + c]] !== i) c++; const wi = T[t * 3 + c], wj = map.get(wi); if (wj === undefined) return null; const a = T[t * 3 + (c + 1) % 3], b = T[t * 3 + (c + 2) % 3], sa = spot[a], sb = spot[b];
    if (Math.hypot(...sub(sa, j)) > L || Math.hypot(...sub(sb, j)) > L) return null;
    const ab = sub(sb, sa), n0 = cross(sub(sa, i), sub(sb, i)), e1 = sub(sa, j), e2 = sub(sb, j), n1 = cross(e1, e2), l0 = Math.hypot(...n0), l1 = Math.hypot(...n1); if (l1 < 1e-9 || dot(n0, n1) < 0.5 * l0 * l1) return null;      // (never turned over, nor by more than 60 degrees)
    const longest = Math.max(Math.hypot(...ab), Math.hypot(...e1), Math.hypot(...e2)); if (l1 / longest < longest * 0.06) return null;      // (no slivers)
    const u0 = (U[a * 2] - U[wi * 2]) * (U[b * 2 + 1] - U[wi * 2 + 1]) - (U[a * 2 + 1] - U[wi * 2 + 1]) * (U[b * 2] - U[wi * 2]), u1 = (U[a * 2] - U[wj * 2]) * (U[b * 2 + 1] - U[wj * 2 + 1]) - (U[a * 2 + 1] - U[wj * 2 + 1]) * (U[b * 2] - U[wj * 2]); if (u0 * u1 <= 0) return null;      // (nor in the picture)
    // (how far the picture would slide where i was: its place in the new triangle, and the picture's there)
    const r = [xi[0] - xj[0], xi[1] - xj[1], xi[2] - xj[2]], d00 = dot(e1, e1), d01 = dot(e1, e2), d11 = dot(e2, e2), d20 = dot(r, e1), d21 = dot(r, e2), D = d00 * d11 - d01 * d01; if (!(D > 0)) return null; let p = (d11 * d20 - d01 * d21) / D, q = (d00 * d21 - d01 * d20) / D; const outs = Math.max(0, -p, -q, p + q - 1); p = Math.max(0, p); q = Math.max(0, q); if (p + q > 1) { const s = p + q; p /= s; q /= s; }
    if (outs < best) { best = outs; uv = Math.hypot(U[wj * 2] + p * (U[a * 2] - U[wj * 2]) + q * (U[b * 2] - U[wj * 2]) - U[wi * 2], U[wj * 2 + 1] + p * (U[a * 2 + 1] - U[wj * 2 + 1]) + q * (U[b * 2 + 1] - U[wj * 2 + 1]) - U[wi * 2 + 1]); } }
  const e = Math.sqrt(Math.max(0, off(i, j) + off(j, j)) / Math.max(1e-12, A[i] + A[j])); return { map, cost: (e + 0.12 * uv + 0.004 * Math.hypot(xi[0] - xj[0], xi[1] - xj[1], xi[2] - xj[2])) * Math.max(wt[i], 1e-3), e, fi, both };
}
// ---- the cheapest first
const heap = [], ver = new Uint32Array(ns), push = (h) => { let i = heap.push(h) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].c <= h.c) break; heap[i] = heap[p]; i = p; } heap[i] = h; }, pop = () => { const r = heap[0], h = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].c < heap[c].c) c++; if (heap[c].c >= h.c) break; heap[i] = heap[c]; i = c; } heap[i] = h; } return r; };
const aim = (i) => { if (lock[i] || !fan[i].length) return; let b = null; const seen = new Set(); for (const t of fan[i]) if (live[t]) for (let c = 0; c < 3; c++) { const j = spot[T[t * 3 + c]]; if (j === i || seen.has(j)) continue; seen.add(j); const p = plan(i, j); if (p && (!b || p.cost < b.c)) b = { c: p.cost, i, j, v: ver[i] }; } if (b) push(b); };
for (let i = 0; i < ns; i++) aim(i); let worst = 0, n = 0; const steps = {};
while (left > want && heap.length) { const h = pop(); if (h.v !== ver[h.i]) continue; const p = plan(h.i, h.j); if (!p) { aim(h.i); continue; } if (p.cost > h.c * 1.001 + 1e-12) { ver[h.i]++; aim(h.i); continue; }
  worst = Math.max(worst, p.e); n++; for (const t of p.both) { live[t] = 0; left--; } for (const t of p.fi) if (live[t]) { for (let c = 0; c < 3; c++) if (p.map.has(T[t * 3 + c])) T[t * 3 + c] = p.map.get(T[t * 3 + c]); fan[h.j].push(t); } fan[h.i] = [];
  for (let c = 0; c < 10; c++) Q[h.j * 10 + c] += Q[h.i * 10 + c]; A[h.j] += A[h.i]; len[h.j] = Math.min(len[h.j], len[h.i]); const near = new Set([h.j]); for (const t of tidy(h.j)) for (let c = 0; c < 3; c++) near.add(spot[T[t * 3 + c]]); for (const s of near) { ver[s]++; tidy(s); aim(s); } for (const k of [80, 70, 60, 50, 45, 40]) if (left <= k * 1000 && !steps[k]) steps[k] = +(h.c * 1000).toFixed(2); }
const R = new Uint32Array(left * 3); let q = 0; for (let t = 0; t < nt; t++) if (live[t]) { R[q++] = T[t * 3]; R[q++] = T[t * 3 + 1]; R[q++] = T[t * 3 + 2]; } fs.writeFileSync(out + '.bin', Buffer.from(R.buffer));
console.log(`thinned: ${nt} triangles to ${left} (${n} points gone), ${(worst * 1000).toFixed(2)} mm off at most; cost at each thousand ${JSON.stringify(steps)}`);
