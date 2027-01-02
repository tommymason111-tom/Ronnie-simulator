// BE THE BOSS (the owner's pick: "One of you is the giant and everyone else has to bring them down"). It sits on top of
// the boss fight (js/boss.js): the same giant, warnings, weak spots, puff, phases and ends; only who drives it changes.
//   WHO      the room option WHO'S THE BOSS (js/roomopts.js bbwho): one of the squad (the ordinary fight), one of us (whoever's
//            been it least recently: turnOrder), or somebody the host names (bbid). On your own: the BE THE BOSS game ('bossme').
//   WHO SAYS WHAT  the boss's own game says where the giant walks (bbD) and which move it wants (bbM). The host checks both
//            (how far it could have got since, the cooldown, the phase, out of puff) and does the move, so everybody, an older
//            game too, gets the same bossS / bossA as ever, with `bp` (who's driving) on the end. Health, being hit and the end
//            are where they always were. Gone, or nothing heard for 2.5 s: the squad's own brain has it from that very spot.
//   HELP     fewer than three fighting: the squad make it up to three (Helper), run by the host's game, seen by everyone.
import * as THREE from 'three';
import { SquadMember, SQUAD } from './squad.js';
import { pickJunk } from './config.js';
import { sfx } from './audio.js';
import { roomOpts } from './roomopts.js';
import { record } from './rivals.js';
import { track } from './awards.js';
import { soonest } from './latecomers.js';

export const MOVES = ['slam', 'throw', 'charge', 'wave', 'summon'];
export const CD = { slam: 6, throw: 4, charge: 7, wave: 9, summon: 24 };      // seconds from starting a move to having it again
export const NEEDS = { slam: 1, throw: 1, charge: 1, wave: 2, summon: 2 };      // the phase it comes in at (as the squad's own bosses have them)
export const GAP = 0.9;            // between any two moves
export const SPEED = [2.3, 2.6, 2.9];      // how fast it walks, by phase (somebody on foot: 2.3, sprinting 4.9)
export const FILL = 3;             // the squad make the fighters up to this many
export const BOSS_TIME = 180;      // a player's fight: three minutes, then it's the boss's
const PICK_T = 8, FIND_T = 4, QUIET = 2.5, HEARTS = 5, OUT = 12, SAFE = 2.8, UP = 1.2, BOT_FOOD = 2;
const FAR = 400;                   // where an older game is told the boss's own person is: well out of sight
// the giant's health for this many fighting (tests/lib/bosslab.mjs worked it out: docs/modes/boss.md)
// (past twelve a crowd's in its own way: each one more brings less)
export const hpFor = (n) => 1110 * Math.min(12, Math.max(1, n)) + 660 * Math.max(0, n - 12) - 200;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), num = (v) => typeof v === 'number' && Number.isFinite(v);
const r2 = (v) => Math.round(v * 100) / 100, esc = (t) => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _v = new THREE.Vector3(), _l = new THREE.Vector3(), _m = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0);
const WAYS = 64, WAY = Array.from({ length: WAYS * 2 }, (_, i) => (i % 2 ? Math.cos : Math.sin)((i >> 1) / WAYS * Math.PI * 2));      // (the camera's plan of the arena: planView)
const FAKE = /^BOT /;              // (developer mode's pretend players: they can't drive)

// ---------------------------------------------------------------- whose turn is it?
// whoever's never been it, in any order, then whoever was it longest ago. turns: everyone who's been it, longest ago first
export function turnOrder(ids, turns, rnd = Math.random) {
  const never = ids.filter(i => !turns.includes(i)), been = ids.filter(i => turns.includes(i)).sort((a, b) => turns.indexOf(a) - turns.indexOf(b));
  for (let i = never.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [never[i], never[j]] = [never[j], never[i]]; }
  return [...never, ...been];
}
const cleanTurns = (a) => [...new Set((Array.isArray(a) ? a : []).filter(x => (typeof x === 'string' || typeof x === 'number') && String(x).length <= 64).map(String))].slice(-40);
// (kept with the room's code on every phone, so whoever hosts next knows whose turn it is)
function turnsFrom(code) { try { const j = JSON.parse(sessionStorage.getItem('rs_bbturns') || 'null'); return j && j.code === code ? cleanTurns(j.l) : []; } catch (e) { return []; } }
function turnsKeep(code, l) { try { sessionStorage.setItem('rs_bbturns', JSON.stringify({ code, l })); } catch (e) {} }

// ---------------------------------------------------------------- a middling player (the squad's bots, and the tests' stand-ins)
// what they'd do next, from what's on the floor. It sees a warning a beat after it comes up, misses one now and then, goes
// and gets food, throws it from a sensible distance, eats when it's hurt
export class Brain {
  constructor(o = {}) { this.rnd = o.rnd || Math.random; this.react = o.react ?? 0.5; this.miss = o.miss ?? 0.2; this.pace = o.pace ?? 1; this.seen = new WeakMap(); this.t = 0; this.cool = 1 + this.rnd(); this.foodT = 0; this.food = null; this.side = this.rnd() < 0.5 ? 1 : -1; this.eatT = 0; }
  notice(h) { let s = this.seen.get(h); if (!s) this.seen.set(h, s = { at: this.t + this.react * (0.6 + this.rnd() * 0.9), miss: this.rnd() < this.miss }); return !s.miss && this.t >= s.at; }
  step(dt, w) {
    this.t += dt; this.cool -= dt; const o = { mx: 0, mz: 0, dodge: false, grab: null, throwAt: null, eat: false }, B = w.B, x = w.x, z = w.z;
    const add = (ax, az, k = 1) => { const l = Math.hypot(ax, az) || 1; o.mx += ax / l * k; o.mz += az / l * k; };
    for (const h of B.hazards) { if (h.kind !== 'tele' || h.done || !this.notice(h)) continue; const dx = x - B.x, dz = z - B.z, d = Math.hypot(dx, dz) || 1;
      if (h.a === 'slam' && d < h.r + 0.7) add(dx, dz); if (h.a === 'wave' && d > h.r0 - 0.6) add(-dx, -dz);
      if (h.a === 'charge' && h.len) { const ux = Math.sin(h.zone.rotation.y), uz = Math.cos(h.zone.rotation.y), px = x - h.x, pz = z - h.z, al = px * ux + pz * uz, sd = px * uz - pz * ux; if (al > -1 && al < h.len + 1.5 && Math.abs(sd) < h.zone.scale.x / 2 + 0.7) add(uz * (sd >= 0 ? 1 : -1), -ux * (sd >= 0 ? 1 : -1)); } }
    for (const p of B.projs) { if (p.landed || !this.notice(p)) continue; const dx = x - p.to.x, dz = z - p.to.z; if (Math.hypot(dx, dz) < p.r + 0.5) add(dx || 0.1, dz || 0.1, 1.2); }
    for (const c of w.lads || []) { const dx = x - c.x, dz = z - c.z; if (Math.hypot(dx, dz) < 2) add(dx || 0.1, dz, 0.9); }
    o.dodge = Math.hypot(o.mx, o.mz) > 0.01; const bx = B.x - x, bz = B.z - z, bd = Math.hypot(bx, bz) || 1;
    if (this.eatT > 0) { this.eatT -= dt; if (this.eatT <= 0) o.eat = true; }
    else if (!o.dodge && !w.held) {      // food: the nearest, not flying
      if ((this.foodT -= dt) <= 0 || !this.food || this.food.dead || this.food.heldBy) { this.foodT = 0.4; let b = null, bb = 1e9;
        for (const it of B.g.items.items) { if (it.dead || it.heldBy || it.def.veg || it.def.prop || it.pos.y > 1.6 || it.vel.lengthSq() > 4) continue; const d = Math.hypot(it.pos.x - x, it.pos.z - z); if (d < bb) { bb = d; b = it; } } this.food = b; }
      if (this.food) { const dx = this.food.pos.x - x, dz = this.food.pos.z - z; if (Math.hypot(dx, dz) < 1.1) { o.grab = this.food; this.cool = Math.max(this.cool, (0.5 + this.rnd() * 0.9) * this.pace); this.food = null; } else add(dx, dz); } }
    else if (!o.dodge && w.held) {
      if (w.hearts <= 2 && !w.drink && this.rnd() < dt * 1.5) this.eatT = 1.8;
      else if (this.cool <= 0 && !B.shielded && bd < 13) { this.cool = (0.6 + this.rnd()) * this.pace; const r = this.rnd(); o.throwAt = B.st === 'tired' ? (r < 0.55 ? 'weak' : 'chest') : r < 0.35 ? 'head' : 'chest'; }
      if (bd > 8) add(bx, bz); else if (bd < 4.2) add(-bx, -bz); else add(-bz * this.side, bx * this.side, 0.6); }
    // (off the edges, towards open ground)
    const R = B.A.play, e = 1.3, near = Math.min(x - R[0], R[1] - x, z - R[2], R[3] - z); if (near < e) { const dx = (R[0] + R[1]) / 2 - x, dz = (R[2] + R[3]) / 2 - z, l = Math.hypot(dx, dz) || 1, k = (e - near) / e; o.mx += dx / l * k; o.mz += dz / l * k; }
    return o;
  }
}

// ---------------------------------------------------------------- one of the squad, fighting on the players' side (the host's game runs it)
class Helper {
  constructor(be, who, c) { this.be = be; this.who = who; this.id = 'bot:' + who; this.c = c; this.hp = HEARTS; this.out = 0; this.safe = 0; this.brain = new Brain({ pace: 1.7, react: 0.55, miss: 0.25 }); this.stats = { name: SQUAD[who] ? SQUAD[who].name : who, dmg: 0, hits: 0, crits: 0, kd: 0 }; this.held = null; this.thrT = 0;
    c.bossHelp = true; c.active = false; c.attacks = false; c.state = 'act'; c.stateT = 0; c.chatterEvery = 1e9; c.actUpdate = (dt) => this.act(dt); c.onEvent = () => {}; }
  get x() { return this.c.pos.x; } get z() { return this.c.pos.z; }
  act(dt) {
    const c = this.c, B = this.be.B; c.setIdlePose(c.t); if (this.thrT > 0) { this.thrT -= dt; c.throwPose(); }
    if (B.over || B.st === 'drop' || B.inIntro) { c.turnTo(Math.atan2(B.x - this.x, B.z - this.z), dt, 5); return; }
    const o = this.brain.step(dt, { B, x: this.x, z: this.z, held: this.held, drink: this.held === 'can', hearts: this.hp, lads: B.minions.filter(m => !m.disposed && !m.bossGone && !m.down).map(m => m.pos) }), l = Math.hypot(o.mx, o.mz);
    if (o.dodge !== this.dodging) { this.dodging = o.dodge; c.chase = null; }
    if (l > 0.05 && this.thrT <= 0) { const R = B.A.play; c.chaseTo(clamp(this.x + o.mx / l * 2.4, R[0], R[1]), clamp(this.z + o.mz / l * 2.4, R[2], R[3]), dt, o.dodge ? 4.2 : 2.7, 0.15); } else c.turnTo(Math.atan2(B.x - this.x, B.z - this.z), dt, 7);
    if (o.grab) { this.held = o.grab.type; B.g.items.remove(o.grab); }
    if (o.eat && this.held) { this.held = null; this.hp = Math.min(HEARTS, this.hp + 1); }
    if (o.throwAt && this.held) { const it = B.g.items.spawn(this.held, c.rag.tip('lArmR', new THREE.Vector3()).clone(), new THREE.Vector3(0, 1, 0)); this.held = null; this.thrT = 0.4; c.stateT = 0;
      it.pos.y = Math.max(1.2, it.pos.y); it.setSize && it.setSize(BOT_FOOD); it.temp = true; const at = o.throwAt === 'weak' ? B.weakSpot(new THREE.Vector3()) : B.drawn(B.c.rag.pos(o.throwAt, new THREE.Vector3())), e = 0.09 * Math.hypot(at.x - it.pos.x, at.z - it.pos.z);
      for (const k of ['x', 'y', 'z']) at[k] += (Math.random() + Math.random() - 1) * e * 2; B.aimAt(it, at, 11, true); it.thrownByPlayer = false; it.bossBy = this.id; sfx('throw', it.pos, 0.5); }
  }
  hit(from) {
    if (this.safe > 0 || this.out > 0 || this.c.down || this.be.B.over) return false;
    this.hp--; this.stats.kd++; this.safe = SAFE; this.held = null; this.thrT = 0; const c = this.c;
    // (js/falls.js: the ripple takes their legs from under them, the giant itself sends them flying)
    const hit = { part: from && from.kind === 'wave' ? 'uLeg' + (this.x > 0 ? 'L' : 'R') : 'chest', x: this.x - from.x, z: this.z - from.z, k: from === this.be.B ? 1.9 : from && from.kind ? 1.4 : 1.1 };
    if (c.floored) c.floored('hit', hit); else c.knockOut('hit');
    if (this.hp <= 0) { this.hp = 0; this.out = OUT; } this.be.felled(this.id, this.stats.name, this.out > 0); return true;
  }
  tick(dt) {
    const c = this.c, B = this.be.B; if (this.safe > 0 && !c.down) this.safe -= dt;
    if (this.out > 0) { this.out -= dt; if (c.state === 'ko') c.stateT = Math.min(c.stateT, 0.5); if (this.out <= 0) { this.out = 0; this.hp = 2; this.safe = SAFE; } }
    if (!c.down && c.state === 'idle') { c.state = 'act'; c.stateT = 0; }
    if (this.out > 0 || c.down) return;
    for (const h of B.hazards) { if (h.kind !== 'wave' || h.type === 'dust') continue; const R = h.r0 + h.v * h.t, d = Math.hypot(this.x - h.x, this.z - h.z), G = h.got || (h.got = new Set()); if (!G.has(this.id) && d <= h.r && d >= h.r0 && d <= R && d >= R - 1.3) { G.add(this.id); this.hit(h); } }
    if (B.st === 'charge' && B.lane && Math.hypot(this.x - B.x, this.z - B.z) < B.lane.w * 0.65 + 0.35) { const G = B.lane.got || (B.lane.got = new Set()); if (!G.has(this.id)) { G.add(this.id); this.hit(B); } }
    for (const m of B.minions) if (!m.disposed && !m.bossGone && !m.down && Math.hypot(m.pos.x - this.x, m.pos.z - this.z) < 0.7 && this.hit(m.pos)) { m.bossGone = true; setTimeout(() => B.poof(m), 700); }
  }
}

export class BeBoss {
  constructor(B) {
    this.B = B; this.bp = null; this.auto = false; this.cd = {}; for (const m of MOVES) this.cd[m] = 0; this.gap = 0; this.bots = []; this.botRows = []; this.knocks = 0; this.outs = 0; this.fell = new Map();
    this.code = (B.g.net && B.g.net.code) || ''; this.turns = turnsFrom(this.code); this.find = this.choosing = null; this.budget = 1; this.heard = 0; this.pend = this.want = null; this.vx = this.vz = 0; this.sendT = 0; this.hidden = new Set(); this.look = { idle: 9 };
  }
  get me() { const n = this.B.g.net; return String((n && n.connected && n.id) || 'me'); }
  get mine() { return this.bp !== null && this.bp === this.me; }      // I'm the giant
  get on() { return this.bp !== null && !this.auto; }                 // a player's driving it now
  get flat() { const g = this.B.g; return !!(g.player && g.player.flatMode && !(g.renderer && g.renderer.xr.isPresenting)); }      // (a headset sits this one out: it fights)
  nameOf(id) { const n = this.B.g.net; if (id === this.me) return (n && n.connected && n.name) || 'YOU'; const p = n && n.players && n.players.get(id); return String((p && p.name) || 'A MATE').slice(0, 14); }
  get name() { return this.nameOf(this.bp); }
  // seconds till it's the boss's
  get left() { const B = this.B; return B.host ? Math.max(0, BOSS_TIME + 8 + (B.t0 || 0) - B.t) : Math.max(0, this.leftT ?? BOSS_TIME); }
  get clock() { const s = Math.ceil(this.left); return this.bp === null || !this.B.id ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  fighters() { return this.B.mpOn ? [...this.B.g.net.players.keys()].map(String).filter(id => id !== this.bp).length + (this.mine ? 0 : 1) : this.mine ? 0 : 1; }

  // ---------------------------------------------------------------- the host: who's it to be?
  // true: somebody's being found (then they pick their giant), and the fight starts when they have
  start(pick) {
    const B = this.B, net = B.g.net, who = B.mpOn ? roomOpts.bbwho : B.g.director.bossMe ? 'me' : 'squad'; if (pick || !['us', 'pick', 'me'].includes(who) || (who === 'me' && !this.flat)) return false;
    if (who === 'me') { this.choose(this.me); return true; }
    if (!B.mpOn || !net.players.size) return false;
    this.find = { t: 0, who, order: null }; net.send({ t: 'bbQ' }); return true;
  }
  can(id) { if (id === this.me) return this.flat; const p = this.B.g.net.players.get(id); return !!(p && p.beBoss && !FAKE.test(p.name || '')); }
  hunt(dt) {
    const F = this.find, net = this.B.g.net; F.t += dt; if (!this.B.mpOn || !net.players.size) { this.find = null; this.B.begin(null); return; }
    const here = [this.me, ...[...net.players.values()].filter(p => !FAKE.test(p.name || '')).map(p => String(p.id))];
    if (!F.order) F.order = turnOrder(here, this.turns); for (const id of here) if (!F.order.includes(id)) F.order.push(id);
    const order = F.order.filter(id => here.includes(id)), named = F.who === 'pick' && here.includes(String(roomOpts.bbid)) ? String(roomOpts.bbid) : null; if (named) { order.splice(order.indexOf(named), 1); order.unshift(named); }
    // (whoever's turn it is, as soon as their game says it can: an older one, or a headset, says it can't. Nothing heard: four seconds, twelve for
    // somebody the host's named, then the next one who can. Skipped, it's still their turn next time)
    const quiet = (id) => id !== this.me && (net.players.get(id) || {}).beBoss === undefined, first = order.find(i => this.can(i) || quiet(i)), late = F.t >= (first === named && named ? 12 : FIND_T), id = first && this.can(first) ? first : late ? order.find(i => this.can(i)) : null;
    if (id) { this.find = null; this.choose(id); } else if (late || !first) { this.find = null; this.B.begin(null); }
  }
  // the giants they can have: not one somebody else is playing as
  choose(id) {
    const g = this.B.g, B = this.B, char = id === this.me ? g.net && g.net.char : (g.net.players.get(id) || {}).char, taken = g.mp && g.mp.takenChars && B.mpOn ? g.mp.takenChars() : new Set(); let o = B.giants.filter(b => !taken.has(b) || b === char); if (!o.length) o = B.giants.slice();
    const d = B.nextGiant(new Set(B.giants.filter(b => !o.includes(b)))); this.choosing = { id, t: PICK_T, o, d, sayT: 0 };
    if (id === this.me) this.showPick(o, d, PICK_T); else B.g.showBanner && B.g.showBanner(this.nameOf(id).toUpperCase() + "'S THE BOSS", 'PICKING A GIANT. GRAB SOME FOOD');
  }
  chosen(b) {
    const C = this.choosing; if (!C || !this.B.host) return; this.choosing = null; this.hidePick();
    this.setBp(C.id); this.heard = this.B.t; this.B.begin(b && C.o.includes(b) ? b : C.d); this.fill();
  }
  // everybody, when it's known who's driving (or that nobody is now)
  setBp(id) {
    id = id == null || id === '' ? null : String(id); if (id === this.bp) return; const was = this.bp, mine = this.mine; this.bp = id; this.auto = false; this.pend = null;
    if (id !== null) { this.was = id; this.turns = [...this.turns.filter(x => x !== id), id].slice(-40); turnsKeep(this.code, this.turns); this.wasName = this.name; }
    if (mine && !this.mine) this.leaveSeat();
    if (this.mine && this.B.c) this.takeSeat();
    this.B.hudKey = ''; if (id === null && was !== null && !this.B.over && this.B.g.showBanner) this.B.g.showBanner('THE BOSS HAS GONE', `${this.B.def.name} CARRIES ON WITHOUT THEM`);
  }
  // the squad, to make three of them
  fill() {
    const B = this.B, g = B.g, n = Math.max(0, FILL - this.fighters()), taken = g.mp && g.mp.takenChars ? g.mp.takenChars() : new Set(); if (!n) { B.setHp(hpFor(this.fighters())); return; }
    const ok = soonest(Object.keys(SQUAD).filter(s => !SQUAD[s].playerOnly && !/^p\d+$/.test(s) && s !== B.id && s !== 'aidanw' && !taken.has(s) && !g.cast.some(c => c.id === s))), nav = g.room.nav, s = B.A.start;
    const spots = nav && nav.spread ? nav.spread(s[0], s[1], s[2], 12, 0.9) : [];
    for (let i = 0; i < n && ok.length; i++) { const who = ok.shift(), at = spots[this.fighters() + i + 1], x = at ? at.x : s[0] + (i - 1) * 1.3, z = at ? at.y : s[1];
      const c = new SquadMember(g.scene, g.room, g.physics, who, [x, z, Math.atan2(B.x - x, B.z - z)], g.director); g.cast.push(c); this.bots.push(new Helper(this, who, c)); }
    B.setHp(hpFor(this.fighters() + this.bots.length));
  }

  // ---------------------------------------------------------------- messages
  wire(on, fromHost) {
    const net = this.B.g.net, B = this.B; this.fromHost = fromHost;
    on('bbQ', (m, p) => { if (!B.host && fromHost(p)) net.send({ t: 'bbC', be: this.flat ? 1 : 0 }); });
    on('bbC', (m, p) => this.hello(m, p));
    on('bbW', (m, p) => { if (!B.host && fromHost(p)) this.onWho(m); });
    on('bbP', (m, p) => { const C = this.choosing; if (B.host && C && p && String(p.id) === C.id && typeof m.b === 'string') this.chosen(m.b); });
    on('bbD', (m, p) => { if (this.theirs(p) && num(m.x) && num(m.z) && num(m.y)) this.drove(m.x, m.z, m.y); });
    on('bbM', (m, p) => { if (!this.theirs(p) || typeof m.a !== 'string') return; if (num(m.x) && num(m.z)) this.drove(m.x, m.z, null); this.tryMove(m.a, num(m.y) ? m.y : B.yaw, m.to); });
  }
  theirs(p) { if (!this.B.host || !p || this.bp === null || String(p.id) !== this.bp || this.mine) return false; this.heard = this.B.t; if (this.auto) { this.auto = false; this.tx = this.B.x; this.tz = this.B.z; } return true; }      // (the only one whose word on the giant counts)
  hello(m, p) { if (p && p.id != null) p.beBoss = m.be === 1; if (this.B.host && this.choosing) this.choosing.sayT = 0; }
  // (a guest) who it is, and what they can pick from
  onWho(m) {
    const id = String(m.id); this.turns = cleanTurns(m.tn); if (this.who === id && id !== this.me) return; const o = (Array.isArray(m.o) ? m.o : []).filter(b => this.B.giants.includes(b)); if (!o.length || this.B.id) return;
    if (id !== this.me) { this.who = id; this.B.g.showBanner && this.B.g.showBanner(this.nameOf(id).toUpperCase() + "'S THE BOSS", 'PICKING A GIANT. GRAB SOME FOOD'); return; }
    if (this.who !== id) { this.who = id; this.showPick(o, o.includes(m.d) ? m.d : o[0], clamp(num(m.s) ? m.s : PICK_T, 1, 20)); }
  }
  // the host's word, on the end of the ordinary state (an older game doesn't look at it; an older host doesn't send it)
  state(m) { if (this.was === undefined) return m; if (this.bp !== null) { m.bp = this.bp; m.ba = this.auto ? 1 : 0; m.bc = MOVES.map(k => Math.ceil(this.cd[k] * 10) / 10); m.bg = r2(this.gap); m.pf = this.B.nAttacks % 3; } m.bl = Math.ceil(this.left); m.bh = this.bots.map(b => [b.who, b.hp, b.out > 0 ? 1 : 0, Math.round(b.stats.dmg)]); return m; }
  onState(m) {
    const bp = (typeof m.bp === 'string' || num(m.bp)) && String(m.bp).length <= 64 ? String(m.bp) : null; this.setBp(bp); if (num(m.bl)) { const l = clamp(m.bl, 0, 600); if (this.leftT === undefined || Math.abs(l - this.leftT) > 1.5) this.leftT = l; }
    if (bp !== null) this.hidePick(); this.auto = bp !== null && m.ba === 1;
    if (Array.isArray(m.bc)) MOVES.forEach((k, i) => { if (num(m.bc[i])) this.cd[k] = clamp(m.bc[i], 0, 60); }); if (num(m.bg)) this.gap = clamp(m.bg, 0, 10); if (num(m.pf)) this.B.nAttacks = clamp(Math.round(m.pf), 0, 2);
    if (Array.isArray(m.bh)) { const rows = m.bh.slice(0, FILL).filter(r => Array.isArray(r) && typeof r[0] === 'string' && SQUAD[r[0]]).map(r => ({ who: r[0], hp: num(r[1]) ? clamp(Math.round(r[1]), 0, HEARTS) : HEARTS, out: r[2] ? 1 : 0, dmg: num(r[3]) ? r[3] : 0 }));
      for (const r of rows) { const o = this.botRows.find(q => q.who === r.who); if (o && r.hp < o.hp) this.felled('bot:' + r.who, SQUAD[r.who].name, r.out && !o.out); } this.botRows = rows; }
  }

  // ---------------------------------------------------------------- the host: what the boss's game asks for
  // (they can only have walked as far as a giant could since they were last heard: anything more comes out as that far along the way)
  drove(x, z, y) {
    const B = this.B; if (Math.abs(x) > 1e3 || Math.abs(z) > 1e3) return; if (y !== null) this.ty = wrap(y); if (B.st !== 'idle') return;
    const ax = this.tx ?? B.x, az = this.tz ?? B.z, dx = x - ax, dz = z - az, d = Math.hypot(dx, dz), k = d > this.budget ? this.budget / d : 1, at = { x: ax + dx * k, z: az + dz * k }; this.budget -= Math.min(d, this.budget); B.keepIn(at); this.tx = at.x; this.tz = at.z;
  }
  tryMove(a, yaw, to) {
    const B = this.B, slack = this.mine ? 0 : 0.15; if (!B.host || B.over || B.st !== 'idle' || !this.on || !MOVES.includes(a) || NEEDS[a] > B.ph || this.cd[a] > slack || this.gap > slack) return false;
    if (a === 'summon' && B.minions.some(c => !c.disposed)) return false;
    if (this.tx !== undefined && !this.mine) { B.x = this.tx; B.z = this.tz; }
    B.target = this.aim(a, wrap(yaw), to); this.cd[a] = CD[a]; this.gap = 99; B.lastAtk = a; B.nAttacks++; B.seenAtk && B.seenAtk.add(a); B.again = a === 'slam' && B.ph === 3 ? 1 : 0; B.tele(a); return true;
  }
  // who (or where) a throw or a charge goes: whoever they've got in the middle of their screen, else straight ahead
  aim(a, yaw, to) {
    const B = this.B, fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bs = 1e9; if (a === 'throw' || a === 'charge') for (const t of B.targets(true)) { const dx = t.x - B.x, dz = t.z - B.z, d = Math.hypot(dx, dz); if (d < 0.05 || d > 26) continue; const an = Math.acos(clamp((dx * fx + dz * fz) / d, -1, 1)), it = to !== undefined && String(t.id ?? this.me) === String(to); if (an > (it ? 1.2 : 0.55)) continue; const s = it ? -1 : an * 8 + d * 0.3; if (s < bs) { bs = s; best = t; } }
    if (best) return best; const r = a === 'charge' ? 9 : 7, R = B.A.play; return { id: 'pt', x: clamp(B.x + fx * r, R[0], R[1]), z: clamp(B.z + fz * r, R[2], R[3]) };
  }
  // the giant between moves, on the host's game
  idle(dt) { const B = this.B; if (this.mine) { this.drive(dt); return; } const k = 1 - Math.exp(-dt * 14), px = B.x, pz = B.z; if (this.tx === undefined) { this.tx = B.x; this.tz = B.z; }
    B.x += (this.tx - B.x) * k; B.z += (this.tz - B.z) * k; if (this.ty !== undefined) B.yaw += wrap(this.ty - B.yaw) * k; const v = Math.hypot(B.x - px, B.z - pz) / Math.max(dt, 1e-3); B.moving = v < 0.25 ? 0 : v; }
  // (knocked off your stride winding one up: you get it back sooner than if you'd done it)
  spoilt(a) { if (this.cd[a] > 2) this.cd[a] = 2; }
  rested() { this.gap = GAP; this.tx = this.B.x; this.tz = this.B.z; }      // (a move's over: walk on from here)

  // ---------------------------------------------------------------- every frame, on every game
  update(dt) {
    const B = this.B, net = B.g.net; if (B.host) { if (this.find) this.hunt(dt);
      const C = this.choosing; if (C) { C.t -= dt; const gone = C.id !== this.me && !net.players.has(C.id); if (gone) { this.choosing = null; if (!this.start(null)) B.begin(null); } else { if ((C.sayT -= dt) <= 0) { C.sayT = 1; if (B.mpOn) net.send({ t: 'bbW', id: C.id, s: r2(C.t), o: C.o, d: C.d, tn: this.turns }); } if (C.t <= (C.id === this.me ? 0 : -0.7)) this.chosen(null); } }
      if (this.bp !== null && !this.mine) { this.budget = Math.min(SPEED[B.ph - 1] * 0.9, this.budget + SPEED[B.ph - 1] * 1.2 * dt);
        if (!net.players.has(this.bp) || !B.mpOn) { this.setBp(null); this.handOver(); } else if (!this.auto && B.t - this.heard > QUIET && !B.over) { this.auto = true; this.handOver(); } }
      if (this.bots.some(b => b.c.disposed)) this.bots = this.bots.filter(b => !b.c.disposed); for (const b of this.bots) b.tick(dt); }      // (somebody joining as one of them takes their place)
    for (const k of MOVES) if (this.cd[k] > 0) this.cd[k] = Math.max(0, this.cd[k] - dt); if (this.gap > 0 && this.gap < 90) this.gap = Math.max(0, this.gap - dt); else if (this.gap >= 90 && B.st === 'idle') this.gap = GAP;
    if (this.leftT > 0 && !B.over) this.leftT -= dt; this.hideThem(); if (this.pickEl && this.pickT > 0) this.tickPick(dt);
    if (this.mine) this.mineTick(dt);
  }
  handOver() { const B = this.B; B.cool = 1; B.retargetT = 0; B.lastAtk = null; this.tx = this.tz = undefined; if (B.st === 'idle') B.moving = 0; }      // (from the squad's own brain's first look round)
  // the boss's own person isn't there: out of sight on every game
  hideThem() { const net = this.B.g.net; if (!net || !net.players) return; for (const p of net.players.values()) { if (!p.avatar) continue; const h = this.bp !== null && String(p.id) === this.bp && !this.B.ended; if (h) { p.avatar.impHidden = true; this.hidden.add(p); } else if (this.hidden.has(p)) { p.avatar.impHidden = false; this.hidden.delete(p); } } }
  landed(p) { for (const b of this.bots) if (Math.hypot(b.x - p.to.x, b.z - p.to.z) <= p.r) b.hit(p.to); }
  // somebody's gone down (everyone hears it: a mate's hearts, a bot's): the boss is told, and it's counted
  felled(id, name, out) { if (this.bp === null) return; this.knocks++; if (out) this.outs++; if (!this.mine) return; track('bbKnock'); if (out) track('bbOut'); const B = this.B, t = B.targets(false).find(q => q.id === id); if (t) B.numbers.show(out ? 'OUT!' : 'GOT EM', String(name || '').toUpperCase().slice(0, 12), new THREE.Vector3(t.x, 2.3, t.z), out ? '#ff5a36' : '#f0b440', 0.55); sfx('throw_ding', null, 0.7); if (out && !id.startsWith('bot:')) record(B.g.net, id, 'ko'); }
  onHearts(id, was, hp, wasOut, out) { if (this.bp === null || id === this.bp || !(hp < was || (out && !wasOut)) || this.B.t - (this.fell.get(id) ?? -9) < 1.5) return; this.fell.set(id, this.B.t); this.felled(id, this.nameOf(id), !!out && !wasOut); }
  meOut() { if (this.bp !== null && !this.mine) { this.outs++; record(this.B.g.net, this.bp, 'kod'); } }
  statsOf(by) { const b = this.bots.find(q => q.id === by); return b ? b.stats : null; }
  becomeHost() {      // (the host's left: the squad they were running are ours now, and whoever's driving still is)
    if (this.was !== undefined) this.B.t0 = this.B.t - BOSS_TIME - 8 + (this.leftT ?? BOSS_TIME); this.heard = this.B.t; this.tx = this.tz = undefined; this.budget = 1; if (this.gap >= 90) this.gap = GAP;
    for (const r of this.botRows) { const c = this.B.g.cast.find(q => q.id === r.who && !q.disposed); if (!c || this.bots.some(b => b.who === r.who)) continue; const b = new Helper(this, r.who, c); b.hp = r.hp; b.out = r.out ? 5 : 0; b.stats.dmg = r.dmg; if (r.out && c.knockOut) c.knockOut('hit'); this.bots.push(b); }
  }

  // ---------------------------------------------------------------- THE BOSS'S OWN GAME: driving it
  takeSeat() { const B = this.B, P = B.g.player; P.dropAll && P.dropAll(); P.flatDrop && P.flatDrop(); P.ghost = true; P.sprint = false; P.flatPitch = 0; P.flatYaw = B.yaw + Math.PI - P.rig.rotation.y; this.seated = true; this.cam = null; this.buildPad();
    if (!this.key) { this.key = (e) => { if (e.repeat || !this.mine || !B.g.player.flatMode || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return; const i = e.code === 'Space' ? 0 : /^(Digit|Numpad)[1-5]$/.test(e.code) ? +e.code.slice(-1) - 1 : -1; if (i >= 0 && !(window.RSUI && window.RSUI.allows && !window.RSUI.allows('input'))) { e.preventDefault(); this.press(MOVES[i]); } }; window.addEventListener('keydown', this.key); } }
  // out of the giant and back on your own feet (it's over, or a host that doesn't know about any of this has it now)
  leaveSeat() {
    if (!this.seated) return; this.seated = false; const B = this.B, P = B.g.player; P.ghost = false; P.poseHold = null; document.body.classList.remove('beboss'); if (this.pad) this.pad.classList.remove('on'); if (this.ring) this.ring.visible = false;
    if (P.flatGrip && this.gripWas !== undefined) { P.flatGrip.visible = this.gripWas; this.gripWas = undefined; } if (this.body0) { this.body0.impHidden = false; this.body0 = null; } if (this.key) { window.removeEventListener('keydown', this.key); this.key = null; }
    P.rig.position.y = 0; if (!B.disposed) { B.placePlayer(); B.iframe = 3; } }
  viewYaw() { const P = this.B.g.player; return P.flatYaw + P.rig.rotation.y; }
  drive(dt) {
    const B = this.B, P = B.g.player; if (this.auto || (this.B.host ? false : this.lostIt())) { B.follow(dt); return; }
    if (this.pend) B.stT += dt; const mv = P.flatMove || { x: 0, z: 0 }, stop = this.pend || B.over || B.inIntro || P.menuLock, l = Math.min(1, Math.hypot(mv.x, mv.z)), sp = SPEED[B.ph - 1], yw = this.viewYaw(), sy = Math.sin(yw), cy = Math.cos(yw), on = !stop && l > 0.08, k = 1 - Math.exp(-dt * 7);
    const wx = on ? (sy * mv.z + cy * mv.x) * sp : 0, wz = on ? (cy * mv.z - sy * mv.x) * sp : 0; this.vx += (wx - this.vx) * k; this.vz += (wz - this.vz) * k; const v = Math.hypot(this.vx, this.vz);
    B.x += this.vx * dt; B.z += this.vz * dt; const at = { x: B.x, z: B.z }; B.keepIn(at); B.x = at.x; B.z = at.z; B.moving = v > 0.2 ? v : 0; if (v > 0.35) B.yaw += clamp(wrap(Math.atan2(this.vx, this.vz) - B.yaw) * Math.min(1, dt * 7), -4 * dt, 4 * dt); this.walks = v > 0.35;
  }
  // (a guest) the host has it somewhere else, and it isn't the line's lag: go to where it is
  lostIt() { const B = this.B; if (B.nx === undefined) return false; const d = Math.hypot(B.nx - B.x, B.nz - B.z); this.lostT = d > 1.8 ? (this.lostT || 0) + 1 : 0; if (this.lostT > 20) this.lost = true; if (this.lost && d < 0.3) this.lost = false; return !!this.lost; }
  mineTick(dt) {
    const B = this.B, g = B.g, P = g.player; if (B.ended || !B.id) { if (B.ended && this.seated) this.leaveSeat(); return; } if (!this.seated) this.takeSeat();
    P.ghost = true; P.sprint = false; P.rig.position.x += B.x - P.head.x; P.rig.position.z += B.z - P.head.z; P.head.x = B.x; P.head.z = B.z; P.poseHold = { h: [B.A.home[0] + FAR, 1.6, B.A.home[1]], q: [0, 0, 0, 1], l: [B.A.home[0] + FAR, 1, B.A.home[1]], rh: [B.A.home[0] + FAR, 1, B.A.home[1]] };
    if (P.flatGrip && P.flatGrip.visible) { this.gripWas = true; P.flatGrip.visible = false; } const sb = g.selfBody && g.selfBody(); if (sb) { sb.impHidden = true; this.body0 = sb; }
    if (this.pend && ((this.pend.t += dt) > 0.8 || !['idle', 'tele'].includes(B.st) || this.pend.got)) { if (!this.pend.got && B.st === 'tele' && this.pend.t > 0.8) B.setSt('idle'); this.pend = null; }
    if (this.want) { this.want.t -= dt; if (this.want.t <= 0) this.want = null; else if (this.ready(this.want.a)) this.press(this.want.a); }
    this.camTick(dt);
    if (!B.host && (this.sendT -= dt) <= 0) { const k = `${r2(B.x)}|${r2(B.z)}|${r2(B.yaw)}`, idle = k === this.sentK; this.idleN = idle ? (this.idleN || 0) + 1 : 0; this.sendT = 1 / 15; if (!idle || this.idleN % 6 === 0) { this.sentK = k; g.net.send({ t: 'bbD', x: r2(B.x), z: r2(B.z), y: r2(wrap(B.yaw)) }); } }
    this.drawPad(dt);
  }
  ready(a) { const B = this.B; return !B.over && !B.inIntro && B.st === 'idle' && !this.pend && !this.auto && NEEDS[a] <= B.ph && !(this.cd[a] > 0) && !(this.gap > 0) && !(a === 'summon' && B.minionIds.length); }
  press(a) {
    const B = this.B; if (!this.mine || !MOVES.includes(a) || B.over || B.inIntro) return false; if (!this.ready(a)) { if (NEEDS[a] <= B.ph && this.cd[a] < 0.4) this.want = { a, t: 0.45 }; else sfx('blocked', null, 0.25); return false; } this.want = null;
    const y = wrap(this.viewYaw() + Math.PI), t = this.aim(a, y); this.vx = this.vz = 0; const to = t.id === 'pt' ? undefined : t.id ?? this.me;
    if (B.host) return this.tryMove(a, y, to);
    this.pend = { a, t: 0 }; B.setSt('tele', a); B.teleT = 1.2; B.moving = 0; B.g.net.send({ t: 'bbM', a, x: r2(B.x), z: r2(B.z), y: r2(y), ...(to !== undefined ? { to } : {}) }); return true;
  }
  // (a guest's boss: the host's 'idle' from before the press got there isn't news)
  stale(st) { return !!this.pend && !this.pend.got && st === 'idle' && this.pend.t < 0.8; }
  told(ev) { if (this.pend && ev.k === 'tele') { this.pend.got = true; this.B.st = 'tele'; this.B.act = ev.a; this.B.stT = 0; } }

  // ---------------------------------------------------------------- the boss's camera: behind and above the giant. Never through a wall, never inside the giant, never a jolt
  // Worked out before the fight starts (a few squares of the arena a frame, during the entrance): from each half metre of it, looking
  // each of 64 ways, how high the camera has to be for a clear line to the giant, up to straight overhead. That's then smoothed
  // so it never changes faster than so much a metre or a turn, so walking at a wall lifts the camera up over it in good time
  planView() {
    const B = this.B, room = B.g.room, X = B.A.box, S = B.S0, step = 0.5, x0 = X[0] - 1.5, z0 = X[2] - 1.5, nx = Math.ceil((X[1] + 1.5 - x0) / step) + 1, nz = Math.ceil((X[3] + 1.5 - z0) / step) + 1, D = 2.75 * S * 1.14 + 0.9, py = 0.8 * 1.68 * S, M = 0.35, L = [];
    const add = (a, b, c, d, y1) => { if (y1 + M > py && b > x0 - D && a < X[1] + 1.5 + D && d > z0 - D && c < X[3] + 1.5 + D) L.push([a - M, b + M, c - M, d + M, y1 + M]); }; for (const c of room.colliders || []) add(c.min.x, c.max.x, c.min.z, c.max.z, c.max.y); for (const b of room.blockers || []) add(b.x0, b.x1, b.z0, b.z1, b.y1 ?? 2);
    this.V = { x0, z0, nx, nz, step, D, py, L, i: 0, n: nx * nz, e: new Float32Array(nx * nz * WAYS).fill(0.1), at: B.A.name + S };
  }
  planSome(ms) {
    const V = this.V, t0 = performance.now(); if (!V || V.ready) return; const near = [];
    while (V.i < V.n) { const x = V.x0 + (V.i % V.nx) * V.step, z = V.z0 + Math.floor(V.i / V.nx) * V.step; near.length = 0; for (const b of V.L) if (x > b[0] - V.D && x < b[1] + V.D && z > b[2] - V.D && z < b[3] + V.D) near.push(b);
      if (near.length) for (let w = 0; w < WAYS; w++) { const dx = WAY[w * 2], dz = WAY[w * 2 + 1]; let e = 0.1; for (const b of near) { let s0 = 0, s1 = V.D; if (Math.abs(dx) > 1e-6) { const p = (b[0] - x) / dx, q = (b[1] - x) / dx; s0 = Math.max(s0, Math.min(p, q)); s1 = Math.min(s1, Math.max(p, q)); } else if (x < b[0] || x > b[1]) continue; if (Math.abs(dz) > 1e-6) { const p = (b[2] - z) / dz, q = (b[3] - z) / dz; s0 = Math.max(s0, Math.min(p, q)); s1 = Math.min(s1, Math.max(p, q)); } else if (z < b[2] || z > b[3]) continue; if (s0 >= s1) continue; const need = Math.min(Math.atan2(b[4] - V.py, Math.max(s0, 1e-4)), Math.acos(Math.min(1, s0 / V.D))); if (need > e) e = need; } V.e[V.i * WAYS + w] = e; }
      V.i++; if (ms && performance.now() - t0 > ms) return; }
    const E = V.e, ky = 0.7 * Math.PI * 2 / WAYS, kp = 0.24 * V.step, up = (i, j, k) => { const v = E[j] - k; if (v > E[i]) E[i] = v; };
    for (let c = 0; c < V.n; c++) { const o = c * WAYS; for (let r = 0; r < 2; r++) { for (let w = 0; w < WAYS; w++) up(o + w, o + (w + WAYS - 1) % WAYS, ky); for (let w = WAYS - 1; w >= 0; w--) up(o + w, o + (w + 1) % WAYS, ky); } }
    const row = V.nx * WAYS; for (let i = 0; i < E.length; i++) { if (i % row >= WAYS) up(i, i - WAYS, kp); if (i >= row) up(i, i - row, kp); } for (let i = E.length - 1; i >= 0; i--) { if (i % row < row - WAYS) up(i, i + WAYS, kp); if (i < E.length - row) up(i, i + row, kp); }
    V.ready = true; V.L = null;
  }
  needs(x, z, yaw) { const V = this.V, fx = clamp((x - V.x0) / V.step, 0, V.nx - 1.001), fz = clamp((z - V.z0) / V.step, 0, V.nz - 1.001), fw = ((yaw / (Math.PI * 2)) % 1 + 1) % 1 * WAYS, ix = fx | 0, iz = fz | 0, iw = (fw | 0) % WAYS, tx = fx - ix, tz = fz - iz, tw = fw - (fw | 0); let v = 0;
    for (let k = 0; k < 8; k++) { const a = k & 1, b = (k >> 1) & 1, c = k >> 2; v += (a ? tx : 1 - tx) * (b ? tz : 1 - tz) * (c ? tw : 1 - tw) * V.e[((iz + b) * V.nx + ix + a) * WAYS + (iw + c) % WAYS]; } return v; }
  camTick(dt) {
    const B = this.B, P = B.g.player, S = B.S, L = this.look, H = 1.68 * S; if (this.lastYaw !== undefined && Math.abs(P.flatYaw - this.lastYaw) > 1e-4) L.idle = 0; else L.idle += dt;
    if (!this.V || this.V.at !== B.A.name + B.S0) this.planView(); if (!this.V.ready) this.planSome(B.inIntro && B.stT < 60 && this.B.t - B.t0 < 4 ? 3 : 0); P.flatPitch = clamp(P.flatPitch, -0.9, 0.3);
    if (this.walks && L.idle > 1 && B.st === 'idle') { const d = wrap(B.yaw + Math.PI - this.viewYaw()); if (Math.abs(d) < 2.5) P.flatYaw += d * (1 - Math.exp(-dt * 1.1)); }      // (left alone it comes round behind the way you're walking; never when you're walking back at it)
    this.lastYaw = P.flatYaw; if (!this.V.ready) return; const C = this.cam || (this.cam = { fresh: true, p: new THREE.Vector3(), pos: new THREE.Vector3(), q: new THREE.Quaternion(), yaw: this.viewYaw(), e: 0.5, d: 6 }), ease = (k) => C.fresh ? 1 : 1 - Math.exp(-dt * k);
    _v.set(B.x, 0.8 * H, B.z); if (!C.p0) C.p0 = new THREE.Vector3(); C.p0.lerp(_v, ease(16)); C.p.lerp(C.p0, ease(16)); C.yaw += wrap(this.viewYaw() - C.yaw) * ease(14); C.d += (2.75 * S + 0.9 - C.d) * ease(2); C.e += (clamp(0.42 - P.flatPitch * 0.95, 0.2, 1.3) - C.e) * ease(8);
    const want = Math.max(this.needs(C.p.x, C.p.z, C.yaw), this.needs(B.x, B.z, this.viewYaw())); if (C.fresh) C.n0 = C.n = want; C.n0 += (want - C.n0) * ease(16); C.n += (C.n0 - C.n) * ease(16);      // (what it needs has ridges in it: over one at a charge's pace it went from rising to dropping in a frame. Eased twice, and asked for where the giant is, which the camera's a moment behind)
    const n = C.n, h = clamp(0.5 + (n - C.e) / 0.4, 0, 1), e = Math.min(Math.PI / 2, C.e + (n - C.e) * h + 0.2 * h * (1 - h) + 0.01), c = Math.cos(e);      // (the higher of what they want and what it needs, without a corner in it)
    C.pos.set(C.p.x + Math.sin(C.yaw) * c * C.d, C.p.y + Math.sin(e) * C.d, C.p.z + Math.cos(C.yaw) * c * C.d); _l.set(C.p.x - Math.sin(C.yaw) * 1.7 * S, C.p.y - 0.3 * H, C.p.z - Math.cos(C.yaw) * 1.7 * S); _m.lookAt(C.pos, _l, _up); C.q.setFromRotationMatrix(_m); C.fresh = false;
  }
  viewCam() { const g = this.B.g, C = this.cam; if (!this.mine || !C || !this.flat || this.B.ended || !this.B.c) return null; const v = this.lens || (this.lens = new THREE.PerspectiveCamera(60, 1, 0.1, 200)); v.position.copy(C.pos); v.quaternion.copy(C.q); v.aspect = g.camera.aspect; v.fov = g.camera.fov; v.near = g.camera.near; v.far = g.camera.far; v.updateProjectionMatrix(); v.updateMatrixWorld(); return v; }

  // ---------------------------------------------------------------- the boss's buttons
  buildPad() {
    css(); const I = window.Icons, ic = (n) => I ? I.svg(n, '#f6e7c8') : ''; let el = document.getElementById('bb-pad'); if (!el) { el = document.createElement('div'); el.id = 'bb-pad'; document.body.appendChild(el); }
    el.innerHTML = MOVES.map((m, i) => `<button type="button" class="bb" data-m="${m}" aria-label="${LABEL[m]}"><i class="cd"></i><span>${ic(ICON[m])}</span><b>${LABEL[m]}</b><em></em><kbd>${i + 1}</kbd></button>`).join(''); this.pad = el; this.btn = {}; this.padK = {};
    for (const b of el.children) { this.btn[b.dataset.m] = b; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.press(b.dataset.m); }); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
    if (!this.ring) { const m = new THREE.Mesh(this.B.shapes().ring, this.B.paint(0xf0b440, 0.9)); m.renderOrder = 4; m.frustumCulled = false; m.visible = false; m.name = 'boss aim'; this.B.g.scene.add(m); this.ring = m; }      // (made now, with the giant, not at the first throw)
  }
  drawPad(dt) {
    const B = this.B, on = !B.inIntro && !B.over && this.flat; document.body.classList.toggle('beboss', true); if (this.pad.classList.contains('on') !== on) this.pad.classList.toggle('on', on);
    // whoever a throw or a charge would go for, with a ring round their feet
    if (this.ring) { let t = null; if (on && B.st === 'idle') { if ((this.ringT = (this.ringT || 0) - dt) <= 0) { this.ringT = 0.12; const a = this.aim('throw', wrap(this.viewYaw() + Math.PI)); this.aimed = a.id === 'pt' ? null : a.id; } t = this.aimed !== undefined && B.targets(true).find(q => q.id === this.aimed); } this.ring.visible = !!t; if (t) { this.ring.position.set(t.x, B.floorY(t.x, t.z) + 0.02, t.z); this.ring.scale.setScalar(0.62 + Math.sin(B.t * 6) * 0.05); } }
    if (!on || (this.padT = (this.padT || 0) - dt) > 0) return; this.padT = 0.09; const busy = B.st !== 'idle';
    for (const m of MOVES) { const lock = NEEDS[m] > B.ph, left = this.cd[m], full = CD[m], kids = m === 'summon' && B.minionIds.length > 0, s = lock ? 'L' : left > 0.05 ? 'C' + left.toFixed(1) : kids || busy ? 'W' : 'R', b = this.btn[m]; if (this.padK[m] === s) continue; const was = this.padK[m]; this.padK[m] = s;
      b.className = 'bb' + (lock ? ' lock' : left > 0.05 ? ' cool' : kids || busy ? ' wait' : ' rdy') + (s === 'R' && was && was[0] === 'C' ? ' pop' : ''); b.style.setProperty('--k', lock ? 0 : clamp(left / full, 0, 1).toFixed(3)); const t = lock ? 'PHASE ' + NEEDS[m] : left > 0.05 ? String(Math.ceil(left)) : ''; const e = b.children[3]; if (e.textContent !== t) e.textContent = t; }
  }
  puffHtml() { const n = this.B.st === 'tired' ? 0 : 3 - this.B.nAttacks % 3; return `<span class="tl-pl bh-pow bh-puff">PUFF${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`; }

  // ---------------------------------------------------------------- picking your giant
  showPick(o, d, secs) {
    css(); let el = document.getElementById('bb-pick'); if (!el) { el = document.createElement('div'); el.id = 'bb-pick'; document.body.appendChild(el); } this.pickEl = el; this.pickT = secs; this.pickD = d; this.pickN = -1; const f = this.B.giants;
    el.innerHTML = `<h3>YOU'RE THE BOSS</h3><p>Pick your giant. Everybody's after you <b class="n"></b></p><div class="r">${f.map(b => `<button type="button" data-b="${b}" class="${b === d ? 'on' : ''}" ${o.includes(b) ? '' : 'disabled'}><img src="./assets/portraits/${window.FACE_D || ''}${b}.webp${window.FACE_V || ''}" alt=""><b>${b.toUpperCase()}</b></button>`).join('')}</div>`; el.className = 'on'; document.body.classList.add('bb-picking'); sfx('fight_bell', null, 0.6);
    for (const b of el.querySelectorAll('button')) b.addEventListener('click', () => { if (b.disabled) return; const w = b.dataset.b; for (const q of el.querySelectorAll('button')) q.classList.toggle('on', q === b); if (this.B.host) this.chosen(w); else { this.B.g.net.send({ t: 'bbP', b: w }); this.pickT = Math.min(this.pickT, 1); } });
  }
  tickPick(dt) { this.pickT -= dt; const n = Math.max(0, Math.ceil(this.pickT)); if (n !== this.pickN) { this.pickN = n; const e = this.pickEl.querySelector('.n'); if (e) e.textContent = n; } if (this.pickT <= 0 && !this.B.host) { this.pickEl.className = ''; document.body.classList.remove('bb-picking'); } }
  hidePick() { if (!this.pickEl) return; this.pickEl.className = ''; this.pickEl = null; document.body.classList.remove('bb-picking'); }

  // ---------------------------------------------------------------- the end, for both sides
  // won: the fighters' side. Who it was, even if they'd gone by the end
  won(won) { return this.mine ? !won : won; }
  words(won) {
    const d = this.B.def, n = esc((this.bp !== null ? this.name : this.wasName || '').toUpperCase()); if (this.bp === null) return null;
    if (this.mine) return won ? { k: 'TIMBER!', h: 'THEY BROUGHT YOU DOWN', s: `YOU · ${esc(d.name)}`, p: d.say.lose[0] } : { k: 'K.O.!', h: 'YOU BATTERED THE LOT', s: `YOU · ${esc(d.name)}`, p: d.say.win[0] };
    return won ? { k: 'K.O.!', h: `${n}'S BEEN BROUGHT DOWN`, s: `${n} · ${esc(d.name)}`, p: d.say.lose[0] } : { k: 'GAME OVER', h: `BATTERED BY ${n}`, s: `${n} · ${esc(d.name)}`, p: d.say.win[0] };
  }
  done(won) { if (this.bp === null) return; const net = this.B.g.net; if (this.pad) this.pad.classList.remove('on'); if (!net || !net.players) return; if (!this.mine) { record(net, this.bp, won ? 'bow' : 'bol'); return; } for (const id of net.players.keys()) record(net, id, won ? 'bol' : 'bow'); }
  lines(won) { const B = this.B; return [['YOU WERE THE BOSS', B.def.name], ['RESULT', won ? 'DEFEAT' : 'VICTORY!'], ['THEM ON THE FLOOR', this.knocks], ['KNOCKED OUT COLD', this.outs]]; }
  dispose() { this.hidePick(); if (this.mine) this.B.ended = true; this.leaveSeat(); for (const p of this.hidden) if (p.avatar) p.avatar.impHidden = false; this.hidden.clear(); if (this.ring) { this.B.g.scene.remove(this.ring); this.ring.material.dispose(); this.ring = null; } const g = this.B.g; for (const b of this.bots) { if (!b.c.disposed) b.c.dispose(); const i = g.cast.indexOf(b.c); if (i >= 0) g.cast.splice(i, 1); } this.bots = []; if (this.key) window.removeEventListener('keydown', this.key); document.body.classList.remove('beboss'); if (this.pad) this.pad.className = ''; }
}
export const pickFood = () => Math.random() < 0.18 ? 'can' : pickJunk();

const LABEL = { slam: 'SLAM', throw: 'THROW', charge: 'CHARGE', wave: 'WAVE', summon: 'SUMMON' }, ICON = { slam: 'fist', throw: 'throw', charge: 'runner', wave: 'signal', summon: 'people' };
function css() { if (document.getElementById('bb-css')) return; const s = document.createElement('style'); s.id = 'bb-css'; s.textContent = CSS; document.head.appendChild(s); }
// (the buttons keep to the bottom right corner: three up the edge, two beside them, all of them under the clear middle of an upright phone or right of it)
const CSS = `
#bb-pad { --bb: 72px; position: fixed; right: max(12px, env(safe-area-inset-right)); bottom: max(18px, env(safe-area-inset-bottom)); z-index: 22; display: none; grid-template: repeat(3, var(--bb)) / var(--bb) var(--bb); gap: 9px; pointer-events: none; font-family: "Arial Black", Arial, sans-serif; }
body.flat #bb-pad.on { display: grid; } body.gameover #bb-pad, body.boss-cine #bb-pad { display: none !important; }
body.beboss #touch :is(#btn-eat, #btn-throw, #btn-sprint, #btn-emote, #btn-zoom) { display: none !important; } body.bb-picking #touch { visibility: hidden; }
#bb-pad .bb { position: relative; width: var(--bb); height: var(--bb); padding: 0; border-radius: 50%; border: 3px solid #f0b440; background: radial-gradient(circle at 50% 30%, #2c43a4, #121d58 70%); color: #f6e7c8; box-shadow: 0 4px 0 rgba(0,0,0,.45); pointer-events: auto; touch-action: none; cursor: pointer; overflow: hidden; user-select: none; -webkit-user-select: none; }
#bb-pad .bb[data-m="slam"] { grid-area: 3 / 2; } #bb-pad .bb[data-m="throw"] { grid-area: 2 / 2; } #bb-pad .bb[data-m="charge"] { grid-area: 1 / 2; } #bb-pad .bb[data-m="wave"] { grid-area: 3 / 1; } #bb-pad .bb[data-m="summon"] { grid-area: 2 / 1; }
#bb-pad .bb span { position: absolute; left: 0; right: 0; top: 13%; display: flex; justify-content: center; } #bb-pad .bb span svg { width: calc(var(--bb) * .42); height: calc(var(--bb) * .42); }
#bb-pad .bb b { position: absolute; left: 0; right: 0; bottom: 17%; text-align: center; font-size: calc(var(--bb) * .148); line-height: 1; letter-spacing: .2px; }
#bb-pad .bb .cd { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(rgba(4,7,26,.82) calc(var(--k, 0) * 360deg), transparent 0); }
#bb-pad .bb em { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-style: normal; font-size: calc(var(--bb) * .4); color: #fff; text-shadow: 0 2px 0 #000, 0 0 6px #000; }
#bb-pad .cool span, #bb-pad .cool b, #bb-pad .lock span { opacity: .28; } #bb-pad .lock b { opacity: .6; } #bb-pad .wait { filter: brightness(.68); } #bb-pad .cool, #bb-pad .lock { border-color: rgba(240,180,64,.45); box-shadow: 0 2px 0 rgba(0,0,0,.4); }
#bb-pad .lock em { align-items: flex-start; padding-top: 27%; box-sizing: border-box; font-size: calc(var(--bb) * .17); color: #f0b440; } #bb-pad .bb:active { transform: translateY(3px); } #bb-pad .pop { animation: bbpop .35s cubic-bezier(.2,1.8,.4,1); } @keyframes bbpop { from { transform: scale(.82); } }
#bb-pad kbd { display: none; position: absolute; right: 8%; top: 6%; width: 17px; height: 17px; border-radius: 5px; background: #f6e7c8; color: #121d58; font: 900 11px/17px Arial, sans-serif; text-align: center; } @media (hover: hover) and (pointer: fine) and (not (any-pointer: coarse)) { #bb-pad kbd { display: block; } #bb-pad .bb { overflow: visible; } }
@media (max-width: 350px), (max-height: 600px) { #bb-pad { --bb: 62px; gap: 8px; bottom: max(14px, env(safe-area-inset-bottom)); } } @media (max-height: 430px) { #bb-pad { --bb: 60px; gap: 7px; } }
#boss-hud .bh-puff { display: inline-flex; align-items: center; gap: 3px; } #boss-hud .bh-puff i { width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid #f0b440; box-sizing: border-box; } #boss-hud .bh-puff i.on { background: #f0b440; }
#bb-pick { position: fixed; left: 50%; transform: translateX(-50%); bottom: max(16px, env(safe-area-inset-bottom)); width: min(380px, calc(100vw - 20px)); box-sizing: border-box; z-index: 46; display: none; padding: 11px 10px 12px; border-radius: 18px; border: 3px solid #f0b440; background: linear-gradient(180deg, #1c2c7c, #0d1548); color: #f6e7c8; text-align: center; font-family: "Arial Black", Arial, sans-serif; box-shadow: 0 8px 24px rgba(0,0,0,.5); }
body.flat #bb-pick.on { display: block; } #bb-pick h3 { margin: 0; font-size: 21px; line-height: 1.05; color: #f0b440; } #bb-pick p { margin: 4px 0 8px; font: 600 12.5px/1.25 Arial, sans-serif; } #bb-pick p b { display: inline-block; min-width: 18px; color: #f0b440; }
#bb-pick .r { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; } #bb-pick button { padding: 5px 2px 6px; border-radius: 12px; border: 2px solid rgba(246,231,200,.35); background: rgba(6,10,34,.5); color: inherit; font: inherit; font-size: 11.5px; cursor: pointer; } #bb-pick button.on { border-color: #f0b440; background: #2c43a4; } #bb-pick button:disabled { opacity: .3; }
#bb-pick img { display: block; width: min(56px, 15vw); height: min(56px, 15vw); margin: 0 auto 3px; border-radius: 50%; object-fit: cover; background: #2a3570; } @media (max-height: 640px) { #bb-pick { padding: 7px 8px 8px; bottom: max(10px, env(safe-area-inset-bottom)); } #bb-pick img { width: 42px; height: 42px; margin-bottom: 1px; } #bb-pick button { padding: 3px 1px 4px; font-size: 10.5px; } #bb-pick p { margin: 2px 0 5px; font-size: 11.5px; } #bb-pick h3 { font-size: 16px; } }
`;
