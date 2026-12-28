// THE BOSS FIGHT LAB: the real js/boss.js and js/beboss.js, played by several stand-in players at once in one Node process:
// a pretend room between them (messages take a moment, checked by the real js/net.js), a fake clock, the page, the squad's
// bodies and the food stood in for. tests/beboss.test.mjs uses it, and run on its own it balances the fight:
//   node tests/lib/bosslab.mjs balance [fighters] [fights]      how often a middling boss beats that many middling fighters
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url)), JS = path.join(HERE, '../../js'), NM = path.join(HERE, '../node_modules');
const STUBS = {
  'squad.js': `import * as THREE from 'three'; const N = ['noah','ben','oliver','lewis','chris','jord','callum','sam','harry','jake'];
    export const SQUAD = Object.fromEntries(N.map(n => [n, { name: n.toUpperCase() }]));
    export class SquadMember { constructor(sc, room, ph, id, at) { this.id = id; this.state = 'idle'; this.stateT = 0; this.t = 0; this.yaw = at[2]; this.pos = new THREE.Vector3(at[0], 0, at[1]); this.bubble = { visible: false, userData: { head: new THREE.Vector3() }, position: new THREE.Vector3() }; const P = [['head', 1.52, .12], ['chest', 1.15, .2], ['belly', .9, .22], ['lArmR', 1.1, .07], ['lArmL', 1.1, .07], ['uLegL', .6, .1], ['uLegR', .6, .1]], me = this;
        this.rag = { mode: 'anim', bob: 0, yaw: at[2], height: 1.68, root: new THREE.Vector3(at[0], 0, at[1]), pose: {}, bulk: { w: 1, h: 1 }, parts: {}, mesh: null, group: new THREE.Group(), list: P.map(p => ({ name: p[0], radius: p[2], body: {} })), setMode(m) { this.mode = m; }, aim() {}, update() {}, animate() { if (this.constrain) this.constrain(this.root); }, sync() {}, look() {}, dispose() {}, placeAt(x, z, y) { this.root.set(x, 0, z); this.yaw = y; me.pos.set(x, 0, z); },
          pos(n, o) { const p = P.find(q => q[0] === n) || P[1], side = /R$/.test(n) ? -.25 : /L$/.test(n) ? .25 : 0; return o.set(this.root.x + Math.cos(this.yaw) * side, p[1] + this.bob, this.root.z - Math.sin(this.yaw) * side); }, tip(n, o) { return this.pos(n, o); }, drawn(v) { const s = this.bulk.h; v.x = this.root.x + (v.x - this.root.x) * s; v.z = this.root.z + (v.z - this.root.z) * s; v.y *= s; return v; } };
        this.rag.pose = new Proxy({}, { get: (t, k) => typeof k === 'string' ? (t[k] || (t[k] = new THREE.Quaternion())) : undefined, ownKeys: () => [] }); }
      get down() { return this.state === 'ko' || this.state === 'recover'; }
      setIdlePose() {} walkPose() {} throwPose() {} personalityPose() {} applyFlinch() {} say() {} showLine() {} flinch() {} load() {} headPos(o) { return (o || new THREE.Vector3()).set(this.pos.x, 1.55, this.pos.z); }
      turnTo(y) { this.yaw = y; } chaseTo(x, z, dt, sp, stop = 0.5) { const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz); if (d > stop) { const k = Math.min(1, sp * dt / d); this.pos.x += dx * k; this.pos.z += dz * k; this.yaw = Math.atan2(dx, dz); } this.rag.root.set(this.pos.x, 0, this.pos.z); return d; }
      knockOut() { if (this.down) return; this.state = 'ko'; this.stateT = 0; this.onEvent && this.onEvent('ko'); }
      update(dt, cx) { this.t += dt; this.stateT += dt; if (this.state === 'ko' && this.stateT > 2.2) { this.state = 'recover'; this.stateT = 0; } else if (this.state === 'recover' && this.stateT > 0.8) { this.state = 'idle'; this.stateT = 0; } if (this.state === 'act' && this.actUpdate && !this.puppet) this.actUpdate(dt, cx); this.rag.root.set(this.pos.x, 0, this.pos.z); }
      dispose() { this.disposed = true; } }`,
  'tommy.js': `import { SquadMember } from './squad.js'; export class Tommy extends SquadMember { constructor(a, b, c) { super(a, b, c, 'tommy', [0, 0, 0]); } }`,
  'character.js': `export class Character {}`,
  'foods.js': `import * as THREE from 'three'; import { FOODS } from './config.js'; export class Item { constructor(type, pos, vel) { this.type = type; this.def = FOODS[type]; this.pos = pos ? pos.clone() : new THREE.Vector3(); this.prev = this.pos.clone(); this.vel = vel ? vel.clone() : new THREE.Vector3(); this.radius = this.def.radius; this.sizeK = 1; this.obj = new THREE.Object3D(); this.dead = false; this.heldBy = null; } setSize(k) { this.radius = this.def.radius * k; this.sizeK = k; } }`,
  'audio.js': `export const sfx = () => {}, bossMusic = () => {}, loadSfx = () => {};`,
  'latecomers.js': `export const soonest = (l) => l.slice().sort(() => Math.random() - 0.5);`,
  'juice.js': `export const juice = { shake() {}, stop() {} };`,
  'textures.js': `export const FONT = 'x', roundRect = () => {};`,
  'tlhud.js': `export const faceHTML = (c) => '<i>' + c + '</i>';`,
  'awards.js': `export const track = (k, n = 1) => { const L = globalThis.__LAB, c = L && L.cur; if (c) c.tracked[k] = (c.tracked[k] || 0) + n; };`,
  'rivals.js': `export const record = (net, id, key) => { (net.rivals || (net.rivals = [])).push([String(id), key]); };`,
};
const OLD = path.join(HERE, '../.oldboss');
registerHooks({
  resolve(spec, ctx, next) {
    const from = ctx.parentURL || ''; if (spec === 'three') return { url: pathToFileURL(path.join(NM, 'three/build/three.module.js')).href, shortCircuit: true };
    if (spec.startsWith('three/addons/')) return { url: pathToFileURL(path.join(NM, 'three/examples/jsm', spec.slice(13))).href, shortCircuit: true };
    const inJs = from.includes('/js/') || from.includes('/.oldboss/') || from.startsWith('lab:'), base = spec.split('/').pop();
    if (inJs && spec.startsWith('./')) { if (STUBS[base]) return { url: 'lab:' + base, shortCircuit: true }; if (from.includes('/.oldboss/') || from.startsWith('lab:')) return { url: pathToFileURL(path.join(JS, spec)).href, shortCircuit: true }; }
    return next(spec, ctx);
  },
  load(url, ctx, next) { if (url.startsWith('lab:')) return { format: 'module', source: STUBS[url.slice(4)], shortCircuit: true }; return next(url, ctx); },
});

// ---------------------------------------------------------------- the page
const kids5 = () => Array.from({ length: 6 }, () => new El());
class El { constructor() { this.className = ''; this.dataset = {}; this.style = { setProperty() {} }; this.children = []; this.textContent = ''; this.firstChild = { style: {} }; this.lastChild = { style: {} }; this.q = {}; this.on = {};
    const me = this; this.classList = { has: () => me.className.split(' ').filter(Boolean), contains: (c) => me.classList.has().includes(c), add: (...c) => { for (const x of c) if (!me.classList.contains(x)) me.className += ' ' + x; }, remove: (...c) => { me.className = me.classList.has().filter(x => !c.includes(x)).join(' '); }, toggle: (c, on = !me.classList.contains(c)) => { me.classList[on ? 'add' : 'remove'](c); return on; } }; }
  set innerHTML(h) { this._h = h; this.children = [...String(h).matchAll(/<button[^>]*data-(m|b)="(\w+)"[^>]*>/g)].map(x => { const e = new El(); e.dataset[x[1]] = x[2]; e.disabled = / disabled/.test(x[0]); e.children = kids5(); return e; }); } get innerHTML() { return this._h || ''; }
  querySelector(s) { return this.q[s] || (this.q[s] = new El()); } querySelectorAll(s) { return /button/.test(s) ? this.children : [new El(), new El(), new El()]; }
  addEventListener(k, f) { (this.on[k] || (this.on[k] = [])).push(f); } removeEventListener() {} appendChild(e) { this.children.push(e); return e; } remove() {} setAttribute() {}
  getContext() { return new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {}, width: 10 }), set: (t, k, v) => { t[k] = v; return true; } }); } get offsetWidth() { return 1; } }
function page() { const els = {}, store = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; }; const doc = { body: new El(), head: new El(), documentElement: new El(), hidden: false, createElement: () => new El(), getElementById: (id) => id.endsWith('-css') ? new El() : (els[id] || (els[id] = new El())), addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
  const win = new El(); win.innerWidth = 390; win.innerHeight = 844; return { doc, win, els, local: store(), session: store() }; }
globalThis.innerWidth = 390; globalThis.innerHeight = 844; globalThis.location = { search: '', href: 'http://lab/', hostname: 'lab' };
const usePage = (p) => { globalThis.document = p.doc; globalThis.window = p.win; Object.defineProperty(globalThis, 'localStorage', { value: p.local, configurable: true, writable: true }); Object.defineProperty(globalThis, 'sessionStorage', { value: p.session, configurable: true, writable: true }); };
usePage(page());

const THREE = await import('three');
const { BossFight, ARENAS } = await import('../../js/boss.js');
export const BE = await import('../../js/beboss.js');
const { okMessage, HOST_ONLY } = await import('../../js/net.js');
const { STAGES, FOODS } = await import('../../js/config.js');
export const { roomOpts } = await import('../../js/roomopts.js');
const { Item } = await import('lab:foods.js').catch(() => import(pathToFileURL(path.join(JS, 'foods.js')).href));
// a game from before BE THE BOSS: the same file as it was then (null: this checkout doesn't have the history)
export async function oldBoss() { try { const src = execFileSync('git', ['-C', HERE, 'show', '9e2076e02:js/boss.js'], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 24 }); fs.mkdirSync(OLD, { recursive: true }); fs.writeFileSync(path.join(OLD, 'boss.js'), src); return (await import(pathToFileURL(path.join(OLD, 'boss.js')).href)).BossFight; } catch (e) { return null; } finally { fs.rmSync(OLD, { recursive: true, force: true }); } }

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const realRandom = Math.random, realTimeout = globalThis.setTimeout, realPerf = globalThis.performance;
export function seed(n) { let s = n >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- the room
export class Lab {
  // names: who's in it, the host first. o.lag: seconds a message takes; o.place, o.arena; o.old: { name: BossFight class }; o.flat: { name: false } (in a headset)
  constructor(names, o = {}) { this.o = o; this.now = 100; this.q = []; this.timers = []; this.cs = []; this.lag = o.lag ?? 0.08; this.code = o.code || 'LAB1'; this.food = []; this.log = []; this.cur = null; globalThis.__LAB = this; seed(o.seed || 1);
    Object.defineProperty(globalThis, 'performance', { value: { now: () => this.now * 1000 }, configurable: true, writable: true }); globalThis.setTimeout = (f, ms = 0) => { this.timers.push({ at: this.now + ms / 1000, f, c: this.cur }); return this.timers.length; };
    for (const n of names) this.join(n); if (!o.wait) for (const c of this.cs) this.startFight(c); }
  close() { for (const c of this.cs) this.as(c, () => c.B && c.B.dispose()); globalThis.setTimeout = realTimeout; Object.defineProperty(globalThis, 'performance', { value: realPerf, configurable: true, writable: true }); Math.random = realRandom; }
  as(c, f) { const was = this.cur; this.cur = c; usePage(c.page); c.page.win.__bossArena = this.o.arena || null; c.page.win.__bossPick = c.pick || null; try { return f(); } finally { this.cur = was; } }
  join(name, o = {}) {
    const lab = this, c = { id: 'p' + (this.seq = (this.seq || 0) + 1), name, page: page(), tracked: {}, brain: null, sent: [], got: [], bans: 0, alive: true, ate: 0 }, solo = this.o.solo, first = !this.cs.length;
    const P = c.P = { flatMode: (this.o.flat || {})[name] !== false, head: new THREE.Vector3(0, 1.6, 0), fwd: new THREE.Vector3(0, 0, -1), scale: 1, hands: [], rig: new THREE.Group(), flatMove: { x: 0, z: 0 }, flatYaw: 0, flatPitch: 0, flatHolder: { held: null }, flatGrip: { visible: true }, fx: {}, knock: null, sprint: false, ghost: false, effect(k, t) { this.fx[k] = t; }, dropAll() { this.held = null; }, flatDrop() { this.held = null; }, knockDown(d, lie) { this.knock = { t: 0, lie }; }, faceToward() {}, resetHandHistory() {} };
    const net = c.net = { id: solo ? null : c.id, name, char: 'ronnie', connected: !solo, host: first, hostId: first ? (solo ? null : c.id) : null, code: this.code, players: new Map(), on: {}, rivals: [], send: (m) => lab.send(c, m) };
    const scene = { n: 0, add() { this.n++; }, remove() { this.n--; } }, near = (x, z) => true;
    const room = { placeId: this.o.place || 'pub', colliders: this.o.walls || [], blockers: [], bounds: { y1: 12 }, floorAt: () => 0, nav: { idx: () => 0, free: [1], spread: (x, z, y, n) => Array.from({ length: n }, (_, i) => ({ x: x + (i % 5 - 2) * 0.9, y: z + Math.floor(i / 5) * 0.9 })) } };
    c.g = { scene, room, physics: {}, renderer: { xr: { isPresenting: false } }, camera: { aspect: 390 / 844, fov: 70, near: 0.05, far: 200, position: new THREE.Vector3(), getWorldPosition: (v) => v.copy(P.head) }, player: P, items: { items: [], spawn: (t, p, v) => { const it = new Item(t, p, v); (c.net.host || c.own ? lab.food : lab.food).push(it); it.owner = c; return it; }, remove: (it) => { it.dead = true; } }, G: { stage: 0, eaten: 0, locoT: 0, stoutT: 0 }, crumbs: { burst() {} }, words: { show() {} }, hint: (t) => { c.hint = t; }, showBanner: (a, b) => { c.banners = [...(c.banners || []), [a, b]]; }, cast: [], net, selfBody: () => c.body || (c.body = {}),
      mp: solo ? null : { on: true, takenChars: () => new Set(lab.o.taken || []), targets: () => [...net.players.values()].map(p => ({ id: p.id, pos: p.avatar.at })) }, director: { remote: !first, bossMe: !!this.o.bossMe, end: () => { c.ended = true; if (!solo) lab.send(c, { t: 'end', lines: c.B.summary() }); } } };
    c.g.items.items = this.food; this.cs.push(c); if (!first) { net.hostId = this.host.id; }
    for (const q of this.cs) if (q !== c) { this.meet(q, c); this.meet(c, q); } return c;
  }
  meet(a, b) { const at = new THREE.Vector3(b.P.head.x, 1.6, b.P.head.z); a.net.players.set(b.id, { id: b.id, name: b.name, char: b.net.char, host: b.net.host, avatar: { at, impHidden: false, headPos: () => at.clone() } }); }
  startFight(c, K = (this.o.old || {})[c.name] || BossFight) { this.as(c, () => { if (c.net.on.end === undefined) c.net.on.end = (m) => { c.endLines = m.lines; }; c.B = new K(c.g, null); c.g.director.boss = c.B; if (this.o.mxOf) this.o.mxOf(c.B); }); return c.B; }
  get host() { return this.cs.find(c => c.net.host); }
  c(name) { return this.cs.find(c => c.name === name); }
  send(from, m) { from.sent.push(m); if (this.o.solo) return; const s = JSON.stringify(m); this.q.push({ at: this.now + this.lag, from: from.id, s }); }
  // the host's gone, or anybody else (hard: the room server says so to the others)
  leave(name) { const c = this.c(name), was = c.net.host; c.alive = false; this.cs = this.cs.filter(q => q !== c); this.q = this.q.filter(m => m.from !== c.id || m.at <= this.now); for (const q of this.cs) q.net.players.delete(c.id); c.net.connected = false;
    if (was && this.cs.length) { const n = this.cs[0]; for (const q of this.cs) { q.net.hostId = n.id; q.net.host = q === n; for (const p of q.net.players.values()) p.host = p.id === n.id; } n.g.director.remote = false; for (const k of n.g.cast) k.puppet = false; } return c; }
  deliver() { const L = this.q.filter(m => m.at <= this.now); this.q = this.q.filter(m => m.at > this.now); for (const m of L) for (const c of this.cs) { if (c.id === m.from) continue; const from = c.net.players.get(m.from); if (!from) continue; const d = JSON.parse(m.s);
      if (d.t === 'pose') { from.avatar.at.set(d.h[0], d.h[1], d.h[2]); continue; } if (d.t === 'cast') { this.castIn(c, d.l); continue; } if (!okMessage(d) || (HOST_ONLY.has(d.t) && m.from !== c.net.hostId)) { c.bans++; continue; } c.got.push(d.t); const h = c.net.on[d.t]; if (h) this.as(c, () => h(d, from)); } }
  castIn(c, l) { for (const r of l) { let k = c.g.cast.find(q => q.id === r[0] && !q.disposed); if (!k) { k = new (Object.getPrototypeOf(c.B && c.B.c || {}).constructor === Object ? Object : this.Squad)(null, null, null, r[0], [r[1], r[2], 0]); k.puppet = true; k.netRag = 0; c.g.cast.push(k); } k.pos.set(r[1], 0, r[2]); k.netRag = r[3]; } const ids = l.map(r => r[0]); c.g.cast = Object.assign(c.g.cast, {}); for (let i = c.g.cast.length - 1; i >= 0; i--) if (!ids.includes(c.g.cast[i].id)) { c.g.cast[i].disposed = true; c.g.cast.splice(i, 1); } }

  // one frame for everybody
  step(dt = 1 / 30) {
    this.now += dt; for (const t of this.timers.filter(t => t.at <= this.now)) { this.timers.splice(this.timers.indexOf(t), 1); if (!t.c || t.c.alive) t.c ? this.as(t.c, t.f) : t.f(); } this.deliver();
    for (const it of this.food) { if (it.heldBy) continue; it.prev.copy(it.pos); if (it.resting) { it.vel.set(0, 0, 0); continue; } it.vel.y -= 9.8 * dt; it.pos.addScaledVector(it.vel, dt); if (it.pos.y < it.radius) { it.pos.y = it.radius; it.vel.set(0, 0, 0); it.resting = true; it.thrownByPlayer = false; it.bossBy = null; } }
    this.beat = (this.beat || 0) + 1;
    for (const c of this.cs) { if (!c.B) continue; const P = c.P, B = c.B; this.as(c, () => {
        for (const k in P.fx) P.fx[k] = Math.max(0, P.fx[k] - dt); if (P.knock && (P.knock.t += dt) > 0.6 + P.knock.lie + 0.9) P.knock = null;
        P.fwd.set(-Math.sin(P.flatYaw + P.rig.rotation.y), 0, -Math.cos(P.flatYaw + P.rig.rotation.y));
        const before = P.rig.position.clone(); if (c.play && !B.disposed) c.play(dt, c); this.people(c, dt); B.update(dt); P.head.x += P.rig.position.x - before.x; P.head.z += P.rig.position.z - before.z; if (this.watch) this.watch(c, dt);
        for (const k of c.g.cast.slice()) if (!k.disposed && !k.puppet) k.update(dt, { head: k.mpTarget ? k.mpTarget.pos : P.head });
        if (!this.o.solo && this.beat % 2 === 0) { const h = P.poseHold ? P.poseHold.h : [P.head.x, 1.6, P.head.z]; this.q.push({ at: this.now + this.lag, from: c.id, s: JSON.stringify({ t: 'pose', h }) }); if (c.net.host && this.beat % 3 === 0) this.q.push({ at: this.now + this.lag, from: c.id, s: JSON.stringify({ t: 'cast', l: c.g.cast.filter(k => !k.disposed).map(k => [k.id, k.pos.x, k.pos.z, k.down ? 1 : 0]) }) }); } }); }
    for (let i = this.food.length - 1; i >= 0; i--) if (this.food[i].dead) this.food.splice(i, 1);
  }
  run(secs, until) { for (let t = 0; t < secs; t += 1 / 30) { this.step(); if (until && until()) return true; } return !until; }
  // a middling player: walks 2.3 m/s, legs it at 4.4, a moment to do things
  people(c, dt) {
    const P = c.P, B = c.B, be = B.be; if (!c.brain || (be && be.mine) || B.inIntro && !c.early || !B.c) return; if (P.knock || B.out > 0 || P.fx.frozen > 0 || B.over) { c.eating = 0; return; }
    const w = { B, x: P.head.x, z: P.head.z, held: P.held, drink: P.held && P.held.def.drink, hearts: B.hearts, lads: c.g.cast.filter(k => B.minionIds.includes(k.id) && !k.disposed && !k.down && !k.netRag).map(k => k.pos) }; const o = c.brain.step(dt, w), l = Math.hypot(o.mx, o.mz);
    if (l > 0.05) { const sp = o.dodge ? 4.4 : 2.34; P.rig.position.x += o.mx / l * sp * dt; P.rig.position.z += o.mz / l * sp * dt; }
    if (o.grab && !o.grab.dead) { P.held = o.grab; o.grab.dead = true; } if (o.eat && P.held) { const b = P.held.def.bulk; P.held = null; c.g.G.eaten++; c.bulk = Math.max(0, (c.bulk || 0) + b); c.g.G.stage = STAGES.filter(s => s.bulk <= c.bulk).length - 1; B.onFinished({ def: FOODS.burger }); }
    // (a lad about to get you: that's what you throw at)
    if (o.throwAt && P.held) { const it = new Item(P.held.type, new THREE.Vector3(P.head.x, 1.5, P.head.z), new THREE.Vector3(0, 1, 0)); it.setSize(1); this.food.push(it); P.held = null; const lad = c.g.cast.find(k => B.minionIds.includes(k.id) && !k.down && Math.hypot(k.pos.x - P.head.x, k.pos.z - P.head.z) < 5);
      if (lad) { it.dead = true; if (Math.random() < 0.6) { const h = this.host.g.cast.find(k => k.id === lad.id); if (h) this.as(this.host, () => h.knockOut('hit')); } return; }
      const at = o.throwAt === 'weak' ? B.weakSpot(new THREE.Vector3()) : B.drawn(B.c.rag.pos(o.throwAt, new THREE.Vector3())), e = 0.1 * Math.hypot(at.x - it.pos.x, at.z - it.pos.z); for (const k of ['x', 'y', 'z']) at[k] += (Math.random() + Math.random() - 1) * e * 2; B.aimAt(it, at, 11, true); it.thrownByPlayer = true; it.owner2 = c; }
  }
}
// (food in the air belongs to whoever threw it: the others' games don't count it)
const hits0 = BossFight.prototype.foodHits; BossFight.prototype.foodHits = function () { const L = globalThis.__LAB; if (!L) return hits0.call(this); const all = L.food, c = L.cur; this.g.items.items = all.filter(it => it.owner2 === c || it.bossBy); try { hits0.call(this); } finally { this.g.items.items = all; } };

// a middling boss: comes after whoever's nearest a crowd, presses things a bit late and not always the right one
export function bossPlay(o = {}) {
  const S = { t: 0, next: 1, look: 0 }; return (dt, c) => {
    const B = c.B, be = B.be, P = c.P; if (!be || !be.mine || B.inIntro || B.over || !B.c) return; S.t += dt; const T = B.targets(true); if (!T.length) { P.flatMove.x = P.flatMove.z = 0; return; }
    const D = (t) => Math.hypot(t.x - B.x, t.z - B.z), crowd = (t, r) => T.filter(q => Math.hypot(q.x - t.x, q.z - t.z) < r).length; if ((S.look -= dt) <= 0 || !T.some(t => t.id === S.tg)) { S.look = 2 + Math.random() * 2; S.tg = T.slice().sort((a, b) => D(a) - crowd(a, 3) * 1.5 - D(b) + crowd(b, 3) * 1.5)[0].id; S.err = (Math.random() - 0.5) * 0.3; }
    const t = T.find(q => q.id === S.tg), dx = t.x - B.x, dz = t.z - B.z, d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz) + S.err; P.flatYaw += clamp(wrap(yaw + Math.PI - P.rig.rotation.y - P.flatYaw), -3 * dt, 3 * dt);
    P.flatMove.x = 0; P.flatMove.z = d > 2.6 ? -1 : d < 1.4 ? 0.6 : 0; if (B.st === 'tired' || B.st === 'stagger') { S.next = S.t + 0.3 + Math.random() * 0.8; return; }
    if (S.t < S.next || B.st !== 'idle') return; const R = [4.4, 5.2, 6][B.ph - 1], inR = T.filter(q => D(q) < R - 0.8).length, far = T.filter(q => D(q) > 2.6 && D(q) < 10.5).length, ready = BE.MOVES.filter(m => be.ready(m)); if (!ready.length) return;
    const score = { slam: inR * 1.6, wave: far * 1.2, throw: 1.3 + Math.min(2, crowd(t, 2.5) * 0.3), charge: d > 2 && d < 11 ? 1.9 : 0.4, summon: 2.2 }; let m = ready.sort((a, b) => score[b] - score[a])[0]; if (Math.random() < (o.daft ?? 0.25)) m = ready[Math.floor(Math.random() * ready.length)]; if (score[m] < 1) { S.next = S.t + 0.3; return; } be.press(m); S.next = S.t + (o.slow ?? 0.5) * (0.6 + Math.random()); }; }
export const fighter = (o = {}) => new BE.Brain({ react: 0.5, miss: 0.22, pace: 1.35, ...o });

// how one fight goes: { won (the boss), secs, hp (left), knocks }
export function fight(n, o = {}) {
  roomOpts.bbwho = 'pick'; const solo = n === 0, names = solo ? ['ME'] : ['B', ...Array.from({ length: n }, (_, i) => 'F' + i)]; roomOpts.bbid = o.bossAt ? 'p' + (o.bossAt + 1) : 'p1';
  const set0 = BossFight.prototype.setHp; if (o.hpK) BossFight.prototype.setHp = function (mx) { set0.call(this, Math.round(mx * o.hpK)); };
  const lab = new Lab(names, { solo, bossMe: solo, seed: o.seed || 1, place: o.place || 'pub', arena: o.arena || (o.place === 'garden' ? null : 'beergarden'), ...(o.lab || {}) });
  for (const c of lab.cs) { c.brain = fighter({ pace: 1.15 + Math.random() * 0.5, ...(o.f || {}) }); c.play = bossPlay(o.b); } const h = lab.host; lab.run(420, () => h.B.over);
  const boss = lab.cs.find(c => c.B.be.mine) || h, r = { won: h.B.over === 'lose', why: h.B.result && h.B.result.why, secs: Math.round(h.B.result ? h.B.result.time : h.B.t), hp: h.B.pct, knocks: boss.B.be.knocks, outs: boss.B.be.outs, mx: h.B.mx, ph: h.B.ph }; lab.close(); BossFight.prototype.setHp = set0; return r;
}
const Sq = await import('lab:squad.js').catch(() => null); Lab.prototype.Squad = Sq && Sq.SquadMember;

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]) && process.argv[2] === 'balance') {
  const ns = (process.argv[3] || '0,1,2,3,5,8,12,19').split(',').map(Number), N = +(process.argv[4] || 20), place = process.argv[5] || 'pub', arena = process.argv[6];
  for (const n of ns) { const R = []; const t0 = Date.now(); for (let i = 0; i < N; i++) R.push(fight(n, { seed: 100 + i * 7 + n, place, arena, hpK: +(process.env.HPK || 1), bossAt: n > 1 && i % 2 ? 1 : 0 })); const av = (f) => (R.reduce((s, r) => s + f(r), 0) / N);
    console.log(`${String(n).padStart(2)} fighting (${place}${arena ? ' ' + arena : ''}): the boss won ${Math.round(av(r => r.won ? 100 : 0))}%  (${R.filter(r => r.why === 'time').length} on time)  ${Math.round(av(r => r.secs))} s  health ${R[0].mx}, ${Math.round(100 * av(r => r.hp))}% left  knocks ${av(r => r.knocks).toFixed(1)} outs ${av(r => r.outs).toFixed(1)}  [${((Date.now() - t0) / 1000).toFixed(1)} s]`); }
}
