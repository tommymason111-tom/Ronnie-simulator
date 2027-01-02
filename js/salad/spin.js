// ROCKET LEAGUE: SLIDE IN THE AIR (docs/salad.md). It turns the car over, slowly (the owner, 2026-12-27: "the slide mid air should be slowly to spin your car round"; it went round in half a second
// before), and puts it back on its wheels in time to land. No page and no three.js, so a test can run it (tests/saladspin.test.mjs). All it does is what's pressed (I.spin, and I.x how fast, a share
// of sim.js WHIZ), so a room needs nothing for it.
//   With time to get right round at an easy pace, a tap or a hold is once round, and held it goes again if there's time for another. Without it (a little hop), it leans over for as long as it's held,
//   as far as it can come back from, and comes back.
import { WHIZ } from './sim.js';
const TURN = Math.PI * 2, DT = 1 / 60, { min, max, abs, PI } = Math, lim = (v, a) => max(-a, min(a, v));
// how fast it goes (a turn in a second and a half), the most it's ever hurried when the floor's coming, how long it's kept for settling, and the least a tap leans it (s)
export const SPIN = 4.2, FAST = 6.6, SPARE = 0.3, LEAN = 0.22;
export const spinner = () => ({ was: 0, held: 0, want: 0, sp: 0, sd: 1, sa: 0, t: 0, w: 0, all: false, fin: false });
// one 60th of a second of it. S: the above; I: what's pressed, changed; c: your car (sim.js); G: how hard it falls; o: { stick: over to a side picks which way it turns (a thumb: on keys and a
// controller it's your own roll, sim.js fly), level: how to tip it to land flat }. True when it starts one
export function spin(S, I, c, G, o = {}) {
  // (a slide that was already going when it left the ground isn't asking for one; a tap just as it leaves is, and it waits till there's room)
  const hit = I.jump && !S.was; S.was = I.jump; if (!I.slide || hit) S.held = 0;
  if (!c || c.on || c.out > 0 || c.flip >= 0) { S.sp = S.want = S.w = 0; if (I.slide) S.held++; return false; } if (S.held > 14) return false;
  if (I.slide) S.want = 1; if (c.near < 0.4) { S.sp = S.w = 0; return false; } if (hit) return false;
  const over = abs(I.x) > 0.55, way = I.x > 0 ? 1 : -1; if (over) { S.sd = way; if (!o.stick && (I.slide || S.sp)) { S.sp = S.want = S.w = 0; return false; } if (S.sp && S.sp !== way && !S.fin) { S.sp = way; S.sa = 0; S.all = false; } } if (!S.want && !S.sp) return false;
  // a: how far round it is from being the right way up for whatever it'll land on, and which way; time: how long till it's down
  const f = c.f, u = c.u, n = c.n0, d = c.near, b = d < 3 ? 1 - d / 3 : 0, x = n[0] * b, y = 1 - b + n[1] * b, z = n[2] * b, a = Math.atan2((u[1] * z - u[2] * y) * f[0] + (u[2] * x - u[0] * z) * f[1] + (u[0] * y - u[1] * x) * f[2], u[0] * x + u[1] * y + u[2] * z);
  const fall = max(0, d - 0.3), time = (c.vy + Math.sqrt(max(0, c.vy * c.vy + 2 * G * fall))) / G, room = (far) => far / FAST + SPARE < time; let began = false;
  if (!S.sp) { began = true; S.sp = S.sd; S.sa = S.t = S.w = 0; S.fin = false; S.all = room(TURN); } S.want = 0; S.t += DT; S.sa += (c.wx * f[0] + c.wy * f[1] + c.wz * f[2]) * S.sp * DT;
  let left = ((a * S.sp % TURN) + TURN) % TURN; if (left > TURN - 0.5 && S.sa > 1) left -= TURN; else if (S.sa < 0.5 && left < 1) left += TURN; let to;
  if (S.all) {
    const more = I.slide && room(left + TURN), all = more ? left + TURN : left; if (left > PI && !(left / FAST + 0.12 < time)) { S.all = false; S.fin = true; }      // (it's come down sooner than it should have: the short way back)
    else if (left < 0.03 && !more) { S.all = false; S.fin = true; } if (more && left <= 0) S.sa = 0; to = S.sp * lim(all / max(0.05, time - SPARE), FAST); if (abs(to) < SPIN) to = S.sp * SPIN; if (!more) to = S.sp * min(abs(to), max(0, left) * 7);
  } else if (!S.fin) { if ((I.slide || S.t < LEAN) && room(min(left, TURN - left) + 0.25)) to = S.sp * SPIN; else S.fin = true; }
  if (S.fin) { to = lim(a * 7, FAST); if (I.slide && abs(a) < 0.2 && room(TURN)) { S.fin = false; S.all = true; S.sa = 0; to = S.sp * SPIN; } }
  S.w += lim(to - S.w, (S.fin ? 70 : 26) * DT); I.slide = 0; I.spin = 1; I.x = lim(S.w / WHIZ, 1); if (o.stick) I.y = S.fin && o.level ? o.level() : 0; return began;
}
