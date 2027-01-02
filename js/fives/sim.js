// KICK ABOUT: THE MATCH (docs/fives.md has the contract). Six a side. The pitch, the ball, twelve people, the rules, the bots. Plain JavaScript: no three.js,
// no page, no clock of its own, its own random numbers: it runs in Node (tests/fivesim.test.mjs), and the same seed and inputs give the
// same match anywhere. Metres and seconds. x across -W..W, z along -L..L (PITCH), y up. Side 0 attacks -z, side 1 attacks +z
import { cardOf, LEVELS, OPTS, SCRAN, ROLE, SIDE, MEN } from './data.js';
export const PITCH = { W: 21, L: 34, GW: 2.5, GH: 2.2, R: 0.11, BOARD: 1.2, FENCE: 4, AREA: 10, PEN: 9, CIRCLE: 6, DT: 1 / 60 };
const { W, L, GW, GH, R, BOARD, FENCE, AREA, PEN, DT } = PITCH, G = 9.8, { abs, min, max, sign, PI } = Math;
// (not Math.hypot: that's several times slower, and it leaves rubbish behind every time it's called)
const hypot = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
export const ACTS = ['run', 'kick', 'pass', 'header', 'slide', 'barge', 'poke', 'dive', 'hold', 'throw', 'fall', 'up', 'skill', 'sig', 'eat', 'cheer', 'sulk', 'stumble'];
export const PHASES = ['kickoff', 'play', 'goal', 'set', 'half', 'pens', 'full'], SETS = ['kickoff', 'kickin', 'corner', 'goalthrow', 'free', 'pen'];
const TRAIL = 32;      // (how much of where somebody's been is kept, 60ths of a second: track())
const APART = 7.5;      // (how near a mate they'd go, m: apart())
const LONG = 0.2;      // (how much they like a long ball to somebody with room round him, and a bit more right across: onBall())
const BY = { BACK: 0.45, GO: 1.5, AT: 1.35 };      // (somebody running at him with it: how much further he drops off for each m/s over 4, and how ready he is to get a foot in as they go by: guard())
const HOLDS = 0.5;      // (how far a marker keeps to his own place when his man's a long way from goal, 0..1: with())
const RANGE = 23;      // (how far out a bot has a go from, m: chance())
const KEEP = 1.8;      // (how near a keeper with it in their hands the other side can get, m: fences())
const LEN = { kick: 0.42, pass: 0.34, header: 0.5, slide: 0.75, barge: 0.4, poke: 0.32, dive: 0.95, throw: 0.4, fall: 1.05, up: 0.55, skill: 0.45, eat: 0.7, stumble: 0.7 };
const P0 = { x: 0, y: 0, z: 0 }, SV = { x: 0, y: 0, z: 0 }, AH = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, t: 0 };      // (where a kick's worked out from: passTo(), shoot())
const NONE = { mx: 0, mz: 0, sprint: 0, pass: 0, shoot: 0, tackle: 0, skill: 0, sig: 0 };
const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])));
const WAYS = perms([4, 5, 6, 7]), THREE = perms([0, 1, 2]);      // (who's short, who's wide, who's behind, who's on the other side: keep(); who marks whom: chase())
const K1 = SIDE, OTHER = (side) => (side ? 0 : K1);      // (the other side's keeper: slot K1 is side 1's)
// the buttons, in seconds held: let go before TAP and it's a tap; the ring's full at pass, shoot and tackle; a shot held past `over` goes over the bar
export const HOLD = { TAP: 0.18, pass: 0.8, shoot: 0.9, over: 1.2, tackle: 0.3 };
// legs (m/s and m/s²): top speed is TOP + PAC x PACE flat out; a jog's 54% of it, a sprint with nothing left 80%. How quickly they get going, how quickly they pull up, and keepers' feet
export const LEGS = { TOP: 5.6, PACE: 0.029, JOG: 0.54, TIRED: 0.8, GO: 10.5, STOP: 15, KEEP: 17 };
// a dribble, a touch every T seconds: the ball's NEAR their feet, then pushed out in front (further with every m/s, and FAR more at a sprint), and they're SLOW (a sprint: LAG) a touch before they're on it again
// a person's pass (bots' are their own business): it gets there at V m/s (HARD more, held), bends on to whoever it's for by up to BEND radians a second, he can reach it from REACH m, and it can't be nicked off him for SAFE seconds
export const PASS = { V: 8.5, HARD: 5, BEND: 0.6, REACH: 1.45, SAFE: 0.4, OFF: 1.6 };
// a tackle. A tap of TACKLE (let go before HOLD.tackle): a foot in, stepping up to him from STEP m off, and it's in when he's REACH m away. Held that long it's a slide, and it goes by itself the moment he's near enough; from behind him it waits, up to LATE seconds, to get round in front.
// Whoever's lost it can't have it back for BACK s, and whoever's won it can't be robbed for SAFE s
export const TACKLE = { STEP: 2, REACH: 1.3, LATE: 1, BACK: 1, SAFE: 0.5 };
// a kick-off. Till whoever's taking it has PLAYED it (a pass, a shot, or carried out of the centre CIRCLE, m), nobody of the other side comes into the circle, tackles or does their move, computer or person, and the clock waits: for as long as
// it takes, or ROOM seconds with anybody else in the match or the room (then it's passed back for them). Their bots hold their shape OFF metres from it. Once it's been played they come at a jog and nobody goes in for GRACE s more, from when
// somebody's got it; then it's football. The side that took it knocks it about, and doesn't go straight through and score, till there's EASE s of ALL left. Brought IN metres past halfway, lost, or had a shot: all over there and then.
// (this.shy: what's left of ALL, or WAIT while it's not been played: ko, standOff(), leave(), berth())
export const KICKOFF = { CIRCLE: PITCH.CIRCLE, OFF: PITCH.CIRCLE + 1.5, ROOM: 12, GRACE: 1.5, ALL: 3, EASE: 2, IN: 9, WAIT: 3.5 };
// a person who's their keeper while he's got it: how long it's left alone before it goes by itself, and how long at the very most, with a button held (s). BIG: how far his big kick goes at the least, a tap, and how much further all of it held (m)
export const HANDS = { WAIT: 5, MOST: 8 }, BIG = { FAR: 23, MORE: 7 };
// a kick: the foot goes back, and the ball leaves it so many seconds later: a tap TAP, all of it FULL (a header: when it gets to them). MAG: how hard spin bends it (m/s² for every m/s and rad/s)
export const KICK = { TAP: 0.08, FULL: 0.22, NEAR: 0.46, REACH: 0.6 }, MAG = 0.006;
// the ball on 3G: what it loses rolling (m/s², dry and wet), what it loses to the air (x v²), how much of a bounce it keeps, how hard the floor grips it sliding (m/s²) and how much in a bounce. CURL: a placed shot's side spin, DIP: a hammered one's top spin, SLICE: somebody hurried (rad/s)
export const BALL = { ROLL: 1.2, WET: 0.8, AIR: 0.012, UP: 0.6, SLIDE: 4.5, GRIP: 0.45 }, SPIN = { CURL: 52, DIP: 45, SLICE: 40 };
const FOOT = ['R', 'L', 'H'], ENDS = ['miss', 'parry', 'catch'], STRUCK = ['kick', 'pass', 'header'];
const CURL = [-0.05, 0.05, -0.1, 0.1, -0.15, 0.15];
const TOUCH = { T: 0.68, NEAR: 0.42, JOG: 0.06, FAR: 0.42, SLOW: 0.04, LAG: 0.1 };
// how much of a hold there's been, 0 (a tap) to 1 (the ring's full)
const power = (t, full) => clamp((t - HOLD.TAP) / (full - HOLD.TAP), 0, 1), fast = (v) => clamp((v - 4.6) / 2.4, 0, 1);
export const STATS = ['goals', 'assists', 'shots', 'megs', 'saves', 'tackles', 'fouls', 'passes', 'own'];

export class Match {
  constructor({ seed = 1, sides, opts = {} } = {}) {
    this.o = { ...OPTS, ...opts }; this.r = (seed >>> 0) || 1; this.t = 0; this.events = []; this.score = [0, 0]; this.half = 1; this.clock = 0; this.added = 0; this.phase = 'set'; this.pt = 0;
    this.ball = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, owner: -1 }; this.last = -1; this.go = null; this.left = 0; this.prev = -1; this.aim = -1; this.lock = 0; this.shot = null; this.bend = 0; this.kick = 0; this.calm = 0; this.shy = 0;
    this.men = []; for (let s = 0; s < MEN; s++) { const side = s < SIDE ? 0 : 1, id = (sides[side] || [])[s % SIDE] || 'ronnie', c = cardOf(id), [pac, sho, pas, dri, def, eat] = c.c;
      this.men.push({ slot: s, id, side, keeper: s % SIDE === 0, role: s % SIDE, pac, sho, pas, dri, def, eat, sk: c.sig[1], sl: c.sig[2], rad: eat > 90 ? 0.5 : 0.36, x: 0, z: 0, vx: 0, vz: 0, face: 0, act: 'run', t: 0, stam: 1, meter: 0, scran: 0, sc: '', down: 0, out: 0, fetch: 0, cards: 0, cool: 0, safe: 0, stun: 0, sig: 0, bt: 0, po: 0, gone: 0,
        hp: 0, pk: null, hs: 0, kw: 0, hk: 0, ht: 0, hg: 0, hl: 0, hq: 0, hx: 0, hz: 0, one: -9, ln: 0, lp: 0, eyes: 0, buf: null, human: false, tx: 0, tz: 0, run: 0, pc: 1, on: -1, back: 0, fx: 0, fz: 0, job: 0, mk: -1, late: 0, stay: 0, at: 0, own: 0, rank: 0, tm: 9, strike: null, save: null, touch: null, mx: 0, mz: 0, react: 0, tried: 0, dx: 0, st: Object.fromEntries(STATS.map(k => [k, 0])) }); }
    this.four = [0, 1].map(s => this.men.filter(m => m.side === s && !m.keeper)); this.had = -1; this.hadT = 9; this.moves = 0; this.tp = 0; this.brk = 0; this.was = -1;
    this.level = [this.o.levels ? this.o.levels[0] : this.o.level, this.o.levels ? this.o.levels[1] : this.o.level].map(l => LEVELS[clamp(l | 0, 0, 3)]);
    this.len = max(20, this.o.mins * 30); this.scr = null; this.scrT = 14 + this.rnd() * 14; this.pen = null; this.shots = 0; this.done = null;
    this.line(this.rnd() < 0.5 ? 0 : 1);
  }
  rnd() { let t = (this.r = (this.r + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  bell() { return (this.rnd() + this.rnd() + this.rnd()) * 2 / 3 - 1; }      // (-1..1, mostly near 0)
  say(k, x) { this.events.push({ t: this.t, k, ...x }); }
  way(side) { return side ? 1 : -1; }      // (the z a side attacks towards)
  // along the grass: how hard it has to be hit to be doing v (m/s) when it's gone d metres, and how long that takes it. (fly()'s drag, the other way round)
  hit(d, v) { const k = (this.wet() ? BALL.WET : BALL.ROLL) / BALL.AIR; return Math.sqrt((v * v + k) * Math.exp(0.024 * d) - k); }
  roll(d, v) { const k = (this.wet() ? BALL.WET : BALL.ROLL) / BALL.AIR, r = Math.sqrt(k), e = Math.sqrt(max(0, (v * v + k) * Math.exp(-0.024 * d) - k)); return (Math.atan(v / r) - Math.atan(e / r)) / (0.012 * r); }
  wet() { return !!this.o.rain; }

  // ---- set pieces. kind: SETS. The taker walks to the ball, everybody finds their place, and it's live inside two seconds
  line(side) { this.toSet('kickoff', side, 0, 0); }
  toSet(kind, side, x, z) {
    const b = this.ball; this.phase = 'set'; this.pt = 0; b.owner = -1; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; this.go = null; b.x = clamp(x, -W + 0.5, W - 0.5); b.z = clamp(z, -L + 0.35, L - 0.35); b.y = R; this.shot = null; this.aim = -1; this.bend = 0; this.shy = 0;
    const mates = this.men.filter(m => m.side === side && !m.out), of = mates.filter(m => !m.keeper); let tk; if (kind === 'goalthrow') tk = mates.find(m => m.keeper) || of[0]; else if (kind === 'kickoff') tk = of.find(m => m.human) || of[of.length - 1]; else if (kind === 'pen') tk = of.find(m => m.human) || [...of].sort((p, q) => q.sho - p.sho)[0];
    else { const d = (m) => hypot(m.x - b.x, m.z - b.z) - (m.human ? 5 : 0); tk = [...of].sort((p, q) => d(p) - d(q))[0]; } tk = tk || mates[0] || this.men[side * SIDE];
    this.set = { kind, side, x: b.x, z: b.z, tk: tk.slot, live: false }; const A = this.way(side);
    for (const m of this.men) { if (m.out) continue; m.buf = null; if (m.act !== 'fall' && m.act !== 'up') this.do(m, 'run'); const [hx, hz] = this.home(m, kind === 'kickoff' ? 0 : b.x, kind === 'kickoff' ? 0 : b.z, m.side === side && kind !== 'kickoff'); m.tx = hx; m.tz = hz; const a = this.way(m.side);
      if (kind === 'kickoff') [m.tx, m.tz] = this.kickSpot(m, side);
      else if (kind === 'pen' && !m.keeper && m !== tk) { m.tx = clamp(m.tx * 1.2, -W + 1, W - 1); m.tz = A * (L - PEN - 2.6 - (m.slot % 3)); }
      else if (kind === 'corner' && !m.keeper && m !== tk) { const near = sign(b.x) || 1, at = m.side === side ? m.role === 5 ? [near * 2, 4] : m.role > 2 ? [-near * 2.8, 4.8] : m.role === 1 ? [near * 7, 12.5] : [-near * 1, 11] : m.role === 5 ? [near * 6.5, 14] : m.role === 1 ? [near * 1.8, 2.6] : m.role === 2 ? [-near * 2.2, 3.2] : m.role === 3 ? [0, 7] : [near * 5.5, 8]; m.tx = at[0]; m.tz = A * (L - at[1]); }
      else if (m.side !== side && !m.keeper) { const dx = m.tx - b.x, dz = m.tz - b.z, d = hypot(dx, dz) || 1; if (d < 3) { const gx = 0 - b.x, gz = -A * -L - b.z, g = hypot(gx, gz) || 1; m.tx = clamp(b.x + gx / g * 3 + (m.role - 3) * 0.55 * (gz / g), -W + 0.6, W - 0.6); m.tz = clamp(b.z + gz / g * 3 - (m.role - 3) * 0.55 * (gx / g), -L + 0.6, L - 0.6); } } }
    // near enough to shoot from: the two nearest stand side by side in front of the near post till it's taken (man), and leave the keeper the other half
    for (const m of this.men) m.wall = m.stay = m.at = m.step = 0; if (kind === 'free') { const gz = A * L - b.z, d = hypot(b.x, gz); if (d < 17 && d > 6) { const ux = -b.x / d, uz = gz / d, k = (sign(b.x) || 1) * (uz < 0 ? -1 : 1), M = this.men.filter(m => m.side !== side && !m.keeper && !m.out).sort((p, q) => hypot(p.x - b.x, p.z - b.z) - hypot(q.x - b.x, q.z - b.z)).slice(0, 2); M.forEach((m, i) => { const o = (0.3 + i * 0.8) * k; m.tx = clamp(b.x + ux * 3.05 + uz * o, -W + 0.5, W - 0.5); m.tz = clamp(b.z + uz * 3.05 - ux * o, -L + 0.5, L - 0.5); m.wall = 1; });
      for (const m of this.men) if (m.side !== side && !m.keeper && !m.out && !m.wall) { m.wall = 2; const ex = m.tx - b.x, ez = m.tz - b.z, al = ex * ux + ez * uz, of = (ex * uz - ez * ux) * k; if (al > 0 && al < d && of > -2.3 && of < 1.6) { const o = (-2.4 - of) * k; m.tx = clamp(m.tx + uz * o, -W + 0.6, W - 0.6); m.tz = clamp(m.tz - ux * o, -L + 0.6, L - 0.6); } } } }      // (wall 2: the rest of them stay where they're put till then too, out of the way of the half that's left)
    // (the taker behind it, facing the way they'll go)
    if (kind === 'kickoff') { tk.tx = 0; tk.tz = -A * 0.45; } else if (kind === 'goalthrow') { tk.tx = b.x; tk.tz = b.z - A * 0.4; } else if (kind === 'pen') { tk.tx = b.x; tk.tz = b.z - A * 0.6; } else { const gx = -b.x * 0.6, gz = A * L * 0.7 - b.z, g = hypot(gx, gz) || 1; tk.tx = clamp(b.x - gx / g * 0.45, -W + 0.3, W - 0.3); tk.tz = clamp(b.z - gz / g * 0.45, -L + 0.3, L - 0.3); }
    if (kind !== 'kickoff') { this.say('set', { set: kind, side, slot: tk.slot }); return; }
    // (a kick-off: everybody's put there, up on their feet and facing the ball. They used to walk back from wherever the goal left them, and it was taken before they'd got there)
    for (const m of this.men) { if (m.out) continue; m.x = m.tx; m.z = m.tz; m.vx = m.vz = m.down = m.stun = m.slip = 0; m.face = m.side ? 0 : PI; this.do(m, 'run'); }
  }
  // walls nobody sees. A kick-off: till it's been played everybody stays in their own half (not whoever's taking it, once they're off with it), and the other side out of the circle. A keeper with it in their hands: the other side can't get within
  // KEEP m, nor touch the ball while it's leaving them (control()): anybody stood in front of a keeper used to have it thrown straight to their feet
  fences(dt) {
    const s = this.set; if (s && s.kind === 'kickoff' && (this.phase === 'set' || (this.phase === 'play' && this.ko))) for (const m of this.men) { if (m.out) continue; const tk = m.slot === s.tk, A = this.way(m.side); if (!tk || this.calm > 0 || this.phase === 'set') this.edge(m, dt, 0, -A, -A * m.z - (tk ? 0.3 : 0.2 + m.rad));
      if (m.side !== s.side) { const d = hypot(m.x, m.z) || 1; this.edge(m, dt, m.x / d, m.z / d, d - KICKOFF.CIRCLE - m.rad); } }
    if (this.phase !== 'play') return; for (const k of [this.men[0], this.men[K1]]) { if (!this.theirs(k)) continue; for (const m of this.men) { if (m.side === k.side || m.out) continue; const dx = m.x - k.x, dz = m.z - k.z, d = hypot(dx, dz), A = this.way(k.side); if (d >= KEEP) continue; const ux = d > 0.05 ? dx / d : 0, uz = d > 0.05 ? dz / d : A, v = m.vx * ux + m.vz * uz, p = min(KEEP - d, 5 * dt); if (v < 0) { m.vx -= v * ux; m.vz -= v * uz; } m.x = clamp(m.x + ux * p, -W + m.rad, W - m.rad); m.z = clamp(m.z + uz * p, -L + m.rad * 0.6, L - m.rad * 0.6); } }
  }
  // an edge nobody goes over: g metres to it, (x, z) the way back from it. They pull up at it as they would anywhere, and run along it if that's the way they're pushing
  edge(m, dt, x, z, g) { const v = m.vx * x + m.vz * z, k = -v - (g < 0.14 ? max(0, g) * 10 : Math.sqrt(2 * LEGS.STOP * (g - 0.07))); if (k > 0) { m.vx += x * k; m.vz += z * k; } if (g < 0) { const p = min(-g, 5 * dt); m.x += x * p; m.z += z * p; } }
  // a keeper's got it in their hands, or it's only just leaving them
  theirs(k) { return this.ball.owner === k.slot || (this.ball.owner < 0 && this.last === k.slot && (k.act === 'throw' || k.act === 'kick')); }
  // a kick-off that's not been played yet
  get ko() { return this.shy > KICKOFF.ALL + 0.1; }
  played() { if (this.ko) { this.shy = KICKOFF.ALL; this.calm = this.pt = 0; } }
  // how much longer they leave them to it (KICKOFF). A ghost never plays it for anybody: that's the host's to do
  standOff(dt) {
    if (this.shy <= 0) return; const s = this.set, b = this.ball, o = b.owner >= 0 ? b.owner : this.last, m = o >= 0 ? this.men[o] : null; if (this.phase !== 'play' || !s || s.kind !== 'kickoff' || this.shot || (m && m.side !== s.side)) { this.shy = 0; return; }
    if (this.ko) { if (b.owner < 0 || hypot(b.x, b.z) > KICKOFF.CIRCLE) this.played(); else if (this.pt > KICKOFF.ROOM && !this.ghost && m.human && !this.go && !this.busy(m) && (this.party || this.men.some(q => q.human && q !== m))) this.passTo(m, 0, -this.way(m.side), 0); return; }
    if (b.owner >= 0 || this.pt > 2.5) this.shy = max(0, this.shy - dt); if (this.way(s.side) * b.z > KICKOFF.IN) this.shy = 0;
  }
  // they've to leave them to it: nobody of the other side goes in (or comes at more than a jog), anybody, till GRACE s after it's been played
  leave(m) { const s = this.set; return this.shy > KICKOFF.ALL - KICKOFF.GRACE && !!s && m.side !== s.side; }
  // how wide a berth a bot of theirs gives the ball till it's been played (m; 0: none)
  berth(m) { return this.ko && !m.human && this.leave(m) ? KICKOFF.OFF : 0; }
  // where somebody stands for a kick-off that side's taking
  kickSpot(m, side) { const a = this.way(m.side), [x, hz] = this.home(m, 0, 0, false); let z = m.keeper ? -a * (L - 0.9) : -a * max(0.9, abs(hz) * 0.9); if (a * z > -0.6) z = -a * 0.9; const c = KICKOFF.CIRCLE + m.rad + 0.05; if (m.side !== side && hypot(x, z) < c) z = -a * Math.sqrt(c * c - min(x * x, 1)); return [x, z]; }
  home(m, bx, bz, up) { const A = this.way(m.side); if (m.keeper) return [clamp(bx * 0.22, -GW * 0.7, GW * 0.7), -A * (L - 0.8)]; const [rx, rd] = ROLE[m.role], k = clamp((bz * A + L) / (2 * L), 0, 1), d = clamp(rd * 0.55 + k * 0.5 + (up ? 0.07 : -0.09), 0.1, 0.92); return [clamp(rx * W * 0.92 + bx * 0.24, -W + 0.8, W - 0.8), A * (d * 2 * L - L)]; }
  do(m, act) { m.act = act; m.t = 0; }
  busy(m) { return (this.go && this.go.by === m.slot) || m.down > 0 || m.stun > 0 || m.act === 'slide' || m.act === 'dive' || m.act === 'fall' || m.act === 'up' || m.act === 'eat' || m.act === 'stumble'; }
  fall(m, long = 0) { if (m.sig > 0 && m.sk !== 'flop') return; if (this.ball.owner === m.slot) { this.ball.owner = -1; m.cool = 0.6; } this.do(m, 'fall'); m.down = LEN.fall + LEN.up + long; m.buf = null; }

  // ---- a tick
  step(dt = DT, inputs) {
    dt = DT; this.events.length = 0; this.t += dt; this.pt += dt; const P = this.phase; if (P === 'full') return this.events;
    for (const m of this.men) { const i = inputs && inputs.get ? inputs.get(m.slot) : null; m.human = !!i; this.i = this.i || []; this.i[m.slot] = i ? this.clean(i, m) : null; }
    if (P === 'pens') { this.pens(dt); this.poses(); return this.events; }
    this.clocks(dt); for (const m of this.men) this.timers(m, dt);
    if (this.phase === 'set') this.setPlay(dt); else if (this.phase === 'goal') { if (this.pt > this.o.goalT && !this.ghost) this.line(1 - this.goalBy); } else if (this.phase === 'half') { if (this.pt > 4 && !this.ghost) { this.half++; this.clock = 0; this.added = 0; for (const m of this.men) { m.stam = min(1, m.stam + 0.6); } this.line(this.half === 2 ? 1 - this.first : this.rnd() < 0.5 ? 0 : 1); } }
    if (this.first === undefined && this.set) this.first = this.set.side;
    this.standOff(dt); this.ranks(); this.foresee(dt); for (const m of this.men) { const I = m.human ? this.i[m.slot] : null; const who = I && m.hp > 0 && (!I.pass || (I.pass === m.hp && m.hp < 3)) ? m.pk || this.mate(m, m.hx, m.hz, power(m.hp, HOLD.pass)) : null; m.pk = who; }      // (a pass let go: whoever was lit up, picked before anybody moves, and kept for the one more step the button's sent for: js/fives/index.js input)
    for (const m of this.men) this.man(m, dt); this.bodies(); this.fences(dt); this.world(dt); this.physics(dt); if (this.phase === 'play') { this.control(); this.hold(dt); this.track(dt); }
    this.poses(); return this.events;
  }
  clean(i, m) { const q = m.in || (m.in = {}); let x = +i.mx || 0, z = +i.mz || 0; if (!isFinite(x)) x = 0; if (!isFinite(z)) z = 0; const l = hypot(x, z); if (l > 1) { x /= l; z /= l; } q.mx = x; q.mz = z; q.sprint = i.sprint ? 1 : 0; q.pass = clamp(+i.pass || 0, 0, 3); q.shoot = clamp(+i.shoot || 0, 0, 3); q.tackle = clamp(+i.tackle || 0, 0, 3); q.lob = i.lob ? 1 : 0; q.thr = i.thr ? 1 : 0; q.skill = i.skill ? 1 : 0; q.sig = i.sig ? 1 : 0; return q; }
  // ghost: this copy is only guessing until the host's word comes (js/fives/net.js), so it never decides a goal, a foul, an end
  clocks(dt) {
    if (this.phase !== 'play') return; if (!this.ko) this.clock += dt; if (this.kick > 0) this.kick -= dt; if (this.ghost) return;
    const len = this.half === 3 ? 60 : this.len; if (this.clock < len + this.added || (this.shot && this.pt < 1.5 && this.ball.owner < 0)) return;
    if (this.half === 1) { this.phase = 'half'; this.pt = 0; this.ball.owner = -1; this.say('half', { score: [...this.score] }); }
    else if (this.score[0] !== this.score[1]) this.over(this.score[0] > this.score[1] ? 0 : 1);
    else if (this.half === 2 && this.o.golden) { this.phase = 'half'; this.pt = 1.5; this.ball.owner = -1; this.say('golden', {}); }
    else if (this.o.pens) this.toPens(); else this.over(-1);
  }
  over(won) { this.phase = 'full'; this.pt = 0; this.won = won; this.ball.owner = -1; const mark = this.marks(), motm = mark.indexOf(max(...mark)); this.done = { won, score: [...this.score], marks: mark, motm, pens: this.pen ? [...this.pen.score] : null }; this.say('full', this.done); for (const m of this.men) this.do(m, m.side === won ? 'cheer' : 'sulk'); }
  marks() { return this.men.map(m => { const s = m.st, win = this.won === m.side ? 0.4 : this.won === 1 - m.side ? -0.3 : 0, let_ = m.keeper ? this.score[1 - m.side] * 0.22 : 0; return Math.round(clamp(6 + s.goals * 1.05 + s.assists * 0.7 + s.tackles * 0.16 + s.saves * 0.32 + s.megs * 0.35 + s.passes * 0.025 - s.fouls * 0.35 - s.own * 1 - let_ + win, 1, 10) * 10) / 10; }); }
  timers(m, dt) {
    m.t += dt; if (m.cool > 0) m.cool -= dt; if (m.safe > 0) m.safe -= dt; if (m.stun > 0) m.stun -= dt; if (m.sig > 0) { m.sig -= dt; if (m.sig <= 0) { m.sig = 0; if (m.act === 'sig') this.do(m, 'run'); } } if (m.scran > 0) { m.scran -= dt; if (m.scran <= 0) { m.scran = 0; m.sc = ''; } }
    if (m.wf > -1) m.wf -= dt; if (m.buf) { m.buf.t -= dt; if (m.buf.t <= 0) m.buf = null; } if (m.down > 0) { m.down -= dt; if (m.act === 'fall' && m.down <= LEN.up) this.do(m, 'up'); if (m.down <= 0) { m.down = 0; this.do(m, 'run'); } }
    if (m.out > 0) { if (this.phase === 'play' && !this.ko) m.out -= dt; if (m.out <= 0) { m.out = 0; m.x = (m.side ? 1 : -1) * (W - 0.4); m.z = 0; this.say('back', { slot: m.slot, fetch: !!m.fetch }); m.fetch = 0; } }
    if (LEN[m.act] && m.t >= LEN[m.act] && m.act !== 'fall' && m.act !== 'up') { if (m.act === 'slide' && m.won < 1) { this.do(m, 'up'); m.down = LEN.up; } else this.do(m, m.sig > 0 ? 'sig' : 'run'); }      // (went to ground and got nothing: they've to get up again)
    if (this.phase === 'play' && !m.keeper && !this.ko) m.meter = min(1, m.meter + dt * 0.006);
  }

  setPlay(dt) {
    const s = this.set, b = this.ball, tk = this.men[s.tk], T = s.hold ? 1.6 : s.kind === 'kickoff' ? 0.75 : s.kind === 'pen' ? 1.1 : 0.7, X = s.kind === 'pen' ? 1.1 : 0.55; b.x = s.x; b.z = s.z; b.y = R; b.vx = b.vy = b.vz = 0;
    if (tk.down > 0) { tk.down = min(tk.down, 0.2); } if (this.pt > T && hypot(tk.x - tk.tx, tk.z - tk.tz) < 0.35 && (s.kind !== 'kickoff' || this.men.every(m => m.out || m.slot === this.scorer || hypot(m.x - m.tx, m.z - m.tz) < 2.5)) || this.pt > T + X) { if (hypot(tk.x - tk.tx, tk.z - tk.tz) > 0.5) { tk.x = tk.tx; tk.z = tk.tz; } this.phase = 'play'; this.pt = 0; this.calm = s.kind === 'pen' ? 4 : 2.2; this.shy = s.kind === 'kickoff' ? KICKOFF.WAIT : 0; b.owner = tk.slot; tk.own = 0; tk.face = Math.atan2(b.x - tk.x, b.z - tk.z); this.last = tk.slot; this.prev = -1; if (s.kind === 'kickoff') this.say('whistle', { why: 'kickoff' }); else if (s.kind === 'pen') this.say('whistle', { why: 'pen' }); }
  }

  // ---- who's nearest the ball on each side, and where it'll be when they get there
  ranks() {
    for (const F of this.four) { for (const m of F) { if (m.out) { m.tm = 99; continue; } this.meet(m); m.tm += (m.down > 0 ? m.down : 0) + (m.stun > 0 ? m.stun : 0); }
      for (let i = 1; i < F.length; i++) { const m = F[i]; let j = i - 1; while (j >= 0 && (F[j].tm > m.tm || (F[j].tm === m.tm && F[j].slot > m.slot))) { F[j + 1] = F[j]; j--; } F[j + 1] = m; } for (let i = 0; i < F.length; i++) F[i].rank = i; }
  }
  meet(m, v = this.top(m) * 0.95) { const b = this.ball; if (b.owner >= 0) { const o = this.men[b.owner]; m.mx = b.x + o.vx * 0.25; m.mz = b.z + o.vz * 0.25; m.tm = hypot(b.x - m.x, b.z - m.z) / v; return; }
    if (this.lock && this.aim === m.slot && b.y > 1.2 && b.vy > -9) { const t = (b.vy + Math.sqrt(max(0, b.vy * b.vy + 2 * G * (b.y - 0.9)))) / G, k = 1 - 0.006 * hypot(b.vx, b.vz) * t; m.mx = clamp(b.x + b.vx * t * k, -W + 0.4, W - 0.4); m.mz = clamp(b.z + b.vz * t * k, -L + 0.5, L - 0.5); m.tm = max(t, hypot(m.mx - m.x, m.mz - m.z) / v); return; }      // (a lob that's meant for him: where it comes down, not under it as it goes over)
    let x = b.x, z = b.z, vx = b.vx, vz = b.vz, t = 0; for (let i = 0; i < 20; i++) { if (hypot(x - m.x, z - m.z) <= v * max(0, t - 0.15) + 0.5) break; const s = hypot(vx, vz), k = s > 0.01 ? max(0, s - (1.7 + 0.012 * s * s) * 0.15) / s : 0; vx *= k; vz *= k; x += vx * 0.15; z += vz * 0.15; if (abs(x) > W - R) { x = sign(x) * (W - R); vx *= -0.7; } if (abs(z) > L - R) { z = sign(z) * (L - R); vz *= -0.7; } t += 0.15; } m.mx = x; m.mz = z; m.tm = t; }
  // whose ball it is, for how long, how many passes they've strung together, and whether there's a break on (one or nobody of theirs left ahead of it). The plans follow from it
  hold(dt) {
    const b = this.ball, c = b.owner >= 0 ? b.owner : this.aim; this.hadT = min(12, this.hadT + dt); if (b.owner >= 0 && this.men[b.owner].side !== this.had) { this.had = this.men[b.owner].side; this.hadT = 0; this.moves = 0; this.was = -1; }
    if (c < 0 || (c === this.was && Math.floor(this.t * 60) % 12)) return; this.was = c; const C = this.men[c], A = this.way(C.side); let n = 0; for (const q of this.four[1 - C.side]) if (!q.out && q.down <= 0 && A * (q.z - b.z) > -0.3 && abs(q.x - b.x * 0.6) < (A * b.z > 5 ? 6 : 12)) n++; this.brk = n < 2 && A * b.z > -17 && this.shy <= 0 ? 1 : 0; this.keep(C, A); this.chase(C, 1 - C.side);
  }
  // how fast they can go: a sprint (fading to a tired one over the last tenth of their legs, so it never flickers between the two) or a jog
  top(m, sprint = true) { const lv = m.human ? 1 : this.level[m.side].pace; let v = (LEGS.TOP + m.pac * LEGS.PACE) * lv; v *= sprint ? LEGS.TIRED + (1 - LEGS.TIRED) * min(1, m.stam * 10) : LEGS.JOG; if (m.sc === 'can') v *= 1.12; else if (m.sc) v *= 0.9; if (m.sig > 0) v *= m.sk === 'speed' ? 1.28 : m.sk === 'charge' ? 1.24 : m.sk === 'worm' ? 1.02 : m.sk === 'wall' ? 0.7 : 1; if (this.ball.owner === m.slot && !m.keeper) v *= 0.86 + m.dri * 0.0011; if (m.act === 'eat') v *= 0.4; return v; }

  // ---- one person: what they want, then their legs
  man(m, dt) {
    if (m.out > 0) { m.x = (m.side ? 1 : -1) * (W + 1.1); m.z = (m.side ? 1 : -1) * 1.4; m.vx = m.vz = 0; m.face = m.side ? -PI / 2 : PI / 2; if (this.ball.owner === m.slot) this.ball.owner = -1; return; }
    const b = this.ball, has = b.owner === m.slot, play = this.phase === 'play', I = this.i[m.slot]; let wx = 0, wz = 0, sprint = false, still = false, far = -1;
    if (has) m.own += dt; else m.own = 0;
    if (play && I && !m.keeper) { sprint = !!I.sprint; this.press(m, I, has); if (has) { wx = I.mx; wz = I.mz; } else { const k = this.feet(m, I); wx = this.wx; wz = this.wz; if (k > 1) { far = -2; if (I.tackle >= HOLD.tackle) sprint = true; } else if (k) sprint = true; } }
    else if (play && m.keeper) { const w = this.keeper(m, I, dt); wx = w[0]; wz = w[1]; sprint = true; }
    else if (play) { m.bt -= dt; if (has && m.bt > 0.12 && this.pressed(m) < 2.6) m.bt = 0.12; if (m.wall && this.calm <= 0) m.wall = 0; if (m.bt <= 0 && !m.wall) { m.bt = this.level[m.side].think * (0.75 + this.rnd() * 0.5); const was = m.run; if (!this.busy(m)) { this.think(m); if (m.run && m.stam < (was ? 0.05 : 0.3)) m.run = 0; } }
      if (m.on >= 0 && !m.wall && !has) { this.with(m); wx = this.wx; wz = this.wz; sprint = m.run > 0; if (sprint || !m.run) far = -2; } else { const at = m.on === -2 && !m.wall; if (at || has || m.wall || this.calm > 0) { this.px = at ? m.mx : m.tx; this.pz = at ? m.mz : m.tz; } else this.apart(m, m.tx, m.tz); const dx = this.px - m.x, dz = this.pz - m.z, d = hypot(dx, dz); if (d > (at ? 0.1 : 0.18)) { wx = dx / d; wz = dz / d; if (!at && !has) far = d; } sprint = (m.run > 0 || m.wall > 0) && d > 1; } }
    else { const g = this.phase === 'goal' && m.side === this.goalBy && this.scorer >= 0 ? this.men[this.scorer] : null; if (this.phase === 'half' || this.phase === 'full') { m.tx = (m.role - (SIDE - 1) / 2) * 1.2; m.tz = -this.way(m.side) * 3.2; }
      // (a goal: whoever let it in walks back while the others are at it; the mates go a moment before it's over)
      else if (this.phase === 'goal' && this.pt > (m.side !== this.goalBy ? 1.6 : this.o.goalT - 1.7) && g !== m && !this.busy(m)) { if (m.act === 'sulk') this.do(m, 'run'); [m.tx, m.tz] = this.kickSpot(m, 1 - this.goalBy); } else if (g && g !== m && !m.keeper) { const a = m.slot * 1.9; m.tx = clamp(g.x + Math.cos(a) * 1.05, -W + 0.5, W - 0.5); m.tz = clamp(g.z + Math.sin(a) * 1.05, -L + 0.5, L - 0.5); } else if (g === m) { if (m.act !== 'cheer' && this.pt > 0.9 && !this.busy(m)) this.do(m, 'cheer'); m.tx = clamp(m.gx, -W + 1.6, W - 1.6); m.tz = clamp(m.gz, -L + 1.6, L - 1.6); }
      const dx = m.tx - m.x, dz = m.tz - m.z, d = hypot(dx, dz); if (d > 0.12) { wx = dx / d; wz = dz / d; far = d; } sprint = d > 2.5; if (this.phase === 'set' && this.set.tk === m.slot) sprint = true; }
    const stepping = m.act === 'poke' && m.po > 0; if (stepping) { const dx = b.x - m.x, dz = b.z - m.z, d = hypot(dx, dz) || 1; wx = dx / d; wz = dz / d; sprint = true; far = -1; }
    // (a person over a kick-off has as long as they like, and it's theirs to walk off with. Anything else, and a computer, it's played by itself)
    if (play && has && I && this.ko && this.calm > 0 && !this.go && !I.pass && !I.shoot && hypot(I.mx, I.mz) > 0.25) this.calm = 0;
    if (play && has && this.calm > 0 && !m.keeper) { if (!I || !this.ko) this.calm -= dt; still = true; if (wx || wz) m.face = Math.atan2(wx, wz); if (this.calm <= 0 && this.set) { this.calm = 0; if (this.set.kind === 'pen') this.shoot(m, 0.45, 0, 0); else this.passTo(m, 0, 0, 0); } } if (!has && this.calm > 0 && (b.owner < 0 || this.men[b.owner].side === undefined)) this.calm = 0;
    // (nobody within three metres of a free kick till it's taken. The wall may have to come past it)
    if (play && this.calm > 0 && !this.ko && !m.wall && b.owner >= 0 && this.men[b.owner].side !== m.side && !m.keeper) { const dx = m.x - b.x, dz = m.z - b.z, d = hypot(dx, dz) || 1; if (d < 2.6) { wx = dx / d; wz = dz / d; } else if ((wx * dx + wz * dz) < 0 && d < 3) wx = wz = 0; }
    // (a kick-off: their bots come no nearer to it than they should till it's been played, backing off if it's come to them. Then they all come at a jog, for a moment)
    if (play && !m.keeper && !this.ko && this.leave(m)) sprint = false; const off = play && !has && !m.keeper ? this.berth(m) : 0; if (off && b.owner >= 0) { const dx = m.x - b.x, dz = m.z - b.z, d = hypot(dx, dz) || 1, v = wx * dx / d + wz * dz / d; if (d < off) { const k = min(1, (off - d) * 2.5); sprint = false; far = -1; const gz = dz / d - this.way(m.side) * 0.8, l = hypot(dx / d, gz) || 1; wx = dx / d / l * k; wz = gz / l * k; } else if (d < off + 0.6 && v < 0) { wx -= dx / d * v; wz -= dz / d * v; } }
    // legs. (Near the ball and not sprinting, or squaring up to somebody, they keep their eyes on it: side-steps and back-pedalling, a bit slower than running at it)
    const bx = b.x - m.x, bz = b.z - m.z, b2 = bx * bx + bz * bz, square = far === -2 && I; m.eyes = play && !has && (square || (!sprint && b2 < (m.eyes ? 25 : 17.6))) && b2 > 0.09 && !m.keeper && m.act === 'run' ? 1 : 0;
    let vmax = this.top(m, sprint) * (stepping ? 1.1 : m.act === 'poke' ? (I ? 0.6 : 0.3) : m.act === 'stumble' ? 0.4 : 1); if (square) vmax *= sprint ? 1 : 1.1; else if (m.eyes) { const k = (wx * wx + wz * wz) * b2; if (k > 0.001) vmax *= 1 - 0.2 * clamp((0.5 - (wx * bx + wz * bz) / Math.sqrt(k)) / 1.2, 0, 1); } if (has && play && !m.keeper && this.calm <= 0) { const u = 4 * this.tp * (1 - this.tp); vmax *= 1 - u * (TOUCH.SLOW + TOUCH.LAG * fast(hypot(m.vx, m.vz))); } if (far === -2) { const v = hypot(wx, wz); if (v > 0) { const k = min(1, v / vmax) / v; wx *= k; wz *= k; } } else if (has && !m.human && !m.keeper) vmax *= m.pc; if (this.phase === 'set' && !play) vmax = max(vmax, 9.5); else if (this.phase === 'goal' && this.pt > 1.6 && far > 3) vmax = max(vmax, 8.5); if (far >= 0 && !sprint && play && !has && !m.human && !m.keeper) vmax *= clamp(0.45 + far * 0.07, 0.45, 1); if (still || m.stun > 0) vmax = 0; if (!m.human && !m.keeper && play && !has) { if (m.wf > 0) vmax *= 0.35; else if (m.job === 1 && this.tr && this.tr.s >= 0 && b2 < 14) { const o = this.men[this.tr.s]; if (o.side !== m.side && this.way(o.side) * (m.z - o.z) > 0) vmax *= this.level[m.side].back; } }      // (track(): caught out, or going backwards in front of a person with it)
    // (pulling up in time for where they're going. A sharp turn at a sprint costs them: round it first, then off again)
    const quick = this.phase === 'set' && !play, sp0 = hypot(m.vx, m.vz), on = wx * m.vx + wz * m.vz; if (far >= 0 && vmax > 0) { const k = min(1, far * (quick ? 8 : 12) / (vmax * vmax) + 0.06); wx *= k; wz *= k; } if (sp0 > 5 && !quick && !m.keeper) { const c = on / sp0 / (hypot(wx, wz) || 1); if (c < 0.75) vmax *= 0.5 + 0.5 * max(0, (c + 1) / 1.75); }
    let ax = (quick ? 19 : m.keeper ? LEGS.KEEP : on < sp0 * sp0 / (vmax || 1) - 0.01 ? LEGS.STOP : LEGS.GO) * (wet_(this) ? 0.7 : 1);
    if (stepping) { ax *= 1.6; this.poking(m); } if (m.act === 'slide') { const k = max(0, 1 - 2.1 * dt); m.vx *= k; m.vz *= k; this.sliding(m); } else if (m.act === 'dive') { const k = max(0, 1 - (m.t > (m.dt || 0.4) ? 9 : 0.3) * dt); m.vx *= k; m.vz *= k; } else if (m.act === 'fall' || m.act === 'up') { const k = max(0, 1 - 4 * dt); m.vx *= k; m.vz *= k; }
    else { if (m.act === 'kick' || m.act === 'pass') ax *= 0.5; else if (m.act === 'stumble') ax *= 0.35; const tx = wx * vmax, tz = wz * vmax, dx = tx - m.vx, dz = tz - m.vz, d = hypot(dx, dz), a = ax * dt; if (d <= a) { m.vx = tx; m.vz = tz; } else { m.vx += dx / d * a; m.vz += dz / d * a; }
      const s = hypot(m.vx, m.vz); if (m.act !== 'cheer') { let to = m.face; if (still || m.act === 'stumble' || (m.act === 'skill' && m.dx === 2)) to = m.face; else if (m.eyes) to = Math.atan2(bx, bz); else if (s > 0.7 && !(m.keeper && !has)) to = Math.atan2(m.vx, m.vz); else if (!has) to = Math.atan2(b.x - m.x, b.z - m.z); m.face = wrap(m.face + clamp(wrap(to - m.face), -(has ? 7 + m.dri * 0.05 : 13) * dt, (has ? 7 + m.dri * 0.05 : 13) * dt)); }
      if (sprint && s > vmax * 0.7 && s > 2.6) m.stam = max(0, m.stam - dt * (m.sig > 0 && m.sk === 'speed' ? 0 : 0.052 + m.eat * 0.00022)); else m.stam = min(1, m.stam + dt * (s < 2 ? 0.06 : 0.03));
      if (wet_(this) && s > 7 && play && !m.human && this.rnd() < dt * 0.02 || (m.slip > 0 && s > 2.4 && play && this.rnd() < dt * 2.2)) { this.fall(m); this.say('slip', { slot: m.slot }); } }
    if (m.slip > 0) m.slip -= dt; m.x += m.vx * dt; m.z += m.vz * dt; const e = m.rad; m.x = clamp(m.x, -W + e, W - e); m.z = clamp(m.z, -L + e * 0.6, L - e * 0.6); if (m.sig > 0) this.sigStep(m, dt);
  }

  // ---- where a person's man goes without the ball: this.wx, this.wz. 0: just their stick; 1: flat out; 2: at that speed (m/s), eyes on whoever's got it
  feet(m, I) {
    const b = this.ball, l = hypot(I.mx, I.mz), o = b.owner >= 0 ? this.men[b.owner] : null; this.wx = I.mx; this.wz = I.mz;
    // TACKLE held: goal-side of him (never backing off to get there) and closing in, till they're near enough to slide (press()). The stick still leans it (in, out, across), and pulled right away it wins
    if (I.tackle >= HOLD.TAP && o && o.side !== m.side && !o.keeper && !this.busy(m) && !this.ko) { const gz = -this.way(m.side) * L, g = hypot(b.x, gz - b.z) || 1, k = min(I.tackle < HOLD.tackle ? clamp(hypot(b.x - m.x, b.z - m.z), 0.7, 1.45) : 0.7, g * 0.6), dx = b.x - b.x / g * k - m.x, dz = b.z + (gz - b.z) / g * k - m.z, d = hypot(dx, dz) || 1; if (d > 8) return 0; const w = l > 0.25 && d > 0.6 ? 1 - 0.85 * clamp(-(I.mx * dx + I.mz * dz) / l / d, 0, 1) : 1, v = min(8, d * 3.4); this.wx = (o.vx * 0.9 + dx / d * v) * w + I.mx * (1.5 + (1 - w) * 4); this.wz = (o.vz * 0.9 + dz / d * v) * w + I.mz * (1.5 + (1 - w) * 4); return 2; }
    // a pass that's meant for them, or a loose one near enough: the way they're pushing is bent to where it'll be by the time they get there. Not if they're pushing somewhere else, and never after a mate's pass or a shot of ours
    const mine = this.aim === m.slot; if (b.owner !== -1 || (this.last === m.slot && m.cool > 0) || (!mine && (hypot(b.x - m.x, b.z - m.z) > 5.5 || (this.aim >= 0 && this.men[this.aim].side === m.side) || (this.shot && this.men[this.shot.by].side === m.side)))) return 0;
    if (mine && this.lock) { const dx = m.mx - m.x, dz = m.mz - m.z, d = hypot(dx, dz); if (d > 0.15) { const x = dx / d + I.mx * 0.25, z = dz / d + I.mz * 0.25, k = min(1, d * 2.5) / (hypot(x, z) || 1); this.wx = x * k; this.wz = z * k; return d > 1 ? 1 : 0; } this.wx *= 0.3; this.wz *= 0.3; return 0; }
    if (l && !I.sprint) { const t = m.tm; this.meet(m, this.top(m, false) * 0.95); m.tm = t; } const dx = m.mx - m.x, dz = m.mz - m.z, d = hypot(dx, dz); if (!l) { if (!mine || d < 0.3) return 0; this.wx = dx / d; this.wz = dz / d; return d > 2 ? 1 : 0; } if (d < 0.15) return 0;
    const w = clamp(((I.mx * dx + I.mz * dz) / l / d - 0.3) / 0.35, 0, 1), x = I.mx / l * (1 - w) + dx / d * w, z = I.mz / l * (1 - w) + dz / d * w, k = l / (hypot(x, z) || 1); this.wx = x * k; this.wz = z * k; return 0;
  }

  // ---- a person's buttons: held then let go
  press(m, I, has) {
    const free = !this.busy(m) && m.act !== 'cheer', b = this.ball, early = this.aim === m.slot ? 1.3 : 0.55;      // (early: pressed before it's got to them, and played first time when it does)
    if (m.hs > 0 && !I.shoot) { if (has && free) this.shoot(m, m.hs, m.hx, m.hz); else if (free && b.owner < 0) m.buf = { k: 's', h: m.hs, x: m.hx, z: m.hz, l: 0, q: 0, t: early }; } if (m.hp > 0 && !I.pass) { if (has && free) this.passTo(m, m.hx, m.hz, m.hp, m.pk, m.hl, m.hq); else if (free && b.owner < 0) m.buf = { k: 'p', h: m.hp, x: m.hx, z: m.hz, l: m.hl, q: m.hq, t: early }; } m.hs = I.shoot; m.hp = I.pass; if (I.pass) { m.hl = I.lob; m.hq = I.thr; } if (I.pass || I.shoot) { m.hx = I.mx; m.hz = I.mz; }      // (the way they were pushing while it was held: both thumbs often come off at once)
    if (!I.tackle) { if (m.ht > 0 && free && !has) { if (m.ht < HOLD.tackle) this.tackle(m, false); else if (this.ripe(m, b.owner < 0 ? m.ht : 9)) this.lunge(m, 0.5); } m.gone = 0; } else if (I.tackle >= HOLD.tackle && !m.gone && free && !has && this.ripe(m, I.tackle)) { this.lunge(m, 0.5); if (m.act === 'slide') m.gone = 1; } m.ht = m.gone ? 0 : I.tackle; if (I.skill && !m.hk && free && has && this.calm <= 0) this.skill(m, I.mx, I.mz); m.hk = I.skill; if (I.sig && !m.hg && free) this.special(m); m.hg = I.sig;
    if (this.bend > 0 && this.last === m.slot && b.owner < 0 && (I.mx || I.mz)) { const s = hypot(b.vx, b.vz) || 1, c = (b.vx * I.mz - b.vz * I.mx) / s; b.wy = clamp(b.wy + c * 4.6, -64, 64); }
  }

  // ---- kicking it
  // A kick commits, then it goes. wind(): where boot will meet ball, in so many seconds (this.kx, ky, kz): out in front of them and on the side it's going, or for one that's coming to them, wherever it'll have got to.
  // send(): that's what'll happen to it. winding(): the time running out, and the ball with it. Lost it, knocked over, gone: there's no kick. (man.strike is the same thing for whoever draws him: poses())
  // a ball that's coming to them: when they'll be nearest it, a few steps from now, and where it'll have got to by then (AH; it goes one step less, since the kick comes before it moves). this.md: how far from it they'll be
  meeting(m) {
    const b = this.ball, v = v3(b), n = Math.round(60 * (v > 1 ? clamp(-((b.x - m.x) * (b.vx - m.vx) + (b.z - m.z) * (b.vz - m.vz)) / max(1, (b.vx - m.vx) ** 2 + (b.vz - m.vz) ** 2), 0.05, 0.16) : 0.06)), al = n * DT; this.ahead(undefined, (n - 1.5) * DT); this.md = hypot(AH.x - m.x - m.vx * al, AH.z - m.z - m.vz * al); return al;
  }
  wind(m, sec, dx, dz, up = 0) {
    const b = this.ball; if (b.owner !== m.slot) { const al = this.meeting(m); this.kx = clamp(AH.x, -W + R, W - R); this.kz = clamp(AH.z, -L + R, L - R); this.ky = max(R, AH.y); return al; }
    if (this.calm > 0 || this.phase === 'pens' || (this.set && hypot(b.x - this.set.x, b.z - this.set.z) < 0.05)) { this.kx = b.x; this.kz = b.z; this.ky = max(R, up); return sec; }
    const l = hypot(dx, dz) || 1, ox = b.x - m.x, oz = b.z - m.z, o = hypot(ox, oz) || 1; let x = dx / l + ox / o, z = dz / l + oz / o; const n = hypot(x, z); if (n < 0.5) { x = -dz / l; z = dx / l; } else { x /= n; z /= n; }
    this.kx = clamp(m.x + m.vx * sec * 0.9 + x * KICK.NEAR, -W + R, W - R); this.kz = clamp(m.z + m.vz * sec * 0.9 + z * KICK.NEAR, -L + R, L - R); this.ky = max(R, up); return sec;
  }
  send(m, sec, vx, vy, vz, wx, wy, wz, act, to, e) {
    const turn = wrap(Math.atan2(vx, vz) - m.face), foot = act === 'header' ? 2 : turn < -0.5 ? 1 : 0; this.go = { by: m.slot, t: sec, x: this.kx, y: this.ky, z: this.kz, vx, vy, vz, wx, wy, wz, act: STRUCK.indexOf(act), foot, held: this.ball.owner === m.slot, shot: 0, on: 0, rocket: 0, lob: 0, big: 0, d: 0, ...e }; if (m.human) m.safe = max(m.safe, sec + 0.03); this.do(m, act); m.buf = null; this.aim = to; this.calm = 0;
  }
  winding(dt) {
    const g = this.go, m = this.men[g.by], b = this.ball; if (m.out || m.down > 0 || m.stun > 0 || (this.phase !== 'play' && this.phase !== 'pens') || b.owner !== (g.held ? g.by : -1)) { this.go = null; return; }
    g.t -= dt; const to = Math.atan2(g.vx, g.vz); m.face = wrap(m.face + wrap(to - m.face) * min(1, dt / max(dt, g.t + dt)));
    if (g.held) { const k = min(1, dt / max(dt, g.t + dt)), x = b.x, y = b.y, z = b.z; b.x += (g.x - b.x) * k; b.y += (g.y - b.y) * k; b.z += (g.z - b.z) * k; if (b.y < R + 0.02) { b.wx = (b.z - z) / dt / R; b.wz = -(b.x - x) / dt / R; } b.vx = m.vx; b.vz = m.vz; b.vy = 0; }
    if (g.t > 1e-6) return; this.go = null; if (!g.held && hypot(b.x - m.x, b.z - m.z) > KICK.REACH + 0.15) { m.cool = 0.2; return; } if (g.held) { b.x = g.x; b.y = g.y; b.z = g.z; }
    this.boot(m, g.vx, g.vy, g.vz, g.wx, g.wy, g.wz); const v = Math.round(hypot(g.vx, g.vz)); if (g.shot) { this.bend = 0.35; this.shots++; this.shot = { by: m.slot, n: this.shots, on: !!g.on, rocket: !!g.rocket }; this.aim = -1; m.st.shots++; if (g.on) m.meter = min(1, m.meter + 0.1); this.pt = this.phase === 'pens' ? this.pt : 0; this.say('shot', { slot: m.slot, d: g.d, v, on: !!g.on, rocket: !!g.rocket, head: g.foot === 2 }); }
    else if (g.act === 1 || g.big) { m.st.passes++; this.moves = min(15, this.moves + 1); m.meter = min(1, m.meter + (m.keeper ? 0 : 0.035)); this.say('pass', { slot: m.slot, to: this.aim, lob: !!g.lob, big: !!g.big, kind: g.kind || '' }); this.giveAndGo(m); }
  }
  // he's given it and he goes: past whoever's on him, for it back
  giveAndGo(m) {
    const A = this.way(m.side), q = this.aim >= 0 ? this.men[this.aim] : null; if (m.keeper || m.human || !q || q.keeper || A * m.z < -13 || A * m.z > L - 9 || this.shy > 0) return; const d = hypot(q.x - m.x, q.z - m.z), g = this.space(m); if (d > 18 || g > 7 || this.level[m.side].see + g * 0.05 < (m.st.passes * 0.618 % 1)) return;
    m.at = 2; m.stay = 2.3; m.run = 1; m.one = this.t; m.tx = clamp(m.x * 0.85 - sign(q.x - m.x) * 1.2, -W + 1, W - 1); m.tz = A * min(L - 4, A * m.z + 12); m.bt = 0.3; 
  }
  // what whoever draws them needs to know a moment before it happens: man.strike, man.save, man.touch (docs/kickabout.md, The contract). Read off what's already decided, so a copy loaded from a snapshot says the same
  poses() {
    const g = this.go, b = this.ball, pl = this.phase === 'play'; for (const m of this.men) {
      if (g && g.by === m.slot) { const k = m.strike || m.sk_ || (m.sk_ = {}), h = hypot(g.vx, g.vz) || 1; k.in = max(0, g.t); k.x = g.x; k.y = g.y; k.z = g.z; k.foot = FOOT[g.foot]; k.hard = clamp((hypot(g.vx, g.vy, g.vz) - 6) / 22, 0, 1); k.dx = g.vx / h; k.dz = g.vz / h; m.strike = k; } else m.strike = null;
      if (m.sv && m.sv.in <= -0.25) m.sv = null; m.save = m.sv || null;
      if (pl && b.owner === m.slot && !g && !m.keeper && this.calm <= 0) { const k = m.tc_ || (m.tc_ = {}), t = (1 - this.tp) * TOUCH.T, a = m.face + this.shield(m) + (this.left ? 0.3 : -0.3); k.in = t; k.x = m.x + m.vx * t + Math.sin(a) * TOUCH.NEAR; k.z = m.z + m.vz * t + Math.cos(a) * TOUCH.NEAR; k.foot = this.left ? 'L' : 'R'; m.touch = k; } else m.touch = null; }
  }
  boot(m, vx, vy, vz, wx = 0, wy = 0, wz = 0, act = '') { const b = this.ball; this.played(); if (this.last !== m.slot) { this.prev = this.last; this.last = m.slot; } b.owner = -1; b.vx = vx; b.vy = vy; b.vz = vz; b.wx = wx; b.wy = wy; b.wz = wz; m.cool = 0.38; this.kick = 0.12; this.calm = 0; if (act) this.do(m, act); m.own = 0; m.buf = null; }
  // how much room there is either side of a ball played from here to there. see: 0, where they are now; 1, where they'll be by the time it gets to them
  gap(x0, z0, x1, z1, side, see = 0, kp = true) { let g = 9; const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1; for (const o of this.men) { if (o.side === side || o.out || o.down > 0 || (!kp && o.keeper)) continue; let t = clamp(((o.x - x0) * dx + (o.z - z0) * dz) / l2, 0.06, 1), d = hypot(x0 + dx * t - o.x, z0 + dz * t - o.z); if (see && d < 2.5) { const k = see * t * Math.sqrt(l2) / 11, ox = o.x + o.vx * k, oz = o.z + o.vz * k; t = clamp(((ox - x0) * dx + (oz - z0) * dz) / l2, 0.06, 1); d = min(d, hypot(x0 + dx * t - ox, z0 + dz * t - oz)); } if (d < g) g = d; } return g; }
  space(m, x = m.x, z = m.z) { let g = 99; for (const o of this.men) if (o.side !== m.side && !o.out && o.down <= 0) g = min(g, hypot(o.x - x, o.z - z)); return g; }
  // who a pass goes to: down the way they're pushing (or facing, with the stick left alone), the nearest for a tap; the more there is in it (pw, 0 to 1) the further off they're looked for
  mate(m, mx, mz, pw = 0) { const l = hypot(mx, mz), want = 7 + pw * 22; let best = null, bs = -1e9; for (const q of this.men) { if (q.side !== m.side || q === m || q.out || q.down > 0) continue; const dx = q.x - m.x, dz = q.z - m.z, d = hypot(dx, dz) || 1, gp = this.gap(m.x, m.z, q.x, q.z, m.side); let s = min(1.4, gp) * (m.human ? 0.9 : 0.5) - (pw > 0 ? abs(d - want) * 0.08 : d * (m.human ? 0.055 : 0.014)) - (q.keeper ? 0.5 : 0); if (l > 0.25) { const c = (dx * mx + dz * mz) / d / l; if (c < (m.human ? -0.2 : 0.45)) continue; s += c * 3.2 - (c < 0.45 ? 2 : 0); } else { s += this.way(m.side) * dz * 0.04 + min(3, this.space(q)) * 0.15; if (m.human) s += (dx * Math.sin(m.face) + dz * Math.cos(m.face)) / d; } if (s > bs) { bs = s; best = q; } } return best; }
  // who PASS would go to if it were let go now, held as long as it has been (I.pass) and pushing the way they are (-1: nobody, just that way): what's lit up on the grass. Nothing's changed by asking, and it uses no random numbers
  aimAt(slot, I) { const m = this.men[slot], q = m && !m.out ? this.mate(m, (I && +I.mx) || 0, (I && +I.mz) || 0, power((I && +I.pass) || 0, HOLD.pass)) : null; return q ? q.slot : -1; }
  // hold: seconds. Along the floor to their feet, harder and to somebody further off the longer it's held; lob: over people's heads; thr: in behind, for them to run on to; big: a keeper's kick, off his boot and not out of his hand
  passTo(m, mx, mz, hold, to, lob = 0, thr = 0, big = 0, kind = '') {
    const pw = power(hold, HOLD.pass), hard = 1 + 0.55 * pw, q = to || this.mate(m, mx, mz, pw), me = m.human, lv = me ? 0.1 : this.level[m.side].err, hand = m.keeper && !big, b = P0, sec = hand ? 0 : this.wind(m, big ? KICK.FULL : KICK.TAP + 0.05 * pw + (lob ? 0.05 : 0), q ? q.x - m.x : mx || Math.sin(m.face), q ? q.z - m.z : mz || Math.cos(m.face), big ? 0.4 : 0); b.x = hand ? this.ball.x : this.kx; b.y = hand ? this.ball.y : this.ky; b.z = hand ? this.ball.z : this.kz; const up = (d) => (me ? 0.85 : 0.55) + d * 0.042, pace = (d) => (me ? clamp(this.hit(d, PASS.V + PASS.HARD * pw), 9, 27) : clamp(this.hit(d, 8), 9, 26) * hard); let tx, tz;
    if (q) { const A = this.way(m.side); let d = hypot(q.x - m.x, q.z - m.z), t = sec + (lob ? up(d) : d / (pace(d) * 0.78)); tx = q.x + q.vx * t * 0.85; tz = q.z + q.vz * t * 0.85; if (me) for (let i = 0; i < 3; i++) { d = hypot(tx - b.x, tz - b.z); t = sec + (lob ? up(d) : this.roll(d, pace(d))); tx = q.x + q.vx * t; tz = q.z + q.vz * t; } if (thr) tz += A * (4.2 + pw * 4); if (big) tz = A * (max(A * tz, A * b.z + BIG.FAR) + pw * BIG.MORE); tx = clamp(tx, -W + 0.7, W - 0.7); tz = clamp(tz, -L + 0.8, L - 0.8); this.lock = me ? thr ? 2 : 1 : 0; if (me) q.bt = 0; }
    else { const l = hypot(mx, mz), ux = l ? mx / l : Math.sin(m.face), uz = l ? mz / l : Math.cos(m.face); tx = clamp(b.x + ux * 14, -W + 0.5, W - 0.5); tz = clamp(b.z + uz * 14, -L + 0.5, L - 0.5); }
    let dx = tx - b.x, dz = tz - b.z;
    // (somebody in the way of it: played a touch wide of him, and lean() brings it back in)
    if (me && q && !lob) { let g = this.gap(b.x, b.z, tx, tz, m.side), w = 0; if (g < 0.8) for (const a of CURL) { const x = b.x + dx / 2 - dz * a, z = b.z + dz / 2 + dx * a, n = min(this.gap(b.x, b.z, x, z, m.side), this.gap(x, z, tx, tz, m.side)) - abs(a) * 0.8; if (n > g + 0.08) { g = n; w = a; } } if (w) { const x = dx - dz * w * 2; dz += dx * w * 2; dx = x; } }
    const d = max(0.6, hypot(dx, dz)), bad = max(0.1, 1.25 - m.pas / 80), e = bad * 0.28 * this.bell() * lv, c = Math.cos(e), s = Math.sin(e); [dx, dz] = [(dx * c - dz * s) / d, (dx * s + dz * c) / d]; const go = q ? q.slot : -1; let v = pace(d), vy = 0, w = 0; if (lob) { w = hand ? -8 : -30; const o = this.solve(b.x + dx * d, R, b.z + dz * d, up(d), dz * w, 0, -dx * w); v = hypot(o.x, o.z); vy = o.y; } else { v *= 1 + this.bell() * bad * 0.6 * lv; w = v / R; }      // (w: a lob's cut under it, along the floor it's rolling)
    if (hand) { this.aim = go; m.face = Math.atan2(dx, dz); this.boot(m, dx * v, vy, dz * v, dz * w, 0, -dx * w, 'throw'); m.st.passes++; this.moves = min(15, this.moves + 1); this.say('pass', { slot: m.slot, to: go, lob: !!lob, big: false, kind: '' }); return; }
    this.send(m, sec, dx * v, vy, dz * v, dz * w, 0, -dx * w, big ? 'kick' : 'pass', go, { lob: lob ? 1 : 0, big: big ? 1 : 0, kind });
  }
  shoot(m, hold, mx, mz, head) {
    const A = this.way(m.side), gz = A * L, p = clamp(hold / 0.72, 0.15, 1), sec = this.wind(m, KICK.TAP + (KICK.FULL - KICK.TAP) * p * p, -m.x, gz - m.z), b = P0; b.x = this.kx; b.y = this.ky; b.z = this.kz; const d = max(1.5, hypot(b.x, gz - b.z)), wild = max(0, hold - 0.95), lv = m.human ? 0.8 : this.level[m.side].err * 0.8, rocket = m.sig > 0 && m.sk === 'rocket', far = this.men[OTHER(m.side)];
    let ax = abs(mx) > 0.22 ? clamp(mx * 1.15, -1, 1) * (GW - 0.22) : (far.x > 0 ? -1 : 1) * (GW - 0.35) * (0.6 + 0.4 * this.rnd()), ay = 0.22 + p * p * 1.05, v = 14.5 + p * (8 + m.sho * 0.085), near = 1; const pw = power(hold, HOLD.shoot);
    // (a person: a tap's placed, low, at 11 m/s; held, it's harder and wilder up to the top of the ring, wilder still past that, and past HOLD.over it's over the bar)
    if (m.human) { if (hold < HOLD.TAP) { v = 13; ay = 0.24 + this.rnd() * 0.14; near = 0.45; } else { v = 17.5 + pw * (8 + m.sho * 0.085); ay = 0.25 + pw * pw; near = 0.7 + 0.3 * pw + 1.1 * pw * pw * pw + max(0, hold - HOLD.shoot) * 1.5; } }
    v *= (m.sc && m.sc !== 'can' ? 1.18 : 1) * (head ? 0.62 : 1); if (rocket) { v = 31; ay = 1.2; m.sig = 0; }
    const w = (1.35 - m.sho / 100) * (0.5 + d * 0.11) * lv * (rocket ? 0.45 : 1) * (hypot(m.vx, m.vz) > 6.5 ? 1.25 : 1) * near; ax += this.bell() * w * 1.5; ay = max(0.12, ay + this.bell() * w * 0.75) + (m.human ? (hold > HOLD.over ? 2.2 + (hold - HOLD.over) * 2 : 0) : wild * 3.2); const dx = ax - b.x, dz = gz - b.z, l = hypot(dx, dz) || 1, t = (Math.exp(BALL.AIR * l) - 1) / (BALL.AIR * v), tap = m.human && hold < HOLD.TAP;
    // what's on it. Placed, it starts outside the post and comes back in; hammered from a way out, it dips; hurried, or hit on the turn, it's sliced, and that they haven't allowed for
    const pl = head || rocket || tap ? 0 : clamp(1.15 - abs((m.human ? pw : p) - 0.45) * 2, 0, 1) * clamp((l - 7) / 8, 0, 1), dip = tap ? v / R : head ? 0 : clamp(((m.human ? pw : p) - 0.6) * 2.5, 0, 1) * clamp((l - 11) / 8, 0, 1) * SPIN.DIP, curl = clamp(ax / 1.2, -1, 1) * A * -pl * SPIN.CURL * (0.6 + m.sho * 0.005), late = clamp((1.3 - this.space(m)) / 0.8, 0, 1) + clamp(abs(wrap(Math.atan2(dx, dz) - m.face)) - 1, 0, 1), cut = head || rocket ? 0 : this.bell() * late * SPIN.SLICE * lv;
    const ux = dx / l, uz = dz / l, o = this.solve(ax, max(R, ay), gz, t, uz * dip, curl, -ux * dip); if (tap) o.y = min(o.y, 2);
    this.send(m, sec, o.x, clamp(o.y, -4, 14), o.z, uz * dip, curl + cut, -ux * dip, head ? 'header' : 'kick', -1, { shot: 1, on: abs(ax) < GW && ay < GH ? 1 : 0, rocket: rocket ? 1 : 0, d: Math.round(d) }); if (!head && abs(curl) > 15 && abs(wrap(Math.atan2(dx, dz) - m.face)) < 0.9) this.go.foot = curl > 0 ? 0 : 1;      // (inside of the right foot bends it to their left)
  }

  // ---- taking it off them
  // is it time to go to ground? Near enough to get there, not from behind him unless they've held it that long, not in the middle of a bit of skill
  ripe(m, T) {
    const b = this.ball, o = b.owner >= 0 ? this.men[b.owner] : null; if (m.cool > 0 || b.y > 0.7 || (this.calm > 0 && o) || this.leave(m)) return false; if (o ? o.side === m.side || o.keeper || (o.safe > 0 && T < 1.4) : (this.last === m.slot && b.vx * b.vx + b.vz * b.vz > 9) || (this.aim >= 0 && this.men[this.aim].side === m.side) || (this.shot && this.men[this.shot.by].side === m.side)) return false;
    const dx = b.x + b.vx * 0.2 - m.x, dz = b.z + b.vz * 0.2 - m.z, d = hypot(dx, dz) || 0.1, v = max(0, (m.vx * dx + m.vz * dz) / d) * 0.75 + 3.6; if (d > 0.7 + v * 0.16 + (T > TACKLE.LATE ? 0.5 : 0)) return false; if (!o) return (b.vx * dx + b.vz * dz) / d < 3.5; return T > TACKLE.LATE || Math.cos(wrap(Math.atan2(o.x - m.x, o.z - m.z) - o.face)) < 0.35;
  }
  // a slide: further and harder the more there is in it (p, 0 to 1), and if it gets nothing they're on the floor for it. Never at a keeper's throw that's only just left him
  // (nowhere near the ball, there's nothing to go in for: they just stop squaring up)
  lunge(m, p) { const b = this.ball, dx = b.x + b.vx * 0.15 - m.x, dz = b.z + b.vz * 0.15 - m.z; if (m.cool > 0 || this.leave(m) || hypot(dx, dz) > 2.2 + p || (b.owner < 0 && this.last === OTHER(m.side) && hypot(b.x - this.men[this.last].x, b.z - this.men[this.last].z) < KEEP + 2) || (this.calm > 0 && b.owner >= 0 && this.men[b.owner].side !== m.side)) return; const a = Math.atan2(dx, dz), to = hypot(dx, dz) < 5 && abs(wrap(a - m.face)) < 1.2 ? a : m.face, v = max(0, m.vx * Math.sin(to) + m.vz * Math.cos(to)) * 0.75 + 2.2 + 2.8 * p; m.face = to; m.vx = Math.sin(to) * v; m.vz = Math.cos(to) * v; this.do(m, 'slide'); m.cool = 1.05; m.won = 0; m.lp = p; }
  tackle(m, slide, p = 0.5) {
    if (this.leave(m)) return;
    const b = this.ball, o = b.owner >= 0 ? this.men[b.owner] : null; if (m.cool > 0 || this.calm > 0 && o && o.side !== m.side) return; const dx = b.x - m.x, dz = b.z - m.z, d = hypot(dx, dz) || 1;
    if (slide) { this.lunge(m, p); return; }
    if (o && o.side !== m.side && !o.keeper && d < (m.human ? TACKLE.STEP : 1.6)) { this.do(m, 'poke'); m.cool = m.human ? 0.42 : 0.55; m.po = 1; if (m.human) { m.vx += dx / d * 1.5; m.vz += dz / d * 1.5; this.poking(m); } return; }
    let near = null, nd = 1.15; for (const q of this.men) if (q.side !== m.side && !q.out && q.down <= 0 && !q.keeper) { const e = hypot(q.x - m.x, q.z - m.z); if (e < nd) { nd = e; near = q; } }
    if (near) { this.do(m, 'barge'); m.cool = 0.7; const k = (m.eat * 0.6 + m.def * 0.5) / (near.eat * 0.6 + near.def * 0.5), ux = (near.x - m.x) / (nd || 1), uz = (near.z - m.z) / (nd || 1); near.vx += ux * 3.2 * k; near.vz += uz * 3.2 * k; if (k > 1.2 && this.rnd() < 0.6) this.fall(near); this.say('barge', { slot: m.slot, on: near.slot }); if (hypot(b.x - near.x, b.z - near.z) > 2 && this.rnd() < 0.12) this.foul(near, m, false); }
    else { this.do(m, 'poke'); m.cool = 0.45; }
  }
  // the foot going in: stepping up to him (man()) till it's near enough, then it's won or it isn't. A bot's takes a tenth of a second to get there, so you can see it coming (and be away)
  poking(m) {
    const b = this.ball, o = b.owner >= 0 ? this.men[b.owner] : null; if (!o || o.side === m.side || o.keeper || this.phase !== 'play') { m.po = 0; return; } const dx = b.x - m.x, dz = b.z - m.z, d = hypot(dx, dz) || 1; if (d > (m.human ? TACKLE.REACH : 1.35) || (!m.human && m.t < 0.1)) { if (m.t > LEN.poke * 0.95) m.po = 0; return; }
    m.po = 0; if (o.safe > 0 || o.sig > 0 && /dance|megs|charge|worm|wall/.test(o.sk)) return; const c = Math.cos(wrap(Math.atan2(o.x - m.x, o.z - m.z) - o.face)), back = c > 0.55, p = clamp((m.human ? (o.human ? 0.66 : 0.84 - this.level[o.side].see * 0.25) : 0.48) - (o.human && !m.human ? this.level[m.side].nick * clamp(hypot(o.vx, o.vz) / 2, 0, 1) * (1 + clamp((abs(o.vx * (o.z - m.z) - o.vz * (o.x - m.x)) / (hypot(o.x - m.x, o.z - m.z) || 1) - 1.5) / 2, 0, 1)) : 0) + (m.def - o.dri) * 0.007 + (m.human ? 0.08 - 0.45 * clamp((c - 0.5) / 0.4, 0, 1) : back ? -0.24 : 0.08) + (o.own < 0.25 ? 0.1 : 0) + clamp(hypot(b.x - o.x, b.z - o.z) - 0.65, 0, 0.5) * 0.5, 0.08, 0.95);      // (nick: off a person on the move it's harder, twice as hard if they're going across them at speed, not straight at them. The last bit: it's further from their feet than it should be)
    if (this.rnd() < p * (this.go ? 0.45 : 1)) { const s = this.rnd() < 0.5 ? 1 : -1, mine = this.rnd() < (m.human ? 0.9 : 0.65); this.took(m, o, 'poke'); if (mine) this.have(m); else this.boot(m, dz / d * s * 3.4, 0.5, -dx / d * s * 3.4, 0); }
    else { if (o.human && !m.human && hypot(o.vx, o.vz) > 1) m.wf = this.level[m.side].foot; if (this.rnd() < (m.human ? (back ? 0.1 : 0) : back ? 0.45 : 0.1)) this.foul(o, m, false); }
  }
  // it's theirs: at their feet, and nobody's having it straight back
  have(m) { const b = this.ball; this.last = m.slot; this.prev = -1; b.owner = m.slot; b.vy = 0; m.own = 0; m.buf = null; m.safe = max(m.safe, TACKLE.SAFE); m.bt = min(m.bt, 0.08); this.tp = 0; this.aim = -1; this.shot = null; this.calm = 0; }
  // he's lost it, and he knows about it: over he goes, or he staggers off it, by how hard it was (a slide, the speed he hit him at, and how much of him there is). Either way he's no use for a second
  took(m, o, how) {
    m.st.tackles++; m.meter = min(1, m.meter + 0.12); let end = ''; if (o) { const dx = o.x - m.x, dz = o.z - m.z, d = hypot(dx, dz) || 1, v = max(0, ((m.vx - o.vx) * dx + (m.vz - o.vz) * dz) / d), over = (how === 'slide' ? 0.42 : 0.02) + v * (how === 'slide' ? 0.035 : 0.02) + (m.eat - o.eat) * 0.002;
      if (this.rnd() < over) this.fall(o, how === 'slide' ? -0.3 : -0.6); if (o.act === 'fall') end = 'fall'; else if (!(o.sig > 0)) { end = 'stumble'; if (this.ball.owner === o.slot) this.ball.owner = -1; this.do(o, 'stumble'); o.buf = null; o.vx = o.vx * 0.6 + dx / d * (1.2 + v * 0.15); o.vz = o.vz * 0.6 + dz / d * (1.2 + v * 0.15); } o.cool = TACKLE.BACK; }
    this.say('tackle', { slot: m.slot, on: o ? o.slot : -1, how, end });
  }
  sliding(m) {
    const b = this.ball, h = 0.55 + m.lp * 0.3, fx = m.x + Math.sin(m.face) * h, fz = m.z + Math.cos(m.face) * h, o = b.owner >= 0 ? this.men[b.owner] : null; if (this.phase !== 'play') return;
    // (from behind it's him they get, whatever they were after. From the front he may see it coming and nick it round them: won -1, and they're on the floor. Won, it comes with them, and they get up with it)
    const behind = !m.won && o && o.side !== m.side && !o.keeper && !(o.safe > 0 || o.sig > 0) && o.down <= 0 && Math.cos(wrap(m.face - o.face)) > 0.65 && hypot(o.x - fx, o.z - fz) < 0.62;
    if (!m.won && !behind && b.y < 0.6 && hypot(b.x - fx, b.z - fz) < (m.human ? 0.7 : 0.55) + m.lp * 0.3 && !this.theirs(this.men[OTHER(m.side)]) && !(o && (o.side === m.side || o.keeper || o.safe > 0 || o.sig > 0 && /dance|megs|charge|wall/.test(o.sk)))) { if (o && this.rnd() > clamp((m.human ? o.human ? 0.68 : 0.82 : 0.66) + m.lp * 0.12 + (m.def - o.dri) * 0.006, 0.25, 0.95)) { m.won = -1; o.safe = max(o.safe, 0.35); return; } const v = 4 + m.lp * 4; m.won = 1; if (o) this.took(m, o, 'slide'); if (o || v3(b) < 10) { this.have(m); m.safe = LEN.slide - m.t + 0.4; return; } this.boot(m, Math.sin(m.face) * v + this.bell() * 2, 0.8, Math.cos(m.face) * v + this.bell() * 2); m.cool = 0.8; }
    if (!m.won) for (const q of this.men) if (q.side !== m.side && !q.out && q.down <= 0 && !q.keeper && hypot(q.x - fx, q.z - fz) < (behind && q === o ? 0.62 : 0.5) && !(q.sig > 0)) { m.won = 2; if (q.safe > 0) return; this.fall(q); const back = Math.cos(wrap(m.face - q.face)) > 0.5; if (o === q || this.rnd() < 0.8) this.foul(q, m, back && this.rnd() < 0.15 + m.lp * 0.35); return; }
  }
  foul(on, by, card) {
    if (this.phase !== 'play' || this.ghost) return; by.st.fouls++; let bin = false; if (card) { by.cards++; bin = by.cards >= 2; if (bin) { by.cards = 0; by.out = 20 + this.o.mins * 5; } } const gz = -this.way(by.side) * L, pen = hypot(on.x, on.z - gz) < AREA;
    this.say('foul', { slot: by.slot, on: on.slot, pen }); this.say('whistle', { why: 'foul' }); if (card) this.say('card', { slot: by.slot, bin }); if (this.clock > 0) this.added = min(12, this.added + 1.5);
    if (pen) this.toSet('pen', on.side, 0, gz + this.way(by.side) * PEN); else this.toSet('free', on.side, on.x, on.z); if (card) this.set.hold = 1;      // (the card's shown first, while everybody stands about: setPlay)
  }
  // which one: by the way it's pushed. On (or not at all), a step-over, and straight through somebody's legs if they're there; back, a drag-back, still facing on; across, a roulette.
  // m.dx says so while it lasts: 0, 2, and 1 or -1 (a quarter turn on from the way they face, or back)
  skill(m, mx, mz) {
    const b = this.ball, l = hypot(mx, mz), rel = l > 0.25 ? wrap(Math.atan2(mx, mz) - m.face) : 0, how = abs(rel) > 2.2 ? 2 : abs(rel) > 0.9 ? sign(rel) : 0; this.do(m, 'skill'); m.dx = how; m.safe = how === 0 ? 0.42 : how === 2 ? 0.5 : 0.6; m.cool = 0; const ux = l ? mx / l : Math.sin(m.face), uz = l ? mz / l : Math.cos(m.face);
    if (how) { const fx = Math.sin(m.face), fz = Math.cos(m.face), v = this.top(m) * (how === 2 ? 0.85 : 1.05); for (const q of this.men) if (q.side !== m.side && !q.out && q.down <= 0 && !q.keeper) { const dx = q.x - m.x, dz = q.z - m.z, d = hypot(dx, dz) || 1; if (d < 1.9 && (dx * fx + dz * fz) / d > 0.4 && this.rnd() < clamp(0.4 + (m.dri - q.def) * 0.008, 0.1, 0.8)) q.stun = 0.4; } m.vx = ux * v; m.vz = uz * v; m.stam = max(0, m.stam - 0.05); this.say('skill', { slot: m.slot, how: how === 2 ? 'drag' : 'roulette' }); return; }
    let opp = null, od = 1.9; for (const q of this.men) if (q.side !== m.side && !q.out && q.down <= 0 && !q.keeper) { const dx = q.x - m.x, dz = q.z - m.z, d = hypot(dx, dz) || 1; if (d < od && (dx * ux + dz * uz) / d > 0.55) { od = d; opp = q; } }
    if (opp) { const p = clamp(0.36 + (m.dri - opp.def) * 0.008 + (m.sig > 0 && m.sk === 'megs' ? 1 : 0), 0.08, 1); if (this.rnd() < p) this.meg(m, opp, ux, uz); else if (this.rnd() < 0.4 && !this.leave(opp)) { m.safe = 0; b.owner = opp.slot; this.last = opp.slot; this.took(opp, m, 'poke'); return; } }
    const v = this.top(m) * 1.12; m.vx = ux * v; m.vz = uz * v; m.stam = max(0, m.stam - 0.06); this.say('skill', { slot: m.slot, how: 'step' });
  }
  meg(m, opp, ux, uz) { opp.stun = 0.95; opp.vx *= 0.1; opp.vz *= 0.1; m.safe = 0.8; m.st.megs++; m.meter = min(1, m.meter + 0.2); m.x = clamp(opp.x + ux * 0.8 + uz * 0.35, -W + 0.4, W - 0.4); m.z = clamp(opp.z + uz * 0.8 - ux * 0.35, -L + 0.4, L - 0.4); this.say('meg', { slot: m.slot, on: opp.slot }); }

  // ---- signature moves: one each, off a full meter
  special(m) { if (m.meter < 1 || m.sig > 0 || this.ko || this.leave(m)) return; if (m.sk === 'charge' && this.ball.owner !== m.slot && hypot(this.ball.x - m.x, this.ball.z - m.z) > 6) return; m.meter = 0; m.sig = m.sl; this.do(m, 'sig'); this.say('sig', { slot: m.slot, kind: m.sk });
    if (m.sk === 'freeze') for (const q of this.men) if (q.side !== m.side && !q.out && !q.keeper && hypot(q.x - m.x, q.z - m.z) < 5.5) { q.stun = m.sl; q.vx = q.vz = 0; if (this.ball.owner === q.slot) { this.ball.owner = -1; q.cool = 0.8; } }
    if (m.sk === 'slick') for (const q of this.men) if (q.side !== m.side && !q.out && hypot(q.x - m.x, q.z - m.z) < 5) q.slip = m.sl;
    if (m.sk === 'flop') { let by = null, d = 3.2; for (const q of this.men) if (q.side !== m.side && !q.out && !q.keeper) { const e = hypot(q.x - m.x, q.z - m.z); if (e < d) { d = e; by = q; } } const at = this.men[m.slot]; at.sig = 0; this.fall(at); if (by && this.rnd() < 0.68) this.foul(at, by, this.rnd() < 0.3); else { at.cards++; this.say('card', { slot: m.slot, bin: false, dive: true }); if (at.cards >= 2) { at.cards = 0; at.out = 20 + this.o.mins * 5; } } } }
  sigStep(m, dt) {
    const b = this.ball, k = m.sk, d = hypot(b.x - m.x, b.z - m.z) || 1, o = b.owner >= 0 ? this.men[b.owner] : null; if (this.phase !== 'play' || this.ko || this.leave(m)) return;
    if (k === 'magnet' && b.owner !== m.slot && !(o && (o.keeper || o.side === m.side)) && this.calm <= 0 && !(b.owner < 0 && this.last === m.slot) && !this.theirs(this.men[OTHER(m.side)]) && d < (m.id === 'ian' ? 12 : 8)) { if (o) { b.owner = -1; o.cool = 0.5; } const v = max(9, d * 3); b.vx = (m.x - b.x) / d * v; b.vz = (m.z - b.z) / d * v; b.vy = max(b.vy, 0); b.wx = b.wy = b.wz = 0; this.shot = null; m.cool = 0; }
    if (k === 'charge' || k === 'worm' || k === 'wall') for (const q of this.men) if (q.side !== m.side && !q.out && q.down <= 0 && !(q.keeper && this.ball.owner === q.slot) && hypot(q.x - m.x, q.z - m.z) < (k === 'wall' ? 1.15 : 0.85)) { q.vx += (q.x - m.x) * 5; q.vz += (q.z - m.z) * 5; if (k === 'wall') { q.vx *= 1.4; q.vz *= 1.4; } if (this.ball.owner === q.slot) { this.ball.owner = k === 'wall' ? -1 : m.slot; this.last = m.slot; q.cool = 0.7; } this.fall(q); }
    if (k === 'wall' && b.owner < 0 && b.y < 2 && d < 1.5 && this.last !== m.slot && hypot(b.vx, b.vz) > 5) { const s = hypot(b.vx, b.vz) * 0.75; b.vx = (b.x - m.x) / d * s; b.vz = (b.z - m.z) / d * s; b.vy = 1.5; this.last = m.slot; this.shot = null; this.say('save', { slot: m.slot, how: 'belly' }); }
  }

  // ---- the keeper
  keeper(m, I, dt) {
    const b = this.ball, A = this.way(m.side), gz = -A * L, lv = this.level[m.side], out = (b.z - gz) * A;      // (out: how far up the pitch it is from their goal)
    if (b.owner === m.slot) { if (m.act !== 'hold' && m.act !== 'throw') this.do(m, 'hold'); if (I) return this.inHand(m, I, A, gz); if (m.own > (this.set && this.set.kind === 'goalthrow' && this.calm > 0 ? 0.55 + (m.slot % 3) * 0.12 : 1.1 + this.settle(m) * 0.5)) this.throwOut(m); return [clamp(-m.x * 0.3, -0.3, 0.3), m.z * A < -(L - 2.2) ? 0 : -A * 0.4]; }
    if (m.act === 'dive' || this.busy(m)) return [0, 0];
    // a shot (or anything quick) on its way in: where does it cross?
    // They set themselves as it's hit (caught moving, they're later), read it straight at first and then as it really is, spin and bounce and all, and go when it's time to and not before
    const k = this.go; if (k && k.shot && !I && this.men[k.by].side !== m.side && out < 30) return [0, 0];
    if (b.owner < 0 && b.vz * A < -2.5 && b.vx * b.vx + b.vz * b.vz > 25 && out > 0) { const a = (b.z - m.z) * A > 0.05 ? this.ahead(m.z) : null, id = this.shot ? this.shot.n : -1; if (a) { const t = a.t, tx = a.x, py = a.y, w = hypot(tx - b.x, m.z - b.z) || 1, gx = tx + (tx - b.x) * (m.z - gz) * A / max(0.5, (b.z - m.z) * A);
      if (t < 1.3 && abs(gx) < GW + 0.7) { if (m.react <= 0 || m.seen !== id) { m.seen = id; m.react = max(0.03, 0.1 + this.rnd() * 0.18 - lv.keep * 0.35 + (this.shot && this.shot.rocket ? 0.12 : 0) + (hypot(m.vx, m.vz) > 1.2 ? 0.06 : -0.03)); m.slow = 0; m.rx = b.x + b.vx * (m.z - b.z) / b.vz; } m.slow = (m.slow || 0) + dt; m.rx += (tx - m.rx) * min(1, dt * (5 + lv.keep * 20 + 3 / max(0.1, t))); const px = I ? tx : m.rx, dx = px - m.x, off = abs(dx), top = 5.9 + lv.keep * 3 + m.dri * 0.004;
        if (this.shot && (m.slow >= m.react && t < 0.1 + off / top || t < 0.1 || (I && I.tackle && !m.ht)) && !(m.sv && m.sv.id === id)) this.judge(m, tx, py, m.z, t, id, 0, px); if (I && I.tackle && !m.ht) { this.dive(m, sign(I.mx || dx) * 1.5, t, 0); } m.ht = I ? I.tackle : 0;
        if (m.slow >= m.react) { if ((off > 0.45 || py > 1.35) && t < 0.1 + off / top && !I) this.dive(m, dx, max(t, 0.12), 0); return off < 0.06 || w < 0.1 ? [0, 0] : [clamp(dx * 4, -1, 1), 0]; } return [0, 0]; } } }
    m.react = 0; if (I && (I.mx || I.mz)) return [m.x + I.mx > GW + 2.6 || m.x + I.mx < -GW - 2.6 ? 0 : I.mx, out < 0 || (m.z - gz) * A > (this.o.rush ? 16 : 8) && I.mz * A > 0 ? 0 : I.mz];
    // a loose one near them: come and get it; somebody clean through: come out and make themselves big; otherwise on the line between it and the goal
    const near = hypot(b.x - m.x, b.z - m.z), o = b.owner >= 0 ? this.men[b.owner] : null, theirs = o && o.side !== m.side; let bestT = 9; for (const q of this.men) if (q.side !== m.side && !q.keeper && !q.out) bestT = min(bestT, q.tm || 9);
    if (b.owner < 0 && b.y < 1.6 && out < (this.o.rush ? 14 : 8.5) && near < 8 && near / 7 < bestT - 0.05 && hypot(b.vx, b.vz) < 9) { const d = near || 1; return [(b.x - m.x) / d, (b.z - m.z) / d]; }
    const ang = hypot(b.x, b.z - gz) || 1, come = theirs && ang < 14 ? min(clamp((14 - ang) * 0.42, 0.8, 4), max(0.6, ang * 0.5)) : this.o.rush && !theirs && o ? 7 : 1, tx = clamp(b.x / ang * come * 1.05, -GW - 0.3, GW + 0.3), tz = gz + A * clamp(come, 0.55, 7), dx = tx - m.x, dz = tz - m.z, d = hypot(dx, dz); return d < 0.08 ? [0, 0] : [dx / d * min(1, d * 2.2), dz / d * min(1, d * 2.2)];
  }
  // out it goes by itself: short, to whoever's free; a long one only when nobody is, or they're away
  throwOut(m) {
    let q = null, best = -9; for (const p of this.four[m.side]) if (!p.out && p.down <= 0) { const e = hypot(p.x - m.x, p.z - m.z), g = this.gap(m.x, m.z, p.x, p.z, m.side), s = min(3, this.space(p)) * 0.5 + (g > 1.1 ? 1.2 : g - 0.6) - (this.brk ? -0.02 : 0.14) * 0.65 * max(0, e - 8); if (s > best) { best = s; q = p; } } this.passTo(m, 0, 0, 0, q || this.mate(m, 0, 0), q && best < 1 && hypot(q.x - m.x, q.z - m.z) > 13 ? 1 : 0);
  }
  // a person's the keeper, and he's got it: the stick walks him about inside his own area (the line on the grass), PASS throws it, a tap or held or slid up as anybody's, and SHOOT's the big kick. A button that was already
  // down when he caught it says nothing till it's been let go (kw), or a tackle or a pass begun out on the pitch would throw it. Left alone, it goes by itself (HANDS)
  inHand(m, I, A, gz) {
    const held = I.pass > 0 || I.shoot > 0; if (m.own <= DT * 2.5) { m.hp = m.hs = 0; m.kw = held && this.calm <= 0 ? 1 : 0; } if (m.kw) { if (!held) m.kw = 0; } else {
      if (I.pass) { m.hp = I.pass; m.hl = I.lob; m.hq = I.thr; m.hx = I.mx; m.hz = I.mz; } else if (m.hp > 0) { const h = m.hp; m.hp = m.hs = 0; this.passTo(m, m.hx, m.hz, h, m.pk, m.hl, m.hq); return [0, 0]; }
      if (I.shoot) { m.hs = I.shoot; m.hx = I.mx; m.hz = I.mz; } else if (m.hs > 0) { const h = m.hs, q = this.upfield(m, m.hx, m.hz); m.hp = m.hs = 0; this.passTo(m, m.hx, m.hz, h, q, 1, 1, 1); return [0, 0]; } }
    if (!this.ghost && m.own > (held ? HANDS.MOST : HANDS.WAIT)) { m.hp = m.hs = 0; this.throwOut(m); return [0, 0]; }
    // (as far as the line, and along it: pulling up in time)
    const k = I.sprint ? 0.85 : 0.55, dx = m.x, dz = m.z - gz, r = hypot(dx, dz) || 1, ux = dx / r, uz = dz / r, v = m.vx * ux + m.vz * uz; let x = I.mx * k, z = I.mz * k; const o = x * ux + z * uz, over = r + (v > 0 ? v * v / (2 * LEGS.KEEP) : 0) - (AREA - 0.45); if (over > 0 && o > 0) { x -= ux * o; z -= uz * o; } if (over > 0.15) { x -= ux * min(0.4, over); z -= uz * min(0.4, over); } return [x, z];
  }
  // who the big kick's for: whoever's furthest up the pitch, or furthest down the way they're pushing. It drops in front of him for him to run on to, BIG.FAR metres away or more, further the longer it's held
  upfield(m, mx, mz) { const A = this.way(m.side), l = hypot(mx, mz); let q = null, best = -1e9; for (const p of this.four[m.side]) { if (p.out || p.down > 0) continue; const dx = p.x - m.x, dz = p.z - m.z, s = A * dz * 0.3 + min(3, this.space(p)) * 0.3 + (l > 0.25 ? (dx * mx + dz * mz) / (hypot(dx, dz) || 1) / l * 5 : 0); if (s > best) { best = s; q = p; } } return q; }
  // who that is, for the light on the grass (as aimAt): their slot, or -1
  kickAt(slot, I) { const m = this.men[slot], q = m && !m.out ? this.upfield(m, (I && +I.mx) || 0, (I && +I.mz) || 0) : null; return q ? q.slot : -1; }
  dive(m, dx, t, dz = 0) { const v = clamp(abs(dx) / max(0.16, t), 0, 5.9 + this.level[m.side].keep * 3 + m.dri * 0.004); m.vx = sign(dx) * v; m.vz = clamp(dz / max(0.16, t), -2.5, 2.5); m.dt = clamp(t, 0.12, 0.45); m.dx = sign(dx); m.face = m.side ? 0 : PI; this.do(m, 'dive'); this.say('dive', { slot: m.slot, dir: m.dx }); }
  // a shot on its way: what'll come of it, made up his mind about as he goes for it and not when it hits him, so his hands can be drawn getting there. Where it crosses him, in how long, and whether it's caught, pushed away or past him (man.save)
  judge(m, x, y, z, t, id, dir = 0, read = x) {
    const b = this.ball, v = hypot(b.vx, b.vz), dx = x - m.x, far = abs(dx), dive = far > 0.5 || y > 1.35 || dir !== 0, top = 5.9 + this.level[m.side].keep * 3 + m.dri * 0.004, off = dir ? abs(dx - dir * min(4.4 * t, 1.5)) : max(0, far - top * t, abs(x - read)), reach = dive ? 1.25 : 0.7, p = this.odds(m, v, min(1.3, max(off, far * 0.3)), y), got = off < reach && y < (dive ? 1.9 : 2.15) && this.rnd() < p;
    m.sv = { in: t, x, y: max(R, y), z, hands: far > 0.95 || (got && y > 1.6) ? 1 : 2, end: !got ? 'miss' : v < 11 || (!dive && this.rnd() < 0.55) || this.rnd() < 0.18 ? 'catch' : 'parry', id };
  }
  foresee(dt) {
    for (const k of [0, K1]) { const m = this.men[k], s = m.sv, b = this.ball; if (!s) continue; s.in -= dt; if (s.in > 0 && b.owner < 0 && this.shot && s.id === this.shot.n && abs(b.vz) > 2) { const a = this.ahead(s.z); if (a) { s.in = a.t; s.x = a.x; s.y = a.y; } } else if (s.in > 0 && s.id !== -2) m.sv = null; }
  }
  // (a person's shot is placed: three in four of their clear ones were kept out, and the owner's "it seems it is always saved" was about just that. ours: and the keeper behind a person's a touch surer)
  odds(m, v, off, y) {
    const placed = this.shot && this.shot.by >= 0 && this.men[this.shot.by].human ? 0.08 : 0, ours = !placed && this.four[m.side].some(q => q.human) ? 0.14 + 0.05 * this.level[1 - m.side].see ** 2 : 0; return v < 7 ? 1 : clamp(0.9 - placed + ours - (v - 9) * 0.014 - off * 0.18 - (y > 1.4 ? 0.07 : 0) + this.level[m.side].keep * 0.8 - (this.shot && this.shot.rocket ? 0.25 : 0), 0.05, 0.97);
  }
  saves(m) {
    const b = this.ball, A = this.way(m.side); if (abs(b.z) > L - 0.02 && abs(b.x) < GW) return false;      // (too late: it's on the line)
    if (b.owner >= 0 || m.out || m.down > 0 || b.y > 2.2) return false; if (m.sv && this.shot && m.sv.id === this.shot.n && m.sv.in > DT) return false; const dive = m.act === 'dive', v = hypot(b.vx, b.vz), ex = b.x - m.x, ez = b.z - m.z, al = v > 1 ? -(ex * b.vx + ez * b.vz) / v : 0, dx = v > 1 ? ex + b.vx / v * al : ex, dz = v > 1 ? ez + b.vz / v * al : ez, off = hypot(dx, dz), reach = dive ? (sign(dx) === m.dx ? 1.3 : 0.5) : 0.72; if (abs(al) > 0.55 || off > reach || b.y > (dive ? 1.9 : 2.15)) return false; if (off > 0.5 && this.shot && this.phase === 'play' && !this.i[m.slot] && (m.seen !== this.shot.n || m.slow < m.react)) return false; if (this.last === m.slot && m.cool > 0) return false; const mine = this.last >= 0 && this.men[this.last].side === m.side, key = this.shot ? this.shot.n : 1e6 + Math.floor(this.t); if (m.tried === key && v > 6) return false; m.tried = key;
    const said = m.sv && this.shot && m.sv.id === this.shot.n ? m.sv.end : '', shot = this.shot && !mine; if (said ? said === 'miss' : this.rnd() > this.odds(m, v, off, b.y)) { b.vx *= 0.96; b.vz *= 0.96; return false; }
    if (shot) { m.st.saves++; if (this.shot.by >= 0) this.shot.saved = true; } const hold = said ? said === 'catch' : v < 11 || (!dive && this.rnd() < 0.55) || this.rnd() < 0.18; if (m.sv) { m.sv.in = min(0, m.sv.in); m.sv.end = hold ? 'catch' : 'parry'; m.sv.id = -2; } if (hold) { b.owner = m.slot; this.prev = -1; this.last = m.slot; m.own = 0; this.aim = -1; if (!dive) this.do(m, 'hold'); if (shot) this.say('save', { slot: m.slot, how: 'catch', v: Math.round(v) }); }
    else { const up = b.y > 1.25; b.vx = sign(dx || 1) * (3 + this.rnd() * 4); b.vz = up ? b.vz * 0.35 : A * (2 + this.rnd() * 4); b.vy = up ? 3.4 + this.rnd() * 1.6 : 1 + this.rnd() * 2; b.wx *= -0.4; b.wy *= 0.3; b.wz *= -0.4; this.last = m.slot; m.cool = 0.35; if (shot) { this.half_ = { by: this.shot.by, off: m.slot, t: this.t }; this.say('save', { slot: m.slot, how: up ? 'tip' : 'parry', v: Math.round(v) }); } } this.shot = null; return true;
  }

  // ---- a side's plan, looked at five times a second and whenever the ball goes to somebody else. It stays as it is until somebody else is clearly better placed.
  // With the ball: a short option (4), one out wide and further on (5), a safe one behind (6)
  keep(C, A) {
    const F = this.four[C.side]; if (C.keeper) { for (const q of F) this.give(q, q.role < 3 ? 6 : q.role === 5 ? 4 : 5); return; } let best = null, bc = 1e9; const n = F.length;
    for (const P of WAYS) { let c = 0, i = 0, safe = false; for (let k = 0; k < n; k++) { const q = F[k]; if (q === C || q.out) continue; const j = P[i++]; if (j === 6) safe = true; this.spot(j, C.side, q); c += hypot(this.sx - q.x, this.sz - q.z) - (q.job === j ? 2 : 0) - (q.role < 3 && j === 6 || q.role === 5 && j === 4 ? 0.8 : 0); } if (!safe) c += 6; if (c < bc) { bc = c; best = P; } }
    let i = 0; for (let k = 0; k < n; k++) { const q = F[k]; if (q !== C && !q.out) this.give(q, best[i++]); } C.job = 0;
  }
  give(q, j) { if (q.job !== j) { q.job = j; q.stay = 0; q.at = 0; q.bt = min(q.bt, 0.12); } }
  // where each of those stands, from where the ball is
  spot(j, side, m) {
    const A = this.way(side), b = this.ball, up = A * b.z, o = b.owner >= 0 ? this.men[b.owner] : null; if (o && o.keeper) { this.sx = j === 6 ? (m.role === 1 ? -8.5 : 8.5) : j === 5 ? (m.role === 3 ? -15.5 : 15.5) : 0; this.sz = A * (j === 6 ? -22 : j === 5 ? -13 : -4); return; }
    // (it's out wide, up their end: one at each post and one on the edge of the area)
    if (abs(b.x) > 8 && up > L - 20 && j !== 6) { const k = sign(b.x); this.sx = j === 4 ? k * 2.2 : j === 7 ? -k * 3.6 : -k * 0.8; this.sz = A * (L - (j === 4 ? 6 : j === 7 ? 4.6 : 13.5)); return; }
    const w = b.x > 1.2 ? -1 : b.x < -1.2 ? 1 : m.x > 0 ? 1 : -1; if (j === 6) { this.sx = up < -L + 7 ? -b.x * 0.5 + w * 4 : b.x * 0.25 + w * 1.5; this.sz = A * max(-L + 4, up - 10); } else if (j === 5) { this.sx = w * (17.2 - 6.4 * clamp((up - 9) / 14, 0, 1)); this.sz = A * clamp(up + 9, -L + 12, L - 6); } else if (j === 7) { this.sx = -w * clamp(abs(b.x) + 8, 13, 18.4); this.sz = A * clamp(up + 4, -L + 8, L - 9); } else { this.sx = clamp(b.x + (abs(b.x) < 2.5 ? -w : w) * 6, -W + 1.5, W - 1.5); this.sz = A * clamp(up + 8, -L + 6, L - 5); }
  }
  // Without it: one goes to whoever's got it (1), one covers behind them (2), the others mark (3). A person near it who's going AT it is the one, so nobody goes with them (just running about near it isn't), and a bot has the cover and the man nearest goal: a person's looking after themselves
  chase(C, side) {
    const F = this.four[side], b = this.ball, gz = -this.way(side) * L, A = this.way(side); let p = null, pc = 1e9, c2 = null, cc = 1e9;
    for (const q of F) { if (q.out) continue; if (q.human) { const dx = b.x - q.x, dz = b.z - q.z, d = hypot(dx, dz); if (d > 5 || (d > 1.6 && q.vx * dx + q.vz * dz < d * (q.job === 1 ? 1 : 2))) continue; } const c = q.tm + (A * (q.z - b.z) > 0.4 ? 0.45 : 0) - (q.job === 1 ? 0.4 : 0) - (q.human ? 0.4 : 0); if (c < pc) { pc = c; p = q; } }
    const g = hypot(b.x, gz - b.z) || 1, cx = b.x - b.x / g * min(5.5, g * 0.5), cz = b.z + (gz - b.z) / g * min(5.5, g * 0.5); for (const q of F) { if (q.out || q === p || q.human) continue; const c = hypot(q.x - cx, q.z - cz) - (q.job === 2 ? 1.2 : 0); if (c < cc) { cc = c; c2 = q; } }
    // (the others: the three of theirs nearest our goal, whoever's nearer to each)
    const K = this.kk || (this.kk = [null, null, null]), Q = this.qq || (this.qq = [null, null, null]), D = this.kd || (this.kd = [0, 0, 0]), was = this.ks || (this.ks = [-1, -1, -1]); let n = 0, w = 0; K[0] = K[1] = K[2] = null; D[0] = D[1] = D[2] = 1e9;
    for (const q of this.four[1 - side]) { if (q === C || q.out) continue; let d = hypot(q.x, gz - q.z) - (was[0] === q.slot || was[1] === q.slot || was[2] === q.slot ? 0.8 : 0), k = q; for (let i = 0; i < 3; i++) if (d < D[i]) { const e = D[i], o = K[i]; D[i] = d; K[i] = k; d = e; k = o; } } for (let i = 0; i < 3; i++) was[i] = K[i] ? K[i].slot : -1;
    if (p) this.give(p, 1); if (c2) this.give(c2, 2); for (const q of F) if (!q.out && q !== p && q !== c2) { if (n < 3) Q[n++] = q; else { this.give(q, 3); q.mk = -1; } }
    // (people last: a bot has the man nearest goal, and a person looks after themselves)
    let bc = 1e9; for (let t = 0; t < 6; t++) { const T = THREE[t]; let c = 0; for (let i = 0; i < n; i++) { const k = K[T[i]], q = Q[i]; if (!k) { c += 4; continue; } c += (hypot(q.x - k.x, q.z - k.z) - (q.mk === k.slot ? 1.2 : 0)) * (q.human ? 0.1 : 1) + (q.human ? 30 - T[i] * 10 : 0); } if (c < bc) { bc = c; w = t; } }
    for (let i = 0; i < n; i++) { const k = K[THREE[w][i]]; this.give(Q[i], 3); Q[i].mk = k ? k.slot : -1; }
  }
  // a person with the ball: where they've been this last half a second. Bots go by what they saw a moment ago (LEVELS lag) and reckon on them carrying on the same way, so a change of direction
  // sends them the wrong way; a sharp one close to them and they're caught on their heels as well (m.wf: LEVELS foot, seconds). They used to go wherever a person went, as they went, and nobody could be got past
  track(dt) {
    const b = this.ball, o = b.owner >= 0 ? this.men[b.owner] : null, T = this.tr || (this.tr = { s: -1, n: 0, i: 0, a: new Float32Array(TRAIL * 4) }); if (!o || !o.human || o.keeper) { T.s = -1; T.n = 0; return; } if (T.s !== o.slot) { T.s = o.slot; T.n = 0; }
    const k = T.i * 4; T.a[k] = b.x; T.a[k + 1] = b.z; T.a[k + 2] = o.vx; T.a[k + 3] = o.vz; T.i = (T.i + 1) % TRAIL; if (T.n < TRAIL) T.n++; if (T.n < 18) return;
    const p = this.seen(0.28), v1 = hypot(p.vx, p.vz), v2 = hypot(o.vx, o.vz); if (v1 < 1.8 || v2 < 1.8 || p.vx * o.vx + p.vz * o.vz > 0.6 * v1 * v2) return;
    const f = this.level[1 - o.side].foot; for (const m of this.four[1 - o.side]) if (!m.human && !m.out && !(m.wf > -0.9) && !this.busy(m) && hypot(m.x - o.x, m.z - o.z) < 2.8) { m.wf = f; m.step = 0; }
  }
  seen(lag) { const T = this.tr, n = min(T.n - 1, Math.round(lag * 60)), k = (T.i - 1 - n + TRAIL * 2) % TRAIL * 4, P = this.sp || (this.sp = { x: 0, z: 0, vx: 0, vz: 0 }); P.x = T.a[k]; P.z = T.a[k + 1]; P.vx = T.a[k + 2]; P.vz = T.a[k + 3]; P.x += P.vx * n / 60; P.z += P.vz * n / 60; return P; }
  // keeping with somebody (m.on): goal-side of them by m.back, a touch to one side (fx, fz), at their speed
  with(m) {
    const q = this.men[m.on], b = this.ball, gz = -this.way(m.side) * L, ball = m.job < 3, P = ball && this.tr && this.tr.s === q.slot && this.tr.n > 1 ? this.seen(this.level[m.side].lag) : null, x0 = P ? P.x : ball ? (b.owner < 0 ? q.mx : b.x) : q.x, z0 = P ? P.z : ball ? (b.owner < 0 ? q.mz : b.z) : q.z, g = hypot(x0, gz - z0) || 1, k = min(m.back, g * 0.7), x = clamp(x0 - x0 / g * k + m.fx, -W + 0.6, W - 0.6), A = this.way(m.side), z1 = clamp(z0 + (gz - z0) / g * k + m.fz, -L + 1.5, L - 1.5), z = m.job === 3 && m.ln > 0 && A * z1 + L < m.ln ? A * ((A * z1 + L) * 0.4 + m.ln * 0.6 - L) : z1; if (m.job === 1) { this.px = x; this.pz = z; } else if (m.job === 3 && !this.brk && q.at !== 2 && g > 16) { const [hx, hz] = this.home(m, b.x, b.z, false), w = HOLDS * clamp((g - 16) / 12, 0, 1); this.apart(m, x + (hx - x) * w, z + (hz - z) * w); } else this.apart(m, x, z);      // (a man a long way from our goal's left a bit: they hold their place)
    const dx = this.px - m.x, dz = this.pz - m.z, d = hypot(dx, dz), f = ball && b.owner < 0 || m.late ? 0 : 0.85;
    let vx = (P ? P.vx : q.vx) * f, vz = (P ? P.vz : q.vz) * f; if (d > 0.2) { vx += dx * 2.2; vz += dz * 2.2; } if (hypot(vx, vz) < 0.45) vx = vz = 0; this.wx = vx; this.wz = vz;
  }
  // two of a side don't stand in one place: where somebody's off to (x, z), moved away from any mate of theirs it's too near (APART, m). Whoever's on the ball, or going for it, doesn't
  // budge: the others go round them. Not in the last few metres in front of a goal, where everybody's wanted. -> this.px, this.pz
  apart(m, x, z) {
    const b = this.ball; let px = 0, pz = 0; const k0 = clamp((L - 6 - abs(z)) / 6, 0.25, 1); for (const q of this.four[m.side]) { if (q === m || q.out) continue; const t = q.job === 1 || b.owner === q.slot || q.on === -2 ? 0.35 : 0.2, dx = x - q.x - q.vx * t, dz = z - q.z - q.vz * t, d = hypot(dx, dz); if (d >= APART) continue; const w = (APART - d) * k0 * (q.human || q.job < m.job || q.on === -2 || b.owner === q.slot ? 1 : 0.6); if (d > 0.3) { px += dx / d * w; pz += dz / d * w; } else px += (m.slot > q.slot ? 1 : -1) * w; }
    const l = hypot(px, pz), k = l > APART ? APART / l : 1; this.px = clamp(x + px * k, -W + 0.7, W - 0.7); this.pz = clamp(z + pz * k, -L + 1.2, L - 1.2);
  }
  // how much nearer to a spot one of ours is than any of theirs
  lead(m, x, z) { return this.space(m, x, z) - hypot(m.x - x, m.z - z); }
  // bots well up on a side with a person in it take it easy, 0 (two up, or it's bots against bots) to 1 (six up): they stand off more, and knock it about for a while before they go for goal
  easy(side) { const n = this.score[side] - this.score[1 - side]; if (n < 3) return 0; let us = false, them = false; for (const q of this.men) if (q.human) { if (q.side === side) us = true; else them = true; } return them && !us ? min(1, (n - 2) / 4) : 0; }
  // and losing to one, they go for it, 0 (level) to 1 (two down): less of a look round, forward sooner, and a shot when there's half a chance
  behind(side) { const n = this.score[1 - side] - this.score[side]; if (n < 1) return 0; let us = false, them = false; for (const q of this.men) if (q.human) { if (q.side === side) us = true; else them = true; } return them && !us ? min(1, n / 2) : 0; }
  // how near a person's got to them (a bot with one closing in moves it on, or tries something, before the foot comes in: a person's tackle mostly works)
  pressed(m) { let g = 99; for (const q of this.four[1 - m.side]) if (q.human && !q.out && q.down <= 0) g = min(g, hypot(q.x - m.x, q.z - m.z)); return g; }
  // how long somebody has a look round before they do anything with it: 0.45 to 1.2 s. (Worked out from what everybody's copy knows, so they all get the same)
  settle(m) { const k = m.slot * 0.37 + m.st.passes * 0.618 + m.st.tackles * 0.29; return 0.45 + 0.75 * (k - Math.floor(k)); }

  // ---- a bot's mind (every fifth of a second or so)
  think(m) {
    const b = this.ball, lv = this.level[m.side], A = this.way(m.side), gz = A * L, o = b.owner >= 0 ? this.men[b.owner] : null, c = o || (this.aim >= 0 ? this.men[this.aim] : null), ours = c ? c.side === m.side : this.had === m.side; m.run = 0; m.on = -1; m.pc = 1; m.late = 0;
    if (o === m) return this.onBall(m, lv, A, gz);
    const off = this.leave(m); if (m.meter >= 1 && !off && this.rnd() < 0.12) { const d = hypot(b.x - m.x, b.z - m.z), threat = o && !ours && d < 5; if ((threat && /freeze|slick|wall|magnet|worm/.test(m.sk)) || (m.sk === 'speed' && m.rank === 0) || (m.sk === 'magnet' && !ours && d < 7) || (m.sk === 'rocket' && ours && d < 6)) this.special(m); }
    // somebody's lobbed a pie over the fence. (Some of them can't help it)
    if (this.scr && this.scr.t > 0.9 && !m.scran && m.rank > 0) { const d = hypot(this.scr.x - m.x, this.scr.z - m.z); if (d < 2 + max(0, m.eat - 45) * 0.16) { m.tx = this.scr.x; m.tz = this.scr.z; m.run = 1; return; } }
    // it's loose, or it's on its way to them, or it's on its way to one of the others and they'll be there first: go and get it
    if (!o && (c === m || (!c && m.rank === 0) || (c && !ours && !off && m.rank === 0 && m.tm < c.tm + 0.45 + lv.see * 0.1))) { m.on = -2; const d = hypot(m.mx - m.x, m.mz - m.z), sp = this.space(m); m.run = c === m ? (d > 2.2 || sp < 2.5 ? 1 : 0) : 1; if (sp < 1 && c !== m && b.y < 1 && m.cool <= 0 && hypot(b.x - m.x, b.z - m.z) > 1.4 && this.rnd() < lv.tackle * 0.4) this.tackle(m, false); return; }      // (shoulder to shoulder for it)
    if (ours) { if (this.ko && this.calm > 0) { [m.tx, m.tz] = this.kickSpot(m, m.side); m.stay = m.at = 0; } else this.offer(m, lv, A, c); return; }      // (a kick-off: they wait in their places till he's off with it, or it's been played)
    this.guard(m, lv, A, c, o);
  }
  // off the ball, one of ours has it: go and stand where they can find you, stay there a couple of seconds, then go somewhere else. One time in four it's a proper run
  offer(m, lv, A, c) {
    const b = this.ball, brk = this.brk && c && !c.keeper; this.spot(m.job, m.side, m); const sx = this.sx, sz = this.sz;
    if (m.stay > 0 && m.at !== 2) { if (hypot(m.x - m.tx, m.z - m.tz) < 0.8) m.stay -= lv.think; else m.stay -= lv.think * 0.4; if (hypot(m.tx - sx, m.tz - sz) > 7) m.stay = 0; }
    if (m.at === 2) { m.stay -= lv.think; if (m.stay <= 0 || hypot(m.x - m.tx, m.z - m.tz) < 0.8) m.stay = m.at = 0; }
    if (m.stay > 0) { m.run = m.at === 2 || hypot(m.x - m.tx, m.z - m.tz) > (this.hadT < 1.6 ? 4 : 9) ? 1 : 0; return; }
    if (m.job !== 6 && c && !c.keeper && A * b.z > -11 && (brk || ((this.moves > 1 || (c.human && c.own > 0.6)) && this.rnd() < 0.75 && (c.own > 0.35 || c.own === 0)))) { m.at = 2; m.stay = 2; m.run = 1; m.tx = clamp(m.x * 0.62 + (this.rnd() - 0.5) * 3, -W + 1, W - 1); m.tz = A * min(L - 3.5, max(A * m.z, A * b.z) + 9 + this.rnd() * 4); return; }
    let bs = -1e9; for (let i = 0; i < lv.look; i++) { const x = clamp(sx + (i ? (this.rnd() - 0.5) * 7 : 0), -W + 0.8, W - 0.8), z = clamp(sz + (i ? (this.rnd() - 0.5) * 6 : 0), -L + 1.6, L - 1.6); let near = 9; for (const q of this.men) if (q !== m && !q.out && !q.keeper) near = min(near, hypot(q.x - x, q.z - z) + (q.side === m.side ? 0.2 : 0)); const s = min(4.6, near) * 0.75 + min(1.5, this.gap(b.x, b.z, x, z, m.side)) * 1.4 - hypot(x - sx, z - sz) * 0.14 - hypot(x - m.x, z - m.z) * 0.07; if (s > bs) { bs = s; m.tx = x; m.tz = z; } }
    m.at = 1; m.stay = 1.6 + this.rnd() * 1.4; if (hypot(m.x - m.tx, m.z - m.tz) > (this.hadT < 1.6 ? 4 : 9)) m.run = 1;      // (they've only just won it: spread out, quick)
  }
  // off the ball, one of theirs has it (or it's on its way to them). The one on it stands off, goal-side, and steps in now and then; one's behind him; the others keep goal-side of their man, jogging unless it's a break
  guard(m, lv, A, c, o) {
    const b = this.ball, own = -A * L, brk = this.brk && c; if (!c || c.keeper || !m.job || m.job > 3) { const [hx, hz] = this.home(m, b.x, b.z, false); m.tx = hx; m.tz = hz; m.run = brk && A * (m.z - b.z) > 0 ? 1 : 0; return; }
    // (a kick-off: till it's been played they keep their shape in their own half, all of them between it and the goal and none of them near it)
    const off = this.berth(m); if (off) { const [hx, hz] = this.home(m, b.x, A * min(-4, A * b.z - 2), false), r = off + 0.5, dx = hx - b.x; m.tx = hx; m.tz = A * clamp(min(A * hz, A * b.z - 0.8 - Math.sqrt(max(0, r * r - dx * dx))), -L + 1.8, -0.6); m.run = A * (m.z - b.z) > 0 ? 1 : 0; return; }
    const d = hypot(b.x - m.x, b.z - m.z), g = hypot(b.x, own - b.z), q = Math.floor(this.t / 2.4) + m.slot * 3, wx = Math.sin(q * 2.4) * lv.off, wz = Math.cos(q * 2.4) * lv.off;      // (how far out of place they are: the better they are, the less)
    m.fx = wx; m.fz = wz;
    // (the one on it holds the block too, but not for ever: somebody stood on it at their own end was left alone with it all match. Two seconds, then he comes out to them)
    if (m.job === 1) { m.on = c.slot; m.fx *= 0.5; m.fz *= 0.5; m.back = g < 10 ? 1.1 : this.hadT < 1.6 ? 2.6 : max(1.8, g - L - 5 - max(0, c.own - 2) * 4); m.run = d > 7 || brk || (hypot(c.vx, c.vz) > 4.8 && d < 9) ? 1 : 0; const cv = hypot(c.vx, c.vz), by = cv > 5 && d < 9; if (by) { m.step = 0; m.back += (cv - 4) * BY.BACK; m.fx *= 0.4; m.fz *= 0.4; }
      if (by && o && o.human && !this.leave(m) && this.calm <= 0 && d < BY.AT && this.rnd() < lv.tackle * BY.GO * (1 - this.easy(m.side) * 0.6)) { this.tackle(m, false); m.step = 0; return; } if (m.step > 0) m.step -= lv.think;
      // (they go at a person a lot more than at each other, till they're two up; the good sides never let up)
      if (o && !this.leave(m) && !(by && o.human) && o.own > 0.5 && this.calm <= 0 && d < (o.human ? 2.6 : 3.2) && !(m.wf > 0)) { const at = o.human && this.score[m.side] - this.score[o.side] < (lv.see > 0.5 ? 9 : 2); if (!(m.step > 0)) { const back = Math.cos(wrap(Math.atan2(o.x - m.x, o.z - m.z) - o.face)); if (this.rnd() < (at ? 3.3 : 4) * lv.step * (1 - this.easy(m.side) * 0.6) * lv.think * (g < 10 ? 2 : 1) * (1 - lv.see * 0.5 * back)) m.step = 0.6; } if (m.step > 0) { m.back = 0.2; m.fx = m.fz = 0; m.run = 1; m.bt = min(m.bt, 0.12); if (d < 1.25 && this.rnd() < lv.tackle * 2.8) { this.tackle(m, false); m.step = 0; } else if (d < 2.4 && d > 1.5 && hypot(m.vx, m.vz) > 5 && this.rnd() < lv.tackle * 0.1) { this.tackle(m, true); m.step = 0; } } } return; }
    if (m.job === 2) { m.on = c.slot; m.back = max(6, g - L - 1.5); let k = null, kd = 8; for (const p of this.four[1 - m.side]) if (p !== c && !p.out) { const e = hypot(p.x - b.x, p.z - b.z); if (e < kd && A * (p.z - b.z) < 1) { kd = e; k = p; } } if (k) { m.fx += (k.x - b.x) * 0.22 * (0.4 + lv.see * 0.6); } m.run = brk ? 1 : 0; return; }
    // (the back two hold a line, together: up when it's a long way off or going backwards, off when it's coming at them)
    const hold = !brk ? this.lineOf(m.side, A, g, c) : 0; m.ln = 0;
    const k = m.mk >= 0 ? this.men[m.mk] : null; if (!k) { const [hx, hz] = this.home(m, b.x, b.z, false); m.tx = hx; m.tz = hz; return; } const kg = hypot(k.x, own - k.z); m.on = k.slot; m.back = clamp(0.9 + (kg - 10) * 0.2, 1, max(5, kg - L - 0.8)); m.late = k.at === 2 && k.stay > 2 - lv.late ? 1 : 0; m.run = !m.late && (brk || (hypot(k.vx, k.vz) > 4.8 && kg < 25)) ? 1 : 0; if (hold && k.at !== 2 && A * b.z - A * k.z < -4.5) m.ln = hold;      // (somebody's off on a run: how long it is before they see it)
  }
  // how far out from their own goal line a side's back line is, for where the ball is and which way it's going
  lineOf(side, A, g, c) { const go = c ? -A * c.vz : 0; return clamp(g - 10 - clamp(go, -2, 4) * 1.1, 7, 29); }
  onBall(m, lv, A, gz) {
    const b = this.ball, d = hypot(b.x, gz - b.z), sp = this.space(m), n = () => (this.rnd() - 0.5) * 0.34 * lv.err;
    if (this.ko && this.calm <= 0) return this.passTo(m, 0, 0, 0);      // (somebody's gone while they were walking about with a kick-off)
    if (this.calm > 0) { const s = this.set || {}; if (s.kind === 'pen') { if (this.calm < 3.2) this.shoot(m, 0.35 + this.rnd() * 0.4, (this.rnd() < 0.5 ? -1 : 1) * (0.55 + this.rnd() * 0.45), A); } else if (this.calm < 1.9) { if (s.kind === 'free' && d < 22 && this.rnd() < 0.6) this.shoot(m, 0.6 + this.rnd() * 0.2, 0, A); else if (s.kind === 'corner') { let q = null, qs = -9; for (const p of this.four[m.side]) if (p !== m && !p.out && p.down <= 0) { const v = min(2, this.space(p)) + (A * p.z > L - 7 ? 0.7 : 0) + this.rnd() * 1.4; if (v > qs) { qs = v; q = p; } } this.passTo(m, 0, 0, 0, q, q && this.gap(b.x, b.z, q.x, q.z, m.side) > 1.4 && hypot(q.x - b.x, q.z - b.z) < 9 ? 0 : 1, 0, 0, 'corner'); } else this.passTo(m, 0, 0, 0, null, 0); } return; }
    if (m.meter >= 1 && (/dance|megs|charge|speed|worm/.test(m.sk) ? sp < 2.6 : m.sk === 'rocket' ? d < 17 : m.sk === 'freeze' || m.sk === 'slick' ? sp < 2.2 : m.sk === 'flop' ? sp < 1.8 && d < 13 : false) && this.rnd() < 0.5) this.special(m);
    const ez = this.easy(m.side), lazy = (ez > 0 && this.hadT < 2 + ez * 9 && d > 3) || this.shy > KICKOFF.EASE,      // (they've been left alone with it from the kick-off: they knock it about, they don't go straight through and score)
       brk = lazy ? 0 : this.brk, up = A * b.z, mine = this.chance(b.x, b.z, m.side, gz), side = this.corner, dc = this.shy > KICKOFF.EASE ? min(d, 18) : d; const near = d < 7 ? 0.3 : 0, bh = this.behind(m.side), hp = this.pressed(m); if (m.own < this.settle(m) * (1 - 0.5 * bh) + ez * 0.5 && sp > 1.1 && hp > 2.6 && !(d < 13 && mine > 0.42 - near * 0.5)) return this.carry(m, A, gz, sp, dc, lazy);
    const shot = (mine > 0.15 ? 0.2 * bh : 0) + (mine > 0 ? mine * (0.72 + m.sho * 0.006) + 0.2 + near : -1) + n() + (m.sig > 0 && m.sk === 'rocket' ? 0.6 : 0), safe = !brk && (lazy || up < 0 || this.moves < 1);      // (safe: in their own half, or they've only just won it: nothing clever. lazy: well up, knocking it about before they bother)
    let pq = null, ps = -9; for (const q of this.men) { if (q.side !== m.side || q === m || q.out || q.down > 0) continue; const t = hypot(q.x - m.x, q.z - m.z) * 0.1, x = clamp(q.x + q.vx * t, -W + 0.7, W - 0.7), z = clamp(q.z + q.vz * t, -L + 0.8, L - 0.8), e = hypot(x - m.x, z - m.z), g = min(this.gap(m.x, m.z, x, z, m.side, 0.5 + lv.see * 0.5), this.gap(m.x, m.z, q.x, q.z, m.side) + 0.25), fwd = A * (z - m.z), rm = this.space(q, x, z), s = min(3, rm) * 0.12 - (rm < 1.3 && q.at !== 2 ? 0.22 : 0) + (g > 1.15 + (0.03 + lv.see * 0.04) * max(0, e - 8) * 0.8 ? 0.3 : g > 0.8 ? -0.5 : -1) + fwd * (brk ? 0.022 : (safe ? 0.05 : 0.066) + 0.066 * bh) - abs(e - (safe ? 9 : 13)) * (safe ? 0.016 : 0.008) + max(0, this.chance(x, z, m.side, gz) - max(0, mine)) * 0.9 * (0.4 + lv.see * 0.6) - (q.keeper ? (sp < 1.2 ? 0.1 : 0.4) : 0) + (e > 14 && e < 27 && g > 1.5 && rm > 3.5 ? LONG + (abs(x - m.x) > 15 ? LONG * 0.6 : 0) : 0) - max(0, e - 24) * 0.04 + (q.at === 2 && fwd > 0 ? (this.lead(q, x, z) > 0.3 ? 0.12 : -0.35 * (0.5 + lv.see)) : 0) + (this.t - q.one < 2 && fwd > 0.5 ? 0.45 : 0) + n() * 0.5; if (s > ps) { ps = s; pq = q; } } ps += (sp < 1.6 ? 0.18 : 0) + (m.own > 2.2 ? 0.35 : 0) + (hp < 2.6 ? 0.35 : 0);
    const drib = 0.44 + m.dri * 0.0022 + min(2.5, sp) * 0.06 - (sp < 1.1 ? 0.2 : 0) - (m.own > 3 ? 0.3 : 0) + n() * 0.6;
    if (shot > 0.5 && !lazy && shot >= ps && shot >= drib * 0.92) { this.shoot(m, d > 6 && this.rnd() < 0.09 * lv.err ? 1.5 + this.rnd() * 1.5 : 0.3 + min(0.5, d * 0.032) + this.rnd() * 0.15, side * (0.5 + this.rnd() * 0.3), A); return; }      // (leaning back a bit, some of them)
    // out wide and well up: over it comes, for whoever's in the middle
    if (abs(b.x) > 8.5 && up > L - 19 && up < L - 0.8 && !lazy && m.own > 0.25) { let cq = null, cs = 0.35; for (const q of this.four[m.side]) { if (q === m || q.out || q.down > 0 || abs(q.x) > 7 || A * q.z < L - 16 || A * q.z > L - 1.5 || q.x * b.x > 0 && abs(q.x - b.x) < 5) continue; const s = min(2.5, this.space(q)) * 0.3 + (q.at === 2 ? 0.2 : 0) + n(); if (s > cs) { cs = s; cq = q; } } if (cq && cs > shot * 0.8 && this.rnd() < 0.7) { const on = this.gap(b.x, b.z, cq.x, cq.z, m.side) > 1; this.passTo(m, 0, 0, 0.3, cq, on ? 0 : 1, 0, 0, 'cross'); return; } }
    if (pq && ps > drib) { const fwd = A * (pq.z - m.z), one = this.t - pq.one < 1.8, thr = pq.at === 2 && fwd > 0.5 && A * pq.z < L - 10 && this.lead(pq, pq.x, pq.z + A * 5) > -0.8; const far = hypot(pq.x - m.x, pq.z - m.z), over = !thr && far > 15 && this.gap(b.x, b.z, pq.x, pq.z, m.side) < 1.5 ? 1 : 0; this.passTo(m, 0, 0, 0.05, pq, over, thr ? 1 : 0, 0, one ? 'one' : thr ? 'through' : ''); return; }
    if (sp < 1.5 && this.rnd() < (0.16 + m.dri * 0.0066) * (hp < 2.6 ? 0.32 : lv.think)) { const z = this.rnd(), a = z < 0.14 ? m.face + PI : z < 0.34 ? m.face + (b.x * Math.cos(m.face) > 0 ? -1.57 : 1.57) : m.face + (this.rnd() - 0.5) * 1.6; this.skill(m, Math.sin(a), Math.cos(a)); }
    this.carry(m, A, gz, sp, dc, lazy);
  }
  // how good a chance it'd be from there, 0 to 1 (0: too far out): how near, how square on, how much of the goal their legs leave open, and how far their keeper is from it. this.corner: which side of the goal
  chance(x, z, side, gz) {
    const d = hypot(x, gz - z), q = this.men[OTHER(side)]; let best = 0; this.corner = q.x > 0 ? -1 : 1; if (d > RANGE) return 0; for (let k = -1; k < 2; k += 2) { const dx = k * GW * 0.72 - x, dz = gz - z, l = hypot(dx, dz) || 1, v = min(1, this.gap(x, z, k * GW * 0.62, gz, side, 0, false)) + min(1.2, abs((q.x - x) * dz - (q.z - z) * dx) / l) * 0.35; if (v > best) { best = v; this.corner = k; } }
    return (1 - d / (RANGE * 1.3)) * (0.45 + min(1, best / 1.1) * 0.6) * clamp(abs(gz - z) / (d || 1) * 1.4, 0.4, 1);
  }
  // going somewhere with it. Flat out only on a break. Otherwise a jog, or a walk while they've a look; somebody close, they turn away from him, back if that's where the room is
  carry(m, A, gz, sp, d, lazy) {
    const b = this.ball, brk = this.brk && !lazy, tight = sp < 1.8 && !brk && d > 13, base = lazy && d < 26 ? Math.atan2(b.x > 0 ? -1 : 1, -A * 0.6) : Math.atan2(-b.x * 0.22, gz - b.z || A); let bs = -1e9; for (let i = 0; i < 9; i++) { const a = base + (i - 4) * (tight ? 0.7 : 0.42), sx = Math.sin(a), sz = Math.cos(a), x = b.x + sx * 3.4, z = b.z + sz * 3.4; if (abs(x) > W - 0.7 || abs(z) > L - 0.7) continue; const s = min(2.2, this.gap(b.x, b.z, x, z, m.side)) - abs(i - 4) * (tight ? 0.08 : 0.16) + (sx * m.vx + sz * m.vz) * 0.07; if (s > bs) { bs = s; m.tx = x; m.tz = z; } }
    if (bs === -1e9) { m.tx = b.x * 0.5; m.tz = b.z + A * 0.5; } m.run = brk ? 1 : 0; m.pc = brk || tight || d < 26 ? 1 : sp > 3.5 ? 0.75 : 0.9; if (!brk && this.pressed(m) < 4) m.pc = min(m.pc, 0.82);
  }

  // ---- bodies don't share a space
  // (whoever's over a kick-off can't be shoved off it)
  bodies() { const M = this.men, fix = this.ko ? this.set.tk : -1; for (let i = 0; i < MEN; i++) for (let j = i + 1; j < MEN; j++) { const a = M[i], b = M[j]; if (a.out || b.out || a.act === 'fall' || b.act === 'fall') continue; const dx = b.x - a.x, dz = b.z - a.z, r = a.rad + b.rad, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; const d = Math.sqrt(d2) || 0.01, p = (r - d) * 0.5, ux = d2 ? dx / d : 1, uz = d2 ? dz / d : 0, h = i === fix ? 1 : j === fix ? 0 : a.rad / (a.rad + b.rad); a.x -= ux * p * 2 * (1 - h); a.z -= uz * p * 2 * (1 - h); b.x += ux * p * 2 * h; b.z += uz * p * 2 * h; a.x = clamp(a.x, -W + a.rad, W - a.rad); a.z = clamp(a.z, -L + a.rad * 0.6, L - a.rad * 0.6); b.x = clamp(b.x, -W + b.rad, W - b.rad); b.z = clamp(b.z, -L + b.rad * 0.6, L - b.rad * 0.6); } }

  // ---- the ball
  physics(dt) {
    const b = this.ball; if (this.bend > 0) this.bend -= dt; if (this.phase === 'set') return; if (this.go) { const own = this.go.held; this.winding(dt); if (own) return; }
    if (b.owner >= 0) { const m = this.men[b.owner], k = m.act === 'hold' || (m.keeper && b.owner === m.slot), s = hypot(m.vx, m.vz); if (!k) { this.tp += dt / TOUCH.T; if (this.tp >= 1) { this.tp = 0; this.left = 1 - this.left; } } const u = this.tp, turn = k ? 0 : this.shield(m), d = k ? 0.34 : TOUCH.NEAR + 4 * u * (1 - u) * (TOUCH.JOG * min(s, 4.6) + TOUCH.FAR * fast(s)), f = 1 - Math.exp(-(k ? 30 : 16 + m.dri * 0.06) * dt), x = m.x + Math.sin(m.face + turn) * d, z = m.z + Math.cos(m.face + turn) * d, y = k ? (m.act === 'dive' || m.act === 'fall' ? 0.35 : 1.12) : R; if (!k) { b.x += m.vx * dt; b.z += m.vz * dt; } b.x += (x - b.x) * f; b.z += (z - b.z) * f; b.y += (y - b.y) * f; b.x = clamp(b.x, -W + R, W - R); const A = this.way(m.side), inn = !k && this.phase === 'play' && this.calm <= 0 && abs(b.x) < GW - R ? 1 : 0; b.z = clamp(b.z * A, -L + R, L - R + inn) * A; b.vx = m.vx; b.vz = m.vz; b.vy = 0; if (k) b.wx = b.wy = b.wz = 0; else { const w = min(1, dt * 14); b.wx += (m.vz / R - b.wx) * w; b.wz += (-m.vx / R - b.wz) * w; b.wy *= 1 - w; }      // (as fast as they're going, not as it jumps about at their feet: the camera goes by it)
      if (this.calm > 0 && this.set && this.set.kind !== 'goalthrow') { b.x = this.set.x; b.z = this.set.z; b.y = R; } if (inn && b.z * A > L && !this.ghost) { b.owner = -1; this.last = m.slot; this.shot = null; b.vz = A * max(4, abs(b.vz)); this.goal(A); return; }      // (walked in: it's over their line, so it counts)
      if (!k && hypot(b.x - m.x, b.z - m.z) > 1.5) b.owner = -1; return; }
    if (this.lock === 1 && this.aim >= 0 && this.phase === 'play') this.lean(dt); const v = hypot(b.vx, b.vy, b.vz), n = clamp(Math.ceil(v * dt / 0.07), 1, 9), h = dt / n; for (let i = 0; i < n; i++) if (this.fly(h)) return;
  }
  // a person's pass on its way: turned a touch, every step, to where he'll be when it gets to him
  lean(dt) {
    const b = this.ball, q = this.men[this.aim], s = hypot(b.vx, b.vz), dx = q.x - b.x, dz = q.z - b.z, d = hypot(dx, dz); if (q.out || q.down > 0 || s < 1 || d < 0.6) return; const t = min(1.2, d / max(s, s - (q.vx * dx + q.vz * dz) / d)), a = wrap(Math.atan2(dx + q.vx * t, dz + q.vz * t) - Math.atan2(b.vx, b.vz)); if (abs(a) > 1.2) return;
    const k = clamp(a, -PASS.BEND * dt, PASS.BEND * dt), c = Math.cos(k), n = Math.sin(k), x = b.vx; b.vx = x * c + b.vz * n; b.vz = b.vz * c - x * n;
  }
  // somebody close on one side of them: the ball goes round to the other (radians off the way they're facing)
  shield(m) { let q = null, n = 1.7; for (const o of this.four[1 - m.side]) { if (o.out || o.down > 0) continue; const d = hypot(o.x - m.x, o.z - m.z); if (d < n) { n = d; q = o; } } if (!q) return 0; const a = wrap(Math.atan2(q.x - m.x, q.z - m.z) - m.face); return -sign(a) * clamp((1.7 - n) / 0.7, 0, 1) * clamp((abs(a) - 0.6) / 0.5, 0, 1) * clamp((2.8 - abs(a)) / 0.3, 0, 1) * (q.human ? 0.4 : 0.65); }
  // the air, the spin and the floor, for h seconds: the ball itself, or a copy of it (ahead(), solve())
  air(b, h) {
    b.vy -= G * h; const s = hypot(b.vx, b.vz), R3 = R + 0.02; if (b.y > R3 || b.vy > 0.5) { const k = MAG * h, a = 1 - BALL.AIR * s * h, x = b.vx, y = b.vy, z = b.vz, f = 1 - 0.5 * h; b.vx = x * a + k * (b.wy * z - b.wz * y); b.vy += k * (b.wz * x - b.wx * z); b.vz = z * a + k * (b.wx * y - b.wy * x); b.wx *= f; b.wy *= f; b.wz *= f; }      // (in the air spin bends it: w x v)
    else if (s > 0.001) { this.rub(b, BALL.SLIDE * h); const v = hypot(b.vx, b.vz) || 1, k = max(0, v - ((this.wet() ? BALL.WET : BALL.ROLL) + BALL.AIR * v * v) * h) / v; b.vx *= k; b.vz *= k; b.wx *= k; b.wz *= k; b.wy *= 1 - 3 * h; }
    b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; if (b.y < R) { b.y = R; if (b.vy < -0.9) { const y = -b.vy; b.vy = y * BALL.UP; this.rub(b, BALL.GRIP * (1 + BALL.UP) * y); b.wy *= 0.7; } else b.vy = 0; }
  }
  // the bottom of it sliding on the floor: up to so much of that (m/s) is taken off, and turned into rolling. Top spin kicks on, back spin checks
  rub(b, most) { const x = b.vx + R * b.wz, z = b.vz - R * b.wx, u = hypot(x, z); if (u < 0.01) return; const j = min(0.4 * u, most) / u; b.vx -= x * j; b.vz -= z * j; b.wz -= 1.5 * x * j / R; b.wx += 1.5 * z * j / R; }
  // where it'll be when it gets to z (or, z left out, in t seconds): AH, with t how long that is, or null if it never does
  ahead(z, t = 1.6) { const b = this.ball, a = AH; a.x = b.x; a.y = b.y; a.z = b.z; a.vx = b.vx; a.vy = b.vy; a.vz = b.vz; a.wx = b.wx; a.wy = b.wy; a.wz = b.wz; a.t = 0; while (a.t < t) { const pz = a.z, px = a.x, py = a.y; this.air(a, DT); a.t += DT; if (z !== undefined && (pz - z) * (a.z - z) <= 0 && a.z !== pz) { const k = (z - pz) / (a.z - pz); a.x = px + (a.x - px) * k; a.y = py + (a.y - py) * k; a.z = z; a.t -= DT * (1 - k); return a; } } return z === undefined ? a : null; }
  // how to hit it from P0 so it's at x, y, z in t seconds, with this spin on it, the air and all: SV
  solve(x, y, z, t, wx, wy, wz) {
    const a = AH, v = SV; v.x = (x - P0.x) / t; v.y = (y - P0.y) / t + 0.5 * G * t; v.z = (z - P0.z) / t; for (let i = 0; i < 4; i++) { a.x = P0.x; a.y = P0.y + 99; a.z = P0.z; a.vx = v.x; a.vy = v.y; a.vz = v.z; a.wx = wx; a.wy = wy; a.wz = wz; let k = t; while (k > 1e-6) { const h = min(1 / 60, k); this.air(a, h); k -= h; } v.x += (x - a.x) / t; v.y += (y + 99 - a.y) / t; v.z += (z - a.z) / t; } return v;
  }
  fly(h) {
    const b = this.ball, net = this.phase === 'goal' || this.phase === 'half'; this.air(b, h);
    const sz = sign(b.z) || 1, over = abs(b.z) - L;
    if (net) { if (over > 0 && abs(b.x) < GW + 0.2) { if (over > 1.05) { b.z = sz * (L + 1.05); b.vz *= -0.12; b.vx *= 0.3; } if (abs(b.x) > GW - R) { b.x = sign(b.x) * (GW - R); b.vx *= -0.15; } if (b.y > GH - R) { b.y = GH - R; b.vy = -abs(b.vy) * 0.2; } b.vx *= 1 - 3 * h; b.vz *= 1 - 3 * h; return false; } b.x = clamp(b.x, -W + R, W - R); if (over > -R) { b.z = sz * (L - R); b.vz *= -0.5; } return false; }
    // the frame
    if (over > -0.4 && over < 0.4) { if (b.y < GH + 0.05) for (const px of [-GW, GW]) { const dx = b.x - px, dz = b.z - sz * L, d = hypot(dx, dz); if (d < R + 0.05 && d > 0) { const ux = dx / d, uz = dz / d, q = b.vx * ux + b.vz * uz; if (q < 0) { b.vx -= 1.75 * q * ux; b.vz -= 1.75 * q * uz; b.x = px + ux * (R + 0.051); b.z = sz * L + uz * (R + 0.051); this.say('post', { what: 'post', v: Math.round(v3(b)) }); } } }
      if (abs(b.x) < GW) { const dy = b.y - GH, dz = b.z - sz * L, d = hypot(dy, dz); if (d < R + 0.05 && d > 0) { const uy = dy / d, uz = dz / d, q = b.vy * uy + b.vz * uz; if (q < 0) { b.vy -= 1.7 * q * uy; b.vz -= 1.7 * q * uz; b.y = GH + uy * (R + 0.051); b.z = sz * L + uz * (R + 0.051); this.say('post', { what: 'bar', v: Math.round(v3(b)) }); } } } }
    if (over > 0 && abs(b.x) < GW && b.y < GH) return this.goal(sz);      // (over the line's a goal: the middle of it, not all of it)
    // the boards give it back. The fence above them doesn't: it's out
    if (over > -R && !(abs(b.x) < GW && b.y < GH)) { if (b.y < BOARD) { b.z = sz * (L - R); b.vz *= -0.66; b.vx *= 0.9; if (abs(b.vz) > 3) this.say('board', { v: Math.round(v3(b)) }); } else return this.dead(sz, true); }
    if (abs(b.x) > W - R) { const sx = sign(b.x); if (b.y < BOARD) { b.x = sx * (W - R); b.vx *= -0.66; b.vz *= 0.94; if (abs(b.vx) > 3) this.say('board', { v: Math.round(v3(b)) }); } else return this.dead(sx, false); }
    if (this.shot && (b.vz * this.way(this.men[this.shot.by].side) < 0 || v3(b) < 4)) this.shot = null; return false;
  }
  dead(s, end) {
    if (this.ghost) { this.ball.vx = this.ball.vz = 0; return true; } const b = this.ball, by = this.last >= 0 ? this.men[this.last].side : 0, gone = b.y > FENCE; if (this.phase === 'pens') { this.pen.res = 0; return true; } if (this.phase !== 'play') { b.vx = b.vz = 0; return true; } if (this.shot && end) this.say('miss', { slot: this.shot.by, over: true, gone }); if (gone) { this.say('daft', { what: 'fetch', slot: -1 }); this.added = min(12, this.added + 1); } const other = 1 - by; this.say('out', { side: other, end, gone });
    if (!end) this.toSet('kickin', other, s * (W - 0.5), b.z); else { const def = this.way(0) === s ? 1 : 0;      // (def: whose goal line it is)
      if (by === def) this.toSet('corner', 1 - def, (b.x < 0 ? -1 : 1) * (W - 0.6), s * (L - 0.6)); else this.toSet('goalthrow', def, 0, s * (L - 1.3)); } return true;
  }
  goal(sz) {
    if (this.ghost) { this.ball.vx *= 0.2; this.ball.vz *= 0.2; return true; }
    const side = this.way(0) === sz ? 0 : 1; if (this.phase === 'pens') { this.pen.res = 1; return true; } let by = this.last >= 0 ? this.men[this.last] : null, own = false; if (this.shot && this.men[this.shot.by].side === side) by = this.men[this.shot.by];
    // (a shot somebody got something on and it went in all the same: it's whoever hit it's, not an own goal, and it wasn't a save)
    const H = this.half_; if (by && by.side !== side && H && H.off === by.slot && this.t >= H.t && this.t - H.t < 1.5 && this.men[H.by].side === side) { if (by.keeper) by.st.saves = max(0, by.st.saves - 1); by = this.men[H.by]; } this.half_ = null;
    if (by && by.side !== side) { own = true; by.st.own++; } const as = !own && by && this.prev >= 0 && this.prev !== by.slot && this.men[this.prev].side === side ? this.prev : -1; if (by && !own) { by.st.goals++; by.meter = min(1, by.meter + 0.3); } if (as >= 0) { this.men[as].st.assists++; this.men[as].meter = min(1, this.men[as].meter + 0.2); }
    this.score[side]++; this.goalBy = side; this.scorer = by ? by.slot : -1; if (by) { by.gx = clamp(by.x + sign(by.x || 1) * 3, -W + 1.6, W - 1.6); by.gz = clamp(by.z, -L + 2.5, L - 2.5); } this.say('goal', { side, slot: this.scorer, own, assist: as, score: [...this.score], v: Math.round(v3(this.ball)) }); this.added = min(12, this.added + 2); this.shot = null; this.phase = 'goal'; this.pt = 0; this.aim = -1; if (own) this.scorer = -1;
    for (const m of this.men) { m.stam = min(1, m.stam + 0.15); if (m.side !== side && !this.busy(m)) this.do(m, 'sulk'); } if (this.half === 3) this.over(side); return true;
  }
  // who gets it when it's loose
  control() {
    const b = this.ball; if (b.owner !== -1) return; for (const k of [0, K1]) if (this.saves(this.men[k])) { this.go = null; return; } if (this.go) return; const at = this.shot && v3(b) > 7 ? 1 - this.men[this.shot.by].side : -1, off = this.lock && this.aim >= 0 && this.last >= 0 && hypot(b.x - this.men[this.last].x, b.z - this.men[this.last].z) < PASS.OFF;      // (at: whose goal there's a shot on its way to. Their keeper only gets the one go at it, in saves(): he used to block it like anybody else as well)
    // (thru: whose pass it is that's on its way to somebody. Their bot mates let it run by to him)
    const am = this.aim >= 0 ? this.men[this.aim] : null, cut = !!am && v3(b) > 3, thru = am && !am.out && am.down <= 0 && v3(b) > (this.lock ? 1 : 3) ? am.side : -1;
    const kp = this.last === 0 || this.last === K1 ? this.men[this.last] : null, safe = kp && this.theirs(kp) ? kp.side : -1;      // (safe: a keeper's throw, still leaving them)
    let best = null, bd = 9; for (const m of this.men) { if (m.out || m.down > 0 || m.stun > 0 || m.cool > 0 || m.act === 'slide' || m.act === 'eat' || (safe >= 0 && m.side !== safe)) continue; if (m.side === thru && m !== am && (!this.i[m.slot] && !m.keeper || this.lock && m.slot === this.last)) continue; if (m.keeper && (m.side === at || m.act === 'dive' || abs(m.z) < L - 4.5 && !this.o.rush)) continue; const d = hypot(b.x - m.x, b.z - m.z), r = (this.aim === m.slot ? (this.lock ? PASS.REACH : 1.05) : this.i[m.slot] && !m.keeper ? (this.shot ? 0.64 : cut && am.side !== m.side ? 0.34 : 0.9) : (this.aim >= 0 || this.shot) && !m.keeper ? (off && m.side !== this.men[this.last].side ? 0.2 : 0.42) : 0.64) + (m.rad - 0.36) + (m.buf || (b.y > 1.15 && !m.keeper) ? min(0.6, v3(b) * 0.05) : 0); if (d < r && d < bd) { bd = d; best = m; } } if (!best) return; const m = best, v = v3(b), mate = this.last >= 0 && this.men[this.last].side === m.side;
    if (b.y > 2.15 || (kp && this.lock && this.aim === m.slot && b.y >= 1.8)) return;      // (out of a keeper's hands it's this high all the way to anybody near: they let it come down, or they'd head it on)
    // (first time, or with their head: only one they'll be next to when they get to it. It used to go off somebody over a metre away)
    if ((b.y > 1.15 || m.buf) && !m.keeper) { this.meeting(m); if (this.md > KICK.REACH) return; }
    if (b.y > 1.15 && !(m.sig > 0 && m.sk === 'magnet') && !(this.aim === m.slot && b.y < 1.8 && !m.buf && hypot(b.x, this.way(m.side) * L - b.z) > 7)) {      // (a lob that's meant for them, they take on the chest, unless they're near enough to head it in. A magnet brings it down to his feet: he used to head it, pull it back and head it again, ten times in a row)
      if (m.keeper) return; const A = this.way(m.side), d = hypot(b.x, A * L - b.z), I = this.i && this.i[m.slot]; if ((m.buf && m.buf.k === 's') || (!I && d < 9 && this.rnd() < 0.85)) { this.touch(m); this.shoot(m, 0.42, m.buf ? m.buf.x : 0, A, true); } else { this.touch(m); const sec = this.wind(m, 0.1, 0, A); this.send(m, sec, Math.sin(m.face) * 4 + this.bell() * 2, 1.2, A * (4 + this.rnd() * 3), 0, 0, 0, 'header', -1); } this.shot = this.shot && this.shot.by === m.slot ? this.shot : null; return; }
    if (m.buf && m.act !== 'fall') { const q = m.buf; this.touch(m); if (q.k === 's') this.shoot(m, q.h, q.x, q.z); else this.passTo(m, q.x, q.z, q.h, null, q.l, q.q); return; }
    const his = this.lock && this.aim === m.slot, I = this.i[m.slot]; if (!his && !mate && v > 9 + m.dri * 0.09 && this.rnd() < 0.75) { if (this.shot) { this.half_ = { by: this.shot.by, off: m.slot, t: this.t }; this.say('block', { slot: m.slot }); } const e = this.bell() * 1.3, c = Math.cos(e), s = Math.sin(e); [b.vx, b.vz] = [(b.vx * c - b.vz * s) * -0.3, (b.vx * s + b.vz * c) * -0.3]; b.vy = 1 + this.rnd() * 2; m.cool = 0.25; this.touch(m); this.shot = null; this.aim = -1; return; }
    // the first touch: how hard it's come, what their feet are like, and whether there's anybody on them. A good one kills it; a heavy one gets away from them and they're after it again. (A person's pass to a mate never does that, but it slows him)
    const heavy = clamp((v - 5 - m.dri * 0.06) / 9, 0, 1) * 0.6 + (b.y > 0.5 ? 0.15 : 0) + clamp((1.4 - this.space(m)) / 1.4, 0, 1) * 0.12 - m.dri * 0.001; if (!m.keeper && m.act !== 'fall') { if (!his && this.phase === 'play' && this.rnd() < heavy * (m.human ? 0.45 : 0.6)) { const l = hypot(m.vx, m.vz), a = I && (I.mx || I.mz) ? Math.atan2(I.mx, I.mz) : l > 1 ? Math.atan2(m.vx, m.vz) : Math.atan2(b.vx, b.vz), t = a + this.bell() * 0.7, k = l * 0.8 + 1.4 + heavy * 2.6; this.touch(m); b.vx = Math.sin(t) * k; b.vz = Math.cos(t) * k; b.vy = b.y > 0.5 ? 0.5 : 0; m.cool = 0.22; this.shot = null; this.aim = m.slot; this.lock = 0; this.say('heavy', { slot: m.slot }); return; } const k = 1 - 0.45 * clamp(heavy, 0, 1); m.vx *= k; m.vz *= k; }
    if (his) m.safe = max(m.safe, PASS.SAFE); this.touch(m); b.owner = m.slot; m.own = 0; this.tp = 0; m.bt = min(m.bt, 0.08); this.aim = -1; this.shot = null; if (m.keeper) this.do(m, 'hold');
  }
  touch(m) { if (this.last === m.slot) return; this.prev = this.last >= 0 && this.men[this.last].side === m.side ? this.last : -1; this.last = m.slot; }

  // ---- scran over the fence, if it's asked for. (Dogs, the lights going and big heads were here till 2.31.505: the owner, nothing that gets in the way of the game)
  world(dt) {
    if (this.phase === 'play' && !this.ghost && !this.ko) { this.scrT -= dt; }
    if (this.o.scran) { if (!this.scr && this.scrT <= 0) { this.scr = { x: (this.rnd() - 0.5) * 2 * (W - 1.6), z: (this.rnd() - 0.5) * 2 * (L - 4.5), kind: SCRAN[Math.floor(this.rnd() * 3)], t: 0 }; this.say('scran', { ...this.scr }); } const s = this.scr; if (s) { s.t += dt; if (s.t > 0.9 && this.phase === 'play') for (const m of this.men) if (!m.out && !m.keeper && !this.busy(m) && hypot(m.x - s.x, m.z - s.z) < 0.75) { m.sc = s.kind; m.scran = s.kind === 'can' ? 9 : 13; m.stam = min(1, m.stam + 0.35); if (this.ball.owner !== m.slot) this.do(m, 'eat'); this.say('eat', { slot: m.slot, kind: s.kind }); this.scr = null; break; } if (this.scr && s.t > 18) this.scr = null; if (!this.scr) this.scrT = 26 + this.rnd() * 22; } }
  }

  // ---- the shoot-out: best of three each, then sudden death. Each side at the end it always attacks
  toPens() { this.phase = 'pens'; this.pt = 0; for (const m of this.men) { m.out = m.fetch = 0; m.down = 0; m.stun = 0; m.sig = 0; m.slip = 0; m.buf = null; this.do(m, 'run'); } this.scr = null; this.pen = { n: 0, side: this.rnd() < 0.5 ? 0 : 1, score: [0, 0], log: [[], []], state: 'walk', t: 0, res: -1, tk: -1 }; this.say('pens', {}); this.nextPen(); }
  nextPen() { const p = this.pen, side = (p.n + p.side) % 2, k = p.n >> 1; p.at = side; p.tk = side * SIDE + SIDE - 1 - k % SIDE; p.state = 'walk'; p.t = 0; p.res = -1; const A = this.way(side), b = this.ball; b.owner = -1; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; this.go = null; b.x = 0; b.y = R; b.z = A * (L - PEN); this.shot = null; this.calm = 0; for (const m of this.men) { m.tx = (m.role - (SIDE - 1) / 2) * 1.1 * (m.side ? 1 : -1) + (m.side ? 1.2 : -1.2); m.tz = -A * 1.2 - (m.side ? 0.8 : 0) * A; m.hs = m.hp = 0; } const kp = this.men[(1 - side) * SIDE], tk = this.men[p.tk]; kp.tx = 0; kp.tz = A * (L - 0.45); tk.tx = 0; tk.tz = A * (L - PEN - 0.7); this.say('pentake', { slot: p.tk, n: p.n }); }
  pens(dt) {
    const p = this.pen, b = this.ball, side = p.at, A = this.way(side), tk = this.men[p.tk], kp = this.men[(1 - side) * SIDE]; p.t += dt; for (const m of this.men) { this.timers(m, dt); if (m === kp && p.state === 'fly') continue; const dx = m.tx - m.x, dz = m.tz - m.z, d = hypot(dx, dz), v = d > 0.1 ? min(6.8, d * 5) : 0; if (m.act !== 'kick' && m.act !== 'cheer' && m.act !== 'sulk' && m.act !== 'dive') { m.vx = d ? dx / d * v : 0; m.vz = d ? dz / d * v : 0; m.x += m.vx * dt; m.z += m.vz * dt; m.face = v > 0.6 ? Math.atan2(m.vx, m.vz) : Math.atan2(b.x - m.x, b.z - m.z); } }
    if (p.state === 'walk' && (p.t > 1.4 && hypot(tk.x - tk.tx, tk.z - tk.tz) < 0.4 || p.t > 3.5)) { tk.x = tk.tx; tk.z = tk.tz; kp.x = kp.tx; kp.z = kp.tz; p.state = 'aim'; p.t = 0; p.wait = 0.8 + this.rnd() * 0.9; this.say('whistle', { why: 'pen' }); }
    if (p.state === 'aim' && this.go) { this.winding(dt); if (!this.go) { b.owner = -1; p.state = 'fly'; p.t = 0; const K = this.i[kp.slot], lv = this.level[kp.side], real = sign(b.vx || 1), mid = abs(b.vx) < 1.2; const dir = K ? (abs(K.mx) > 0.3 ? sign(K.mx) : 0) : this.rnd() < 0.5 + lv.keep * 0.9 ? (mid ? 0 : real) : this.rnd() < 0.2 ? 0 : -real; if (dir) { this.dive(kp, dir * 1.5, 0.3); kp.vx = dir * 4.4; } const a = this.shot && this.ahead(kp.z); if (a) this.judge(kp, a.x, a.y, kp.z, a.t, this.shot.n, dir); } }
    else if (p.state === 'aim') { const I = this.i[p.tk]; let go = null; if (I) { if (tk.hs > 0 && !I.shoot) go = [tk.hs, I.mx]; tk.hs = I.shoot; if (p.t > 6) go = [0.5, I.mx]; } else if (p.t > p.wait) go = [0.35 + this.rnd() * 0.45, (this.rnd() < 0.5 ? -1 : 1) * (0.5 + this.rnd() * 0.5)];
      if (go) { b.owner = tk.slot; this.shoot(tk, go[0], go[1] || this.bell(), A); if (abs(go[1] || 0) < 0.2) this.go.vx *= 0.5; } }
    if (p.state === 'fly') { this.foresee(dt); kp.x = clamp(kp.x + kp.vx * dt, -GW, GW); if (kp.act === 'dive' && kp.t > 0.4) kp.vx *= 1 - 5 * dt; if (p.res < 0) { if (this.bend > 0) this.bend -= dt; const v = v3(b), n = clamp(Math.ceil(v * dt / 0.07), 1, 9); for (let i = 0; i < n && p.res < 0; i++) { this.fly(dt / n); if (p.res < 0 && this.saves(kp)) p.res = 0; } if (p.res < 0 && (p.t > 2 || b.vz * A < 0)) p.res = 0; }
      if (p.res >= 0 && !this.ghost) { p.state = 'done'; p.t = 0; if (p.res) p.score[side]++; p.log[side].push(p.res); this.do(tk, p.res ? 'cheer' : 'sulk'); if (b.owner >= 0) b.owner = -1; this.say('penres', { slot: p.tk, in: !!p.res, score: [...p.score] }); } }
    if (p.state === 'done') { if (p.res) { const o = this.phase; this.phase = 'goal'; this.fly(dt); this.phase = o; } else { b.vx *= 0.95; b.vz *= 0.95; if (b.y > R) this.fly(0); } if (p.t > 1.5 && !this.ghost) { p.n++; for (const m of [tk, kp]) { this.do(m, 'run'); m.down = 0; } const [a, c] = p.score, na = p.log[0].length, nc = p.log[1].length; let won = -1; if (na <= 3 && nc <= 3) { if (a > c + (3 - nc)) won = 0; else if (c > a + (3 - na)) won = 1; } if (won < 0 && na >= 3 && na === nc && a !== c) won = a > c ? 0 : 1; if (won >= 0) this.over(won); else if (p.n > 40) this.over(p.score[0] >= p.score[1] ? 0 : 1); else this.nextPen(); } }
  }

  // ---- on your own you're whoever's best placed. cur: who you are now (it takes a clear reason to change). The keeper only once he's got it (or it's his goal throw): saving it's his job, and once it's gone you're out on the pitch again
  best(side, cur = -1) {
    const b = this.ball, own = b.owner >= 0 ? this.men[b.owner] : null; if (this.phase === 'pens') return this.pen.at === side ? this.pen.tk : side * SIDE; if (this.phase === 'set' && this.set.side === side) return this.set.tk; if (own && own.side === side) return own.slot; if (!own && this.aim >= 0 && this.men[this.aim].side === side && !this.men[this.aim].keeper) return this.aim;
    let k = -1, t = 1e9; for (const m of this.men) { if (m.side !== side || m.keeper || m.out) continue; const gs = -this.way(side) * L, q = (m.tm || 9) + (abs(m.z - gs) > abs(b.z - gs) + 1 ? 0.5 : 0) - (m.slot === cur ? 0.35 : 0); if (q < t) { t = q; k = m.slot; } } return k < 0 ? side * SIDE + 1 : k;
  }
  // skip what's being waited for (everybody's pressed SKIP on a celebration)
  skip() { if (this.phase === 'goal') this.pt = 1e3; else if (this.phase === 'half') this.pt = 1e3; }
  // a person's stopped playing, or a bot's stood in: nothing else changes. Somebody else in that shirt:
  swap(slot, id) { const m = this.men[slot], c = cardOf(id); if (!m) return; m.id = id; [m.pac, m.sho, m.pas, m.dri, m.def, m.eat] = c.c; m.sk = c.sig[1]; m.sl = c.sig[2]; m.rad = m.eat > 90 ? 0.5 : 0.36; m.sig = 0; }

  // ---- the whole match in under 400 bytes: enough to draw it from, and to carry on from
  snap() {
    const u = new Uint8Array(SNAP), d = new DataView(u.buffer); let p = 0; const b1 = (v) => { d.setUint8(p, clamp(Math.round(v) || 0, 0, 255)); p++; }, s1 = (v) => { d.setInt8(p, clamp(Math.round(v) || 0, -128, 127)); p++; }, s2 = (v) => { d.setInt16(p, clamp(Math.round(v) || 0, -32768, 32767)); p += 2; }, u2 = (v) => { d.setUint16(p, clamp(Math.round(v) || 0, 0, 65535)); p += 2; }, u4 = (v) => { d.setUint32(p, v >>> 0); p += 4; };
    const b = this.ball, s = this.set || { kind: 'kickoff', side: 0, x: 0, z: 0, tk: 0 }, q = this.scr, n = this.pen; b1(1); u4(this.t * 60); u4(this.r); b1(PHASES.indexOf(this.phase)); u2(min(this.pt, 600) * 100); b1(this.half); u2(this.clock * 100); b1(this.added * 10); b1(this.score[0]); b1(this.score[1]); b1((this.goalBy || 0) + (this.first ? 2 : 0) + (this.won === undefined ? 0 : (this.won + 2) * 4)); s1(this.scorer === undefined ? -1 : this.scorer);
    for (const v of [b.x, b.y, b.z]) s2(v * 500); for (const v of [b.vx, b.vy, b.vz]) s2(v * 500); s1(b.wx / 2); s1(b.wy / 2); s1(b.wz / 2); s1(b.owner); s1(this.last); s1(this.prev); s1(this.aim + (this.aim >= 0 ? this.lock * 16 : 0)); s1(this.shot ? this.shot.by : -1); b1((this.shot && this.shot.on ? 1 : 0) + (this.shot && this.shot.rocket ? 2 : 0)); b1(this.calm * 50); b1(SETS.indexOf(s.kind) + (s.hold ? 16 : 0)); b1(s.side + 2 * min(127, Math.round(this.shy * 20))); s2(s.x * 500); s2(s.z * 500); b1(s.tk);
    const pens = this.phase === 'pens' || (n && this.phase === 'full'); const p0 = p; if (!pens) { b1(q ? 1 + SCRAN.indexOf(q.kind) : 0); s2((q ? q.x : 0) * 500); s2((q ? q.z : 0) * 500); b1(q ? q.t * 12 : 0); u2(max(0, this.scrT) * 100); } else {      // (the shoot-out's own, where the scran would be: never both)
    b1(n ? 129 + ['walk', 'aim', 'fly', 'done'].indexOf(n.state) : 128); b1(n ? n.n : 0); b1(n ? n.side : 0); b1(n ? n.score[0] : 0); b1(n ? n.score[1] : 0); b1(n ? n.t * 30 : 0); s1(n ? n.res : -1); u2(n ? n.log[0].slice(-8).reduce((a, v, i) => a | v << i, 0) | n.log[1].slice(-8).reduce((a, v, i) => a | v << i, 0) << 8 : 0); b1(n ? n.log[0].length * 16 + n.log[1].length : 0); } p = p0 + 10;
    for (const m of this.men) { s2(m.x * 500); s2(m.z * 500); s1(m.vx * 10); s1(m.vz * 10); s1(m.face * 40); b1(ACTS.indexOf(m.act)); b1(m.t * 40); b1(m.stam * 255); b1(m.meter * 255); b1(m.out > 0 ? m.out * 4 : m.scran * 15); b1((m.sc ? 1 + SCRAN.indexOf(m.sc) : 0) + (m.out > 0 ? 4 : 0) + (m.fetch ? 8 : 0) + min(3, m.cards) * 16 + (m.dx > 0 ? 64 : 0) + (m.dx < 0 || m.dx === 2 ? 128 : 0)); b1(m.down * 60); b1(m.sig * 25); b1(m.stun * 60); b1((m.slip || 0) * 40); const t = m.st; b1(t.goals); b1(t.shots); b1(t.saves); b1(t.tackles); b1(t.passes); b1(min(15, t.assists) + min(15, t.megs) * 16); b1(min(15, t.fouls) + min(15, t.own) * 16); } b1(this.had + 1 + this.moves * 4); b1(this.hadT * 20); b1(this.tp * 200);
    // (a kick on its way, and a keeper's save: the contract, docs/kickabout.md)
    const g = this.go; b1((g ? 1 + g.foot * 2 + g.act * 8 + (g.held ? 32 : 0) : 0) + (this.left ? 64 : 0)); if (g) { b1(g.by + (g.shot ? 16 : 0) + (g.on ? 32 : 0) + (g.rocket ? 64 : 0) + (g.lob ? 128 : 0)); b1(g.t * 400); b1(g.d + (g.big ? 128 : 0)); s2(g.x * 500); s2(g.z * 500); b1(g.y * 100); s2(g.vx * 500); s2(g.vy * 500); s2(g.vz * 500); s1(g.wx / 2); s1(g.wy / 2); s1(g.wz / 2); } else p += 17;
    const k = this.men[0].sv ? this.men[0] : this.men[K1].sv ? this.men[K1] : null, v = k && k.sv.in > -0.245 ? k.sv : null; b1(v ? 1 + (k.slot ? 2 : 0) + (v.hands === 2 ? 4 : 0) + ENDS.indexOf(v.end) * 8 + (v.id === (this.shot ? this.shot.n : -1) ? 32 : 0) : 0); if (v) { s1(v.in * 100); s1(v.x * 25); b1(v.y * 100); s1((v.z - (v.z < 0 ? -L : L)) * 20); } else p += 4; return u;
  }
  load(u) {
    if (!u || u.length !== SNAP || u[0] !== 1) return false; const d = new DataView(u.buffer, u.byteOffset, u.length); let p = 1; const b1 = () => d.getUint8(p++), s1 = () => d.getInt8(p++), s2 = () => { p += 2; return d.getInt16(p - 2); }, u2 = () => { p += 2; return d.getUint16(p - 2); }, u4 = () => { p += 4; return d.getUint32(p - 4); }, slot = (v) => (v >= 0 && v < MEN ? v : -1);
    this.t = u4() / 60; this.r = u4(); this.phase = PHASES[b1()] || 'play'; this.pt = u2() / 100; this.half = clamp(b1(), 1, 3); this.clock = u2() / 100; this.added = b1() / 10; this.score = [b1(), b1()]; { const f = b1(); this.goalBy = f & 1; this.first = f & 2 ? 1 : 0; this.won = f >> 2 ? (f >> 2) - 2 : undefined; } this.scorer = slot(s1());
    const b = this.ball; b.x = s2() / 500; b.y = s2() / 500; b.z = s2() / 500; b.vx = s2() / 500; b.vy = s2() / 500; b.vz = s2() / 500; b.wx = s1() * 2; b.wy = s1() * 2; b.wz = s1() * 2; { const o = s1(); b.owner = slot(o); } this.last = slot(s1()); this.prev = slot(s1()); { const a = s1(); this.aim = slot(a < 0 ? a : a & 15); this.lock = a > 15 ? min(2, a >> 4) : 0; } { const by = slot(s1()), f = b1(); this.shot = by >= 0 ? { by, n: ++this.shots, on: !!(f & 1), rocket: !!(f & 2) } : null; } this.calm = b1() / 50; { const k = b1(), q = b1(); this.shy = (q >> 1) / 20; this.set = { kind: SETS[k & 15] || 'kickoff', hold: k & 16 ? 1 : 0, side: q & 1, x: s2() / 500, z: s2() / 500, tk: max(0, slot(b1())) }; }
    const p0 = p, pens = this.phase === 'pens' || (this.phase === 'full' && !!(d.getUint8(p) & 128)); if (!pens) { const k = b1(), x = s2() / 500, z = s2() / 500, t = b1() / 12; this.scr = k ? { x, z, kind: SCRAN[k - 1] || 'pie', t } : null; this.scrT = u2() / 100; this.pen = null; } else { this.scr = null; const st = b1() & 127, n = b1(), side = b1() & 1, score = [b1(), b1()], t = b1() / 30, res = s1(), lg = u2(), ln = b1(); if (st) { const at = (n + side) % 2, un = (v, c) => { const k = min(8, c), a = Array(max(0, c - 8)).fill(0); for (let i = 0; i < k; i++) a.push(v >> i & 1); return a; }; this.pen = { n, side, at, tk: at * SIDE + SIDE - 1 - (n >> 1) % SIDE, score, t, res, state: ['walk', 'aim', 'fly', 'done'][st - 1] || 'walk', wait: 1, log: [un(lg & 255, ln >> 4), un(lg >> 8, ln & 15)] }; } else this.pen = null; } p = p0 + 10;
    for (const m of this.men) { m.x = s2() / 500; m.z = s2() / 500; m.vx = s1() / 10; m.vz = s1() / 10; m.face = s1() / 40; m.act = ACTS[b1()] || 'run'; m.t = b1() / 40; m.stam = b1() / 255; m.meter = b1() / 255; { const v = b1(), f = b1(); m.out = f & 4 ? v / 4 : 0; m.scran = f & 4 ? 0 : v / 15; m.sc = f & 3 && m.scran ? SCRAN[(f & 3) - 1] : ''; m.fetch = f & 8 ? 1 : 0; m.cards = f >> 4 & 3; m.dx = (f & 192) === 192 ? 2 : f & 64 ? 1 : f & 128 ? -1 : 0; } m.down = b1() / 60; m.sig = b1() / 25; m.stun = b1() / 60; m.slip = b1() / 40; { const t = m.st; t.goals = b1(); t.shots = b1(); t.saves = b1(); t.tackles = b1(); t.passes = b1(); let f = b1(); t.assists = f & 15; t.megs = f >> 4; f = b1(); t.fouls = f & 15; t.own = f >> 4; } m.cool = max(0, m.cool); } { const k = b1(); this.had = (k & 3) - 1; this.moves = k >> 2; this.hadT = b1() / 20; this.was = -1; this.tp = min(0.99, b1() / 200); }
    { const k = b1(); this.left = k & 64 ? 1 : 0; if (k & 1) { const f = b1(), t = b1() / 400, e = b1(); this.go = { foot: min(2, k >> 1 & 3), act: min(2, k >> 3 & 3), held: !!(k & 32), by: max(0, slot(f & 15)), shot: f & 16, on: f & 32, rocket: f & 64, lob: f & 128, t, d: e & 127, big: e & 128, x: s2() / 500, z: s2() / 500, y: b1() / 100, vx: s2() / 500, vy: s2() / 500, vz: s2() / 500, wx: s1() * 2, wy: s1() * 2, wz: s1() * 2 }; } else { this.go = null; p += 17; } }
    { const k = b1(); this.men[0].sv = this.men[K1].sv = null; if (k) { const m = this.men[k & 2 ? K1 : 0]; m.sv = { in: s1() / 100, x: s1() / 25, y: b1() / 100, z: s1() / 20 - this.way(m.side) * L, hands: k & 4 ? 2 : 1, end: ENDS[k >> 3 & 3] || 'miss', id: k & 32 && this.shot ? this.shot.n : -2 }; } } this.poses();
    if (this.phase === 'pens' && !this.pen) this.phase = 'play'; if (this.phase === 'full' && !this.done) { const mk = this.marks(); this.done = { won: this.won === undefined ? -1 : this.won, score: [...this.score], marks: mk, motm: mk.indexOf(max(...mk)), pens: this.pen ? [...this.pen.score] : null }; } return true;
  }
}
const wet_ = (m) => !!m.o.rain, v3 = (b) => hypot(b.vx, b.vy, b.vz);
export const SNAP = 1 + 4 + 4 + 1 + 2 + 1 + 2 + 1 + 2 + 1 + 1 + 12 + 7 + 1 + 1 + 1 + 4 + 1 + 10 + MEN * (4 + 3 + 10 + 7) + 3 + 2 + 18 + 5;
