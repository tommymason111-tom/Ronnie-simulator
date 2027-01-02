// ROCKET LEAGUE: THE MODE (docs/salad.md). The menu, a page at a time, then the match (sim.js) at a steady sixty steps a second whatever the screen
// does, what happens passed on to the view (view.js), the page (hud.js) and the sounds (sound.js). In a room the host has the menu and everybody else
// sees the page they're on; then everybody's in their own car, and js/salad/net.js steps it, so everybody's on the same match.
//   ready() (main.js, while the place is being made) then start(g) -> { update(dt), viewCam(), covered, still, resting(), dispose() }
// (main.js holds it as director.fives, as it does KICK ABOUT: one match on at a time, and the page, the pause and the frame treat them alike)
import { getJs } from '../getjs.js';
import { rollSky, skyOf } from '../skyroll.js';
import { record as rival, endLine, newGame as newRivals } from '../rivals.js';
import * as THREE from 'three';
import { Match, BOWL, DRIVE, SEATS } from './sim.js';
import { spin, spinner } from './spin.js';
import { CARS, LEVELS, OPTS } from './data.js';
import { carOf, myCar } from './garage.js';
const hornOf = (c) => (c.kit && c.kit.horn) || carOf(c.car || c.id).horn;      // (one that's been fitted at DYLAN'S DINGERS, or the one it came with)
import { locker } from './locker.js';
import * as G3 from '../garage3d.js';
import { drills } from './practicepage.js';
import { makeHud, loadCss, loadPics, picsIn, nameOf, COL, PAGES } from './hud.js';
import { makeSounds } from './sound.js';
import { makeNet } from './net.js';
import { readPad, onPad, rumble, padDir, padMenu } from '../fives/pad.js';
import { sfx, initAudio } from '../audio.js';
import { roomOpts, optNum, setNum } from '../roomopts.js';
import { newGame } from '../progress.js';
import { reportGame } from '../stats.js';
import { bowl, ARENAS } from '../levels/bowl.js';
import { level } from './bots.js';
import { LINES } from './lines.js';
import { MODES, RULES, READY, clean, mode, dice } from './rules.js';
import { POWER } from './power.js';
import { narrator } from '../narrator.js';
import { fetchSalad } from '../voices.js';

const DT = 1 / 60, ALL = Object.keys(CARS), KEY = 'rs_salad', { min, max, abs, hypot, random, floor, ceil } = Math, pick = (l) => l[floor(random() * l.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }, store = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
const cleanOpts = (o = {}) => ({ n: [1, 2, 3, 4, 5].includes(+o.n) ? +o.n : 3, mins: [2, 3, 5].includes(+o.mins) ? +o.mins : OPTS.mins, level: LEVELS[+o.level] ? +o.level : OPTS.level, mode: mode(o.mode), rules: clean(o.rules), arena: o.arena === 'any' || ARENAS.some(a => a.id === o.arena) ? o.arena : ARENAS[0].id });
// what a match is told about how it's played, out of all that ('any': one of the three)
const where = (a) => (a === 'any' ? pick(ARENAS).id : a);
const toMatch = (o) => ({ mins: o.mins, level: o.level, mode: o.mode, rules: o.mode === 'custom' ? o.rules : {}, arena: where(o.arena) });
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
// how long everybody's waited for before it's off without them (s); when a goal's shown again, how long it takes; how long after the last kick the scores come up
const WAIT = 7, AGAIN = 1.5, OVER = 5.2, COOL = 4;
const SAY = { goal: ['BURIED IT!', 'TOP BIN!', 'SALAD DAYS!', 'DRESSED FOR IT!', 'FIVE A DAY!'], own: ['WRONG BOWL!', 'WHOSE SIDE ARE YOU ON?'], save: ['GET OUT OF IT!', 'NOT TODAY!', 'KEPT OUT!'] };
let View = null;
export async function ready() { loadPics(); try { fetchSalad(); } catch (e) {} const [v] = await Promise.all([getJs('salad/view.js'), loadCss()]); View = v; const id = window.ronnieMP && window.ronnieMP.net && window.ronnieMP.net.char; v.prefetch([myCar(CARS[id] ? id : load().id || 'ronnie')]); await picsIn(900); return { start }; }
export function start(g) { return new Salad(g); }

class Salad {
  constructor(g) {
    this.g = g; const net = g.net; this.room = !!(net && net.connected); this.saved = load(); this.o = cleanOpts(this.saved.o); const mine = CARS[net && net.char] ? net.char : null; this.char = (!this.room && CARS[this.saved.id] ? this.saved.id : mine) || 'ronnie';
    this.state = ''; this.t = 0; this.st = 0; this.acc = 0; this.ev = []; this.me = -1; this.match = null; this.view = null; this.N = null; this.info = null; this.covered = true; this.still = true; this.ballCam = this.saved.ball !== 0; this.quiet = false; this.padB = false; this.count_ = 0; this.replayAt = 0; this.goals = []; this.map = new Map(); this.here = new Set(); this.key_ = ''; this.busy = 0; this.lt = 0;
    this.cam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.12, 260); this.cam.position.set(0, 9, 34); this.cam.lookAt(0, 0, 0); this.vo = { ball: true, cam: this.cam };
    const B = () => ({ on: false, hit: false }); this.C = { x: 0, y: 0, keys: new Set(), boost: B(), jump: B(), slide: B(), use: B() }; this.tab = this.from = 'game'; this.prac = false; this.told_ = ''; this.I = { x: 0, y: 0, gas: 0, boost: 0, jump: 0, slide: 0, use: 0 }; this.L = { x: 0, y: 0 }; this.S_ = spinner(); this.coolT = 0; this.wj = 0; this.said = new Map(); this.botAt = 0; this.wasSup = false; this.spoke = 0;
    document.body.classList.add('fives', 'salad'); if (g.touch) g.touch.show(false); g.player.rig.visible = false;
    this.mk = net ? net.makeAvatar : null; if (net) { net.makeAvatar = null; for (const p of net.players.values()) if (p.avatar && p.avatar.impVis) p.avatar.impVis(false); }      // (nobody's drawn as themselves walking about)
    this.lk = locker(this); this.dr = drills(this); this.hud = makeHud({ board: () => this.board(), down: (k) => this.down(k), up: (k) => this.up(k), stick: (x, y) => { this.C.x = x; this.C.y = y; }, act: (n, v) => this.act(n, v), look: (x, y) => { this.L.x = x; this.L.y = y; }, quick: (i) => this.quick(i), kept: (v) => { this.saved.qc = v ? 1 : 0; this.keep(); }, qc: !!this.saved.qc, blip: (go) => { initAudio(); sfx(go ? 'ready' : 'tap', null, 0.4); } }); this.snd = makeSounds();
    this.offs = []; const on = (e, f) => { window.addEventListener(e, f, true); this.offs.push(() => window.removeEventListener(e, f, true)); }; on('keydown', (e) => this.key(e, true)); on('keyup', (e) => this.key(e, false)); on('blur', () => this.letGo()); on('visibilitychange', () => { if (document.hidden) { this.letGo(); if (this.N) this.N.rest(); } }); on('resize', () => this.fit()); this.fingerT = 0; on('pointerdown', () => { this.fingerT = performance.now(); }); this.offs.push(onPad((k, d, gone) => this.padKey(k, d, gone))); this.fit();
    if (this.room) { const was = net.on.host; net.on.host = (m, p) => { if (was) was(m, p); if (this.state === 'garage' && !this.N && !net.host) this.join(); }; this.offs.push(() => { net.on.host = was; }); }      // (whoever had the room before is back, and has the menu)
    if (this.room) for (const [k, f] of [['sbHi', (q, p) => { if (p) this.tellMenu(p.id); }], ['sbR', (q, p) => { if (p) { if (!q.w) this.here.add(p.id); this.lk.heard(p.id, q); } }], ['sbQ', (q, p) => this.heard(q, p)]]) { const was = net.on[k]; net.on[k] = f; this.offs.push(() => { if (was) net.on[k] = was; else delete net.on[k]; }); }
    this.g3 = { lend: G3.ofGame(g.renderer), match: true, alive: () => this.state === 'garage' };      // (your car stood in a real one, drawn with the game's own renderer while this page covers it)
    if (this.room) this.ofRoom(); if (!this.room || net.host) this.garage(); else this.join();
  }
  get host() { return !this.room || !!this.g.net.host; }
  viewCam() { return this.cam; }
  fit() { this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  go(s) { if (s !== 'garage') G3.off(); this.state = s; this.st = 0; }
  who(s) { const c = this.match && this.match.cars[s]; return (this.info && this.info.names && this.info.names[s]) || (c ? nameOf(c.id) : ''); }
  whoAll() { return Array.from({ length: 10 }, (_, s) => (this.match && this.match.cars[s] ? this.who(s) : '')); }

  // ---------------------------------------------------------------- the menu: which game, where, and the rest, a page each (hud.js menu); your car's page is off the bottom of all three. What's picked is got ready behind it
  garage() { this.endMatch(); if (this.N) this.N.dispose(); this.N = null; this.go('garage'); this.covered = true; this.still = true; this.hud.mode(''); this.tab = this.from = 'game'; this.prac = false; this.told_ = ''; this.sort(); this.shop(); this.tellMenu(); }
  // (`tab`: a page of the menu, its silly rules, or your car's: cars (locker.js has its pages). `from`: the page of the menu that your car's goes back to)
  shop() {
    if (this.lk.page(G3)) return; const guest = this.guest ? String(this.g.net.hostName || 'The host').slice(0, 20) : ''; if (this.tab === 'rules') this.hud.rules({ o: this.o, say: this.told_, guest }); else this.hud.menu({ page: this.tab, id: this.char, o: this.o, prac: this.prac, room: this.room, guest }); }
  get guest() { return this.room && !this.g.net.host; }
  sort() { this.lk.roll(); if (this.room) { const L = this.folk().slice(0, SEATS * 2).map(p => (p === this.g.net.id ? this.char : this.charOf(p))); this.sides = [0, 1].map(s => L.filter((_, i) => i % 2 === s)); } else { const n = this.o.n, L = shuffle(ALL.filter(x => x !== this.char)); this.sides = [[this.char, ...L.slice(0, n - 1)], L.slice(n - 1, n * 2 - 1)]; } this.get([...this.sides[0], ...this.sides[1]]); }
  act(n, v) {
    if (this.lk.act(n, v) || this.dr.act(n, v)) return; const menu = this.state === 'garage';
    // (back's always one page back: only the first page's leaves)
    if (n === 'back' && menu && this.tab !== 'game') { this.tab = this.tab === 'cars' ? this.from : this.tab === 'opts' ? 'where' : this.tab === 'where' && this.o.mode === 'custom' && !this.prac ? 'rules' : 'game'; if (this.tab === 'game') this.prac = false; this.moved(); return; } if (n === 'back' || n === 'leave') { this.g.leave(); return; }
    if (n === 'tab') { if (v === 'cars') { if (this.tab !== 'cars') this.from = this.tab; } else if (this.guest) return; this.tab = v; this.moved(); return; }
    if (n === 'garage') { if (!this.guest) this.garage(); return; } if (n === 'skip') { this.skip(); return; } if (this.guest) return;      // (the rest's the host's)
    if (n === 'pick') { this.prac = false; this.set_('mode', v); this.tab = this.o.mode === 'custom' ? 'rules' : 'where'; this.moved(); return; } if (n === 'prac') { this.prac = true; this.tab = 'where'; this.moved(); return; } if (n === 'next') { this.tab = 'where'; this.moved(); return; }
    if (n === 'at') { this.set_('arena', v); if (this.prac) { this.dr.act('practice'); return; } this.tab = 'opts'; this.moved(); return; }
    if (n === 'rule' || n === 'set' || n === 'dice' || n === 'clear') { let R = { ...this.o.rules }; if (n === 'rule') { const r = RULES.find(q => q.k === v); if (!r) return; R[v] = ((R[v] || 0) + 1) % r.of.length; this.told_ = `${r.name}: ${r.line}`; } else { R = n === 'set' ? (READY[+v] || [])[1] : n === 'dice' ? dice(random) : {}; this.told_ = n === 'set' ? `${READY[+v][0]}, ready to go` : n === 'dice' ? 'Good luck with that' : 'Back to normal'; } this.o = cleanOpts({ ...this.o, mode: 'custom', rules: R }); this.keep(); this.moved(); return; }
    if (n === 'car' && CARS[v] && !this.room) { const was = this.char; this.char = v; const s = this.sides; for (const S of s) S.forEach((x, i) => { if (x === v) S[i] = was; }); s[0][0] = v; this.get([...s[0], ...s[1]]); this.keep(); this.shop(); if (this.snd) this.snd.horn(carOf(myCar(v)).horn, null, 0.5); return; }
    if (n === 'opt') { const [k, x] = String(v).split('='); this.set_(k, x); this.moved(); return; }
    if (n === 'go') { if (this.room) this.deal(); else this.begin({ id: 1 + floor(random() * 1e8), seed: 1 + floor(random() * 1e9), sides: this.sides, opts: toMatch(this.o), names: null, sky: rollSky() }); return; }
    if (n === 'again') { if (!this.room) this.sort(); this.act('go'); } }
  // where it is, if it's 'any of them': wherever's up behind the menu already (practice's)
  place() { return this.o.arena === 'any' ? bowl.arena || ARENAS[0].id : this.o.arena; }
  // one thing about how it's played: kept, and the place got ready behind the menu
  set_(k, x) { this.o = cleanOpts({ ...this.o, [k]: k === 'mode' || k === 'arena' ? x : +x }); if (k === 'arena') { this.want = 'arena'; this.wantAt = this.t; } if (k === 'n' && !this.room) this.sort(); this.keep(); }
  moved() { this.shop(); this.tellMenu(); }
  // (on your own it's kept on this phone. In a room it's the room's own options, and everybody's told)
  keep() {
    if (!this.room) this.saved.o = this.o; else if (this.host) { const o = this.o, R = window.ronnieMP, c = o.mode === 'custom', i = c ? READY.findIndex(r => JSON.stringify(clean(r[1])) === JSON.stringify(o.rules)) : -1; if (c && i < 0) this.saved.o = { ...cleanOpts(this.saved.o), rules: o.rules }; setNum('sbn', o.n); setNum('sbmin', o.mins); setNum('sblev', o.level); setNum('sbmode', !c ? MODES.findIndex(m => m.id === o.mode) : 3 + (i < 0 ? READY.length : i)); setNum('sbar', o.arena === 'any' ? ARENAS.length : ARENAS.findIndex(a => a.id === o.arena)); this.g.net.send({ t: 'ropts', o: { ...roomOpts }, lock: R && R.locked ? 1 : 0 }); }
    if (!this.room) this.saved.id = this.char; this.saved.ball = this.ballCam ? 1 : 0; store(this.saved); }
  // in a room, the page the host's on and what they've picked: as `sbS`, which is only ever listened to from the host (net.js), with nobody in a seat yet. (A game from before all this lets it go by, and waits)
  tellMenu(to) { if (!this.room || !this.host || this.state !== 'garage') return; const t = this.tab; this.g.net.send({ t: 'sbS', to, sh: [], info: { menu: { p: PAGES.includes(t) || t === 'rules' ? t : this.from, o: this.o } } }); }
  menued(q) {
    if (this.host || !q || typeof q !== 'object') return; const p = PAGES.includes(q.p) || q.p === 'rules' ? q.p : 'game', at = this.o.arena; this.o = cleanOpts(q.o && typeof q.o === 'object' ? q.o : {}); this.from = p; this.prac = false;
    if (this.state !== 'garage') { this.endMatch(); this.go('garage'); this.covered = this.still = true; this.hud.mode(''); this.tab = p; this.sort(); } else { if (this.o.arena !== at) { this.want = 'arena'; this.wantAt = this.t; } if (!PAGES.includes(this.tab) && this.tab !== 'rules') return; this.tab = p; } this.shop(); }      // (somebody looking at their car's left to it)
  // THE SKY (the owner, 2027-01-01: "I just want it random"): rolled as a match starts by whoever's hosting, told with everything else about it, the same for the whole room. Nothing picks it
  sky(name) { name = skyOf(name); const w = window.__weather; if (w && w.setSky && w.skyName !== name) w.setSky(name); bowl.sky(name); }
  // these cars: fetched, made and drawn once out of sight, so nothing's left to do when they're wanted. (`key_`: what's up; asked again before it's done, the last asked wins)
  get(ids) { this.want = ids.join(); this.wantAt = this.t; }
  // (arena: the match's own once there is one. It was this phone's own pick, so a joiner whose car changed while they were loading was sent back to theirs, and everybody else was somewhere else)
  async build(m, arena = this.info ? this.info.opts.arena : this.o.arena) {
    if (arena === 'any') arena = this.place();
    const ball = this.lk.dress(m), ids = m.cars.filter(Boolean).map(c => c.car), kits = m.cars.filter(Boolean).map(c => c.kit), k = m.cars.map(c => (c ? c.car + (c.kit ? JSON.stringify(c.kit) : '') : '')).join() + arena + ball, my = ++this.busy; await bowl.swap(arena); if (my !== this.busy || this.state === '') return false; if (this.info) this.sky(this.info.sky); await View.forMatch(ids, kits); if (my !== this.busy || this.state === '') return false; const v = this.view || (this.view = new View.View(this.g)); await View.warm(this.g.renderer); if (my !== this.busy || this.state === '') return false; v.crew(m, this.whoAll(), COL); v.kick(ball); this.snd.horns(m.cars.filter(Boolean).map(hornOf));
    // (practice from the garage: your car, this ball and this place have all been drawn behind it already, so it's straight in)
    const got = this.dr.P && this.drawn && this.up_ && this.up_[0] === arena + ball && ids.every(id => this.up_[1].includes(id)); if (got) this.key_ = '';
    if (!got && (this.key_ !== k || !this.drawn)) { const R = this.g.renderer, all = [], off = []; v.root.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; all.push(o); } if (!o.visible) { o.visible = true; off.push(o); } }); try { if (R.compileAsync) await Promise.race([R.compileAsync(this.g.scene, this.cam), new Promise(r => setTimeout(r, 2500))]); if (this.state !== '' && this.covered && document.body.classList.contains('ready')) R.render(this.g.scene, this.cam); } catch (e) { console.warn('salad warm', e); } for (const o of all) o.frustumCulled = true; for (const o of off) o.visible = false; this.key_ = k; this.drawn = true; this.up_ = [arena + ball, ids]; }
    return my === this.busy && this.state !== ''; }

  // ---------------------------------------------------------------- the match
  async begin(info) {
    newRivals(); this.set = false; this.info = info; if (this.room) this.o = cleanOpts({ ...this.o, mins: info.opts.mins, level: info.opts.level, mode: info.opts.mode, ...(info.opts.mode === 'custom' ? { rules: info.opts.rules } : {}), arena: this.host ? this.o.arena : info.opts.arena }); this.match = new Match({ seed: info.seed, sides: info.sides, opts: info.opts }); this.match.ghost = this.room && !this.host; this.goals = []; this.count_ = 0; this.replayAt = 0; this.overAt = 0; this.ev.length = 0; this.acc = 0; this.me = this.room ? (this.N ? this.N.me : -1) : 0; if (this.N) { this.N.m = this.match; this.N.info = info; this.N.heard = 0; } if (info.drill) this.dr.begin(this.match);
    this.covered = this.still = true; if (this.view) this.view.pod.stop(); if (this.state !== 'wait') { this.go('wait'); if (this.room) { this.hud.mode(''); this.hud.wait('ROCKET LEAGUE', 'Everybody\'s getting in their car'); } } await this.lk.wait(info); if (this.info !== info) return; if (!this.room && bowl.arena !== info.opts.arena) this.hud.wait('ROCKET LEAGUE', `Off to ${(ARENAS.find(a => a.id === info.opts.arena) || ARENAS[0]).name}`); if (await this.build(this.match, info.opts.arena)) this.ready_(); }
  // everything's made: say so, or it's off. (again: somebody turned out to be in another of their cars, or in another seat)
  ready_() { if (this.set) return; this.set = true; if (this.room && !this.host) this.lk.tell(true); if (!this.room) this.toPlay(); }
  again() { if (this.state === 'wait') this.set = false; this.build(this.match).then(ok => { if (ok) this.ready_(); }); }
  toPlay() { if (this.view) this.view.pod.stop(); if (this.state === 'match') return; if (this.dr.P) { if (this.view) { this.view.endReplay(); this.view.fresh = true; } this.hud.looking(this.ballCam); this.dr.play(); return; } newGame(); this.go('match'); this.covered = false; this.still = false; this.hud.hide(); this.hud.names('ORANGES', 'BLUES'); this.hud.mode(this.me >= 0 ? 'play' : 'watch', this.me >= 0 ? '' : 'YOU\'RE WATCHING THIS ONE'); this.hud.looking(this.ballCam); if (this.view) { this.view.fresh = true; this.view.tape.clear(); this.view.endReplay(); } this.count_ = 0; if (this.match.phase === 'count' && this.me >= 0) this.hud.cap(`${carOf(this.match.cars[this.me].car || this.match.cars[this.me].id).name}. Get the ball in ${this.me < SEATS ? 'the BLUE' : 'the ORANGE'} net.`, 3.4); }
  endMatch() { this.busy++; this.dr.end(); this.match = null; this.info = null; this.set = false; this.replayAt = 0; if (this.view) { this.view.endReplay(); this.view.pod.stop(); } this.snd.car(false); this.snd.crowd(0); }

  // ---------------------------------------------------------------- in a room: the host deals everybody a seat, bots have what's left, and it's off once they've all said they're there
  folk() { const n = this.g.net; return [n.id, ...n.players.keys()].filter(Boolean); }
  charOf(p) { const n = this.g.net, c = p === n.id ? n.char : (n.players.get(p) || {}).char; return ALL.includes(c) ? c : pick(ALL); }
  nickOf(p) { const n = this.g.net; return String((p === n.id ? n.name : (n.players.get(p) || {}).name) || 'SOMEBODY').slice(0, 12).toUpperCase(); }
  // (the room's one list of ways to play: the modes, some silly rules that are ready made, and the host's own from their garage)
  roomMode(i) { if (i > 0 && i < 3) return { mode: MODES[i].id }; if (i >= 3 && i < 3 + READY.length) return { mode: 'custom', rules: READY[i - 3][1] }; if (i === 3 + READY.length) return { mode: 'custom', rules: cleanOpts(this.saved.o).rules }; return { mode: 'normal' }; }
  ofRoom() { this.o = cleanOpts({ n: optNum('sbn'), mins: optNum('sbmin'), level: optNum('sblev'), ...this.roomMode(optNum('sbmode')), arena: (ARENAS[optNum('sbar')] || { id: 'any' }).id }); }
  deal() {
    const F = shuffle(this.folk()).slice(0, 10), n = max(this.o.n, ceil(F.length / 2)), seats = new Array(10).fill(null), ids = [[], []], names = new Array(10).fill(null); F.forEach((p, i) => { const s = i % 2 * SEATS + (i >> 1); seats[s] = p; ids[i % 2][i >> 1] = this.charOf(p); names[s] = this.nickOf(p); });
    const used = new Set([...ids[0], ...ids[1]]), B = shuffle(ALL.filter(x => !used.has(x))); for (let i = 0; i < n; i++) for (const L of ids) if (!L[i]) L[i] = B.pop() || pick(ALL);
    this.endMatch(); this.here.clear(); const info = { id: 1 + floor(random() * 1e8), seed: 1 + floor(random() * 1e9), sides: ids, opts: toMatch(this.o), names, go: false, sky: rollSky(), ...this.lk.deal(seats, ids) }; if (this.N) this.N.dispose(); this.N = null; this.match = new Match({ seed: info.seed, sides: ids, opts: info.opts }); this.N = this.net(seats, info); this.go('wait'); this.covered = true; this.hud.mode(''); this.hud.wait('ROCKET LEAGUE', 'Everybody\'s getting in their car'); this.begin(info); }
  net(seats, info) { return makeNet({ net: this.g.net, match: this.match, seats, info, onInfo: (i, s) => this.told(i, s), onHost: (h) => this.handed(h) }); }
  join() { this.match = new Match({ seed: 1, sides: [['ronnie'], ['tommy']], opts: {} }); this.N = this.net([], {}); this.lk.tell(); this.go('wait'); this.hud.mode(''); this.hud.wait('ROCKET LEAGUE', `${String(this.g.net.hostName || 'The host').slice(0, 20)} has the keys`); }
  told(i) {
    if (i && typeof i === 'object' && i.menu) { this.menued(i.menu); return; }
    if (!i || typeof i !== 'object' || !Array.isArray(i.sides) || i.sides.length !== 2 || !i.sides.every(L => Array.isArray(L) && L.length <= SEATS)) return; const sides = i.sides.map(L => L.map(id => (ALL.includes(id) ? id : null))), names = Array.isArray(i.names) && i.names.length === 10 ? i.names.map(n => (typeof n === 'string' ? n.slice(0, 12) : null)) : null, c = cleanOpts(i.opts); if (!sides[0].some(Boolean) && !sides[1].some(Boolean)) return;
    if (this.info && this.info.id === +i.id && this.match) { this.info.names = names; this.info.sides = sides; this.info.go = !!i.go; Object.assign(this.info, this.lk.tidy(i)); this.me = this.N.me; let ch = false; sides.forEach((L, s) => { for (let k = 0; k < SEATS; k++) { const x = this.match.cars[s * SEATS + k], id = L[k] || null; if ((x ? x.id : null) !== id) { this.match.seat(s * SEATS + k, id); ch = true; } } }); if (ch) this.again(); else if (this.view) this.view.names.say(this.whoAll(), COL); return; }
    this.endMatch(); this.go(''); this.state = 'told'; this.begin({ id: +i.id || 0, seed: +i.seed || 1, sides, opts: toMatch(c), names, go: !!i.go, sky: skyOf(i.sky), ...this.lk.tidy(i) }); }
  handed(now) { if (!now) return; if (this.state === 'garage') { if (this.N) this.N.dispose(); this.N = null; this.sort(); this.moved(); return; } if (!this.info) { this.garage(); return; } if (this.state === 'wait') { this.deal(); return; } if (this.state === 'full') this.toFull(); this.hud.msg('YOU\'RE THE HOST NOW', '', 'info', 2, 2); }
  // somebody who's come in late has a bot's car, or one of their own if there's room; somebody who's gone takes their name with them
  late() { const N = this.N; if (!N || !this.host || !this.info || this.state !== 'match') return; const nm = this.info.names || (this.info.names = new Array(10).fill(null)); let ch = false; nm.forEach((x, s) => { if (x && !N.seats[s]) { nm[s] = null; ch = true; } });
    for (const p of this.folk()) if (!N.seats.includes(p)) { const c = [0, 1].map(s => N.seats.slice(s * SEATS, s * SEATS + SEATS).filter(Boolean).length), s = c[0] <= c[1] ? 0 : 1; let k = -1; for (const own of [true, false]) for (const q of [s, 1 - s]) for (let i = 0; i < SEATS && k < 0; i++) { const a = q * SEATS + i; if (!N.seats[a] && !!this.match.cars[a] === own) k = a; } if (k < 0) break; const id = this.charOf(p); this.match.seat(k, id); this.info.sides[k < SEATS ? 0 : 1][k % SEATS] = id; if (this.info.lk) this.info.lk[k] = this.lk.of(p); for (const L of this.info.sides) for (let i = 0; i < L.length; i++) if (L[i] === undefined) L[i] = null; nm[k] = this.nickOf(p); N.seats[k] = p; N.sit(k, p); ch = true; break; }
    if (ch) { this.me = N.me; N.tellAll(); this.build(this.match); } }

  // ---------------------------------------------------------------- the buttons
  down(k) { initAudio(); const C = this.C; if (this.state !== 'match') return; if (k === 'cam') { this.ballCam = !this.ballCam; this.hud.looking(this.ballCam); if (!this.ballCam && this.hud.touchy() && !this.saved.look) { this.saved.look = 1; this.hud.cap('Drag the screen to look round', 3); } this.keep(); return; } const b = C[k]; if (b) { b.on = true; b.hit = true; if (k === 'jump') buzz(8); } }
  up(k) { const b = this.C[k]; if (b) b.on = false; }
  letGo() { const C = this.C; C.keys.clear(); C.x = C.y = 0; this.L.x = this.L.y = 0; for (const k of ['boost', 'jump', 'slide', 'use']) { C[k].on = C[k].hit = false; } this.hud.drop(); }
  // ---- quick chat: four things to say (hud.js QUICK), shown top left to everybody. In a room it's the number that's sent, never words; the host's says it for the bots
  quick(i) { if (this.state !== 'match' || this.me < 0) return false; const w = this.wait_('me', 3); if (w) { this.coolT = this.t + w; return false; } this.hud.say(this.who(this.me), this.me < SEATS ? 0 : 1, i, true); this.snd.play('pad', null, 0.35); if (this.room) this.g.net.send({ t: 'sbQ', k: i }); else this.answer(i); return true; }
  // (three in four seconds from you, then it says how long till the next: it used to just say nothing. A couple more from anybody else, as the line can bunch theirs up. 0: go on)
  wait_(k, n) { const L = (this.said.get(k) || []).filter(t => this.t - t < COOL); this.said.set(k, L); if (L.length >= n) return max(0.01, COOL - (this.t - L[L.length - n])); L.push(this.t); return 0; }
  heard(q, p) { const N = this.N, k = q && Number.isInteger(q.k) && q.k >= 0 && q.k < 4 ? q.k : -1; if (k < 0 || !p || !N || this.state !== 'match') return; let s = N.seats.indexOf(p.id); if (Number.isInteger(q.s) && p.id === this.g.net.hostId && q.s >= 0 && q.s < 10 && !N.seats[q.s]) s = q.s; if (s < 0 || !this.match.cars[s] || this.wait_(p.id + s, 5)) return; this.hud.say(this.who(s), s < SEATS ? 0 : 1, k, false); this.snd.play('pad', null, 0.25); }
  // a bot with something to say: not often, and never two at once
  bot(s, k, odds, wait = 0.9) { if (!this.host || s < 0 || s === this.me || this.t < this.botAt || random() > odds || !this.match.cars[s] || (this.N && this.N.seats[s])) return; this.botAt = this.t + 5; const m = this.match; setTimeout(() => { if (this.match !== m || this.state !== 'match') return; this.hud.say(this.who(s), s < SEATS ? 0 : 1, k, false); this.snd.play('pad', null, 0.25); if (this.room) this.g.net.send({ t: 'sbQ', k, s }); }, (wait + random() * 0.7) * 1000); }
  answer(i) { const m = this.match, L = m.cars.filter(c => c && c.slot !== this.me); if (i === 3 && L.length) this.bot(pick(L).slot, 3, 0.25, 1.4); }
  // the narrator, now and then (lines.js). A line with no clip, or him turned off: nothing
  call(k, odds = 1) { const L = LINES[k]; if (!L || random() > odds || this.quiet) return; let l = pick(L); if (l === this.lastL) l = pick(L); this.lastL = l; this.spoke++; try { narrator.say(l, { now: true }); } catch (e) {} }
  // (a horn goes when its car scores, and on the podium. There was a button for it till 2.31.528: the owner had it taken off)
  toot(s) { const c = this.match && this.match.cars[s]; if (!c || this.covered) return; this.snd.horn(hornOf(c), s === this.me ? null : new THREE.Vector3(c.x, c.y, c.z), s === this.me ? 0.55 : 0.8); }
  key(e, d) { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) || this.state !== 'match' || document.body.classList.contains('paused')) return; const K = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'jump', ShiftLeft: 'boost', ShiftRight: 'boost', ControlLeft: 'slide', ControlRight: 'slide', KeyQ: 'slide', KeyC: 'cam', KeyE: 'use', KeyR: 'use', Tab: 'board', Digit1: 'q0', Digit2: 'q1', Digit3: 'q2', Digit4: 'q3' }[e.code]; if (this.dr.P && d && !e.repeat && this.dr.key(e.code)) { e.preventDefault(); e.stopPropagation(); return; } if (!K) return; e.preventDefault(); e.stopPropagation(); if (d && e.repeat) return; if (K[0] === 'q') { if (d) this.quick(+K[1]); return; } if (K === 'board') { if (d) this.hud.bd.flip(); return; } const C = this.C; if (K.length === 1) { d ? C.keys.add(K) : C.keys.delete(K); return; } this.hud.press(K, d); d ? this.down(K) : this.up(K); if (d && K === 'jump') this.skip(); }
  padPause(k) { const R = document.getElementById('pause'), at = [...R.querySelectorAll('.pback')].find(b => b.offsetWidth), on = document.getElementById('pause-resume'); if (k === 'start') on.click(); else padMenu(R, k, () => (at || on).click(), '#pause-resume'); }
  // (the pause menu's up on your own: the garage gives the game's canvas back, so the bowl can go round behind the menu; then your car's stood in it again)
  aside(on) { if (this.state !== 'garage') return; if (on) G3.off(); else this.shop(); }
  resting() { this.hush(true); const p = readPad(); this.padSeen(p); if (p) { const d = padDir(); if (d) this.padPause(d); } }
  hush(q) { if (q && !this.quiet) { this.letGo(); this.snd.car(false); } this.quiet = q; }
  padSeen(p) { const k = p && p.used > this.fingerT ? p.kind : ''; this.hud.pad(k); if (this.padB !== !!k) { this.padB = !!k; document.body.classList.toggle('padnav', !!k); } }
  padKey(k, d, gone) { if (gone) { this.letGo(); return; } if (document.body.classList.contains('paused')) { if (d) this.padPause(k); return; } if (k === 'start') { if (d) this.g.pause(); return; } if (this.hud.scr) { if (d && !this.lk.pad(k)) this.hud.nav(k); return; } if (this.dr.P && this.state === 'match' && ['up', 'down', 'left', 'right', 'l1', 'back'].includes(k)) { if (d) this.dr.pad(k); return; } if (k === 'back') { if (d && this.state === 'match') this.hud.bd.flip(); return; } const b = { a: 'jump', b: 'boost', x: 'slide', y: 'cam', l1: 'use', r1: 'boost' }[k]; if (!b) return; this.hud.press(b, d); d ? this.down(b) : this.up(b); if (d && k === 'a') this.skip(); }
  // a phone's stick is the pedal as well: pushed anywhere it goes (as hard as it's pushed), pulled back it brakes and then reverses, let go and it stops. (It drove itself till 2.31.519, the owner: "your car should not keep going if you let go")
  input() { const I = this.read(); I.spin = 0; if (!this.quiet && this.me >= 0 && this.match) this.spin(I, this.match.cars[this.me]); return I; }
  // SLIDE in the air turns it over, slowly, and it lands on its wheels: spin.js
  spin(I, c) { const thumb = this.hud.touchy() && !this.padB; if (spin(this.S_, I, c, this.match.g, { stick: thumb, level: () => level(this.match, c).y })) this.lk.flips++; }
  read() {
    const C = this.C, I = this.I, p = this.padNow; for (const k of ['boost', 'jump', 'slide', 'use']) { I[k] = C[k].on || C[k].hit ? 1 : 0; C[k].hit = false; } if (this.quiet) { I.x = I.y = I.gas = I.boost = I.jump = I.slide = I.use = 0; return I; }
    const K = C.keys, kx = (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0), ky = (K.has('u') ? 1 : 0) - (K.has('d') ? 1 : 0); if (this.padB && p) { const b = this.dr.P ? { r2: p.b.r2, l2: p.b.l2 } : p.b; I.x = p.lx || (b.right ? 1 : 0) - (b.left ? 1 : 0); I.y = -p.ly || (b.up ? 1 : 0) - (b.down ? 1 : 0); I.gas = (b.r2 || 0) - (b.l2 || 0); } else if (this.hud.touchy() && !kx && !ky) { I.x = C.x; I.y = C.y; I.gas = C.y < -0.5 && -C.y > abs(C.x) * 0.8 ? -1 : min(1, hypot(C.x, C.y) * 1.6); } else { I.x = kx; I.y = ky; I.gas = ky; } return I; }
  skip() { const m = this.match; if (!m) return; if (this.view && this.view.replaying) { if (this.view.rep.t < 0.3) return; this.view.endReplay(); this.mode_(); if (this.state === 'match' && m.phase === 'full') { this.overAt = this.t; return; } } if (!this.room && m.phase === 'goal' && m.pt > 1) m.pt = max(m.pt, m.opts.goalT - 0.05); }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    this.t += dt; this.st += dt; this.lk.tick(); const p = this.padNow = readPad(), H = this.hud; this.padSeen(p); this.hush(document.body.classList.contains('paused')); if (p && (this.quiet || H.scr)) { const d = padDir(); if (d) this.quiet ? this.padPause(d) : H.nav(d); }
    // (the sounds are made one a frame, behind the garage and the wait)
    if (this.state !== 'match' || this.t < 6) this.snd.step();
    if (this.state === 'garage') { if (this.want && this.t - this.wantAt > 0.25 && this.st > 0.3) { this.want = ''; this.build(new Match({ seed: 1, sides: this.sides, opts: {} }), this.o.arena); } return; }
    if (this.state === 'wait') { if (!this.set || !this.info) return; if (this.host && this.room) { const slow = this.folk().filter(x => x !== this.g.net.id && this.N.seats.includes(x) && !this.here.has(x)); if (!slow.length || this.st > WAIT) { this.info.go = true; this.N.tellAll(); this.toPlay(); } } else if (this.info.go) this.toPlay(); return; }
    if (this.state === 'full') { const V = this.view; if (V && V.pod.on && this.match) { const j = V.update(dt, this.match, this.me, this.vo); if (j >= 0) this.landed(j); this.snd.crowd(this.st > 2 && this.st < 14 ? 0.6 : 0.25); } return; }
    if (this.state !== 'match') return; const m = this.match; if (!m) return; if (this.room && (this.lt += dt) > 1) { this.lt = 0; this.late(); }
    if (m.phase === 'full' && !this.overAt) this.overAt = this.t + 2;      // (came in as it finished)
    const E = this.ev; E.length = 0; this.acc = min(this.acc + dt, DT * 4); while (this.acc >= DT) { this.acc -= DT; let L; if (this.room) { this.me = this.N.me; L = this.N.step(this.me >= 0 ? this.input() : null); } else { this.map.clear(); const I = this.input(); this.map.set(0, I); L = this.dr.P ? this.dr.step(this.map, I) : m.step(this.map); if (this.state !== 'match') return; } for (const e of L) E.push(e); }
    for (let i = 0; i < E.length; i++) try { this.on(E[i]); } catch (e) { console.warn('salad', E[i] && E[i].k, e); }
    if (this.replayAt && this.t > this.replayAt) { this.replayAt = 0; if (m.phase !== 'count' && m.phase !== 'play' && this.view.replay(this.lastSide)) { H.mode('watch', 'TAP TO SKIP'); H.msg(this.quip || 'AGAIN!', '', 'info', 1.4); } } const was = this.view.replaying; if (was && (m.phase === 'count' || m.phase === 'play')) { this.view.endReplay(); this.mode_(); }
    this.vo.ball = this.ballCam; { const f = !this.ballCam && (this.L.x || this.L.y); this.vo.finger = !!f; this.vo.rx = f ? this.L.x : p && !this.quiet ? p.rx : 0; this.vo.ry = f ? this.L.y : p && !this.quiet ? p.ry : 0; } this.vo.ahead = m.phase === 'play' || m.phase === 'goal' ? this.acc : 0; this.view.update(dt, m, this.me, this.vo); if (was && !this.view.replaying) this.mode_(); this.page(dt); if (this.overAt && this.t > this.overAt && !this.view.replaying) { this.overAt = 0; this.toFull(); } }
  mode_() { if (this.state === 'match') this.hud.mode(this.me >= 0 ? 'play' : 'watch', this.me >= 0 ? '' : 'YOU\'RE WATCHING THIS ONE'); }
  // the scoreboard (js/fives/board.js): everybody's numbers, the best at the top. (A joiner's are the host's word: their own copy counts touches of its own)
  board() { const m = this.match; if (!m || this.state !== 'match' || this.dr.P) return null; const B = this.room && !this.host && this.N ? this.N.book : null, L = m.cars.filter(Boolean).map(c => ({ side: c.side, name: this.who(c.slot), me: c.slot === this.me, s: (B && B[c.slot]) || c.st })), of = (s) => L.filter(q => q.side === s).sort((a, b) => b.s.points - a.s.points).map(q => ({ name: q.name, me: q.me, n: [q.s.points, q.s.goals, q.s.assists, q.s.saves, q.s.shots, q.s.demos] })); return { names: ['ORANGES', 'BLUES'], cols: ['POINTS', 'GOALS', 'ASSISTS', 'SAVES', 'SHOTS', 'WRECKS'], short: ['PTS', 'G', 'A', 'SV', 'SH', 'W'], sides: [of(0), of(1)] }; }
  page() {
    this.hud.bd.tick(); const m = this.match, H = this.hud, c = this.me >= 0 ? m.cars[this.me] : null; if (this.dr.P) { this.dr.page(); bowl.score(m.score[0], m.score[1], 'PRACTICE'); this.drove = true; } else { H.score(m.score[0], m.score[1]); H.clock(m.clock, m.gold); bowl.score(m.score[0], m.score[1], m.clock); } if (m.phase === 'count') { const n = 3 - floor(m.pt); if (n !== this.count_ && n > 0) { this.count_ = n; H.big('n', String(n), { secs: 0.96 }); this.snd.play('beep', null, 0.45); this.snd.play('drum', null, 0.6); buzz(14); } }
    // (nobody's told them the stick's the pedal)
    if (this.me >= 0 && !this.drove) { if (abs(this.I.gas) > 0.1 || this.I.boost) this.drove = true; else if (m.phase === 'play' && m.pt > 1.6 && this.hud.touchy() && !this.padB) { this.drove = true; H.cap('Push the stick to drive. Let go to stop', 3.2); } }
    // (as it goes flat out: a whoosh)
    { const s = !!(c && c.sup && !(c.out > 0) && !this.view.replaying && m.phase === 'play'); if (s && !this.wasSup && this.t > (this.supAt || 0)) { this.supAt = this.t + 1.5; this.snd.play('flip', null, 0.55); buzz(14); rumble(0.35, 0.5, 160); } this.wasSup = s; }
    H.cool(this.coolT > this.t ? ceil(this.coolT - this.t) : 0);
    if (m.R.power) H.power(c ? m.ball.st === c.slot ? 4 : c.pw : 0, c ? c.nx : 0, c ? m.ball.st === c.slot : false, POWER); else H.power(-1);
    if (c && c.out > 0 && !this.view.replaying) H.under(`${this.deadBy || ''}Back in ${max(1, ceil(c.out))}`);
    if (c) { H.boost(c.boost, c.burn, c.sup); H.arrow(this.view.replaying ? 0 : this.view.arrow); const v = hypot(c.vx, c.vy, c.vz) / m.topS; this.snd.car(!this.quiet && !(c.out > 0) && !this.view.replaying && m.phase !== 'full', v, c.I ? abs(c.I.gas) : 0, c.burn, c.on ? min(1, max(0, c.slip - 1.5) / 6) : 0); } else { H.arrow(0); this.snd.car(false); } const b = m.ball; this.snd.crowd(0.25 + (m.phase === 'play' && abs(b.z) > BOWL.L * 0.62 ? 0.25 : 0) + (m.phase === 'goal' ? 0.3 : 0)); }
  at(s) { const c = this.match.cars[s]; return c && s !== this.me ? new THREE.Vector3(c.x, c.y, c.z) : null; }
  on(e) {
    if (this.dr.on(e)) return; const m = this.match, H = this.hud, S = this.snd, V = this.view, mine = e.slot === this.me && this.me >= 0; switch (e.k) {
      case 'count': this.count_ = 0; if (V) { V.endReplay(); V.fresh = true; V.tape.clear(); } this.mode_(); break;
      case 'go': H.big('go', 'GO!', { secs: 0.8 }); buzz(40); rumble(0.7, 0.5, 200); S.play('go', null, 0.7); if (this.goals.length === 0) S.play('whistle', null, 0.35); break;
      case 'touch': S.play(e.v > 15 ? 'smack' : 'hit', new THREE.Vector3(m.ball.x, m.ball.y, m.ball.z), min(1, 0.35 + e.v / 28)); if (mine) { buzz(e.v > 15 ? 28 : 12); rumble(min(1, e.v / 24), 0.3, 90); } break;
      case 'bounce': if (e.v > 2.5) S.play('bounce', new THREE.Vector3(m.ball.x, m.ball.y, m.ball.z), min(0.8, e.v / 16)); break; case 'post': S.play('post', new THREE.Vector3(m.ball.x, m.ball.y, m.ball.z), 0.9); S.play('ooh', null, 0.6); H.msg('OFF THE POST!', '', 'info', 1.2); break;
      case 'jump': S.play('jump', this.at(e.slot), mine ? 0.45 : 0.35); break; case 'flip': { S.play('flip', this.at(e.slot), mine ? 0.7 : 0.35); const c = m.cars[e.slot]; if (c) this.burst(c.tr, c.side, new THREE.Vector3(c.x, max(0.15, c.y - 0.25), c.z), mine ? 12 : 6, 5); if (mine) { this.lk.flips++; buzz(16); rumble(0.45, 0.2, 110); } break; } case 'land': if (mine && e.v > 2) S.play('land', null, min(0.7, e.v / 10)); break;
      case 'pad': if (mine) { S.play(e.big ? 'can' : 'pad', null, e.big ? 0.7 : 0.4); if (e.big) { buzz(18); H.cap('FULL TANK', 0.9); } } break; case 'bump': if (mine || e.on === this.me) { S.play('bump', null, min(0.9, e.v / 16)); buzz(16); } else S.play('bump', this.at(e.slot), 0.5); break;
      case 'shot': if (mine) H.cap('ON TARGET', 1); break; case 'save': { const L = m.cars.filter(q => q && q.slot !== e.slot && q.slot !== this.me); if (L.length) this.bot(pick(L).slot, 1, mine ? 0.7 : 0.3); } S.play('cheer', null, 0.4); if (mine) H.msg(pick(SAY.save), '+50', 'good', 1.4, 2); else H.cap(`${this.who(e.slot)} saves it`, 1.6); break;
      case 'demo': { const at = new THREE.Vector3(e.x, e.y, e.z), c = m.cars[e.slot], by = m.cars[e.by] || {}; S.play('wreck', at, e.slot === this.me || e.by === this.me ? 1 : 0.85); V.wk.go(c ? c.car || c.id : 'ronnie', e.slot < SEATS ? 0 : 1, e.x, e.y, e.z, by.vx, by.vy, by.vz); this.burst(c ? c.tr : 'ronnie', e.slot < SEATS ? 0 : 1, at, 22, 8); if (e.slot === this.me) { this.call('dead'); if (e.by >= 0) this.bot(e.by, 2, 0.25); this.deadBy = e.by >= 0 ? `By ${this.who(e.by)}. ` : ''; H.big('dead', 'WRITTEN OFF', { sm: esc_(this.deadBy) + 'Back in 3', secs: 2.6 }); buzz([60, 40, 60]); rumble(1, 1, 300); } else if (e.by === this.me) { this.call('demo'); H.big('demo', 'DEMO\'D!', { sm: `${esc_(this.who(e.slot))} <u>+25</u>`, secs: 1.6 }); S.play('smack', null, 0.8); buzz([50, 30, 70]); rumble(1, 0.6, 260); } break; } case 'back': if (mine) { V.fresh = true; this.mode_(); } break;
      case 'got': if (mine) { S.play('bell', null, 0.5); buzz(12); H.cap(`${POWER[e.p].name}: ${POWER[e.p].line}`, 2.6); } break;
      case 'power': { const P = POWER[e.p]; if (!P) break; V.au.pulse(e.x, e.y, e.z, e.p, e.p === 8 ? 16 : 5); if (e.on >= 0 && m.cars[e.on]) { const d = m.cars[e.on]; V.au.pulse(d.x, d.y, d.z, e.p, 4); } S.play({ 1: 'bump', 2: 'smack', 3: 'can', 4: 'pad', 5: 'bell', 6: 'flip', 7: 'boom', 8: 'flip', 9: 'pad' }[e.p], mine ? null : this.at(e.slot), mine ? 0.8 : 0.5); if (mine) { buzz(24); rumble(0.6, 0.4, 140); if (e.on >= 0) H.cap(`${P.name}: ${this.who(e.on)}`, 1.4); } else if (e.on === this.me && this.me >= 0 && e.on >= 0) { H.msg(P.name, `from ${esc_(this.who(e.slot))}`, 'info', 1.3, 1); buzz([20, 20, 40]); } break; }
      case 'quake': V.shake = max(V.shake, 0.45); S.play('boom', null, 0.6); buzz([40, 30, 40]); H.msg('EARTHQUAKE!', '', 'info', 1); break;
      case 'goal': this.goal(e); break; case 'gold': this.call('gold'); H.msg('NEXT GOAL WINS', 'time\'s up and it\'s level', 'goal', 2.4, 2); S.play('whistle', null, 0.5); break;
      case 'full': this.report(); S.play('whistle3', null, 0.5); if (!this.overAt) this.overAt = this.t + (this.replayAt ? OVER : 1.6); if (m.score[0] !== m.score[1] && !this.replayAt) H.msg('FULL TIME', '', 'info', 1.6, 3); break; } }
  burst(id, side, p, n, v) { const F = this.view.fx; for (let i = 0; i < n; i++) { const a = random() * 6.283, u = random() * 0.9 + 0.1, w = v * (0.4 + random() * 0.8); F.puff(id, side, p.x, p.y, p.z, Math.cos(a) * w * Math.sqrt(1 - u * u), u * w, Math.sin(a) * w * Math.sqrt(1 - u * u)); } }
  goal(e) {
    const m = this.match, us = this.me >= 0 && (this.me < SEATS ? 0 : 1) === e.side, own = e.own >= 0, by = e.slot >= 0 ? this.who(e.slot) : '', at = new THREE.Vector3(e.x, max(0.5, e.y), e.z), sc = e.slot >= 0 && m.cars[e.slot]; this.lastSide = e.side; this.goals.push({ side: e.side, slot: e.slot, own: e.own, left: m.clock }); this.snd.play('boom', null, 0.95); this.snd.play('net', null, 0.8); this.snd.play(us || this.me < 0 ? 'cheer' : 'groan', null, 0.75); bowl.goal(e.side, e.x, e.y, e.z); this.burst(sc ? sc.tr : 'ronnie', e.side, at, 60, 13); buzz([40, 30, 90]); rumble(1, 0.8, 380); if (sc) setTimeout(() => { if (this.match === m) this.toot(e.slot); }, 420);
    const og = own && e.slot < 0, me = e.slot === this.me && this.me >= 0; this.call(og ? 'own' : us || this.me < 0 ? 'goal' : 'them'); { const L = m.cars.filter(q => q && q.side === e.side && q.slot !== e.slot && q.slot !== this.me); if (random() < 0.7 && L.length && !og) this.bot(pick(L).slot, 0, us ? 0.75 : 0.35); else if (!og) this.bot(e.slot, 2, 0.45); }
    // (who, and who from; then how hard, on its own and big: the owner: "Km should be easier to see")
    const from = e.mate >= 0 ? `, from ${esc_(this.who(e.mate))}` : '', more = e.worth > 1 ? `. Counts ${e.worth === 2 ? 'double' : 'triple'}` : ''; this.quip = us || this.me < 0 ? pick(og ? SAY.own : SAY.goal) : '';
    this.hud.big(us || this.me < 0 ? me ? 'goal mine' : 'goal' : 'goal them', og ? 'OWN GOAL!' : 'GOAL!', { sm: og ? `${esc_(this.who(e.own))} did that${more}` : `${me ? 'You' : esc_(by)}${from}${me ? ' <u>+100</u>' : ''}${more}`, kmh: Math.round(e.v * 3.6), secs: AGAIN, bits: us || this.me < 0 ? me ? 22 : 16 : 0 }); this.replayAt = this.t + AGAIN; }
  // the numbers, for the boards and each player's page (js/stats.js): the host's word, once. (Everybody's own are counted on their own phone as well: locker.js full)
  report() { const m = this.match; if (!this.room || !this.host || !this.N) return; const L = m.cars.filter(Boolean), best = L.slice().sort((a, b) => b.st.points - a.st.points || (m.score[b.side] - m.score[a.side]))[0], won = m.score[0] === m.score[1] ? -1 : m.score[0] > m.score[1] ? 0 : 1;
    reportGame(this.g.net, 'salad', this.N.seats.map((p, i) => { const c = m.cars[i]; return p && c ? { id: p, w: c.side === won ? 1 : 0, gl: c.st.goals, as: c.st.assists, sv: c.st.saves, dm: c.st.demos, mvp: c === best ? 1 : 0, pt: c.st.points } : null; }).filter(Boolean)); }
  // FULL TIME (hud.js full): how it went, the best three of the ten stood on the podium with everybody else parked in front of it (podium.js, in the hole at the top of the page), and the scores under them.
  // (The owner: "It should show the podium above scores of top 3 with others in front ... it just says win or lost")
  toFull() {
    const m = this.match; if (!m) return; const first = this.state !== 'full', us = this.me < 0 ? -1 : this.me < SEATS ? 0 : 1, won = m.score[0] === m.score[1] ? -1 : m.score[0] > m.score[1] ? 0 : 1, B = this.room && !this.host && this.N ? this.N.book : null, st = (c) => (B && B[c.slot]) || c.st, L = m.cars.filter(Boolean).sort((a, b) => st(b).points - st(a).points || (m.score[b.side] - m.score[a.side])), best = L[0], row = (c) => ({ id: c.car || c.id, name: this.who(c.slot), points: st(c).points, me: c.slot === this.me, p: L.indexOf(c) < 3 ? L.indexOf(c) + 1 : 0 });
    this.go('full'); this.letGo(); this.covered = !this.view; this.still = false; this.hud.mode(''); this.snd.car(false); if (first) { this.podium = { L: L.map(c => c.slot), won, us: won === us }; if (this.view) { this.view.endReplay(); this.view.pod.start(this.view, this.podium.L, won, () => this.hud.hole()); } }
    if (us >= 0) this.lk.full(won === us, best.slot === this.me); if (us >= 0 && won >= 0 && this.room && this.N && this.rvM !== m) { this.rvM = m; this.N.seats.forEach((p, s) => { if (p && (s < SEATS ? 0 : 1) !== us) rival(this.g.net, p, won === us ? 'rlw' : 'rll'); }); }
    if (first && us >= 0) this.snd.play(won === us || won < 0 ? 'cheer' : 'groan', null, 0.6); this.hud.full({ title: won < 0 ? 'A DRAW' : us < 0 ? (won ? 'BLUES WON' : 'ORANGES WON') : won === us ? 'YOU WON' : 'YOU LOST', score: m.score, sides: [0, 1].map(s => L.filter(c => c.side === s).map(row)), news: this.lk.news + (endLine() ? `<p class="cr rv">${esc_(endLine())}</p>` : ''), best: { name: this.who(best.slot), why: did(st(best)) }, btns: this.host ? [...(this.room ? [['leave', 'LEAVE']] : []), ['garage', 'CHANGE'], ['again', 'AGAIN', 'go']] : [['leave', 'LEAVE']], wait: this.host ? '' : `${String(this.g.net.hostName || 'The host').slice(0, 20)} can start another` }); }
  // (one of them's come down on the podium. Nothing shakes and nobody's horn goes)
  landed(i) { const S = this.snd, V = this.view, p = this.podium, c = this.match && this.match.cars[p.L[i]]; if (!c) return; S.play(i ? 'bump' : 'boom', null, i ? 0.6 : 0.8); S.play('net', null, 0.4); this.burst(c.tr, c.side, { x: V.pod.X[i], y: 1.9 - i * 0.5, z: 0.4 }, i ? 14 : 34, i ? 4 : 8); if (i) { buzz(16); return; } S.play('cheer', null, 0.8); if (this.me >= 0 && p.won >= 0) this.call(p.us ? 'won' : 'lost'); bowl.goal(0, 0, 2, -BOWL.L); bowl.goal(1, 0, 2, BOWL.L); buzz([40, 30, 90]); rumble(0.8, 0.6, 300); }
  dispose() { G3.off(); this.endMatch(); this.state = ''; if (this.N) this.N.dispose(); this.N = null; this.view ? this.view.dispose() : View.drop(); this.view = null; this.snd.dispose(); this.hud.dispose(); for (const f of this.offs) f(); const n = this.g.net; if (n && this.mk) n.makeAvatar = this.mk; this.g.player.rig.visible = true; document.body.classList.remove('fives', 'salad', 'padnav'); }
}
const did = (t) => [[t.goals, 'goal'], [t.assists, 'assist'], [t.saves, 'save'], [t.demos, 'write-off']].filter(x => x[0]).map(([n, w]) => `${n} ${w}${n > 1 ? 's' : ''}`).slice(0, 3).join(', ') || `${t.touches} touches and a lot of revving`;
const esc_ = (t) => String(t == null ? '' : t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
