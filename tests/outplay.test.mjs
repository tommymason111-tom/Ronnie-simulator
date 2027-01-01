// EVERYBODY OUTSIDE THE ASTRO (js/levels/outplay.js), watched for the whole of it, no browser: a boot that's down stays where it is, nobody goes through anybody (or a car),
// everybody has something to do and nobody jitters.
import { people, fill, things, N, M, THINGS, END, CAFE } from '../js/levels/outplay.js';
import { checker } from './lib/game.mjs';
export default async function () {
  const C = checker('outplay'), { hypot, sin, cos, abs, max, min } = Math;
  for (const seed of [5, 1, 2]) {
    const W = people(seed), P = W.P, n = P.length, A = new Float32Array(n * N), B = new Float32Array(THINGS.length * M), was = [], near = new Map(), slid = new Float32Array(n), moved = new Float32Array(n), jerk = new Float32Array(n), hist = [], DT = 1 / 60; let bad = 0, hit = new Map(), ms = 0;
    for (let t = 0; t < END; t += DT) {
      const a0 = performance.now(); fill(P, t, A); things(W, t, B); ms += performance.now() - a0; for (const v of A) if (!Number.isFinite(v)) bad++; for (const v of B) if (!Number.isFinite(v)) bad++;
      for (let i = 0; i < n; i++) { const a = i * N; if (A[a + 1] < -100) { was[i] = null; continue; } const k = A[a + 4], s = sin(A[a + 3]), c = cos(A[a + 3]), F = [24, 28].map(q => [A[a] + (A[a + q] * c + A[a + q + 2] * s) * k, A[a + 2] + (A[a + q + 2] * c - A[a + q] * s) * k, A[a + q + 1]]), Hn = [12, 13, 14, 16, 17, 18, 20, 21, 22, 23].map(q => A[a + q]);
        if (was[i]) { if (!P[i].pose) F.forEach((f, j) => { const o = was[i].F[j]; if (f[2] < 1e-4 && o[2] < 1e-4) slid[i] = max(slid[i], hypot(f[0] - o[0], f[1] - o[1])); }); const v = Hn.map((h, j) => h - was[i].H[j]); for (const x of v) moved[i] += abs(x); if (was[i].v) v.forEach((x, j) => { jerk[i] = max(jerk[i], abs(x - was[i].v[j])); }); was[i] = { F, H: Hn, v }; } else was[i] = { F, H: Hn };
        for (let j = 0; j < i; j++) { const b = j * N; if (A[b + 1] < -100 || abs(A[a + 1] - A[b + 1]) > 1.5) continue; const d = hypot(A[a] - A[b], A[a + 2] - A[b + 2]), lim = P[i].with.includes(j) ? 0.36 : 0.5; if (d < lim && !(P[i].pose && P[j].with.includes(i))) { const q = i + '/' + j, o = near.get(q); if (!o || d < o[0]) near.set(q, [d, t, A[a], A[a + 2]]); } }
        for (const k of [0, 1, 2]) { const q = k * M, x = A[a] - B[q], z = A[a + 2] - B[q + 2], cs = cos(B[q + 3]), sn = sin(B[q + 3]), lx = abs(x * cs - z * sn), lz = abs(x * sn + z * cs); if (lx < 0.98 && lz < 2.15 && !(k === 2 && t < P[i].from + 1)) hit.set(i + ' ' + THINGS[k], t); } } }
    const f = (x) => x.toFixed(2); C.ok(!bad, `seed ${seed}: ${bad} numbers that aren't`); C.ok(n >= 60, `only ${n} outside`);
    C.ok(!near.size, `seed ${seed}: ${near.size} pairs go through each other: ${[...near].slice(0, 9).map(([k, v]) => `${k} ${f(v[0])} m at ${f(v[1])} s (${v[2].toFixed(0)}, ${v[3].toFixed(0)})`).join('; ')}`); C.ok(!hit.size, `seed ${seed}: in a car: ${[...hit].map(([k, t]) => k + ' at ' + f(t)).join('; ')}`);
    const w = max(...slid), still = P.filter((p, i) => moved[i] < 0.3).map(p => p.n), j = jerk.indexOf(max(...jerk)); C.ok(w < 0.002, `seed ${seed}: a boot that's down slides ${(w * 100).toFixed(2)} cm in a frame (${slid.indexOf(w)})`); C.ok(!still.length, `seed ${seed}: nothing to do: ${still.join(' ')}`); C.ok(jerk[j] < 0.06, `seed ${seed}: ${j} jolts ${f(jerk[j])} in a frame`);
    if (seed === 5) console.log(`  ${n} outside; worst a boot slides ${(w * 1000).toFixed(2)} mm a frame; sharpest ${jerk[j].toFixed(3)} (${j}); ${(ms / (END / DT)).toFixed(3)} ms a frame`);
  }
  return C.fails;
}
