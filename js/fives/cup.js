// THE RONNIE CUP: eight sides, straight knock-out, on your own. Your ties are played (js/fives/sim.js); the others are worked out from the
// cards. Kept on the phone (localStorage rs_fcup) so a cup can be carried on with. No three.js, no page
import { CUP, SIDE, cardOf, overall } from './data.js';
const KEY = 'rs_fcup', ROUNDS = ['QUARTER-FINAL', 'SEMI-FINAL', 'THE FINAL'], POOL = ['ronnie', 'tommy', 'chloe', 'lewis', 'harry', 'aidan', 'noah', 'oliver', 'dylan', 'connor', 'ethan', 'ian', 'alfie', 'aidanw', 'ben', 'joe'];
const rng = (s) => () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const strength = (five) => five.reduce((a, id) => a + overall(id), 0) / five.length;
export function newCup(five, name = '', seed = 1) {
  const r = rng(seed), mine = five.slice(0, SIDE), sides = CUP.map(([n, L], i) => { if (!i) return { n: name || n, five: mine }; const free = POOL.filter(id => !mine.includes(id) && !L.includes(id)); return { n, five: L.map(id => (mine.includes(id) ? free.splice(Math.floor(r() * free.length), 1)[0] || id : id)) }; });
  const draw = [1, 2, 3, 4, 5, 6, 7]; for (let i = 6; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [draw[i], draw[j]] = [draw[j], draw[i]]; } const at = Math.floor(r() * 8), D = [...draw]; D.splice(at, 0, 0); return { v: 1, seed, sides, round: 0, draw: [D], res: [], over: 0 };
}
export const roundName = (c) => ROUNDS[Math.min(2, c.round)];
export function myTie(c) { if (c.over) return null; const D = c.draw[c.round], i = D.indexOf(0); if (i < 0) return null; const opp = D[i ^ 1]; return { round: c.round, name: ROUNDS[c.round], opp, side: c.sides[opp], level: Math.min(3, c.round + (strength(c.sides[opp].five) > strength(c.sides[0].five) ? 1 : 0)) }; }
// my tie's over: a, b the goals, pens [mine, theirs] if it went that far. Everybody else's this round are settled with it
export function played(c, a, b, pens = null) {
  if (c.over) return c; const D = c.draw[c.round], r = rng(c.seed + c.round * 977 + 5), R = [], next = [];
  for (let i = 0; i < D.length; i += 2) { const p = D[i], q = D[i + 1]; let g, h, k = null; if (p === 0 || q === 0) { [g, h] = p === 0 ? [a, b] : [b, a]; if (pens) k = p === 0 ? pens : [pens[1], pens[0]]; } else { const d = (strength(c.sides[p].five) - strength(c.sides[q].five)) * 0.12, G = (e) => { let n = 0; for (let z = 0; z < 7; z++) if (r() < 0.4 + e) n++; return n; }; g = G(d); h = G(-d); if (g === h) { const s = 2 + Math.floor(r() * 2); k = r() < 0.5 ? [s + 1, s] : [s, s + 1]; } }
    R.push({ p, q, g, h, k }); next.push((k ? k[0] > k[1] : g > h) ? p : q); }
  c.res.push(R); const on = next.includes(0); if (!on || next.length === 1) { c.over = on ? 1 : -1; if (!on) { let N = next; while (N.length > 1) { const M = []; for (let i = 0; i < N.length; i += 2) M.push(r() < 0.5 ? N[i] : N[i + 1]); N = M; } c.winner = N[0]; } else c.winner = 0; } else { c.draw.push(next); c.round++; } return c;
}
export function save(c) { try { if (c && !c.over) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY); } catch (e) {} }
export function load() { try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); return c && c.v === 1 && Array.isArray(c.sides) && c.sides.length === 8 && c.sides.every(s => Array.isArray(s.five) && s.five.length === SIDE && s.five.every(id => cardOf(id))) && c.round >= 0 && c.round < 3 && Array.isArray(c.draw[c.round]) && c.draw[c.round].includes(0) ? c : null; } catch (e) { return null; } }
