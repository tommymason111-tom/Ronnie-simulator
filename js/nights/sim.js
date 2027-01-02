// 5 NIGHTS AT THE OYSTERFLEET: THE RULES, as the second game's (docs/nights.md says where every number came from). No doors: a torch down the pub, a light at each gap, a mask, and Ben's tune to keep wound.
// No pictures, no sound, no page: it runs in Node (tests/nightsim.test.mjs).   new Night({ night: 1..7, levels: [ten, in the order of CAST] (night 7), full: the computer's length, seed })   step(dt)   what happened is in .ev
// THE CAST: the three new ones behind the bar, last year's four in the back room, the spare, the half pint, and Ben in the cellar. body: whose model; old: last year's
export const CAST = [
  { id: 'ronnie', name: 'RONNIE', body: 'ronnie' }, { id: 'aidan', name: 'AIDAN O', body: 'aidan' }, { id: 'lewis', name: 'LEWIS', body: 'lewis' }, { id: 'spare', name: 'THE SPARE', body: 'aidan' }, { id: 'half', name: 'HALF PINT', body: 'ronnie' },
  { id: 'oldron', name: 'OLD RONNIE', body: 'ronnie', old: 1 }, { id: 'oldlew', name: 'OLD LEWIS', body: 'lewis', old: 1 }, { id: 'oldaid', name: 'OLD AIDAN O', body: 'aidan', old: 1 }, { id: 'oldben', name: 'OLD BEN', body: 'ben', old: 1 }, { id: 'ben', name: 'BEN', body: 'ben' }, { id: 'gold', name: '', body: 'ronnie' }];
export const [RON, AID, LEW, SPARE, HALF, ORON, OLEW, OAID, OBEN, BEN, GOLD] = CAST.map((_, i) => i);
// THE CAMERAS, 1 to 12. Where each looks is in plan.js. HALL: straight ahead of you, down the pub (no camera: your torch). GAPL, GAPR: at the gaps, by your elbow (no camera: the lights). IN: in with you
export const BAR = 'bar', GENTS = 'gents', FRONT = 'front', BOOTHS = 'booths', LEFT = 'left', RIGHT = 'right', LOUNGE = 'lounge', BACK = 'back', STAGE = 'stage', GARDEN = 'garden', CELLAR = 'cellar', STAFF = 'staff', HALL = 'hall', GAPL = 'gapl', GAPR = 'gapr', IN = 'in';
export const CAMS = [BAR, GENTS, FRONT, BOOTHS, LEFT, RIGHT, LOUNGE, BACK, STAGE, GARDEN, CELLAR, STAFF];
export const ROADS = { [RON]: [STAGE, GARDEN, HALL], [AID]: [STAGE, FRONT, BOOTHS, GENTS, RIGHT, GAPR], [LEW]: [STAGE, LOUNGE, BOOTHS, BAR, LEFT, GAPL], [SPARE]: [STAFF, GARDEN, LOUNGE, BAR, GENTS, RIGHT, GAPR], [HALF]: [GARDEN, LEFT, GAPL],
  [ORON]: [BACK, LOUNGE, FRONT, HALL], [OLEW]: [BACK, LOUNGE, HALL, BAR, LEFT], [OAID]: [BACK, BOOTHS, GENTS, RIGHT], [OBEN]: [BACK, HALL] };
// how keen each is, by night and the hour it changes:   ron aid lew spare half oron olew oaid oben
export const LEVELS = [null,
  { 0: [0, 0, 0, 0, 0, 0, 0, 0, 0], 1: [0, 2, 2, 0, 0, 0, 0, 0, 0], 2: [2, 3, 2, 0, 0, 0, 0, 0, 0] },
  { 0: [0, 0, 0, 0, 0, 0, 0, 0, 0], 1: [2, 3, 3, 3, 3, 0, 0, 0, 1] },
  { 0: [0, 0, 0, 0, 1, 0, 1, 1, 3], 1: [1, 1, 1, 0, 2, 2, 2, 2, 3] },
  { 0: [0, 0, 0, 5, 3, 0, 1, 1, 7], 2: [0, 1, 1, 5, 3, 3, 4, 4, 7] },
  { 0: [5, 2, 2, 1, 5, 2, 2, 2, 5], 1: [1, 2, 2, 10, 5, 5, 5, 5, 7] },
  { 0: [0, 0, 0, 3, 5, 5, 5, 5, 10], 2: [5, 5, 5, 10, 9, 10, 10, 10, 15] }];
export const TUNE = [0, 40, 40, 60, 80, 100, 120, 120], KEEN = [0, 1, 5, 8, 9, 10, 15, 15], BATTERY = [0, 117, 100, 83, 67, 50, 50, 50];      // (Ben's tune: out of 2000, this much a second; how keen he is once it's stopped; the torch: seconds of being held on)
export const PACE = { phone: 0.64, full: 1 }, HOUR = 70, EVERY = 5, FLIP = 0.3, MASK = 0.28;
// how long you've got to get the mask on when the lights go, how long they look at you
export const REACT = [0, 2.3, 2.0, 1.75, 1.5, 1.3, 1.15, 1.15], STARE = 4.2;
const { floor, min, max } = Math;
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export class Night {
  constructor({ night = 1, levels = null, full = false, seed = 1, gold } = {}) {
    this.R = rng(seed); this.night = min(7, night); this.full = full; this.P = full ? PACE.full : PACE.phone; this.stare = STARE * (full ? 1 : 0.76); this.t = 0; this.hour = 0; this.ev = []; this.over = null; this.set = levels && night === 7 ? levels.slice(0, 9) : null; this.lv = (this.set || LEVELS[min(6, this.night)][0]).slice();
    this.gold = gold ?? [0, 0, 1e3, 1e3, 100, 100, 10, 10][this.night];      // (one in this many, each time the screen comes down)
    this.pos = [STAGE, STAGE, STAGE, STAFF, GARDEN, BACK, BACK, BACK, BACK, CELLAR]; this.next = this.pos.map((_, i) => (EVERY + i * 0.37) * this.P);
    this.cam = false; this.camT = 0; this.at = STAGE; this.mask = false; this.maskT = 0; this.torch = false; this.side = -1; this.winding = false;      // (torch: down the pub, or the light on the camera you're on. side: whose gap's light's on)
    this.batt = this.cell = BATTERY[this.night]; this.tune = 2000; this.ben = 0; this.benT = 0; this.benN = EVERY * this.P; this.flash = 0; this.hallT = 0; this.dead = false;      // (ben: 0 in, 1 lid up, 2 half out, 3 gone; dead: the half pint's in, and the torch won't)
    this.look_ = null; this.queue = []; this.inT = 0; this.golden = ''; this.goldT = 0; this.steps = 0; this.still = [0, 0]; this.ready = 0; this.sure = -1; this.lean = [0, 0];      // (look_: { who, t, ok } somebody's in front of you with the lights going; queue: in, and waiting for the screen to come down)
  }
  say(k, o) { this.ev.push({ k, ...o }); }
  get length() { return HOUR * 6 * this.P; }
  get up() { return this.cam && this.camT >= 1; }
  get on_() { return this.mask && this.maskT >= 1; }
  get power() { return max(0, this.batt / this.cell); }
  get wound() { return max(0, this.tune / 2000); }
  on(c) { const L = []; for (let w = 0; w < 9; w++) if (this.pos[w] === c) L.push(w); if (c === CELLAR && this.ben < 3) L.push(BEN); return L; }
  gap(s) { const w = this.pos.indexOf(s ? GAPR : GAPL); return w; }
  hall() { return this.on(HALL); }

  // ---------------------------------------------------------------- what you can do
  setCam(on = !this.cam) { if (this.over || this.cam === on || (on && (this.mask || this.look_))) return false; this.cam = on; this.torch = false; this.side = -1; this.winding = false; this.say('cam', { on }); if (!on) this.down(); else if (this.golden === 'sat') { this.golden = ''; this.say('goldgone', {}); } return true; }
  setMask(on = !this.mask) { if (this.over || this.mask === on || (on && this.cam)) return false; this.mask = on; this.torch = false; this.side = -1; this.say('mask', { on }); return true; }
  look(c) { if (!this.cam || this.over || this.at === c || !CAMS.includes(c)) return false; this.at = c; this.winding = false; this.torch = false; this.say('look', { cam: c }); return true; }
  // the torch: down the pub, or on the camera you're looking at. It's the time it's on that costs
  setTorch(on) { if (this.over || this.torch === on) return false; if (on && (this.mask || this.look_ || (this.cam && !this.up))) return false; if (on && (this.dead || this.batt <= 0)) { this.say('dud', {}); return false; } this.torch = on; if (on) { this.side = -1; this.say('torch', { on }); if (!this.cam && this.pos[OBEN] === HALL) this.flash += 0.35; if (!this.cam && this.golden === 'hall') this.get(GOLD, 'hall'); } return true; }
  setGap(s, on = this.side !== s) { if (this.over || this.cam || this.look_ || (on && this.mask)) return false; if (on && this.dead) { this.say('dud', { side: s }); return false; } if ((this.side === s) === on) return false; this.side = on ? s : -1; this.torch = false; this.say('light', { side: s, on }); if (on && this.gap(s) >= 0) this.say('stab', { side: s, who: this.gap(s) }); return true; }
  wind(on) { on = on && this.up && this.at === CELLAR && this.ben < 2; if (this.winding === on) return false; this.winding = on; this.say('wind', { on }); return true; }
  // the screen comes down: whoever's in is there
  down() { if (this.night > 1 && !this.golden && !this.look_ && !this.queue.length && this.R() < 1 / this.gold) { this.golden = this.R() < 0.5 && !this.hall().length ? 'hall' : 'sat'; this.goldT = 0; this.say('gold', { at: this.golden }); } if (this.queue.length) this.face(this.queue.shift()); }

  // ---------------------------------------------------------------- a bit of the night
  step(dt) {
    if (this.over) return; const P = this.P; this.t += dt; const h = min(6, floor(this.t / (HOUR * P))); if (h !== this.hour) { this.hour = h; if (h === 6) { this.over = 'six'; this.say('six', {}); return; } this.say('hour', { h }); const L = !this.set && LEVELS[min(6, this.night)][h]; if (L) this.lv = L.slice(); }
    const was = this.up; this.camT = max(0, min(1, this.camT + (this.cam ? dt : -dt) / FLIP)); this.maskT = max(0, min(1, this.maskT + (this.mask ? dt : -dt) / MASK));
    if (this.up && !was) this.say('up', {});
    if (this.torch) { this.batt -= dt / P; if (this.batt <= 0) { this.batt = 0; this.torch = false; this.say('flat', {}); } else if (!this.cam && this.pos[OBEN] === HALL) this.flash += dt / P; }
    // Ben's tune
    if (this.ben < 3) { const was = this.tune; if (this.winding) this.tune = min(2000, max(300, this.tune) + dt * 320 / P); else if (this.night > 1 || this.hour >= 2) this.tune = max(0, this.tune - dt * TUNE[this.night] / P); if (was > 0 && this.tune <= 0) { this.say('stopped', {}); this.benN = EVERY * P; }
      if (this.tune > 0 && this.ben) { if (this.winding) { this.ben = 0; this.say('ben', { n: 0 }); } } else if (this.tune <= 0 && !(this.up && this.at === CELLAR && this.torch)) { this.benN -= dt; if (this.benN <= 0) { this.benN = EVERY * P; if (this.R() * 20 < KEEN[this.night] + 5) { this.ben++; this.say('ben', { n: this.ben }); if (this.ben === 3) this.benT = (6 + this.R() * 14) * P; } } } }
    else { this.benT -= dt; if (this.benT <= 0) { this.get(BEN, 'tune'); return; } }
    // (somebody with their face in yours: the lights going, and have you got it on?)
    if (this.look_) { const L = this.look_; L.t += dt; if (!L.ok && this.on_) L.ok = true; if (!L.ok && L.t > REACT[this.night]) { this.get(L.who, 'late'); return; } if (L.ok && !this.mask && L.t < this.stare) { this.get(L.who, 'off'); return; } if (L.ok && L.t >= this.stare) { this.look_ = null; this.home(L.who); this.say('fooled', { who: L.who }); } return; }
    if (this.golden === 'sat') { this.goldT += dt; if (this.on_) { this.golden = ''; this.say('goldgone', {}); } else if (this.goldT > REACT[this.night] + 1.2) { this.get(GOLD, 'gold'); return; } } else if (this.golden === 'hall') { this.goldT += dt; if (this.goldT > 9 * P || this.cam) { this.golden = ''; this.say('goldgone', {}); } }
    // (in, and you've left the screen up: it's pulled out of your hands in the end)
    if (this.queue.length) { this.inT += dt; if (!this.cam) { this.face(this.queue.shift()); return; } if (this.inT > 17 * P) { this.cam = false; this.torch = this.winding = false; this.say('cam', { on: false, pulled: true }); this.face(this.queue.shift()); return; } }
    // the mask on, and one at a gap: a good look at you, and off
    for (const s of [0, 1]) { const w = this.gap(s); if (w >= 0 && this.on_) { this.still[s] += dt * STARE / this.stare; if (this.still[s] > (w === SPARE ? 4.2 : 2.4) + 0.2 * w) { this.still[s] = 0; this.home(w); this.say('left', { side: s, who: w }); } } else this.still[s] = 0; }
    // old Ben: the mask's nothing to him. The torch in his face till he's had enough, or he runs at you
    if (this.pos[OBEN] === HALL) { this.hallT += dt; if (this.flash >= 0.8 + this.lv[OBEN] * 0.02) { this.home(OBEN); this.say('off', { who: OBEN }); } else if (this.hallT > 50 * P || (this.ready && (this.ready -= dt) <= 0)) { this.get(OBEN, 'ran'); return; } }
    for (let w = 0; w < 9; w++) { this.next[w] -= dt; if (this.next[w] <= 0) { this.next[w] += EVERY * P; if (1 + floor(this.R() * 20) <= this.lv[w]) this.try_(w); if (this.over) return; } }
  }
  // back to where they started, more or less
  home(w) { this.move(w, w === LEW || w === AID || w === RON ? (this.R() < 0.5 ? ROADS[w][1] : ROADS[w][0]) : ROADS[w][0]); if (w === OBEN) this.flash = this.hallT = this.ready = 0; }
  move(w, to) { const from = this.pos[w]; if (from === to) return; this.steps++; this.pos[w] = to; if (to === GAPL) this.lean[0] = 0; if (to === GAPR) this.lean[1] = 0; this.say('move', { who: w, from, to }); if (to === HALL && w === OBEN) this.flash = this.hallT = this.ready = 0; if (this.side >= 0 && to === (this.side ? GAPR : GAPL)) this.say('stab', { side: this.side, who: w }); }
  // room for one at a time
  full_(to, w) { return to === HALL ? this.hall().length > 1 || (w !== OBEN && this.hall().some(q => q !== OBEN)) : [GAPL, GAPR, LEFT, RIGHT].includes(to) && this.pos.includes(to); }
  try_(w) {
    const p = this.pos[w], R = ROADS[w], i = R.indexOf(p); if (p === IN) { if (w === SPARE && !this.cam && this.R() < 0.4) this.get(SPARE, 'hung'); return; }
    // in order: off the bar Aidan O, Lewis, Ronnie; out of the back room old Lewis, old Aidan O, old Ronnie
    if (!this.set) { if (w === LEW && p === STAGE && this.pos[AID] === STAGE && this.lv[AID]) return; if (w === RON && p === STAGE && this.pos[LEW] === STAGE && this.lv[LEW]) return; if (w === OAID && p === BACK && this.pos[OLEW] === BACK && this.lv[OLEW]) return; if (w === ORON && p === BACK && this.pos[OAID] === BACK && this.lv[OAID]) return; }
    if (p === HALL && this.torch && !this.cam && w !== OBEN) return;      // (not while there's a light in their eyes)
    if (w === OBEN && p === HALL) { if (!this.ready) { this.ready = 10; this.say('ready', {}); } return; }      // (he's made his mind up. The next ten seconds' tick, he's coming)
    if (i < R.length - 1) { const to = R[i + 1]; if (!this.full_(to, w)) this.move(w, to); return; }
    if (this.on_ || this.queue.length || this.look_) return;      // (they don't come in on a mask)
    const s = p === GAPR || p === RIGHT ? 1 : 0; if ((p === GAPL || p === GAPR) && !this.lean[s]) { this.lean[s] = 1; this.say('lean', { who: w, side: s }); return; }      // (leaning in, first: a last chance)
    this.pos[w] = IN; this.steps++; this.say('in', { who: w, side: p === HALL ? -1 : s }); if (w === HALF) { this.dead = true; this.torch = false; this.side = -1; this.say('dead', {}); return; } if (w === SPARE) return; this.inT = 0;
    if (w === AID || w === LEW) { this.sure = w; }      // (past the gap without a mask on: no second chance with these two)
    this.queue.push(w); }
  face(w) { if (this.sure === w) { this.get(w, 'down'); return; } this.look_ = { who: w, t: 0, ok: false }; this.torch = false; this.side = -1; this.say('face', { who: w }); }
  get(by, how) { if (this.over) return; this.over = { by, how }; this.say('got', { by, how }); }
}
export const allTwenty = (L) => L.slice(0, 9).every(x => x === 20);
// THE CUSTOM NIGHT'S TEN SET LISTS, as the second game has (its names and who's in each are its own; these are ours on the same plan): what it's called, and how awake each of the nine is, in CAST's order. Each one done puts something on your table (props.js)
export const SETS = [['LAST YEAR\'S LOT', [0, 0, 0, 0, 0, 20, 20, 20, 20]], ['NEW STARTERS', [10, 10, 10, 10, 10, 0, 0, 0, 0]], ['RONNIE TWICE', [20, 0, 0, 0, 5, 20, 0, 0, 0]], ['ODDS AND ENDS', [0, 0, 0, 20, 20, 0, 0, 0, 0]], ['BEN AND THE BITS', [0, 0, 0, 20, 0, 0, 0, 0, 20]], ['GLASSES NIGHT', [0, 20, 0, 20, 0, 0, 0, 20, 0]], ['THE RONNIE SHOW', [20, 0, 0, 0, 10, 10, 0, 0, 20]], ['A QUIET TUESDAY', Array(9).fill(5)], ['A BUSY FRIDAY', Array(9).fill(10)], ['ALL TWENTY', Array(9).fill(20)]];
export const setOf = (L) => SETS.findIndex(s => s[1].every((v, i) => v === L[i]));
