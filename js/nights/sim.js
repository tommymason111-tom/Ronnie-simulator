// 5 NIGHTS AT THE OYSTERFLEET: THE RULES (docs/nights.md says where every number came from). No pictures, no sound, no page: it runs in Node (tests/nightsim.test.mjs plays hundreds of nights).
//   new Night({ night: 1..7, levels: [ronnie, lewis, aidan, ben] (night 7), full: true (the computer's length), seed })   step(dt)   then what happened is in .ev (emptied by whoever reads it)
// WHO: 0 RONNIE (the main one), 1 LEWIS (the left), 2 AIDAN O (the right), 3 BEN (the runner), 4 the golden one. SIDES: 0 left, 1 right
export const RON = 0, LEW = 1, AID = 2, BEN = 3, GOLD = 4, WHO = ['ronnie', 'lewis', 'aidan', 'ben'], NAMES = ['RONNIE', 'LEWIS', 'AIDAN O', 'BEN'];
// THE CAMERAS. Where each really looks is in plan.js; who can be on which is here
export const STAGE = 'stage', LOUNGE = 'lounge', BACK = 'back', STAFF = 'staff', BAR = 'bar', FRONT = 'front', GARDEN = 'garden', KITCHEN = 'kitchen', BOOTHS = 'booths', GENTS = 'gents', CELLAR = 'cellar', DOOR = 'door', IN = 'in';
export const CAMS = [STAGE, LOUNGE, CELLAR, BAR, FRONT, STAFF, BACK, KITCHEN, GARDEN, BOOTHS, GENTS];
// (from each place, the two it may be next: evenly)
export const WAYS = {
  [LEW]: { [STAGE]: [LOUNGE, BACK], [LOUNGE]: [BACK, BAR], [BACK]: [LOUNGE, BAR], [BAR]: [STAFF, FRONT], [STAFF]: [BAR, DOOR], [FRONT]: [STAFF, DOOR] },
  [AID]: { [STAGE]: [LOUNGE, LOUNGE], [LOUNGE]: [GARDEN, KITCHEN], [GARDEN]: [KITCHEN, BOOTHS], [KITCHEN]: [GARDEN, BOOTHS], [BOOTHS]: [LOUNGE, GENTS], [GENTS]: [BOOTHS, DOOR] },
};
export const ROAD = [STAGE, LOUNGE, GARDEN, KITCHEN, BOOTHS, GENTS];      // (Ronnie's: always this way)
export const LEVELS = [null, [0, 0, 0, 0], [0, 3, 1, 1], [1, 0, 5, 2], [1, 2, 4, 6], [3, 5, 7, 5], [4, 10, 12, 6]];
const EVERY = [3.02, 4.97, 4.98, 5.01], EXTRA = [0, 0, 0.1 / 6, 0.1 / 5, 0.1 / 4, 0.1 / 3, 0.1 / 3, 0.1 / 3];      // (seconds between rolls; % a second on top, by night)
export const PACE = { phone: { first: 45, hour: 45, power: 535 / 270, roll: 0.72, tune: 10 }, full: { first: 90, hour: 89, power: 1, roll: 1, tune: 20 } };
export const FLIP = 0.3, DASH = 1.7;
const { floor, min, max } = Math;
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export class Night {
  constructor({ night = 1, levels = null, full = false, seed = 1, gold = 1e5 } = {}) {
    this.R = rng(seed); this.night = night; this.P = full ? PACE.full : PACE.phone; this.full = full; this.gold = gold; this.t = 0; this.hour = 0; this.ev = []; this.power = 99; this.over = null;      // (over: null, 'six' or { by, how })
    this.lv = (levels && night === 7 ? levels : LEVELS[min(6, night)]).slice(); if (night === 4 && this.R() < 0.5) this.lv[RON] = 2;
    this.door = [false, false]; this.light = -1; this.jam = [false, false]; this.cam = false; this.camT = 0; this.at = STAGE;      // (light: whose is on; camT: how far up the screen is, 0..1; at: which camera it's on)
    this.pos = [STAGE, STAGE, STAGE, CELLAR]; this.next = EVERY.map(s => s * this.P.roll); this.seen = [false, false];      // (seen: the stab of sound a visit, each door)
    this.wait = -1; this.hold = 0; this.stage = 0; this.goneT = 0; this.dash = -1; this.bangs = 0; this.killT = 0; this.inT = 0; this.goldT = 0; this.golden = ''; this.out = null; this.steps = 0;      // (steps: how many times anybody's been heard to move)
  }
  say(k, o) { this.ev.push({ k, ...o }); }
  get bars() { return this.out ? 0 : 1 + (this.door[0] ? 1 : 0) + (this.door[1] ? 1 : 0) + (this.light >= 0 ? 1 : 0) + (this.cam ? 1 : 0); }
  get length() { return this.P.first + 5 * this.P.hour; }
  get up() { return this.cam && this.camT >= 1; }      // (looking at a camera, not just lifting it)
  at_(who, where) { return this.pos[who] === where; }
  // who's to be seen on a camera: the runner only on his own, or going by
  on(cam) { const L = []; for (let w = 0; w < 3; w++) if (this.pos[w] === cam) L.push(w); if (cam === CELLAR && this.stage < 3) L.push(BEN); if (cam === BAR && this.dash >= 0) L.push(BEN); return L; }
  // who the light would show at this door
  atDoor(s) { const w = s ? AID : LEW; return this.pos[w] === DOOR ? w : -1; }

  // ---------------------------------------------------------------- what you can do. Each says whether it did anything
  setDoor(s, on = !this.door[s]) { if (this.over || this.out) return false; if (this.jam[s]) { this.say('dud', { side: s }); return false; } if (this.cam || this.door[s] === on) return false; this.door[s] = on; this.say('door', { side: s, on }); return true; }
  setLight(s, on = this.light !== s) { if (this.over || this.out) return false; if (this.jam[s]) { this.say('dud', { side: s }); return false; } if (this.cam || (this.light === s) === on) return false; this.light = on ? s : -1; this.say('light', { side: s, on }); if (on && this.atDoor(s) >= 0 && !this.seen[s]) { this.seen[s] = true; this.say('stab', { side: s, who: this.atDoor(s) }); } return true; }
  setCam(on = !this.cam) {
    if (this.over || this.out || this.cam === on) return false; this.cam = on; this.say('cam', { on }); if (on) { this.light = -1; if (this.golden === 'sat') { this.golden = ''; this.say('goldgone', {}); } return true; }
    this.hold = (0.83 + this.R() * 16.67) * this.P.roll; if (this.golden === 'poster') { this.golden = 'sat'; this.goldT = 0; this.say('gold', {}); } for (const w of [LEW, AID]) if (this.pos[w] === IN) { this.get(w, 'down'); break; } return true; }
  look(c) { if (!this.cam || this.over || this.out || this.at === c || !CAMS.includes(c)) return false; this.at = c; this.say('look', { cam: c }); if (this.golden === 'poster') this.golden = ''; this.peek(); return true; }
  // (what looking does: sets the runner off, and once in a very long while the poster's not the poster)
  peek() { if (!this.up) return; if (this.at === BAR && this.stage === 3 && this.dash < 0) this.run(); if (this.at === FRONT && !this.golden && this.pos[LEW] !== FRONT && this.R() < 1 / this.gold) { this.golden = 'poster'; this.say('poster', {}); } }

  // ---------------------------------------------------------------- a bit of the night
  step(dt) {
    if (this.over) return; const P = this.P; this.t += dt; const h = this.t < P.first ? 0 : min(6, 1 + floor((this.t - P.first) / P.hour)); if (h !== this.hour) { this.hour = h; if (h === 6) { this.over = 'six'; this.say('six', {}); return; } this.say('hour', { h }); if (h >= 2 && h <= 4) this.lv[LEW] = min(20, this.lv[LEW] + 1); if (h === 3 || h === 4) { this.lv[AID] = min(20, this.lv[AID] + 1); this.lv[BEN] = min(20, this.lv[BEN] + 1); } }
    if (this.out) { this.dark(dt); return; }
    const was = this.up; this.camT = max(0, min(1, this.camT + (this.cam ? dt : -dt) / FLIP)); if (this.up && !was) { this.say('up', {}); this.peek(); }
    this.power -= dt * (min(4, this.bars) / 9.6 + EXTRA[min(7, this.night)]) * P.power; if (this.power <= 0) { this.cut(); return; }
    if (this.hold > 0 && !this.cam) this.hold -= dt;
    for (let w = 0; w < 4; w++) { this.next[w] -= dt; if (this.next[w] <= 0) { this.next[w] += EVERY[w] * P.roll; if (1 + floor(this.R() * 20) <= this.lv[w]) this.try_(w); if (this.over) return; } }
    if (this.wait >= 0) { this.wait -= dt; if (this.wait <= 0 && !this.cam) { this.wait = -1; this.ronnie(); } else if (this.wait <= 0) this.wait = 0.001; }      // (he's made his mind up: off as soon as nobody's on a camera)
    if (this.stage === 3 && this.dash < 0) { this.goneT += dt; if (this.goneT >= 25 * (this.full ? 1 : 0.72)) this.run(); } else if (this.dash >= 0) { this.dash += dt; if (this.dash >= DASH) this.arrive(); if (this.over) return; }
    // somebody's in with you
    if (this.pos[LEW] === IN || this.pos[AID] === IN) { this.inT += dt; if (this.cam && this.inT >= 30 * (this.full ? 1 : 0.72)) { this.cam = false; this.say('cam', { on: false, pulled: true }); this.get(this.pos[LEW] === IN ? LEW : AID, 'pulled'); return; } }
    if (this.pos[RON] === IN && !this.cam) { this.killT += dt; while (this.killT >= 1) { this.killT -= 1; if (this.R() < 0.25) { this.get(RON, 'office'); return; } } }
    if (this.golden === 'sat') { this.goldT += dt; if (this.goldT > 2.6) this.get(GOLD, 'gold'); }
  }
  move(w, to) { const from = this.pos[w]; this.steps++; this.pos[w] = to; this.say('move', { who: w, from, to }); }
  try_(w) {
    if (w === BEN) { if (this.cam || this.hold > 0 || this.stage >= 3) return; this.stage++; this.say('stage', { n: this.stage }); if (this.stage === 3) { this.goneT = 0; this.dash = -1; } return; }
    if (w === RON) { const p = this.pos[RON]; if (p === IN || this.wait >= 0) return; if (p === STAGE && (this.pos[LEW] === STAGE || this.pos[AID] === STAGE)) return;
      if (p === GENTS) { if (!this.up || this.at === GENTS) return; if (this.door[1] || this.jam[1]) { if (this.door[1] && this.R() < 0.25) { this.move(RON, BOOTHS); this.say('laugh', { near: 0.8 }); } return; } this.pos[RON] = IN; this.killT = 0; this.say('laugh', { near: 1 }); this.say('move', { who: RON, from: GENTS, to: IN }); return; }
      if (this.cam) return; this.wait = max(0, (1000 - 100 * this.lv[RON]) / 60) * this.P.roll; if (!this.wait) { this.wait = -1; this.ronnie(); } return; }
    const p = this.pos[w], s = w === LEW ? 0 : 1; if (p === IN) return;
    if (p === DOOR) { if (this.door[s]) { this.seen[s] = false; this.move(w, w === LEW ? LOUNGE : BOOTHS); this.say('left', { side: s, who: w }); } else { this.pos[w] = IN; this.steps++; this.jam[s] = true; if (this.light === s) this.light = -1; this.inT = 0; this.say('in', { who: w, side: s }); } return; }
    const L = WAYS[w][p], to = L[floor(this.R() * 2)]; this.move(w, to); if (to === DOOR) { this.seen[s] = false; if (this.light === s) { this.seen[s] = true; this.say('stab', { side: s, who: w }); } } }
  ronnie() { const i = ROAD.indexOf(this.pos[RON]); if (i < 0 || i >= ROAD.length - 1) return; this.move(RON, ROAD[i + 1]); this.say('laugh', { near: (i + 1) / 6 }); }
  run() { this.dash = 0; this.say('run', {}); }
  arrive() { this.dash = -1; if (this.door[0]) { const cost = 1 + 5 * this.bangs++; this.power -= cost; this.stage = this.R() < 0.5 ? 0 : 1; this.goneT = 0; this.say('bang', { cost }); this.say('stage', { n: this.stage }); if (this.power <= 0) this.cut(); } else this.get(BEN, 'ran'); }
  cut() { this.power = 0; this.out = { n: 0, t: 0, k: 0 }; if (this.cam) this.say('cam', { on: false }); this.cam = false; this.camT = 0; this.light = -1; this.door = [false, false]; this.say('out', {}); }
  // nothing left: dark, then his face and the tune, then black
  dark(dt) { const o = this.out; o.t += dt; o.k += dt; if (o.n < 2) { const e = this.full ? 5 : 2.5, most = o.n ? this.P.tune : this.P.tune; if (o.k >= e) { o.k -= e; if (this.R() < 0.2 || o.t >= most - 1e-6) { o.n++; o.t = o.k = 0; this.say(o.n === 1 ? 'tune' : 'black', {}); } } } else if (o.k >= 2) { o.k -= 2; if (this.R() < 0.2 || o.t >= 20) this.get(RON, 'dark'); } }
  get(by, how) { if (this.over) return; this.over = { by, how }; this.say('got', { by, how }); }
}
// what the star's for: all four at 20
export const allTwenty = (L) => L.every(x => x === 20);
