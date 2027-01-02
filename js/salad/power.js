// ROCKET LEAGUE: POWER-UPS (docs/salad.md). Everybody gets one every ten seconds or so, theirs till they use it. What each does to the match (sim.js); no three.js, no page.
//   POWER[n]   { name, line }: what c.pw is.   tick(m, inputs): 60 times a second: gives them out, and uses them.   does(m, h): every tick: the ones that go on for a bit
// c.pw what they've got (0: nothing), c.nx s till the next, c.ef what's happening to them (4 toffee, 5 magnet, 7 big dinner, 9 buttered) and c.et s left of it
import { axes, CAR, room } from './sim.js';
export const POWER = [null,
  { name: 'BIG BOOT', line: 'Boots the nearest one of them' },
  { name: 'LONG ARM', line: 'Slaps the ball at their goal from anywhere' },
  { name: 'FROZEN PEAS', line: 'Freezes the ball where it is' },
  { name: 'STICKY TOFFEE', line: 'The ball sticks to your bonnet. Again to fire it' },
  { name: 'MAGNET', line: 'The ball comes to you' },
  { name: 'SWAPSIES', line: 'Swaps you with one of them' },
  { name: 'BIG DINNER', line: 'Flat out, and anybody you touch is scrap' },
  { name: 'LEAF BLOWER', line: 'Blows everything away from you' },
  { name: 'BUTTER', line: 'Butters their tyres' },
];
const { sqrt, max, min, abs } = Math, hyp = (a, b, c = 0) => sqrt(a * a + b * b + c * c), L = 51.2, GW = 8.96, EVERY = 8;      // (sim.js BOWL: said again here, or each would need the other first)
const foes = (m, c, far) => m.cars.filter(d => d && d.side !== c.side && d.out <= 0 && hyp(d.x - c.x, d.y - c.y, d.z - c.z) < far).sort((p, q) => hyp(p.x - c.x, p.z - c.z) - hyp(q.x - c.x, q.z - c.z));
const NEED = { 1: 34, 6: 200, 9: 30 };      // (the ones that need somebody to do it to, and how near)

export function tick(m, inputs) {
  for (const c of m.cars) if (c) {
    if (c.et > 0) { c.et = max(0, c.et - 1 / 60); if (!c.et) { if (m.ball.st === c.slot) loose(m, c, 0); c.ef = 0; } } if (c.out > 0) { c.ef = c.et = 0; continue; }
    if (!c.pw) { c.nx = max(0, c.nx - 1 / 60); if (!c.nx && !m.ghost) { c.pw = 1 + Math.floor(m.rnd() * (POWER.length - 1)); m.say('got', { slot: c.slot, p: c.pw }); c.wait = 0.6 + m.rnd() * 2.5; } }
    if (m.ghost) continue; const I = c.human && inputs ? inputs.get(c.slot) : null, down = I ? !!I.use : wants(m, c), hit = down && !c.lu; c.lu = I ? down : false;
    if (hit && m.ball.st === c.slot) { loose(m, c, 17); c.ef = c.et = 0; } else if (hit && c.pw && use(m, c)) { c.pw = 0; c.nx = EVERY; }
  }
}
function use(m, c) {
  const b = m.ball, here = b.y > -5, w = m.way(c.side), F = NEED[c.pw] ? foes(m, c, NEED[c.pw]) : null; if (F && !F.length) return false; let on = -1; const p = c.pw;
  if (p === 1) { const d = F[0], x = d.x - c.x, z = d.z - c.z, l = hyp(x, z) || 1; d.kx += x / l * 19; d.kz += z / l * 19; d.ky += 8.5; d.wx += (m.rnd() - 0.5) * 9; d.wz += (m.rnd() - 0.5) * 9; on = d.slot; }
  else if (p === 2) { if (!here) return false; b.ice = 0; if (b.st >= 0 && b.st !== c.slot) b.st = -1; const x = max(-GW + 2.5, min(GW - 2.5, b.x * 0.3)) - b.x, z = w * (L + 2) - b.z, l = hyp(x, z) || 1, v = 30; b.vx = x / l * v; b.vz = z / l * v; b.vy = min(7.5, 1.5 + l * 0.06); m.touched(c, v); m.fresh = true; }
  else if (p === 3) { if (!here || b.st >= 0) return false; b.ice = 3.5; m.fresh = true; }
  else if (p === 4) { c.ef = 4; c.et = 9; }
  else if (p === 5) { if (!here) return false; c.ef = 5; c.et = 5; }
  else if (p === 6) { const d = F[Math.floor(m.rnd() * F.length)]; for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'wx', 'wy', 'wz']) { const t = c[k]; c[k] = d[k]; d[k] = t; } const q = c.q.slice(); for (let i = 0; i < 4; i++) { c.q[i] = d.q[i]; d.q[i] = q[i]; } axes(c); axes(d); c.bot = d.bot = null; on = d.slot; }
  else if (p === 7) { c.ef = 7; c.et = 7; }
  else if (p === 8) { for (const d of foes(m, c, 18)) { const x = d.x - c.x, z = d.z - c.z, l = hyp(x, z) || 1; d.kx += x / l * 14; d.kz += z / l * 14; d.ky += 5.5; } if (here && b.ice <= 0) { const x = b.x - c.x, z = b.z - c.z, l = hyp(x, z) || 1; if (l < 20) { b.st = -1; b.vx += x / l * 21; b.vz += z / l * 21; b.vy += 5; m.touched(c, 20); m.fresh = true; } } }
  else if (p === 9) { for (const d of F) if (d.ef !== 7) { d.ef = 9; d.et = 5; } on = F[0].slot; }
  m.say('power', { slot: c.slot, p, on, x: c.x, y: c.y, z: c.z }); return true;
}
// the ball's off somebody's bonnet: v, how hard they threw it
function loose(m, c, v) { const b = m.ball; b.st = -1; b.vx = c.vx + c.f[0] * v; b.vy = c.vy + c.f[1] * v + (v ? 4 : 0); b.vz = c.vz + c.f[2] * v; b.lt = 0; c.tk = m.tick; m.fresh = true; if (v) m.touched(c, v); }

export function does(m, h) {
  const b = m.ball; if (b.st >= 0) { const c = m.cars[b.st]; if (!c || c.out > 0 || c.ef !== 4) b.st = -1; else { if (!m.ghost && c.et > 5) c.et = 5; const a = CAR.FWD + CAR.LZ + m.br * 0.88, u = 0.3 + m.br * 0.42; b.x = c.x + c.f[0] * a + c.u[0] * u; b.y = max(m.br, c.y + c.f[1] * a + c.u[1] * u); b.z = c.z + c.f[2] * a + c.u[2] * u; const o = room(b.x, b.y, b.z); if (o < -m.br) { b.st = -1; b.x = c.x; b.y = c.y + m.br + 0.6; b.z = c.z; } b.vx = c.vx; b.vy = c.vy; b.vz = c.vz; b.last = c.slot; b.lt = 0; return; } }
  if (b.ice > 0) return;
  for (const c of m.cars) if (c && c.ef === 5 && c.out <= 0) pull(b, c, 24, 34, h);
  if (m.R.magnet) { let n = null, d = 15; for (const c of m.cars) if (c && c.out <= 0) { const l = hyp(c.x - b.x, c.y - b.y, c.z - b.z); if (l < d) { d = l; n = c; } } if (n) pull(b, n, 16, 13 * m.R.magnet, h); }
}
const pull = (b, c, far, k, h) => { const x = c.x + c.f[0] * 1.4 - b.x, y = c.y + 0.6 - b.y, z = c.z + c.f[2] * 1.4 - b.z, l = hyp(x, y, z) || 1; if (l > far) return; const a = k * (1.1 - l / far) * h; b.vx += x / l * a; b.vy += (k > 0 ? y / l : 0) * a; b.vz += z / l * a; };

// would a bot use what it's got, now?
function wants(m, c) {
  const b = m.ball; if (b.st === c.slot) return c.et < 2 && m.rnd() < 0.1; if (!c.pw || b.y < -5) return false; c.wait = (c.wait || 0) - 1 / 60; if (c.wait > 0 || m.rnd() > 0.08) return false; const w = m.way(c.side), d = hyp(b.x - c.x, b.y - c.y, b.z - c.z), k = c.wait < -5 ? 1.8 : 1, near = (f) => foes(m, c, f * k).length > 0;      // (kept it a while: near enough will do)
 
  switch (c.pw) { case 1: return near(16); case 2: return b.z * w > -10 && abs(b.x) < 32; case 3: return m.in === -w && m.inT < 1.6; case 4: return d < 9 * k; case 5: return d < 17 * k; case 6: return b.z * w < -5 && d > 22 / k; case 7: return near(30); case 8: return d < 9 * k || near(7); case 9: return near(20); } return false;
}
