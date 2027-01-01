// ROCKET LEAGUE: THE BOTS (docs/salad.md). What somebody with nobody at the wheel does: looks where the ball's going to be (m.path), and whose it is; goes round
// behind it and through it at their goal, or stays back, or fills up. What comes out is what a person would press: { x, y, gas, boost, jump, slide }. No three.js, no page
import { LEVELS, bend } from './data.js';
const { abs, min, max, sqrt, atan2, PI, sign } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = (a, b) => sqrt(a * a + b * b), wrap = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
const W = 40.96, L = 51.2, BR = 0.9275, GW = 8.96, GO = 14.1;      // (sim.js BOWL, DRIVE: said again here, or each would need the other first)

// how long somebody needs to get there, roughly: turning round first, then up to speed
const need = (c, x, z) => { const dx = x - c.x, dz = z - c.z, d = hyp(dx, dz), a = abs(wrap(atan2(dx, dz) - atan2(c.f[0], c.f[2]))), v = c.vx * c.f[0] + c.vz * c.f[2], q = c.boost > 25 ? 19 : 13.3; return a * 0.42 * (d < 4 ? 1.5 : 1) + d / clamp((max(3, v) + q) / 2 + min(3, d * 0.08), 5, q); };
// the first of the spots it's going through that they could be at by then: how long, and where. (Not over their heads: `air`)
function meet(m, c, air) { const P = m.path, off = c.bot.offT; for (let i = 1; i < m.pn; i += 2) { const y = P[i * 3 + 1]; if (y > BR + air) continue; const t = i / 20, x = P[i * 3], z = P[i * 3 + 2]; if (need(c, x, z) - 0.12 + off < t) return i; } return -1; }

// where it'll be when they get there if it's going in: the first spot they can stop it, or the line if they can't
function stop(m, c, air) { const P = m.path, n = m.pn - 1; for (let i = 2; i <= n; i += 1) { if (P[i * 3 + 1] > BR + air || abs(P[i * 3 + 2]) > L) continue; if (need(c, P[i * 3], P[i * 3 + 2]) * 0.92 < i / 20) return i; } return -1; }

// up at it on the boost: is there a spot they could fly to from here, in time, with what's in the tank? (jumping gets them started, and then it's all thrust)
const TH = 10.58, GR = 6.5; const T3 = [0, 0, 0];
function aim(m, c, i, side) { const P = m.path, A = m.way(c.side), x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let gx = clamp(x * 0.25, -5, 5) - x, gz = A * L - z; if (A * z < -L * 0.35) { gx = sign(x || 1) * 14; gz = A * 20; } const l = hyp(gx, gz) || 1; T3[0] = x - gx / l * side; T3[1] = y - 0.25; T3[2] = z - gz / l * side; return T3; }
function sky(m, c, lv) { if (!c.on || c.u[1] < 0.9 || c.boost < 22) return -1; const P = m.path; for (let i = 9; i < min(m.pn - 1, 40); i += 2) { const y = P[i * 3 + 1]; if (y < BR + 2.1 || y > lv.sky) continue; const t = i / 20, q = aim(m, c, i, 1), dx = q[0] - c.x, dz = q[2] - c.z, a = wrap(atan2(dx, dz) - atan2(c.f[0], c.f[2])); if (abs(a) > 0.3) continue;
  const ex = dx - c.vx * t, ez = dz - c.vz * t, ey = q[1] - c.y + 0.5 * GR * t * t - 5.4 * (t - 0.1), k = t - 0.28, n = 2 * sqrt(ex * ex + ez * ez + ey * ey) / (k * k); if (n < TH * 0.72 && n * k / TH * 33 < c.boost + 4 && ex * c.f[0] + ez * c.f[2] > -1.5) return i; } return -1; }

function look(m, c) {
  const lv = m.level[c.side] || LEVELS[1], A = m.way(c.side), b = m.ball, B = c.bot, own = -A * L, mates = m.cars.filter(d => d && d.side === c.side && d.out <= 0), P = m.path;
  B.offT = lv.wait * 0.6; B.i = meet(m, c, lv.air); B.ex = (m.rnd() - 0.5) * 2 * lv.err; B.ez = (m.rnd() - 0.5) * 2 * lv.err;
  // whose it is: whoever's there soonest, and on the right side of it for it. (With no wits, they go for one that isn't theirs now and then, and it's a second or so before they see it)
  const cost = (d) => { const i = d.bot && d.bot.i > 0 ? d.bot.i : -1, x = i > 0 ? P[i * 3] : b.x, z = i > 0 ? P[i * 3 + 2] : b.z; return need(d, x, z) + (A * (d.z - z) > 0.5 ? 1.3 : 0) + (d === c && B.job === 0 ? -0.3 : 0) + (d.bot && d.bot.job === 0 && d !== c ? -0.3 : 0); };
  const me = cost(c); let r = 0, back = 0; for (const d of mates) if (d !== c) { if (cost(d) < me - (d.slot < c.slot ? 0 : 0.01)) r++; if (A * d.z < A * c.z) back++; }
  const think = lv.think * (0.75 + m.rnd() * 0.5); B.daft = (B.daft || 0) - think; if (r && B.daft < -1 && m.rnd() < (1 - lv.wits) * think * 0.55) B.daft = 0.6 + m.rnd() * 0.8; if (r && B.daft > 0) r = 0;
  // who of theirs gets there first, and by how much (B.race: over nothing, they do)
  let op = 9; for (const d of m.cars) if (d && d.side !== c.side && d.out <= 0) { const i = B.i > 0 ? B.i : 0, n = need(d, P[i * 3], P[i * 3 + 2]) + (A * (P[i * 3 + 2] - d.z) > 0.5 ? 0.9 : 0); if (n < op) op = n; } B.race = need(c, P[max(0, B.i) * 3], P[max(0, B.i) * 3 + 2]) - op;
  const danger = m.in === -A && m.inT < 3.2; B.last = back === 0; B.danger = danger; B.t = think; B.job = r === 0 ? 0 : danger && r === 1 ? 0 : r;
  // it's going in: whoever can stop it goes straight to where it'll be. The one at the back always has a go
  B.save = -1; if (danger && A * (c.z - b.z) < 0) { const i = stop(m, c, lv.air + 0.6); if (i > 0 || B.last) B.save = i > 0 ? i : m.pn - 1; }
  // the only one back, and they'll be on it first: don't dive in, stand them up (what they do instead's in drive). Not with their wits about them, though, and not for ever
  B.hold = B.job === 0 && !danger && B.last && B.race > 0.35 && A * (b.z - c.z) > 3 && m.rnd() < lv.wits + 0.15;
  B.fly = lv.sky && !m.R.heat && (B.job === 0 || danger) && m.phase === 'play' ? sky(m, c, lv) : -1;
  // after boost? A big one if there's time to go round by it, a little one if it's handy
  B.pad = -1; const easy = B.job > 0 && !B.last || B.hold && A * b.z > 0 || B.job === 0 && !danger && B.race < -1.6 && A * b.z > -20 || B.last && B.job > 0 && A * b.z > 8; if (c.boost < (B.job ? 65 : easy ? 35 : 18) && !danger && m.rnd() < 0.85) { let bd = easy ? 27 : 5; m.pads.forEach((p, i) => { if (p.t > 0.6) return; const d = hyp(p.x - c.x, p.z - c.z) * (p.big ? 0.5 : 1) + (A * (p.z - b.z) > 2 ? 9 : 0) + abs(wrap(atan2(p.x - c.x, p.z - c.z) - atan2(c.f[0], c.f[2]))) * 2.2 - (i === B.pad0 ? 3 : 0); if (d < bd) { bd = d; B.pad = i; } }); } B.pad0 = B.pad;
}
// on the way somewhere: over the nearest boost that's hardly out of the way
const VIA = [0, 0]; function via(m, c, x, z) { VIA[0] = x; VIA[1] = z; if (c.boost > 85) return VIA; const go = hyp(x - c.x, z - c.z), h = atan2(x - c.x, z - c.z), hc = atan2(c.f[0], c.f[2]); if (go < 9) return VIA; let bd = min(14, go * 0.65); for (const p of m.pads) { if (p.t > 0.2) continue; const dx = p.x - c.x, dz = p.z - c.z, d = hyp(dx, dz); if (d < bd && d > 1.5) { const a = atan2(dx, dz); if (abs(wrap(a - h)) < 0.42 && abs(wrap(a - hc)) < 0.5) { bd = d; VIA[0] = p.x; VIA[1] = p.z; } } } return VIA; }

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

// nose where the thrust's wanted, and the boost on when it's there; the last bit of it's a flip, if there's one left
function fly(m, c, lv) {
  const I = OUT, B = c.bot, b = m.ball; B.ft -= 1 / 60; const t = max(0.04, B.ft), i = clamp(Math.round(t * 20), 1, m.pn - 1), q = aim(m, c, i, 0.95), x = q[0] + B.fx, y = q[1] + B.fz * 0.5, z = q[2] + B.fz; I.x = I.y = I.gas = I.boost = I.jump = I.slide = 0;
  const jl = c.jt < 0.2 ? 2.9 * (0.2 - c.jt) / 0.2 : 0, k = 2 / (t * t), ax = (x - c.x - c.vx * t) * k, ay = (y - c.y - (c.vy + jl) * t + 0.5 * GR * t * t) * k, az = (z - c.z - c.vz * t) * k, n = sqrt(ax * ax + ay * ay + az * az) || 1, f = c.f, u = c.u, r = c.r; if (c.jt < 0.2) I.jump = 1;
  const dx = b.x - c.x, dy = b.y - c.y, dz = b.z - c.z, d = sqrt(dx * dx + dy * dy + dz * dz); if (t < 0.05 && d > 3.2 || n > 60 && t > 0.3 && d > 4 || d < 1.9 && t < 0.1) { B.up = 0; return level(m, c); }
  if (d < 2.9 && c.dj && c.jt > 0.25 && c.aj < 1.2 && c.flip < 0 && m.rnd() < lv.flip) { const a = wrap(atan2(dx, dz) - atan2(f[0], f[2])); I.jump = c.lj ? 0 : 1; if (dy < 1.3 && I.jump) { I.x = clamp(-Math.sin(a), -1, 1); I.y = Math.cos(a); } return I; }
  const wx = n > 3 ? ax / n : f[0], wy = n > 3 ? ay / n : f[1], wz = n > 3 ? az / n : f[2], X = f[1] * wz - f[2] * wy, Y = f[2] * wx - f[0] * wz, Z = f[0] * wy - f[1] * wx, dot = f[0] * wx + f[1] * wy + f[2] * wz, pi = X * r[0] + Y * r[1] + Z * r[2], ya = X * u[0] + Y * u[1] + Z * u[2], wp = c.wx * r[0] + c.wy * r[1] + c.wz * r[2], wu = c.wx * u[0] + c.wy * u[1] + c.wz * u[2];
  I.y = clamp(pi * 3.4 - wp * 0.55, -1, 1); I.x = clamp(-(ya * 3.4 - wu * 0.55), -1, 1); I.boost = c.boost > 0 && dot > 0.88 && n > TH * 0.35 ? 1 : 0; return I;
}

export function drive(m, c) {
  const lv = m.level[c.side] || LEVELS[1], A = m.way(c.side), b = m.ball, B = c.bot || (c.bot = { t: 0, i: -1, job: 0, pad: -1, ex: 0, ez: 0, offT: 0, last: false, hop: 0, two: 0, danger: false, stuck: 0, daft: 0, race: 0, save: -1, hold: false, fly: -1, up: 0, ft: 0, fx: 0, fz: 0, pad0: -1, dare: 0 }), I = OUT; I.x = I.y = I.gas = I.boost = I.jump = I.slide = 0;
  B.t -= 1 / 60; if (B.t <= 0) look(m, c); if (m.phase === 'goal') { const s = c.side === (m.cars[m.by] || c).side; I.gas = 1; I.x = s ? 1 : 0.4; I.slide = s ? 1 : 0; I.jump = s && c.on && m.rnd() < 0.02 ? 1 : 0; return I; }
  const own = -A * L, dx = b.x - c.x, dy = b.y - c.y, dz = b.z - c.z, d = sqrt(dx * dx + dy * dy + dz * dz);
  // up in the air: a second one, or a flip into it, if it's there to be hit; or a bit of boost at it
  if (!c.on) {
    if (B.up && c.flip < 0) return fly(m, c, lv);
    if (B.hop > 0) { B.hop -= 1 / 60; if (c.jt < 0.2 && B.high) I.jump = 1; else if (B.two && c.dj && c.jt > 0.16 && d < 3.3 && c.flip < 0) { const a = wrap(atan2(dx, dz) - atan2(c.f[0], c.f[2])); I.jump = c.lj ? 0 : 1; if (dy < 1.1) { I.x = clamp(-Math.sin(a), -1, 1); I.y = Math.cos(a); } } else if (B.high && lv.air > 3 && dy > 0.6 && c.boost > 5 && c.flip < 0) { I.y = c.f[1] < 0.55 ? -0.8 : 0; I.boost = c.f[1] > 0.2 ? 1 : 0; } else if (c.jt > 0.3 && c.flip < 0) return level(m, c); } else if (c.flip < 0) return level(m, c); return I; }
  if (B.up && c.jt < 0.1 && B.ft > 0.2) { I.jump = 1; I.gas = 1; B.ft -= 1 / 60; return I; } B.hop = 0; B.up = 0;
  // stuck against something: back off it
  const v = c.vx * c.f[0] + c.vz * c.f[2]; if (abs(v) < 0.8 && m.phase === 'play' && m.pt > 1) B.stuck += 1 / 60; else if (B.stuck < 1) B.stuck = max(0, B.stuck - 1 / 30); if (B.stuck > 1) { B.stuck += 1 / 60; if (B.stuck > 1.9) B.stuck = 0; I.gas = -1; I.x = dx * c.f[2] - dz * c.f[0] > 0 ? 1 : -1; return I; }
  // a high one they can fly to: straight up at it
  if (B.fly > 0 && !c.lj) { B.up = 1; B.ft = B.fly / 20; B.fly = -1; B.fx = B.ex * 0.5; B.fz = B.ez * 0.5; I.jump = 1; I.gas = 1; return I; }
  // the kick-off: flat out at it, and flip into it
  if (b.x === 0 && b.z === 0 && B.job === 0 && b.y < BR + 0.1) { steer(c, B.ex * 0.4, -A * 0.4, 99, lv, 1); if (d < 5.2 && lv.flip > 0.3 && v > 11) { I.jump = c.lj ? 0 : 1; B.hop = 0.8; B.two = 1; B.high = 0; } return I; }
  // it's going in: get to where it'll be, and up at it if it's over them
  if (B.save > 0) {
    const i = clamp(B.save, 1, m.pn - 1), t = i / 20, x = m.path[i * 3] + B.ex * 0.5, y = m.path[i * 3 + 1], z = clamp(m.path[i * 3 + 2] - A * 1.1, -L - 1, L + 1), e = hyp(x - c.x, z - c.z), a = steer(c, x, z, max(e / max(0.1, t), e > 2 ? 7 : 0), lv, 1); B.save = max(1, B.save - 1 / 3);
    if (e > 9 && abs(a) > 2.2 && v < 3) { I.gas = -1; I.x = -I.x; I.slide = 0; }      // (facing the wrong way and no time to turn: back into it)
    const q = hyp(dx, dz), vq = -(dx * (b.vx - c.vx) + dz * (b.vz - c.vz)) / (q || 1), tb = vq > 1 ? (q - 1.9) / vq : 9; if (tb < 0.42 && b.y + b.vy * tb - 0.5 * GR * tb * tb > BR + 0.55 || tb < 0.2 && m.rnd() < lv.flip * 0.5) { I.jump = c.lj ? 0 : 1; B.hop = 0.9; B.two = 1; B.high = b.y > BR + 1.4 ? 1 : 0; } return I;
  }
  if (B.hold && B.pad < 0) { const q = clamp(abs(b.z - own) * 0.55, 4, 34), k = q / max(6, abs(b.z - own)), x = b.x * clamp(k, 0.15, 0.75), z = own + A * q, e = hyp(x - c.x, z - c.z), w = via(m, c, x, z); if (e < 4) { steer(c, b.x, b.z, 5, lv, 0); I.slide = 0; } else steer(c, w[0], w[1], clamp(e * 1.2, 6, 99), lv, 0); return I; }
  if ((B.job === 0 || B.danger && B.last) && !(B.pad >= 0 && B.job === 0 && !B.danger)) {
    // through it, at their goal: the far bit of it if there's somebody in the way, whichever's nearer off the wall if there isn't an angle
    const i = B.i > 0 ? B.i : min(m.pn - 1, 24), t = i / 20, bx = m.path[i * 3], by = m.path[i * 3 + 1], bz = m.path[i * 3 + 2], close = d < 6 ? d / 6 : 1; let gx = clamp(bx * 0.25, -GW * 0.55, GW * 0.55), gz = A * (L + 2); const wrong = A * (c.z - bz) > -0.6, deep = A * bz < -L * 0.45;
    if (deep) { gx = sign(bx || c.x || 1) * W * 0.8; gz = A * min(L, A * bz + 30); }      // (their own end: away up the side, never across the middle)
    else if (A * bz > L * 0.3 && abs(bx) > 15 && abs(bx) > (L - A * bz) * 0.9) { let q = null; for (const s of m.cars) if (s && s !== c && s.side === c.side && s.out <= 0 && A * s.z < A * bz + 6 && A * s.z > -5 && (!q || abs(s.x) < abs(q.x))) q = s; if (q && lv.wits > m.pt * 0.31 % 1 * 0.9) { gx = -sign(bx) * 2; gz = A * (L - 13); } }      // (out wide, and somebody's up with them: across the front of it, for them)
    else if (lv.wits > 0.5) { let q = null; for (const s of m.cars) if (s && s.side !== c.side && s.out <= 0 && A * s.z > A * bz + 3 && abs(s.x) < 12 && (!q || A * s.z > A * q.z)) q = s; if (q && A * bz > 0) gx = (q.x > gx ? -1 : 1) * GW * 0.55; }      // (past whoever's in it)
    let ux = gx - bx, uz = gz - bz; let l = hyp(ux, uz) || 1; ux /= l; uz /= l; { const j = min(m.pn - 1, i + 1), bvx = (m.path[j * 3] - bx) * 20, bvz = (m.path[j * 3 + 2] - bz) * 20, lat = j > i ? bvx * uz - bvz * ux : 0, k = clamp(lat / (max(8, v) + 9), -0.75, 0.75) * lv.lead; const nx = ux - uz * k, nz = uz + ux * k; l = hyp(nx, nz); ux = nx / l; uz = nz / l; }      // (it's rolling across them: hit it that much against the roll)
    const e = hyp(bx - c.x, bz - c.z), al = ((bx - c.x) * ux + (bz - c.z) * uz) / (e || 1);
    let r = al > 0.86 ? (e > 3.5 ? 1.7 : 0.55) : clamp(1.2 + (0.86 - al) * 4.4, 1.2, min(7, e * 0.6 + 1.6)), tx = bx - ux * r, tz = bz - uz * r; if (wrong) { const s = sign((c.x - bx) || 1); if (e < 14) { tx = bx + s * 3.4; tz = bz - A * 5.5; } else { tx = bx + s * 2; tz = bz - A * 7; } }      // (the wrong side of it: round it, not through it)
    tx += B.ex * close * 0.8; tz += B.ez * close * 0.5; tx = clamp(tx, -W + 1, W - 1); const lim = abs(tx) < GW - 0.8 ? L + 2 : L - 0.8; tz = clamp(tz, -lim, lim); const go = hyp(tx - c.x, tz - c.z), want = t > 0.15 && !wrong && e > 3 ? clamp(go / max(0.12, t - 0.12) * 1.1, 9, 99) : 99, a = steer(c, tx, tz, al > 0.6 || B.danger ? max(want, B.danger ? 99 : 9) : want, lv, (lv.boost > (m.t * 0.7 + c.slot * 0.37) % 1 || B.danger) && (want > GO && (B.race > -0.9 || al > 0.9 && e < 16 && A * bz > 0 || c.boost > 70) || B.danger));
    // it's in front, and near enough: up at it if it's high, a flip through it if it's not
    const ahead = abs(a) < 0.35 && al > 0.5 && !wrong, vc = (dx * (c.vx - b.vx) + dz * (c.vz - b.vz)) / (hyp(dx, dz) || 1), tc = vc > 2 ? (d - 2) / vc : 9, off = abs((b.x + b.vx * tc - c.x - c.vx * tc) * c.f[2] - (b.z + b.vz * tc - c.z - c.vz * tc) * c.f[0]); if (tc > 1) B.dare = 0; if (ahead && by > BR + 0.75 && b.y > BR + 0.6 && by < BR + lv.air && t < 0.75 && e < 7.5 && t > 0.2) { I.jump = c.lj ? 0 : 1; B.hop = 1.1; B.two = by > BR + 1.5 || m.rnd() < lv.flip ? 1 : 0; B.high = by > BR + 1.2 ? 1 : 0; } else if (ahead && b.y < BR + 0.9 && abs(b.vy) < 3 && v > 6 && c.near < 0.5 && tc > 0.24 && tc < 0.36 && Math.cos(a) * d > 2.4 && off < 0.9 && al > 0.8 && (B.dare = B.dare || m.rnd()) < lv.flip) { I.jump = c.lj ? 0 : 1; B.hop = 0.7; B.two = 1; B.high = 0; }
    return I;
  }
  if (B.pad >= 0) { const p = m.pads[B.pad]; if (p.t <= 0.4 && c.boost < 95) { steer(c, p.x, p.z, 99, lv, 0); return I; } B.pad = -1; B.t = 0; }
  // not theirs: the one behind stops between it and the goal, anybody else waits for it to come loose, a bit behind it and to the side
  const dist = abs(b.z - own); let tx, tz; if (B.last) { const k = clamp(dist * 0.42, 3, 26); tx = b.x * clamp(k / max(6, dist), 0.12, 0.6); tz = own + A * k; } else if (A * b.z > L * 0.3 && abs(b.x) > 13 && B.job === 1) { tx = -sign(b.x) * 4; tz = A * (L - 23); } else { const s = c.slot % 2 ? 1 : -1; tx = clamp(b.x * 0.35 + s * (7 + B.job * 2), -W + 4, W - 4); tz = clamp(b.z - A * (9 + B.job * 5), -L + 6, L - 6); }
  tx += B.ex; const go = hyp(tx - c.x, tz - c.z); if (go < 3.2) { const a = steer(c, b.x, b.z, 3, lv, 0); I.gas = abs(a) > 0.5 ? 0.45 : 0; I.slide = 0; } else { const w = via(m, c, tx, tz); steer(c, w[0], w[1], clamp(go * 1.1, 4, 99), lv, go > 24 && lv.boost > 0.7 && c.boost > 50); } return I;
}
