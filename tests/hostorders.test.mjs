// WHO'S THE HOST, in every order it can go wrong (roomload's hostfreeze failed one run in two on GitHub): the host's page
// frozen for longer than the room server waits, a mate's page starting again at any moment before, during or after it, the
// host coming back before, between or after the mate, either of them held up again, the host's page loading again
// too, and a third player left in the game. However it goes: one host, whose game is really running, and everyone in it.
//
// No 3D and no waiting: the real room server (server/worker.js) and the real js/net.js, on a pretend clock that jumps from one
// event to the next (minutes of a room in a few ms). The page round them (what menu.js and main.js do with the room) is a
// small stand-in, Page below: change how they start a game, come back to a room or answer 'whatgame', and change it here.
// HO=<name> plays one order and prints what happened. HO_NET=<path> plays them with another net.js
import path from 'path';
import { pathToFileURL } from 'url';
import { registerHooks } from 'node:module';
import { ROOT, checker } from './lib/game.mjs';
import { installGlobals, makeEnv } from './lib/durable.mjs';

const real = { setImmediate: globalThis.setImmediate }, turn = () => new Promise(r => real.setImmediate(r));
const PLACES = ['pub', 'garden'], LAG = 40, OVER = 10;

class Sim {
  constructor(worker, env, Net, log) { Object.assign(this, { worker, env, Net, log, t: 1.8e12, q: [], n: 0, cur: null, worlds: 0 }); this.t0 = this.t; }
  now() { return (this.t - this.t0) / 1000; }
  say(who, s) { if (this.log) console.log(`  ${this.now().toFixed(1).padStart(6)}s ${who}: ${s}`); }
  at(ms, page, f) { const e = { t: this.t + Math.max(0, ms || 0), n: ++this.n, page, f }; this.q.push(e); return e; }
  // (a frozen page's timers and messages wait until it's going again, in the order they came; a closed page's never happen)
  async run(secs) {
    const end = this.t + secs * 1000;
    for (;;) { let k = -1; for (let i = 0; i < this.q.length; i++) { const e = this.q[i], b = this.q[k]; if (k < 0 || e.t < b.t || (e.t === b.t && e.n < b.n)) k = i; }
      if (k < 0 || this.q[k].t > end) break; const e = this.q[k]; this.q[k] = this.q[this.q.length - 1]; this.q.pop();
      if (e.off || (e.page && e.page.dead)) continue;
      if (e.page && e.page.frozenTo > e.t) { e.t = e.page.frozenTo; this.q.push(e); continue; }
      this.two(Math.max(this.t, e.t)); this.t = Math.max(this.t, e.t); this.cur = e.page; e.f(); await turn(); this.cur = null; }
    this.two(end); this.t = end;
  }
  // how long two pages, both going, have each thought they're the host (over), and with the room passing on what both of them say (both)
  two(to) { const hs = (this.tabs || []).filter(t => { const p = t.page, n = p && p.net; return n && !p.dead && p.frozenTo <= this.t && n.host && n.wanted; }), on = hs.filter(t => { const w = t.page.net.ws; return w && w.readyState === 1 && w.sock && !w.sock.closed; });
    const d = (to - this.t) / 1000; this.a = hs.length > 1 ? (this.a || 0) + d : 0; this.b = on.length > 1 ? (this.b || 0) + d : 0; this.over = Math.max(this.over || 0, this.a); this.both = Math.max(this.both || 0, this.b); }
}

// a line to the room (the browser's WebSocket, over a pretend network)
const wsClass = (S) => class {
  constructor(url) { const p = this.page = S.cur; this.readyState = 0; p.lines.add(this);
    S.at(LAG, null, async () => { const res = await S.worker.fetch(new Request('http://local' + url.replace(/^ws:\/\/[^/]*/, ''), { headers: { Upgrade: 'websocket' } }), S.env, {}), k = this.sock = res.webSocket.peer;
      const down = (s) => S.at(LAG, p, () => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data: s }); });
      S.at(LAG, p, () => { if (this.readyState === 0) this.readyState = 1; }); for (const s of k.got.splice(0)) down(s);
      const shut = () => S.at(LAG, p, () => { if (this.readyState === 3) return; this.readyState = 3; if (this.onclose) this.onclose({}); });
      if (k.closed) { shut(); return; }
      k.send = (s) => { if (k.closed) throw new Error('closed'); down(s); }; k.close = () => { if (!k.closed) { k.closed = true; shut(); } };
      if (this.gone) this.hang(); }); }
  send(d) { if (this.readyState === 1) S.at(LAG, null, () => { if (!this.sock.closed) S.roomFor(CODE).room.webSocketMessage(this.sock, d); }); }
  close() { this.readyState = 3; this.hang(); }
  hang() { this.gone = true; S.at(LAG, null, () => { const k = this.sock; if (k && !k.closed) { k.closed = true; S.roomFor(CODE).room.webSocketClose(k, 1000, '', true); } }); }
};
const CODE = 'TEST';

// one page of the game, as far as the room's concerned: menu.js (rejoin, mpConnect, go) and main.js (its net.on.*)
class Page {
  constructor(S, tab) { Object.assign(this, { S, tab, lines: new Set(), frozenTo: 0, dead: false, stage: 0 }); this.doc = { hidden: false, addEventListener() {} }; tab.page = this; tab.loads = (tab.loads || 0) + 1; }
  say(s) { this.S.say(this.tab.name, s); }
  mark() { const n = this.net; if (n && n.code && n.wanted) this.tab.ss.set('rs_inroom', JSON.stringify({ code: n.code, host: !!(n.host || n.wantHost), spare: n.host && n.spare ? n.spare : undefined, g: this.going ? 1 : 0, place: this.place })); }
  connect(before) {
    const n = this.net = new this.S.Net(); n.before = before || null; n.stage = () => (this.going ? 1 : 0); n.game = () => ({ place: this.place, mode: 'roam' }); this.menuOn(n);
    const w = n.connect(CODE, this.tab.name, 'ws://x'); setInterval(() => { this.mark(); if (!n.connected || this.going) return; if (!n.host) n.send({ t: 'whatgame' }); if (this.roomGame && (n.host ? n.spare && Date.now() - n.spare.at > 5000 : n.hostQuiet() > 5000)) this.into(this.roomGame); }, 3000);
    return w.then(() => { this.mark(); this.say(`in the room${n.host ? ' as the host' : ''}`); }, (e) => { this.say('not in: ' + e.message); });
  }
  into(m) { if (this.going || !m || !m.place) return; this.place = m.place; this.go(); }
  menuOn(n) { n.on = { welcome: n.on.welcome, welcomeFail: n.on.welcomeFail };
    n.on.setup = (m, p) => { if (n.host || !p || String(p.id) !== String(n.hostId)) return; this.into(m); };
    n.on.host = (m) => { this.say(`(menus) the host is ${n.host ? 'me' : m.name}, ${m.why}`); this.mark(); if (!n.host && m.why === 'given' && m.from === n.id) { this.into(this.gaveFor); this.gaveFor = null; } };
    n.on.hostGave = (m) => { this.gaveFor = m; }; n.on.hostNo = n.on.whatgame = (m, p) => { if (n.host && this.going && p) n.send({ t: 'setup', to: p.id, place: this.place, mode: 'roam' }); }; }
  // (a page loaded again: index.html __autoRejoin, menu.js rejoin, and the host's game started again: rs_autogo)
  boot() { const m = JSON.parse(this.tab.ss.get('rs_inroom') || 'null'); if (!m) return; this.say(`page up again (${JSON.stringify(m)})`);
    this.connect({ host: m.host, spare: m.host ? m.spare || null : null }); if (m.g) this.roomGame = { place: m.place };
    if (m.host && m.g) { let k = 0; const go = () => { if (this.going || ++k > 120) return; if (!this.net.host) { setTimeout(go, 500); return; } this.place = m.place; this.go(); }; setTimeout(go, 600); } }
  go(own) { const n = this.net; if (own) n.spare = null; this.going = true; if (n.host) n.send({ t: 'setup', place: this.place, mode: 'roam' }); this.mark(); this.say(`loading ${this.place}`);
    setTimeout(() => this.attach(), 4000); }
  // main.js runGame: its own handlers, then PLAY
  attach() { const n = this.net; this.remote = false; n.stage = () => (this.running && !this.hollow ? 2 : 1); if (!n.host) { if (n.wantHost) this.guestSoon = true; else this.remote = true; }
    const setup = (to) => n.send({ t: 'setup', to, place: this.place, mode: 'roam' }), client = () => { this.remote = true; this.hollow = true; this.world = 0; };
    this.follow = () => { if (!this.guestSoon) return; this.guestSoon = false; if (!n.host) client(); };
    n.on.join = (m) => { if (n.host && !m.quiet) setup(m.id); }; n.on.whatgame = n.on.hostNo = (m, p) => { if (n.host && p) setup(p.id); };
    n.on.setup = (m, p) => { if (!n.host && p && String(p.id) === String(n.hostId) && String(m.to) === String(n.id) && m.place !== this.place) { this.say('the room is somewhere else: back to the lobby'); this.exit(); } };
    n.on.host = (m, was) => { this.say(`the host is ${n.host ? 'me' : m.name}, ${m.why}`);
      if (n.host) { this.guestSoon = false; if (!was) this.remote = false; } else if (was) { if (n.wantHost && m.why === 'back') this.guestSoon = true; else if (!this.remote) client(); }
      if (n.host && !was && this.hollow && this.running) setTimeout(() => { if (this.hollow && n.host && this.running) this.start(); }, n.gaveAt && Date.now() - n.gaveAt < 300000 ? 300 : 8000); };
    n.on.snap = (m) => { if (n.host) return; this.follow(); this.hollow = false; this.world = m.w; };
    this.snapT = setInterval(() => { if (n.host && this.running && !this.hollow) n.send({ t: 'snap', c: [], i: [], w: this.world }); }, 1000);
    this.playT = setTimeout(() => { this.start(); }, this.tab.build || 14000); }
  start() { this.running = true; if (this.remote) { this.hollow = true; this.world = 0; } else { this.hollow = false; this.world = ++this.S.worlds; } this.say(`playing${this.remote ? '' : ' (a new game, ' + this.world + ')'}`); }
  exit() { clearInterval(this.snapT); clearTimeout(this.playT); this.going = this.running = this.hollow = this.guestSoon = false; this.roomGame = null; this.net.stage = () => (this.going ? 1 : 0); this.menuOn(this.net); }
}
class Tab { constructor(S, name) { this.S = S; this.name = name; this.ss = new Map(); this.ls = new Map([['rs_pid', name.toLowerCase().padEnd(10, 'x')]]); }
  open() { return new Page(this.S, this); }
  freeze(secs) { const p = this.page; p.frozenTo = this.S.t + secs * 1000; p.say(`FROZEN for ${secs}s`); this.S.at(secs * 1000, null, () => p.say('going again')); }
  // (put out again and again: a phone drawing the level for a minute at a time, `gap` seconds of life between. GitHub, 2026-12-22)
  stutter(times, secs, gap) { for (let i = 0; i < times; i++) this.S.at(i * (secs + gap) * 1000, null, () => this.freeze(secs)); }
  reload(boot) { const p = this.page; p.say(`PAGE CLOSED, back in ${boot}s`); p.dead = true; for (const l of p.lines) if (l.readyState !== 3) l.hang(); const q = this.open(); this.S.at(boot * 1000, q, () => q.boot()); }
}

// one order of events. o: at (the host's page freezes: 'load' while it loads the game, 'play' in it), frz (for how long), re (the
// mate's page closes, secs after that), boot (how long it takes to come back), more: { hostAgain, mateFrz, hostRe, third, own }
async function play(S, o) {
  const as = (tab, f) => S.at(0, tab.page, f), H = new Tab(S, 'HOSTY'), G = new Tab(S, 'GUESTY'), all = [H, G];
  H.open(); as(H, () => H.page.connect()); await S.run(1); G.open(); as(G, () => G.page.connect()); await S.run(1);
  const T = o.third ? new Tab(S, 'THIRDY') : null; if (T) { all.push(T); T.open(); as(T, () => T.page.connect()); await S.run(1); }
  S.tabs = all; as(H, () => { H.page.place = 'pub'; H.page.go(true); }); await S.run(o.at === 'play' ? 30 : o.at === 'early' ? 2 : 6);
  const world = H.page.world; let rest = Math.max(o.frz, o.re ?? 0, (o.re ?? 0) + (o.boot || 0)) + 1;
  // (what's to come, in seconds from the freeze)
  S.at(0, null, () => (o.times ? H.stutter(o.times, o.frz, o.gap) : H.freeze(o.frz))); if (o.times) rest = Math.max(rest, o.times * (o.frz + o.gap));
  if (o.re != null) S.at(Math.max(0, o.re * 1000), null, () => G.reload(o.boot));
  if (o.mh) { S.at(o.mh * 1000, null, () => { if (G.page.net.host) S.mateHosted = 1; G.freeze(o.mhFrz); }); rest = Math.max(rest, o.mh + o.mhFrz); }      // (the mate held up while it's the host)
  if (o.mateFrz) { S.at((o.re + o.boot + 6) * 1000, null, () => G.freeze(o.mateFrz)); rest = Math.max(rest, o.re + o.boot + 6 + o.mateFrz); }
  if (o.hostAgain) { S.at((o.frz + o.hostAgain) * 1000, null, () => H.freeze(75)); rest = Math.max(rest, o.frz + o.hostAgain + 76); }
  if (o.hostRe != null) { S.at((o.frz + o.hostRe) * 1000, null, () => H.reload(5)); rest = Math.max(rest, o.frz + o.hostRe + 6); }
  if (o.own) S.at(o.own * 1000, G.page, () => {}), S.at(o.own * 1000, null, () => { const p = G.page; S.at(0, p, () => { if (p.net && p.net.host && !p.going) { p.place = PLACES[1]; p.go(true); } }); });
  // (the mate's never left waiting in the lobby: within three quarters of a minute of being back, or of the room giving up on the host
  // if that's later, they're in the game, whatever the host's doing by then: 8 s for someone to ask, 18 to load. And never in one
  // with nobody running it for longer than the room takes to give up on a host, and one more go for them, back a moment: 90 s)
  const by = o.re == null || o.mateFrz ? 0 : Math.max(o.re + o.boot, 62) + 45, before = by ? Math.min(by, rest + 60) : 0; let waited = false;
  if (before) { await S.run(before); waited = !G.page.running; }
  let empty = 0, worst = 0; for (let t = before; t < rest + 60; t++) { await S.run(Math.min(1, rest + 60 - t)); empty = !(G.page.running && G.page.hollow) ? 0 : G.page.frozenTo > S.t ? empty : empty + 1;      // (a page that's stopped dead isn't waiting)
    worst = Math.max(worst, empty); }
  const st = all.map(t => { const p = t.page, n = p.net; return { who: t.name, on: n && n.status, host: !!(n && n.host), running: !!p.running && !p.hollow, world: p.world || 0, place: p.place, knows: n && n.hostId, n: n && n.players.size, ups: t.loads }; });
  const hosts = st.filter(s => s.host), h = hosts[0], bad = []; if (S.over > OVER) bad.push(`two pages thought they were the host for ${S.over.toFixed(1)}s`); if (waited) bad.push(`GUESTY still wasn't in the game ${Math.round(before)}s after the freeze`); if (worst > 90) bad.push(`GUESTY was in a game nobody was running for ${worst}s`);
  if (hosts.length !== 1) bad.push(`${hosts.length} hosts`);
  for (const s of st) { if (s.running && !s.world) bad.push(`${s.who}'s game is empty`); if (s.on !== 'on') bad.push(`${s.who} isn't in the room`); if (!s.running) bad.push(`${s.who} isn't in the game`); else if (h && (s.world !== h.world || s.place !== h.place)) bad.push(`${s.who} is in a different game from the host`); if (s.n !== all.length - 1) bad.push(`${s.who} sees ${s.n} others`); }
  // (and the game that was on is still the one that's on, if the host was only out of it for a moment, or back before the mate could be in)
  if (o.at === 'play' && o.hostRe == null && !o.hostAgain && !o.own && !o.times && !o.mh && (o.frz <= 66 || (o.re != null && o.re + o.boot > o.frz - 15)) && h && h.world !== world) bad.push('the game that was on was lost');
  return { bad, st };
}

export function orders() {
  const L = [];
  const add = (o) => L.push({ name: Object.entries(o).map(([k, v]) => k + v).join('_'), ...o });
  // the host frozen in each part of its game, for less than, just over and well over the room's 60 s, against the mate's page
  // closing at each moment round that, and coming back quickly or slowly (before, as and after the room gives up on the host,
  // and before and after the host's back)
  for (const at of ['early', 'load', 'play']) for (const frz of [30, 59, 62, 90, 150]) { add({ at, frz }); for (const re of [1.5, 30, 58, 61, 66, frz - 1, frz + 1, frz + 5]) for (const boot of [2, 12, 35, 63, 100]) add({ at, frz, re, boot }); }
  // the host put out over and over, a second or few of life in between, the mate in the lobby or loading all the while
  for (const at of ['load', 'play']) for (const times of [2, 3, 4]) for (const frz of [62, 75, 105]) for (const gap of [0.1, 0.5, 1, 2, 3, 5, 9]) for (const re of [1.5, 58, 64]) for (const boot of [2, 35, 63]) for (const third of [0, 1]) add({ at, times, frz, gap, re, boot, ...(third ? { third } : {}) });
  // the host out for good or for a bit, and the mate, hosting by then, held up as well (GitHub, 2026-12-22: 181 s and 318 s in one go)
  for (const at of ['load', 'play']) for (const frz of [62, 75, 130]) for (const mh of [61.5, 66, 70, 74, 80, 100]) for (const mhFrz of [30, 59, 62, 90, 181, 318]) for (const third of [0, 1]) { const T = third ? { third } : {}; add({ at, frz, mh, mhFrz, ...T }); add({ at, frz, mh, mhFrz, re: 1.5, boot: 12, ...T }); }
  // the same as the first lot, with something else going wrong as well
  for (const at of ['load', 'play']) for (const frz of [62, 90]) for (const re of [1.5, 58, 64, frz + 1]) for (const boot of [2, 35, 63]) {
    for (const hostAgain of [0.1, 1, 4, 20]) add({ at, frz, re, boot, hostAgain }); add({ at, frz, re, boot, mateFrz: 85 }); add({ at, frz, re, boot, mateFrz: 85, hostAgain: 10 });
    for (const hostRe of [0.05, 0.5, 4]) add({ at, frz, re, boot, hostRe }); add({ at, frz, re, boot, third: 1 }); add({ at, frz, re, boot, third: 1, hostRe: 1 }); add({ at, frz, re, boot, own: frz - 4 }); }
  return L;
}

export default async function () {
  const C = checker('hostorders'), NM = path.join(ROOT, 'tests/node_modules'), url = (f) => pathToFileURL(f).href;
  installGlobals();
  registerHooks({ resolve(s, c, next) { if (s === 'three') return { url: url(path.join(NM, 'three/build/three.module.js')), shortCircuit: true }; if (s.startsWith('three/addons/')) return { url: url(path.join(NM, 'three/examples/jsm', s.slice(13))), shortCircuit: true }; return next(s, c); } });
  const worker = await import(url(path.join(ROOT, 'server/worker.js')) + '?t=' + Date.now());
  // (the browser's own things, each page's its own; put back after)
  let S = null; const names = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'WebSocket', 'document', 'window', 'localStorage', 'sessionStorage'], was = names.map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]), now0 = Date.now, warn0 = console.warn;
  const store = (k) => ({ getItem: (i) => S.cur.tab[k].get(i) ?? null, setItem: (i, v) => S.cur.tab[k].set(i, String(v)), removeItem: (i) => S.cur.tab[k].delete(i) });
  const { Net } = await import(url(process.env.HO_NET || path.join(ROOT, 'js/net.js')));
  const list = orders().filter(o => !process.env.HO || o.name === process.env.HO), failed = []; let secs = 0, most = [0, ''], both = [0, ''], mates = 0;
  try {
    const def = (k, d) => Object.defineProperty(globalThis, k, { configurable: true, ...d }), timer = (f, ms, every) => { const s = S, p = S.cur, e = { off: false }; const go = () => { e.cur = s.at(ms, p, () => { if (e.off) return; if (every) go(); f(); }); }; go(); return e; }, stop = (e) => { if (e) { e.off = true; if (e.cur) e.cur.off = true; } };
    def('setTimeout', { value: (f, ms) => timer(f, ms) }); def('setInterval', { value: (f, ms) => timer(f, ms, true) }); def('clearTimeout', { value: stop }); def('clearInterval', { value: stop });
    def('performance', { value: { now: () => S.t - S.t0 + 1000 } }); def('document', { get: () => (S.cur ? S.cur.doc : { hidden: false, addEventListener() {} }) }); def('window', { value: {} }); def('localStorage', { value: store('ls') }); def('sessionStorage', { value: store('ss') });
    Date.now = () => S.t; const t0 = process.hrtime.bigint();
    for (const o of list) { const { env, roomFor } = makeEnv(worker.Room); S = new Sim(worker.default, env, Net, !!process.env.HO); S.roomFor = roomFor; def('WebSocket', { value: wsClass(S) });
      let r; try { r = await play(S, o); } catch (e) { r = { bad: ['threw: ' + (e.stack || e)], st: [] }; }
      if (process.env.HO) console.log('  ' + JSON.stringify(r)); if (r.bad.length) failed.push([o.name, r]); if (S.mateHosted) mates++; if ((S.over || 0) > most[0]) most = [S.over, o.name]; if ((S.both || 0) > both[0]) both = [S.both, o.name]; }
    secs = Number(process.hrtime.bigint() - t0) / 1e9;
  } finally { for (const [k, d] of was) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } Date.now = now0; console.warn = warn0; }
  for (const [n, r] of failed.slice(0, 12)) C.ok(false, `${n}: ${r.bad.join(', ')}: ${JSON.stringify(r.st)}`);
  if (failed.length > 12) C.ok(false, `and ${failed.length - 12} more`);
  C.ok(list.length > 0, 'no such order');
  console.log(`  hostorders: ${list.length} orders in ${secs.toFixed(0)}s, ${failed.length} went wrong; two hosts at once for ${most[0].toFixed(1)}s at the most (${most[1]}), ${both[0].toFixed(1)}s with the room hearing both (${both[1]}); the mate frozen as the host in ${mates}`);
  return C.fails;
}
