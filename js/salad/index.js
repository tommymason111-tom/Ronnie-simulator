// ROCKET SALAD: THE MODE (docs/salad.md). The garage, then the match (sim.js) at a steady sixty steps a second whatever the screen does,
// what happens passed on to the view (view.js), the page (hud.js) and the sounds (sound.js). In a room there's no garage: everybody's in
// their own car and it's off as soon as they're all there; js/salad/net.js steps it, so everybody's on the same match.
//   ready() (main.js, while the place is being made) then start(g) -> { update(dt), viewCam(), covered, still, resting(), dispose() }
// (main.js holds it as director.fives, as it does 5-A-SIDE: one match on at a time, and the page, the pause and the frame treat them alike)
import * as THREE from 'three';
import { Match, BOWL, DRIVE, SEATS } from './sim.js';
import { CARS, carOf, LEVELS, OPTS } from './data.js';
import { makeHud, loadCss, loadPics, picsIn, nameOf, COL } from './hud.js';
import { makeSounds } from './sound.js';
import { makeNet } from './net.js';
import { readPad, onPad, rumble, padDir, padMenu } from '../fives/pad.js';
import { sfx, initAudio } from '../audio.js';
import { optNum } from '../roomopts.js';
import { newGame } from '../progress.js';
import { bowl } from '../levels/bowl.js';

const DT = 1 / 60, ALL = Object.keys(CARS), KEY = 'rs_salad', { min, max, abs, hypot, random, floor, ceil } = Math, pick = (l) => l[floor(random() * l.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }, store = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
const cleanOpts = (o = {}) => ({ n: [1, 2, 3, 4, 5].includes(+o.n) ? +o.n : 3, mins: [2, 3, 5].includes(+o.mins) ? +o.mins : OPTS.mins, level: LEVELS[+o.level] ? +o.level : OPTS.level });
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
// how long everybody's waited for before it's off without them (s); when a goal's shown again, how long it takes; how long after the last kick the scores come up
const WAIT = 7, AGAIN = 1.5, OVER = 5.2, NUM = ['', '#ffe03c', '#ffa52e', '#ff5a3c'];
const SAY = { goal: ['BURIED IT!', 'TOP BIN!', 'SALAD DAYS!', 'DRESSED FOR IT!', 'FIVE A DAY!'], own: ['WRONG BOWL!', 'WHOSE SIDE ARE YOU ON?'], demo: ['CALL THE INSURANCE', 'THAT\'LL BUFF OUT', 'STRAIGHT TO THE SCRAPPY'], save: ['GET OUT OF IT!', 'NOT TODAY!', 'KEPT OUT!'] };
let View = null;
export async function ready() { loadPics(); const [v] = await Promise.all([import('./view.js'), loadCss()]); View = v; const id = window.ronnieMP && window.ronnieMP.net && window.ronnieMP.net.char; v.prefetch([CARS[id] ? id : load().id || 'ronnie']); await picsIn(900); return { start }; }
export function start(g) { return new Salad(g); }

class Salad {
  constructor(g) {
    this.g = g; const net = g.net; this.room = !!(net && net.connected); this.saved = load(); this.o = cleanOpts(this.saved.o); const mine = CARS[net && net.char] ? net.char : null; this.char = (!this.room && CARS[this.saved.id] ? this.saved.id : mine) || 'ronnie';
    this.state = ''; this.t = 0; this.st = 0; this.acc = 0; this.ev = []; this.me = -1; this.match = null; this.view = null; this.N = null; this.info = null; this.covered = true; this.still = true; this.ballCam = this.saved.ball !== 0; this.quiet = false; this.padB = false; this.count_ = 0; this.replayAt = 0; this.goals = []; this.map = new Map(); this.here = new Set(); this.key_ = ''; this.busy = 0; this.lt = 0;
    this.cam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.12, 260); this.cam.position.set(0, 9, 34); this.cam.lookAt(0, 0, 0); this.vo = { ball: true, cam: this.cam };
    const B = () => ({ on: false, hit: false }); this.C = { x: 0, y: 0, keys: new Set(), boost: B(), jump: B(), slide: B() }; this.I = { x: 0, y: 0, gas: 0, boost: 0, jump: 0, slide: 0 };
    document.body.classList.add('fives', 'salad'); if (g.touch) g.touch.show(false); g.player.rig.visible = false;
    this.mk = net ? net.makeAvatar : null; if (net) { net.makeAvatar = null; for (const p of net.players.values()) if (p.avatar && p.avatar.impVis) p.avatar.impVis(false); }      // (nobody's drawn as themselves walking about)
    this.hud = makeHud({ board: () => this.board(), down: (k) => this.down(k), up: (k) => this.up(k), stick: (x, y) => { this.C.x = x; this.C.y = y; }, act: (n, v) => this.act(n, v), blip: (go) => { initAudio(); sfx(go ? 'ready' : 'tap', null, 0.4); } }); this.snd = makeSounds();
    this.offs = []; const on = (e, f) => { window.addEventListener(e, f, true); this.offs.push(() => window.removeEventListener(e, f, true)); }; on('keydown', (e) => this.key(e, true)); on('keyup', (e) => this.key(e, false)); on('blur', () => this.letGo()); on('visibilitychange', () => { if (document.hidden) { this.letGo(); if (this.N) this.N.rest(); } }); on('resize', () => this.fit()); this.fingerT = 0; on('pointerdown', () => { this.fingerT = performance.now(); }); this.offs.push(onPad((k, d, gone) => this.padKey(k, d, gone))); this.fit();
    if (this.room) for (const [k, f] of [['sbR', (q, p) => { if (p) this.here.add(p.id); }], ['sbH', (q, p) => { const s = p && this.N ? this.N.seats.indexOf(p.id) : -1; if (s >= 0) this.toot(s); }]]) { const was = net.on[k]; net.on[k] = f; this.offs.push(() => { if (was) net.on[k] = was; else delete net.on[k]; }); }
    if (!this.room) this.garage(); else if (net.host) this.deal(); else this.join();
  }
  get host() { return !this.room || !!this.g.net.host; }
  viewCam() { return this.cam; }
  fit() { this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  go(s) { this.state = s; this.st = 0; }
  who(s) { const c = this.match && this.match.cars[s]; return (this.info && this.info.names && this.info.names[s]) || (c ? nameOf(c.id) : ''); }
  whoAll() { return Array.from({ length: 10 }, (_, s) => (this.match && this.match.cars[s] ? this.who(s) : '')); }

  // ---------------------------------------------------------------- the garage: your car, and how it's played. What's picked is got ready behind it
  garage() { this.endMatch(); this.go('garage'); this.covered = true; this.still = true; this.hud.mode(''); this.sort(); this.hud.garage({ id: this.char, o: this.o }); }
  sort() { const n = this.o.n, L = shuffle(ALL.filter(x => x !== this.char)); this.sides = [[this.char, ...L.slice(0, n - 1)], L.slice(n - 1, n * 2 - 1)]; this.get([...this.sides[0], ...this.sides[1]]); }
  act(n, v) {
    if (n === 'back' || n === 'leave') { this.g.leave(); return; }
    if (n === 'car' && CARS[v]) { const was = this.char; this.char = v; const s = this.sides; for (const S of s) S.forEach((x, i) => { if (x === v) S[i] = was; }); s[0][0] = v; this.get([...s[0], ...s[1]]); this.keep(); this.hud.garage({ id: v, o: this.o }); if (this.snd) this.snd.horn(carOf(v).horn, null, 0.5); return; }
    if (n === 'opt') { const [k, x] = String(v).split('='); this.o = cleanOpts({ ...this.o, [k]: +x }); if (k === 'n') this.sort(); this.keep(); this.hud.garage({ id: this.char, o: this.o }); return; }
    if (n === 'go') { this.begin({ id: 1 + floor(random() * 1e8), seed: 1 + floor(random() * 1e9), sides: this.sides, opts: { mins: this.o.mins, level: this.o.level }, names: null }); return; }
    if (n === 'garage') { this.garage(); return; } if (n === 'again') { if (this.room) { if (this.host) this.deal(); } else { this.sort(); this.act('go'); } return; }
    if (n === 'skip') this.skip(); }
  keep() { this.saved.o = this.o; this.saved.id = this.char; this.saved.ball = this.ballCam ? 1 : 0; store(this.saved); }
  // these cars: fetched, made and drawn once out of sight, so nothing's left to do when they're wanted. (`key_`: what's up; asked again before it's done, the last asked wins)
  get(ids) { this.want = ids.join(); this.wantAt = this.t; }
  async build(m) {
    const k = m.cars.map(c => (c ? c.id : '')).join(), my = ++this.busy; await View.prefetch(m.cars.filter(Boolean).map(c => c.id)); if (my !== this.busy || this.state === '') return false; const v = this.view || (this.view = new View.View(this.g)); await View.warm(this.g.renderer); if (my !== this.busy || this.state === '') return false; v.crew(m, this.whoAll(), COL); this.snd.horns(m.cars.filter(Boolean).map(c => carOf(c.id).horn));
    if (this.key_ !== k || !this.drawn) { const R = this.g.renderer, all = [], off = []; v.root.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; all.push(o); } if (!o.visible) { o.visible = true; off.push(o); } }); try { if (R.compileAsync) await Promise.race([R.compileAsync(this.g.scene, this.cam), new Promise(r => setTimeout(r, 2500))]); if (this.state !== '' && this.covered && document.body.classList.contains('ready')) R.render(this.g.scene, this.cam); } catch (e) { console.warn('salad warm', e); } for (const o of all) o.frustumCulled = true; for (const o of off) o.visible = false; this.key_ = k; this.drawn = true; }
    return my === this.busy && this.state !== ''; }

  // ---------------------------------------------------------------- the match
  async begin(info) {
    this.set = false; this.info = info; this.match = new Match({ seed: info.seed, sides: info.sides, opts: info.opts }); this.match.ghost = this.room && !this.host; this.goals = []; this.count_ = 0; this.replayAt = 0; this.overAt = 0; this.ev.length = 0; this.acc = 0; this.me = this.room ? (this.N ? this.N.me : -1) : 0; if (this.N) { this.N.m = this.match; this.N.info = info; this.N.heard = 0; }
    if (this.state !== 'wait') { this.go('wait'); if (this.room) { this.covered = true; this.hud.mode(''); this.hud.wait('ROCKET SALAD', 'Everybody\'s getting in their car'); } } const mine = info.id; if (!(await this.build(this.match)) || this.info.id !== mine) return; this.set = true; if (this.room && !this.host) this.g.net.send({ t: 'sbR', to: this.g.net.hostId }); if (!this.room) this.toPlay(); }
  toPlay() { if (this.state === 'match') return; newGame(); this.go('match'); this.covered = false; this.still = false; this.hud.hide(); this.hud.names('ORANGES', 'BLUES'); this.hud.mode(this.me >= 0 ? 'play' : 'watch', this.me >= 0 ? '' : 'YOU\'RE WATCHING THIS ONE'); this.hud.looking(this.ballCam); if (this.view) { this.view.fresh = true; this.view.tape.clear(); this.view.endReplay(); } this.count_ = 0; if (this.match.phase === 'count' && this.me >= 0) this.hud.cap(`${carOf(this.match.cars[this.me].id).name}. Get the ball in ${this.me < SEATS ? 'the BLUE' : 'the ORANGE'} net.`, 3.4); }
  endMatch() { this.busy++; this.match = null; this.info = null; this.set = false; this.replayAt = 0; if (this.view) this.view.endReplay(); this.snd.car(false); this.snd.crowd(0); }

  // ---------------------------------------------------------------- in a room: the host deals everybody a seat, bots have what's left, and it's off once they've all said they're there
  folk() { const n = this.g.net; return [n.id, ...n.players.keys()].filter(Boolean); }
  charOf(p) { const n = this.g.net, c = p === n.id ? n.char : (n.players.get(p) || {}).char; return CARS[c] ? c : pick(ALL); }
  nickOf(p) { const n = this.g.net; return String((p === n.id ? n.name : (n.players.get(p) || {}).name) || 'SOMEBODY').slice(0, 12).toUpperCase(); }
  deal() {
    this.o = cleanOpts({ n: optNum('sbn'), mins: optNum('sbmin'), level: optNum('sblev') }); const F = shuffle(this.folk()).slice(0, 10), n = max(this.o.n, ceil(F.length / 2)), seats = new Array(10).fill(null), ids = [[], []], names = new Array(10).fill(null); F.forEach((p, i) => { const s = i % 2 * SEATS + (i >> 1); seats[s] = p; ids[i % 2][i >> 1] = this.charOf(p); names[s] = this.nickOf(p); });
    const used = new Set([...ids[0], ...ids[1]]), B = shuffle(ALL.filter(x => !used.has(x))); for (let i = 0; i < n; i++) for (const L of ids) if (!L[i]) L[i] = B.pop() || pick(ALL);
    this.endMatch(); this.here.clear(); const info = { id: 1 + floor(random() * 1e8), seed: 1 + floor(random() * 1e9), sides: ids, opts: { mins: this.o.mins, level: this.o.level }, names, go: false }; if (this.N) this.N.dispose(); this.N = null; this.match = new Match({ seed: info.seed, sides: ids, opts: info.opts }); this.N = this.net(seats, info); this.go('wait'); this.covered = true; this.hud.mode(''); this.hud.wait('ROCKET SALAD', 'Everybody\'s getting in their car'); this.begin(info); }
  net(seats, info) { return makeNet({ net: this.g.net, match: this.match, seats, info, onInfo: (i, s) => this.told(i, s), onHost: (h) => this.handed(h) }); }
  join() { this.match = new Match({ seed: 1, sides: [['ronnie'], ['tommy']], opts: {} }); this.N = this.net([], {}); this.go('wait'); this.hud.mode(''); this.hud.wait('ROCKET SALAD', `${String(this.g.net.hostName || 'The host').slice(0, 20)} has the keys`); }
  told(i) {
    if (!i || typeof i !== 'object' || !Array.isArray(i.sides) || i.sides.length !== 2 || !i.sides.every(L => Array.isArray(L) && L.length <= SEATS)) return; const sides = i.sides.map(L => L.map(id => (CARS[id] ? id : null))), names = Array.isArray(i.names) && i.names.length === 10 ? i.names.map(n => (typeof n === 'string' ? n.slice(0, 12) : null)) : null, c = cleanOpts(i.opts); if (!sides[0].some(Boolean) && !sides[1].some(Boolean)) return;
    if (this.info && this.info.id === +i.id && this.match) { this.info.names = names; this.info.sides = sides; this.info.go = !!i.go; this.me = this.N.me; let ch = false; sides.forEach((L, s) => { for (let k = 0; k < SEATS; k++) { const x = this.match.cars[s * SEATS + k], id = L[k] || null; if ((x ? x.id : null) !== id) { this.match.seat(s * SEATS + k, id); ch = true; } } }); if (ch) this.build(this.match); else if (this.view) this.view.names.say(this.whoAll(), COL); return; }
    this.endMatch(); this.go(''); this.state = 'told'; this.begin({ id: +i.id || 0, seed: +i.seed || 1, sides, opts: { mins: c.mins, level: c.level }, names, go: !!i.go }); }
  handed(now) { if (!now) return; if (!this.info || this.state === 'wait') { this.deal(); return; } if (this.state === 'full') this.toFull(); this.hud.msg('YOU\'RE THE HOST NOW', '', 'info', 2, 2); }
  // somebody who's come in late has a bot's car, or one of their own if there's room; somebody who's gone takes their name with them
  late() { const N = this.N; if (!N || !this.host || !this.info || this.state !== 'match') return; const nm = this.info.names || (this.info.names = new Array(10).fill(null)); let ch = false; nm.forEach((x, s) => { if (x && !N.seats[s]) { nm[s] = null; ch = true; } });
    for (const p of this.folk()) if (!N.seats.includes(p)) { const c = [0, 1].map(s => N.seats.slice(s * SEATS, s * SEATS + SEATS).filter(Boolean).length), s = c[0] <= c[1] ? 0 : 1; let k = -1; for (const own of [true, false]) for (const q of [s, 1 - s]) for (let i = 0; i < SEATS && k < 0; i++) { const a = q * SEATS + i; if (!N.seats[a] && !!this.match.cars[a] === own) k = a; } if (k < 0) break; const id = this.charOf(p); this.match.seat(k, id); this.info.sides[k < SEATS ? 0 : 1][k % SEATS] = id; for (const L of this.info.sides) for (let i = 0; i < L.length; i++) if (L[i] === undefined) L[i] = null; nm[k] = this.nickOf(p); N.seats[k] = p; N.sit(k, p); ch = true; break; }
    if (ch) { this.me = N.me; N.tellAll(); this.build(this.match); } }

  // ---------------------------------------------------------------- the buttons
  down(k) { initAudio(); const C = this.C; if (this.state !== 'match') return; if (k === 'cam') { this.ballCam = !this.ballCam; this.hud.looking(this.ballCam); this.keep(); return; } if (k === 'horn') { if (this.me >= 0 && this.t > (this.hornAt || 0)) { this.hornAt = this.t + 0.7; this.toot(this.me); if (this.room) this.g.net.send({ t: 'sbH' }); } return; } const b = C[k]; if (b) { b.on = true; b.hit = true; if (k === 'jump') buzz(8); } }
  up(k) { const b = this.C[k]; if (b) b.on = false; }
  letGo() { const C = this.C; C.keys.clear(); C.x = C.y = 0; for (const k of ['boost', 'jump', 'slide']) { C[k].on = C[k].hit = false; } this.hud.drop(); }
  toot(s) { const c = this.match && this.match.cars[s]; if (!c || this.covered) return; this.snd.horn(carOf(c.id).horn, s === this.me ? null : new THREE.Vector3(c.x, c.y, c.z), s === this.me ? 0.55 : 0.8); }
  key(e, d) { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) || this.state !== 'match' || document.body.classList.contains('paused')) return; const K = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'jump', ShiftLeft: 'boost', ShiftRight: 'boost', ControlLeft: 'slide', ControlRight: 'slide', KeyQ: 'slide', KeyC: 'cam', KeyH: 'horn', Tab: 'board' }[e.code]; if (!K) return; e.preventDefault(); e.stopPropagation(); if (d && e.repeat) return; if (K === 'board') { if (d) this.hud.bd.flip(); return; } const C = this.C; if (K.length === 1) { d ? C.keys.add(K) : C.keys.delete(K); return; } this.hud.press(K, d); d ? this.down(K) : this.up(K); if (d && K === 'jump') this.skip(); }
  padPause(k) { const R = document.getElementById('pause'), at = [...R.querySelectorAll('.pback')].find(b => b.offsetWidth), on = document.getElementById('pause-resume'); if (k === 'start') on.click(); else padMenu(R, k, () => (at || on).click(), '#pause-resume'); }
  resting() { this.hush(true); const p = readPad(); this.padSeen(p); if (p) { const d = padDir(); if (d) this.padPause(d); } }
  hush(q) { if (q && !this.quiet) { this.letGo(); this.snd.car(false); } this.quiet = q; }
  padSeen(p) { const k = p && p.used > this.fingerT ? p.kind : ''; this.hud.pad(k); if (this.padB !== !!k) { this.padB = !!k; document.body.classList.toggle('padnav', !!k); } }
  padKey(k, d, gone) { if (gone) { this.letGo(); return; } if (document.body.classList.contains('paused')) { if (d) this.padPause(k); return; } if (k === 'start') { if (d) this.g.pause(); return; } if (this.hud.scr) { if (d) this.hud.nav(k); return; } if (k === 'back') { if (d && this.state === 'match') this.hud.bd.flip(); return; } const b = { a: 'jump', b: 'boost', x: 'slide', y: 'cam', l1: 'horn', r1: 'boost' }[k]; if (!b) return; this.hud.press(b, d); d ? this.down(b) : this.up(b); if (d && k === 'a') this.skip(); }
  // a phone's stick is the pedal as well: pushed anywhere it goes (as hard as it's pushed), pulled back it brakes and then reverses, let go and it stops. (It drove itself till 2.31.519, the owner: "your car should not keep going if you let go")
  input() {
    const C = this.C, I = this.I, p = this.padNow; for (const k of ['boost', 'jump', 'slide']) { I[k] = C[k].on || C[k].hit ? 1 : 0; C[k].hit = false; } if (this.quiet) { I.x = I.y = I.gas = I.boost = I.jump = I.slide = 0; return I; }
    const K = C.keys, kx = (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0), ky = (K.has('u') ? 1 : 0) - (K.has('d') ? 1 : 0); if (this.padB && p) { const b = p.b; I.x = p.lx || (b.right ? 1 : 0) - (b.left ? 1 : 0); I.y = -p.ly || (b.up ? 1 : 0) - (b.down ? 1 : 0); I.gas = (b.r2 || 0) - (b.l2 || 0); } else if (this.hud.touchy() && !kx && !ky) { I.x = C.x; I.y = C.y; I.gas = C.y < -0.5 && -C.y > abs(C.x) * 0.8 ? -1 : min(1, hypot(C.x, C.y) * 1.6); } else { I.x = kx; I.y = ky; I.gas = ky; } return I; }
  skip() { const m = this.match; if (!m) return; if (this.view && this.view.replaying) { if (this.view.rep.t < 0.3) return; this.view.endReplay(); this.mode_(); if (this.state === 'match' && m.phase === 'full') { this.overAt = this.t; return; } } if (!this.room && m.phase === 'goal' && m.pt > 1) m.pt = max(m.pt, m.opts.goalT - 0.05); }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    this.t += dt; this.st += dt; const p = this.padNow = readPad(), H = this.hud; this.padSeen(p); this.hush(document.body.classList.contains('paused')); if (p && (this.quiet || H.scr)) { const d = padDir(); if (d) this.quiet ? this.padPause(d) : H.nav(d); }
    // (the sounds are made one a frame, behind the garage and the wait)
    if (this.state !== 'match' || this.t < 6) this.snd.step();
    if (this.state === 'garage') { if (this.want && this.t - this.wantAt > 0.25 && this.st > 0.3) { this.want = ''; this.build(new Match({ seed: 1, sides: this.sides, opts: {} })); } return; }
    if (this.state === 'wait') { if (!this.set || !this.info) return; if (this.host && this.room) { const slow = this.folk().filter(x => x !== this.g.net.id && this.N.seats.includes(x) && !this.here.has(x)); if (!slow.length || this.st > WAIT) { this.info.go = true; this.N.tellAll(); this.toPlay(); } } else if (this.info.go) this.toPlay(); return; }
    if (this.state !== 'match') return; const m = this.match; if (!m) return; if (this.room && (this.lt += dt) > 1) { this.lt = 0; this.late(); }
    if (m.phase === 'full' && !this.overAt) this.overAt = this.t + 2;      // (came in as it finished)
    const E = this.ev; E.length = 0; this.acc = min(this.acc + dt, DT * 4); while (this.acc >= DT) { this.acc -= DT; let L; if (this.room) { this.me = this.N.me; L = this.N.step(this.me >= 0 ? this.input() : null); } else { this.map.clear(); this.map.set(0, this.input()); L = m.step(this.map); } for (const e of L) E.push(e); }
    for (let i = 0; i < E.length; i++) try { this.on(E[i]); } catch (e) { console.warn('salad', E[i] && E[i].k, e); }
    if (this.replayAt && this.t > this.replayAt) { this.replayAt = 0; if (m.phase !== 'count' && m.phase !== 'play' && this.view.replay(this.lastSide)) { H.mode('watch', 'TAP TO SKIP'); H.msg('AGAIN!', '', 'info', 1.4); } } const was = this.view.replaying; if (was && (m.phase === 'count' || m.phase === 'play')) { this.view.endReplay(); this.mode_(); }
    this.vo.ball = this.ballCam; this.vo.rx = p && !this.quiet ? p.rx : 0; this.vo.ry = p && !this.quiet ? p.ry : 0; this.vo.ahead = m.phase === 'play' || m.phase === 'goal' ? this.acc : 0; this.view.update(dt, m, this.me, this.vo); if (was && !this.view.replaying) this.mode_(); this.page(dt); if (this.overAt && this.t > this.overAt && !this.view.replaying) { this.overAt = 0; this.toFull(); } }
  mode_() { if (this.state === 'match') this.hud.mode(this.me >= 0 ? 'play' : 'watch', this.me >= 0 ? '' : 'YOU\'RE WATCHING THIS ONE'); }
  // the scoreboard (js/fives/board.js): everybody's numbers, the best at the top. (A joiner's are the host's word: their own copy counts touches of its own)
  board() { const m = this.match; if (!m || this.state !== 'match') return null; const B = this.room && !this.host && this.N ? this.N.book : null, L = m.cars.filter(Boolean).map(c => ({ side: c.side, name: this.who(c.slot), me: c.slot === this.me, s: (B && B[c.slot]) || c.st })), of = (s) => L.filter(q => q.side === s).sort((a, b) => b.s.points - a.s.points).map(q => ({ name: q.name, me: q.me, n: [q.s.points, q.s.goals, q.s.assists, q.s.saves, q.s.shots, q.s.demos] })); return { names: ['ORANGES', 'BLUES'], cols: ['POINTS', 'GOALS', 'ASSISTS', 'SAVES', 'SHOTS', 'WRECKS'], short: ['PTS', 'G', 'A', 'SV', 'SH', 'W'], sides: [of(0), of(1)] }; }
  page() {
    this.hud.bd.tick(); const m = this.match, H = this.hud, c = this.me >= 0 ? m.cars[this.me] : null; H.score(m.score[0], m.score[1]); H.clock(m.clock, m.gold); bowl.score(m.score[0], m.score[1], m.clock); if (m.phase === 'count') { const n = 3 - floor(m.pt); if (n !== this.count_ && n > 0) { this.count_ = n; H.big('n', String(n), { c: NUM[n], secs: 0.96 }); this.snd.play('beep', null, 0.45); this.snd.play('drum', null, 0.9); this.view.punch(-5 - 2 * (3 - n)); buzz(14); } }
    // (nobody's told them the stick's the pedal)
    if (this.me >= 0 && !this.drove) { if (abs(this.I.gas) > 0.1 || this.I.boost) this.drove = true; else if (m.phase === 'play' && m.pt > 1.6 && this.hud.touchy() && !this.padB) { this.drove = true; H.cap('Push the stick to drive. Let go to stop', 3.2); } }
    if (c && c.out > 0 && !this.view.replaying) H.under(`BACK IN ${max(1, ceil(c.out))}`);
    if (c) { H.boost(c.boost, c.burn, c.sup); H.arrow(this.view.replaying ? 0 : this.view.arrow); const v = hypot(c.vx, c.vy, c.vz) / DRIVE.TOP; this.snd.car(!this.quiet && !(c.out > 0) && !this.view.replaying && m.phase !== 'full', v, c.I ? abs(c.I.gas) : 0, c.burn, c.on ? min(1, max(0, c.slip - 1.5) / 6) : 0); } else { H.arrow(0); this.snd.car(false); } const b = m.ball; this.snd.crowd(0.25 + (m.phase === 'play' && abs(b.z) > BOWL.L * 0.62 ? 0.25 : 0) + (m.phase === 'goal' ? 0.3 : 0)); }
  at(s) { const c = this.match.cars[s]; return c && s !== this.me ? new THREE.Vector3(c.x, c.y, c.z) : null; }
  on(e) {
    const m = this.match, H = this.hud, S = this.snd, V = this.view, mine = e.slot === this.me && this.me >= 0; switch (e.k) {
      case 'count': this.count_ = 0; if (V) { V.endReplay(); V.fresh = true; V.tape.clear(); } this.mode_(); break;
      case 'go': H.big('go', 'GO!', { c: '#8dff6a', secs: 0.85, bits: 12 }); V.punch(13); buzz(40); rumble(0.7, 0.5, 200); S.play('go', null, 0.7); S.play('smack', null, 0.6); if (this.goals.length === 0) S.play('whistle', null, 0.35); break;
      case 'touch': S.play(e.v > 15 ? 'smack' : 'hit', new THREE.Vector3(m.ball.x, m.ball.y, m.ball.z), min(1, 0.35 + e.v / 28)); if (mine) { buzz(e.v > 15 ? 28 : 12); rumble(min(1, e.v / 24), 0.3, 90); if (e.v > 17) V.shake = max(V.shake, 0.16); } break;
      case 'bounce': if (e.v > 2.5) S.play('bounce', new THREE.Vector3(m.ball.x, m.ball.y, m.ball.z), min(0.8, e.v / 16)); break; case 'post': S.play('post', new THREE.Vector3(m.ball.x, m.ball.y, m.ball.z), 0.9); S.play('ooh', null, 0.6); H.msg('OFF THE POST!', '', 'info', 1.2); break;
      case 'jump': S.play('jump', this.at(e.slot), mine ? 0.45 : 0.35); break; case 'flip': { S.play('flip', this.at(e.slot), mine ? 0.7 : 0.35); const c = m.cars[e.slot]; if (c) this.burst(c.id, c.side, new THREE.Vector3(c.x, max(0.15, c.y - 0.25), c.z), mine ? 12 : 6, 5); if (mine) { V.punch(7); buzz(16); rumble(0.45, 0.2, 110); } break; } case 'land': if (mine && e.v > 2) S.play('land', null, min(0.7, e.v / 10)); break;
      case 'pad': if (mine) { S.play(e.big ? 'can' : 'pad', null, e.big ? 0.7 : 0.4); if (e.big) { buzz(18); H.cap('FULL TANK', 0.9); } } break; case 'bump': if (mine || e.on === this.me) { S.play('bump', null, min(0.9, e.v / 16)); buzz(16); V.shake = max(V.shake, 0.1); } else S.play('bump', this.at(e.slot), 0.5); break;
      case 'shot': if (mine) H.cap('ON TARGET', 1); break; case 'save': S.play('cheer', null, 0.4); if (mine) H.msg(pick(SAY.save), '+50', 'good', 1.4, 2); else H.cap(`${this.who(e.slot)} saves it`, 1.6); break;
      case 'demo': { const at = new THREE.Vector3(e.x, e.y, e.z), c = m.cars[e.slot], by = m.cars[e.by] || {}; S.play('wreck', at, e.slot === this.me || e.by === this.me ? 1 : 0.85); V.wk.go(c ? c.id : 'ronnie', e.slot < SEATS ? 0 : 1, e.x, e.y, e.z, by.vx, by.vy, by.vz); this.burst(c ? c.id : 'ronnie', e.slot < SEATS ? 0 : 1, at, 22, 8); V.bang(e.x, e.y, e.z, 26); if (e.slot === this.me) { H.big('dead', 'WRITTEN OFF', { c: '#ff5a4a', em: `BY ${this.who(e.by)}`, sm: 'BACK IN 3', secs: 2.6, bits: 10 }); V.punch(-14); buzz([60, 40, 60]); rumble(1, 1, 300); } else if (e.by === this.me) { H.big('demo', 'WRECKED!', { c: '#ff9a2e', em: pick(SAY.demo), sm: `${esc_(this.who(e.slot))} <u>+25</u>`, secs: 1.3, bits: 14 }); V.punch(-11); S.play('smack', null, 0.8); buzz([50, 30, 70]); rumble(1, 0.6, 260); } break; } case 'back': if (mine) { V.fresh = true; this.mode_(); } break;
      case 'goal': this.goal(e); break; case 'gold': H.msg('NEXT GOAL WINS', 'time\'s up and it\'s level', 'goal', 2.4, 2); S.play('whistle', null, 0.5); break;
      case 'full': S.play('whistle3', null, 0.5); if (!this.overAt) this.overAt = this.t + (this.replayAt ? OVER : 1.6); if (m.score[0] !== m.score[1] && !this.replayAt) H.msg('FULL TIME', '', 'info', 1.6, 3); break; } }
  burst(id, side, p, n, v) { const F = this.view.fx; for (let i = 0; i < n; i++) { const a = random() * 6.283, u = random() * 0.9 + 0.1, w = v * (0.4 + random() * 0.8); F.puff(id, side, p.x, p.y, p.z, Math.cos(a) * w * Math.sqrt(1 - u * u), u * w, Math.sin(a) * w * Math.sqrt(1 - u * u)); } }
  goal(e) {
    const m = this.match, us = this.me >= 0 && (this.me < SEATS ? 0 : 1) === e.side, own = e.own >= 0, by = e.slot >= 0 ? this.who(e.slot) : '', at = new THREE.Vector3(e.x, max(0.5, e.y), e.z), sc = e.slot >= 0 && m.cars[e.slot]; this.lastSide = e.side; this.goals.push({ side: e.side, slot: e.slot, own: e.own, left: m.clock }); this.snd.play('boom', null, 0.95); this.snd.play('net', null, 0.8); this.snd.play(us || this.me < 0 ? 'cheer' : 'groan', null, 0.75); bowl.goal(e.side, e.x, e.y, e.z); this.burst(sc ? sc.id : 'ronnie', e.side, at, 60, 13); this.view.bang(e.x, e.y, e.z, 60); buzz([40, 30, 90]); rumble(1, 0.8, 380); if (sc) setTimeout(() => { if (this.match === m) this.toot(e.slot); }, 420);
    const og = own && e.slot < 0, me = e.slot === this.me && this.me >= 0, C = COL[e.side]; this.view.punch(-12);
    this.hud.big(us || this.me < 0 ? me ? 'goal mine' : 'goal' : 'goal them', og ? 'OWN GOAL!' : 'GOAL!', { c: C, em: og ? pick(SAY.own) : me ? 'YOU BEAUTY! +100' : pick(SAY.goal), sm: og ? `${esc_(this.who(e.own))} did that` : `${me ? '' : esc_(by)}${e.mate >= 0 ? `${me ? 'set up by' : ', from'} ${esc_(this.who(e.mate))}` : ''}${(me ? e.mate >= 0 : by) ? ' · ' : ''}${Math.round(e.v * 3.6)} km/h`, secs: AGAIN, bits: us || this.me < 0 ? me ? 22 : 16 : 0 }); this.replayAt = this.t + AGAIN; }
  toFull() {
    const m = this.match; if (!m) return; const first = this.state !== 'full'; this.go('full'); this.covered = true; this.still = true; this.hud.mode(''); this.snd.car(false); this.snd.crowd(0.15); const L = m.cars.filter(Boolean), row = (c) => ({ id: c.id, name: this.who(c.slot), points: c.st.points, me: c.slot === this.me }), order = (s) => L.filter(c => c.side === s).sort((a, b) => b.st.points - a.st.points), best = L.slice().sort((a, b) => b.st.points - a.st.points || (m.score[b.side] - m.score[a.side]))[0]; const t = best.st, bits = [[t.goals, 'goal'], [t.assists, 'assist'], [t.saves, 'save'], [t.demos, 'write-off']].filter(x => x[0]).map(([n, w]) => `${n} ${w}${n > 1 ? 's' : ''}`), us = this.me < 0 ? -1 : this.me < SEATS ? 0 : 1, won = m.score[0] === m.score[1] ? -1 : m.score[0] > m.score[1] ? 0 : 1;
    if (first && us >= 0) this.snd.play(won === us ? 'cheer' : 'groan', null, 0.6); this.hud.full({ title: won < 0 ? 'HONOURS EVEN' : us < 0 ? (won ? 'BLUES WIN' : 'ORANGES WIN') : won === us ? 'TOSSED IT!' : 'TOSSED ASIDE', score: m.score, sides: [order(0).map(row), order(1).map(row)], mvp: { id: best.id, name: this.who(best.slot), why: bits.slice(0, 3).join(', ') || `${t.touches} touches and a lot of revving` }, btns: this.host ? this.room ? [['leave', 'LEAVE'], ['again', 'AGAIN', 'go']] : [['garage', 'GARAGE'], ['again', 'AGAIN', 'go']] : [['leave', 'LEAVE']], wait: this.host ? '' : `${String(this.g.net.hostName || 'The host').slice(0, 20)} can start another` }); }
  dispose() { this.endMatch(); this.state = ''; if (this.N) this.N.dispose(); this.N = null; this.view ? this.view.dispose() : View.drop(); this.view = null; this.snd.dispose(); this.hud.dispose(); for (const f of this.offs) f(); const n = this.g.net; if (n && this.mk) n.makeAvatar = this.mk; this.g.player.rig.visible = true; document.body.classList.remove('fives', 'salad', 'padnav'); }
}
const esc_ = (t) => String(t == null ? '' : t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
