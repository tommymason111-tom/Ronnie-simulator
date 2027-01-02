// KICK ABOUT: THE MODE (docs/fives.md). It picks the sides, gets everybody ready behind the line-up, runs the match (js/fives/sim.js) at a
// steady sixty steps a second whatever the screen does, and passes what happens on to the view (view.js), the page (hud.js), the sounds
// (sound.js) and the narrator (lines.js). In a room js/fives/net.js steps it instead, so everybody's on the same match.
//   ready() (main.js, while the place is being made) then start(g) -> { update(dt), viewCam(), covered, still, dispose() }
import { getJs } from '../getjs.js';
import * as THREE from 'three';
import * as SIM from './sim.js';
import { tick, through, forget } from './net.js';
import { OPTS, CARDS, GOAL, cardOf, overall, SIDE, MEN } from './data.js';
import { makeHud, loadCss, nameOf, COL } from './hud.js';
import * as TK from './teamkit.js';
import { makeTags } from './tags.js';
import { makeSounds } from './sound.js';
import { shout, TIMES } from './shout.js';
import { LINES } from './lines.js';
import { readPad, onPad, rumble, padDir, padMenu } from './pad.js';
import { sfx, audioCtx, initAudio } from '../audio.js';
import { narrator } from '../narrator.js';
import { fetchFives } from '../voices.js';
import { reportGame } from '../stats.js';
import { record as rival, endLine, newGame as newRivals } from '../rivals.js';
import { makePrize } from './prize.js';
import { roomOpts, optNum, setNum, setOpts } from '../roomopts.js';
import { count, flush, newGame, rec, news, sync } from '../progress.js';
import { TROPHIES } from '../trophies.js';
import { SKY, skyOf, SKIES } from '../skyroll.js';
import { BEHIND } from '../ragdoll.js';
import { soonest, isIn } from '../latecomers.js';
import * as OPEN from './opening.js';      // (the TV opening: js/fives/opening.js, docs/kickabout-opening.md)

const { Match, PITCH } = SIM;
// how long each button's held for, in seconds: under TAP it's a tap, its own number's the most there is in it, a shot past `over` goes over the bar. The match's own numbers
// (js/fives/sim.js HOLD), so what the ring on the button shows is what happens
export const HOLD = SIM.HOLD || { TAP: 0.18, pass: 0.8, shoot: 0.72, over: 0.95, tackle: 0.7 };
// who a held PASS would go to now, with these buttons: their slot, or -1 (the match's aimAt; else whoever a tap would find)
const aimAt = (m, slot, I) => { const r = m.aimAt ? m.aimAt(slot, I) : m.mate(m.men[slot], I.mx, I.mz); return typeof r === 'number' ? r : r ? r.slot : -1; };
// a second tap of PASS within TWICE ms of the first makes a through ball of it (THRU: what it's sent as, in seconds held); SWAP: the least there is between one change of who you are and the next
// what it says when you've had the ball off somebody, or they've had it off you (Down: and over they went, or you did). Their name goes in front of the second bit
export const TACKLED = { won: [['NICKED IT!', 'never saw you coming'], ['YOURS!', 'is still looking for it'], ['HAVE THAT!', 'wants it back']], wonDown: [['TIMBER!', 'has gone over'], ['YOURS!', 'needs a minute'], ['HAVE THAT!', 'is having a sit down']],
  lost: [['ROBBED!', 'has had that off you'], ['OI!', 'has nicked it'], ['ROBBED!', 'says ta very much']], lostDown: [['CLATTERED!', 'took the ball and you'], ['FLATTENED!', 'says mind how you go'], ['DOWN YOU GO!', 'has got it now']] };
// (the order the shirts go to people in: the keeper's last)
const PLACES = [...Array.from({ length: SIDE - 1 }, (_, i) => i + 1), 0];
const HOLDS = ['pass', 'shoot', 'tackle'], TWICE = 250, THRU = 0.32, SWAP = 0.6;
const DT = PITCH.DT, ALL = Object.keys(CARDS), KEY = 'rs_fives', { hypot, min, max, abs, random, floor, ceil } = Math, pick = (l) => l[floor(random() * l.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let View = null, Net = null, Cup = null, KitPage = null, standIn = false; const HELD = 12;
export async function ready() {
  const opt = (p) => getJs(p).catch((e) => { console.warn('fives', p, e && e.message); return null; });
  [View, Net, Cup, KitPage] = await Promise.all([opt('fives/view.js'), opt('fives/net.js'), opt('fives/cup.js'), opt('fives/kitpage.js'), loadCss()]); if (!View) { View = await getJs('fives/stub.js'); standIn = true; } return { start };
}
export function start(g) { return new Fives(g); }

// what's kept on this phone: the options and the last sides
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
// the camera on a wide screen: side-on like the telly, or from behind. This phone's own choice, never the room's
const CAM = 'rs_fives_cam', tvOn = () => { try { return localStorage.getItem(CAM) !== 'behind'; } catch (e) { return true; } }, tvSet = (on) => { try { localStorage.setItem(CAM, on ? 'tv' : 'behind'); } catch (e) {} };
const store = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
// (somebody's name goes in among a line of the page's own: plain letters)
const plain = (n) => String(n).slice(0, 12).replace(/[<>&]/g, '');
const N0 = (v, a, b, d) => (Number.isFinite(+v) ? min(b, max(a, +v)) : d);
// (the sky's rolled by whoever's hosting as each match starts, info(), and comes with it: nobody picks it. A wet one's quicker, and people slip: sim.js. An older game's host only says rain and dusk)
const WETS = Object.keys(SKIES).filter(k => /rain|storm/.test(SKIES[k].type)), skyIn = (o) => o.sky !== undefined ? skyOf(o.sky) : o.rain ? (o.dusk ? 'rain' : 'wetnight') : o.dusk === undefined || o.dusk ? 'sunny' : 'night';
const cleanOpts = (o = {}) => ({ mins: [2, 4, 6].includes(+o.mins) ? +o.mins : OPTS.mins, level: floor(N0(o.level, 0, 3, OPTS.level)), scran: o.scran === undefined ? OPTS.scran : !!+o.scran, rush: !!+o.rush, sky: skyIn(o), rain: WETS.includes(skyIn(o)), golden: o.golden === undefined ? OPTS.golden : !!+o.golden });
const okFive = (f) => Array.isArray(f) && f.length === SIDE && f.every(id => typeof id === 'string' && CARDS[id]);
// who goes in goal: big, stubborn and slow
const glove = (id) => { const [p, , , , d, e] = cardOf(id).c; return d * 0.6 + e * 0.5 - p * 0.55; };

// in a room it's the room's own settings that count (js/roomopts.js, the lobby's ROOM OPTIONS): the options screen here shows them and changes them
// how long after a goal its replay comes on: they've piled in, and whoever scored has done their own one (it starts at 2.3 s)
const SEEN = 4.2, GOALT = 7;
const ROOM = { mins: 'fvmin', level: 'fvlev', scran: 'fvscr', rush: 'fvrush', golden: 'fvgold' };

class Fives {
  constructor(g) { fetchFives(); OPEN.ahead();
    this.g = g; const net = g.net; this.room = !!(net && net.connected && Net); this.saved = load(); if (!this.saved.v) { this.saved.v = 1; if (this.saved.o) delete this.saved.o.scran; }      // (off unless you ask for it since 2.31.505: nothing lands in the middle of a match)
    this.o = cleanOpts(this.saved.o); this.char = CARDS[net && net.char] ? net.char : 'ronnie';
    this.state = ''; this.t = 0; this.st = 0; this.acc = 0; this.ev = []; this.me = -1; this.side = 0; this.match = null; this.view = null; this.N = null; this.people = new Map(); this.how = 'shuffle'; this.sel = null; this.turn = -1; this.cup = null; this.goals = []; this.covered = true; this.still = true; this.replay = null; this.capAt = 0; this.queue = []; this.caps = this.draft = this.capWas = null; this.crewN = 0; this.pv = !!this.saved.pv; this.ps = null; this.call = { had: 0, next: 0, look: 0, end: 0, backs: 0, slot: -1 };
    this.cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.3, 1300); this.cam.position.set(0, 8.5, PITCH.L - 2); this.cam.lookAt(0, 0, PITCH.L - 17);
    this.C = { x: 0, y: 0, far: false, sprint: false, last: 0, pass: hold(), shoot: hold(), tackle: hold(), skill: 0, sig: 0, kx: 0, ky: 0, keys: new Set(), cut: 0, twice: 0, tapAt: -1e9, tapBy: -1, tapHad: false, l1: false }; this.I = { mx: 0, mz: 0, sprint: 0, pass: 0, shoot: 0, tackle: 0, skill: 0, sig: 0, lob: 0, thr: 0, cut: 0 }; this.K = { to: -1, next: -1, held: false, t: 0 }; this.swT = 9; this.ph = ''; this.map = new Map(); this.own = -1; this.ownT = 0; this.sw = null;
    document.body.classList.add('fives'); if (g.touch) g.touch.show(false); g.player.rig.visible = false;
    // (nobody's drawn as themselves walking about: the match has its own people)
    this.mk = net ? net.makeAvatar : null; if (net) { net.makeAvatar = null; for (const p of net.players.values()) if (p.avatar && p.avatar.impVis) p.avatar.impVis(false); }
    this.hud = makeHud({ board: () => this.board(), hold: HOLD, down: (k) => this.down(k), up: (k) => this.up(k), cut: (k) => this.cut(k), slide: (v) => this.slide(v), stick: (x, y, f) => { const C = this.C; if (f && !C.far) rumble(0.1, 0.2, 40); C.x = x; C.y = y; C.far = f; }, act: (n, v) => this.act(n, v), swipe: (x, y, ms) => this.swipe(x, y, ms), blip: (go) => { initAudio(); sfx(go ? 'ready' : 'tap', null, 0.4); } });
    this.tags = makeTags(g.scene); this.snd = makeSounds(); this.offs = []; const on = (e, f) => { window.addEventListener(e, f, true); this.offs.push(() => window.removeEventListener(e, f, true)); }; on('keydown', (e) => this.key(e, true)); on('keyup', (e) => this.key(e, false)); on('blur', () => { this.finger = 0; this.letGo(); }); on('visibilitychange', () => { if (document.hidden) { this.letGo(); if (this.N) this.N.rest(); } }); on('resize', () => this.fit()); this.offs.push(onPad((k, d, gone) => this.padKey(k, d, gone))); this.fit();
    this.cols = COL.slice(); this.myKit = TK.mine(); this.theirs = new Map(); this.foe = null; this.K = null; this.kp = null; this.kitAt = 0; TK.sync().then(ch => { if (ch) this.newKit(TK.mine()); });
    this.want = this.pre = null; this.cutT = 0; this.line = Promise.resolve(); BEHIND.rest = this.restFn = (shown, r) => this.rest(r); this.finger = 0; this.fingerT = 0; const now = () => performance.now(), touch = (e) => { this.finger = e.touches.length; this.fingerT = now(); }; for (const k of ['touchstart', 'touchend', 'touchcancel']) on(k, touch); on('pointerdown', () => { this.fingerT = now(); }); on('scroll', () => { this.fingerT = now(); });
    // (in a room the host's sides go round as they're picked, so everybody's phone can get ready for the same ten)
    if (this.room) for (const [k, f] of [['fvP', (q) => this.hint(q)], ['fvO', (q, p) => { if (p && q && this.host) (this.opened || (this.opened = new Map())).set(p.id, +q.id || 0); }], ['fvHi', (q, p) => { if (this.host && !this.N && p) { this.tellSides(p.id); this.tellDraft(p.id); } }], ['fvG', (q) => this.hearGoals(q)], ['fvT', (q, p) => this.hearKit(q, p)], ['fvD', (q) => this.hearDraft(q)], ['fvC', (q, p) => this.theirCap(q, p)], ['fvR', (q) => this.hearReplay(q)], ['fvK', (q, p) => { if (p && this.show && q && q.g === this.show.g) this.skipped(p.id); }]]) { const was = net.on[k]; net.on[k] = f; this.offs.push(() => { if (was) net.on[k] = was; else delete net.on[k]; }); }
    if (this.room && !net.host) this.join(); else { if (this.room) this.roomO(); this.sort(); this.toPick(); }
  }
  get host() { return !this.room || !!this.g.net.host; }
  viewCam() { return this.cam; }
  fit() { this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  go(s) { this.state = s; this.st = 0; }
  keep() { if (this.room) { for (const k in ROOM) setNum(ROOM[k], this.o[k]); setOpts({ fvsid: this.how }); const R = window.ronnieMP; if (this.host) this.g.net.send({ t: 'ropts', o: { ...roomOpts }, lock: R && R.locked ? 1 : 0 }); return; } { const { rain, sky, ...o } = this.o; this.saved.o = o; } store(this.saved); }
  // (this game's sky, js/skyroll.js, and nobody's to pick. A new one for every match after the first, whoever's hosting)
  sky() { if (this.played && (!this.room || this.host)) { this.played = false; if (window.__weather) window.__weather.roll(); } this.o = cleanOpts({ ...this.o, sky: skyOf(SKY.now()) }); return this.o; }
  roomO() { const o = {}; for (const k in ROOM) o[k] = optNum(ROOM[k]); this.o = cleanOpts(o); this.how = roomOpts.fvsid; }

  // ---------------------------------------------------------------- the sides
  folk() { const n = this.g.net; return this.room ? [n.id, ...n.players.keys()].filter(Boolean) : []; }
  charOf(pid) { const n = this.g.net, c = pid === n.id ? n.char : (n.players.get(pid) || {}).char; return CARDS[c] ? c : 'ronnie'; }
  nickOf(pid) { const n = this.g.net; return String((pid === n.id ? n.name : (n.players.get(pid) || {}).name) || 'PLAYER').slice(0, 12).replace(/[<>&]/g, '').toUpperCase() || 'PLAYER'; }
  // everybody dealt out: two sides as even as they come. In a room the people first, a side each in turn, then the squad
  sort() {
    this.turn = -1; this.sel = null; this.caps = null; this.foe = null; const crew = this.folk(), sh = new Array(MEN).fill(null); let best = null, bd = 1e9;
    if (crew.length) { const q = crew.length > MEN ? [...this.queue.filter(p => crew.includes(p)), ...shuffle(crew.filter(p => !this.queue.includes(p)))] : shuffle(crew), S = PLACES.flatMap(i => [i, i + SIDE]), f = random() < 0.5 ? SIDE : 0; q.slice(0, MEN).forEach((p, i) => { sh[(S[i] + f) % MEN] = p; }); }
    const fixed = sh.map(p => p ? this.charOf(p) : null); if (!crew.length) fixed[1 + floor(random() * (SIDE - 1))] = this.char; const taken = new Set(fixed.filter(Boolean)), free = ALL.filter(id => !taken.has(id)), pool = soonest(free).slice(0, max(free.filter(isIn).length, MEN - fixed.filter(Boolean).length));      // (whoever's model is here, or will be first: js/latecomers.js)
    for (let k = 0; k < 24; k++) { const L = shuffle(pool), s = fixed.map(id => id || L.pop() || pick(ALL)), a = [s.slice(0, SIDE), s.slice(SIDE)]; for (const i of [0, 1]) if (!sh[i * SIDE]) { let b = 0; a[i].forEach((id, j) => { if (!sh[i * SIDE + j] && !(id === this.char && !this.room) && (b === 0 && a[i][0] === this.char && !this.room || glove(id) > glove(a[i][b]))) b = j; }); [a[i][0], a[i][b]] = [a[i][b], a[i][0]]; } const d = abs(a[0].reduce((x, id) => x + overall(id), 0) - a[1].reduce((x, id) => x + overall(id), 0)); if (d < bd) { bd = d; best = a; if (d < 4) break; } }
    this.sides = best; this.shirts = sh; this.card = this.char; }
  // who's on the fence: { id, p }. With captains picking, the people in the room (p: theirs) till they've all got a shirt, then the squad
  pool() { const s = new Set([...this.sides[0], ...this.sides[1]].filter(Boolean)); if (this.caps && this.turn >= 0) { const L = this.folk().filter(p => !this.shirts.includes(p)); if (L.length) return L.slice(0, 16).map(p => ({ id: this.charOf(p), p })); } return ALL.filter(id => !s.has(id)).sort((a, b) => overall(b) - overall(a)).map(id => ({ id, p: null })); }
  bench() { return this.pool().map(x => x.id); }
  // PICK in a room: two captains, the host and somebody else, a pick each in turn, everybody watching. The host's phone has it all (fvD: how it stands); the
  // other captain says who they want (fvC). Fifteen seconds without a word, or gone home, and the computer picks for them
  captains(who) { const n = this.g.net, F = this.folk().filter(p => p !== n.id), G = F.filter(p => p !== this.capWas); this.caps = [n.id, who || pick(G.length ? G : F) || null]; this.capWas = this.caps[1]; this.sides = [new Array(SIDE).fill(null), new Array(SIDE).fill(null)]; this.shirts = new Array(MEN).fill(null); this.sel = null; this.caps.forEach((p, s) => { if (p) { this.sides[s][1] = this.charOf(p); this.shirts[s * SIDE + 1] = p; } }); this.card = this.char; this.go2(1); }
  go2(t) { this.turn = t; if (t === 1) this.pickAt = this.t + (this.caps && this.caps[1] ? 15 : 0.55); }
  // (the host's: how the sides stand, picked in turn or not, who's where in them and all: every time they change, and for whoever comes in)
  tellDraft(to) { this.sky(); this.g.net.send({ t: 'fvD', to, s: [...this.sides[0], ...this.sides[1]].map(id => id || ''), sh: this.shirts.map(p => p || ''), b: this.pool().map(x => [x.id, x.p || '']), n: this.turn, c: (this.caps && this.caps[1]) || '', kt: this.kits().k.map(TK.pack), kb: this.kits().by }); }
  theirCap(q, p) { if (!this.host || this.state !== 'pick' || !this.caps || this.turn !== 1 || !p || p.id !== this.caps[1] || !q || !Number.isInteger(q.i)) return; const x = this.pool()[q.i]; if (!x || x.id !== q.id) return; this.take(1, x.id, x.p); this.draw(); }
  // (everybody else's phone: how the picking stands)
  hearDraft(q) {
    const n = this.g.net, S = (v) => typeof v === 'string' && v.length < 65; if (this.host || !q || (n.hostId && q.f !== n.hostId) || (this.state !== 'wait' && this.state !== 'full')) return; if (q.off) { if (this.draft) { this.draft = null; this.waiting('Nearly there'); } return; }
    if (![q.s, q.sh].every(a => Array.isArray(a) && a.length === MEN && a.every(S)) || !q.s.every(id => !id || CARDS[id]) || !Array.isArray(q.b) || q.b.length > 16 || !q.b.every(x => Array.isArray(x) && S(x[0]) && CARDS[x[0]] && S(x[1])) || ![-1, 0, 1].includes(q.n) || !S(q.c)) return;
    const was = this.draft; this.draft = q; this.heard(); if (!was || was.n !== q.n) this.sel = null; if (!was) { this.card = this.char; this.ps = null; } if (q.n === 1 && q.c === n.id && (!was || was.n !== 1)) { sfx('pickup', null, 0.5); buzz(30); } this.aim(q.s.map(id => id || null)); this.drawDraft(); }
  // (which five are on the pitch: whoever's been asked for, or your own side)
  get onPitch() { const m = this.draft ? this.draft.sh.indexOf(this.g.net.id) : this.room ? this.shirts.indexOf(this.g.net.id) : 0; return this.ps === null ? (m >= SIDE ? 1 : 0) : this.ps; }
  look(n) { if (n === 'view') { this.pv = !this.pv; this.saved.pv = this.pv ? 1 : 0; store(this.saved); } else this.ps = 1 - this.onPitch; if (this.draft && !this.host) this.drawDraft(); else this.draw(true); }
  drawDraft() { if (this.kitUp) return; const D = this.draft, n = this.g.net, mine = D.n === 1 && D.c === n.id, nm = (p) => p ? this.nickOf(p) : null, s = D.s.map(id => id || null); this.K = this.safeKits(D.kt); this.team(this.K); this.hud.pick({ pv: this.pv, ps: this.onPitch, kit: this.shownKit(), subs: [0, 1].map(k => this.whoseKit(D.kb && typeof D.kb[k] === 'string' ? plain(D.kb[k]) : '')), sides: [s.slice(0, SIDE), s.slice(SIDE)], bench: D.b.map(x => x[0]), bwho: D.b.map(x => nm(x[1])), sel: this.sel, off: !mine, card: this.card, how: 'pick', turn: D.n, room: true, guest: true, who: D.sh.map(nm), me: D.sh.indexOf(n.id), titles: this.K.map(TK.nameOfKit), canKeep: false, note: mine ? 'YOUR PICK: TAP A CARD, TAP IT AGAIN TO HAVE THEM' : D.n < 0 ? `${nm(n.hostId) || 'THE HOST'}'S SORTING THE SIDES` : `${nm(D.n ? D.c : n.hostId) || 'THE COMPUTER'}'S PICK`, ready: false, go: 'THE HOST KICKS OFF', cup: false }); }
  capTap(n, v) { const D = this.draft; if (n === 'back' || n === 'leave') { this.g.leave(); return; } if (n === 'view' || n === 'flip') { this.look(n); return; } const id = n === 'bench' ? (D.b[v] || [])[0] : n === 'slot' ? D.s[v] : ''; if (!id) return; this.card = id; if (n === 'bench' && D.n === 1 && D.c === this.g.net.id) { if (this.sel === 'b' + v) { this.sel = null; this.g.net.send({ t: 'fvC', to: this.g.net.hostId, i: v, id }); } else this.sel = 'b' + v; } this.drawDraft(); }
  names() { return (this.K || this.kits().k).map(TK.nameOfKit); }

  // ---------------------------------------------------------------- the kits (js/fives/teamkit.js the facts, kit.js the shirts, kitpage.js the page you make yours on)
  // On your own: yours, and one of the daft ones for the computer (the Cup's sides have their own). In a room each side wears the kit of whoever's first on its list and has made one, so
  // everybody can see whose it is and the host can change it by swapping people about; nobody has: the bibs' orange and blue; nobody on it at all: a daft one. Everybody's phone
  // tells the host theirs (fvT), and the host's word on the two goes out with the match (info.kits), so an older game just has the bibs. Two that are too alike: the second side changes
  kits() {
    const lot = this.myKit || { ...TK.BIBS[0], n: 'YOUR LOT' }, foe = () => this.foe || (this.foe = TK.copy(pick(TK.READY.filter(k => !this.myKit || k.n !== this.myKit.n)))), by = ['', '']; let k;
    if (!this.room) k = [lot, (this.cup && this.tie && TK.CUPKITS[this.tie.side.n]) || foe()];
    else k = [0, 1].map(s => { const on = this.shirts.slice(s * SIDE, s * SIDE + SIDE).filter(Boolean), of = (p) => (p === this.g.net.id ? this.myKit : this.theirs.get(p)), p = on.find(of); if (p) by[s] = this.nickOf(p); return p ? of(p) : on.length ? TK.BIBS[s] : foe(); });
    return { ...TK.settle(...k), by }; }
  // (what the room's host says they are, made safe; an older one doesn't)
  safeKits(v) { const [a, b] = Array.isArray(v) ? v : []; return TK.settle(TK.unpack(a) || TK.BIBS[0], TK.unpack(b) || TK.BIBS[1]).k; }
  whoseKit(n) { return n ? n + '\'S KIT' : ''; }
  shownKit() { return this.myKit || { ...TK.BIBS[0], n: 'YOUR LOT' }; }
  // the page and everything else that's in a side's colour. (cols: the one list, changed where it is: the view's confetti has it too)
  team(k) { const c = TK.brights(...k); this.cols[0] = c[0]; this.cols[1] = c[1]; this.hud.team(k, this.cols); }
  backs() { const n = this.info_ && this.info_.names; return this.match.men.map((m, i) => (n && n[i]) || nameOf(m.id)); }
  shirtsOn() { if (this.view && this.view.kitted) this.view.kitted(this.K, this.backs()); }
  tellKit() { const n = this.g.net; if (this.room && !n.host && this.myKit) n.send({ t: 'fvT', to: n.hostId, k: TK.pack(this.myKit) }); }
  // (the host's phone is up and listening: one that got here before it had told nobody. Once for each host)
  heard() { const id = this.g.net.hostId; if (this.toldTo === id) return; this.toldTo = id; this.tellKit(); }
  // (the host's: somebody's made theirs, or changed it. It's for the next match; the sides are drawn again in a moment, once however many come)
  hearKit(q, p) { if (!this.host || !p || !q) return; const k = TK.unpack(q.k); if (!k || JSON.stringify(k) === JSON.stringify(this.theirs.get(p.id))) return; this.theirs.set(p.id, k); if (this.theirs.size > 40) for (const id of this.theirs.keys()) if (!this.g.net.players.has(id)) this.theirs.delete(id); if (this.state === 'pick' && !this.kitAt) this.kitAt = this.t + 0.3; }
  newKit(k) { this.myKit = k; this.tellKit(); if (this.state === 'pick' && !this.kitUp) this.draw(); }
  // the page: over the sides, or whatever a guest's waiting on. It's kept as it's changed, so the match starting under it loses nothing
  get kitUp() { return this.hud.scr === 'kit'; }
  toKit() { if (!KitPage || this.kitUp || !['pick', 'wait', 'full'].includes(this.state)) return; if (!this.kp) this.kp = KitPage.makeKitPage({ hud: this.hud, scene: this.g.scene, renderer: this.g.renderer, room: this.room, char: this.char, name: this.room ? this.nickOf(this.g.net.id) : nameOf(this.char),
      person: () => { this.making = true; try { return this.person(this.char); } finally { this.making = false; } }, changed: (k) => { TK.keep(k); this.myKit = k; } }); this.kp.open(this.shownKit()); }
  kitDone() { this.kp.shut(); this.hud.hide(); this.newKit(this.myKit); TK.sync(); if (this.state === 'pick') return; if (this.draft) this.drawDraft(); else if (this.state === 'wait') this.waiting(); else if (this.state === 'full') this.hud.full(this.fullWas()); }
  noKit() { const p = this.kp; this.kp = null; if (p) try { p.dispose(); } catch (e) { console.warn('fives kit', e); } }
  waiting(sub = `${String(this.g.net.hostName || 'The host').slice(0, 20)} has the kits`) { if (!this.kitUp) this.hud.wait('THE SIDES ARE BEING PICKED', sub, KitPage && this.shownKit()); }
  whoNames() { return this.room ? this.shirts.map(p => p ? this.nickOf(p) : null) : null; }
  toPick() { if (this.N) { this.N.dispose(); this.N = null; } this.go('pick'); this.covered = true; this.hud.mode(''); if (this.room && this.how === 'pick') this.captains(); this.draw(); }
  tellSides(to) { this.tellAt = 0; this.g.net.send({ t: 'fvP', to, s: [...this.sides[0], ...this.sides[1]] }); }
  hint(q) { const n = this.g.net, s = q && q.s; if (this.host || (n.hostId && q.f !== n.hostId) || !Array.isArray(s) || s.length !== 10 || !s.every(id => typeof id === 'string' && CARDS[id])) return; this.heard(); if (this.state === 'wait' || this.state === 'full') this.aim(s); }
  // (somebody's in or out while the sides are up: a bot's shirt for them, or their shirt to a bot)
  crew() { const F = this.folk(), sh = this.shirts; let ch = false; sh.forEach((p, i) => { if (p && !F.includes(p)) { sh[i] = null; ch = true; } });
    if (this.caps && this.turn >= 0) { if (this.caps[1] && !F.includes(this.caps[1])) { this.caps[1] = null; this.go2(this.turn); } if (ch || F.length !== this.crewN) this.draw(); this.crewN = F.length; return; }
    for (const p of F) if (!sh.includes(p)) { const n = [0, 1].map(s => sh.slice(s * SIDE, s * SIDE + SIDE).filter(Boolean).length), a = n[0] <= n[1] ? 0 : SIDE, k = [...PLACES.map(i => a + i), ...PLACES.map(i => SIDE - a + i)].find(i => !sh[i]); if (k === undefined) break; const c = this.charOf(p), all = [...this.sides[0], ...this.sides[1]], w = all.findIndex((id, i) => id === c && !sh[i]); if (w >= 0) this.sides[w < SIDE ? 0 : 1][w % SIDE] = all[k]; this.sides[k < SIDE ? 0 : 1][k % SIDE] = c; sh[k] = p; ch = true; } if (ch) this.draw(); }
  // (quiet: only how it's looked at has changed, so there's nothing to tell the room)
  draw(quiet) { this.sky(); this.aim([...this.sides[0], ...this.sides[1]]); if (this.room && this.want.need.every(Boolean)) this.tellAt = this.t + 0.4; const full = [...this.sides[0], ...this.sides[1]].every(Boolean), t = this.turn, Q = this.kits(); this.kitAt = 0; this.K = null; this.team(Q.k); if (!this.kitUp && this.hud.scr !== 'opts') this.hud.pick({ pv: this.pv, ps: this.onPitch, kit: this.shownKit(), subs: this.room ? Q.by.map(n => this.whoseKit(n)) : this.cup ? null : ['YOUR SIX', 'THEIR SIX'], sides: this.sides, bench: this.bench(), sel: this.sel, card: this.card, how: this.how, turn: t, room: this.room, guest: false, who: this.whoNames(), me: this.room ? this.shirts.indexOf(this.g.net.id) : -1, titles: this.cup ? ['YOUR SIX FOR THE CUP', 'ON THE BENCH'] : Q.k.map(TK.nameOfKit), canKeep: this.room || (okFive((this.saved.sides || [])[0]) && okFive(this.saved.sides[1])),
    note: t === 0 ? 'YOUR PICK: TAP A CARD, TAP IT AGAIN TO HAVE THEM' : t === 1 ? (this.caps && this.caps[1] ? `${this.nickOf(this.caps[1])}'S PICKING…` : 'THEY\'RE PICKING…') : this.sel != null ? 'NOW TAP WHO TO SWAP THEM WITH' : this.pv ? 'DRAG SOMEBODY TO MOVE THEM, OR TAP TWO' : 'ON THE FENCE: TAP TWO TO SWAP THEM', ready: full, go: full ? 'KICK OFF' : `${[...this.sides[0], ...this.sides[1]].filter(Boolean).length} OF ${MEN}`, cup: !this.room && !!Cup, bwho: this.caps ? this.pool().map(x => x.p ? this.nickOf(x.p) : null) : null }); if (this.room && !quiet && this.state === 'pick') this.tellDraft(); }
  // a card tapped: on its own it's looked at, two in a row swap places. Picking in turn, the second tap has them
  tap(at) {
    const get = (k) => (typeof k === 'number' ? this.sides[k < SIDE ? 0 : 1][k % SIDE] : this.bench()[+k.slice(1)]); const id = get(at); if (id) this.card = id;
    if (this.turn === 0) { if (typeof at === 'string' && this.sel === at && id) { this.sel = null; const x = this.pool()[+at.slice(1)]; this.take(0, id, x && x.p); } else this.sel = typeof at === 'string' ? at : null; this.draw(); return; } if (this.turn === 1) return;
    if (this.sel == null || this.sel === at || (typeof this.sel === 'string' && typeof at === 'string')) { this.sel = this.sel === at ? null : at; this.draw(); return; }
    const a = this.sel, b = at, ia = get(a), ib = get(b), pid = (k) => (typeof k === 'number' ? this.shirts[k] : null), pa = pid(a), pb = pid(b); this.sel = null; if ((typeof a === 'string' && pb) || (typeof b === 'string' && pa)) { this.draw(); return; }      // (a person's shirt isn't given to the bench)
    const put = (k, v, p) => { if (typeof k === 'number') { this.sides[k < SIDE ? 0 : 1][k % SIDE] = v; this.shirts[k] = p; } }; put(a, ib, pb); put(b, ia, pa); sfx('pickup', null, 0.4); this.draw(); }
  // somebody dragged on to somebody else, or on to where they'd rather be (js/fives/pitch.js): the same as the two of them tapped. from, to: 'slot:3', 'bench:2'
  move(v) { const [a, b] = String(v).split('>').map(k => { const m = /^(slot|bench):(\d+)$/.exec(k); return m ? (m[1] === 'slot' ? +m[2] : 'b' + m[2]) : null; }); if (a == null || b == null || a === b || this.turn >= 0 || (typeof a === 'string' && typeof b === 'string')) return; this.sel = a; this.tap(b); }
  take(s, id, p = null) { const f = this.sides[s], i = PLACES.find(k => !f[k]); if (i === undefined) return; f[i] = id; this.shirts[s * SIDE + i] = p; sfx(s ? 'toggle' : 'pickup', null, 0.5); const n = this.sides.map(x => x.filter(Boolean).length);
    if (n[0] + n[1] >= MEN) { this.turn = -1; this.sides.forEach((S, k) => { const H = this.shirts, o = k * SIDE; let b = -1; S.forEach((q, j) => { if (!H[o + j] && (b < 0 || glove(q) > glove(S[b]))) b = j; }); if (b > 0) { [S[0], S[b]] = [S[b], S[0]]; [H[o], H[o + b]] = [H[o + b], H[o]]; } }); }      // (the best hands of whoever isn't a person go in goal)
    else this.go2(this.caps ? (n[1 - s] < SIDE ? 1 - s : s) : n[1] < n[0] ? 1 : 0); }
  theirPick() { const B = this.pool(), x = B[min(B.length - 1, floor(random() * random() * 5))]; if (x) this.take(1, x.id, x.p); this.draw(); }
  act(n, v) {
    if (n === 'kit') { this.toKit(); return; } if (this.kitUp) { if (n === 'kdone') this.kitDone(); else this.kp.act(n, v); return; }
    if (this.draft && !this.host) { this.capTap(n, +v); return; }
    if (n === 'slot') this.tap(+v); else if (n === 'bench') this.tap('b' + v); else if (n === 'view') this.look(n); else if (n === 'flip') this.look(n); else if (n === 'move') this.move(v);
    else if (n === 'how') { this.how = v; if (this.room) this.keep(); if (v === 'shuffle') this.sort(); else if (this.room && v === 'pick') this.captains(); else if (this.room) { this.sel = null; this.turn = -1; this.caps = null; } else if (v === 'keep' && this.saved.sides) { this.sides = this.saved.sides.map(s => s.slice()); this.shirts = new Array(MEN).fill(null); this.turn = -1; this.sel = null; } else if (v === 'pick') { this.sides = [new Array(SIDE).fill(null), new Array(SIDE).fill(null)]; this.shirts = new Array(MEN).fill(null); this.sel = null; this.turn = random() < 0.5 ? 0 : 1; this.pickAt = this.t + 0.8; } this.draw(); }
    else if (n === 'options') this.hud.options(this.o, !this.room, tvOn()); else if (n === 'opt') { const [k, x] = String(v).split('='); if (k === 'tv') { tvSet(x === '1'); if (this.view) this.view.tv = tvOn(); this.hud.options(this.o, !this.room, tvOn()); return; } this.o = cleanOpts({ ...this.o, [k]: +x }); this.keep(); this.hud.options(this.o, !this.room, tvOn()); }
    else if (n === 'done') { this.hud.hide(); this.draw(); } else if (n === 'back' || n === 'leave') this.g.leave();
    else if (n === 'kick') { if (!this.cup && !this.room) { this.saved.sides = this.sides.map(s => s.slice()); this.keep(); } this.begin(); } else if (n === 'start') { if (this.state === 'line') this.kickOff(); } else if (n === 'second') { this.match.skip(); this.toPlay(); }
    // (in a room: SHUFFLE, new sides each time; KEEP, the same; PICK, back to the sides first)
    else if (n === 'again') { if (this.host) { if (this.room && this.how === 'pick') { this.endMatch(); this.toPick(); return; } if (this.how === 'shuffle' && !this.cup && this.room) this.sort(); this.begin(); } } else if (n === 'sides') { this.endMatch(); this.cup = null; this.toPick(); }
    else if (n === 'cup') this.toCup(); else if (n === 'cupback') { this.cup = null; this.tie = null; this.toPick(); } else if (n === 'cupgo') { this.tie = Cup.myTie(this.cup); if (this.tie) { this.sides = [this.cup.sides[0].five.slice(), this.tie.side.five.slice()]; this.shirts = new Array(MEN).fill(null); this.begin(); } } else if (n === 'cupnew') { this.cup = Cup.newCup(this.saved.five && okFive(this.saved.five) ? this.saved.five : this.sides[0], 'YOUR LOT', floor(random() * 1e9)); Cup.save(this.cup); this.toCup(); } }

  // ---------------------------------------------------------------- THE RONNIE CUP
  toCup() {
    if (!this.cup) this.cup = Cup.load(); if (!this.cup) { const five = okFive(this.sides[0]) ? this.sides[0].slice() : null; if (!five) return; this.saved.five = five; this.keep(); this.cup = Cup.newCup(five, 'YOUR LOT', floor(random() * 1e9)); Cup.save(this.cup); }
    this.endMatch(); this.want = null; { const T = Cup.myTie(this.cup); if (T) this.aim([...this.cup.sides[0].five, ...T.side.five]); } this.go('cup'); this.covered = true; this.hud.mode(''); const c = this.cup, lot = this.myKit ? TK.nameOfKit(this.myKit) : 'YOUR LOT', n = (i) => (i == null ? '' : i ? c.sides[i].n : lot), kt = (i) => (i == null ? null : i ? TK.CUPKITS[c.sides[i].n] || null : this.shownKit()), R = [4, 2, 1].map((k, r) => Array.from({ length: k }, (_, i) => { const D = c.draw[r], a = D ? D[i * 2] : null, b = D ? D[i * 2 + 1] : null, q = c.res[r] && c.res[r][i], w = q ? ((q.k ? q.k[0] > q.k[1] : q.g > q.h) ? 0 : 1) : -1; return { a: n(a), b: n(b), ka: kt(a), kb: kt(b), sa: q ? q.g + (q.k ? ` (${q.k[0]})` : '') : null, sb: q ? q.h + (q.k ? ` (${q.k[1]})` : '') : null, mine: a === 0 || b === 0, next: !q && !c.over && (a === 0 || b === 0), w }; })), t = Cup.myTie(c);
    this.hud.cup({ rounds: R, over: c.over, next: t ? { name: t.name, names: [lot, t.side.n], kits: [this.shownKit(), TK.CUPKITS[t.side.n] || TK.BIBS[1]] } : null, line: c.over > 0 ? 'YOU\'VE WON THE RONNIE CUP! It holds four pints. It\'s been checked.' : c.over < 0 ? `You're out. ${n(c.winner)} went on to win it.` : `${t.name}: ${lot} v ${t.side.n}`, btns: c.over ? [['cupback', 'BACK TO THE ASTRO'], ['cupnew', 'ANOTHER CUP', 'go']] : [['cupnew', 'START AGAIN'], ['cupgo', 'PLAY IT', 'go']] }); if (c.over > 0) this.snd.play('cheer'); }

  // ---------------------------------------------------------------- a match: made, everybody readied behind the line-up, then off
  info() { const o = { ...this.sky() }, Q = this.kits(), K = this.room ? {} : { K: Q.k }; if (this.cup && this.tie) o.level = this.tie.level; return { id: floor(random() * 1e9), seed: floor(random() * 4e9), sides: this.sides.map(s => s.slice()), opts: o, names: this.whoNames(), cup: this.cup && this.tie ? this.tie.name : '', kits: Q.k.map(TK.pack), away: Q.changed ? 1 : 0, brief: OPEN.short() ? 1 : 0, ...K }; }
  begin(info = this.info()) {
    this.endMatch(); OPEN.ahead(this); this.caps = this.draft = null; this.info_ = info; this.noKit(); this.K = info.K || this.safeKits(info.kits); this.team(this.K); const o = info.opts; this.sides = info.sides; this.match = new Match({ seed: info.seed, sides: info.sides, opts: { ...o, levels: [max(1, o.level), o.level], goalT: GOALT } });
    if (this.room && this.host) { if (this.N) this.N.dispose(); this.N = this.net(this.shirts, info); } else if (this.N) { this.N.m = this.match; this.N.info = info; this.match.ghost = !this.host; }      // (info: if they're the host by and by, it's what they tell a latecomer)
    this.me = this.room ? this.N.me : this.match.best(0, -1); this.side = this.me >= SIDE ? 1 : 0; this.goals = []; this.goldAt = 0; this.lifting = false; this.push = 0; this.clapOn = false; this.st0 = 0; this.acc = 0; this.done = null; this.warned = false; this.first = true; newRivals(); this.half = 1; this.letGo();
    this.go('line'); this.covered = true; const nm = this.names(); this.hud.mode(''); this.hud.names(nm[0], nm[1]); this.hud.score(0, 0); this.hud.clock(this.match.len, '1ST'); this.hud.pens(null); this.tags.names(this.backs(), this.cols, -1);
    this.hud.lineup({ title: info.cup || (info.opts.rain ? 'A WET ONE' : /night|sunset/.test(info.opts.sky) ? 'TONIGHT AT THE ASTRO' : 'TODAY AT THE ASTRO'), names: nm, mine: this.me < 0 ? -1 : this.side, sides: this.sides, who: info.names, line: info.away ? `Too alike, so ${nm[1]} have changed.` : pick(['No slide tackles in the car park', 'Winners get the last sausage roll', 'Loser washes the kit', 'Shin pads are for other people', 'Whoever kicks it over fetches it']) }); this.say('start');
    this.ready_ = false; { const W = this.aim([...info.sides[0], ...info.sides[1]]); if (!this.pre || this.pre.k !== W.k) { this.unready(); this.pre = this.newPre(W); } } }
  get cage() { return (this.g.room && this.g.room.cage) || null; }
  boardNames() { const n = this.names().map(TK.code); return !this.room && !this.myKit ? ['YOU', n[1]] : n; }

  // ---------------------------------------------------------------- GOT READY AHEAD: the twelve people, then the view (its shaders, moves, first
  // drawing) and the sounds are made while the sides are still being picked, one thing a frame and nothing while a finger's down (or a list's
  // rolling), so the line-up has next to nothing left to wait for. Sides changed: only the new people are made, and the view again. Somebody
  // swapped out is kept (up to HELD of them all told) till the match starts, in case they're swapped back
  aim(ids) { const n = new Map(), need = ids.map(id => { if (!id) return null; const c = n.get(id) || 0; n.set(id, c + 1); return c ? id + '#' + c : id; }), k = need.join(); if (!this.want || this.want.k !== k) this.want = { k, need }; return this.want; }
  ahead() { const W = this.want, now = performance.now(); if (!W || this.st < 0.5 || this.finger || now - this.fingerT < 220) return; if (this.view) { this.unview(); return; } let P = this.pre; if (P && P.k !== W.k) { this.unready(); return; } if (!P) P = this.pre = this.newPre(W); if (!P.done) this.work(P, 0); }
  newPre(W) { const P = { k: W.k, view: null, cast: null, done: false, wait: false }; P.jobs = this.readyList(P, W.need); return P; }
  unready() { const P = this.pre; this.pre = null; if (P && P.view) try { P.view.dispose(); } catch (e) { console.warn('fives view', e); } }
  // whoever isn't playing: one of them's the ref (the same one on everybody's screen), five more are at the fence
  watching(need) { const on = new Set(need.map(k => String(k).split('#')[0])), L = ALL.filter(id => !on.has(id)); let h = 0; for (const c of need.join()) h = (h * 31 + c.charCodeAt(0)) >>> 0; const ref = L.length ? L.splice(h % L.length, 1)[0] : null; return { crowd: L.slice(0, 5), ref }; }
  person(k) { for (const c of [k.split('#')[0], 'ronnie']) try { const p = this.mk ? this.mk({ id: 'fv_' + k, name: '', char: c }) : null; if (p) { p.noTag = true; return p; } } catch (e) { console.warn('fives person', k, e); } return null; }
  *readyList(P, need) {
    if (!standIn) for (const k of need) if (k && !this.people.has(k)) { if (this.people.size >= HELD) for (const [q, p] of this.people) if (!need.includes(q)) { this.people.delete(q); try { p.dispose(); } catch (e) {} yield; break; } this.making = true; const p = this.person(k); this.making = false; if (p) this.people.set(k, p); yield; }
    while (this.snd.step()) yield; if (need.some(k => !k)) return;      // (still being picked)
    P.cast = standIn ? [] : need.map(k => this.people.get(k) || null); P.view = View.makeView({ scene: this.g.scene, camera: this.cam, renderer: this.g.renderer, people: P.cast, place: this.cage, cols: this.cols, kits: this.K || this.kits().k, prize: this.prize || (this.prize = makePrize()), ...this.watching(need) }); yield;
    if (P.view.warm) for (let i = 0; i < 900; i++) { const more = P.view.warm(6); if (more && more.then) { P.wait = true; const on = () => { P.wait = false; }; more.then(on, on); while (P.wait) yield; break; } if (!more) break; yield; } }
  // (a body's put together a few ms at a time, one body's turn a frame (ragdoll.js BEHIND): it was 280 ms in one go. A finger's answered first)
  rest(r) { let ours = false; for (const p of this.people.values()) if (p.c && p.c.rag === r) ours = true; if (this.kp && this.kp.rag === r) ours = true; if (!this.state || document.hidden || !(ours || this.making)) return null; const now = performance.now(), lazy = this.state !== 'line'; if (now - this.cutT < (lazy ? 9 : 20)) return Promise.resolve();
    const frame = () => new Promise(ok => { let d = false; const go = () => { if (!d) { d = true; ok(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); });
    return this.line = this.line.then(async () => { if (performance.now() - this.cutT < 9) return; await frame(); for (let i = 0; i < 40 && this.state !== 'line' && (this.finger || performance.now() - this.fingerT < 220); i++) await frame(); this.cutT = performance.now(); }); }
  // (as many small jobs as fit in ms; at least one)
  work(P, ms) { const t0 = performance.now(); let t = t0; do { let r; try { r = P.jobs.next(); } catch (e) { console.error('fives getting ready', e); P.done = true; if (!P.view && !standIn) getJs('fives/stub.js').then(m => { View = m; standIn = true; if (this.pre === P) this.pre = this.newPre({ k: P.k, need: P.k.split(',') }); }); return; } const n = performance.now(); if (n - t > (this.longest || 0)) this.longest = n - t; t = n; if (r.done) P.done = true; } while (!P.done && !P.wait && t - t0 < ms); }
  // behind the line-up: whatever's left of that, whoever isn't playing gone, and the place told what's on
  prepare() { const P = this.pre; if (this.ready_ || !P) return; if (!P.done) { this.work(P, 5); return; } if (!P.view && !standIn) return; for (const [k, p] of this.people) if (!this.want.need.includes(k)) { this.people.delete(k); try { p.dispose(); } catch (e) {} return; }
    this.view = P.view; this.view.tv = tvOn(); this.cast = P.cast; this.pre = null; this.shirtsOn(); const K = this.cage; if (K) { K.mood({ sky: this.info_.opts.sky }); K.follow(this.match); K.lights(true); K.score(0, 0, this.match.len, this.boardNames()); } this.ready_ = true; }
  // what's yours, for good (js/progress.js: kept with your username, on your own and in a room): the goals, assists, megs and saves of the man
  // you're being. On your own you may be somebody else by the time it goes in, so it's whoever you were when you hit it
  mine(e) { const me = this.me, T = this.touched, m = this.match; if (e.k === 'shot' || e.k === 'pass') { if (me >= 0 && e.slot === me) T[e.k === 'shot' ? 's' : 'p'] = me; else if (e.k === 'shot' && !this.room) T.s = -1; return; }
    const was = (s, k) => s >= 0 && (this.room ? s === me : s === T[k]); if (e.k === 'goal') { if (!e.own && was(e.slot, 's')) count('fvg'); else if (!e.own && was(e.assist, 'p')) count('fva'); T.s = T.p = -1; } else if (e.k === 'meg' && e.slot === me) count('fvm'); else if (e.k === 'save' && e.slot === me && (this.room || m.phase === 'pens')) count('fvs'); else if (e.k === 'full' && me >= 0) { if (this.room && this.N && (e.won === 0 || e.won === 1)) this.N.shirts.forEach((p, s) => { if (p && (s < SIDE ? 0 : 1) !== this.side) rival(this.g.net, p, e.won === this.side ? 'fvw' : 'fvl'); }); count('fvp'); if (e.won === this.side) count('fvw'); flush(true); sync(); } }
  career() { const w = this.hadNews ? news().filter(x => !this.hadNews.has(x)).map(x => TROPHIES.find(t => t.id === x)).filter(Boolean) : []; if (w.length) return `${w.length > 1 ? w.length + ' NEW TROPHIES' : 'NEW TROPHY'}: ${w.map(t => t.name).join(', ')}`; const n = rec().n, L = [['fvw', 'win'], ['fvg', 'goal'], ['fva', 'assist'], ['fvm', 'meg'], ['fvs', 'save']].filter(([k]) => n[k]).map(([k, t]) => `${n[k].toLocaleString()} ${t}${n[k] > 1 ? 's' : ''}`); return L.length ? 'YOURS SO FAR: ' + L.join(', ') : ''; }
  kickOff() { if (!this.ready_ || this.state !== 'line') return; this.played = true; newGame(); this.touched = { s: -1, p: -1 }; this.hadNews = new Set(news()); this.covered = false; this.hud.hide(); if ((this.op = OPEN.open(this))) { this.go('open'); this.still = false; return; } this.toPlay(); if (this.host) this.snd.play('drum', null, 0.5); }
  toPlay() { this.go('match'); this.covered = false; this.still = false; this.hud.hide(); }
  unview() { const v = this.view; this.view = null; if (this.cage) this.cage.follow(null); if (v) try { v.dispose(); } catch (e) { console.warn('fives view', e); } }
  endMatch() { if (this.op) { this.op.dispose(); this.op = null; } this.tags.say(-1); Object.assign(this.call, { next: 0, look: 0, end: 0, backs: 0 }); this.show = null; this.replayAt = 0; this.unview(); this.match = null; this.replay = null; this.tags.mesh.visible = false; this.snd.crowd(0); }

  // ---------------------------------------------------------------- in a room
  net(shirts, info) { return Net.makeNet({ net: this.g.net, match: this.match, shirts, info, onInfo: (i, s) => this.told(i, s), onHost: (h) => this.handed(h) }); }
  join() { this.match = new Match({ seed: 1, sides: [ALL.slice(0, SIDE), ALL.slice(SIDE, MEN)], opts: {} }); this.shirts = new Array(MEN).fill(null); this.N = this.net(this.shirts, {}); this.go('wait'); this.hud.mode(''); if (this.kitUp) this.hud.hide(); this.waiting(); this.tellKit(); }
  told(i, shirts) { if (!i || typeof i !== 'object' || !Array.isArray(i.sides) || !okFive(i.sides[0]) || !okFive(i.sides[1])) return; this.shirts = shirts; const nm = Array.isArray(i.names) && i.names.length === MEN ? i.names.map(n => (typeof n === 'string' ? plain(n) : null)) : null;
    if (this.info_ && this.info_.id === i.id && this.match) { this.info_.names = nm; this.me = this.N.me; this.side = this.me >= SIDE ? 1 : 0; this.tags.names(this.backs(), this.cols, this.me); this.shirtsOn(); return; }
    this.begin({ id: +i.id || 0, seed: +i.seed || 1, sides: i.sides.map(s => s.slice()), opts: cleanOpts(i.opts), names: nm, cup: '', kits: Array.isArray(i.kits) ? i.kits.slice(0, 2) : null, away: i.away === 1 ? 1 : 0, brief: i.brief === 1 ? 1 : 0 }); }
  handed(now) { if (now) { this.roomO(); this.draft = null; } else this.tellKit(); if (now && this.state === 'wait') { this.N.dispose(); this.N = null; this.match = null; this.sort(); this.toPick(); } else if (this.state === 'full') this.toFull(); if (now) this.hud.msg('YOU\'RE THE HOST NOW', '', 'info', 2); }
  // somebody who's come in late (or was watching) has a bot's shirt
  // (and somebody who's gone takes their name with them)
  late() { const N = this.N; if (!N || !this.host || this.state !== 'match') return; { const nm = N.info.names; let gone = false; if (nm) nm.forEach((n, s) => { if (n && !N.shirts[s]) { nm[s] = null; gone = true; } }); if (gone) { N.tellAll(); this.told(N.info, N.shirts); } } for (const p of this.folk()) if (!N.shirts.includes(p)) { const c = [0, 1].map(s => N.shirts.slice(s * SIDE, s * SIDE + SIDE).filter(Boolean).length), s = c[0] <= c[1] ? 0 : 1; let k = -1; for (const q of [s, 1 - s]) { for (let i = 1; i < SIDE; i++) if (!N.shirts[q * SIDE + i]) { k = q * SIDE + i; break; } if (k >= 0) break; } if (k < 0) return; const nm = N.info.names || (N.info.names = new Array(MEN).fill(null)); nm[k] = this.nickOf(p); N.wear(k, p); this.shirts = N.shirts; this.told(N.info, N.shirts); return; } }

  // ---------------------------------------------------------------- the buttons
  // PASS, SHOOT and TACKLE are held and let go (`lob` is PASS with the lob already on it: a key and a button of its own); the rest are a press. With the ball TACKLE's a SKILL
  down(k) { const C = this.C, lob = k === 'lob' ? 1 : 0; initAudio(); if (this.state !== 'match') return; if (lob) k = 'pass'; if ((k === 'pass' || k === 'shoot') && this.justGot) { C[k] = hold(); C[k].on = C[k].off = true; return; }
    if (k === 'pass') { if (lob && C.pass.on && !C.pass.off) { C.pass.lob = 1; return; }
      // (the second of two quick taps. The first went when it was let go, so this one turns it: js/fives/net.js through. Still waiting for the ball? Then it's what they'll do with it first time)
      let thr = 0; if (!lob && performance.now() - C.tapAt < TWICE) { C.tapAt = -1e9; if (C.pass.rel || C.tapHad) { C.twice = 2; return; } thr = 1; }
      if (this.canSwitch()) { this.nextMan(); C.pass = hold(); C.pass.on = C.pass.off = true; return; } C.pass = hold(); C.pass.on = true; C.pass.lob = lob; C.pass.thr = thr; }
    else if (k === 'shoot') { C.shoot = hold(); C.shoot.on = true; }
    else if (k === 'tackle') { if (this.hasBall()) C.skill = 2; else { C.tackle = hold(); C.tackle.on = true; } } else if (k === 'skill' || k === 'sig') C[k] = 2;
    else if (k === 'sprint') { const n = performance.now(); if (n - C.last < 320 && this.hasBall()) C.skill = 2; C.last = n; C.sprint = !C.sprint; } }
  up(k) { const C = this.C; if (k === 'lob') k = 'pass'; const h = C[k]; if (!HOLDS.includes(k)) return; if (h.on && !h.off) { h.rel = true; if (k === 'pass') { if (h.thr) h.t = max(h.t, THRU); else if (!h.lob && h.t < HOLD.TAP) { C.tapAt = performance.now(); C.tapBy = this.me; C.tapHad = this.hasBall(); } } } h.on = h.off = false; }
  // (a thumb slid up while it's holding PASS: a lob. Back down: not)
  slide(v) { const h = this.C.pass; if (h.on && !h.off) h.lob = v ? 1 : 0; }
  // a hold that isn't let go but cut short (the touch taken away, the page put out of sight, paused, the whistle, somebody else to be): forgotten here, and the match told
  // to forget it (I.cut), or it'd take it for being let go and kick, or dive in. k: just that button
  cut(k) { const C = this.C; for (const q of k ? [k] : HOLDS) C[q] = hold(); C.cut = 1; if (!k || k === 'pass') { C.twice = 0; C.tapAt = -1e9; } this.rings(); }
  letGo() { const C = this.C; C.keys.clear(); C.kx = C.ky = 0; C.x = C.y = 0; C.sprint = C.far = C.kSprint = C.pSprint = C.l1 = false; C.skill = C.sig = 0; this.cut(); if (this.hud) this.hud.drop(); }
  rings() { if (this.hud) for (const k of HOLDS) { const h = this.C[k]; this.hud.ring(k, h.on && !h.off ? h.t : 0); } }
  // (SPRINT isn't one of them: R2 or Shift can be held all match)
  get holding() { const C = this.C; return HOLDS.some(k => C[k].on || C[k].rel) || C.twice > 0; }
  // you're your side's keeper, with it in your hands (or it's your goal throw): PASS throws it, SHOOT kicks it up the pitch (js/fives/sim.js inHand)
  get inGoal() { const m = this.match, w = m && this.me >= 0 ? m.men[this.me] : null; return !!w && w.keeper && (m.ball.owner === this.me || (m.phase === 'set' && m.set.tk === this.me)); }
  // (he's only this moment caught it: nobody's that quick, so a button pressed now was meant for whoever you were, and doesn't throw it)
  get justGot() { return !this.room && this.swT < 0.2 && this.inGoal && this.match.phase === 'play' && this.match.calm <= 0; }
  hasBall() { const m = this.match; return !!m && this.me >= 0 && m.ball.owner === this.me; }
  // PASS picks another of yours while it's theirs: at somebody's feet, or on its way from one of them to another
  canSwitch() { const m = this.match; if (!m || this.room || m.phase !== 'play') return false; const b = m.ball.owner, o = m.men[b >= 0 ? b : b === -1 ? m.aim : -1]; return !!o && o.side !== this.side; }
  // who that'd be: the nearest to it but you. (Whoever's marked stays marked unless somebody's clearly nearer, and it's always whoever's marked that you get)
  next() { const m = this.match; let b = -1, t = 1e9; for (const q of m.men) if (q.side === this.side && !q.keeper && !q.out && q.slot !== this.me) { const v = (q.tm || 9) - (q.slot === this.K.next ? 0.35 : 0); if (v < t) { t = v; b = q.slot; } } return b; }
  nextMan() { const b = this.next(); if (b >= 0) { this.own = b; this.ownT = 1.4; this.wear(b); sfx('tick', null, 0.4); } }
  // what's marked on the grass (view.js): who a pass is going to, asked ten times a second, lit up once it's a held one; and who you'd be next
  marks(dt) { const K = this.K, got = this.hasBall() && this.match.phase === 'play', s = this.C.shoot, big = got && this.inGoal && s.on && !s.off, h = big ? s : this.C.pass; K.next = this.canSwitch() ? this.next() : -1; K.held = got && h.on && !h.off && h.t >= HOLD.TAP; if (!got) { K.to = -1; K.t = 0; } else if ((K.t -= dt) <= 0 || big) { K.t = K.held ? 0 : 0.1; K.to = big ? this.match.kickAt(this.me, this.I) : aimAt(this.match, this.me, this.I); } return K; }
  // you're somebody else now: whatever the last one was in the middle of holding is forgotten
  wear(s) { if (s === this.me) return; const m = this.match, o = this.me >= 0 ? m.men[this.me] : null; if (o && !this.room) { forget(o); o.hk = o.hg = 0; } { const T = this.C, two = [T.twice, T.tapAt]; this.cut(); [T.twice, T.tapAt] = two; } this.swT = 0; this.me = s; if (s >= 0) this.side = s >= SIDE ? 1 : 0; }
  key(e, d) { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) || this.state === '' || document.body.classList.contains('paused')) return; const K = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyJ: 'pass', Space: 'pass', KeyK: 'shoot', KeyL: 'tackle', KeyO: 'lob', KeyI: 'sig', KeyU: 'skill', ShiftLeft: 'sprint', ShiftRight: 'sprint', Tab: 'board' }[e.code]; if (!K || this.state !== 'match') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (K === 'board') { if (d) this.hud.bd.flip(); return; } const C = this.C;
    if (K.length === 1) { d ? C.keys.add(K) : C.keys.delete(K); C.kx = (C.keys.has('r') ? 1 : 0) - (C.keys.has('l') ? 1 : 0); C.ky = (C.keys.has('u') ? 1 : 0) - (C.keys.has('d') ? 1 : 0); return; } this.hud.press(K === 'lob' ? 'pass' : K, d); if (K === 'sprint') { this.sprintOn(d); C.kSprint = d; return; } d ? this.down(K) : this.up(K); if (d && K === 'pass' && this.waiting4()) this.skip(); }
  // the pause menu, worked with the controller. (On your own nothing moves on while it's up, so main.js has it read here instead)
  padPause(k) { const R = document.getElementById('pause'), at = [...R.querySelectorAll('.pback')].find(b => b.offsetWidth), on = document.getElementById('pause-resume'); if (k === 'start') on.click(); else padMenu(R, k, () => (at || on).click(), '#pause-resume'); }
  resting() { this.hush(true); const p = readPad(); this.padSeen(p); if (p) { const d = padDir(); if (d) this.padPause(d); } }
  // (paused: whatever was held is let go, once)
  hush(q) { if (q && !this.quiet) this.letGo(); this.quiet = q; }
  // whose buttons are up: the controller's from when it's used, till somebody touches the screen or it goes
  padSeen(p) { const k = p && p.used > this.fingerT ? p.kind : ''; this.hud.pad(k); if (this.padB !== !!k) { this.padB = !!k; document.body.classList.toggle('padnav', !!k); } }
  sprintOn(d) { const C = this.C; if (d) { const n = performance.now(); if (n - C.last < 320 && this.hasBall()) C.skill = 2; C.last = n; } }
  padKey(k, d, gone) { if (gone) { this.letGo(); return; } if (document.body.classList.contains('paused')) { if (d) this.padPause(k); return; } if (k === 'start') { if (d) this.g.pause(); return; } if (this.hud.scr) { if (d) this.hud.nav(k); return; } if (this.state === 'open' && d && this.op) { this.op.skip(); return; } if (this.state !== 'match') return; if (k === 'back') { if (d) this.hud.bd.flip(); return; } if (d && this.waiting4() && (k === 'a' || k === 'b')) { this.skip(); return; }
    const C = this.C; if (k === 'a') { this.hud.press('pass', d); d ? this.down('pass') : this.up('pass'); } else if (k === 'b') { this.hud.press('shoot', d); d ? this.down('shoot') : this.up('shoot'); } else if (k === 'x') { this.hud.press('tackle', d); d ? this.down('tackle') : this.up('tackle'); } else if (k === 'y') { if (d && !this.justGot) { C.pass = hold(); C.pass.rel = true; C.pass.t = THRU; C.pass.thr = 1; } }
    // (L1: a lob if it's yours or on its way to you, or else somebody else)
    else if (k === 'l1') { if (d ? this.hasBall() || this.match.aim === this.me : C.l1) { C.l1 = d; this.hud.press('pass', d); d ? this.down('lob') : this.up('lob'); } else if (d && !this.room) this.nextMan(); } else if (k === 'r1') { this.hud.press('sig', d); if (d) this.down('sig'); } else if (k === 'l2') { if (d) C.skill = 2; } else if (k === 'r2') { this.hud.press('sprint', d); this.sprintOn(d); C.pSprint = d; } }
  // a swipe: a penalty (across: where, how far: how hard), or a dive. Any other time it's a tap to get on with it
  swipe(dx, dy, ms) { const m = this.match; if (!m) return; if (m.phase === 'pens') { const p = m.pen; if (abs(dx) + abs(dy) < 0.04) return; if (p.tk === this.me) { if (p.state === 'aim') this.sw = { x: max(-1, min(1, dx * 3.2)), t: 0.3 + min(0.55, max(0, dy) * 1.5) + (ms < 130 ? 0.12 : 0), n: 0 }; } else this.sw = { x: abs(dx) < 0.07 ? 0 : Math.sign(dx), t: 0, n: 0 }; return; } this.skip(); }
  // when the crowd keeps time (js/fives/sound.js beat): 1 the ball's been up one end a while, the last of a close one, a goal of yours, the cup; 2 the shoot-out, NEXT GOAL WINS
  clapping(m, dt) { if (this.covered || this.replay || this.quiet) return 0; if (this.lifting) return 1; if (m.phase === 'pens') return m.pen && m.pen.state === 'aim' ? 2 : 0; if (m.phase === 'goal') return m.goalBy === this.side && m.pt > 1 ? 1 : 0; if (m.phase !== 'play') return m.phase === 'set' && this.clapOn ? 1 : 0;
    this.push = max(0, min(4, (this.push || 0) + (abs(m.ball.z) > PITCH.L / 2 ? dt : -dt * 0.8))); this.clapOn = this.clapOn ? this.push > 0.6 : this.push > 2.2; if (m.half === 3) return 2; return this.clapOn || (m.half === 2 && m.len - m.clock < 18 && abs(m.score[0] - m.score[1]) < 2) ? 1 : 0; }
  // the final's won, and up it goes: whoever you were at the end has it (the pose and the row of them: view.js). A tap, or nine seconds, and it's the score
  lift() { this.view && this.view.lift && this.view.lift(this.me); this.hud.msg('THE RONNIE CUP!', 'it holds four pints', 'sig', 6, 10); buzz([80, 50, 80, 50, 200]); rumble(1, 1, 700); this.cheerAt = this.t + 1.7; }
  waiting4() { const m = this.match; return !!m && (m.phase === 'goal' || !!this.replay || (m.phase === 'full' && this.t - this.st0 > 1.5)); }
  skip() { const m = this.match; if (!m) return; if (this.show) { this.enough(); return; } if (this.replay) { this.endReplay(); return; } if (m.phase === 'full') { if (this.state === 'match' && this.waiting4()) this.toFull(); return; } if (m.phase === 'goal' && m.pt > 0.8 && !this.room) m.skip(); }
  // this step's buttons, as the match wants them (the way you see the pitch turned into the way it lies)
  input() {
    const C = this.C, I = this.I, p = this.padNow, s = this.side ? -1 : 1, m = this.match; let x = C.x, y = C.y; if (C.kx || C.ky) { const l = hypot(C.kx, C.ky); x = C.kx / l; y = C.ky / l; } if (p) { const b = p.b, dx = (b.right ? 1 : 0) - (b.left ? 1 : 0), dy = (b.up ? 1 : 0) - (b.down ? 1 : 0); if (p.lx || p.ly) { x = p.lx; y = -p.ly; } else if (dx || dy) { const l = hypot(dx, dy); x = dx / l; y = dy / l; } }
    I.lob = I.thr = 0; I.cut = C.cut; C.cut = 0; if (this.quiet) { I.mx = I.mz = I.sprint = I.pass = I.shoot = I.tackle = I.skill = I.sig = 0; I.cut = 1; return I; }
    if (!x && !y && !C.x && !C.y) C.sprint = false; I.sprint = C.sprint || C.far || C.kSprint || C.pSprint ? 1 : 0;
    // (won it, or lost it, with the button for the other thing held: that's done with, without anything coming of it)
    if (C.tackle.on && this.hasBall()) { this.cut('tackle'); I.cut = 1; } if (C.pass.on && !C.pass.off && this.canSwitch()) { this.cut('pass'); C.pass.on = C.pass.off = true; I.cut = 1; }
    const went = C.pass.on || C.pass.rel; for (const k of HOLDS) { const h = C[k]; if (h.on && !h.off) { h.t += DT; I[k] = h.t; } else if (h.rel) { if (h.t < DT) { h.t = 0.05; I[k] = 0.05; } else if (h.rel === true) { I[k] = h.t; h.rel = 1; } else { I[k] = 0; h.t = 0; h.rel = false; } } else I[k] = 0; }
    // (what kind of pass goes with it all the way, the step it's let go in too)
    if (went && !C.pass.off) { I.lob = C.pass.lob; I.thr = C.pass.thr; if (!C.pass.on && !C.pass.rel) C.pass.lob = C.pass.thr = 0; } else if (C.twice) { if (C.tapBy === this.me) I.thr = 1; else if (C.twice === 2 && C.tapBy >= 0) through(m, C.tapBy, I); C.twice--; }
    for (const k of ['skill', 'sig']) { I[k] = C[k] === 2 ? 1 : 0; if (C[k]) C[k]--; }
    if (m.phase === 'pens' && this.sw) { const w = this.sw; x = w.x; y = 0; if (m.pen.tk === this.me && w.t) { I.shoot = w.n++ ? 0 : w.t; if (w.n > 3) this.sw = null; } else if (m.pen.state === 'done') this.sw = null; }
    // (what's up the screen is up the pitch, whichever camera it is: view.up, js/fives/view.js)
    const u = this.view && this.view.up; if (u) { I.mx = u.x * y - u.z * x; I.mz = u.z * y + u.x * x; } else { I.mx = x * s; I.mz = -y * s; }
    // (the step a hold's let go in, they're still pushing the way they were while it was held: thumbs come off together, and it has to go to whoever was lit up)
    if (C.pass.on || C.shoot.on) { C.ux = I.mx; C.uz = I.mz; C.aimed = true; } else if (C.aimed && (I.pass || I.shoot)) { I.mx = C.ux; I.mz = C.uz; } else C.aimed = false;
    return I;
  }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    this.t += dt; this.st += dt; if (this.kitUp && this.kp) this.kp.tick(dt); const p = this.padNow = readPad(), H = this.hud; this.padSeen(p); this.hush(document.body.classList.contains('paused')); if (p && (this.quiet || H.scr)) { const d = padDir(); if (d) this.quiet ? this.padPause(d) : H.nav(d); }
    if (this.state === 'pick') { if (this.room) { if (!this.g.net.host) { this.join(); return; } if (this.tellAt && this.t > this.tellAt) this.tellSides(); if ((this.lt = (this.lt || 0) + dt) > 1) { this.lt = 0; this.crew(); } } if (this.kitAt && this.t > this.kitAt) this.draw(); if (this.turn === 1 && this.t > this.pickAt) this.theirPick(); this.ahead(); return; } if (this.state === 'wait' || this.state === 'cup') { this.ahead(); return; }
    if (this.state === 'line') { this.prepare(); if (this.ready_) { H.lineReady('KICK OFF'); if (this.st > (this.first ? 3.4 : 2.2)) this.kickOff(); } return; }
    if (this.state === 'open') { if (this.op.update(dt)) { this.op = null; this.toPlay(); } return; }
    if (this.state !== 'match' && this.state !== 'half' && this.state !== 'full') return; const m = this.match; if (!m) return; const shown = !(this.state === 'full' && this.covered); if (!shown) this.ahead();
    if (this.room && (this.lt = (this.lt || 0) + dt) > 1) { this.lt = 0; this.late(); if (this.show) this.skipped(''); }
    const E = this.ev; E.length = 0; const hold_ = !this.room && (this.state === 'half' || (this.state === 'full' && this.covered));
    if (this.state === 'half' && this.st > (this.room ? 4 : 12)) { if (!this.room) m.skip(); this.toPlay(); }
    if (!hold_) { this.acc = min(this.acc + dt, DT * 4); while (this.acc >= DT) { this.acc -= DT; this.one(E); } }
    if ((this.show || this.replay) && (m.phase !== 'goal' || this.state !== 'match')) this.shown();
    if (this.replay) this.tickReplay(dt); else if (shown && this.view) { this.view.update(dt, m, this.me, this.marks(dt)); if (E.length && this.view.events) this.view.events(E); }
    for (let i = 0; i < E.length; i++) { if (this.touched) try { this.mine(E[i]); } catch (e) { console.warn('fives numbers', e); } this.on(E[i]); } if (this.replayAt && (m.phase !== 'goal' || m.pt > this.replayAt)) { this.replayAt = 0; this.startReplay(); } this.page(dt); }
  // (the whistle, a goal, the bell: a hold that was on in play is over. On your own you're whoever's best placed: never twice in SWAP seconds, never with a button held, unless you've been
  // sent off, or your keeper's just got it or just let it go (whatever was held for the last one's forgotten: wear); anything but play has its own man. PASS's pick is yours for a bit whoever's nearer)
  one(E) { const m = this.match; if (m.phase !== this.ph) { if (this.ph === 'play') this.cut(); this.ph = m.phase; } this.swT += DT;
    if (!this.room) { if (this.ownT > 0) this.ownT -= DT; const b = m.best(this.side, this.me), o = m.ball.owner, ours = m.phase !== 'play' || (o >= 0 && m.men[o].side === this.side) || m.aim === b, w = m.men[this.me], must = m.phase !== 'play' || !w || w.out > 0 || w.keeper || m.men[b].keeper;
      if ((ours || this.ownT <= 0 || m.men[this.own].out) && (b === this.me || must || (this.swT >= SWAP && !this.holding))) { this.ownT = 0; this.wear(b); } } else if (this.N.me !== this.me) { this.wear(this.N.me); }
    let L; if (this.room) L = this.N.step(this.me >= 0 ? this.input() : null); else { this.map.clear(); if (this.me >= 0) this.map.set(this.me, this.input()); L = tick(m, this.map); } for (const e of L) E.push(e); }
  // your mates shout for it while you've got it (js/fives/shout.js): since when you've had it, when the next one may be, when this one's name goes back up
  calling(m) {
    const C = this.call, t = this.t; if (C.end && (t > C.end || m.phase !== 'play' || this.me === C.slot)) { C.end = 0; this.tags.say(-1); }
    if (this.me < 0 || m.ball.owner !== this.me || this.covered || this.replay) { C.had = t; return; } if (t < C.next || t < C.look) return; C.look = t + 0.2;
    const s = shout(m, this.me, t > C.backs && !m.men[this.me].keeper), w = s & 3; if (s < 0 || (w !== 3 && t - C.had < TIMES.had)) return; C.slot = s >> 2; C.end = t + TIMES.up; C.next = C.end + TIMES.gap + random() * TIMES.more; if (w === 3) C.backs = t + TIMES.on;
    this.tags.say(C.slot, w); this.snd.play(m.men[C.slot].id === 'chloe' ? 'oi2' : w ? 'oi' : 'ere', null, 0.32); }
  // the scoreboard (./board.js): a tap on the score. The best mark's at the top
  board() { const m = this.match; if (!m || this.state !== 'match') return null; const K = m.marks(), of = (s) => m.men.map((q, i) => ({ q, i })).filter(x => x.q.side === s).sort((a, b) => K[b.i] - K[a.i]).map(({ q, i }) => ({ name: this.who(i), me: i === this.me, n: [q.st.goals, q.st.assists, q.st.shots, q.st.saves, q.st.tackles, q.st.megs] })); return { names: this.names(), cols: ['GOALS', 'ASSISTS', 'SHOTS', 'SAVES', 'TACKLES', 'MEGS'], short: ['G', 'A', 'SH', 'SV', 'T', 'M'], sides: [of(0), of(1)] }; }
  page(dt) {
    this.hud.bd.tick(); const m = this.match, H = this.hud, w = this.me >= 0 ? m.men[this.me] : null, b = m.ball, pens = m.phase === 'pens'; H.score(m.score[0], m.score[1]); const len = m.half === 3 ? 60 : m.len, left = len - m.clock;
    H.clock(pens ? 0 : max(0, left), pens ? 'PENS' : left <= 0 && m.phase === 'play' && m.half < 3 ? 'ADDED' : ['1ST', '2ND', 'GOLDEN'][m.half - 1], m.half === 2 && left < 15);
    if (this.state === 'match') { const wait = this.waiting4(); H.mode(pens ? 'pens' : wait || !w ? 'watch' : 'play', pens ? (m.pen.tk === this.me ? (m.pen.state === 'aim' ? 'SWIPE UP TO SHOOT' : 'GET READY') : w && w.slot === (1 - m.pen.at) * SIDE ? 'SWIPE LEFT OR RIGHT TO DIVE' : '') : wait && !this.room ? 'TAP TO SKIP' : wait && this.show ? this.show.hint : !w ? 'WATCHING: YOU\'RE ON NEXT' : ''); } H.pens(pens ? m.pen : null, this.side);
    if (w) { const o = b.owner, ball = o === this.me; H.btns({ ball, gk: this.inGoal, loose: o < 0, sw: this.canSwitch(), move: cardOf(w.id).sig[0], m: w.sig > 0 ? w.sig / w.sl : w.meter, tired: w.stam < 0.15, sprint: this.C.sprint || this.C.far || this.C.kSprint || this.C.pSprint, lob: this.C.pass.on && this.C.pass.lob }); this.rings(); }
    this.calling(m); this.tags.names(m.men.map((q, i) => (this.info_.names && this.info_.names[i]) || nameOf(q.id)), this.cols, this.me); this.tags.move(m, this.me, !this.covered && !this.replay && m.phase !== 'full' && !H.big && !(m.phase === 'goal' && this.t - this.wordT < 0.1), this.tall, this.cam, dt, m.phase === 'goal' ? (this.goals.length ? this.goals[this.goals.length - 1].slot : -1) : -1, H.head, H.keep); this.snd.beat(this.clapping(m, dt)); this.snd.crowd(this.covered ? 0.15 : 0.28 + (abs(b.z) > PITCH.L - 6 ? 0.25 : 0) + (m.phase === 'goal' ? 0.3 : 0));
    if (this.lifting && this.state === 'match' && this.t > this.cheerAt) { this.cheerAt = this.t + 2.2; this.snd.play('cheer', null, 0.8); } if (this.cage) this.cage.score(m.score[0], m.score[1], pens ? 'PENS' : max(0, left));
    if (!this.warned && m.half === 2 && left < 60 && m.len > 80) { this.warned = true; this.say('late'); }
    if (this.state === 'match' && m.phase === 'full' && this.st0 && this.t - this.st0 > (this.lifting ? 9 : 3.4)) this.toFull(); }
  tall = (i) => { const m = this.match.men[i], v = this.view; return m.act === 'fall' || m.act === 'slide' || m.act === 'dive' ? 0.9 : v && v.headY ? v.headY(i) : this.cast && this.cast[i] ? (this.cast[i].c.rag ? this.cast[i].c.rag.height : 1.75) : 1.85; };

  // ---------------------------------------------------------------- what's happened: the words, the sounds, the narrator
  // (dumb: said, and not written up as well: there's nothing under SAVED!)
  say(k, odds = 1, dumb = false) { const L = LINES[k]; if (!L || random() > odds || this.t < this.capAt) return; let l = pick(L); if (l === this.lastL) l = pick(L); this.lastL = l; this.capAt = this.t + 2.6; try { narrator.say(l); } catch (e) {} if (!dumb) this.hud.cap(l); }
  who(s) { const m = this.match.men[s]; return m ? (this.info_.names && this.info_.names[s]) || nameOf(m.id) : ''; }
  on(e) {
    const H = this.hud, S = this.snd, m = this.match, mine = e.slot !== undefined && e.slot === this.me, ours = e.slot >= 0 && m.men[e.slot] && m.men[e.slot].side === this.side, n = e.slot >= 0 ? this.who(e.slot) : ''; switch (e.k) {
      case 'goal': { const own = !!e.own, us = e.side === this.side; this.capAt = 0; if (!e.score || this.goals.length < e.score[0] + e.score[1]) this.goals.push({ side: e.side, slot: e.slot, own, at: minute(m.half, m.clock, m.len, this.goldAt), n: n || 'NOBODY SAW' }); this.tellGoals(); H.msg(own ? 'OWN GOAL!' : 'GOAL!', '', 'goal ' + (us ? 'us' : 'them'), GOAL.turn - 0.26, 9); S.play('net', null, 0.9); if (this.cage) this.cage.net(e.side, m.ball.x, m.ball.y, e.v || 14); S.play(us || this.me < 0 ? 'cheer' : 'groan', null, 0.9); if (us) setTimeout(() => S.play('drum', null, 0.6), 700); this.say(own ? 'own' : 'goal'); rumble(1, 0.8, 380); buzz(us ? [60, 40, 120] : 40); this.replayAt = SEEN; break; }
      case 'shot': S.play('kick', null, e.rocket ? 1.2 : 0.95); if (mine) rumble(0.5, 0.3, 90); break; case 'pass': S.play(e.big ? 'kick' : 'touch', null, 0.8); break;
      case 'save': S.play('thump', null, 0.8); S.play('ooh', null, 0.7); if (e.v > 15 || e.how === 'belly') { H.msg('SAVED!', '', 'save', 1.3, 3); this.say('save', 0.6, true); } break;
      case 'post': S.play('post', null, 0.9); S.play('ooh', null, 0.9); H.msg(e.what === 'bar' ? 'OFF THE BAR!' : 'OFF THE POST!', '', 'good', 1.3, 4); this.say('post'); rumble(0.4, 0.8, 140); break;
      case 'miss': S.play('groan', null, 0.6); if (e.gone) S.play('fence', null, 0.7); this.say('miss', 0.5); break; case 'board': S.play('board', null, min(0.8, e.v / 16)); break; case 'block': case 'barge': S.play('thump', null, 0.6); if (mine || e.on === this.me) rumble(0.5, 0.5, 90); break;
      case 'meg': H.msg('MEGS!', `${n} through ${this.who(e.on)}`, 'good', 1.7, 5); S.play('ooh', null, 1); this.say('meg', 0.8); if (mine) { rumble(0.3, 0.9, 200); buzz(30); } break;
      // (who's had it off who: said up top when it's you, either way round, and you feel it more when it's you that's gone over)
      case 'tackle': { const me = mine || e.on === this.me, slide = e.how === 'slide', down = e.end === 'fall'; S.play('thump', null, me ? 1 : 0.6); if (slide || down) S.play('scrape', null, me ? 0.8 : 0.45); if (!me) break; const [b, s] = pick(TACKLED[(mine ? 'won' : 'lost') + (down ? 'Down' : '')]); H.msg(slide && mine ? 'WHAT A SLIDE!' : b, `${mine ? this.who(e.on) : n} <i>${s}</i>`, mine ? 'good' : 'bad', 1.2, 3);
        if (mine) { rumble(0.5, 0.4, 100); buzz(25); } else { rumble(down ? 1 : 0.7, 0.6, down ? 260 : 150); buzz(down ? [60, 30, 90] : 50); } this.say('tackle', 0.18); break; }
      case 'foul': this.say(e.pen ? 'pen' : 'foul', e.pen ? 1 : 0.5); H.msg(e.pen ? 'PENALTY!' : 'FREE KICK', n + ' on ' + this.who(e.on), 'bad', 1.7, 5); S.play('groan', null, 0.4); break;
      case 'card': H.msg(e.bin ? 'SIN BIN!' : 'YELLOW CARD', e.bin ? n + ' <i>sits down with a pie</i>' : e.dive ? n + ' <i>for the dive</i>' : n, 'card', 2, 6); this.capAt = 0; this.say(e.bin ? 'bin' : 'card'); break;
      case 'whistle': S.play('whistle', null, e.why === 'kickoff' ? 0.8 : 1); if (e.why === 'kickoff' && this.first) { this.first = false; this.say('kickoff', 0.7); } break;
      case 'set': if (e.set === 'corner') H.msg('CORNER', n, 'info', 1.2, 2); else if (e.set === 'kickin') H.msg('KICK-IN', '', 'info', 0.9, 1); break;
      case 'out': if (e.gone) S.play('fence', null, 0.6); break; case 'scran': H.msg('SCRAN!', { pie: 'a pie', burger: 'a burger', can: 'a can' }[e.kind] + ' over the fence', 'food', 1.6, 2); this.say('scran', 0.5); break;
      case 'eat': S.play('ooh', null, 0.3); sfx('chomp', null, 0.6); if (ours) H.msg({ pie: 'PIE EATEN', burger: 'BURGER EATEN', can: 'CAN DOWN' }[e.kind] || 'EATEN', `${n} <i>${e.kind === 'can' ? 'quicker for a bit' : 'harder shot, slower legs'}</i>`, 'food', 1.6, 2); this.say('eat', 0.4); break;
      case 'sig': H.msg(cardOf(m.men[e.slot].id).sig[0], n, 'sig', 1.7, 4); sfx('powerup', null, 0.5); this.say('sig', 0.35); if (mine) rumble(0.6, 1, 260); break; case 'slip': if (mine) H.msg('SLIPPED!', '', 'bad', 1, 1); break;
      case 'daft': if (e.what === 'fetch') H.msg('OVER THE FENCE', '', 'food', 2, 4); break;
      case 'half': S.play('whistle', null, 1); this.toHalf(); break; case 'golden': this.capAt = 0; this.goldAt = max(0, ceil((m.clock - m.len) * 45 / m.len)); H.msg('NEXT GOAL WINS', '', 'card', 2.4, 8); S.play('whistle'); this.say('winner'); break; case 'pens': this.capAt = 0; H.msg('PENALTIES', '', 'card', 2, 8); S.play('whistle3'); this.say('pens'); this.sw = null; break;
      case 'pentake': this.sw = null; H.msg(this.who(e.slot), 'to take', 'info', 1.5, 3); break; case 'penres': H.msg(e.in ? 'SCORED!' : 'NO!', this.who(e.slot), e.in === ours ? 'good' : 'bad', 1.3, 6); S.play(e.in ? 'net' : 'thump'); S.play(e.in === ours ? 'cheer' : 'groan', null, 0.7); break;
      case 'full': S.play('whistle3', null, 1); this.done = { won: e.won, score: e.score, marks: e.marks, motm: e.motm, pens: e.pens }; this.tellGoals(); this.st0 = this.t; this.capAt = 0; { const w = e.won === this.side; H.msg('FULL TIME', '', e.won < 0 ? 'info' : w ? 'good' : 'bad', 3, 9); S.play(w || this.me < 0 ? 'cheer' : 'groan'); this.lifting = !!(this.cup && w && this.cup.round === 2); if (this.lifting) this.lift(); this.say(this.lifting ? 'cup' : e.won < 0 ? 'drew' : w ? 'won' : this.cup ? 'cupout' : 'lost'); this.count(); } break;
      case 'back': H.msg(n + ' IS BACK', e.fetch ? 'found it in a bush' : 'crumbs and all', 'info', 1.4, 2); break; } }
  // the goal again, in slow motion, from two places (js/fives/replay.js). The match goes on under it (it's only drawn differently, off each
  // phone's own tape, while they walk back to their places), and the kick-off's held back till it's been seen: the moment it's over, or you tap. In a room the host
  // says when (fvR); a tap ends yours, and once everybody's tapped (fvK) the game gets on with it. The kick-off ends it for anybody still watching
  startReplay() { const v = this.view, m = this.match; if (!v || !v.replay || m.phase !== 'goal' || (this.room && !this.host)) return; const s = v.replay(); if (!s) { m.o.goalT = m.pt + 1.7; return; } this.replay = { t: 0 }; m.o.goalT = m.pt + s + 0.9; if (!this.room) return;
    this.show = { g: m.score[0] + m.score[1], seen: new Set(), n: 0, of: this.playing().length, mine: false, at: this.t, hint: 'TAP TO SKIP' }; this.tellReplay(1); }
  playing() { const F = this.folk(); return this.N ? this.N.shirts.filter(p => p && F.includes(p)) : []; }
  tellReplay(s) { const R = this.show; this.g.net.send({ t: 'fvR', g: R.g, s, n: R.n, of: R.of }); }
  hearReplay(q) { const n = this.g.net, v = this.view, m = this.match; if (this.host || !q || (n.hostId && q.f !== n.hostId) || !m || m.phase !== 'goal' || this.state !== 'match' || !(q.g >= 0)) return; if (!this.show && q.s) { this.show = { g: +q.g, n: 0, of: 0, mine: this.me < 0, at: this.t, hint: 'TAP TO SKIP' }; if (v && v.replay && v.replay()) this.replay = { t: 0 }; } const R = this.show; if (R && R.g === q.g) this.tally(floor(N0(q.n, 0, 20, 0)), floor(N0(q.of, 0, 20, 0))); }
  tally(n, of) { const R = this.show; R.n = n; R.of = of; R.hint = R.mine && !this.replay ? (of > n && this.me >= 0 ? `WAITING FOR THE OTHERS: ${n} OF ${of} SKIPPED` : '') : 'TAP TO SKIP'; }
  enough() { const R = this.show; if (this.t - R.at < 0.4) return; if (this.replay) this.endReplay(); if (R.mine) { this.tally(R.n, R.of); return; } R.mine = true; if (this.host) this.skipped(this.g.net.id); else { this.tally(max(1, R.n), R.of); this.g.net.send({ t: 'fvK', to: this.g.net.hostId, g: R.g }); } }
  // (the host's: somebody's seen enough, or gone)
  skipped(id) { const R = this.show; if (!R || !this.host || !R.seen) return; const L = this.playing(); if (L.includes(id)) R.seen.add(id); const n = L.filter(p => R.seen.has(p)).length; if (n === R.n && L.length === R.of) return; this.tally(n, L.length); this.tellReplay(0); if (n && n >= L.length && this.match.phase === 'goal') this.match.skip(); }
  shown() { if (this.replay) this.endReplay(); this.show = null; this.replayAt = 0; if (this.match) this.match.o.goalT = GOALT; }
  tickReplay(dt) { this.view.update(dt, this.match, this.me); if (!this.view.replaying) this.endReplay(); }
  endReplay() { if (this.view && this.view.skipReplay) this.view.skipReplay(); this.replay = null; if (this.show) this.tally(this.show.n, this.show.of); else if (!this.room && this.match && this.match.phase === 'goal') this.match.skip(); }
  toHalf() { const m = this.match, T = (k) => [0, 1].map(s => m.men.filter(q => q.side === s).reduce((a, q) => a + q.st[k], 0)), R = [['SHOTS', 'shots'], ['SAVES', 'saves'], ['MEGS', 'megs'], ['TACKLES', 'tackles'], ['FOULS', 'fouls']].map(([n, k]) => [n, ...T(k)]); this.go('half'); this.hud.mode(''); this.letGo(); this.hud.half({ score: m.score, names: this.names(), rows: R, solo: !this.room, line: pick(['Oranges for everybody, pies for the brave', 'Somebody\'s found a flask', 'A team talk, mostly breathing']) }); this.say('half'); }
  // the numbers, for the board and each player's page (js/stats.js): the host's word, once
  // who scored: a room's host has seen every one, so theirs is the list everybody shows (somebody who came in late missed some). If it still isn't what the
  // score says, nobody's named rather than the wrong lot. The shoot-out isn't in it: the match says those are 'penres', never 'goal'
  tellGoals() { if (this.room && this.host && this.N) this.g.net.send({ t: 'fvG', g: this.goals.slice(-60).map(g => [g.side, g.slot, g.own ? 1 : 0, g.at]) }); }
  hearGoals(q) { const n = this.g.net, L = q && q.g; if (this.host || !this.match || (n.hostId && q.f !== n.hostId) || !Array.isArray(L) || L.length > 60) return;
    if (!L.every(x => Array.isArray(x) && (x[0] === 0 || x[0] === 1) && Number.isInteger(x[1]) && x[1] >= -1 && x[1] < MEN && typeof x[3] === 'string' && /^\d{1,2}(\+\d{1,2})?'$/.test(x[3]))) return;
    const was = this.goals; this.goals = L.map(([side, slot, own, at], i) => ({ side, slot, own: !!own, at, n: was[i] && was[i].slot === slot ? was[i].n : this.who(slot) || 'NOBODY SAW' })); }
  scorers(score) { const L = [0, 1].map(s => this.goals.filter(g => g.side === s)); if (L.some((l, s) => l.length !== score[s])) return [[], []];
    return L.map(l => [...l.reduce((M, g) => { const n = g.n + (g.own ? ' (OG)' : ''); return M.set(n, (M.has(n) ? M.get(n) + ', ' : '') + g.at); }, new Map())].map(([n, t]) => `${n} ${t}`)); }
  count() { if (!this.room || !this.host || !this.done) return; const m = this.match, N = this.N; reportGame(this.g.net, 'fives', N.shirts.map((p, s) => p ? { id: p, w: this.done.won === (s < SIDE ? 0 : 1) ? 1 : 0, gl: m.men[s].st.goals, as: m.men[s].st.assists, mg: m.men[s].st.megs, sv: m.men[s].st.saves, mvp: this.done.motm === s ? 1 : 0 } : null).filter(Boolean)); }
  toFull() {
    const m = this.match, d = this.done || { won: m.won, score: m.score, marks: m.marks(), motm: 0 }; if (!this.done) this.done = d; this.go('full'); this.aim([...this.sides[0], ...this.sides[1]]); this.covered = true; this.still = true; this.hud.mode(''); const w = d.won === this.side, mm = d.motm, q = m.men[mm], st = q.st, bits = [[st.goals, 'goal'], [st.assists, 'assist'], [st.megs, 'nutmeg'], [st.saves, 'save'], [st.tackles, 'tackle']].filter(x => x[0]).slice(0, 3).map(([n, t]) => `${n} ${t}${n > 1 ? 's' : ''}`).join(', ');
    if (this.cup && this.tie && !this.tie.said) { this.tie.said = true; Cup.played(this.cup, m.score[0], m.score[1], d.pens || null); Cup.save(this.cup); }
    this.queue = this.room && this.N ? [...this.N.shirts.filter((p, s) => p && d.won === (s < SIDE ? 0 : 1)), ...this.folk().filter(p => !this.N.shirts.includes(p))] : [];
    const G = this.scorers(m.score), full = { title: d.won < 0 ? 'A DRAW' : this.me < 0 ? 'FULL TIME' : w ? 'YOU WON' : 'YOU LOST', names: this.names(), score: m.score, pens: d.pens, goals: G, motm: { slot: mm, id: q.id, name: this.who(mm), why: bits || 'Ran about a lot, ate nothing', mark: d.marks[mm].toFixed(1) }, sides: this.sides, who: this.info_.names, marks: d.marks.map(v => v.toFixed(1)), career: this.career(), rival: endLine(),
      btns: this.cup ? [['leave', 'MAIN MENU'], ['cup', 'TO THE CUP', 'go']] : this.host ? [['leave', this.room ? 'LOBBY' : 'MAIN MENU'], ['sides', 'NEW SIDES'], ['again', 'AGAIN', 'go']] : [['leave', 'LOBBY'], ...(KitPage ? [['kit', 'YOUR KIT']] : [])], wait: this.host ? '' : 'Again when the host says so' }; this.fullWas = () => full; if (!this.kitUp) this.hud.full(full); }

  dispose() {
    if (BEHIND.rest === this.restFn) BEHIND.rest = null; this.noKit(); this.endMatch(); this.unready(); if (this.N) this.N.dispose(); this.N = null; for (const p of this.people.values()) try { p.dispose(); } catch (e) { console.warn('fives people', e); } this.people.clear(); if (this.prize) { this.prize.removeFromParent(); this.prize.geometry.dispose(); this.prize.material.dispose(); this.prize = null; } this.tags.dispose(); this.snd.dispose(); this.hud.dispose(); for (const f of this.offs) f(); const n = this.g.net; if (n && this.mk) n.makeAvatar = this.mk; this.g.player.rig.visible = true; document.body.classList.remove('fives', 'padnav'); this.state = ''; }
}
// when a goal went in, as a football match says it: a half's 45 minutes whatever length was picked, then what's added on, and NEXT GOAL WINS after all that
function minute(half, clock, len, late) { const n = max(1, ceil(clock * 45 / len)), b = half === 1 ? 0 : 45; return half === 3 ? `90+${late + max(1, ceil(clock / 4))}'` : n > 45 ? `${b + 45}+${n - 45}'` : `${b + n}'`; }
function hold() { return { on: false, t: 0, rel: false, off: false, lob: 0, thr: 0 }; }
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
