// How 5-a-side plays, measured: whole matches of bots, no page. node tests/lib/fivesplay.mjs [matches=60] [level=1] [seed=1]
// (docs/fives.md, How it should play: the owner's targets, 2026-12-25). Three processes share the matches out
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Match } from '../../js/fives/sim.js';
import { CARDS } from '../../js/fives/data.js';
const IDS = Object.keys(CARDS), five = (k) => [0, 1].map(s => Array.from({ length: 5 }, (_, i) => IDS[(k * 7 + s * 5 + i * 3) % IDS.length]));
export function one(seed, k, level) {
  const m = new Match({ seed, sides: five(k), opts: { mins: 4, level } }), o = { play: 0, turn: 0, swing: 0, own: [], pass: 0, ok: 0, goals: 0, shots: 0, saves: 0, tackles: 0, fouls: 0, speed: 0, sprint: 0, n: 0, two: 0, rat: 0, megs: 0, skills: 0, sets: 0, long: 0, turns: 0, twitch: 0, men: 0 }, V = Array.from({ length: 10 }, () => ({ v: [], t: -9 }));
  let side = -1, who = -1, t0 = 0, end = 0, P = null, g = 0;
  while (m.phase !== 'full' && g++ < 60 * 1200) {
    const E = m.step(), b = m.ball, live = m.phase === 'play'; 
    for (const e of E) { if (e.k === 'goal') o.goals++; else if (e.k === 'shot') o.shots++; else if (e.k === 'save') o.saves++; else if (e.k === 'tackle') o.tackles++; else if (e.k === 'foul') o.fouls++; else if (e.k === 'meg') o.megs++; else if (e.k === 'skill') o.skills++; else if (e.k === 'set') o.sets++; else if (e.k === 'pass') { if (e.lob || (e.to >= 0 && Math.hypot(m.men[e.to].x - m.men[e.slot].x, m.men[e.to].z - m.men[e.slot].z) > 10)) o.long++; if (P) o.pass++; P = { slot: e.slot, side: m.men[e.slot].side }; } }
    if (!live) { if (P) { o.pass++; P = null; } if (who >= 0) { if (t0 && !m.men[who].keeper) o.own.push(m.t - t0); who = -1; } continue; }
    o.play += 1 / 60;
    if (b.owner !== who) { if (who >= 0 && !m.men[who].keeper) o.own.push(m.t - t0); who = b.owner; t0 = m.t; if (who >= 0) { const s = m.men[who].side; if (side >= 0 && s !== side) o.turn++; side = s; if (P) { if (who !== P.slot) { o.pass++; if (s === P.side) o.ok++; } P = null; } } }
    const z = b.z > 14 / 3 ? 1 : b.z < -14 / 3 ? -1 : 0; if (z && end && z !== end) o.swing++; if (z) end = z;
    if (g % 6 === 0) { const c = [0, 0]; for (const q of m.men) if (!q.keeper && !q.out) { const s = Math.hypot(q.vx, q.vz); o.n++; o.speed += s; if (s > 5) o.sprint++; if (b.owner >= 0 && q.side !== m.men[b.owner].side && Math.hypot(q.x - b.x, q.z - b.z) < 1.9) c[0]++; } o.two += c[0] > 1 ? 1 : 0; o.rat++;
      // (a sudden turn: going one way at over 1.2 m/s, and within a third of a second the other way. A twitch: two of those in a second)
      for (const q of m.men) { const h = V[q.slot]; if (q.keeper || q.out || !/run|pass|kick/.test(q.act)) { h.v.length = 0; continue; } o.men += 0.1; h.v.push([q.vx, q.vz]); if (h.v.length > 4) h.v.shift(); const a = h.v[0], s = Math.hypot(a[0], a[1]), r = Math.hypot(q.vx, q.vz); if (s > 1.2 && r > 1.2 && (a[0] * q.vx + a[1] * q.vz) / s / r < -0.5) { o.turns++; if (m.t - h.t < 1) o.twitch++; h.t = m.t; h.v.length = 0; } } }
  }
  return o;
}
const med = (a) => { a.sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
export function sum(L) {
  const T = {}; let own = []; for (const o of L) for (const k in o) if (k === 'own') own = own.concat(o.own); else T[k] = (T[k] || 0) + o[k]; const M = T.play / 60, N = L.length, f = (v, d = 2) => +v.toFixed(d);
  return { matches: N, 'changes a minute': f(T.turn / M, 1), 'median s on the ball': f(med(own)), 'passes completed %': f(T.ok / T.pass * 100, 0), 'goals a match': f(T.goals / N, 1), 'swings a minute': f(T.swing / M, 1), 'shots a match': f(T.shots / N, 1), 'saves a match': f(T.saves / N, 1), 'passes a minute': f(T.pass / M, 1), 'tackles a match': f(T.tackles / N, 1), 'fouls a match': f(T.fouls / N, 1), 'average m/s': f(T.speed / T.n), 'over 5 m/s %': f(T.sprint / T.n * 100, 0), 'two on the ball %': f(T.two / T.rat * 100, 0),
    'megs a match': f(T.megs / N, 1), 'skills a match': f(T.skills / N, 1), 'set pieces a match': f(T.sets / N, 1), 'long balls %': f(T.long / T.pass * 100, 0), 'sudden turns a man a minute': f(T.turns / T.men * 60, 1), 'twitches a man a minute': f(T.twitch / T.men * 60, 2) };
}
const me = fileURLToPath(import.meta.url);
if (process.send && process.argv[2] === 'kid') { const [, , , a, n, lv, seed] = process.argv.map(Number), L = []; for (let i = a; i < n; i += 3) L.push(one(seed + i * 101, i, lv)); process.send(L, () => process.exit(0)); }
else if (process.argv[1] === me) { const [n = 60, lv = 1, seed = 1] = process.argv.slice(2).map(Number), t = Date.now(); const R = await Promise.all([0, 1, 2].map(a => new Promise((ok, no) => { let L = []; const c = fork(me, ['kid', a, n, lv, seed]); c.on('message', (x) => { L = x; }); c.on('exit', (q) => (q ? no(new Error('a match fell over')) : ok(L))); }))); console.log(JSON.stringify(sum(R.flat()), null, 1), `${((Date.now() - t) / 1000).toFixed(0)} s`); }
