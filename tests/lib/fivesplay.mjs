// How KICK ABOUT plays, measured: whole matches of bots, no page. node tests/lib/fivesplay.mjs [matches=60] [level=1] [seed=1]
// (docs/fives.md, How it should play: the owner's targets, 2026-12-25). Three processes share the matches out
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Match, PITCH } from '../../js/fives/sim.js';
import { CARDS, SIDE, MEN } from '../../js/fives/data.js';
const IDS = Object.keys(CARDS), GZ = -PITCH.L, THIRD = PITCH.L / 3, five = (k) => [0, 1].map(s => Array.from({ length: SIDE }, (_, i) => IDS[(k * 7 + (s * SIDE + i) * 3) % IDS.length]));
export function one(seed, k, level) {
  const m = new Match({ seed, sides: five(k), opts: { mins: 4, level } }), o = { play: 0, turn: 0, swing: 0, own: [], pass: 0, ok: 0, goals: 0, shots: 0, saves: 0, tackles: 0, fouls: 0, speed: 0, sprint: 0, n: 0, two: 0, rat: 0, megs: 0, heavy: 0, cross: 0, corner: 0, one: 0, through: 0, heads: 0, line: 0, ln: 0, wide: 0, skills: 0, sets: 0, long: 0, turns: 0, twitch: 0, men: 0 }, V = Array.from({ length: MEN }, () => ({ v: [], t: -9 }));
  let side = -1, who = -1, t0 = 0, end = 0, P = null, g = 0;
  while (m.phase !== 'full' && g++ < 60 * 1200) {
    const E = m.step(), b = m.ball, live = m.phase === 'play'; 
    for (const e of E) { if (e.k === 'goal') o.goals++; else if (e.k === 'shot') { o.shots++; if (e.head) o.heads++; } else if (e.k === 'save') o.saves++; else if (e.k === 'tackle') o.tackles++; else if (e.k === 'foul') o.fouls++; else if (e.k === 'meg') o.megs++; else if (e.k === 'skill') o.skills++; else if (e.k === 'set') o.sets++; else if (e.k === 'heavy') o.heavy++; else if (e.k === 'pass') { if (e.kind) o[e.kind]++; if (e.lob || (e.to >= 0 && Math.hypot(m.men[e.to].x - m.men[e.slot].x, m.men[e.to].z - m.men[e.slot].z) > 10)) o.long++; if (P) o.pass++; P = { slot: e.slot, side: m.men[e.slot].side }; } }
    if (!live) { if (P) { o.pass++; P = null; } if (who >= 0) { if (t0 && !m.men[who].keeper) o.own.push(m.t - t0); who = -1; } continue; }
    o.play += 1 / 60;
    if (b.owner !== who) { if (who >= 0 && !m.men[who].keeper) o.own.push(m.t - t0); who = b.owner; t0 = m.t; if (who >= 0) { const s = m.men[who].side; if (side >= 0 && s !== side) o.turn++; side = s; if (P) { if (who !== P.slot) { o.pass++; if (s === P.side) o.ok++; } P = null; } } }
    const z = b.z > THIRD ? 1 : b.z < -THIRD ? -1 : 0; if (z && end && z !== end) o.swing++; if (z) end = z;
    if (g % 6 === 0) { const c = [0, 0]; for (const q of m.men) if (!q.keeper && !q.out) { const s = Math.hypot(q.vx, q.vz); o.n++; o.speed += s; if (s > 5) o.sprint++; if (b.owner >= 0 && q.side !== m.men[b.owner].side && Math.hypot(q.x - b.x, q.z - b.z) < 1.9) c[0]++; } if (b.owner >= 0 && !m.men[b.owner].keeper) { const s = m.men[b.owner].side, O = m.men.filter(q => q.side === s && !q.keeper && !q.out).map(q => q.x), D = m.men.filter(q => q.side !== s && !q.keeper && !q.out).map(q => q.z * (s ? -1 : 1)).sort((x, y) => x - y); if (D.length > 1) { o.line += D[1] - D[0]; o.wide += Math.max(...O) - Math.min(...O); o.ln++; } } o.two += c[0] > 1 ? 1 : 0; o.rat++;
      // (a sudden turn: going one way at over 1.2 m/s, and within a third of a second the other way. A twitch: two of those in a second)
      for (const q of m.men) { const h = V[q.slot]; if (q.keeper || q.out || !/run|pass|kick/.test(q.act)) { h.v.length = 0; continue; } o.men += 0.1; h.v.push([q.vx, q.vz]); if (h.v.length > 4) h.v.shift(); const a = h.v[0], s = Math.hypot(a[0], a[1]), r = Math.hypot(q.vx, q.vz); if (s > 1.2 && r > 1.2 && (a[0] * q.vx + a[1] * q.vz) / s / r < -0.5) { o.turns++; if (m.t - h.t < 1) o.twitch++; h.t = m.t; h.v.length = 0; } } }
  }
  return o;
}
// a person's ordinary shots at a bot keeper: 3.5 to 11.5 m out, up to 50 degrees off straight, nobody near enough to tackle them, a middling press (0.3 to 0.6 s) aimed at one corner
// or the other, on the run. They get it 2 m further out and go straight at goal first, so the keeper's where he would be. Comes back as { in, saved, off } in % (off: wide, over, the frame, a block)
export function person(level = 1, n = 600, seed = 1) {
  let r = seed * 7919 >>> 0; const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; }, T = { in: 0, saved: 0, off: 0 }, IN = new Map();
  for (let k = 0; k < n; k++) {
    const m = new Match({ seed: seed + k * 101, sides: five(k), opts: { mins: 4, level, scran: false } }), me = m.men[1 + k % 4], d = 3.5 + rnd() * 8, a = (rnd() - 0.5) * 1.75, hold = 0.3 + rnd() * 0.3, to = rnd() < 0.5 ? -1 : 1, I = { mx: 0, mz: 0, sprint: 0, pass: 0, shoot: 0, tackle: 0, skill: 0, sig: 0 }; IN.clear(); IN.set(me.slot, I);
    for (const q of m.men) if (!q.keeper) { q.x = (q.role - 3) * 3; q.z = 6 + q.side * 3; } const x0 = Math.sin(a) * (d + 2), z0 = GZ + Math.cos(a) * (d + 2); me.x = Math.max(1 - PITCH.W, Math.min(PITCH.W - 1, x0)); me.z = z0; me.face = Math.atan2(-me.x, GZ - me.z); m.phase = 'play'; m.set = null; m.calm = 0; Object.assign(m.ball, { x: me.x, z: me.z, y: 0.11, owner: me.slot }); m.last = me.slot;
    let t = 0, ax = 0, got = 'off', shot = false; while (t < 4) { const h = Math.hypot(me.x, GZ - me.z); if (!shot) { I.mx = -me.x / h; I.mz = (GZ - me.z) / h; if (h < d + 0.9 || t > 1.5) { I.shoot += 1 / 60; if (I.shoot >= hold - 0.05) { if (!ax) ax = to * (0.7 + rnd() * 0.3); I.mx = ax; I.mz = -0.5; } if (I.shoot >= hold) { I.shoot = 0; shot = true; } } } const E = m.step(1 / 60, IN); t += 1 / 60; if (E.some(e => e.k === 'goal')) { got = 'in'; break; } if (E.some(e => e.k === 'save')) { got = 'saved'; break; } if (shot && (m.phase !== 'play' || (m.ball.owner >= 0 && m.ball.owner !== me.slot))) { if (m.ball.owner === SIDE) got = 'saved'; break; } }
    T[got]++;
  }
  for (const k in T) T[k] = +(T[k] / n * 100).toFixed(0); return T;
}
const med = (a) => { a.sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
export function sum(L) {
  const T = {}; let own = []; for (const o of L) for (const k in o) if (k === 'own') own = own.concat(o.own); else T[k] = (T[k] || 0) + o[k]; const M = T.play / 60, N = L.length, f = (v, d = 2) => +v.toFixed(d);
  return { matches: N, 'changes a minute': f(T.turn / M, 1), 'median s on the ball': f(med(own)), 'passes completed %': f(T.ok / T.pass * 100, 0), 'goals a match': f(T.goals / N, 1), 'swings a minute': f(T.swing / M, 1), 'shots a match': f(T.shots / N, 1), 'saves a match': f(T.saves / N, 1), 'passes a minute': f(T.pass / M, 1), 'tackles a match': f(T.tackles / N, 1), 'fouls a match': f(T.fouls / N, 1), 'average m/s': f(T.speed / T.n), 'over 5 m/s %': f(T.sprint / T.n * 100, 0), 'two on the ball %': f(T.two / T.rat * 100, 0),
    'megs a match': f(T.megs / N, 1), 'skills a match': f(T.skills / N, 1), 'set pieces a match': f(T.sets / N, 1), 'heavy touches a match': f(T.heavy / N, 1), 'crosses a match': f(T.cross / N, 1), 'corners a match': f(T.corner / N, 1), 'one-twos a match': f(T.one / N, 1), 'through balls a match': f(T.through / N, 1), 'headers at goal a match': f(T.heads / N, 1), 'the back two apart, m': f(T.line / T.ln, 1), 'how wide with it, m': f(T.wide / T.ln, 1), 'long balls %': f(T.long / T.pass * 100, 0), 'sudden turns a man a minute': f(T.turns / T.men * 60, 1), 'twitches a man a minute': f(T.twitch / T.men * 60, 2) };
}
const me = fileURLToPath(import.meta.url);
if (process.send && process.argv[2] === 'kid') { const [, , , a, n, lv, seed] = process.argv.map(Number), L = []; for (let i = a; i < n; i += 3) L.push(one(seed + i * 101, i, lv)); process.send(L, () => process.exit(0)); }
else if (process.argv[1] === me) { const [n = 60, lv = 1, seed = 1] = process.argv.slice(2).map(Number), t = Date.now(); const R = await Promise.all([0, 1, 2].map(a => new Promise((ok, no) => { let L = []; const c = fork(me, ['kid', a, n, lv, seed]); c.on('message', (x) => { L = x; }); c.on('exit', (q) => (q ? no(new Error('a match fell over')) : ok(L))); }))); const H = person(lv, 900, seed); console.log(JSON.stringify({ ...sum(R.flat()), 'a person\'s shots in %': H.in, 'saved %': H.saved, 'off %': H.off }, null, 1), `${((Date.now() - t) / 1000).toFixed(0)} s`); }
