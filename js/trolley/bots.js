// RACE A MATE: THE COMPUTER'S RACERS (docs/modes/trolley.md). Each has their own way round: how wide they go, how brave they are about the gaps, how often they get it
// wrong. think(race, c) says what they do with the car this step, as a thumb would. Nothing here but numbers: it runs in plain Node
import { bend } from '../salad/data.js';
import { MAIN, SIDE, LAP, N, PADS, SOFT, JUMPS } from './track.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, round, sign } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => (a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a);
// k: how fast next to you; oops: mistakes a minute; slide: how often they slide a bend; food: how long they dither with it; brave: the gaps; boost: how much of a straight they'll burn it on. How they keep you company: lo and hi, the slowest and the quickest they'll
// go to be about where they want to be (ease: how much slower still, if you've been a long way back for a good while: a race is never on your own); end: how much of a lead the ones in front still want by the flag (under 0: they let you by)
export const LEVELS = [{ n: 'STEADY', k: 0.76, oops: 5, slide: 0.1, food: 5, brave: 0.12, boost: 0.25, lo: 0.56, hi: 0.97, end: -1.1, over: 0.9 }, { n: 'PROPER', k: 0.87, oops: 3, slide: 0.45, food: 3, brave: 0.3, boost: 0.6, lo: 0.7, ease: 0.15, hi: 0.985, end: 0, over: 0.6 }, { n: 'BLACK FRIDAY', k: 0.95, oops: 1.4, slide: 0.9, food: 1.2, brave: 0.5, boost: 1, lo: 0.8, ease: 0.12, hi: 1.01, end: 0.45, over: 0.15 }];
// where each likes to be, metres in front of whoever they're keeping company (somebody to catch, somebody behind you: nearly all the way round)
const SPOTS = [6, -7, 13, -13, 21, 2, -20, -3];
// their own ways of going about it. wide: which side they like; nerve: over 1, braver than most; oops: over 1, clumsier
const WAYS = { ronnie: { wide: 0.1, nerve: 1.3, oops: 1.3 }, tommy: { wide: -0.4, nerve: 1.5, oops: 1.1 }, chloe: { wide: 0.3, nerve: 0.4, oops: 0.6 }, lewis: { wide: -0.6, nerve: 1.2, oops: 1 }, harry: { wide: 0.6, nerve: 0.9, oops: 1.2 }, aidan: { wide: 0, nerve: 0.7, oops: 0.9 }, noah: { wide: 0.5, nerve: 1.1, oops: 1 }, oliver: { wide: -0.2, nerve: 1.6, oops: 0.7 },
  dylan: { wide: -0.5, nerve: 1.4, oops: 1.2 }, connor: { wide: 0.4, nerve: 1, oops: 0.8 }, ethan: { wide: 0.2, nerve: 0.8, oops: 1 }, ian: { wide: 0, nerve: 0.2, oops: 0.8 }, alfie: { wide: -0.3, nerve: 1.7, oops: 1.4 }, aidanw: { wide: 0.6, nerve: 1.2, oops: 1 }, ben: { wide: -0.6, nerve: 0.9, oops: 1.1 }, joe: { wide: 0.3, nerve: 1.3, oops: 1 } };
const DT = 1 / 60, OUT = { x: 0, y: 0, slide: 0, use: 0, boost: 0 };
// the quickest it'll go round a bend this tight (one over its radius), without the handbrake
const QUICK = Array.from({ length: 70 }, (_, i) => { let v = 22; while (v > 1.5 && bend(v) * 1.06 < i / 100) v -= 0.1; return v; }), quickest = (b) => QUICK[min(69, Math.ceil(b * 100))];
const PADAT = PADS.map(([x, z]) => at(x, z)), SOFTAT = SOFT.map(([, x, z]) => at(x, z));
function at(x, z) { let b = 0, d = 1e9; MAIN.pts.forEach((p, i) => { const e = hypot(p.x - x, p.z - z); if (e < d) { d = e; b = i; } }); const p = MAIN.pts[b]; return { s: b * LAP / N, o: (x - p.x) * -p.tz + (z - p.z) * p.tx }; }

export function think(r, c, as = null) {
  const R = r.rnd, lv = as || LEVELS[c.level] || LEVELS[1], me = WAYS[c.id] || WAYS.ronnie, I = OUT; I.x = I.y = I.slide = I.use = I.boost = 0;
  const m = c.m || (c.m = { path: null, i: 0, o: me.wide * 0.6, o2: me.wide * 0.6, k: lv.k * (0.985 + 0.03 * R()), kb: 0, oops: 0, ok: '', next: 4 + 10 * R(), fd: 1, back: 0, slow: 0, sl: 0, asked: -1, late: 0.05 + 0.4 * R() }); if (!m.kb) m.kb = m.k;
  if (r.phase === 'count') return I; if (r.t < m.late) return I;
  // how it's going against whoever's really playing (a different one each, in a room): near enough where it likes to be with them, never by much at a time, and it's a race at the end
  { let n = 0, q = null; for (const o of r.cars) if (o && o !== c && o.level === null && !o.gone && !o.fin) n++; if (n && lv.hi) { let w = c.slot % n; for (const o of r.cars) if (o && o !== c && o.level === null && !o.gone && !o.fin && w-- === 0) { q = o; break; } }
    if (q) { const u = clamp(q.p / (r.laps * LAP), 0, 1), spot = SPOTS[(c.slot * 3 + r.seed) % 8] + 5 * sin(r.t * 0.13 + c.slot * 2.1), want = spot > 0 ? spot * (1 + (lv.end - 1) * u * u * u) : spot * (1 - 0.3 * u) - (lv.end < 0 ? 9 * u * u * u : 0), e = clamp((want - (c.p - q.p)) / 16, -1, 1); m.far = clamp((m.far || 0) + (c.p - q.p - want > 18 ? DT / 12 : -DT / 5), 0, 1); const lo = lv.lo - (lv.ease || 0) * m.far; m.k += (clamp(m.kb + (e > 0 ? e * (lv.hi - m.kb) : e * (m.kb - lo)), lo, lv.hi) - m.k) * DT * 1.2; } else m.k = m.kb; if (c.fin) m.k = 0.62; }
  // where on its way it is. A way of its own is picked a few metres before it leaves the lap
  const s = ((c.p % LAP) + LAP) % LAP; if (!m.path || (m.path !== MAIN && m.i >= m.path.pts.length - 3)) { m.path = MAIN; m.i = round(s / LAP * N) % N; }
  if (m.path === MAIN && !c.fin) for (let n = 0; n < SIDE.length; n++) { const w = SIDE[n], d = w.from - s; if (d > 0 && d < 0.6 && m.asked !== n + c.lap * 10) { m.asked = n + c.lap * 10; const odds = w.gamble ? lv.brave * me.nerve * (r.far(c) > 0.6 ? 1.3 : 0.9) : 0.3; if (R() < odds) { m.path = w; m.i = 0; m.o2 = 0; break; } } }
  // (shoved off it, round the other side of something: whichever way's nearest from here)
  { const L = m.path.pts, a = L[min(L.length - 1, m.i)]; if (hypot(c.x - a.x, c.z - a.z) > 2.1) { const w = c.which ? SIDE[c.which - 1] : MAIN; let b = 1e9; w.pts.forEach((q, i) => { let d = w === MAIN ? abs(i * LAP / N - s) : 0; if (d > LAP / 2) d = LAP - d; const e = hypot(c.x - q.x, c.z - q.z); if (d < 8 && e < b) { b = e; m.i = i; } }); m.path = w; } }
  const P = m.path.pts, n = P.length, loop = m.path === MAIN, get = (i) => P[loop ? (i % n + n) % n : clamp(i, 0, n - 1)];
  for (let q = 0; q < 6; q++) { const a = get(m.i + 1); if ((c.x - a.x) * a.tx + (c.z - a.z) * a.tz > 0) m.i = loop ? (m.i + 1) % n : min(n - 1, m.i + 1); else break; } 
  const f = c.vx * sin(c.a) + c.vz * cos(c.a), here = get(m.i), off = (c.x - here.x) * -here.tz + (c.z - here.z) * here.tx;
  // where across it: its own side, food if it's got none, round whoever's in front, round what's on the floor
  if ((r.n + c.slot * 7) % 12 === 0) {
    let o = loop ? me.wide * 0.9 : 0; if (loop) {
      if (!c.food) { let best = 9, bo = null; PADAT.forEach((p, i) => { if (!r.pads[i].k) return; const d = ((p.s - s) % LAP + LAP) % LAP, q = abs(p.o - off); if (d > 1.5 && d < 9 && q < 2.4 && q < best) { best = q; bo = p.o; } }); if (bo !== null) o = bo; }
      SOFTAT.forEach((p, i) => { if (r.soft[i]) return; const d = ((p.s - s) % LAP + LAP) % LAP; if (d > 0.8 && d < 6 && abs(p.o - o) < 0.8) o = p.o + (o >= p.o ? 0.95 : -0.95); }); }
    // (the planks over the ford: some go for them, some paddle)
    if (loop) for (const j of JUMPS) if (j.w < 4) { const d = j.i * LAP / N - s; if (d > -2 && d < 15) { if (m.plank !== c.lap) { m.plank = c.lap; m.dare = R() < 0.3 + 0.35 * me.nerve; } if (m.dare) o = j.o; else o = -1.5; } }
    for (const q of r.things) { const dx = q.x - c.x, dz = q.z - c.z, u = dx * sin(c.a) + dz * cos(c.a), v = dz * sin(c.a) - dx * cos(c.a); if (u > 0.5 && u < 6 && abs(v) < 0.95 && R() < 0.4 + 0.5 * c.level) o = off + (v > 0 ? -1.1 : 1.1); }
    for (const q of r.cars) if (q && q !== c) { const dx = q.x - c.x, dz = q.z - c.z, u = dx * sin(c.a) + dz * cos(c.a), v = dz * sin(c.a) - dx * cos(c.a), gain = f - (q.vx * sin(c.a) + q.vz * cos(c.a)); if (u > 0.4 && u < 2.8 && abs(v) < 0.8 && gain > -0.4 || (q.level === null && u > -1.3 && u < 3 + max(0, gain) * 0.9 && abs(v) < 1.15)) { const L = here.l + off, W = here.r - off; o = off + (abs(L - W) < 0.6 || u < 0.9 ? (v > 0 ? -1 : 1) : W > L ? 1 : -1) * (q.level === null ? 1.3 : 1.05); }
      // (you, right up behind and quicker: it moves over for you. The harder they are the less they do)
      else if (q.level === null && lv.over && u < -0.5 && u > -6 && abs(v) < 1.25 && gain < 0.3) { if (!m.ov) m.ov = R() < lv.over ? (abs(v) > 0.25 ? (v > 0 ? -1 : 1) : here.r - off > here.l + off ? 1 : -1) : 2; if (m.ov < 2) o = off + m.ov * (1.35 - abs(v)); m.ovt = 1.2; } }
    if (m.ov && (m.ovt -= 0.2) < 0) m.ov = 0;
    m.o2 = o; }
  m.o += clamp(m.o2 - m.o, (m.ov ? -3.5 : -2) * DT, (m.ov ? 3.5 : 2) * DT);
  // a mistake: turning in late, forgetting to, letting go, having a look at the offers
  if (!c.fin && (m.next -= DT) < 0) { m.next = 60 / (lv.oops * me.oops) * (0.5 + R()); m.ok = ['late', 'stare', 'let', 'wide'][Math.floor(R() * 4)]; m.oops = m.ok === 'let' ? 0.7 : 0.45 + 0.5 * R(); } if (m.oops > 0) m.oops -= DT; const bad = m.oops > 0 ? m.ok : '';
  // where it's looking, and which way that is
  const look = 1.35 + max(0, f) * 0.3, j = m.i + round(look / 0.5); let lo = 9, hi = 9; for (let q = 0; q <= 5; q++) { const a = get(j - 3 + q); lo = min(lo, a.l); hi = min(hi, a.r); } const T = get(j), o = bad === 'wide' ? -0.8 * sign(T.bend || 1) * 1.4 : lo + hi < 1.2 ? (hi - lo) / 2 : clamp(m.o, -max(0, lo - 0.5), max(0, hi - 0.5)), tx = T.x - T.tz * o, tz = T.z + T.tx * o, e = wrap(atan2(tx - c.x, tz - c.z) - c.a);
  I.x = clamp(-e * 2.3 - c.w * -0.06, -1, 1); if (bad === 'late') I.x *= 0.35; if (bad === 'stare') I.x *= 0.1;
  // how fast it can take what's coming
  let b = 0; const ahead = round((1.2 + max(0, f) * 0.62) / 0.5); for (let q = 1; q <= ahead; q++) b = max(b, abs(get(m.i + q).bend)); const now = abs(get(m.i + 2).bend), tight = lo + hi < 1.5 && !loop, ok = min(tight ? 6.4 : 22, m.sl ? max(quickest(b), 3 / max(0.05, b)) : quickest(b) * 0.96);
  I.y = f > ok + 1.5 ? -0.4 : f > ok + 0.35 ? 0.05 : 1; if (bad === 'let') I.y = 0; if (abs(e) > 1.2 && f > 2.5) I.y = -0.3;
  // (right up behind somebody, or coming in on them: it lifts off till there's a way by. People don't drive into each other all day)
  if (!c.fin) for (const q of r.cars) if (q && q !== c && !q.gone) { const dx = q.x - c.x, dz = q.z - c.z, u = dx * sin(c.a) + dz * cos(c.a), v = dz * sin(c.a) - dx * cos(c.a), gain = f - (q.vx * sin(c.a) + q.vz * cos(c.a)); if (u > 0.5 && u < 1.55 + max(0, gain) * 0.35 && abs(v) < 0.8 && gain > -0.3 && q.vx * q.vx + q.vz * q.vz > 4) { I.y = min(I.y, gain > 1.5 ? -0.5 : 0); m.behind = 1; } }
  if (!m.sl && now > 0.2 && f > 4.4 && abs(I.x) > 0.45 && loop && m.asl !== m.i >> 3) { m.asl = m.i >> 3; if (R() < lv.slide) m.sl = 1; } if (m.sl && (now < 0.1 || c.ch > 1.35 || f < 2.4 || -e * c.sl < -0.12)) m.sl = 0; I.slide = m.sl;
  // the boost: on the way out of a bend and down a straight, if there's enough in it to be worth it
  if (I.y > 0.5 && c.bo > 8 && b < 0.09 && abs(e) < 0.2 && f > 3 && !bad && !c.fin) { if (m.bu === undefined || (r.n + c.slot) % 90 === 0) m.bu = R() < lv.boost; if (m.bu && (c.bo > 30 || m.bn)) { I.boost = 1; m.bn = 1; } else m.bn = 0; } else m.bn = 0;
  // up against something: back off it and try again
  if (m.back > 0) { m.back -= DT; I.y = -1; I.x = -m.bx; I.slide = 0; } else if (abs(f) < 0.7 && r.t > 1.5 && !c.sp && !c.gh) { if ((m.slow += DT) > 0.8) { m.slow = 0; m.back = 0.75; m.bx = I.x || (R() < 0.5 ? 1 : -1); } } else m.slow = max(0, m.slow - DT);
  // its food
  if (c.food && !c.fin) { if (m.had !== c.food) { m.had = c.food; m.fd = lv.food * (0.4 + R()); m.fw = 0; } m.fd -= DT; m.fw += DT; if (m.fd < 0) { const k = c.food; let ahead_ = 99, behind = 99; for (const q of r.cars) if (q && q !== c && !q.fin) { const g = q.p - c.p; if (g > 0) ahead_ = min(ahead_, g); else behind = min(behind, -g); }
    const straight = b < 0.12, go = k === 1 || k === 8 ? straight : k === 2 || k === 6 ? behind < 7 || m.fw > 11 : k === 3 ? (ahead_ < 18 && straight) || m.fw > 12 : k === 4 ? behind < 4.5 || (straight && m.fw > 7) : k === 5 ? ahead_ < 7 || m.fw > 9 : true; if (go) I.use = 1; } } else m.had = 0;
  return I;
}
