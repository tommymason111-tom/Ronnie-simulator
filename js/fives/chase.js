// KICK ABOUT'S CAMERA IN PLAY (js/fives/view.js asks it every frame): where it stands and what it looks at, following the ball and you.
// Two of them. BEHIND: high up behind your own end, so play runs up the screen (an upright phone's always this). TV: side on, from the gantry over
// the near touchline, leading the play and zooming gently (a wide screen's). Only sums, so it's measured without a page: node tests/lib/fivescam.mjs
// (how much of a match the ball's off the picture or under your thumbs, and how gently it moves).
//   const c = new Chase(); c.step(dt, ball { x, z, vx, vz }, me { x, z } | null, A (1: up the pitch is +z), wide 0..1, tv, men [{ x, z }]); c.p, c.l, c.fov
//   c.up { x, z }      which way on the pitch is up the screen (right is -up.z, up.x): what the stick goes by
import { PITCH } from './sim.js';
import { SIDE } from './data.js';
const { min, max, abs, sqrt, hypot, exp, atan2, tan, PI } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const { W, L } = PITCH, OUT = 13;      // (OUT: how far behind their own goal it may stand: high over whoever's watching there)
// k: how hard it follows; ff: how much it goes by the ball's own speed; near, away, side: how far the ball can go from the middle, back, up and across, before it's pulled after
export const T = { k: 7, ff: 0.34, near: 1, away: 6, side: 1.2, soft: 2, pull: 18, grip: 3 };
// the upright phone's: how far back and up, and how much more for a ball that's been hit (from `hit` m/s); top: how far under level the top of the picture looks; shoot: how far
// from their goal it starts to be wanted in the picture; apart, mid, fit, most: you a long way from the ball, it goes some of the way to you and comes out till you're both in it; room: how much of the picture's left over the bar, for the score
export const IN = { lean: 1.4, far: 10.5, high: 7, back: 7.8, up: 6.6, more: 6.5, rise: 4.4, hit: 8, fov: 64, top: 0.245, shoot: 20, room: 0.085, goal: 0.5, turn: 1.8, out: 5, in: 2, apart: 6, mid: 0.3, fit: 1.9, most: 13, rail: 2, knee: 2.5 };
export const TV = { x: W + 12, y: 12, k: 5, ff: 0.42, side: 5.2, soft: 2.5, pull: 20, grip: 2.4, pan: 0.66, fov: 23.5 };
// (it never goes right out over a touchline: the boards down the side were cutting the picture in half, with you stood in them. Pulled up gently over the last few metres, two in from it, so they stay near the edge of it.
// Leaning it over towards your mates was tried, 2027-01-01: two of them on it 23% of the time, not 19, and the ball off it 7%. Not worth it)
const rail = (x) => { const a = abs(x), e = W - IN.rail - IN.knee; return a <= e ? x : (x < 0 ? -1 : 1) * (e + IN.knee * (1 - exp(-(a - e) / IN.knee))); };
export class Chase {
  constructor() { this.p = { x: 0, y: 8, z: 12 }; this.l = { x: 0, y: 0.5, z: 0 }; this.up = { x: 0, z: -1 }; this.fov = 53; this.first = true; this.fx = this.fz = this.vx = this.vz = this.out = this.lead = this.hi = this.mx = this.mz = this.ease = this.ev = 0; }
  // how far across (n: along the picture's own way, 0 x, 1 z) whoever could get to it next are from the middle: the two nearest it
  reach(b, men, n) { let a = 1e9, c = 1e9, da = 0, dc = 0; for (let i = 0; i < men.length; i++) { const m = men[i]; if (!m || m.out > 0) continue; const q = hypot(m.x - b.x, m.z - b.z), d = abs(n ? m.z - this.fz : m.x - this.fx); if (q < a) { c = a; dc = da; a = q; da = d; } else if (q < c) { c = q; dc = d; } } return max(a < 9 ? da : 0, c < 9 ? dc : 0); }
  step(dt, b, me, A, wide, tv = false, men = null) {
    if (tv) return this.side(dt, b, me, A, men); const bx = clamp(b.vx || 0, -14, 14), bz = clamp(b.vz || 0, -14, 14), K = T.k, D = 2 * sqrt(K); let tx = b.x + bx * 0.14, tz = b.z + bz * 0.16, far = 0, both = 0;
    // (and some of the way to you. As you change from one to another it swings across to the new one over a fifth of a second: they can be ten metres apart)
    { let mx = 0, mz = 0; if (me) { far = hypot(me.x - b.x, me.z - b.z); const c = ramp(far, 2, IN.apart) * (1 - wide); mx = clamp(me.x - tx, -10, 10) * (0.16 + 0.29 * wide + IN.mid * c); mz = clamp(me.z - tz, -8, 8) * (0.18 + IN.mid * 0.6 * c); both = clamp((abs(me.x - b.x) * 0.5 - IN.fit) * 6.8, 0, IN.most) * (1 - wide); } const q = this.first ? 1 : 1 - exp(-dt / 0.4); this.mx += (mx - this.mx) * q; this.mz += (mz - this.mz) * q; tx += this.mx; tz += this.mz; }
    if (this.first) { this.fx = tx; this.fz = tz; this.vx = this.vz = this.out = 0; this.sx = bx; this.sz = bz; } else {
      // (a spring that knows how fast the ball's going, not only where it is: without that it was always half a second behind. And the
      // further the ball gets from the middle of the picture the harder it pulls: a tap about barely moves it, a big clearance does)
      // (it hears about a kick over a tenth of a second, sx sz, so a hard pass doesn't jolt it)
      const n = max(1, Math.ceil(min(dt, 0.1) / 0.017)), h = min(dt, 0.1) / n, near = T.near + 1.4 * wide, side = T.side + 4.4 * wide;
      for (let i = 0; i < n; i++) { const ez = (b.z - this.fz) * A, oz = (ez < -near ? ez + near : ez > T.away ? ez - T.away : 0) * A, ex = b.x - this.fx, ox = ex < -side ? ex + side : ex > side ? ex - side : 0, gz = min(1, abs(oz) / T.soft), gx = min(1, abs(ox) / T.soft);
        this.sx += (bx - this.sx) * (1 - exp(-h / 0.12)); this.sz += (bz - this.sz) * (1 - exp(-h / 0.12)); this.vz += (K * (tz - this.fz) + D * (this.sz * T.ff - this.vz) + T.pull * oz + T.grip * gz * (bz - this.vz)) * h; this.vx += (K * (tx - this.fx) + D * (this.sx * T.ff - this.vx) + T.pull * ox + T.grip * gx * (bx - this.vx)) * h; this.fx += this.vx * h; this.fz += this.vz * h; }
    }
    // (you, or whoever's next to it, a long way from it: pulled back a bit, so they're all in the picture)
    const want = clamp(max(far - 5, (men ? this.reach(b, men, 0) : 0) * (1.6 + 0.3 * wide) - 3.4 - 5 * wide), 0, 9), need = max(want, both); if (this.first) { this.out = need; this.ease = this.ev = 0; } else this.out += (need - this.out) * (1 - exp(-dt * (need > this.out ? 1.4 + 1.6 * (1 - wide) : 1.4))); this.first = false;
    // (a ball gone right up, off the bar or a lob: the picture tips up after it, gently, and comes down with it)
    { const to = clamp((b.y || 0) - 4.5, 0, 9); if (to < 0.01 && this.hi < 0.01) this.hi = 0; else this.hi += (to - this.hi) * (1 - exp(-dt * 3)); }
    // (an upright phone's: in close, whoever has it a ninth of the screen tall and nearly all of it pitch. It eases out for a ball that's been hit, and near their goal it tips up
    // till the bar's in the picture under the score, and then down again to keep it just there: their goal line's never more than a quarter of the way down, and there's only net, boards and a bit of fence over it)
    const near = 1 - ramp(L - this.fz * A, IN.shoot, IN.shoot + 9), go = max(near * IN.goal, b.owner >= 0 ? 0 : ramp(hypot(b.vx || 0, b.vz || 0), IN.hit, IN.hit + 9)) * (1 - wide); { const w = go > this.ease ? IN.out : IN.in, n = max(1, Math.ceil(min(dt, 0.1) / 0.017)), h = min(dt, 0.1) / n; for (let i = 0; i < n; i++) { this.ev += (w * w * (go - this.ease) - 2 * w * this.ev) * h; this.ease += this.ev * h; } }
    const e = this.ease, back = mix(mix(IN.far, IN.back, near) + IN.more * e, 14, wide) + this.out * 0.5, up = mix(mix(IN.high, IN.up, near) + IN.rise * e, 8, wide) + this.out * 0.42, z0 = this.fz - A * back, z = clamp(z0, -L - OUT, L + OUT), over = abs(z0 - z), x1 = clamp(this.fx * mix(0.98, 0.93, wide) - clamp(this.fx * 0.18, -IN.lean, IN.lean) * (1 - near) * (1 - wide) - clamp(this.fx * 0.25, -IN.turn, IN.turn) * near * (1 - wide) * (1 - ramp(abs(this.fx), 11, 17)), -W + 0.5 + wide, W - 0.5 - wide), x = mix(rail(x1), x1, wide);      // (it leans in towards their goal, but not from out on the wing)
    this.p.x = this.l.x = x; this.p.y = up + over * 0.42 + this.hi * 0.25; this.p.z = z; this.l.y = 0.5 + this.hi * 1.15; this.fov = mix(IN.fov, 43, wide);
    const half = this.fov * PI / 360, to = L - z * A, bar = atan2(this.p.y - PITCH.GH, to) - IN.room * half * 2, top = bar, tilt = mix(top + half, atan2(this.p.y - 0.5, back + 1), wide); this.l.z = z + A * (this.p.y - 0.5) / tan(tilt); this.up.x = 0; this.up.z = A;      // (always square on to the pitch: up is up the pitch, and the lines stay straight)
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
