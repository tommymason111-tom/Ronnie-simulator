// ROCKET LEAGUE: THE BOTS (docs/salad.md). What somebody with nobody at the wheel does: looks where the ball's going to be (m.path), and whose it is; goes round
// behind it and through it at their goal, or stays back, or fills up. What comes out is what a person would press: { x, y, gas, boost, jump, slide }. No three.js, no page
import { LEVELS, bend } from './data.js';
const { abs, min, max, sqrt, atan2, PI, sign } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = (a, b) => sqrt(a * a + b * b), wrap = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
const W = 40.96, L = 51.2, BR = 0.9275, GW = 8.96, GO = 14.1;      // (sim.js BOWL, DRIVE: said again here, or each would need the other first)

// how long somebody needs to get there, roughly: turning round first, then up to speed
const need = (c, x, z) => { const dx = x - c.x, dz = z - c.z, d = hyp(dx, dz), a = abs(wrap(atan2(dx, dz) - atan2(c.f[0], c.f[2]))), v = c.vx * c.f[0] + c.vz * c.f[2], q = c.boost > 25 ? 19 : 13.3; return a * 0.42 * (d < 4 ? 1.5 : 1) + d / clamp((max(3, v) + q) / 2 + min(3, d * 0.08), 5, q); };
// the first of the spots it's going through that they could be at by then: how long, and where. (Not over their heads: `air`)
function meet(m, c, air) { const P = m.path, off = c.bot.offT; for (let i = 1; i < m.pn; i += 2) { const y = P[i * 3 + 1]; if (y > BR + air) continue; const t = i / 20, x = P[i * 3], z = P[i * 3 + 2]; if (need(c, x, z) - 0.12 + off < t) return i; } return -1; }

function look(m, c) {
  const lv = m.level[c.side] || LEVELS[1], A = m.way(c.side), b = m.ball, B = c.bot, own = -A * L, mates = m.cars.filter(d => d && d.side === c.side && d.out <= 0), P = m.path;
  B.offT = lv.wait * 0.6; B.i = meet(m, c, lv.air); B.ex = (m.rnd() - 0.5) * 2 * lv.err; B.ez = (m.rnd() - 0.5) * 2 * lv.err;
  // whose it is: whoever's there soonest, and on the right side of it for it. (With no wits, everybody thinks it's theirs now and then)
  const cost = (d) => { const i = d.bot && d.bot.i > 0 ? d.bot.i : -1, x = i > 0 ? P[i * 3] : b.x, z = i > 0 ? P[i * 3 + 2] : b.z; return need(d, x, z) + (A * (d.z - z) > 0.5 ? 1.3 : 0) + (d === c && B.job === 0 ? -0.25 : 0); };
  const me = cost(c); let r = 0, back = 0; for (const d of mates) if (d !== c) { if (cost(d) < me - (d.slot < c.slot ? 0 : 0.01)) r++; if (A * d.z < A * c.z) back++; } if (r && m.rnd() > lv.wits + 0.25) r = 0;
  const danger = m.in === -A && m.inT < 3.2; B.job = r === 0 ? 0 : danger && r === 1 ? 0 : r; B.last = back === 0; B.danger = danger; B.t = lv.think * (0.75 + m.rnd() * 0.5);
  // after boost? Not if it's theirs to get, and not from miles off
  B.pad = -1; if (c.boost < (B.job ? 60 : 18) && !danger && m.rnd() < 0.8) { let bd = B.job ? 26 : 5; m.pads.forEach((p, i) => { if (p.t > 0.6) return; const d = hyp(p.x - c.x, p.z - c.z) * (p.big ? 0.55 : 1) + (A * (p.z - b.z) > 2 ? 9 : 0) + abs(wrap(atan2(p.x - c.x, p.z - c.z) - atan2(c.f[0], c.f[2]))) * 2.2; if (d < bd) { bd = d; B.pad = i; } }); }
}

const OUT = { x: 0, y: 0, gas: 0, boost: 0, jump: 0, slide: 0 };
// steer at a spot: how fast it wants to be going there, and whether it'll use boost for it
function steer(c, x, z, want, lv, boost) { const I = OUT, a = wrap(atan2(x - c.x, z - c.z) - atan2(c.f[0], c.f[2])), v = c.vx * c.f[0] + c.vz * c.f[2], d = hyp(x - c.x, z - c.z); I.x = clamp(-a * 3.2, -1, 1); I.y = 0; I.jump = 0; I.slide = abs(a) > 1.5 && abs(v) > 6 && d > 4 ? 1 : 0; const k = (abs(a) > 1.5 ? 2 : 2 * Math.sin(abs(a))) / max(1, d); let tight = 23; while (tight > 4 && bend(tight) < k * 1.12) tight -= 1; const w = min(want, 99) * (want > 90 ? 1 : lv.top) > tight ? tight : want * lv.top;      // (tight: as quick as it can go and still get round to it)
  I.gas = v < w - 0.5 ? 1 : v > w + 2.5 ? -1 : 0; I.boost = boost && c.boost > 0 && abs(a) < 0.22 && v < w - 1.5 && v < 22.4 && c.on ? 1 : 0; return a; }

// nothing puts a car the right way up in the air but its driver: over onto its wheels for whatever's under it, and it's let go just before it lands. On its roof: jump, and the pedal
export function level(m, c) {
  const I = OUT, u = c.u, r = c.r, f = c.f; I.gas = 1; if (c.touch && c.air > 0.4 && c.u[1] < -0.2) { I.jump = c.lj ? 0 : 1; return I; } const d = c.near, b = d < 5 ? 1 - d / 5 : 0; let x = c.n0[0] * b, y = 1 - b + c.n0[1] * b, z = c.n0[2] * b; const l = sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
  const X = u[1] * z - u[2] * y, Y = u[2] * x - u[0] * z, Z = u[0] * y - u[1] * x, up = u[0] * x + u[1] * y + u[2] * z; let ro = X * f[0] + Y * f[1] + Z * f[2], pi = X * r[0] + Y * r[1] + Z * r[2]; if (up < 0) ro = ro < 0 ? -1 : 1; const wo = c.wx * f[0] + c.wy * f[1] + c.wz * f[2], wp = c.wx * r[0] + c.wy * r[1] + c.wz * r[2];
  I.y = clamp(pi * 3 - wp * 0.5, -1, 1); if (abs(ro) > 0.12 && (d > 0.5 || up < 0.5)) { I.slide = 1; I.x = clamp(ro * 2 - wo * 0.35, -1, 1); } return I;
}

export function drive(m, c) {
  const lv = m.level[c.side] || LEVELS[1], A = m.way(c.side), b = m.ball, B = c.bot || (c.bot = { t: 0, i: -1, job: 0, pad: -1, ex: 0, ez: 0, offT: 0, last: false, hop: 0, two: 0, danger: false, stuck: 0 }), I = OUT; I.x = I.y = I.gas = I.boost = I.jump = I.slide = 0;
  B.t -= 1 / 60; if (B.t <= 0) look(m, c); if (m.phase === 'goal') { const s = c.side === (m.cars[m.by] || c).side; I.gas = 1; I.x = s ? 1 : 0.4; I.slide = s ? 1 : 0; I.jump = s && c.on && m.rnd() < 0.02 ? 1 : 0; return I; }
  const own = -A * L, dx = b.x - c.x, dy = b.y - c.y, dz = b.z - c.z, d = sqrt(dx * dx + dy * dy + dz * dz);
  // up in the air: a second one, or a flip into it, if it's there to be hit; or a bit of boost at it
  if (!c.on) {
    if (B.hop > 0) { B.hop -= 1 / 60; if (c.jt < 0.2 && B.high) I.jump = 1; else if (B.two && c.dj && c.jt > 0.22 && d < 3.1 && c.flip < 0) { const a = wrap(atan2(dx, dz) - atan2(c.f[0], c.f[2])); I.jump = c.lj ? 0 : 1; if (dy < 1.1) { I.x = clamp(-Math.sin(a), -1, 1); I.y = Math.cos(a); } } else if (B.high && lv.air > 3 && dy > 0.6 && c.boost > 5 && c.flip < 0) { I.y = c.f[1] < 0.55 ? -0.8 : 0; I.boost = c.f[1] > 0.2 ? 1 : 0; } else if (c.jt > 0.3 && c.flip < 0) return level(m, c); } else if (c.flip < 0) return level(m, c); return I; }
  B.hop = 0;
  // stuck against something: back off it
  const v = c.vx * c.f[0] + c.vz * c.f[2]; if (abs(v) < 0.8 && m.phase === 'play' && m.pt > 1) B.stuck += 1 / 60; else if (B.stuck < 1) B.stuck = max(0, B.stuck - 1 / 30); if (B.stuck > 1) { B.stuck += 1 / 60; if (B.stuck > 1.9) B.stuck = 0; I.gas = -1; I.x = dx * c.f[2] - dz * c.f[0] > 0 ? 1 : -1; return I; }
  // the kick-off: flat out at it, and flip into it
  if (b.x === 0 && b.z === 0 && B.job === 0 && b.y < BR + 0.1) { steer(c, B.ex * 0.4, -A * 0.4, 99, lv, 1); if (d < 5.2 && lv.flip > 0.3 && v > 11) { I.jump = c.lj ? 0 : 1; B.hop = 0.8; B.two = 1; B.high = 0; } return I; }
  if (B.job === 0 || B.danger && B.last) {
    // through it, at their goal: the far bit of it if there's somebody in the way, whichever's nearer off the wall if there isn't an angle
    const i = B.i > 0 ? B.i : min(m.pn - 1, 24), t = i / 20, bx = m.path[i * 3], by = m.path[i * 3 + 1], bz = m.path[i * 3 + 2], close = d < 6 ? d / 6 : 1; let gx = clamp(bx * 0.25, -GW * 0.55, GW * 0.55), gz = A * (L + 2); const wrong = A * (c.z - bz) > -0.6, deep = A * bz < -L * 0.45;
    if (deep) { gx = sign(bx || c.x || 1) * W * 0.8; gz = A * min(L, A * bz + 30); }      // (their own end: away up the side, never across the middle)
    let ux = gx - bx, uz = gz - bz; const l = hyp(ux, uz) || 1; ux /= l; uz /= l; const e = hyp(bx - c.x, bz - c.z), al = ((bx - c.x) * ux + (bz - c.z) * uz) / (e || 1);
    let r = al > 0.86 ? 0.55 : clamp(1.2 + (0.86 - al) * 4.4, 1.2, min(7, e * 0.6 + 1.6)), tx = bx - ux * r, tz = bz - uz * r; if (wrong) { const s = sign((c.x - bx) || 1); if (e < 14) { tx = bx + s * 3.4; tz = bz - A * 5.5; } else { tx = bx + s * 2; tz = bz - A * 7; } }      // (the wrong side of it: round it, not through it)
    tx += B.ex * close * 0.8; tz += B.ez * close * 0.5; tx = clamp(tx, -W + 1, W - 1); const lim = abs(tx) < GW - 0.8 ? L + 2 : L - 0.8; tz = clamp(tz, -lim, lim); const go = hyp(tx - c.x, tz - c.z), want = t > 0.15 && !wrong && e > 3 ? clamp(go / max(0.12, t - 0.12) * 1.1, 9, 99) : 99, a = steer(c, tx, tz, al > 0.6 || B.danger ? max(want, B.danger ? 99 : 9) : want, lv, (lv.boost > (m.t * 0.7 + c.slot * 0.37) % 1 || B.danger) && (want > GO || B.danger));
    // it's in front, and near enough: up at it if it's high, a flip through it if it's not
    const ahead = abs(a) < 0.35 && al > 0.5 && !wrong, soon = d / max(4, v); if (ahead && by > BR + 0.75 && b.y > BR + 0.6 && by < BR + lv.air && t < 0.75 && e < 7.5 && t > 0.2) { I.jump = c.lj ? 0 : 1; B.hop = 1.1; B.two = by > BR + 1.5 || m.rnd() < lv.flip ? 1 : 0; B.high = by > BR + 1.2 ? 1 : 0; } else if (ahead && abs(a) < 0.13 && al > 0.9 && d < 4.4 && d > 2.7 && b.y < BR + 0.35 && abs(b.vy) < 2 && v > 7 && abs(b.vx * c.f[2] - b.vz * c.f[0]) < 2.5 && m.rnd() < lv.flip * 0.12) { I.jump = c.lj ? 0 : 1; B.hop = 0.7; B.two = 1; B.high = 0; }
    return I;
  }
  if (B.pad >= 0) { const p = m.pads[B.pad]; if (p.t <= 0.4 && c.boost < 95) { steer(c, p.x, p.z, 99, lv, 0); return I; } B.pad = -1; }
  // not theirs: the one behind stops between it and the goal, anybody else waits for it to come loose, a bit behind it and to the side
  const dist = abs(b.z - own); let tx, tz; if (B.last) { const k = clamp(dist * 0.42, 3, 26); tx = b.x * clamp(k / max(6, dist), 0.12, 0.6); tz = own + A * k; } else { const s = c.slot % 2 ? 1 : -1; tx = clamp(b.x * 0.35 + s * (7 + B.job * 2), -W + 4, W - 4); tz = clamp(b.z - A * (9 + B.job * 5), -L + 6, L - 6); }
  tx += B.ex; const go = hyp(tx - c.x, tz - c.z); if (go < 3.2) { const a = steer(c, b.x, b.z, 3, lv, 0); I.gas = abs(a) > 0.5 ? 0.45 : 0; I.slide = 0; } else steer(c, tx, tz, clamp(go * 1.1, 4, 99), lv, go > 24 && lv.boost > 0.7 && c.boost > 50); return I;
}
