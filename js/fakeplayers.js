// FAKE PLAYERS (developer mode): pretend mates in a real room, for testing multiplayer on your own. Each one is a real
// player as far as the room server and your game can tell: it joins over its own connection to the same room, says
// who it's playing as, readies up, and walks round the map (along real paths, so not through walls) sending where it
// is like a phone would. In the game modes it plays along:
//   - the READY card before a game: it taps I'M READY
//   - PROP HUNT: as a hider it turns into one of the map's things, finds a spot, locks in and taunts now and then (and
//     legs it when it's shot); as a seeker it wanders and takes shots, sometimes at a hider
//   - IMPOSTER: a crewmate walks to its jobs and does them; an imposter stalks someone and kills when it can; in a
//     meeting it votes (someone, or skip)
//   - BOSS FIGHT: it chips away at the boss with thrown food
//   - SEARCH AND DESTROY: it picks a gun, walks to a site (the bomb carrier plants there; defenders guard, and defuse a
//     planted bomb), picks up a dropped bomb, and shoots at enemies it can see
//   - GUN GAME (Search and Destroy's second): the gun of the step it's on, everybody a target, the bat when it's up close
//   - KICK ABOUT: the computer plays its shirt; it's had enough of a goal's replay after a couple of seconds, and skips it;
//     and as the other captain it picks its side
//   - everything else: it wanders, stops, "eats" (its hand to its mouth)
// startFakePlayers(code, n) -> { bots, set(n), stop() }. Nothing here is loaded unless developer mode asks for it.
import { RELAY } from './net.js';
import { SQUAD } from './squad.js';
import { TASKS, IMP, VENTS, FUSE } from './imposter.js';
import { newKeys, keyWith, fp, seal, open, openAny } from './impseal.js';      // (Imposter: its own key, its role sealed for it alone, 2.31.345)
import { MAPS as SD_MAPS, GUNS as SD_GUNS, GUN as SD_GUN } from './sndkit.js';
import { STEPS as GG_STEPS } from './gungame.js';

const WHO = ['lewis', 'chloe', 'ethan', 'harry', 'aidan', 'noah', 'oliver', 'dylan', 'connor', 'alfie', 'ben', 'ian', 'joe'];      // (who joins, in this order; then round again: BOT LEWIS 2)
const rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)];
const r3 = (v) => Math.round(v * 1000) / 1000, r2 = (v) => Math.round(v * 100) / 100;
const HEARD = new Set(['welcome', 'host', 'join', 'leave', 'setup', 'restart', 'rcheck', 'phRound', 'phGo', 'phFound', 'phHit', 'phEnd', 'phOver', 'imStart', 'imDead', 'imMeet', 'imRes', 'imRound', 'imWin', 'imLobby', 'imRef', 'imWho', 'imNo', 'imSabOn', 'imSabOff', 'imGone', 'imJoin',
  'sdRound', 'sdLoad', 'sdGo', 'sdKill', 'sdBomb', 'sdBots', 'sdEnd', 'sdOver', 'ggBack', 'ggList', 'bossS', 'fvR', 'fvD']);      // (what a fake acts on: FakePlayer.on, and wants() below)

class FakePlayer {
  constructor(code, i, relay, pid0) {
    const chars = Object.keys(SQUAD).filter(c => c !== 'ronnie');
    // (sessionStorage rs_fakechars = 'connor,ethan': the fakes play those, in turn: a room of chosen bodies, for tests)
    // (sessionStorage rs_fakesame = '1': every fake plays the same character as you (or 'aidan' etc.: that one), a room
    // of twelve the same, 2.31.283; rs_fakedup = '1': each picks at random, two the same allowed, like real players)
    let pick = null; try { const l = (sessionStorage.getItem('rs_fakechars') || '').split(',').filter(c => SQUAD[c]); if (l.length) pick = l[i % l.length];
      const same = sessionStorage.getItem('rs_fakesame'); if (same) { const mine = (localStorage.getItem('rs_mp_char') || '').replace(/^aidano$/, 'aidan'); pick = SQUAD[same] ? same : SQUAD[mine] && mine !== 'ronnie' ? mine : 'aidan'; }
      else if (!pick && sessionStorage.getItem('rs_fakedup') === '1') pick = chars[Math.floor(Math.random() * chars.length)]; } catch (e) {}
    // (a bot's always who its name says: BOT DYLAN is Dylan. Told to play somebody else (above), it goes by their name instead: a room
    // of ten 'all the same as you' had BOT DYLAN, BOT CHLOE and the rest, every one of them Harry)
    const own = WHO[i % WHO.length], ch = pick || (SQUAD[own] ? own : chars[i % chars.length]) || 'ethan', turn = pick ? i : Math.floor(i / WHO.length);
    this.i = i; this.char = ch; this.name = `BOT ${String((SQUAD[ch] || {}).name || ch).replace(/^(?!Aidan)(\w+) .*/, '$1').toUpperCase()}${turn ? ' ' + (turn + 1) : ''}`; this.id = null; this.hostId = null; this.poses = new Map(); this.alive = true;
    this.pos = null; this.yaw = Math.random() * 6.28; this.path = []; this.waitT = rnd(0.5, 2); this.eatT = 0; this.t0 = performance.now();
    this.keys = newKeys(); this.hk = null;      // (Imposter: its key; the host's)
    this.mode = null; this.ph = null; this.im = null; this.boss = null; this.sentAt = 0; this.last = ''; this.heard = new Map();
    this.pid = pid0 || Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');      // (the same id again after a page reload: the room knows it's the same player back)
    this.code = code; this.relay = relay; this.open();
    // (a ping every 5s, as a phone's game sends every 2s: the room takes out anyone it hasn't heard from for a minute
    // (server/worker.js SILENT_MS), and a fake sends nothing while you sit in the lobby or a level loads, so they all went
    // after a minute there. Put out anyway (a page held up longer than that): straight back in as the same player)
    this.pingT = setInterval(() => this.send({ t: 'ping', c: Math.round(performance.now()) }), 5000);
  }
  open() {
    const ws = this.ws = new WebSocket(`${this.relay}/room/${this.code}?name=${encodeURIComponent(this.name)}&pid=${this.pid}`);
    ws.onmessage = (e) => { const d = e.data; if (typeof d === 'string' && !this.wants(d)) return; let m; try { m = JSON.parse(d); } catch (er) { return; } try { this.on(m); } catch (er) { console.warn('fake player', er); } };
    ws.onopen = () => { this.send({ t: 'hi', name: this.name, char: this.char, v: window.GAME_BUILD }); setTimeout(() => this.send({ t: 'ready', r: 1 }), rnd(200, 500));      /* (straight away: they're there to be tested with, not waited for) */ };
    ws.onclose = () => { if (this.ws !== ws || this.stopped) return; this.ws = null; clearTimeout(this.backT); this.backT = setTimeout(() => { if (!this.stopped) this.open(); }, 1000 + Math.random() * 2000); };
  }
  // (nineteen of them on your phone each hear the whole room: every pose from everyone and the host's whole world 20 times a
  // second, ~3,900 messages a second between them. Only what they act on is read: the rest (the host's world, chat, sounds...)
  // is let go unread, and someone's whereabouts at most every 150ms (2.31.300))
  wants(d) {
    const k = d.indexOf('"t":"'); if (k < 0 || k > 48) return true; const e = d.indexOf('"', k + 5), t = d.slice(k + 5, e);
    if (t === 'p') { const f = d.startsWith('{"f":"') ? d.slice(6, d.indexOf('"', 6)) : ''; const now = performance.now(), at = this.heard.get(f) || 0; if (now - at < 150) return false; this.heard.set(f, now); return true; }
    return HEARD.has(t);
  }
  send(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  // hosting passed to a fake player (yours dropped out for a moment: a lift, a tunnel): it can't run the game, so the
  // room was stuck (nobody new could get in, no round could start); it hands it straight back once you're there (2.31.224)
  giveBack() { if (!this.id || this.hostId !== this.id) return; const n = (window.RS && window.RS.net) || (window.ronnieMP && window.ronnieMP.net);
    if (n && n.id && n.id !== this.id && n.connected) this.send({ t: 'giveHost', to: n.id }); }
  // IMPOSTER: its key to the room; a request sealed for the host (nobody else can tell what it asked for); its role
  sendKey(force) { const t = performance.now(); if (!force && t - (this.keyAt || -9e3) < 1500) return; this.keyAt = t; this.send({ t: 'imKey', pk: this.keys.pk }); }
  hkey() { return this.hk ? keyWith(this.keys, this.hk) : null; }
  ask(k, m) { const key = this.hkey(); if (!key) { this.sendKey(); return; } this.send({ t: 'imQ', x: seal(key, { ...m, k }, k === 'imMe' ? 900 : 160) }); }
  takeRole(r) { const im = this.im; im.role = r; im.imp = !!r.imp; im.imps = new Set((Array.isArray(r.imps) ? r.imps : []).map(String)); if (Number.isFinite(r.cd)) im.killCD = r.cd; }
  vote() { const im = this.im; if (!im || im.phase !== 'meeting' || !this.alive) return; const live = [...this.poses.keys(), this.hostId].filter(id => id && !im.dead.has(String(id)) && String(id) !== String(this.id) && !(im.imp && im.imps.has(String(id))));
    this.ask('imV', { v: Math.random() < 0.3 || !live.length ? 'skip' : pick(live) }); }
  later(ms, f) { setTimeout(() => { if (this.ws && this.ws.readyState === 1) f(); }, ms); }
  stop() { this.stopped = true; clearInterval(this.pingT); clearTimeout(this.backT); try { this.ws.close(); } catch (e) {} this.ws = null; }

  // ---------------------------------------------------------------- what the room says
  on(m) {
    const t = m.t;
    if (m.to && this.id && String(m.to) !== String(this.id)) return;      // (said to someone else)
    if (t === 'welcome') { this.id = m.id; this.hostId = m.hostId || null; this.sendKey(); return; }
    if (t === 'host') { this.hostId = m.id; this.giveBack(); return; }
    if (t === 'join') { this.send({ t: 'hi', to: m.id, name: this.name, char: this.char, v: window.GAME_BUILD }); this.send({ t: 'ready', r: 1, to: m.id }); this.giveBack(); return; }
    if (t === 'leave') { this.poses.delete(m.id); return; }
    if (t === 'p' && m.f && Array.isArray(m.h)) { this.poses.set(m.f, { x: m.h[0], z: m.h[2], at: performance.now() }); return; }
    if (t === 'setup' || t === 'restart') { this.mode = m.mode || this.mode; this.reset(); return; }
    if (t === 'rcheck' && typeof m.k === 'string') { this.later(rnd(150, 450), () => this.send({ t: 'rready', k: m.k, r: 1 })); return; }
    // KICK ABOUT: a goal's replay has come on (the host's word): seen enough of it in a moment
    if (t === 'fvR') { if (m.s && Number.isFinite(m.g)) this.later(rnd(1800, 3000), () => this.send({ t: 'fvK', to: this.hostId, g: m.g })); return; }
    // (captain of the other side: a card, after a think)
    if (t === 'fvD') { if (m.n === 1 && m.c === this.id && Array.isArray(m.b) && m.b.length) { const i = Math.floor(Math.random() * Math.min(4, m.b.length)), x = m.b[i]; this.later(rnd(700, 1500), () => this.send({ t: 'fvC', to: this.hostId, i, id: x[0] })); } return; }
    // PROP HUNT
    if (t === 'phRound' && Array.isArray(m.seek)) { this.im = null; this.boss = null; const seeker = m.seek.map(String).includes(String(this.id));
      this.ph = { role: seeker ? 'seeker' : 'hider', phase: 'hide', kind: null, locked: false, found: false, shotT: rnd(2, 4), tauntT: rnd(12, 25) };
      if (!seeker) this.later(rnd(400, 900), () => { const ph = window.RS && window.RS.director && window.RS.director.prophunt, kinds = (ph && ph.kinds) || []; if (!kinds.length || !this.ph) return; this.ph.kind = pick(kinds); this.send({ t: 'phProp', k: this.ph.kind }); });
      this.path = []; this.waitT = 0; return; }
    if (t === 'phGo' && this.ph) { this.ph.phase = 'seek'; return; }
    if ((t === 'phFound' && String(m.v) === String(this.id)) && this.ph) { this.ph.found = true; return; }
    if (t === 'phHit' && this.ph && String(m.v) === String(this.id)) { this.ph.locked = false; this.send({ t: 'phLock', on: 0 }); this.path = []; this.waitT = 0; this.run = 3; return; }      // (shot: unlock and leg it)
    if ((t === 'phEnd' || t === 'phOver') && this.ph) { this.ph.phase = 'end'; return; }
    // IMPOSTER
    if (t === 'imStart' && Array.isArray(m.list)) { const me = String(this.id); if (typeof m.hk === 'string') this.hk = m.hk;
      const role = m.r && m.r[me] ? open(keyWith(this.keys, m.hk), m.r[me]) : null;
      if (this.im && this.im.gid === m.gid && m.gid) { if (!this.im.role && role) this.takeRole(role); return; }      // (the same deal again: just our role, now the host has our key)
      if (!m.list.some(p => p && String(p.id) === me)) return;
      this.ph = null; this.boss = null; this.alive = true; this.run = 0;      // (a new game: whatever it was doing in the last one's over)
      this.im = { gid: m.gid, role: null, imp: false, tasks: ((m.tasks && m.tasks[this.id]) || []).slice(), dead: new Set(), imps: new Set(), bodies: new Map(), phase: 'play', killCD: IMP.START_CD + 6, sabCD: rnd(16, 30), sab: null, doing: null, vent: null };
      if (role) this.takeRole(role); else this.sendKey(true);
      this.path = []; this.waitT = rnd(1, 3); return; }
    if (t === 'imLobby' || t === 'imRef' || t === 'imWho') { if (typeof m.hk === 'string') { if (t === 'imWho') this.hk = null; this.hk = m.hk; }
      if (t === 'imWho' || (m.ks && typeof m.ks === 'object' && m.ks[this.id] !== fp(this.keys.pk))) this.sendKey(true);
      if (t === 'imWho' && this.im && this.im.role) this.ask('imMe', { imp: this.im.imp ? 1 : 0, imps: this.im.imp ? [...this.im.imps] : undefined, cd: this.im.imp ? Math.max(0, this.im.killCD) : undefined, done: [] });
      if (t === 'imRef' && !this.im && /^imposter/.test(this.mode || 'imposter') && performance.now() - (this.helloAt || 0) > 3000) { this.helloAt = performance.now(); this.send({ t: 'imHello' }); }      // (a game on that we're not in: in we go, 2.31.345)
      return; }
    if (t === 'imNo' && this.im) { if (m.key) this.sendKey(true); const n = Array.isArray(m.s) ? openAny(this.hkey(), m.s) : null; if (n && n.undo === 'vote' && this.im.phase === 'meeting') this.later(1200, () => this.vote()); return; }
    if (t === 'imDead' && this.im) { this.im.dead.add(String(m.v)); if (String(m.v) === String(this.id)) this.alive = false;
      const n = this.im.imp && Array.isArray(m.s) ? openAny(this.hkey(), m.s) : null, mine = !!(n && String(n.k) === String(this.id));
      if (mine) { this.im.killCD = IMP.KILL_CD; this.im.ventT = rnd(0.5, 1.5); } else { if (this.im.imp) this.im.killCD = Math.max(this.im.killCD, IMP.KILL_GAP); if (Array.isArray(m.p)) this.im.bodies.set(String(m.v), { x: m.p[0], z: m.p[1] }); }
      return; }
    if (t === 'imGone' && this.im) { this.im.dead.add(String(m.id)); return; }
    if (t === 'imSabOn' && this.im) { this.im.sab = m.k; this.im.fixT = rnd(0.5, 2); return; }
    if (t === 'imSabOff' && this.im) { this.im.sab = null; this.im.sabCD = IMP.SAB_CD + rnd(0, 10); return; }
    if (t === 'imMeet' && this.im) { this.im.phase = 'meeting'; this.path = []; this.im.bodies.clear(); this.im.sab = null; this.im.vent = null;
      if (this.alive) this.later((Number(m.talk) || 0) * 1000 + rnd(700, 1300), () => this.vote()); return; }      // (once the vote opens: the meeting's over as soon as everyone's voted)
    if ((t === 'imRes' || t === 'imRound') && this.im) { this.im.phase = 'play'; this.im.killCD = Math.max(this.im.killCD, IMP.KILL_CD); return; }
    if (t === 'imWin' && this.im) { this.im.phase = 'over'; return; }
    // SEARCH AND DESTROY
    if (t === 'sdRound' && Array.isArray(m.list)) { const me = String(this.id), e = m.list.find(x => Array.isArray(x) && String(x[0]) === me); this.ph = null; this.im = null; this.boss = null;
      if (!e) { this.sd = null; return; } if (e[3] !== 'R' && e[3] !== 'B') { this.ggIn(m.list, m.ld, m.sp, 'buy'); return; }
      const team = e[3]; this.sd = { team, att: team === m.att, alive: true, phase: 'buy', car: String(m.car) === me, teams: Object.fromEntries(m.list.filter(Array.isArray).map(x => [String(x[0]), x[3]])), dead: new Set(), bots: {}, bomb: null, site: Math.random() < 0.5 ? 'A' : 'B', shotT: rnd(0.6, 1.4), actT: 0, gun: SD_GUNS.find(g => g.id === 'ketchup') || SD_GUNS[0] };
      // (the shop: whatever it kept from last round, or a gun it can afford with its dinner money)
      const ld = m.ld && Array.isArray(m.ld[me]) ? m.ld[me] : null, cash = m.cash && Number.isFinite(m.cash[me]) ? m.cash[me] : 0, kept = ld && SD_GUNS.find(g => g.id === ld[0]);
      const can = SD_GUNS.filter(g => g.slot === 'P' && g.cost <= cash), want = kept || (can.length ? pick(can) : null); if (want) this.sd.gun = want; this.sd.buy = want && !kept ? want.id : null;
      const sp = m.sp && m.sp[this.id]; if (Array.isArray(sp) && Number.isFinite(sp[0])) { this.pos = { x: sp[0], z: sp[1] }; this.yaw = sp[2] || 0; }
      this.path = []; this.waitT = 0; this.later(rnd(300, 1200), () => { if (!this.sd) return; if (this.sd.buy) this.send({ t: 'sdBuy', g: this.sd.buy }); this.later(rnd(150, 400), () => this.sd && this.send({ t: 'sdGun', g: this.sd.gun.id })); }); return; }
    if (t === 'sdLoad' && this.sd && String(m.id) === String(this.id)) { const g = SD_GUNS.find(x => x.id === m.p) || SD_GUNS.find(x => x.id === m.s); if (g) this.sd.gun = g; return; }
    if (t === 'sdGo' && this.sd) { this.sd.phase = 'live'; return; }
    if (t === 'ggList' && Array.isArray(m.l)) { this.ggIn(m.l, m.ld, m.sp, 'live'); return; }
    if (t === 'ggBack' && this.sd) { const me = String(m.id) === String(this.id); this.sd.dead.delete(String(m.id)); if (me && Array.isArray(m.p) && m.p.every(Number.isFinite)) { this.sd.alive = true; this.pos = { x: m.p[0], z: m.p[1] }; this.yaw = m.p[2] || 0; this.path = []; this.send({ t: 'sdGun', g: this.sd.gun.id }); } return; }
    if (t === 'sdKill' && this.sd && this.sd.gg && Array.isArray(m.sk)) { const n = String(m.by) === String(this.id) ? m.sk[0] : String(m.v) === String(this.id) ? m.sk[1] : null; if (n !== null) this.ggStep(n); }
    if (t === 'sdKill' && this.sd) { this.sd.dead.add(String(m.v)); if (String(m.v) === String(this.id)) { this.sd.alive = false; this.sd.actT = 0; this.path = []; } return; }
    if (t === 'sdBomb' && this.sd) { this.sd.bomb = m; this.sd.car = m.st === 'carried' && String(m.id) === String(this.id); if (m.st === 'planted' && m.s) this.sd.site = m.s; return; }
    if (t === 'sdBots' && this.sd && Array.isArray(m.b)) { for (const e of m.b) if (Array.isArray(e)) this.sd.bots[String(e[0])] = { x: e[1], z: e[2] }; return; }
    if ((t === 'sdEnd' || t === 'sdOver') && this.sd) { this.sd.phase = 'end'; return; }
    // BOSS FIGHT
    if (t === 'bossS') { if (this.ph || this.im) { this.ph = null; this.im = null; } this.boss = { hp: m.hp, st: m.st, x: m.x, z: m.z, at: performance.now() }; return; }
  }
  reset() { this.sd = null; this.ph = null; this.im = null; this.boss = null; this.alive = true; this.run = 0; this.path = []; this.waitT = rnd(0.5, 2); this.pos = null; }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    if (!this.ws || this.ws.readyState !== 1 || !this.id) return;
    const RS = window.RS, room = RS && RS.room, nav = room && room.nav; if (!nav) return;
    const host = this.hostId && this.poses.get(this.hostId);
    // start somewhere near the host (or anywhere free)
    if (!this.pos || !Number.isFinite(this.pos.x)) { const near = host || { x: 0, z: 0 }; const k = this.freeNear(nav, near.x, near.z, 4); if (k < 0) return; const c = nav.center(k); this.pos = { x: c.x, z: c.y }; }
    const ph = this.ph, im = this.im;
    // what it's doing
    if (this.sd) this.sdPlay(nav, dt);
    else if (ph && ph.found) { this.wander(nav, dt, host, 10); }      // (a found hider: a ghost, mooching about)
    else if (ph && ph.role === 'hider') {
      if (!ph.locked && ph.kind && (ph.phase === 'hide' || this.run > 0)) { if (!this.path.length && (this.run || 0) <= 0) { this.lockHere(); } else this.walk(nav, dt, 2.2); if (!this.path.length && this.run > 0) this.goto(nav, this.pos.x + rnd(-6, 6), this.pos.z + rnd(-6, 6)); this.run -= dt; }
      if ((ph.tauntT -= dt) <= 0 && ph.phase === 'seek') { ph.tauntT = rnd(14, 30); this.send({ t: 'phTaunt', i: Math.floor(Math.random() * 8) }); }
    } else if (ph && ph.role === 'seeker') {
      if (ph.phase === 'seek') { this.wander(nav, dt, null, 14); if ((ph.shotT -= dt) <= 0) { ph.shotT = rnd(1.6, 3.5); this.shoot(); } }
    } else if (im && im.phase === 'play') {
      if (!this.alive) this.wander(nav, dt, null, 12);
      else if (this.imExtras(nav, dt)) { /* reporting, fixing, venting */ }
      else if (im.imp) this.stalk(nav, dt);
      else this.doJobs(nav, dt);
    } else if (im && im.phase === 'meeting') { /* sat at the table */ }
    else { this.wander(nav, dt, host, 9); if (this.boss && this.boss.hp > 0 && Math.random() < dt / 4) this.send({ t: 'bossHit', d: Math.round(rnd(12, 30)), w: Math.random() < 0.15 ? 1 : 0, p: [r2(this.boss.x || 0), 2.5, r2(this.boss.z || 0)] }); }
    if (im && im.killCD > 0) im.killCD -= dt;
    this.pose(dt, RS);
  }
  // GUN GAME: who's in it and what everybody's on (everybody's a side of their own)
  ggIn(list, ld, sp, phase) {
    const me = String(this.id), L = list.filter(Array.isArray).map(x => String(x[0])), was = this.sd && this.sd.gg ? this.sd : null; if (!L.includes(me)) return; const at = !was && sp && sp[me];
    this.sd = was || { gg: true, team: me, alive: true, phase, dead: new Set(), bots: {}, bomb: null, shotT: rnd(0.8, 1.6), actT: 0, gun: SD_GUN[GG_STEPS[0]] }; this.sd.teams = Object.fromEntries(L.map(x => [x, x])); this.ggStep(ld && ld[me]);
    if (Array.isArray(at) && Number.isFinite(at[0])) { this.pos = { x: at[0], z: at[1] }; this.yaw = at[2] || 0; this.path = []; } }
  ggStep(n) { const g = SD_GUN[GG_STEPS[n]]; if (!g || !this.sd || this.sd.gun === g) return; this.sd.gun = g; this.sd.shotT = 1; this.send({ t: 'sdGun', g: g.id }); }
  ggPlay(nav, dt) {
    const sd = this.sd, M = SD_MAPS[(window.RS && window.RS.room && window.RS.room.placeId) || 'pub'] || SD_MAPS.pub, tg = this.sdTarget(), d = tg ? Math.hypot(tg.x - this.pos.x, tg.z - this.pos.z) : 99;
    if (tg) this.yaw = Math.atan2(-(tg.x - this.pos.x), -(tg.z - this.pos.z));
    if ((sd.shotT -= dt) <= 0 && tg) { const g = sd.gun, bat = d < 1.9, b = [r2(tg.x), 1.2, r2(tg.z)]; sd.shotT = bat ? 1 : rnd(0.5, 1.2) * (g.rate > 0.5 ? 2 : 1);
      if (bat) { this.send({ t: 'sdAct', k: 'swing', on: 1 }); this.send({ t: 'sdHit', to: this.hostId || undefined, v: tg.id, d: SD_GUN.bat.dmg, hs: 0, z: 0, g: 'bat', p: b }); return; }
      if (g.id !== 'bat') { this.send({ t: 'sdShot', a: [r2(this.pos.x), 1.4, r2(this.pos.z)], b, g: g.i ?? SD_GUNS.indexOf(g), n: 1 }); if (Math.random() < 0.4) this.send({ t: 'sdHit', to: this.hostId || undefined, v: tg.id, d: Math.round(g.dmg * Math.min(2, g.pellets) * 0.8), hs: 0, g: g.id, p: b }); return; } }
    if (tg && sd.gun.id === 'bat') { if (!this.path.length || (this.ggT = (this.ggT || 0) - dt) <= 0) { this.ggT = 0.8; this.goto(nav, tg.x, tg.z); } } else if (!this.path.length) { const S = pick([M.A, M.B, M.att, M.def]), k = this.freeNear(nav, S[0], S[1], 4); if (k >= 0) { const p = nav.center(k); this.goto(nav, p.x, p.y); } }
    this.walk(nav, dt, 2.2);
  }
  // SEARCH AND DESTROY: plant, defuse, pick the bomb up, guard a site, shoot whoever it can see
  sdPlay(nav, dt) {
    const sd = this.sd, M = SD_MAPS[(window.RS && window.RS.room && window.RS.room.placeId) || 'pub'] || SD_MAPS.pub; if (!sd.alive || sd.phase !== 'live') return; if (sd.gg) return this.ggPlay(nav, dt);
    if (sd.actT > 0) { sd.actT -= dt; if (sd.actT <= 0) { this.send(sd.acting === 'plant' ? { t: 'sdPlant', s: sd.site, p: [r2(this.pos.x), r2(this.pos.z)] } : { t: 'sdDefuse' }); sd.acting = null; } return; }
    if ((sd.shotT -= dt) <= 0) { sd.shotT = rnd(0.45, 1.1) * (sd.gun.rate > 0.5 ? 2 : 1); const tg = this.sdTarget(); if (tg) { const a = [r2(this.pos.x), 1.4, r2(this.pos.z)], b = [r2(tg.x), 1.2, r2(tg.z)];
      this.yaw = Math.atan2(-(tg.x - this.pos.x), -(tg.z - this.pos.z)); this.send({ t: 'sdShot', a, b, g: SD_GUNS.indexOf(sd.gun), n: 1 }); if (Math.random() < 0.55) this.send({ t: 'sdHit', to: this.hostId || undefined, v: tg.id, d: Math.round(sd.gun.dmg * Math.min(2, sd.gun.pellets) * 0.8), hs: 0, p: b }); return; } }
    const b = sd.bomb, d2 = (p) => Math.hypot(p[0] - this.pos.x, p[1] - this.pos.z); let goal = null;
    if (sd.att) { if (sd.car) { const S = M[sd.site]; goal = S; if (d2(S) < S[2] * 0.6) { sd.actT = 3.6; sd.acting = 'plant'; this.path = []; this.send({ t: 'sdAct', k: 'plant', on: 1 }); return; } }
      else if (b && b.st === 'dropped' && Array.isArray(b.p)) { goal = b.p; if (d2(b.p) < 1.2) this.send({ t: 'sdTake', i: -1 }); }
      else if (b && b.st === 'planted' && Array.isArray(b.p)) goal = [b.p[0] + 2, b.p[1] + 1];
      else { const S = M[sd.site]; goal = [S[0] + (this.i % 3 - 1) * 2, S[1] + 1.5]; } }
    else if (b && b.st === 'planted' && Array.isArray(b.p)) { goal = b.p; if (d2(b.p) < 1.0) { sd.actT = 6.9; sd.acting = 'defuse'; this.path = []; this.send({ t: 'sdAct', k: 'defuse', on: 1 }); return; } }
    else { const S = M[this.i % 2 ? 'A' : 'B']; goal = [S[0] + (this.i % 3 - 1) * 1.6, S[1] - 1.2]; }
    if (!goal) return; if (d2(goal) < 0.8) { this.path = []; return; }
    if (!this.path.length || !this.sdGoal || Math.hypot(this.sdGoal[0] - goal[0], this.sdGoal[1] - goal[1]) > 1) { this.sdGoal = [goal[0], goal[1]]; this.goto(nav, goal[0], goal[1]); }
    this.walk(nav, dt, 2.2);
  }
  sdTarget() {
    const sd = this.sd, me = this.pos, snd = window.RS && window.RS.director && window.RS.director.snd, out = [];
    for (const [id, p] of this.poses) if (sd.teams[String(id)] && sd.teams[String(id)] !== sd.team && !sd.dead.has(String(id))) out.push({ id: String(id), x: p.x, z: p.z });
    for (const id in sd.bots) if (sd.teams[id] && sd.teams[id] !== sd.team && !sd.dead.has(id)) out.push({ id, x: sd.bots[id].x, z: sd.bots[id].z });
    let best = null, bd = 20; for (const o of out) { const d = Math.hypot(o.x - me.x, o.z - me.z); if (d >= bd) continue;
      if (snd && snd.canSee && window.RS.THREE) { const T = window.RS.THREE; if (!snd.canSee(new T.Vector3(me.x, 1.5, me.z), new T.Vector3(o.x, 1.4, o.z))) continue; } best = o; bd = d; }
    return best;
  }
  freeNear(nav, x, z, r) { for (let k = 0; k < 40; k++) { const q = nav.idx(x + rnd(-r, r), z + rnd(-r, r)); if (q >= 0 && nav.free[q]) return q; } return nav.nearestFree(x, z); }
  goto(nav, x, z) { const p = nav.path(this.pos.x, this.pos.z, x, z); this.path = p ? p.map(v => ({ x: v.x, z: v.y })) : []; }
  walk(nav, dt, speed = 1.35) {
    if (!this.path.length) return false; const w = this.path[0], dx = w.x - this.pos.x, dz = w.z - this.pos.z, d = Math.hypot(dx, dz), step = speed * dt;
    if (d <= step) { this.pos.x = w.x; this.pos.z = w.z; this.path.shift(); } else { this.pos.x += dx / d * step; this.pos.z += dz / d * step; }
    if (d > 0.01) { const want = Math.atan2(-dx, -dz); let dy = want - this.yaw; while (dy > Math.PI) dy -= 6.283; while (dy < -Math.PI) dy += 6.283; this.yaw += dy * Math.min(1, dt * 6); }
    return true;
  }
  wander(nav, dt, near, r) {
    if (this.walk(nav, dt)) return;
    if ((this.waitT -= dt) > 0) { this.eatT = Math.max(0, this.eatT - dt); return; }
    this.waitT = rnd(1.5, 4); if (Math.random() < 0.3) this.eatT = 1.2;      // (stood still a moment, sometimes with a bite to eat)
    const c = near || this.pos, k = this.freeNear(nav, c.x, c.z, r); if (k >= 0) { const p = nav.center(k); this.goto(nav, p.x, p.y); }
  }
  lockHere() { const ph = this.ph; if (!ph || ph.locked) return; ph.locked = true; this.send({ t: 'phLock', on: 1, p: [r2(this.pos.x), r2(this.pos.z)], y: r2(this.yaw) }); }
  shoot() {
    const ph = window.RS && window.RS.director && window.RS.director.prophunt; if (!ph) return; const me = this.pos, a = [r2(me.x), 1.45, r2(me.z)];
    // a hider within range, sometimes: a shot at them; otherwise at something nearby
    const hiders = [...ph.props.entries()].filter(([id, pr]) => pr && !pr.gone && String(id) !== String(this.id) && Math.hypot(pr.pos.x - me.x, pr.pos.z - me.z) < 14);
    if (hiders.length && Math.random() < 0.45) { const [id, pr] = pick(hiders), b = [r2(pr.pos.x), r2(pr.pos.y + 0.4), r2(pr.pos.z)];
      this.send({ t: 'phShot', a, b, h: 1 }); this.send({ t: 'phChk', v: 'h:' + id, p: b }); this.yaw = Math.atan2(-(b[0] - me.x), -(b[2] - me.z)); return; }
    const ang = this.yaw + rnd(-0.6, 0.6), d = rnd(3, 9); this.send({ t: 'phShot', a, b: [r2(me.x - Math.sin(ang) * d), 0.6, r2(me.z - Math.cos(ang) * d)], h: 0 });
  }
  // the rest of Imposter (2.31.345): a body it walks past gets reported; the crew go and fix the lights; an imposter turns
  // them off now and then, and drops down a trapdoor after a kill and comes up at the next one
  imExtras(nav, dt) {
    const im = this.im, near = (x, z, r) => Math.hypot(x - this.pos.x, z - this.pos.z) < r;
    for (const [id, b] of im.bodies) if (near(b.x, b.z, IMP.REPORT_R - 0.4) && String(id) !== String(this.id)) { if ((im.repT = (im.repT ?? rnd(0.4, 1.2)) - dt) <= 0) { im.repT = 2; this.ask('imM', { body: id }); } return true; }
    if (im.vent) { if ((im.vent.t -= dt) <= 0) { const v = VENTS[(VENTS.indexOf(im.vent.v) + 1) % VENTS.length]; this.pos = { x: v.at[0], z: v.at[1] }; this.send({ t: 'imVent', in: 0 }); im.vent = null; this.path = []; this.waitT = rnd(1, 2); } return true; }
    if (im.imp && im.ventT > 0 && (im.ventT -= dt) <= 0) { const v = VENTS.slice().sort((a, b) => Math.hypot(a.at[0] - this.pos.x, a.at[1] - this.pos.z) - Math.hypot(b.at[0] - this.pos.x, b.at[1] - this.pos.z))[0];
      if (v && near(v.at[0], v.at[1], 12)) { im.ventGo = v; this.goto(nav, v.at[0], v.at[1]); } }
    if (im.ventGo) { const v = im.ventGo; if (near(v.at[0], v.at[1], 0.9)) { im.ventGo = null; this.path = []; this.send({ t: 'imVent', in: 1 }); im.vent = { v, t: rnd(1.5, 3) }; return true; } if (!this.walk(nav, dt, 2)) { if (!this.path.length) im.ventGo = null; } return true; }
    if (im.imp && !im.sab && (im.sabCD -= dt) <= 0) { im.sabCD = IMP.SAB_CD + rnd(5, 20); this.ask('imS', { k: 'lights' }); }
    if (!im.imp && im.sab === 'lights' && (im.fixT -= dt) <= 0) { const [x, z] = FUSE.at; if (near(x, z, 1.3)) { if ((im.fixAt || 0) < performance.now() - 2500) { im.fixAt = performance.now(); this.ask('imF', { k: 'lights' }); } return true; }
      if (!this.path.length || (this.reT = (this.reT || 0) - dt) <= 0) { this.reT = 1.5; this.goto(nav, x, z); } this.walk(nav, dt, 2); return true; }
    return false;
  }
  doJobs(nav, dt) {
    const im = this.im; if (this.walk(nav, dt, 1.8)) return;
    if (im.doing) { if ((im.doT -= dt) <= 0) { this.ask('imT', { task: im.doing }); im.tasks = im.tasks.filter(x => x !== im.doing); im.doing = null; this.waitT = rnd(0.5, 2); } else this.eatT = 0.4; return; }
    if ((this.waitT -= dt) > 0) return;
    const id = im.tasks[0]; if (!id) { this.wander(nav, dt, null, 10); return; }
    const T = TASKS.find(x => x.id === id); if (!T || !T.at) { im.tasks.shift(); return; }
    if (Math.hypot(T.at[0] - this.pos.x, T.at[1] - this.pos.z) < 1.2) { im.doing = id; im.doT = rnd(3, 6); return; }
    this.goto(nav, T.at[0], T.at[1]); if (!this.path.length) im.tasks.push(im.tasks.shift());      // (can't get there: try the next one)
  }
  stalk(nav, dt) {
    const im = this.im, me = String(this.id);
    const prey = [...this.poses.entries()].filter(([id, p]) => !im.dead.has(String(id)) && !im.imps.has(String(id)) && String(id) !== me && performance.now() - p.at < 3000).map(([id, p]) => ({ id, ...p }))
      .sort((a, b) => Math.hypot(a.x - this.pos.x, a.z - this.pos.z) - Math.hypot(b.x - this.pos.x, b.z - this.pos.z))[0];
    if (!prey || im.killCD > 4) { this.wander(nav, dt, null, 12); return; }
    const d = Math.hypot(prey.x - this.pos.x, prey.z - this.pos.z);
    if (d < IMP.KILL_R && im.killCD <= 0) { this.ask('imK', { v: prey.id }); im.killCD = IMP.KILL_CD; this.path = []; this.waitT = rnd(1, 2); return; }
    if (!this.path.length || (this.reT = (this.reT || 0) - dt) <= 0) { this.reT = 1; this.goto(nav, prey.x, prey.z); }
    this.walk(nav, dt, 1.6);
  }
  // where it is, like the game sends it: head, which way it's looking, both hands (a bite: the right hand at its mouth)
  pose(dt, RS) {
    const y0 = (RS.floorAt ? RS.floorAt(this.pos.x, this.pos.z) : (RS.room && RS.room.floorAt ? RS.room.floorAt(this.pos.x, this.pos.z) : 0)) || 0;
    const yaw = this.yaw, qy = Math.sin(yaw / 2), qw = Math.cos(yaw / 2), fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const k = this.eatT > 0 ? Math.sin(Math.min(1, (1.2 - this.eatT) / 1.2) * Math.PI) : 0; if (this.eatT > 0) this.eatT = Math.max(0, this.eatT - dt);
    const hx = this.pos.x, hz = this.pos.z, hy = y0 + 1.62;
    const m = { t: 'p', c: this.char, h: [r3(hx), r3(hy), r3(hz)], q: [0, r2(qy), 0, r2(qw)], l: [r3(hx - rx * 0.2 + fx * 0.25), r3(y0 + 1.0), r3(hz - rz * 0.2 + fz * 0.25)],
      rh: [r3(hx + fx * (0.4 - 0.25 * k) + rx * (0.18 - 0.1 * k)), r3(hy - 0.21 + 0.13 * k), r3(hz + fz * (0.4 - 0.25 * k) + rz * (0.18 - 0.1 * k))], s: 1, st: 0, flat: 1 };
    const key = m.h.join() + m.q.join() + m.rh.join(), now = performance.now();
    if ((key !== this.last && now - this.sentAt > 66) || now - this.sentAt > 1000) { this.last = key; this.sentAt = now; m.ts = Math.round(now - this.t0 + 1e6); this.send(m); }
  }
}

export function startFakePlayers(code, n, relay = RELAY, pids = []) {
  const bots = []; let raf = 0, last = performance.now();
  const tick = () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; for (const b of bots) { try { b.update(dt); } catch (e) { if (!b.warned) { b.warned = true; console.warn('fake player', e); } } } raf = requestAnimationFrame(tick); };      // (one fake player tripping up never stops the rest, or the game)
  const ctl = {
    bots, code,
    set(k) { k = Math.max(0, Math.min(19, k | 0)); while (bots.length > k) bots.pop().stop(); while (bots.length < k) bots.push(new FakePlayer(code, bots.length, relay, pids[bots.length])); return bots.length; },
    pids() { return bots.map(b => b.pid); },
    stop() { cancelAnimationFrame(raf); clearInterval(ctl.bg); while (bots.length) bots.pop().stop(); },
  };
  ctl.set(n); raf = requestAnimationFrame(tick);
  ctl.bg = setInterval(() => { if (document.hidden) { const now = performance.now(), dt = Math.min(0.5, (now - last) / 1000); last = now; for (const b of bots) { try { b.update(dt); } catch (e) {} } } }, 250);      // (keeps going in a background tab)
  return ctl;
}
