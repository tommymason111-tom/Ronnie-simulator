// How well Kick About's camera (js/fives/chase.js) keeps the ball in the picture, measured on whole matches of bots, no page:
// node tests/lib/fivescam.mjs [matches=6]. Upright phone and wide, looking up the pitch from either end. `see` is also tests/fivescam.test.mjs's
import { fileURLToPath } from 'node:url';
import { Match, PITCH } from '../../js/fives/sim.js';
import { CARDS, SIDE } from '../../js/fives/data.js';
const IDS = Object.keys(CARDS), five = (k) => [0, 1].map(s => Array.from({ length: SIDE }, (_, i) => IDS[(k * 7 + (s * SIDE + i) * 3) % IDS.length]));
// where a point on the pitch is on the screen, 0..1 across and down (how the page's own camera has it)
export function spot(c, x, y, z, aspect) {
  const f = [c.l.x - c.p.x, c.l.y - c.p.y, c.l.z - c.p.z], n = Math.hypot(...f), F = f.map(v => v / n), r = Math.hypot(F[0], F[2]), R = [-F[2] / r, 0, F[0] / r], U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]], d = [x - c.p.x, y - c.p.y, z - c.p.z], dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], w = dot(F), t = Math.tan(c.fov * Math.PI / 360);
  return w <= 0.3 ? [9, 9] : [0.5 + dot(R) / w / t / aspect / 2, 0.5 - dot(U) / w / t / 2];
}
export function see(make, { matches = 6, aspect = 390 / 844, side = 0, seed = 1, fps = 60, tv = false } = {}) {
  const wide = Math.max(0, Math.min(1, (aspect - 0.8) / 0.7)), A = side ? 1 : -1, o = { n: 0, off: 0, low: 0, end: 0, endOff: 0, worst: 0, jerk: [], ys: [], got: 0 };
  for (let k = 0; k < matches; k++) { const m = new Match({ seed: seed + k * 101, sides: five(k), opts: { mins: 4, level: 1 } }), c = make(); let g = 0, run = 0, ov = null, op = null;
    while (m.phase !== 'full' && g++ < 60 * 1200) { m.step(); if (g % Math.round(60 / fps)) continue; const b = m.ball, live = m.phase === 'play'; let me = null, bd = 1e9; for (const q of m.men) if (q.side === side && !q.keeper && !q.out) { const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < bd) { bd = d; me = q; } }
      if (!live) { c.first = true; ov = op = null; run = 0; c.step(1 / fps, b, me, A, wide, tv, m.men); continue; } c.step(1 / fps, b, me, A, wide, tv, m.men); const [x, y] = spot(c, b.x, b.y, b.z, aspect), off = x < 0.02 || x > 0.98 || y < 0.02 || y > 0.98, low = off || y > 0.8, end = b.z * A < 6 - PITCH.L; o.n++; if (off) o.off++; if (me) { const [u, v] = spot(c, me.x, 0.9, me.z, aspect); if (u < 0 || u > 1 || v < 0 || v > 1) o.got++; } if (low) o.low++; if (end) { o.end++; if (low) o.endOff++; } run = low ? run + 1 / fps : 0; o.worst = Math.max(o.worst, run); o.ys.push(y);
      if (op) { const q = tv ? [c.l.x, c.l.z] : [c.p.x, c.p.z], v = [(q[0] - op[0]) * fps, (q[1] - op[1]) * fps]; if (ov) o.jerk.push(Math.hypot(v[0] - ov[0], v[1] - ov[1]) * fps); ov = v; } op = tv ? [c.l.x, c.l.z] : [c.p.x, c.p.z]; } }
  const pc = (a, b) => +(a / Math.max(1, b) * 100).toFixed(1), at = (a, q) => (a.sort((x, y) => x - y), +(a[Math.floor((a.length - 1) * q)] || 0).toFixed(2));
  return { 'off the picture %': pc(o.off, o.n), 'off it or under your thumbs %': pc(o.low, o.n), 'the same, play at your own end %': pc(o.endOff, o.end), 'longest s of that': +o.worst.toFixed(2), 'how far down it sits (middle, 95%)': [at(o.ys, 0.5), at(o.ys, 0.95)], 'speeds up by (middle, 95%) m/s2': [at(o.jerk, 0.5), at(o.jerk, 0.95)], 'nearest of yours off the picture %': pc(o.got, o.n) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const { Chase } = await import('../../js/fives/chase.js'), n = +process.argv[2] || 6; for (const [name, aspect, tv] of [['upright phone', 390 / 844], ['wide, behind', 844 / 390], ['wide, TV', 844 / 390, true], ['a PC, TV', 16 / 9, true]]) for (const side of [0, 1]) console.log(name + (side ? ', from the far end' : ''), see(() => new Chase(), { matches: n, aspect, side, tv })); }
