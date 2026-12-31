// KICK ABOUT'S CAMERA IN PLAY (js/fives/view.js asks it every frame): where it stands and what it looks at, following the ball and you.
// Only sums, so it's measured without a page: node tests/lib/fivescam.mjs (how much of a match the ball's off the picture or under your
// thumbs, and how gently it moves). The owner, 2026-12-25: it caught up too slowly, and with play down at your own end you saw nothing.
//   const c = new Chase(); c.step(dt, ball { x, z, vx, vz }, me { x, z } | null, A (1: up the pitch is +z), wide 0..1); c.p, c.l, c.fov
import { PITCH } from './sim.js';
const { min, max, abs, sqrt, hypot, exp } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const { W, L } = PITCH, OUT = 6.6;      // (OUT: how far behind their own goal it may stand. It sees through that end of the cage: js/levels/cage.js)
// (tried 72 ways on the same matches: the ball's off the picture or under your thumbs 1 frame in 1000, and it moves about as gently as it did)
export const T = { k: 8, ff: 0.3, near: 1.2, away: 5, side: 1.2, soft: 1.5, pull: 30, grip: 3 };
export class Chase {
  constructor() { this.p = { x: 0, y: 8, z: 12 }; this.l = { x: 0, y: 0.5, z: 0 }; this.fov = 53; this.first = true; this.fx = this.fz = this.vx = this.vz = this.out = 0; }
  step(dt, b, me, A, wide) {
    const bx = clamp(b.vx || 0, -14, 14), bz = clamp(b.vz || 0, -14, 14); const K = T.k, D = 2 * sqrt(K); let tx = b.x + bx * 0.12, tz = b.z + bz * 0.14, far = 0;
    if (me) { far = hypot(me.x - b.x, me.z - b.z); tx += clamp(me.x - tx, -6, 6) * 0.3; tz += clamp(me.z - tz, -7, 7) * 0.18; }
    if (this.first) { this.fx = tx; this.fz = tz; this.vx = this.vz = this.out = 0; this.first = false; } else {
      // (a spring that knows how fast the ball's going, not only where it is: without that it was always half a second behind. And the
      // further the ball gets from the middle of the picture the harder it pulls: a tap about barely moves it, a big clearance does)
      const n = max(1, Math.ceil(min(dt, 0.1) / 0.017)), h = min(dt, 0.1) / n, near = T.near + 0.4 * wide, side = T.side + 3 * wide;
      for (let i = 0; i < n; i++) { const ez = (b.z - this.fz) * A, oz = (ez < -near ? ez + near : ez > T.away ? ez - T.away : 0) * A, ex = b.x - this.fx, ox = ex < -side ? ex + side : ex > side ? ex - side : 0, gz = min(1, abs(oz) / T.soft), gx = min(1, abs(ox) / T.soft);
        this.vz += (K * (tz - this.fz) + D * (bz * T.ff - this.vz) + T.pull * oz + T.grip * gz * (bz - this.vz)) * h; this.vx += (K * (tx - this.fx) + D * (bx * T.ff - this.vx) + T.pull * ox + T.grip * gx * (bx - this.vx)) * h; this.fx += this.vx * h; this.fz += this.vz * h; }
    }
    this.out += (clamp(far - 4, 0, 7) - this.out) * (1 - exp(-dt * 1.8));      // (you're a long way from it: pulled back a bit, so both are in the picture)
    const back = 10.4 + 0.9 * wide + this.out * 0.35, up = 7.5 - 1.6 * wide + this.out * 0.42, z0 = this.fz - A * back, z = clamp(z0, -L - OUT, L + OUT), over = abs(z0 - z), x = clamp(this.fx * 0.93, -W + 1, W - 1);
    this.p.x = this.l.x = x; this.p.y = up + over * 0.42; this.p.z = z; this.l.y = 0.5; this.l.z = this.fz + A * 1.9; this.fov = 53 - 9 * wide;      // (always square on to the pitch: up is up the pitch, and the lines stay straight)
  }
}
