// KICK ABOUT'S CAMERA IN PLAY (js/fives/view.js asks it every frame): where it stands and what it looks at, following the ball and you.
// Two of them. BEHIND: high up behind your own end, so play runs up the screen (an upright phone's always this). TV: side on, from the gantry over
// the near touchline, leading the play and zooming gently (a wide screen's). Only sums, so it's measured without a page: node tests/lib/fivescam.mjs
// (how much of a match the ball's off the picture or under your thumbs, and how gently it moves).
//   const c = new Chase(); c.step(dt, ball { x, z, vx, vz }, me { x, z } | null, A (1: up the pitch is +z), wide 0..1, tv, men [{ x, z }]); c.p, c.l, c.fov
//   c.up { x, z }      which way on the pitch is up the screen (right is -up.z, up.x): what the stick goes by
import { PITCH } from './sim.js';
import { SIDE } from './data.js';
const { min, max, abs, sqrt, hypot, exp } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const { W, L } = PITCH, OUT = 13;      // (OUT: how far behind their own goal it may stand: high over whoever's watching there)
// k: how hard it follows; ff: how much it goes by the ball's own speed; near, away, side: how far the ball can go from the middle, back, up and across, before it's pulled after
export const T = { k: 7, ff: 0.34, near: 2, away: 6, side: 2.6, soft: 2, pull: 18, grip: 3 };
export const TV = { x: W + 12, y: 12, k: 5, ff: 0.42, side: 5.2, soft: 2.5, pull: 20, grip: 2.4, pan: 0.66, fov: 23.5 };
export class Chase {
  constructor() { this.p = { x: 0, y: 8, z: 12 }; this.l = { x: 0, y: 0.5, z: 0 }; this.up = { x: 0, z: -1 }; this.fov = 53; this.first = true; this.fx = this.fz = this.vx = this.vz = this.out = this.lead = this.hi = this.mx = this.mz = 0; }
  // how far across (n: along the picture's own way, 0 x, 1 z) whoever could get to it next are from the middle: the two nearest it
  reach(b, men, n) { let a = 1e9, c = 1e9, da = 0, dc = 0; for (let i = 0; i < men.length; i++) { const m = men[i]; if (!m || m.out > 0) continue; const q = hypot(m.x - b.x, m.z - b.z), d = abs(n ? m.z - this.fz : m.x - this.fx); if (q < a) { c = a; dc = da; a = q; da = d; } else if (q < c) { c = q; dc = d; } } return max(a < 9 ? da : 0, c < 9 ? dc : 0); }
  step(dt, b, me, A, wide, tv = false, men = null) {
    if (tv) return this.side(dt, b, me, A, men); const bx = clamp(b.vx || 0, -14, 14), bz = clamp(b.vz || 0, -14, 14), K = T.k, D = 2 * sqrt(K); let tx = b.x + bx * 0.14, tz = b.z + bz * 0.16, far = 0;
    // (and some of the way to you. As you change from one to another it swings across to the new one over a fifth of a second: they can be ten metres apart)
    { let mx = 0, mz = 0; if (me) { far = hypot(me.x - b.x, me.z - b.z); mx = clamp(me.x - tx, -10, 10) * 0.45; mz = clamp(me.z - tz, -8, 8) * 0.18; } const q = this.first ? 1 : 1 - exp(-dt / 0.2); this.mx += (mx - this.mx) * q; this.mz += (mz - this.mz) * q; tx += this.mx; tz += this.mz; }
    if (this.first) { this.fx = tx; this.fz = tz; this.vx = this.vz = this.out = 0; this.sx = bx; this.sz = bz; } else {
      // (a spring that knows how fast the ball's going, not only where it is: without that it was always half a second behind. And the
      // further the ball gets from the middle of the picture the harder it pulls: a tap about barely moves it, a big clearance does)
      // (it hears about a kick over a tenth of a second, sx sz, so a hard pass doesn't jolt it)
      const n = max(1, Math.ceil(min(dt, 0.1) / 0.017)), h = min(dt, 0.1) / n, near = T.near + 0.4 * wide, side = T.side + 3 * wide;
      for (let i = 0; i < n; i++) { const ez = (b.z - this.fz) * A, oz = (ez < -near ? ez + near : ez > T.away ? ez - T.away : 0) * A, ex = b.x - this.fx, ox = ex < -side ? ex + side : ex > side ? ex - side : 0, gz = min(1, abs(oz) / T.soft), gx = min(1, abs(ox) / T.soft);
        this.sx += (bx - this.sx) * (1 - exp(-h / 0.12)); this.sz += (bz - this.sz) * (1 - exp(-h / 0.12)); this.vz += (K * (tz - this.fz) + D * (this.sz * T.ff - this.vz) + T.pull * oz + T.grip * gz * (bz - this.vz)) * h; this.vx += (K * (tx - this.fx) + D * (this.sx * T.ff - this.vx) + T.pull * ox + T.grip * gx * (bx - this.vx)) * h; this.fx += this.vx * h; this.fz += this.vz * h; }
    }
    // (you, or whoever's next to it, a long way from it: pulled back a bit, so they're all in the picture)
    const want = clamp(max(far - 5, (men ? this.reach(b, men, 0) : 0) * 1.9 - 3.2 - 5.2 * wide), 0, 9); if (this.first) this.out = want; else this.out += (want - this.out) * (1 - exp(-dt * 1.4)); this.first = false;
    // (a ball gone right up, off the bar or a lob: the picture tips up after it, gently, and comes down with it)
    { const to = clamp((b.y || 0) - 4.5, 0, 9); if (to < 0.01 && this.hi < 0.01) this.hi = 0; else this.hi += (to - this.hi) * (1 - exp(-dt * 3)); }
    const back = 18.5 - 4.5 * wide + this.out * 0.5, up = 12.5 - 4.5 * wide + this.out * 0.42, z0 = this.fz - A * back, z = clamp(z0, -L - OUT, L + OUT), over = abs(z0 - z), x = clamp(this.fx * 0.93, -W + 1.5, W - 1.5);
    this.p.x = this.l.x = x; this.p.y = up + over * 0.42 + this.hi * 0.25; this.p.z = z; this.l.y = 0.5 + this.hi * 1.15; this.l.z = this.fz + A * (3.6 - 2.6 * wide); this.fov = 58 - 15 * wide; this.up.x = 0; this.up.z = A;      // (always square on to the pitch: up is up the pitch, and the lines stay straight)
  }
  // the TV one: it stands on its gantry and turns, going along a little; a bit ahead of the play, the way whoever's got it is going; closer in when they're all together
  side(dt, b, me, A, men) {
    const bx = clamp(b.vx || 0, -14, 14), bz = clamp(b.vz || 0, -16, 16), K = TV.k, D = 2 * sqrt(K), go = b.owner >= 0 ? (b.owner >= SIDE ? 1 : -1) * 1.6 : 0; if (this.first) this.lead = go; else this.lead += (go - this.lead) * (1 - exp(-dt * 0.9));
    let tx = b.x + bx * 0.1, tz = b.z + bz * 0.2 + this.lead, far = 0; if (me) { far = abs(me.z - b.z); tz += clamp(me.z - tz, -9, 9) * 0.22; tx += clamp(me.x - tx, -8, 8) * 0.2; }
    if (this.first) { this.fx = tx; this.fz = tz; this.vx = this.vz = 0; } else {
      const n = max(1, Math.ceil(min(dt, 0.1) / 0.017)), h = min(dt, 0.1) / n; for (let i = 0; i < n; i++) { const ez = b.z - this.fz, oz = ez < -TV.side ? ez + TV.side : ez > TV.side ? ez - TV.side : 0, g = min(1, abs(oz) / TV.soft); this.vz += (K * (tz - this.fz) + D * (bz * TV.ff - this.vz) + TV.pull * oz + TV.grip * g * (bz - this.vz)) * h; this.vx += (K * 0.6 * (tx - this.fx) + 17 * max(0, b.x - this.fx - 2.4) - 2 * sqrt(K * 0.6) * this.vx) * h; this.fx += this.vx * h; this.fz += this.vz * h; } }
    const want = clamp(max(far - 6, (men ? this.reach(b, men, 1) : 0) - 5), 0, 8); if (this.first) this.out = want; else this.out += (want - this.out) * (1 - exp(-dt * 0.9)); this.first = false;
    const z = clamp(this.fz, 7 - L, L - 7), x = clamp(this.fx, -W + 2, W - 0.5); this.p.x = TV.x; this.p.y = TV.y; this.p.z = z * TV.pan; this.l.x = x * 0.7 - 0.6 + max(0, x - 7) * 0.75; this.l.y = 0.6; this.l.z = z; this.fov = TV.fov + this.out * 0.75; this.up.x = -1; this.up.z = 0;
  }
}
