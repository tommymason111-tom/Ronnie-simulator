// How a match uses the room there is (42 x 68 m since 2027), over whole matches between bots: node tests/lib/fivesroomy.mjs [matches=40] [level=1]. Sums only, no page
// passes by how far they went and how many got there, switches of play (16 m or more across), where the shots and the goals come from, how long anybody's stood still, how long anybody's flat out without a let-up, and whether the sides are even
import { Match, PITCH } from '../../js/fives/sim.js'; import { CARDS, SIDE, MEN } from '../../js/fives/data.js';
const { W, L } = PITCH;
export function roomy(N = 40, level = 1) {
  const I = Object.keys(CARDS), P = [[0, 0], [0, 0], [0, 0], [0, 0]], SH = [0, 0, 0, 0], GO = [0, 0, 0, 0], X = [0, 0, 0], T = { sw: 0, swok: 0, g: [0, 0], win: [0, 0], stood: 0, run: 0, men: 0, play: 0, far: 0, near: 0, looks: 0, stam: 0, ends: 0, longest: 0 }, band = (d, B) => B.findIndex(v => d < v);
  for (let k = 0; k < N; k++) {
    const A = [...I.slice(k % 16), ...I.slice(0, k % 16)], m = new Match({ seed: 900 + k * 29, sides: [A.slice(0, SIDE), A.slice(SIDE, MEN)], opts: { mins: 4, level } }), b = m.ball, st = new Float32Array(MEN), fl = new Float32Array(MEN); let ps = null, sd = -1;
    for (let n = 0; m.phase !== 'full' && n < 60000; n++) {
      const x0 = b.x, z0 = b.z; for (const e of m.step()) {
        if (e.k === 'pass') ps = { s: e.slot, x: x0, z: z0, side: e.slot < SIDE ? 0 : 1 };
        if (e.k === 'shot') { const q = m.men[e.slot], d = Math.hypot(x0, (q.side ? 1 : -1) * L - z0); sd = band(d, [8, 13, 18, 99]); SH[sd]++; X[x0 < -4 ? 0 : x0 > 4 ? 2 : 1]++; ps = null; } if (e.k === 'goal') { T.g[e.side]++; if (sd >= 0) GO[sd]++; sd = -1; } if (e.k === 'save' || e.k === 'miss') sd = -1;
      }
      if (ps && b.owner >= 0 && b.owner !== ps.s) { const d = Math.hypot(b.x - ps.x, b.z - ps.z), c = P[band(d, [8, 15, 25, 999])], ok = (b.owner < SIDE ? 0 : 1) === ps.side; c[0]++; if (ok) c[1]++; if (Math.abs(b.x - ps.x) > 16) { T.sw++; if (ok) T.swok++; } ps = null; } if (m.phase !== 'play') { ps = null; st.fill(0); fl.fill(0); continue; }
      T.play++; for (const q of m.men) if (!q.keeper && !q.out) { const v = Math.hypot(q.vx, q.vz); T.men++; st[q.slot] = v < 0.6 ? st[q.slot] + 1 / 60 : 0; if (st[q.slot] > 3) T.stood++; fl[q.slot] = v > 5.5 ? fl[q.slot] + 1 / 60 : Math.max(0, fl[q.slot] - 1 / 20); T.longest = Math.max(T.longest, fl[q.slot]); if (fl[q.slot] > 8) T.run++; T.stam += q.stam; }
    }
    T.win[0] += m.score[0] > m.score[1]; T.win[1] += m.score[1] > m.score[0];
  }
  const f = (v, d, n = 1) => +(v / (d || 1)).toFixed(n), names = ['under 8 m', '8 to 15', '15 to 25', 'over 25'], tot = P.reduce((a, c) => a + c[0], 0), ok = P.reduce((a, c) => a + c[1], 0), sh = SH.reduce((a, c) => a + c, 0), go = GO.reduce((a, c) => a + c, 0);
  return { matches: N, 'goals a match': f(T.g[0] + T.g[1], N), 'passes arriving %': f(ok * 100, tot), 'passes: how many a match, arriving %': Object.fromEntries(P.map((c, i) => [names[i], [f(c[0], N), f(c[1] * 100, c[0], 0)]])), 'switches a match, arriving %': [f(T.sw, N), f(T.swok * 100, T.sw, 0)], 'shots a match': f(sh, N), 'shots % from under 8, 13, 18 m, further': SH.map(v => f(v * 100, sh, 0)), 'goals % from there': GO.map(v => f(v * 100, go, 0)), 'shots % left, middle, right': X.map(v => f(v * 100, sh, 0)), 'stood still over 3 s, % of the time': f(T.stood * 100, T.men), 'flat out over 8 s, %': f(T.run * 100, T.men), 'the longest flat out, s': f(T.longest, 1), 'stamina left, average': f(T.stam, T.men, 2), 'goals each side': T.g, 'wins each side': T.win };
}
if (import.meta.url === 'file://' + process.argv[1]) console.log(JSON.stringify(roomy(+process.argv[2] || 40, +(process.argv[3] ?? 1)), null, 1));
