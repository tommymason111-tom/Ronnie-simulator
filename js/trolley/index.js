// TROLLEY RACING: THE MODE (docs/modes/trolley.md). Who you are and how good they are, then the race (sim.js) at a steady sixty steps a second whatever the screen does; what happens goes to the view
// (view.js), the page (hud.js) and the sounds (sound.js). In a room there's nothing to pick: everybody's themselves, and it's off as soon as they're all there (net.js)
//   ready() (main.js, while the place is being made) then start(g) -> { update(dt), viewCam(), covered, still, resting(), dispose() }
// (main.js holds it as director.fives, as it does 5-A-SIDE and ROCKET LEAGUE: one match on at a time, and the page, the pause and the frame treat them alike)
import * as THREE from 'three';
import { record as rival, endLine, newGame as newRivals } from '../rivals.js';
import { Race, DT, SEATS, FILL, LAPS, F, FOOD, GO, clock, nth } from './sim.js';
import { LAP } from './track.js';
import { LEVELS } from './bots.js';
import { makeHud, loadCss, loadPics, nameOf, WHO } from './hud.js';
import { makeSounds } from './sound.js';
import { makeNet } from './net.js';
import { readPad, onPad, rumble, padDir, padMenu } from '../fives/pad.js';
import { sfx, initAudio } from '../audio.js';
import { drawInTurns } from '../drawturns.js';
import { optNum } from '../roomopts.js';
import { newGame } from '../progress.js';

const KEY = 'rs_trolley', { min, max, abs, hypot, random, floor, ceil, sin, cos } = Math, buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }, shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }, store = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
// how long everybody's waited for before it's off without them (s); how long after you're home before how it finished comes up
const WAIT = 9, HOME = 4.2; let View = null, FOODS = null;
export async function ready() { loadPics(); const net = window.ronnieMP && window.ronnieMP.net, id = net && net.char, me = WHO.includes(id) ? id : 'ronnie'; const [v] = await Promise.all([import('./view.js'), loadCss()]); View = v; [, FOODS] = await v.fetchAll([(!(net && net.connected) && WHO.includes(load().id) && load().id) || me]); return { start }; }
export const start = (g) => new Trolley(g);

class Trolley {
  constructor(g) {
    this.g = g; const net = g.net; this.room = !!(net && net.connected); this.saved = load(); const mine = WHO.includes(net && net.char) ? net.char : null; this.char = (!this.room && WHO.includes(this.saved.id) ? this.saved.id : mine) || 'ronnie'; this.level = LEVELS[+this.saved.level] ? +this.saved.level : 0;
    this.state = ''; this.t = 0; this.st = 0; this.acc = 0; this.ev = []; this.me = -1; this.race = null; this.view = null; this.N = null; this.info = null; this.covered = true; this.still = true; this.quiet = false; this.padB = false; this.busy = 0; this.here = new Set(); this.map = new Map(); this.follow = 0; this.first = !!this.saved.eyes; this.lt = 0; this.best = null; this.spoke = 0;
    this.cam = new THREE.PerspectiveCamera(80, innerWidth / innerHeight, 0.05, 140); this.cam.position.set(-6, 3, 44); this.cam.lookAt(-20, 0, 43); this.vo = { cam: this.cam, ahead: 0, intro: 0, free: false, first: false, quiet: false }; const B = () => ({ on: false, hit: false }); this.C = { x: 0, y: 0, keys: new Set(), slide: B(), use: B() }; this.I = { x: 0, y: 0, slide: 0, use: 0 };
    document.body.classList.add('fives', 'trolley'); if (g.touch) g.touch.show(false); g.player.rig.visible = false; this.mk = net ? net.makeAvatar : null; if (net) { net.makeAvatar = null; for (const p of net.players.values()) if (p.avatar && p.avatar.impVis) p.avatar.impVis(false); }      // (nobody's drawn as themselves walking about)
    this.hud = makeHud({ down: (k) => this.down(k), up: (k) => this.up(k), stick: (x, y) => { this.C.x = x; this.C.y = y; }, act: (n, v) => this.act(n, v), blip: (go) => { initAudio(); sfx(go ? 'ready' : 'tap', null, 0.4); } }); this.snd = makeSounds(); this.hud.view(this.first);
    this.offs = []; const on = (e, f) => { window.addEventListener(e, f, true); this.offs.push(() => window.removeEventListener(e, f, true)); }; on('keydown', (e) => this.key(e, true)); on('keyup', (e) => this.key(e, false)); on('blur', () => this.letGo()); on('visibilitychange', () => { if (document.hidden) { this.letGo(); if (this.N) this.N.rest(); } }); on('resize', () => this.fit()); this.fingerT = 0; on('pointerdown', () => { this.fingerT = performance.now(); }); this.offs.push(onPad((k, d, gone) => this.padKey(k, d, gone)));
    if (this.room) { const was = net.on.trR; net.on.trR = (q, p) => { if (p) this.here.add(p.id); }; this.offs.push(() => { if (was) net.on.trR = was; else delete net.on.trR; }); }
    if (!this.room) this.pick(); else if (net.host) this.deal(); else this.join();
  }
  get host() { return !this.room || !!this.g.net.host; }
  viewCam() { return this.cam; }
  fit() { this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  go(s) { this.state = s; this.st = 0; }
  who(s) { const c = this.race && this.race.cars[s]; return (this.info && this.info.names && this.info.names[s]) || (c ? nameOf(c.id) : ''); }
  names() { return Array.from({ length: SEATS }, (_, s) => (this.race && this.race.cars[s] ? this.who(s) : '')); }

  // ---------------------------------------------------------------- on your own: who you are, and how good they are. Whoever's likely to be in it is got behind it
  pick() { this.end(); this.go('pick'); this.covered = true; this.still = true; this.hud.mode(''); this.hud.pick({ id: this.char, level: this.level, best: this.saved.best || {} }); this.sort(); this.build(this.line()); }
  sort() { this.others = shuffle(WHO.filter(x => x !== this.char)).slice(0, FILL - 1); }
  // (you start sixth of the eight: somebody to catch, somebody behind you)
  line(sort = false) { if (sort || !this.others) this.sort(); const L = this.others.map(id => ({ id, level: this.level })); L.splice(5, 0, { id: this.char, level: null }); return L; }
  act(n, v) {
    if (n === 'back' || n === 'leave') { this.g.leave(); return; } if (n === 'who' && WHO.includes(v)) { this.char = v; this.keep(); this.hud.pick({ id: v, level: this.level, best: this.saved.best || {} }); this.sort(); this.build(this.line()); return; } if (n === 'level' && LEVELS[+v]) { this.level = +v; this.keep(); this.hud.pick({ id: this.char, level: this.level, best: this.saved.best || {} }); return; }
    if (n === 'go') { this.begin({ id: 1 + floor(random() * 1e8), seed: 1 + floor(random() * 1e9), L: this.line(), names: null }); return; } if (n === 'again') { if (!this.room) { this.begin({ id: 1 + floor(random() * 1e8), seed: 1 + floor(random() * 1e9), L: this.line(true), names: null }); } else if (this.host) this.deal(); return; } if (n === 'change') { this.pick(); return; }
    if (n === 'skip' && this.state === 'race') { if (this.me < 0 || (this.race.cars[this.me] && this.race.cars[this.me].fin)) this.follow++; } }
  keep() { this.saved.id = this.char; this.saved.level = this.level; this.saved.eyes = this.first ? 1 : 0; store(this.saved); }
  // these people: fetched, sat down and drawn once out of sight with everything else there'll be, so nothing's left to make when it's GO
  async build(L, wait = false) {
    const my = ++this.busy, ids = L.filter(Boolean).map(q => q.id), k = L.map(q => (q ? q.id : '')).join(), ok = () => my === this.busy && this.state !== ''; await View.fetchAll(ids); if (!ok()) return false; if (!FOODS) FOODS = await View.fetchFood(); if (!ok()) return false; const v = this.view || (this.view = new View.View(this.g, FOODS)); await View.warm(this.g.renderer, FOODS); if (!ok()) return false; if (!this.sent && this.g.send) { this.sent = true; try { await this.g.send(); const near = new Set(), mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); const both = new THREE.Group(), had = new Set(); this.g.scene.traverse(o => { if (o.isLOD) o.traverse(m => { if (m.isMesh) near.add(m); }); const n = o.nearGeo; for (const g of [n, n && n.userData.distant]) if (g && !had.has(g)) { had.add(g); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; both.add(m); near.add(m); } }); this.g.scene.add(both); try { await drawInTurns(this.g.renderer, this.g.scene, this.cam, { only: near, every: true, all: true, dot: true, mat, gone: () => !ok() }); } finally { this.g.scene.remove(both); mat.dispose(); } } catch (e) { console.warn('trolley send', e); } if (!ok()) return false; }      // (all of Lidl on the chip now, what's on the shelves as it is close up as well (3.5 MB), and a row's far-off shape, not a piece at a time as it comes into sight)
    const r = this.race && this.state !== 'pick' ? this.race : new Race({ racers: L }); v.crew(r, this.names()); if (this.key_ === k && this.drawn && !wait) return true; if (this.key_ !== k || !this.drawn) { const R = this.g.renderer, off = []; v.props.all(true); v.root.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; off.push(o); } }); v.fresh = true; v.update(1 / 60, r, max(0, L.findIndex(q => q && q.level === null)), { ...this.vo, intro: 3, quiet: true }); try { if (R.compileAsync) await Promise.race([R.compileAsync(this.g.scene, this.cam), new Promise(f => setTimeout(f, 3000))]); if (this.state !== '' && this.covered && document.body.classList.contains('ready')) { R.render(this.g.scene, this.cam); this.drawn = true; } } catch (e) { console.warn('trolley warm', e); } for (const o of off) o.frustumCulled = true; this.key_ = k; v.fresh = true; }
    return ok(); }

  // ---------------------------------------------------------------- the race
  async begin(info) {
    newRivals(); this.set = false; this.info = info; this.race = new Race({ seed: info.seed, racers: info.L, laps: LAPS }); this.race.ghost = this.room && !this.host; this.ev.length = 0; this.acc = 0; this.homeAt = this.doneAt = 0; this.follow = 0; this.told = ''; this.drove = false; this.slid = this.saved.slid || 0; this.me = this.room ? (this.N ? this.N.me : -1) : info.L.findIndex(q => q && q.level === null); if (this.N) this.N.race(this.race, info);
    this.go('wait'); this.covered = true; this.hud.mode(''); this.hud.wait('TROLLEY RACING', this.room ? 'Everybody\'s getting in' : 'In you get'); if (await this.build(info.L)) this.ready_(); }
  ready_() { if (this.set) return; this.set = true; if (this.room && !this.host) this.g.net.send({ t: 'trR' }); if (!this.room) this.toRace(); }
  again() { if (this.state === 'wait') this.set = false; this.build(this.info.L).then(ok => { if (ok) this.ready_(); }); }
  toRace() { if (this.state === 'race') return; newGame(); this.go('race'); this.covered = false; this.still = false; this.hud.hide(); this.mode_(); if (this.view) this.view.fresh = true; this.padT = 0; this.placed = 0; this.snd.play('ready', null, 0.6); }
  mode_() { const c = this.me >= 0 && this.race.cars[this.me]; this.hud.mode(c && !c.fin && !c.gone ? 'play' : 'watch', this.me < 0 ? 'YOU\'RE IN THE NEXT ONE. TAP TO SEE SOMEBODY ELSE' : ''); }
  end() { this.busy++; this.race = null; this.info = null; this.set = false; this.snd.roll(false); }

  // ---------------------------------------------------------------- in a room: the host lines everybody up, the computer has what's left up to eight, and it's off once they've all said they're there
  folk() { const n = this.g.net; return [n.id, ...n.players.keys()].filter(Boolean); }
  charOf(p) { const n = this.g.net, c = p === n.id ? n.char : (n.players.get(p) || {}).char; return WHO.includes(c) ? c : 'ronnie'; }
  nickOf(p) { const n = this.g.net; return String((p === n.id ? n.name : (n.players.get(p) || {}).name) || 'SOMEBODY').slice(0, 12).toUpperCase(); }
  deal() {
    const F_ = shuffle(this.folk()).slice(0, SEATS), lv = LEVELS[optNum('trlev')] ? optNum('trlev') : 1, used = new Set(F_.map(p => this.charOf(p))), B = shuffle(WHO.filter(x => !used.has(x))), L = F_.map(p => ({ id: this.charOf(p), level: null, p })); while (L.length < FILL) L.push({ id: B.pop() || WHO[floor(random() * WHO.length)], level: lv }); const Q = shuffle(L), seats = Q.map(q => q.p || null), info = { id: 1 + floor(random() * 1e8), seed: 1 + floor(random() * 1e9), L: Q.map(q => ({ id: q.id, level: q.level })), names: Q.map(q => (q.p ? this.nickOf(q.p) : null)), go: false };
    this.end(); this.here.clear(); if (this.N) this.N.dispose(); this.N = this.net(seats, info); this.begin(info); this.N.tellAll(); }
  net(seats, info) { return makeNet({ net: this.g.net, seats, info, onInfo: (i) => this.heard(i), onHost: (h) => this.handed(h) }); }
  join() { this.N = this.net([], {}); this.go('wait'); this.hud.mode(''); this.hud.wait('TROLLEY RACING', `${String(this.g.net.hostName || 'The host').slice(0, 20)} is lining everybody up`); }
  // (from the host, looked over by net.js: who's in which trolley)
  heard(i) { if (this.info && this.info.id === i.id && this.race) { this.info.names = i.names; this.info.go = i.go; this.me = this.N.me; if (this.view) this.view.names.say(this.names(), View.COLOURS); if (this.state === 'race') this.mode_(); return; } this.end(); this.begin(i); }
  handed(now) { if (!now) return; if (!this.info || this.state === 'wait' || !this.race) { this.deal(); return; } this.race.ghost = false; if (this.state === 'full') this.toFull(); this.hud.msg('YOU\'RE THE HOST NOW', '', 'info', 2, 2); }

  // ---------------------------------------------------------------- the buttons
  down(k) { initAudio(); if (this.state !== 'race') return; if (k === 'view') { this.first = !this.first; this.hud.view(this.first); this.keep(); return; } const b = this.C[k]; if (b) { b.on = true; b.hit = true; } }
  up(k) { const b = this.C[k]; if (b) b.on = false; }
  letGo() { const C = this.C; C.keys.clear(); C.x = C.y = 0; for (const k of ['slide', 'use']) C[k].on = C[k].hit = false; this.hud.drop(); }
  key(e, d) { if ((e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) || this.state !== 'race' || document.body.classList.contains('paused')) return; const K = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'use', KeyE: 'use', ShiftLeft: 'slide', ShiftRight: 'slide', KeyC: 'view' }[e.code]; if (!K) return; e.preventDefault(); if (e.repeat) return; if (K.length === 1) { d ? this.C.keys.add(K) : this.C.keys.delete(K); return; } this.hud.press(K, d); d ? this.down(K) : this.up(K); }
  padPause(k) { const R = document.getElementById('pause'), at = [...R.querySelectorAll('.pback')].find(b => b.offsetWidth), on = document.getElementById('pause-resume'); if (k === 'start') on.click(); else padMenu(R, k, () => (at || on).click(), '#pause-resume'); }
  resting() { this.hush(true); const p = readPad(); this.padSeen(p); if (p) { const d = padDir(); if (d) this.padPause(d); } }
  hush(q) { if (q && !this.quiet) { this.letGo(); this.snd.roll(false); } this.quiet = q; }
  padSeen(p) { const k = p && p.used > this.fingerT ? p.kind : ''; this.hud.pad(k); if (this.padB !== !!k) { this.padB = !!k; document.body.classList.toggle('padnav', !!k); } }
  padKey(k, d, gone) { if (gone) { this.letGo(); return; } if (document.body.classList.contains('paused')) { if (d) this.padPause(k); return; } if (k === 'start') { if (d) this.g.pause(); return; } if (this.hud.scr) { if (d) this.hud.nav(k); return; } const b = { a: 'use', b: 'use', x: 'slide', r1: 'slide', l1: 'slide', y: 'view' }[k]; if (b) { this.hud.press(b, d); d ? this.down(b) : this.up(b); } }
  // a phone's stick is the pedal as well: pushed anywhere it goes, pulled back it brakes and then backs up, let go and it stops (the owner's rule for the cars)
  input() {
    const C = this.C, I = this.I, p = this.padNow; for (const k of ['slide', 'use']) { I[k] = C[k].on || C[k].hit ? 1 : 0; C[k].hit = false; } I.x = I.y = 0; if (this.quiet) { I.slide = I.use = 0; return I; }
    const K = C.keys, kx = (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0), ky = (K.has('u') ? 1 : 0) - (K.has('d') ? 1 : 0); if (this.padB && p) { const b = p.b; I.x = p.lx || (b.right ? 1 : 0) - (b.left ? 1 : 0); I.y = (b.r2 || 0) - (b.l2 || 0) || (abs(p.ly) > 0.4 || b.up || b.down ? -p.ly || (b.up ? 1 : 0) - (b.down ? 1 : 0) : 0); } else if (kx || ky) { I.x = kx; I.y = ky; } else if (C.x || C.y) { const m = min(1, hypot(C.x, C.y) * 1.5); I.x = max(-1, min(1, C.x * 1.25)); I.y = C.y < -0.55 && -C.y > abs(C.x) * 0.9 ? -1 : m; }
    I.x = I.x > 0 ? I.x ** 1.25 : -((-I.x) ** 1.25); return I; }

  // ---------------------------------------------------------------- a frame
  update(dt) {
    this.t += dt; this.st += dt; const p = this.padNow = readPad(), H = this.hud; this.padSeen(p); this.hush(document.body.classList.contains('paused')); if (p && (this.quiet || H.scr)) { const d = padDir(); if (d) this.quiet ? this.padPause(d) : H.nav(d); } if (this.state !== 'race' || this.st < 3) this.snd.step(); if (this.state === 'pick') return;
    if (this.state === 'wait') { if (!this.set || !this.info) return; if (this.host && this.room) { const slow = this.folk().filter(x => x !== this.g.net.id && this.N.seats.includes(x) && !this.here.has(x)); if (!slow.length || this.st > WAIT) { this.info.go = true; this.N.tellAll(); this.toRace(); } } else if (this.info.go) this.toRace(); return; }
    if (this.state !== 'race') return; const r = this.race; if (!r) return; const E = this.ev; E.length = 0; this.acc = min(this.acc + dt, DT * 5); while (this.acc >= DT) { this.acc -= DT; let L; if (this.room) { this.me = this.N.me; L = this.N.step(this.me >= 0 ? this.input() : null); } else { this.map.clear(); const c = r.cars[this.me]; if (!c.fin) this.map.set(this.me, this.input()); L = r.step(this.map); } for (const e of L) E.push(e); } for (const e of E) try { this.on(e); } catch (x) { console.warn('trolley', e && e.k, x); }
    const c = this.me >= 0 ? r.cars[this.me] : null, home = !!(c && c.fin), eyes = this.eyes(c, home), o = this.vo; o.ahead = this.acc; o.intro = r.phase === 'count' ? max(0, -r.t) : 0; o.free = home && this.follow === 0; o.first = this.first && eyes === this.me && !home; this.view.update(dt, r, eyes, o); this.page(dt, c, home);
    if (r.phase === 'done' && !this.doneAt) this.doneAt = this.t; if (this.room ? this.doneAt && this.t - this.doneAt > 2 && this.t - this.homeAt > 3 : (this.homeAt && this.t - this.homeAt > HOME) || (this.doneAt && this.t - this.doneAt > 2 && !home)) this.toFull(); }
  // whose trolley's looked at: yours, or once you're home (or if you've come in late) whoever's tapped round to
  eyes(c, home) { const r = this.race; if (c && !home) return this.me; const L = r.cars.filter(q => q && !q.gone).sort((a, b) => a.place - b.place); if (!L.length) return 0; if (home && this.follow === 0) return this.me; const q = L[(this.follow - (home ? 1 : 0)) % L.length]; return q.slot; }
  page(dt, c, home) {
    const r = this.race, H = this.hud, n = r.cars.filter(q => q && !q.gone).length, w = c || r.cars[this.eyes(c, home)]; if (!w) return; H.place(w.fin || w.place, n); H.lap(min(r.laps, max(1, w.lap + 1)), r.laps); H.time(w.fin ? w.end : max(0, r.t)); H.map(r, w.slot, CSS_, dt); if (!c) { this.snd.roll(false); return; } H.food(c.food, c.fk, c.fk === F.baguette ? c.ft / 7 : c.fk === F.doughnut ? c.ft / 14 : c.ft / 3.8); H.slide(c.sl ? min(1, c.ch / 1.4) : 0, c.ch > 0.45);
    const v = hypot(c.vx, c.vz) / GO.top; this.snd.roll(!this.quiet && !home && r.phase === 'run', v, !!c.sl, c.z > 15 || c.x > 15); if (home) return;
    // (nobody's told them: the stick's the pedal; SLIDE's for the tight ones; they're going the wrong way)
    if (!this.drove) { if (abs(c.gas) > 0.1 && r.t > 0) this.drove = true; else if (r.t > 1.4 && H.touchy() && !this.padB) { this.drove = true; H.msg('PUSH TO GO', 'The stick\'s the pedal. Let go to stop', 'info', 3.2); } } if (this.slid < 3 && r.t > 5 && abs(c.w) > 1.6 && v > 0.7 && !c.sl && this.t > (this.tipT || 0)) { this.tipT = this.t + 14; H.msg('HOLD SLIDE', 'In a tight bend. Let go for a push', 'info', 2.8); } if (c.wrong > 1.2 && this.t > (this.wrT || 0)) { this.wrT = this.t + 3; H.msg('WRONG WAY', 'Follow the yellow arrows', 'bad', 2.4, 2); } }
  at(s) { const d = this.view && this.view.D[s]; return d && s !== this.me ? new THREE.Vector3(d.x, 0.7, d.z) : null; }
  // what's happened: seen, heard, felt, said
  on(e) {
    const r = this.race, mine = e.slot === this.me && this.me >= 0, H = this.hud, S = this.snd, pos = e.slot !== undefined ? this.at(e.slot) : null; if (this.view) this.view.on(e); const vol = (v, far = 0.6) => (mine ? v : v * far);
    if (e.k === 'count') { H.big('n', String(e.n), '', 0.96); S.play('beep', null, 0.45); buzz(12); } else if (e.k === 'go') { H.big('go', 'GO', '', 0.9); S.play('go', null, 0.5); buzz(24); H.again(); }
    else if (e.k === 'bump') { const me = mine || e.on === this.me; S.play('clang', me ? null : pos, min(1, 0.2 + e.v * 0.13) * (me ? 0.8 : 0.6)); if (me) { buzz(12); rumble(0.3, 0.4, 90); } } else if (e.k === 'wall') { S.play('knock', pos, vol(min(0.9, 0.15 + e.v * 0.1))); if (mine) { buzz(14); rumble(0.4, 0.3, 90); } } else if (e.k === 'soft') { S.play(/cone|sign/.test(SOFT_[e.i]) ? 'cone' : 'boxes', pos, vol(0.7)); if (mine) buzz(10); }
    else if (e.k === 'got') { S.play('got', pos, vol(0.5, 0.25)); if (mine) buzz(8); } else if (e.k === 'use') { const k = [null, 'hot', 'squirt', 'bowl', 'fizz', 'ready', 'tumble', 'saved', 'gulp'][e.food]; S.play(k, pos, vol(0.7)); if (mine) { const q = FOOD[e.food]; if (!(this.saved.told || {})[e.food]) { this.saved.told = { ...(this.saved.told || {}), [e.food]: 1 }; store(this.saved); H.msg(q.n, q.line, 'food', 1.7); } } }
    else if (e.k === 'push') { S.play('push', pos, vol(0.6, 0.3)); if (mine) { buzz(16); if (this.slid < 9) { this.slid++; this.saved.slid = this.slid; } } } else if (e.k === 'had') { S.play('spin', pos, vol(0.6)); if (mine) { buzz([20, 40, 20]); rumble(0.6, 0.6, 240); const by = e.by >= 0 && e.by !== e.slot ? this.who(e.by) : ''; H.msg(HAD[e.food] || 'OI', by ? `${by}'s doing` : 'Your own doing', 'bad', 1.7, 2); } else if (e.by === this.me && this.me >= 0) { H.msg('GOT ' + this.who(e.slot), '', 'good', 1.4); buzz(12); } }
    else if (e.k === 'saved') { S.play('saved', pos, vol(0.8)); if (mine) H.msg('SAVED BY THE DOUGHNUT', '', 'good', 1.5); } else if (e.k === 'soaked') { if (mine) H.msg('SOAKED', 'No grip for a bit', 'bad', 1.4, 2); } else if (e.k === 'bonk') S.play('bonk', new THREE.Vector3(e.x, 0.2, e.z), min(0.7, e.v * 0.1));
    else if (e.k === 'place') { if (mine && this.t > (this.plT || 0)) { this.plT = this.t + 0.7; S.play(e.place < e.was ? 'up' : 'down', null, 0.4); } } else if (e.k === 'lap' && mine) { S.play('lap', null, 0.5); const b = (this.saved.best || {}).lap, rec = !b || e.v < b; if (rec) { this.saved.best = { ...(this.saved.best || {}), lap: e.v }; store(this.saved); } H.msg(e.lap === r.laps - 1 ? 'LAST LAP' : clock(e.v), e.lap === r.laps - 1 ? clock(e.v) + (rec && b ? ', your best yet' : '') : rec && b ? 'Your best lap yet' : 'That lap', rec && b ? 'good' : 'info', 2, 2); }
    else if (e.k === 'finish') { if (mine) this.home(e); else if (this.me >= 0 && r.cars[this.me].fin === 0 && e.place === 1) H.msg(this.who(e.slot) + ' HAS WON', 'Keep going', 'info', 2); } else if (e.k === 'help' && mine) H.msg('BACK ON THE LINE', '', 'info', 1.4); }
  home(e) { const c = this.race.cars[this.me], first = e.place === 1; if (c.dnf) return; this.homeAt = this.homeAt || this.t; this.mode_(); this.hud.big('end', first ? 'YOU WON!' : nth(e.place), clock(e.v), 2.8); this.snd.play('home', null, first ? 0.9 : 0.5); this.snd.roll(false); buzz(first ? [30, 50, 30, 50, 60] : 30); const B = this.saved.best || (this.saved.best = {}), lap = c.best, L0 = B.lap; this.rec = ''; if (!B.race || e.v < B.race) { if (B.race) this.rec = `Your best race yet: ${clock(e.v)}`; B.race = e.v; } if (lap && (!L0 || lap < L0)) B.lap = lap; this.saved.n = (this.saved.n || 0) + 1; if (first) this.saved.w = (this.saved.w || 0) + 1; store(this.saved); }
  // ---------------------------------------------------------------- how it finished
  toFull() {
    const r = this.race; if (!r) return; const again_ = this.state === 'full'; if (!again_) { if (r.phase !== 'done') { r.rank(); } this.go('full'); this.covered = true; this.still = true; this.snd.roll(false); this.hud.mode(''); if (this.room && r.phase === 'done') this.rivals(); } const L = r.cars.filter(q => q && !q.gone).sort((a, b) => (a.fin || 99) - (b.fin || 99) || a.place - b.place), c = this.me >= 0 ? r.cars[this.me] : null, pl = c ? c.fin || c.place : 0, T = (q) => (q.fin && !q.dnf ? clock(q.end) : q.level === null ? 'STILL OUT' : clock(this.guess(q))), won = L[0]; let news = ''; try { news = this.room ? endLine() || '' : ''; } catch (e) {}
    this.hud.full({ title: pl === 1 ? 'YOU WON!' : c ? `YOU CAME ${nth(pl)}` : `${this.who(won.slot)} WON`, sub: c && pl > 1 ? `${this.who(won.slot)} won it in ${T(won)}` : 'Three laps of Lidl', best: this.rec || '', news, rows: L.map((q, i) => ({ p: i + 1, id: q.id, name: this.who(q.slot), time: T(q), lap: q.best ? clock(q.best) : '', me: q.slot === this.me })), btns: this.room ? (this.host ? [['leave', 'LEAVE', ''], ['again', 'NEXT RACE', 'go']] : [['leave', 'LEAVE', '']]) : [['change', 'CHANGE', ''], ['again', 'NEXT RACE', 'go']], wait: this.room && !this.host ? 'The host starts the next one' : '' }); this.rec = again_ ? this.rec : this.rec; }
  // (still out when yours was over, on your own: what they were on for)
  guess(q) { const r = this.race, v = max(3.5, q.p / max(1, r.t)); return r.t + max(0, r.laps * LAP - q.p) / v; }
  // who beat who, for the rivalries: everybody who's really somebody, by where they came
  rivals() { const N = this.N, r = this.race; if (!N || this.me < 0) return; const a = r.cars[this.me].fin; if (!a) return; for (let s = 0; s < r.cars.length; s++) { const p = N.seats[s]; if (!p || s === this.me || !r.cars[s] || !r.cars[s].fin) continue; try { rival(this.g.net, p, r.cars[s].fin > a ? 'trw' : 'trl'); } catch (e) {} } }
  dispose() { this.end(); this.state = ''; const g = this.g, net = g.net; for (const f of this.offs) f(); if (this.N) this.N.dispose(); this.snd.dispose(); if (this.view) this.view.dispose(); this.view = null; if (View) View.drop(); FOODS = null; this.hud.dispose(); if (net) net.makeAvatar = this.mk; document.body.classList.remove('fives', 'trolley', 'padnav', 'fives-scr'); if (g.touch) g.touch.show(true); g.player.rig.visible = true; }
}
import { SOFT } from './track.js'; import { COLOURS } from './view.js'; const SOFT_ = SOFT.map(s => s[0]), CSS_ = COLOURS.map(c => '#' + c.toString(16).padStart(6, '0')), HAD = { [F.ketchup]: 'KETCHUP', [F.orange]: 'BOWLED OVER', [F.baguette]: 'POKED', [F.energy]: 'FLATTENED' }; void ceil; void sin; void cos;
