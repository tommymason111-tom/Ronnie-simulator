// MULTIPLAYER, step 1: room codes and seeing each other.
// Everyone in a room connects to the relay (server/worker.js on Cloudflare). Each player sends where their head and
// hands are (and how big they've got) about 15 times a second; everyone else draws them as a Ronnie: his scanned
// head and shoulders, a body that fills out as he eats, arms reaching to where his hands are, legs that walk when he
// moves, and a name tag. The host is whoever started the room; joiners are sent to the same place and game.
import * as THREE from 'three';
import { heightOf } from './config.js';
import { pcolAssign, pcolRecv } from './pcolors.js';      // (each player's own colour: the host hands them out)
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const RELAY = 'wss://ronnie-mp12.ronnie-sim.workers.dev';      // (the 12-player room server; the old 6-player one is ronnie-mp)
const SEND_HZ = 20;                  // where you are, up to 20 times a second (only when it's changed; once a second regardless)
// this device's player ID: kept, so dropping out and coming back to the same room makes you the same player again
export const devicePid = () => { try { let p = localStorage.getItem('rs_pid'); if (!p || !/^[a-z0-9]{8,12}$/.test(p)) { p = Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join(''); localStorage.setItem('rs_pid', p); } return p; } catch (e) { return null; } };
// how bent each finger is (0 straight .. 9 curled), thumb first, from a tracked hand's joints: 5 characters a hand
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
function fingerCurls(hand) {
  const J = hand && hand.joints; if (!J || !J['index-finger-tip']) return null; let s = '';
  for (const f of ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']) {
    const m = J[f + '-metacarpal'], p = J[f + '-phalanx-proximal'], t = J[f + '-tip']; if (!m || !p || !t) { s += '0'; continue; }
    m.getWorldPosition(_a); p.getWorldPosition(_b); t.getWorldPosition(_c); const u = _b.clone().sub(_a).normalize(), v = _c.sub(_b).normalize();
    s += Math.max(0, Math.min(9, Math.round(Math.acos(Math.max(-1, Math.min(1, u.dot(v)))) / 1.7 * 9))); }
  return s;
}
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
// the room's own messages (who's in, who hosts, the welcome): from the room only. One passed on from a player (it starts
// {"f":"<who sent it>") is someone's game passing itself off as the room ("you're the host now", "X left"), and is dropped
export const ROOM_ONLY = new Set(['welcome', 'join', 'leave', 'host', 'pong', 'own', 'refused', 'bye']);
// what only the host's game sends: the squad and the food, the clock and the mode, the attacks, Imposter's referee calls.
// From anyone else it's dropped: any guest's game could move everyone's food or end their game, and the old host's last
// snapshots, sent just after it handed hosting on, put things back where they'd been. (Prop Hunt, Search & Destroy, the
// Boss Fight, the READY card and the lobby check who sent theirs themselves)
export const HOST_ONLY = new Set(['snap', 'def', 'say', 'dir', 'end', 'stun', 'announce', 'coming', 'woke', 'hitby', 'restart', 'wx', 'pu', 'bbqS', 'bbqF',
  'imStart', 'imDead', 'imBar', 'imMeet', 'imVoted', 'imRes', 'imRound', 'imSabOn', 'imSabOff', 'imFixed', 'imWin', 'imLobby', 'imSync', 'imNo', 'imJoin', 'imGone', 'imRef', 'imWho', 'pcol']);

export { RemoteRonnie };
// every message from the room is checked before the game sees it. Messages only come from other copies of this game,
// but an older version, a bug, or someone messing about could send anything: a number where a list goes, a huge list,
// null in a position. Those made the game throw, or put people and things at impossible positions that then spread
// through the physics. A message that isn't sensible is simply dropped.
const POSE_VEC = { h: 3, l: 3, rh: 3, q: 4 };
// what each kind of message must carry (a field ending ! is required): positions are real numbers in lists of the right
// length; lists of things (held food, the host's snapshot) have numbers where the game does sums with them
const nums = (a, from, to) => { for (let i = from; i < Math.min(to, a.length); i++) if (a[i] !== undefined && a[i] !== null && typeof a[i] !== 'number') return false; for (let i = from; i < Math.min(to, a.length); i++) if (a[i] === null) return false; return true; };
const T = {
  v2: (x) => Array.isArray(x) && x.length === 2 && x.every(n => typeof n === 'number' && Math.abs(n) < 1e5),
  v3: (x) => Array.isArray(x) && x.length === 3 && x.every(n => typeof n === 'number' && Math.abs(n) < 1e5),
  v4: (x) => Array.isArray(x) && x.length === 4 && x.every(n => typeof n === 'number' && Math.abs(n) < 1e5),
  num: (x) => typeof x === 'number', str: (x) => typeof x === 'string', id: (x) => typeof x === 'string' || typeof x === 'number',
  arr: (x) => Array.isArray(x), obj: (x) => !!x && typeof x === 'object' && !Array.isArray(x),
  holds: (x) => Array.isArray(x) && x.every(e => Array.isArray(e) && e.length >= 4 && nums(e, 1, 11)),
  chars: (x) => Array.isArray(x) && x.every(a => Array.isArray(a) && a.length >= 2 && nums(a, 2, a.length)),
  items: (x) => Array.isArray(x) && x.every(r => Array.isArray(r) && r.length >= 11 && nums(r, 3, 11)),
};
const SCHEMA = {
  p: { 'h!': 'v3', 'q!': 'v4', 'l!': 'v3', 'rh!': 'v3', s: 'num', st: 'num', ts: 'num', c: 'str' },      // (a pose: where their head and both hands are, always all four)
  hitby: { 'v!': 'v2' }, hitc: { 'id!': 'id', 'p!': 'v3', 'v!': 'v3', part: 'str' }, punch: { 'v!': 'v2', at: 'v3', s: 'num', target: 'id', side: 'str' },
  rgrab: { 'side!': 'str', ph: 'str', p: 'v3', v: 'v3', id: 'id', part: 'str' }, throw: { 'nid!': 'id', 'p!': 'v3', 'v!': 'v3' }, rel: { 'nid!': 'id', 'p!': 'v3', q: 'v4' },
  hold: { 'h!': 'holds' }, snap: { 'c!': 'chars', 'i!': 'items' }, sfx: { 'n!': 'str', 'p!': 'v3', v: 'num' }, pu: { 'p!': 'v3' }, bite: { 'nid!': 'id', left: 'num' },
  wake: { 'i!': 'num' }, woke: { 'i!': 'num' }, dir: { left: 'num', mode: 'str', hud: 'str' }, swing: { s: 'str', k: 'str' }, music: { vol: 'num', pos: 'num' }, tv: { vol: 'num', pos: 'num' },
  hostBack: { g: 'num', w: 'num', place: 'str', mode: 'str', warm: 'num' }, save: { 'd!': 'obj' }, emote: { e: 'str', x: 'num' }, char: { 'c!': 'str' }, chat: { 's!': 'str' }, say: { 'text!': 'str' }, stun: { who: 'id' }, coming: { who: 'id' }, setup: { place: 'str', mode: 'str' }, mapis: { 'place!': 'str' },
  songpart: { i: 'num', n: 'num', d: 'str' }, vidpart: { i: 'num', n: 'num', d: 'str' }, own: { 'nid!': 'id', id: 'id' }, grab: { 'nid!': 'id' }, gone: { 'nid!': 'id' }, end: { lines: 'arr' },
  welcome: { players: 'arr' }, pcol: { 'm!': 'obj' }, join: { 'id!': 'id' }, leave: { 'id!': 'id' }, host: { 'id!': 'id' },
  // BOSS FIGHT (boss.js): the host's word on the boss, its moves, a joiner's hit on it, a joiner's hearts
  bossS: { 'b!': 'str', 'hp!': 'num', 'mx!': 'num', ph: 'num', st: 'str', a: 'str', at: 'num', x: 'num', z: 'num', y: 'num', s: 'num', dy: 'num', mi: 'arr', tm: 'num', o: 'num' },
  bossA: { 'k!': 'str', x: 'num', y: 'num', z: 'num', x0: 'num', y0: 'num', z0: 'num', x1: 'num', z1: 'num', r: 'num', r0: 'num', d: 'num', w: 'num', fl: 'num', ph: 'num', s: 'str', a: 'str', it: 'str', ids: 'arr' },
  bossHit: { 'd!': 'num', p: 'v3', w: 'num' }, bossP: { hp: 'num', kd: 'num', mk: 'str' },
  // IAN'S BARBECUE (bbqmode.js): the host's word on Ian, "he's caught you", and how the shoving match went
  bbqS: { ph: 'str', n: 'num', ko: 'num', h: 'num', nd: 'num', gu: 'num', tg: 'str', tn: 'str', fd: 'str', at: 'num' }, bbqF: { fd: 'str' }, bbqR: { w: 'num', st: 'num' },
  wx: { w: 'str', a: 'num', tm: 'num', c: 'str', ds: 'num' },
  rcheck: { 'k!': 'str', 'mode!': 'str' }, rready: { 'k!': 'str', r: 'num' }, rstat: { 'k!': 'str', ready: 'arr' }, rdone: { 'k!': 'str' }, warm: { 'mode!': 'str' },      // (the READY CHECK before a room's new game: readycheck.js)      // (the host's weather and time of day: weather.js)
  // PROP HUNT (prophunt.js)
  phChk: { v: 'str', p: 'v3' }, phProp: { 'k!': 'str', id: 'id' }, phLock: { p: 'v2', y: 'num', h: 'num' }, phBots: { 'b!': 'arr' }, phFlash: { 'p!': 'v3' }, phBang: { 'id!': 'id', 'p!': 'v3' }, phTaunt: { i: 'num' }, phClue: { 'id!': 'id', lv: 'num', a: 'str', g: 'id' }, phLobby: { n: 'num' },
  phRound: { 'list!': 'arr', 'seek!': 'arr', hide: 'arr', lay: 'arr', r: 'num', of: 'num', ht: 'num', st: 'num', tot: 'obj' }, phGo: { st: 'num' }, phClock: { ph: 'str', left: 'num' },
  phFound: { 'v!': 'id', 'by!': 'id', p: 'v3', k: 'str', hp: 'num' }, phMiss: { 'by!': 'id', hp: 'num', d: 'num' }, phHit: { 'v!': 'id', 'by!': 'id', hp: 'num', p: 'v3' }, phHp: { 'id!': 'id', hp: 'num' }, phShot: { 'a!': 'v3', 'b!': 'v3', h: 'num' }, phOut: { 'id!': 'id', secs: 'num' }, phBack: { 'id!': 'id', hp: 'num' },
  phPts: { 'id!': 'id', d: 'num', why: 'str' }, phAuto: { 'id!': 'id', i: 'num' }, phEnd: { tot: 'obj', rp: 'obj', alive: 'arr', stats: 'obj', why: 'str', win: 'str' }, phOver: { tot: 'obj', aw: 'arr', stats: 'obj' },
  phState: { round: 'obj', ph: 'str', left: 'num', kinds: 'obj', locks: 'obj', found: 'arr', hp: 'obj', out: 'obj', tot: 'obj' },
  // SEARCH AND DESTROY (snd.js): the host's word on the round, the money, what everyone's carrying, hits, kills, the
  // bomb, guns on the floor, the pick-ups and the bots; a player's gun in hand, shots (seen by all), hits, pick-ups, buys,
  // guns grabbed off the floor, plant and defuse (checked by the host)
  sdHello: {}, sdGun: { 'g!': 'str' }, sdShot: { 'a!': 'v3', 'b!': 'v3', g: 'num', n: 'num', id: 'id' }, sdHit: { 'v!': 'id', 'd!': 'num', hs: 'num', z: 'num', wb: 'num', g: 'str', p: 'v3' }, sdTake: { 'i!': 'num' },
  sdPlant: { s: 'str', p: 'v2' }, sdDefuse: {}, sdAct: { k: 'str', on: 'num', id: 'id' }, sdWait: { left: 'num' }, sdBuy: { 'g!': 'str' }, sdGrab: { 'd!': 'num' },
  sdRound: { 'list!': 'arr', r: 'num', win: 'num', half: 'num', sc: 'obj', att: 'str', car: 'id', pk: 'arr', sp: 'obj', gn: 'obj', ld: 'obj', cash: 'obj', hist: 'arr', mv: 'arr', bt: 'num', rt: 'num', sw: 'num' }, sdGo: { rt: 'num' }, sdClock: { ph: 'str', left: 'num', bl: 'num' },
  sdDmg: { 'v!': 'id', by: 'id', hp: 'num', d: 'num', hs: 'num', z: 'num', wb: 'num', g: 'num', p: 'v3', bl: 'v3' }, sdKill: { 'v!': 'id', by: 'id', g: 'num', hs: 'num', w: 'str', as: 'arr', wb: 'num', ds: 'num', bp: 'v3' }, sdGot: { 'i!': 'num', by: 'id', k: 'str', hp: 'num' }, sdPk: { 'i!': 'num', on: 'num' },
  sdBomb: { 'st!': 'str', id: 'id', p: 'v2', s: 'str', left: 'num', by: 'id' }, sdEnd: { win: 'str', why: 'str', sc: 'obj', r: 'num', mvp: 'id', mw: 'str', last: 'num', cash: 'obj' }, sdOver: { win: 'str', sc: 'obj', st: 'obj', aw: 'arr' },
  sdState: { round: 'obj', ph: 'str', left: 'num', fs: 'obj', bomb: 'obj', sc: 'obj', pkOn: 'arr', over: 'obj', ld: 'obj', cash: 'obj', drops: 'arr', hist: 'arr', gl: 'arr' }, sdBots: { 'b!': 'arr' }, sdHp: { 'id!': 'id', hp: 'num' },
  sdLoad: { 'id!': 'id', p: 'str', s: 'str', c: 'num', k: 'str', no: 'num' }, sdCash: { 'c!': 'obj' }, sdDrop: { 'd!': 'num', g: 'str', p: 'v2', on: 'num' }, sdSmash: { 'i!': 'num' }, sdProj: { 'a!': 'v3', 'v!': 'v3', g: 'num', id: 'id' }, sdBlast: { 'a!': 'v3', 'g!': 'num' }, sdGlass: { 'i!': 'num' },
};
function okMessage(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string' || !m.t || m.t.length > 24) return false;
  let budget = 30000;
  const ok = (v, depth) => {
    if (--budget < 0 || depth > 8) return false;
    if (v === null || typeof v === 'boolean') return true;
    if (typeof v === 'number') return Number.isFinite(v) && Math.abs(v) < 1e13;
    if (typeof v === 'string') return v.length <= 70000;      // (a song shared between players comes in chunks of text)
    if (Array.isArray(v)) { if (v.length > 5000) return false; for (const x of v) if (!ok(x, depth + 1)) return false; return true; }
    if (typeof v === 'object') { for (const k of Object.keys(v)) { if (k === '__proto__' || k === 'constructor' || k === 'prototype' || !ok(v[k], depth + 1)) return false; } return true; }
    return false;
  };
  if (!ok(m, 0)) return false;
  for (const k of ['f', 'id', 'to', 'target']) if (m[k] != null && typeof m[k] !== 'string' && typeof m[k] !== 'number') return false;
  const sc = SCHEMA[m.t]; if (sc) for (const key in sc) { const req = key.endsWith('!'), k = req ? key.slice(0, -1) : key; if (m[k] === undefined || m[k] === null) { if (req) return false; continue; } if (!T[sc[key]](m[k])) return false; }
  if (m.t === 'p') for (const k in POSE_VEC) if (k in m && !(Array.isArray(m[k]) && m[k].length === POSE_VEC[k] && m[k].every(x => typeof x === 'number' && Math.abs(x) < 1e4))) return false;      // (where someone's head and hands are: three real numbers each, a sensible size)
  return true;
}
export { okMessage };

export class Net {
  constructor() { this.ws = null; this.id = null; this.host = false; this.players = new Map(); this.on = {}; this.code = null; this.sendT = 0; this.status = 'off'; this.rtt = 0; this.lastSent = ''; this.lastSentAt = 0; this.max = 12; this.mates = new Set(); this.out = new Set(); }
  get connected() { return this.ws && this.ws.readyState === 1; }
  connect(code, name, relay = RELAY) {
    this.code = code.toUpperCase(); this.name = name; this.relay = relay; this.wanted = true; this.tries = 0; this.status = 'connecting'; this.matesFrom();
    if (!this.visHooked) { this.visHooked = true;      // (back from the background on a phone: check the line straight away)
      document.addEventListener('visibilitychange', () => { if (document.hidden) return; const t = performance.now();
        setTimeout(() => { if (this.wanted && this.id && this.status === 'on' && (!this.connected || (this.lastMsg || 0) < t)) { this.tries = 0; this.lost(true); } }, 1500); }); }      // (nothing at all in the 1.5s since: the line died while we were away)
    clearInterval(this.ping); this.ping = setInterval(() => {      // every 2s: the ping display, and a check the line's still alive
      const now = performance.now(), stalled = now - (this.lastTick || now) > 3500; this.lastTick = now;
      if (stalled) this.lastMsg = Math.max(this.lastMsg || 0, now - 2000);      // (this page was frozen, e.g. loading a level: that silence was ours, not the line's)
      if (this.spare && !this.spare.given && this.stageNow() === 2) this.spare = null;      // (our game's up and running now: ours)
      if (this.connected) { this.pingNow(now);
        if (this.id && this.status === 'on' && now - (this.lastMsg || 0) > 7000) this.lost(true); } }, 2000);
    this.open();
    // (given up on: the line is closed too. Left open, a slow line got in later anyway, and everyone in the room had a
    // player in their list who'd been told it failed: never there, never ready, holding up START)
    return new Promise((res, rej) => { this.on.welcome = res; this.on.welcomeFail = rej; setTimeout(() => { if (this.status !== 'connecting') return; this.leave(); rej(new Error('timeout')); }, 8000); });
  }
  open() {
    // (c: this try's own mark. The room says which line took over from one it closes: one of ours, or another tab's)
    const pid = devicePid(), cn = Math.random().toString(36).slice(2, 10); (this.cns || (this.cns = [])).push(cn); if (this.cns.length > 16) this.cns.shift();
    const ws = this.ws = new WebSocket(`${this.relay}/room/${this.code}?name=${encodeURIComponent(this.name)}${pid ? '&pid=' + pid : ''}&c=${cn}`);
    // getting back in after a drop: a try that's still not in after a few seconds (made while the line was down, it hangs on
    // the phone's own retries, the next one up to half a minute after the line's back) is dropped and a fresh one made
    // (but not one the page held up meanwhile (loading a level: its timer comes late, the try's own news queued behind it),
    // nor one that's open, the room's welcome on its way: each gets its time again, three times at most)
    if (this.status === 'reconnecting') { const ms = Math.min(15000, 4000 + 2000 * this.tries); let due = performance.now() + ms, again = 0;
      const check = () => { if (this.ws !== ws || this.status !== 'reconnecting') return;
        if ((performance.now() - due > 1500 || ws.readyState === 1) && again++ < 3) { due = performance.now() + ms; this.openT = setTimeout(check, ms); return; }
        ws.onclose = ws.onmessage = ws.onerror = null; try { ws.close(); } catch (e) {} this.ws = null; this.lost(); };
      clearTimeout(this.openT); this.openT = setTimeout(check, ms); }
    // (who sent it is what the room put at the very front: {"f":"<their id>",... A message that carried its own "f" (the
    // Boss Fight's drops, Ian's food) came out as from someone who isn't here: a nameless extra player in everyone's game,
    // holding up every READY card, and the host's own word ignored as not the host's)
    ws.onmessage = (ev) => { if (this.ws === ws) this.recv(ev.data); };
    ws.onclose = () => { if (this.ws !== ws) return;
      if (this.status === 'connecting') { const e = new Error(`The room is full (${this.max || 20} players) or couldn't be reached`); e.why = this.refused || ''; if (this.on.welcomeFail) this.on.welcomeFail(e); this.wanted = false; this.off(); return; }      // (why: the room said, e.g. 'full')
      if (this.wanted && this.id) { this.lost(); return; }      // dropped out mid-game (Wi-Fi to 4G, a tunnel, the phone slept): get back in
      this.off(); };
    ws.onerror = () => { if (this.ws !== ws) return; this.emit('status', 'error'); };
  }
  // one message off the line. (A message passed on from a player starts {"f":"<who>": the room's own never do, so one of
  // those dressed up as the room's is someone's game passing itself off as the room, and goes)
  recv(data) {
    this.lastMsg = performance.now(); let m; try { m = JSON.parse(data); } catch (e) { return; }
    if (m && typeof m === 'object' && typeof data === 'string' && data.startsWith('{"f":"')) { m.f = data.slice(6, data.indexOf('"', 6)); if (ROOM_ONLY.has(m.t)) { this.badMsgs = (this.badMsgs || 0) + 1; return; } }
    this.handle(m);
  }
  // the connection's gone: keep trying to get back in as the same player (the room hands everything back), quicker at
  // first; everyone else stays where they were meanwhile. Gives up after about three minutes
  lost(now = false) {
    if (!this.wanted) return;
    // (a line that still looks open is left for the room to swap out when we're back: closing it first would tell the
    // room we'd gone, and hosting would move on for nothing)
    const w = this.ws; this.ws = null; if (w) { w.onclose = w.onmessage = w.onerror = null; if (w.readyState <= 1) (this.stale || (this.stale = [])).push(w); }
    if (this.status !== 'reconnecting') { this.status = 'reconnecting'; this.lostAt = performance.now(); this.drops = (this.drops || 0) + 1; this.emit('status', 'reconnecting'); }
    if (performance.now() - this.lostAt > 180000) { this.wanted = false; this.off(); this.emit('gone', 'lost'); return; }      // (given up: the game says so)
    const wait = now ? 0 : [250, 600, 1200, 2000, 3000, 4000][Math.min(this.tries, 5)]; this.tries++;
    clearTimeout(this.retryT); this.retryT = setTimeout(() => { if (this.wanted && this.status === 'reconnecting') this.open(); }, wait);
  }
  off() { this.status = 'off'; this.emit('status', 'disconnected'); for (const id of [...this.players.keys()]) this.drop(id); }
  leave() { clearTimeout(this.askT); this.wantHost = false; this.spare = null; for (const o of this.stale || []) try { o.close(); } catch (e) {} this.stale = []; this.wanted = false; clearTimeout(this.retryT); clearTimeout(this.openT); clearInterval(this.ping); if (this.ws) { const w = this.ws; this.ws = null; try { w.close(); } catch (e) {} } for (const id of [...this.players.keys()]) this.drop(id); this.status = 'off'; }
  send(m) { if (this.connected) { if (m.t === 'kick' && m.to && this.host) { if (m.why === 'kick') this.mates.delete(m.to); this.out.add(m.to); this.matesKeep(); } this.ws.send(JSON.stringify(m)); } }
  // WHO'S ALREADY ONE OF US (the host's): everyone who's been in while this page was the host, and hasn't been kicked. A locked room lets
  // them back in after a dropped line or a reload (a join's `mate`, for menu.js and main.js), and nobody else: the room server's own
  // `back` is anyone who ever had the code, even someone turned away a moment ago. Kept through a reload of the host's page
  matesFrom() { let k = null; try { k = JSON.parse(sessionStorage.getItem('rs_mates') || 'null'); } catch (e) {} const ok = k && k.code === this.code; this.mates = new Set(ok ? k.mates : []); this.out = new Set(ok ? k.out : []); }
  matesKeep() { try { sessionStorage.setItem('rs_mates', JSON.stringify({ code: this.code, mates: [...this.mates].slice(-200), out: [...this.out].slice(-200) })); } catch (e) {} }
  matesHere() { if (!this.host) return; for (const id of this.players.keys()) if (!this.out.has(id)) this.mates.add(id); this.matesKeep(); }
  // (a ping says while this page is loading a game: building a level holds the page up in one go (seconds on a phone), so
  // nothing at all is heard from it meanwhile, and a room that takes out lines silent for long leaves it be (busy: up to
  // that many seconds). Old rooms answer it as any ping)
  pingNow(now = performance.now()) { if (!this.connected) return; const busy = this.loading && now - this.loading < 300000;
    this.ws.send(JSON.stringify(busy ? { t: 'ping', c: Math.round(now), busy: 180 } : { t: 'ping', c: Math.round(now) })); }
  loadingNow(on = true) { this.loading = on ? performance.now() : 0; this.pingNow(); }
  // (one message that trips a bug mustn't take the game down: it's caught, reported once, and the game carries on)
  emit(k, ...a) { const f = this.on[k]; if (!f) return; try { f(...a); } catch (e) { const n = (this.emitErrs = this.emitErrs || {}); if (!n[k]) { n[k] = 1; try { window.__crash && window.__crash('caught', e, { where: 'net ' + String(k).slice(0, 16) }); } catch (e2) {} } } }
  handle(m) {
    if (!okMessage(m)) { this.badMsgs = (this.badMsgs || 0) + 1; return; }      // (see okMessage: anything malformed is dropped at the door)
    try { this.handle1(m); } catch (e) { const n = (this.emitErrs = this.emitErrs || {}); if (!n['@' + m.t]) { n['@' + m.t] = 1; try { window.__crash && window.__crash('caught', e, { where: 'net handle ' + m.t.slice(0, 16) }); } catch (e2) {} } }
  }
  handle1(m) {
    switch (m.t) {
      case 'welcome': { const again = this.status === 'reconnecting', wasHost = this.host; this.id = m.id; this.host = m.host; this.hostId = m.hostId || (m.host ? m.id : null); this.hostName = m.hostName || ''; this.orig = m.orig || null; this.saved = m.saved || null; this.back = !!m.back; this.max = m.max || this.max; this.statsOk = !!m.stats; this.status = 'on'; this.tries = 0; for (const o of this.stale || []) try { o.close(); } catch (e) {} this.stale = [];
        const listed = new Set(m.players.map(p => p.id));
        for (const id of [...this.players.keys()]) if (!listed.has(id)) this.drop(id);      // (anyone who left while we were away)
        for (const p of m.players) { const o = this.players.get(p.id); if (o) Object.assign(o, { name: p.name, host: p.host, char: p.char || o.char }); else this.players.set(p.id, { id: p.id, name: p.name, host: p.host, char: p.char || undefined }); }
        if (this.host && this.players.size) this.pcolSendAll = true; pcolAssign(this);      // (the host: everyone's colour, kept for anyone still here)
        this.matesHere(); this.emit('welcome', m); this.emit('status', 'connected');
        // (hosting moved on while we were gone, or came to us. A page new to the room: see hostKnown)
        if (again && wasHost !== this.host) { const h = { id: this.hostId, name: this.hostName, why: 'back' }; this.hosting(h, wasHost); this.emit('host', h, wasHost); }
        else if (!again) this.hostKnown(); else if (!this.host && this.wantHost) this.askHost(40);
        break; }
      case 'join': { const o = this.players.get(m.id); if (o) o.name = m.name; else this.players.set(m.id, { id: m.id, name: m.name }); this.net0join(m); break; }      // (the same player back again keeps their Ronnie: no second copy left standing)
      case 'leave': this.drop(m.id); pcolAssign(this); this.emit('leave', m); break;
      case 'host': { const was = this.host; this.host = m.id === this.id; this.hostId = m.id; this.hostName = m.name || ''; for (const p of this.players.values()) p.host = p.id === m.id; if (this.host) { this.pcolSendAll = true; pcolAssign(this); this.matesHere(); } this.hosting(m, was); this.emit('host', m, was); break; }
      case 'hostBack': this.hostAsked(m); break;
      case 'pong': if (m.c) { const r = performance.now() - m.c; this.rtt = this.rtt ? this.rtt * 0.7 + r * 0.3 : r; } break;
      case 'refused': this.refused = String(m.why || '').slice(0, 12); break;      // (turned away at the door, and why: before the line closes)
      case 'bye': this.bye(m); break;
      case 'pcol': if (m.f === this.hostId) { pcolRecv(this, m); this.emit('pcol', m); } break;
      default: { if (m.f != null && m.f === this.hostId) this.hostHeard = true;
        if (HOST_ONLY.has(m.t) && m.f !== this.hostId) { this.notHost = (this.notHost || 0) + 1; break; } if (m.f && m.f !== this.id && !this.players.has(m.f) && this.status === 'on') { this.players.set(m.f, { id: m.f, name: m.name || '' }); this.net0join({ id: m.f, name: m.name || '', quiet: true }); }      // (someone we missed coming in, e.g. while we were reconnecting: they're plainly here, so they're seen)
        const p = this.players.get(m.f); if (m.t === 'p' && p) pushPose(p, m, performance.now()); this.emit(m.t, m, p); }
    }
  }
  // ---- WHO'S THE HOST, when the room's had to choose (a host's page frozen or gone, a guest's page starting again at the same
  // time). The room hands hosting to whoever's there, who may be sat in the lobby with no game running, and it can't always say
  // whose it was: a page that joins as the room gives up on a silent host is simply told "you're the host". So it's settled here,
  // the same way whatever order it all happened in:
  //   spare     we host only because the room had nobody else (from: whose it was, if we were told). Whoever asks for it and is
  //             further into the game than we are gets it. A game already running here keeps it (but one we were handed for a
  //             moment, `given`, goes back for two minutes)
  //   wantHost  we were the host and lost it without meaning to: asked for back, every 3 s, for two minutes from each return
  //   stage()   0 in the lobby (or the game's over), 1 loading a game, 2 playing it (menu.js, main.js)
  // Asking says which game it is (game(): place, mode, warm), so whoever hands hosting over goes straight into it: a host that's put out
  // again and again has only a moment between, never long enough to be asked what's on. And someone left hosting in the lobby whose
  // room was in a game starts that game themselves if nobody's asked for it in five seconds (menu.js).
  // A guest playing a game with no host left asks as well (w: 0). tests/hostorders.test.mjs plays every order
  stageNow() { try { return this.stage ? this.stage() | 0 : 0; } catch (e) { return 0; } }
  // hostQuiet(): how long since hosting was settled (we came in, or it moved) with not one word from whoever has it: their page is held up
  hostQuiet() { return this.host || this.hostHeard ? 0 : performance.now() - (this.hostAt || 0); }
  hosting(m, was) { this.hostHeard = false; this.hostAt = performance.now();
    if (this.host) { if (was) return; const mine = this.wantHost, st = this.stageNow(); this.wantHost = false;
      this.spare = m.why === 'given' && m.from && !mine ? { from: m.from, given: 1, at: Date.now() } : mine || st === 2 ? null : { from: (m.why === 'left' && m.from) || null, at: Date.now() }; return; }
    if (was) { const gave = m.why === 'given' && m.from === this.id;
      this.wantHost = gave ? !!this.lending : !this.spare; this.lending = false; this.spare = null;
      if (gave) { clearTimeout(this.askT); return; } }      // (lent while this page is away: asked for when it's back, main.js)
    if (this.wantHost) this.askHost(40); else this.askHost(20, 3000);
  }
  // (the first welcome on this page. before: how this tab stood in this room when it closed, menu.js rejoin)
  hostKnown() { this.hostHeard = false; this.hostAt = performance.now(); const b = this.before; this.before = null; if (!b) return;
    if (this.host) this.spare = b.host ? b.spare || null : { from: null, at: Date.now() };
    else if (b.host && !b.spare) { this.wantHost = true; this.askHost(40); } }
  askHost(n, wait = 0) { this.askN = n; clearTimeout(this.askT);
    const ask = () => { if (this.host || !this.wanted) return; if (this.askN-- <= 0) { this.wantHost = false; return; } if (!this.wantHost && this.stageNow() !== 2) return;
      if (!document.hidden) { const g = this.stageNow(); this.send({ t: 'hostBack', g, w: this.wantHost ? 1 : 0, ...(g && this.game ? this.game() : {}) }); } this.askT = setTimeout(ask, 3000); };
    if (wait) this.askT = setTimeout(ask, wait); else ask(); }
  // (kept until the room says it's gone over: one lost on the way is asked for again. Refused with a game here: they're told which)
  hostAsked(m) { const p = this.players.get(m.f), s = this.spare; if (!this.host || !p) return;
    const mine = this.stageNow(), lately = s && Date.now() - s.at < 120000, his = lately && s.from != null && String(s.from) === String(m.f), g = m.g == null ? -1 : m.g;
    if (s && (mine === 2 ? s.given && his : g < 0 ? his : g > mine || (g === mine && m.w && lately))) { this.gaveAt = Date.now(); this.emit('hostGave', m, p); this.send({ t: 'giveHost', to: p.id }); }
    else if (mine) this.emit('hostNo', m, p); }
  net0join(m) { m.mate = this.mates.has(m.id); if (this.host) { this.pcolSendAll = true; pcolAssign(this); if (!m.quiet) this.out.delete(m.id); }
    this.emit('join', m); this.matesHere(); }      // (a newcomer: the host sends everyone's colours, theirs too)
  drop(id) { const p = this.players.get(id); if (p && p.avatar) p.avatar.dispose(); this.players.delete(id); }
  // the room closing this line, and why. 'replaced': this player came in again on another line. If that wasn't one of this
  // game's own tries, it's another tab or device, and this one stops (they used to knock each other out of the room for
  // ever, each getting back in in turn). 'silent': the room hadn't heard from us (a phone asleep): straight back in
  bye(m) {
    if (m.why === 'replaced' && !(this.cns || []).includes(m.by)) {
      const w = this.ws; this.ws = null; if (w) { w.onclose = w.onmessage = w.onerror = null; try { w.close(); } catch (e) {} }
      this.wanted = false; clearTimeout(this.retryT); clearTimeout(this.openT); clearInterval(this.ping); this.off(); this.emit('gone', 'replaced'); return; }
    if (this.wanted && this.id) { this.tries = 0; this.lost(true); }
  }

  // every frame: send where I am (a few times a second), move everyone else's Ronnie
  update(dt, player, G, scene) {
    if (!this.connected) return;
    if ((this.sendT -= dt) <= 0) {
      // (a room of more than ten: 15 a second, a quarter fewer messages for every phone to take in (19 others at 20 a
      // second was 380 a second each); everyone's still drawn smoothly, the playback (main.js smoothPose) going by the gaps)
      const hz = this.players.size >= 10 ? 15 : SEND_HZ;
      this.sendT += 1 / hz; if (this.sendT < 0) this.sendT = 1 / hz;
      const P = player, q = P.camera.getWorldQuaternion(new THREE.Quaternion()), r = (v) => Math.round(v * 1000) / 1000;
      // [right, left] by which hand each controller really is (the controllers' own order isn't fixed: on a Quest the
      // first one is often the left, which made everyone else see your arms crossed)
      const side = (k) => P.hands.find(h => h.handedness === k && h.tracked) || null, R0 = side('right'), L0 = side('left');
      const hands = P.flatMode ? [P.flatAnchorPos(), P.head] : [(R0 || P.hands[0]).palm, (L0 || P.hands.find(h => h !== R0) || P.hands[1]).palm];
      const r2 = (v) => Math.round(v * 100) / 100;      // (head and hands to the millimetre, which way you're looking to 1/100)
      const m = { t: 'p', c: this.char || 'ronnie', h: [r(P.head.x), r(P.head.y), r(P.head.z)], q: [r2(q.x), r2(q.y), r2(q.z), r2(q.w)], l: [r(hands[1].x), r(hands[1].y), r(hands[1].z)], rh: [r(hands[0].x), r(hands[0].y), r(hands[0].z)], s: r(P.scale), st: G.stage, flat: P.flatMode ? 1 : 0 };
      // (watching your own emote from out front in VR: everyone else still sees you where you were standing)
      if (P.guardT > 0) m.gd = 1; else if (P.guardWait) m.gd = 2;      // (just hit by another player: can't be hit again yet, and blinking grey once you're up. player.js hurtByPlayer)
      const H = P.vrEmoteHold; if (H) { m.h = H.h.map(r); m.q = H.q.map(r2); m.l = H.l.map(r); m.rh = H.rh.map(r); m.flat = 0; }
      // hand tracking (only if you're actually using it): how bent each finger is, 10 characters for both hands. (Called
      // fc: the room marks every message with who sent it as f, which would overwrite it and lose where you are)
      if (!P.flatMode && (R0 && R0.isHand || L0 && L0.isHand)) m.fc = (R0 && R0.isHand && fingerCurls(R0.hand) || '-----') + (L0 && L0.isHand && fingerCurls(L0.hand) || '-----');
      // only what's changed: nothing new, nothing sent (but once a second anyway, so nobody thinks you've gone). When you
      // stop, it's sent once more unchanged: two the same tell everyone you've stopped (from just the one, they couldn't tell
      // stopping from a late update, carried you on for a moment, then pulled you back)
      const key = JSON.stringify(m), now = performance.now(), changed = key !== this.lastSent;
      if (changed || this.moved || now - this.lastSentAt > 1000) { this.moved = changed; this.lastSent = key; this.lastSentAt = now; m.ts = Math.round(now); this.send(m); this.sentN = (this.sentN || 0) + 1; }
    }
    for (const p of this.players.values()) {
      if (!p.pose) continue;
      if (p.pose.c && !p.char) p.char = p.pose.c;
      if (!p.avatar && this.makeAvatar && (!this.bodyIn || this.bodyIn(p))) p.avatar = this.makeAvatar(p);      // (nobody's ever drawn as the old stand-in body: no character yet, nothing drawn yet)
      if (p.avatar) p.avatar.update(dt, p.pose);
    }
  }
}

// a pose that's come in from someone: kept with when it came, for their avatar to play back smoothly (main.js smoothPose).
// The last few seconds are kept (not just the last 16: after a phone network's hiccup, a burst of poses pushed out the
// one being played and they jumped half a metre)
export function pushPose(p, m, now) {
  p.pose = m; p.at = now; const b = p.buf || (p.buf = []); b.push({ t: now, ts: typeof m.ts === 'number' ? m.ts : null, m });
  // (never one the avatar's still playing from: p.keepFrom, set by smoothPose. A burst that came in together, after a
  // hiccup, got old together and went all at once, the pose being played with it)
  while (b.length > 200 || (b.length > 4 && now - b[0].t > 4000 && (p.keepFrom == null || b[0].ts == null || b[0].ts < p.keepFrom))) b.shift();
}

// ---- someone else's Ronnie
let headProto = null;
function loadHead() {
  if (headProto) return headProto;
  headProto = new GLTFLoader().loadAsync('./assets/ronnie_head.glb').then((g) => {
    let src = null; g.scene.traverse(o => { if (!src && o.isMesh) src = o; });
    src.updateWorldMatrix(true, false);
    const geo = src.geometry.clone().applyMatrix4(src.matrixWorld); geo.computeBoundingBox();
    const bb = geo.boundingBox, h = bb.max.y - bb.min.y, k = 0.62 / h;     // head and shoulders, 62cm tall
    geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.max.y, -(bb.min.z + bb.max.z) / 2); geo.scale(k, k, k);   // top of the head at y = 0
    const m = src.material; if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
    return { geo, mat: new THREE.MeshStandardMaterial({ map: m.map || null, roughness: 0.75, metalness: 0 }) };
  });
  return headProto;
}
const SHIRT = 0xe8e0d0, SKIN = 0xf0c0a0, SHORTS = 0x2a3a5a;
class RemoteRonnie {
  constructor(scene, name) {
    this.scene = scene; this.g = new THREE.Group(); this.g.userData.remoteRonnie = true; scene.add(this.g);
    this.pos = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.yaw = 0; this.lh = new THREE.Vector3(); this.rh = new THREE.Vector3(); this.first = true; this.walk = 0;
    const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
    this.headG = new THREE.Group(); this.g.add(this.headG);
    loadHead().then(({ geo, mat: m }) => { if (this.gone) return; const mesh = new THREE.Mesh(geo, m); mesh.position.y = 0.13; mesh.rotation.y = Math.PI; this.headG.add(mesh); });
    this.body = new THREE.Group(); this.g.add(this.body);
    this.belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.32, 8, 18), mat(SHIRT)); this.body.add(this.belly);
    this.hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.08, 6, 14), mat(SHORTS)); this.body.add(this.hips);
    this.legs = [0, 1].map(() => { const g = new THREE.Group(); const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.32, 6, 10), mat(SHORTS)); thigh.position.y = -0.2; g.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.34, 6, 10), mat(SKIN)); shin.position.y = -0.62; g.add(shin);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.26), mat(0xf4f4f4)); shoe.position.set(0, -0.84, 0.05); g.add(shoe); this.body.add(g); return g; });
    this.arms = [0, 1].map(() => { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1, 8), mat(SKIN)); a.geometry.translate(0, 0.5, 0); a.geometry.rotateX(Math.PI / 2); this.g.add(a);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat(SKIN)); hand.scale.set(1, 0.7, 1.3); this.g.add(hand); return { a, hand }; });
    // name tag
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = 'rgba(10,14,30,0.8)'; x.beginPath(); x.roundRect(2, 2, 252, 60, 18); x.fill(); x.fillStyle = '#ffd400'; x.font = '900 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name.toUpperCase(), 128, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); this.tag.scale.set(0.5, 0.125, 1); this.tag.renderOrder = 12; this.g.add(this.tag);
  }
  update(dt, p) {
    const k = this.first ? 1 : Math.min(1, dt * 12); this.first = false;
    const prev = this.pos.clone();
    this.pos.lerp(new THREE.Vector3(...p.h), k); this.q.slerp(new THREE.Quaternion(...p.q), k);
    this.lh.lerp(new THREE.Vector3(...p.l), k); this.rh.lerp(new THREE.Vector3(...p.rh), k);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.q); const yaw = Math.atan2(fwd.x, fwd.z);
    let dy = yaw - this.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; this.yaw += dy * Math.min(1, dt * 6);
    const s = p.s || 1, fat = 1 + (p.st || 0) * 0.28;
    this.headG.position.copy(this.pos); this.headG.quaternion.copy(this.q); this.headG.scale.setScalar(heightOf(s));
    // the body hangs under the head, facing where he's facing; fatter as he goes up the stages
    const hs = heightOf(s), floor = this.pos.y - 1.6 * hs;      // (bigger is wider, barely taller)
    this.body.position.set(this.pos.x, this.pos.y - 0.68 * hs, this.pos.z); this.body.rotation.y = this.yaw; this.body.scale.set(s, hs, s);
    this.belly.scale.set(fat * 1.05, 1, fat * 1.25); this.belly.position.set(0, -0.08, 0.04 * fat);
    this.hips.position.y = -0.38; this.hips.scale.set(fat * 0.95, 1, fat);
    const moved = Math.hypot(this.pos.x - prev.x, this.pos.z - prev.z) / Math.max(dt, 1e-3);
    this.walk += dt * Math.min(moved, 3) * 4.2; const sw = moved > 0.15 ? Math.sin(this.walk) * 0.5 : 0;
    this.legs.forEach((g, i) => { g.position.set((i ? 0.1 : -0.1) * fat, -0.45, 0); g.rotation.x = i ? sw : -sw; });
    // arms from the shoulders to the hands
    this.arms.forEach(({ a, hand }, i) => {
      const sh = new THREE.Vector3((i ? -0.2 : 0.2) * fat * s, -0.3 * hs, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw).add(this.pos);
      let tip = i ? this.rh : this.lh;
      if (p.flat && i === 1) tip = sh.clone().add(new THREE.Vector3(0, -0.6 * hs, 0.05 * s).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw));   // phone players: the spare arm hangs down
      const d = tip.distanceTo(sh), L = Math.min(d, 0.75 * s);
      const end = sh.clone().add(tip.clone().sub(sh).normalize().multiplyScalar(L));
      a.position.copy(sh); a.lookAt(end); a.scale.set(s, s, L); hand.position.copy(end); hand.quaternion.copy(a.quaternion); hand.scale.set(s, 0.7 * s, 1.3 * s);
    });
    this.tag.position.set(this.pos.x, this.pos.y + 0.32 * s, this.pos.z); this.tag.visible = !this.noTag;
    // knocked over: the whole body topples away from the punch (pivoting at the feet), lies there, then gets back up
    if (this.downT > 0) { this.downT -= dt; const t = 2.4 - this.downT, a = t < 0.35 ? (t / 0.35) * (Math.PI / 2) : this.downT < 0.6 ? Math.max(0, this.downT / 0.6) * (Math.PI / 2) : Math.PI / 2;
      const foot = new THREE.Vector3(this.pos.x, floor, this.pos.z), Q = new THREE.Quaternion().setFromAxisAngle(this.downAxis, a);
      this.g.quaternion.copy(Q); this.g.position.copy(foot).sub(foot.clone().applyQuaternion(Q)); }
    else if (this.g.position.lengthSq() > 0) { this.g.quaternion.identity(); this.g.position.set(0, 0, 0); }
  }
  knock(v, s) { if (s <= 3.2 || this.downT > 0) return; const d = new THREE.Vector3(v.x, 0, v.z); if (d.lengthSq() < 1e-6) d.set(0, 0, 1); d.normalize(); this.downAxis = new THREE.Vector3(d.z, 0, -d.x); this.downT = 2.4; }
  dispose() { this.gone = true; this.scene.remove(this.g); }
  headPos() { return this.pos.clone(); }
  fwd() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  handPos() { return this.rh.clone(); }
  flinch() { this.g.position.x += 0; }
}
