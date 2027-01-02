// How a side fills the pitch, over whole matches between bots: node tests/lib/fivesspace.mjs [matches] [level]. Looked at four times a second in open play, keepers left out.
// 'two within 3 m %': how much of the time a side has a pair that near (passing each other counts). 'stood together %': a pair that's been there more than a second and a half
import { Match } from '../../js/fives/sim.js'; import { CARDS, SIDE, MEN } from '../../js/fives/data.js';
export function space(N = 8, level = 1) {
  const I = Object.keys(CARDS), T = { n: 0, near: 0, men: 0, pair: 0, stood: 0, ball: 0, five: 0, w: [0, 0], d: [0, 0] };
  for (let k = 0; k < N; k++) {
    const L = [...I.slice(k % 16), ...I.slice(0, k % 16)], m = new Match({ seed: 4000 + k * 13, sides: [L.slice(0, SIDE), L.slice(SIDE, MEN)], opts: { mins: 4, level } }), run = new Float32Array(MEN * MEN);
    for (let g = 0; m.phase !== 'full' && g < 60000; g++) {
      m.step(); if (m.phase !== 'play' || g % 15) continue; const b = m.ball, at = b.owner >= 0 ? m.men[b.owner].side : m.last >= 0 ? m.men[m.last].side : 0; let c = 0; T.n++;
      for (const s of [0, 1]) {
        const Q = m.men.filter(q => q.side === s && !q.keeper && !(q.out > 0)), near = new Map(Q.map(q => [q, 99])); let pair = false, stood = false;
        for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) { const a = Q[i], o = Q[j], d = Math.hypot(a.x - o.x, a.z - o.z), e = a.slot * MEN + o.slot; near.set(a, Math.min(near.get(a), d)); near.set(o, Math.min(near.get(o), d)); if (d < 3) { pair = true; run[e] += 0.25; if (run[e] > 1.5) stood = true; } else run[e] = 0; }
        for (const v of near.values()) { T.near += v; T.men++; } T.pair += pair; T.stood += stood; for (const q of Q) if (Math.hypot(q.x - b.x, q.z - b.z) < 4) c++;
        const X = Q.map(q => q.x), Z = Q.map(q => q.z), w = s === at ? 0 : 1; T.w[w] += Math.max(...X) - Math.min(...X); T.d[w] += Math.max(...Z) - Math.min(...Z);
      }
      T.ball += c; T.five += c >= 5;
    }
  }
  const f = (v, d, n = 1) => +(v / d).toFixed(n);
  return { 'nearest mate, m': f(T.near, T.men, 2), 'two within 3 m %': f(T.pair * 100, 2 * T.n), 'stood together %': f(T.stood * 100, 2 * T.n), 'within 4 m of the ball': f(T.ball, T.n, 2), 'five or more there %': f(T.five * 100, T.n), 'width with it, m': f(T.w[0], T.n), 'depth with it, m': f(T.d[0], T.n), 'width without, m': f(T.w[1], T.n), 'depth without, m': f(T.d[1], T.n) };
}
if (import.meta.url === 'file://' + process.argv[1]) console.log(JSON.stringify(space(+process.argv[2] || 24, +(process.argv[3] ?? 1)), null, 1));
