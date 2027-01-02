// KICK ABOUT's contract with whoever draws it (docs/kickabout.md), measured over whole matches: node tests/lib/fivescon.mjs
import { Match, SNAP } from '../../js/fives/sim.js'; import { CARDS, SIDE } from '../../js/fives/data.js';
// the contract holds: each strike runs down to 0 and the ball leaves from where it said, the way it said; each save ends as it said; and a match from one seed's the same twice
const I = Object.keys(CARDS), T = { strike: 0, off: 0, worst: 0, dir: 0, lost: 0, save: {}, wrong: 0, hands: 0, far: 0, touch: 0, tMiss: 0, kinds: {} };
const run = (s, look) => { const m = new Match({ seed: s * 77 + 5, sides: [I.slice(0, SIDE), I.slice(SIDE, 12)], opts: { mins: 2, level: s % 4 } }); let g = 0, P = null, S = new WeakSet(), h = 0, th = null;
  while (m.phase !== 'full' && g++ < 60000) { const E = m.step(), b = m.ball; h = (h * 31 + Math.round(b.x * 1e6) + Math.round(b.z * 1e6)) | 0; if (!look) continue;
    const k = m.men.find(q => q.strike); if (P && !(k && k.slot === P.slot && k.strike.in < P.in)) { if (b.owner < 0 && m.last === P.slot && P.in < 0.02) { T.strike++; const d = Math.hypot(b.x - P.x, b.z - P.z), v = Math.hypot(b.vx, b.vz) || 1; T.worst = Math.max(T.worst, d); if (d > 0.45) { T.off++; console.log(m.phase, d.toFixed(2), P.foot, P.in.toFixed(3), JSON.stringify(E.map(e => e.k)), "v", v.toFixed(1)); } if ((b.vx * P.dx + b.vz * P.dz) / v < 0.97) T.dir++; } else T.lost++; P = null; } if (k) { const q = k.strike; if (!P) T.kinds[q.foot] = (T.kinds[q.foot] || 0) + 1; P = { slot: k.slot, ...q }; }
    for (const e of E) if (e.k === 'save' && /catch|parry|tip/.test(e.how)) { const q = m.men[e.slot].save; T.hands++; if (!q) T.wrong++; else { const d = e.how === 'catch' ? 0 : Math.hypot(q.x - b.x, q.z - b.z); if ((q.end === 'catch') !== (e.how === 'catch')) T.wrong++; if (d > 0.5) T.far++; } }
    for (const q of m.men) if (q.save && !S.has(q.save)) { S.add(q.save); const e = q.save.end; T.save[e] = (T.save[e] || 0) + 1; }
    const o = b.owner >= 0 ? m.men[b.owner] : null; if (o && o.touch) T.touch++; else if (o && !o.keeper && !o.strike && m.phase === 'play') T.tMiss++;
  } return h; };
let same = 0; for (let s = 0; s < 8; s++) { const a = run(s, true), b = run(s, false); if (a === b) same++; } console.log('SNAP', SNAP, JSON.stringify(T), 'same', same, 'of 8');
