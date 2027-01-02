// KICK ABOUT: YOUR MATES SHOUT FOR IT. You've got the ball and one of your own is on their own with a way through to them, or there's a man on your back: somebody
// says so, over their head where their name was (js/fives/tags.js) and out loud (js/fives/sound.js). Only the computer's do: a real person's got a voice of
// their own. It's only ever for whoever has the ball, on their own phone, and it changes nothing in the match (js/fives/index.js calling)
import { PITCH } from './sim.js';
const { L } = PITCH, { hypot, abs, sin, cos, min, max } = Math;
export const WORDS = ['HERE!', 'SQUARE IT!', 'THROUGH!', 'MAN ON!'];
// how long you've had it before they start, how long it's up, and how long till the next (seconds)
export const TIMES = { had: 0.5, up: 1.15, gap: 2.6, more: 2.6, on: 14 };      // (on: not MAN ON again for this long: somebody's nearly always chasing)
const can = (q) => !q.human && !(q.out > 0) && !(q.down > 0) && !(q.stun > 0);
// who's shouting, and what: slot * 4 + which of the words, or -1. Asked a few times a second: nothing's made. (backs: whether to mind a man on your back)
export function shout(m, me, backs = true) {
  const w = me >= 0 ? m.men[me] : null; if (!w || m.phase !== 'play' || m.calm > 0 || m.ball.owner !== me) return -1; const M = m.men, a = m.way(w.side), fx = sin(w.face), fz = cos(w.face); let on = false;
  if (backs) for (const q of M) { if (q.side === w.side || q.keeper || q.out > 0 || q.down > 0) continue; const x = q.x - w.x, z = q.z - w.z, d = hypot(x, z) || 1; if (d < 2.1 && (x * fx + z * fz) / d < -0.4 && ((w.vx - q.vx) * x + (w.vz - q.vz) * z) / d > 1.6) on = true; }
  let best = -1, bs = -1e9, near = -1, nd = 15;
  for (const q of M) {
    if (q === w || q.side !== w.side || !can(q)) continue; const x = q.x - w.x, z = q.z - w.z, d = hypot(x, z); if (d < nd) { nd = d; near = q.slot; } if (q.keeper || d < 3.5 || d > 14) continue;
    let room = 9, way = true; for (const o of M) { if (o.side === w.side || o.out > 0 || o.down > 0) continue; room = min(room, hypot(o.x - q.x, o.z - q.z)); if (o.keeper) continue; const t = ((o.x - w.x) * x + (o.z - w.z) * z) / (d * d); if (t > 0.08 && t < 1 && hypot(w.x + x * t - o.x, w.z + z * t - o.z) < 1) way = false; }
    if (!way || room < 1.9) continue; const s = z * a + room * 0.7 - max(0, d - 9) * 0.5; if (s > bs) { bs = s; best = q.slot; }
  }
  if (on && near >= 0) return near * 4 + 3; if (best < 0) return -1; const q = M[best], z = (q.z - w.z) * a, end = (v) => L - v.z * a;
  return best * 4 + (end(w) < 10.5 && end(q) < 10.5 && abs(z) < 3.2 && abs(q.x - w.x) > 3 ? 1 : z > 3.5 && q.vz * a > 2 ? 2 : 0);
}
