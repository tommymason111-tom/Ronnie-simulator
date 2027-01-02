// MULTIPLAYER, steps 2 and 3: one shared game.
// The HOST's game is the real one: it runs the squad, the punters, the food and the game mode. About ten times a
// second it sends everyone where every person's body is and where every bit of food is. Everyone else's game shows
// exactly that (their own copies of the squad are puppets) and sends back what they do: what they're holding,
// what they throw, what they eat, who they punch, the shop displays they reach for.
// The squad attacks ONE player at a time, picked at random each time (so you can be picked twice in a row), and
// everyone gets told who's going for who. Whoever you picked to play as is left out of the squad, and everyone
// sees you as them.
import { record as rival } from './rivals.js';
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { FOODS } from './config.js';
import { SquadMember, SQUAD } from './squad.js';
import { isIn, bring, inSight, aFew } from './latecomers.js';
import { Character, KO_IMPULSE, TALK_RANGE } from './character.js';
import { fallSend, fallSent } from './falls.js';      // (how somebody goes down, the same on every phone)
import { sfx } from './audio.js';
import { emoteInfo } from './emotes.js';
import { voiceLine } from './voices.js';
import { toYou } from './youname.js';
import { track } from './awards.js';
import { roomNum } from './roomopts.js';
import { juice } from './juice.js';
import { NEW_ON } from './newitems.js';
import { handsKey } from './bodies.js';
import { holdItem, holdsPost, foodHolds } from './grips.js';      // (what other players hold, in their bodies' hands)

const TYPES = Object.keys(FOODS);
const PLAIN = { lager: 'pint', crushed: 'can' };      // (the new item models' own things, js/newitems.js: what somebody without them switched on sees instead)
const SNAP_HZ = 20;             // (the host's word on everything, 20 times a second: only what's changed, the whole lot once a second)
const q3 = (v) => Math.round(v * 1000) / 1000, q2 = (v) => Math.round(v * 100) / 100;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const EATING = { level: true };      // (what's in their hand is food first: kept level, icing up, js/grips.js EATEN)

// (speech, knock-outs and hits on the host's people go over the network: put on Character once, out here so they hold no
// game (made in the constructor they kept the first game alive for ever), talking to whichever game is on: MPSync.cur)
function charHooks() {
  if (!Character.prototype.__mpSay) { const draw0 = Character.prototype.drawBubble; Character.prototype.__mpSay = true;
    Character.prototype.drawBubble = function (text) { draw0.call(this, text); const self = MPSync.cur; if (self && self.on && self.host && !this.netDriven && !this.mpPuppet) self.net.send({ t: 'say', id: this.id, text: this.lineRaw ?? text }); }; }
  // hitting one of the host's people on a joining player's game: tell the host, who knocks them over for real
  // (and the next snapshot shows everyone the ragdoll); the WALLOP / SLAP still shows straight away here
  if (!Character.prototype.__mpKo) { Character.prototype.__mpKo = true; const ko0 = Character.prototype.knockOut;
    Character.prototype.knockOut = function (line) { const r = ko0.call(this, line); const self = MPSync.cur; if (self && self.on && self.host && !this.mpPuppet && this.headPos) self.sfxOut('boing', this.headPos(new THREE.Vector3()), 1); return r; }; }
  if (!Character.prototype.__mpHit) { Character.prototype.__mpHit = true;
    const hit0 = Character.prototype.hitBy, slap0 = Character.prototype.slap;
    const fwd = (c, kind, part, point, v, veg) => { const self = MPSync.cur; if (self) self.net.send({ t: 'hitc', id: c.id, kind, part: part.name, p: [q3(point.x), q3(point.y), q3(point.z)], v: [q2(v.x), q2(v.y), q2(v.z)], veg: veg ? 1 : 0 }); };
    Character.prototype.hitBy = function (part, point, impulse, isVeg = false) {
      const self = MPSync.cur; if (!this.netDriven || !self || !self.on || self.host) { this.mpHitAt = performance.now(); return hit0.call(this, part, point, impulse, isVeg); }
      if (this.attackImmune) return 'whiff';      // (attacking someone: the host's snapshot says so, and the host would refuse it anyway)
      fwd(this, 'hit', part, point, impulse, isVeg);
      return this.netRag === 1 ? 'wobble' : impulse.length() >= KO_IMPULSE * (this.koMul || 1) ? 'ko' : 'wobble'; };
    Character.prototype.slap = function (part, point, handVel) {
      const self = MPSync.cur; if (!this.netDriven || !self || !self.on || self.host) return slap0.call(this, part, point, handVel);
      if ((this.slapCool || 0) > 0) return null; this.slapCool = 0.35; setTimeout(() => { this.slapCool = 0; }, 350);
      if (this.attackImmune) return 'whiff';
      fwd(this, 'slap', part, point, handVel);
      return this.netRag !== 1 && handVel.length() > 3.2 * (this.koMul || 1) ? 'ko' : 'slap'; };
  }
}

export class MPSync {
  constructor(o) {
    Object.assign(this, o);            // { net, scene, room, physics, player, items, cast, director, words, fx, G, tommy }
    this.seq = 0; this.byNid = new Map(); this.dead = new Map(); this.snapT = 0; this.fullT = 0; this.dirT = 0;
    this.sentDefs = new Set(); this.remoteHolds = new Map(); this.lastSay = new Map();
    this.charSnap = new Map(); this.punchCool = 0; this.rgrabs = new Map(); this.lastChar = new Map(); this.snapN = 0; this.owned = new Map();
    // VR on a joining player's game: grabbing one of the host's people sends it to the host
    if (this.player) this.player.remoteGrab = (h, who, part, ph) => this.sendGrab(h, who, part, ph);
    const net = this.net;
    for (const k of ['snap', 'def', 'say', 'dir', 'hold', 'throw', 'bite', 'gone', 'wake', 'woke', 'stun', 'announce', 'atknext', 'coming', 'hitby', 'punch', 'end', 'hitc', 'emote', 'swing', 'sfx', 'rgrab', 'chat', 'char', 'own', 'rel', 'bag'])
      net.on[k] = (m, p) => this['on_' + k] && this['on_' + k](m, p);
  }
  get host() { return this.net.host; }
  get on() { return this.net.connected && this.net.players.size > 0; }

  // ------------------------------------------------------------------ setting up
  start() {
    const { items, director, room } = this;
    // every item the host makes gets a number everyone can refer to it by
    const spawn0 = items.spawn.bind(items);
    // (not a copy of the host's food being made here (on_snap): numbered from our own count too, it was listed under that number
    // as well, and when the host's food with that number came along it took this one over: half the food missing on a guest's
    // game (the Supermarket Sweep's shelves), the rest jumping between two places)
    items.spawn = (...a) => { const it = spawn0(...a); if (!it.netMirror && !this.mirroring) { it.nid = ++this.seq; this.byNid.set(it.nid, it); } return it; };
    const remove0 = items.remove.bind(items);
    items.remove = (it) => { if (it.nid) { this.byNid.delete(it.nid); if (!this.host && this.on && !it.dropNoTell) { this.net.send({ t: 'gone', nid: it.nid }); this.dead.set(it.nid, performance.now()); } } remove0(it); };
    // the shop displays / chairs / bottles: reaching for one on a joining player's game asks the host for it
    const D = room.dormant;
    if (D) { const wake0 = D.wake.bind(D);
      D.wake = (its, e) => { const i = D.entries.indexOf(e);
        if (this.on && !this.host && e.own && !this.hostNew) return null;      // (a full pint only the new item models have, and the host hasn't got them: it stays on its table)
        if (this.on && !this.host) { e.woken = true; for (const im of e.group.meshes) { im.setMatrixAt(e.index, new THREE.Matrix4().makeScale(0, 0, 0)); im.instanceMatrix.needsUpdate = true; } this.net.send({ t: 'wake', i }); return null; }
        const it = wake0(its, e); if (this.on) this.net.send({ t: 'woke', i }); return it; }; }
    // speech: a host's character speaking tells everyone what they said
    MPSync.cur = this;      // (the game on now: the hooks below are put on once, and always talk to the current one, never hold an old game)
    charHooks();
    director.mp = this;
  }
  // emotes: everyone sees your character do it (you get a little "you did it" here)
  emote(id) {
    if (!this.net.connected) return; const e = emoteInfo(id); if (!e) return;      // (default emotes and every character's own)
    if (this.emoteGate && !this.emoteGate()) return;      // (PROP HUNT: a hider's a keg, kegs don't dance)
    const cool = (this.emoteCool || 0) - performance.now(); clearTimeout(this.emoteNext); if (cool > 0) { this.emoteNext = setTimeout(() => this.emote(id), cool + 5); return; } this.emoteCool = performance.now() + 600;      // (two quick taps: the second one's done as soon as it can be, never lost)
    this.net.send({ t: 'emote', e: id });
    if (this.selfBody && this.selfBody()) this.selfBody().doEmote(id);
    const P = this.player; this.words.show(e.icon + ' ' + e.name, P.head.clone().addScaledVector(P.fwd, 1.1).add({ x: 0, y: -0.1, z: 0 }), '#ff4fa3', 0.1, 1.6);
  }
  on_emote(m, p) { if (m.x) { const E = p && p.avatar && p.avatar.emote; if (E && E.active) E.stop(); return; }      // (they walked off mid-emote: it stops)
    const e = emoteInfo(m.e); if (!e || !p || !p.avatar || p.avatar.impHidden) return;      // (someone who isn't there: hidden in a game mode)
    if (p.avatar.doEmote) p.avatar.doEmote(m.e); else this.words.show(e.icon, p.avatar.headPos().add({ x: 0, y: 0.45, z: 0 }), '#f0b440', 0.3, e.dur); }
  // someone's switched character mid-game: their old body goes, the new one turns up with their next move
  setChar(c) { if (!this.net.connected) return; this.net.char = c; this.net.send({ t: 'char', c }); }
  on_char(m, p) { if (!p || !m.c) return; p.char = String(m.c).slice(0, 20); if (p.avatar) { p.avatar.dispose(); p.avatar = null; } this.words.show(`${p.name || 'A mate'} IS NOW ${(SQUAD[p.char] || { name: p.char === 'tommy' ? 'Tommy' : 'Ronnie' }).name.toUpperCase()}`, this.player.head.clone().addScaledVector(this.player.fwd, 1.2), '#f0b440', 0.1, 1.6); }
  // chat (multiplayer): a message to everyone; it shows over your character's head and in everyone's chat log
  chat(text) { if (!this.net.connected) return false; text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 90); if (!text) return false;
    const gate = this.chatGate ? this.chatGate() : { ok: true }; if (!gate.ok) { this.onChatBlocked && this.onChatBlocked(gate.why); return false; }
    const rest = typeof window !== 'undefined' && window.__chatRest ? window.__chatRest() : 0; if (rest) { this.onChatBlocked && this.onChatBlocked(`Easy! The chat's back in ${rest}s`); return false; }     // (six in a row, quickly: menu.js)     // (Imposter: only in meetings; ghosts only to ghosts)
    const send = () => { track('chats'); this.net.send(gate.ghost ? { t: 'chat', s: text, g: 1 } : { t: 'chat', s: text }); this.onChat && this.onChat((gate.ghost ? '\uE07F ' : '') + text, null); };
    // (playing someone with a real voice: get the message's voice made first, so it's waiting on the server for everyone
    // else the moment the message arrives, and their bubble and voice come up together)
    const warm = this.voiceWarm && this.voiceWarm(text); if (warm && warm.then) warm.then(send); else send(); return true; }
  on_chat(m, p) { const s0 = String(m.s || '').slice(0, 90); if (!s0) return; if (this.chatRecvGate && !this.chatRecvGate(m, p)) return; const s = m.g ? '\uE07F ' + s0 : s0; if (p && p.avatar && p.avatar.chat) p.avatar.chat(s); this.onChat && this.onChat(s, p); }
  // you swung at something (slap, punch, throw): your character's arm goes for everyone else too
  swing(side = 'R', kind = '') { if (!this.net.connected) return; const n = performance.now(); if (n - (this.swingAt || 0) < 150) return; this.swingAt = n; this.net.send(kind ? { t: 'swing', s: side, k: kind } : { t: 'swing', s: side }); }      // (kind 'throw': a rigged body throws, js/rig.js)
  on_swing(m, p) { p && p.avatar && p.avatar.swing && p.avatar.swing(m.s || 'R', m.k === 'throw' ? 'throw' : ''); }
  // hit sounds: sent to everyone, played where it happened (so you hear the ones near you louder)
  sfxOut(n, p, v = 1) { if (!this.net.connected) return; const t = performance.now(), at = this.sfxAt || (this.sfxAt = {}); if (t - (at[n] || 0) < 60) return; at[n] = t; this.net.send({ t: 'sfx', n, p: [q2(p.x), q2(p.y), q2(p.z)], v: q2(v) }); }
  on_sfx(m) { if (!['splat', 'thwack', 'boing', 'whoosh', 'slap', 'punch', 'throw'].includes(m.n)) return; sfx(m.n, new THREE.Vector3(...m.p), m.v || 1); }
  // a Lidl bag opened (bagopen.js): everyone sees it open and go, and the host puts out what was in it
  bagOut(nid, k) { if (this.on && nid) this.net.send({ t: 'bag', nid, k }); }
  on_bag(m) { this.onBag && this.onBag(m); }
  // ---- grabbing the host's people from a joining player's VR game: the host holds them with a stand-in hand
  sendGrab(h, who, part, ph) {
    if (!this.on) return; const p = h.palm, v = h.vel || { x: 0, y: 0, z: 0 };
    this.net.send({ t: 'rgrab', ph, id: who.id, part: part.name, side: h.handedness === 'left' ? 'L' : 'R', p: [q3(p.x), q3(p.y), q3(p.z)], v: [q2(v.x), q2(v.y), q2(v.z)] });
  }
  grabMoves(dt) {        // (joining player) where my grabbing hands are
    if ((this.grabT = (this.grabT || 0) - dt) > 0) return; this.grabT = 0.05;
    for (const h of this.player.hands || []) if (h.remoteGrab) this.sendGrab(h, h.remoteGrab.who, h.remoteGrab.part, 'move');
  }
  on_rgrab(m) {
    if (!this.host) return; const key = m.f + m.side, W = this.physics && this.physics.world; if (!W) return;
    let g = this.rgrabs.get(key);
    if (m.ph === 'start') {
      if (g) this.dropGrab(key, g, [0, 0, 0]);
      const c = this.cast.find(x => x.id === m.id), part = c && c.rag.parts[m.part]; if (!part || c.attackImmune) return;      // (attacking someone: can't be grabbed)
      const hb = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, shape: new CANNON.Sphere(0.04) }); hb.collisionResponse = false; hb.position.set(...m.p); W.addBody(hb);
      const b = part.body, q = new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w).invert();
      const off = new THREE.Vector3(m.p[0] - b.position.x, m.p[1] - b.position.y, m.p[2] - b.position.z).applyQuaternion(q);
      const joint = new CANNON.PointToPointConstraint(hb, new CANNON.Vec3(0, 0, 0), b, new CANNON.Vec3(off.x, off.y, off.z), 4000); W.addConstraint(joint);
      part.grabbed = true; c.grabbed(part);
      this.rgrabs.set(key, { hb, joint, part, c, target: new THREE.Vector3(...m.p) });
    } else if (g && m.ph === 'move') g.target.set(...m.p);
    else if (g && m.ph === 'end') this.dropGrab(key, g, m.v);
  }
  dropGrab(key, g, v) {
    const W = this.physics.world; W.removeConstraint(g.joint); W.removeBody(g.hb);
    const b = g.part.body; b.velocity.x += (v[0] || 0) * 0.5; b.velocity.y += (v[1] || 0) * 0.5; b.velocity.z += (v[2] || 0) * 0.5;
    g.part.grabbed = false; g.c.released(); this.rgrabs.delete(key);
  }
  holdGrabs(dt) {        // (host) the stand-in hands follow the real ones
    for (const [key, g] of this.rgrabs) {
      if (!this.net.players.has(key.slice(0, -1))) { this.dropGrab(key, g, [0, 0, 0]); continue; }
      const hb = g.hb, t = g.target, k = Math.min(1, dt * 20);
      const nx = hb.position.x + (t.x - hb.position.x) * k, ny = hb.position.y + (t.y - hb.position.y) * k, nz = hb.position.z + (t.z - hb.position.z) * k;
      hb.velocity.set((nx - hb.position.x) / Math.max(dt, 1e-3), (ny - hb.position.y) / Math.max(dt, 1e-3), (nz - hb.position.z) / Math.max(dt, 1e-3)); hb.position.set(nx, ny, nz);
    }
  }
  on_hitc(m) {
    if (!this.host) return; const c = this.cast.find(x => x.id === m.id); if (!c || c.disposed) return;
    const part = c.rag.parts[m.part] || c.rag.parts.chest, p = new THREE.Vector3(...m.p), v = new THREE.Vector3(...m.v).clampLength(0, 120);      // (as hard as anything here throws, and no harder)
    if (m.kind === 'slap') { c.slapCool = 0; c.slap(part, p, v); }
    else if (performance.now() - (c.mpHitAt || 0) > 400) c.hitBy(part, p, v, !!m.veg);   // (unless the food they threw already hit them here)
  }
  // a joining player's game: the host's people and food replace ours
  becomeClient() {
    if (this.player && this.player.unlockAll) this.player.unlockAll();
    const { items, director } = this;
    // (how much food the mode keeps about is left as the mode set it: a guest's game never tops up anyway (clientMode). Swapped for
    // 0 here and put back from the first game's when hosting came over, the new host filled Run the Pub with 150 pints)
    director.remote = true; items.respawnQueue.length = 0; items.clientMode = true;
    // (from now on the host says what food there is. What we had becomes theirs to tell us about: the next full update
    // keeps what they've got, adds what we haven't and clears the rest. Kept as our own, a game that had been host and
    // handed it back (a phone away for a moment) ignored the host's food and was left with none to eat)
    this.dead.clear();
    for (const it of items.items) { if (it.dead || it.heldBy) continue; it.netMirror = true; it.netSent = false; if (it.nid) this.byNid.set(it.nid, it); }
    for (const it of items.items.slice()) if (!it.netMirror) { it.dropNoTell = true; items.remove(it); }
    for (const c of this.cast.slice(1)) c.dispose();
    this.cast.length = 1;
    this.tommy.netDriven = true;
  }
  // the host's left (or handed it over) and it's us now: our copy of the game becomes the real one, right where it is:
  // the food we were shown is real food, the squad we were shown come to life, the game carries on
  becomeHost() {
    const { items, director } = this; if (!director.remote) return;
    if (this.player && this.player.unlockAll) this.player.unlockAll();      // (an attack on us from the old host's squad: over)
    director.remote = false; items.clientMode = false;
    for (const it of items.items) if (it.netMirror) {
      it.netMirror = false; if (it.netT) { it.pos.copy(it.netT.p); it.obj.quaternion.copy(it.netT.q); } it.netT = null; it.prev.copy(it.pos);
      if (!it.heldBy && !it.ownedHere) { it.vel.set(0, 0, 0); it.resting = true; } it.netSent = false; this.seq = Math.max(this.seq, it.nid || 0); }
    for (const c of this.cast.slice(1)) { c.netDriven = false; c.netTarget = null; c.netBuf = null; c.active = true; if (c.rag && c.rag.mode === 'ragdoll' && c.recover) c.recover(); }
    if (this.tommy) this.tommy.netDriven = false;
    this.lastChar.clear(); this.fullT = 0; this.snapT = 0; director.whoElse();
  }
  // we've handed hosting to someone else: from now on their game is the real one and ours shows it
  becomeGuest() { if (this.director.remote) return; this.becomeClient(); const im = this.director.imposter; if (im && im.becomeGuest) im.becomeGuest(); const ph = this.director.prophunt; if (ph) ph.becomeGuest(); const sd = this.director.snd; if (sd) sd.becomeGuest(); }
  // which squad members are being played by someone (left out of the squad)
  takenChars() { const s = new Set(); if (!this.net.connected) return s; if (this.net.char && this.net.char !== 'ronnie') s.add(this.net.char); for (const p of this.net.players.values()) if (p.char && p.char !== 'ronnie') s.add(p.char); return s; }

  // ------------------------------------------------------------------ every frame
  update(dt) {
    if (!this.net.connected) return;
    if (this.punchCool > 0) this.punchCool -= dt;
    // someone's playing as Tommy: the real one sits this game out (hidden, out of the way, no attacks)
    const T = this.tommy, bench = this.takenChars().has('tommy');
    if (bench !== !!T.benched) { T.benched = bench; T.rag.group.visible = !bench; T.bubble && (T.bubble.visible = false);
      if (bench) { T.attacks = false; T.directed = false; T.rag.placeAt(0, -60, 0); } else { const sp = this.room.tommySpots[0]; T.rag.placeAt(sp.x, sp.y, 0); } }
    if (bench) { T.attacks = false; T.directed = false; }
    this.ownership(dt);
    if (this.host) { this.hostUpdate(dt); this.holdGrabs(dt); } else { this.clientUpdate(dt); this.grabMoves(dt); }
    this.guardFlash(dt);
    this.punches();
    this.placeHeld();
  }
  // what other players are holding: in their body's hand, its fingers fitted round it (js/grips.js), not floating where
  // their own screen has it (a phone player's sits in front of their eyes, their body's hand hung at their side). Last,
  // after everything else that moves things (the smoothing above). Their body's arm comes up to carry it (main.js)
  placeHeld() {
    const now = performance.now(), P = this.net.players;
    if (P) for (const p of P.values()) { if (p.char && p.fedAs !== p.char) foodHolds(handsKey(p.fedAs = p.char)); const av = p.avatar; if (!av || av.foods) continue; const k = av.c && av.c.rag && av.c.rag.digits ? av.c.rag.modelKey : null; if (k) av.foods = foodHolds(k); }      // (how each of them holds things, 20 kB: asked for as soon as who they are is known, before their body, so it's in first and nothing hangs beside them)
    for (const it of this.items.items) {
      const id = it.handOf; if (!id) continue;
      const p = P && P.get(id), av = p && p.avatar, rag = av && av.c && av.c.rag;
      if (it.dead || it.ownedHere || now - (it.handAt || 0) > 600 || !rag || rag.mode === 'ragdoll' || !it.obj.visible) { it.handOf = null; continue; }
      // (a headset player's: whichever hand it's nearest)
      const side = !p.pose || p.pose.flat || !av.lh || !av.rh || it.handP.distanceTo(av.rh) <= it.handP.distanceTo(av.lh) ? 'lArmR' : 'lArmL';
      if (rag.digits && (!av.foods || it.waiting)) { it.handOf = null; continue; }      // (waiting: its model's not in and it isn't drawn: held as it'll be, never fitted to the stand-in)
      if (!holdItem(rag, side, it.obj, it.type, EATING)) { it.handOf = null; continue; }
      holdsPost(rag); av.carry = now;
    }
  }

  // ---- host: tell everyone what's what
  hostUpdate(dt) {
    if (!this.on) return;
    // anyone now played by a person leaves the squad
    const taken = this.takenChars();
    for (const c of this.cast.slice(1)) if (taken.has(c.id)) { c.dispose(); this.cast.splice(this.cast.indexOf(c), 1); }
    this.remoteHits();
    if ((this.snapT -= dt) > 0) return;
    this.snapT = 1 / SNAP_HZ;
    const full = (this.fullT -= 1 / SNAP_HZ) <= 0; if (full) this.fullT = 1.0;
    const chars = []; this.snapN++;
    for (const [ci, c] of this.cast.entries()) {
      if (!c.rag || !c.rag.list) continue;
      if (!full && (ci + this.snapN) % 2) continue;      // (each person's whole body 10 times a second, half of them in each snapshot: the same as before, sent twice as often)
      if (c.id.startsWith('p') && !this.sentDefs.has(c.id) && SQUAD[c.id]) { this.sentDefs.add(c.id); this.net.send({ t: 'def', id: c.id, def: SQUAD[c.id] }); }
      // (bit 2: attacking someone, so nobody can hit them. Bit 4: their attack's on, so its target is held still
      // (on_coming). Bit 8: they've just appeared in front of someone (character.js blinkTo): everyone's game puts them
      // there in one go, no slide. Older games read only bits 1 and 2)
      const a = [c.id, (c.rag.mode === 'ragdoll' ? 1 : 0) | (c.attackImmune ? 2 : 0) | (c.busyAttacking ? 4 : 0) | (c.netPop ? 8 : 0)]; c.netPop = false;
      for (const p of c.rag.list) { const b = p.body; a.push(q3(b.position.x), q3(b.position.y), q3(b.position.z), q2(b.quaternion.x), q2(b.quaternion.y), q2(b.quaternion.z), q2(b.quaternion.w)); }
      const key = a.join(','); if (!full && this.lastChar.get(c.id) === key) continue; this.lastChar.set(c.id, key);      // (not moved: not sent)
      chars.push(a);
    }
    const its = [];
    for (const it of this.items.items) {
      if (it.dead) continue;
      if (!it.nid) { it.nid = ++this.seq; this.byNid.set(it.nid, it); }   // (food that was there before the room opened)
      if (!full && it.resting && it.netSent) continue;
      if (!full && it.remoteOwner) continue;      // (someone else has it: they're telling everyone where it is)
      it.netSent = true;
      const r = it.obj.quaternion, s = it.obj.scale.x;
      its.push([it.nid, TYPES.indexOf(PLAIN[it.type] || it.type), it.variant || 0, q3(it.pos.x), q3(it.pos.y), q3(it.pos.z), q2(r.x), q2(r.y), q2(r.z), q2(r.w), q2(s), it.empty ? 1 : 0, it.heldBy ? (it.heldBy.remote || 'h') : 0, it.bitesLeft, ...(PLAIN[it.type] ? [TYPES.indexOf(it.type)] : [])]);      // (bites left: everyone sees the bites out of it; last, what it really is, for somebody who has the new models too)
    }
    if (full || chars.length || its.length) this.net.send({ t: 'snap', c: chars, i: its, full: full ? 1 : 0, ts: Math.round(performance.now()) });      // (nothing's moved: nothing sent. An empty one went to everyone 20 times a second)
    if ((this.dirT -= 1 / SNAP_HZ) <= 0) { this.dirT = 0.5; const d = this.director; this.net.send({ t: 'dir', mode: d.fullMode || d.mode, left: d.timeLeft, hud: d.hud(), running: d.running, ...(NEW_ON ? { nm: 1 } : {}) }); }
  }
  // food anyone throws hits the other players too
  remoteHits() {
    for (const it of this.items.items) {
      if (it.dead || it.heldBy || it.resting || !(it.thrownByPlayer || it.incoming) || it.vel.lengthSq() < 4) continue;
      for (const p of this.net.players.values()) { const av = p.avatar; if (!av || it.thrower === p.id) continue;
        if (it.thrownByPlayer && p.pose && p.pose.gd) continue;      // (just hit by a player: their grace, player.js hurtByPlayer. It flies through)
        const hd = av.headPos(); if (it.pos.distanceTo(hd) < 0.22 + it.radius || it.pos.distanceTo(_v.copy(hd).add({ x: 0, y: -0.45, z: 0 })) < 0.3 + it.radius) {
          this.net.send({ t: 'hitby', to: p.id, veg: it.def.veg ? 1 : 0, v: [q2(it.vel.x), q2(it.vel.z)], type: it.type, pl: it.thrownByPlayer ? 1 : 0 });      // (pl: a player threw it)
          this.words.show('SPLAT!', it.pos.clone().add({ x: 0, y: 0.2, z: 0 }), '#ff9a36', 0.16, 0.9); sfx('splat', it.pos, 0.7);
          it.vel.multiplyScalar(-0.25); it.thrownByPlayer = false; it.incoming = false; break; } }
    }
  }
  on_throw(m) { const t0 = this.byNid.get(m.nid); if (t0) t0.handOf = null; if (!this.host) return; const it = t0; this.remoteHolds.delete(m.nid); if (!it) return;
    it.heldBy = null; it.resting = false; it.pos.set(...m.p); it.prev.copy(it.pos); it.vel.set(...m.v); it.thrownByPlayer = true; it.thrower = m.f; it.spin.set(Math.random() * 10, Math.random() * 10, Math.random() * 10); it.netSent = false; }
  on_bite(m) { if (!this.host) return; const it = this.byNid.get(m.nid); if (it && typeof m.left === 'number' && m.left < it.bitesLeft) { it.setBites(m.left); it.obj.scale.setScalar(it.eatScale); } if (it) { it.empty = !!m.empty; it.netSent = false; } }
  on_gone(m) { if (!this.host) return; const it = this.byNid.get(m.nid); if (it && !it.dead) { it.dropNoTell = true; this.items.remove(it); } }
  on_wake(m) { if (!this.host || !this.room.dormant) return; const e = this.room.dormant.entries[m.i]; if (e && !e.woken) this.room.dormant.wake(this.items, e); }

  // ---- everyone else: show what the host says
  clientUpdate(dt) {
    // smooth everything towards the host's last word
    const k = Math.min(1, dt * 14);
    for (const it of this.items.items) if (it.netMirror && it.netT && !it.ownedHere && !this.heldLocally(it)) { it.pos.lerp(it.netT.p, k); it.obj.quaternion.slerp(it.netT.q, k); it.obj.scale.setScalar(it.obj.scale.x + (it.netT.s - it.obj.scale.x) * k); }
    for (const [nid, t] of this.dead) if (performance.now() - t > 3000) this.dead.delete(nid);
  }
  // ------------------------------------------------------------------ owning things (everyone, host included)
  // Whoever grabs a thing owns it: their game runs its physics (in the hand, through the air, until it lands) and
  // tells everyone where it is 20 times a second. The room referees: the next person to grab takes it over, and if two
  // grab at the same moment the first to reach the room gets it (the other one's hand lets go).
  ownership(dt) {
    const held = this.localHeld(), now = performance.now();
    for (const it of held) if (it.nid && !this.owned.has(it.nid)) { this.owned.set(it.nid, it); it.ownedHere = true; it.ownerId = this.net.id; this.net.send({ t: 'grab', nid: it.nid }); }
    // what I own: in my hand, or flying from my throw. Tell everyone; once it's come to rest, hand it back to the host
    if ((this.ownT = (this.ownT || 0) - dt) <= 0 && this.owned.size) { this.ownT = 0.05; const out = [];
      for (const [nid, it] of this.owned) {
        if (it.dead) { this.owned.delete(nid); continue; }
        const inHand = held.includes(it);
        if (!inHand && (it.resting || it.pos.y < -5)) { this.owned.delete(nid); it.ownedHere = false; it.ownerId = null;
          const q = it.obj.quaternion; this.net.send({ t: 'rel', nid, p: [q3(it.pos.x), q3(it.pos.y), q3(it.pos.z)], q: [q2(q.x), q2(q.y), q2(q.z), q2(q.w)] }); continue; }
        const q = it.obj.quaternion; out.push([nid, q3(it.pos.x), q3(it.pos.y), q3(it.pos.z), q2(q.x), q2(q.y), q2(q.z), q2(q.w), q2(it.vel.x), q2(it.vel.y), q2(it.vel.z), inHand ? 1 : 0]); }
      if (out.length) this.net.send({ t: 'hold', h: out }); }
    // the host takes back anything whose owner has gone quiet (left, or their phone's dropped out)
    if (this.host) for (const it of this.items.items) if (it.remoteOwner && now - (it.ownSeen || 0) > 1200) { it.remoteOwner = null; it.ownerId = null; it.heldBy = null; it.resting = false; it.netSent = false; }
  }
  // the room's decision: who has it
  on_own(m) { const it = this.byNid.get(m.nid); if (!it) return;
    if (m.id === this.net.id) return;                       // (mine)
    if (it.ownedHere) { this.owned.delete(m.nid); it.ownedHere = false; this.dropLocal(it); }   // someone else got it (first, or after me): let go
    it.ownerId = m.id; it.ownSeen = performance.now(); if (this.host) { it.remoteOwner = m.id; it.resting = false; } }
  // where the owner says it is
  on_hold(m) { const now = performance.now();
    for (const e of m.h || []) { const [nid, x, y, z, qx, qy, qz, qw, vx, vy, vz, inHand] = e, it = this.byNid.get(nid); if (!it || it.dead || it.ownedHere) continue;
      it.ownerId = m.f; it.ownSeen = now;
      it.handOf = inHand || vx === undefined ? m.f : null; it.handAt = now; (it.handP || (it.handP = new THREE.Vector3())).set(x, y, z);      // (placeHeld)
      if (this.host) { it.remoteOwner = m.f; it.prev.copy(it.pos); it.pos.set(x, y, z); if (qw !== undefined) it.obj.quaternion.set(qx, qy, qz, qw); if (vx !== undefined) it.vel.set(vx, vy, vz);
        if (inHand || vx === undefined) { it.heldBy = { remote: m.f }; it.resting = false; } else { it.heldBy = null; it.resting = false; it.thrownByPlayer = true; it.thrower = m.f; } }
      else if (!this.heldLocally(it)) it.netT = { p: new THREE.Vector3(x, y, z), q: qw !== undefined ? new THREE.Quaternion(qx, qy, qz, qw) : it.obj.quaternion.clone(), s: it.obj.scale.x }; } }
  // it's landed: back to the host
  on_rel(m) { const it = this.byNid.get(m.nid); if (!it || it.ownedHere) return; it.ownerId = null; it.ownSeen = 0; it.handOf = null;
    if (this.host) { it.remoteOwner = null; it.heldBy = null; it.pos.set(...m.p); it.prev.copy(it.pos); if (m.q) it.obj.quaternion.set(...m.q); it.vel.set(0, 0, 0); it.resting = true; it.thrownByPlayer = false; it.netSent = false; }
    else it.netT = { p: new THREE.Vector3(...m.p), q: m.q ? new THREE.Quaternion(...m.q) : it.obj.quaternion.clone(), s: it.obj.scale.x }; }
  // let go of something someone else has taken
  dropLocal(it) { const P = this.player; for (const h of P.hands || []) if (h.held === it) P.release(h, true); if (P.flatHolder && P.flatHolder.held === it) P.flatDrop(); it.heldBy = null; }
  localHeld() { const P = this.player; return [...(P.hands || []).map(h => h.held), P.flatHolder && P.flatHolder.held, ...(P.carried || [])].filter(it => it && !it.dead); }      // (carried: a Lidl bag being opened, bagopen.js)
  heldLocally(it) { return this.localHeld().includes(it); }
  on_def(m) { if (!this.host && m.def) SQUAD[m.id] = m.def; }
  on_snap(m) {
    if (this.host) return;
    // the people
    const seen = new Set();
    for (const a of m.c) {
      const id = a[0]; seen.add(id);
      let c = this.cast.find(x => x.id === id);
      if (!c) { if (id === 'tommy' || !SQUAD[id]) continue;
        // (their model isn't here yet, a first visit on 4G: they're made when it is, and shown once you're looking the other way or they're round a corner, six seconds at most: latecomers.js)
        const due = this.due || (this.due = new Set()); if (!isIn(id)) { due.add(id); bring([id]); continue; }
        if (this.player.camera && !inSight(this.player.camera, this.room, a[2], a[4])) due.add(id);      // (nor in the picture: put together a few ms a frame, the same way)
        c = new SquadMember(this.scene, this.room, this.physics, id, [a[2], a[4], 0], this.director); c.netDriven = true; c.active = false; this.cast.push(c);
        if (due.delete(id)) { c.rag.turns = aFew(); c.rag.group.visible = false; const t0 = performance.now(), show = () => { if (c.disposed) return; const p = c.rag.root, cam = this.player.camera; if (c.rag.mesh && (performance.now() - t0 > 6000 || !cam || !inSight(cam, this.room, p.x, p.z))) { c.rag.group.visible = true; return; } setTimeout(show, 200); }; show(); } }
      c.netDriven = true;
      const tg = c.netTarget || (c.netTarget = []);
      for (let i = 0; i < c.rag.list.length; i++) { const o = 2 + i * 7; tg[i] = a.slice(o, o + 7); }
      // (kept, with when, for the body's playback: character.js netPlay. Popped up somewhere: from there, no slide)
      { const nb = c.netBuf || (c.netBuf = []), now = performance.now(); if (a[1] & 8) nb.length = 0;
        nb.push({ t: now, ts: typeof m.ts === 'number' && isFinite(m.ts) ? m.ts : null, p: tg.slice() }); while (nb.length > 12 || (nb.length > 2 && now - nb[0].t > 2500)) nb.shift(); }
      c.netRag = a[1] & 1; c.netAtk = !!(a[1] & 2); c.netHold = !!(a[1] & 4);
      if (a[1] & 8) { const r = c.rag, pi = r.list.indexOf(r.parts.pelvis), to = tg[pi]; if (to) { const from = c.pos.clone(); for (const q of r.list) q.netInit = false;      // (popped up somewhere: straight there, with the poof)
        if (Math.hypot(to[0] - from.x, to[2] - from.z) > 0.5) Character.onBlink && Character.onBlink(from, new THREE.Vector3(to[0], 0, to[2])); } }
    }
    if (m.full) for (const c of this.cast.slice(1)) if (!seen.has(c.id)) { c.dispose(); this.cast.splice(this.cast.indexOf(c), 1); }
    // the food
    const listed = new Set();
    for (const r of m.i) {
      const [nid, ti, v, x, y, z, qx, qy, qz, qw, s, empty, held, bl, nt] = r, type = TYPES[nt] || TYPES[ti]; listed.add(nid);
      if (this.dead.has(nid) || !type) continue;      // (a thing this game doesn't have)
      let it = this.byNid.get(nid);
      if (!it || it.dead) { this.mirroring = true; try { it = this.items.spawn(type, new THREE.Vector3(x, y, z), null, v); } finally { this.mirroring = false; } it.netMirror = true; it.nid = nid; this.byNid.set(nid, it); it.obj.quaternion.set(qx, qy, qz, qw); it.resting = true; it.spawnScale = 1; }
      if (typeof bl === 'number' && bl < it.bitesLeft) it.setBites(bl);      // (someone's had a bite: only ever fewer, so a late snapshot never puts one back)
      if (this.heldLocally(it) || it.ownedHere || (it.ownerId && performance.now() - (it.ownSeen || 0) < 600)) continue;      // (mine, or someone else's who's telling us where it is)
      it.netT = { p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion(qx, qy, qz, qw), s };
      it.empty = !!empty; it.netHeldBy = held;
    }
    if (m.full) for (const it of this.items.items.slice()) if (it.netMirror && !listed.has(it.nid) && !this.heldLocally(it)) { it.dropNoTell = true; this.items.remove(it); }
  }
  on_say(m) { if (this.host) return; const c = this.cast.find(x => x.id === m.id); if (!c || !c.rag.mesh) return;
    const at = c.headPos(new THREE.Vector3()); if (this.player && this.player.head && at.distanceTo(this.player.head) > TALK_RANGE) return;      // (someone talking near another player, not you: not your conversation)      // (a real voice: the bubble comes up as the sound starts, here too: voices.js)
    const text = toYou(m.text);      // (the host's line as written, to Ron: your own name in it)
    if (!voiceLine(c.id, text, c.headPos(new THREE.Vector3()), { key: 'npc_' + c.id, onStart: (dur) => c.showLine(text, 3, dur) })) c.showLine(text, 3, 0); }
  on_dir(m) { if (this.host) return; this.hostNew = !!m.nm; const d = this.director; d.hostHud = m.hud; d.timeLeft = m.left; if (m.mode && m.mode !== (d.fullMode || d.mode) && d.startRemote) d.startRemote(m.mode); }
  on_woke(m) { const D = this.room.dormant; if (!D) return; const e = D.entries[m.i]; if (e && !e.woken) { e.woken = true; for (const im of e.group.meshes) { im.setMatrixAt(e.index, new THREE.Matrix4().makeScale(0, 0, 0)); im.instanceMatrix.needsUpdate = true; } } }
  // the game's over: the host's receipt, with YOUR score on it (it carried the host's own EAT SCORE, size and records)
  on_end(m) { if (this.host || this.director.fives) return; this.director.running = false;      // (a match has its own end: no receipt over it)
   
    const own = Array.isArray(m.lines) ? m.lines.filter(l => Array.isArray(l) && !/^(NEW RECORD!|BEST EVER)$/.test(l[0])).map(l => l[0] === 'EAT SCORE' ? ['EAT SCORE', Math.round(this.G.bulk || 0)] : l[0] === 'FOOD EATEN' ? ['FOOD EATEN', this.G.eaten || 0] : l[0] === 'CALORIES' ? ['CALORIES', Math.round((this.director.stats && this.director.stats.kcal) || 0).toLocaleString('en-GB') + ' kcal'] : l[0] === 'FINAL SIZE' && this.director.g.stageName ? ['FINAL SIZE', this.director.g.stageName()] : l) : [];      // (no list: an empty receipt (awards.js drawReceipt), never the nonsense itself)
    m = { ...m, lines: own };
    this.director.showReceipt && this.director.showReceipt(m.lines); this.director.receiptT = 1e9; this.director.g.onGameOver && this.director.g.onGameOver(m.lines); }

  // ------------------------------------------------------------------ the squad picks on one of you at a time
  // everyone who can be attacked: me, and each other player with a body in the game
  targets() {
    const P = this.player, list = [{ id: null, name: this.net.name || 'You', head: P.head, mouth: P.mouth, fwd: P.fwd }];
    for (const p of this.net.players.values()) if (p.avatar) { const hd = p.avatar.headPos(); list.push({ id: p.id, name: p.name, head: hd, mouth: hd.clone().add({ x: 0, y: -0.08, z: 0 }), fwd: p.avatar.fwd() }); }
    return list;
  }
  // who the next one's going to be aimed at, settled a few seconds early so their game can have the card ready (modes.js
  // chooseNext). An older game doesn't know the message and puts the card together when it's announced
  aimNext(key) {
    const L = this.lastHit = this.lastHit || new Map(), t = this.targets().sort((a, b) => (L.get(a.id || 'host') || 0) - (L.get(b.id || 'host') || 0) + (Math.random() - 0.5) * 0.001)[0];
    this.aimed = { id: t.id, at: performance.now() }; if (t.id) this.net.send({ t: 'atknext', to: t.id, key }); return t;
  }
  on_atknext(m) { if (!this.host && this.fx) this.fx.warmCard(m.key); }
  pickTarget(c) {
    // players only (the squad never go for Tommy or each other), taking turns so everyone gets attacked: whoever's
    // gone longest without one is next
    const t = this.targets(); this.lastHit = this.lastHit || new Map();
    t.sort((a, b) => (this.lastHit.get(a.id || 'host') || 0) - (this.lastHit.get(b.id || 'host') || 0) + (Math.random() - 0.5) * 0.001);
    const a = this.aimed; this.aimed = null;
    const pick = (a && performance.now() - a.at < 9000 && t.find(q => q.id === a.id)) || t[0]; this.lastHit.set(pick.id || 'host', performance.now());
    c.mpTarget = pick.id ? pick : null;
    const label = pick.id ? pick.name : (this.net.name || 'the host');
    this.net.send({ t: 'coming', who: c.id, target: pick.id, name: label, lk: 1 });      // (lk: they're held still for it, on_coming. Older games ignore it)
    this.fx && this.fx.coming(c, pick.id ? label : null);
    return pick;
  }
  ctxFor(c, ctx) {
    const t = c.mpTarget; if (!t || !t.id) return ctx;
    const p = this.net.players.get(t.id); if (!p || !p.avatar) { c.mpTarget = null; return ctx; }
    const hd = p.avatar.headPos();
    return { head: hd, fwd: p.avatar.fwd(), mouth: hd.clone().add({ x: 0, y: -0.08, z: 0 }), player: ctx.player, handPos: () => p.avatar.handPos(), attachPoint: () => null };
  }
  // the attack lands: on whoever it's aimed at
  sendStun(who, key) { const t = who.mpTarget; if (!t || !t.id) return false; this.net.send({ t: 'stun', to: t.id, who: who.id, key }); return true; }
  on_stun(m) { const c = this.cast.find(x => x.id === m.who) || this.tommy; this.director.stun(c, m.key, true); }
  on_announce(m) { if (this.host) return; const who = this.cast.find(x => x.id === m.who) || { id: m.who, name: (SQUAD[m.who] || {}).name || m.who }, mine = m.targetId && m.targetId === this.net.id;
    this.director.showAnnounce && this.director.showAnnounce(who, m.key, mine ? 'YOU' : m.target);
    if (mine) this.director.faceAttacker && this.director.faceAttacker(who);
    // (someone else is getting it: a target over their head. No targetId: it's the host)
    if (!mine && this.fx && this.fx.markTarget) { const pl = () => m.targetId ? this.net.players.get(m.targetId) : [...this.net.players.values()].find(p => p.host); this.fx.markTarget(() => { const p = pl(); return p && p.avatar && p.avatar.headPos ? p.avatar.headPos() : null; }, who.name || m.who, (SQUAD[m.who] && SQUAD[m.who].color) || '#ff1744', 7); } }
  on_coming(m) { if (this.host) return; const c = this.cast.find(x => x.id === m.who); if (!c) return; const mine = m.target === this.net.id; this.fx && this.fx.coming(c, mine ? null : m.name);
    if (mine && m.lk) this.lockOn(c); }
  // it's you they're after: held still facing them (player.js lockOn) while the host's snapshots say their attack's on
  // (bit 4). Let go as soon as one says it's over, or none has said it's on within 3s (it never started), they're gone,
  // or the host's changed (becomeHost / becomeClient: their attack went with the old host)
  lockOn(c) {
    const P = this.player; if (!P || !P.lockOn || !c.headPos) return;
    const v = new THREE.Vector3(); let seen = false;
    P.lockOn('npc_' + c.id, (L) => { if (c.disposed || !c.netDriven || !this.on || this.host) return null;
      if (c.netHold) seen = true; else if (seen || L.t > 3) return null;
      return c.headPos(v); }, c.id === 'dylan' ? 26 : 16);
  }

  // everyone in their grace after a hit (their pose's gd 1: player.js hurtByPlayer) blinks grey, 7 times a second: one
  // number in their body's own shader (ragdoll.js uGrey), nothing rebuilt, the same on all 20
  guardFlash(dt) {
    const k = 0.5 + 0.5 * Math.sin((this.gfT = (this.gfT || 0) + dt) * Math.PI * 2 * 7);
    for (const p of this.net.players.values()) { const c = p.avatar && p.avatar.c, pt = c && c.rag && c.rag.paint; if (!pt || !pt.uGrey) continue;
      pt.uGrey.value = p.pose && p.pose.gd === 1 ? 0.12 + 0.5 * k : 0; }
  }
  // ------------------------------------------------------------------ getting hit by food, punching each other
  on_hitby(m) {
    const P = this.player; if (m.pl && P.guarded) return;      // (a player's throw, in your grace after a hit: it can't touch you)
    if (m.pl && P.hurtByPlayer) P.hurtByPlayer();
    sfx('splat', P.head, 1);
    this.words.show(m.veg ? 'BLEURGH!' : 'SPLAT!', P.head.clone().addScaledVector(P.fwd, 0.6), m.veg ? '#a8d08d' : '#ff9a36', 0.14, 1);
    P.rig.position.x += (m.v[0] || 0) * 0.03; P.rig.position.z += (m.v[1] || 0) * 0.03;
    juice.flash(m.veg ? 0x5ad45a : 0xff8a1e, 0.45, 0.5, 'hitby'); juice.shake(0.45, 'hitby');      // (it hit YOU: a splat of colour over the view, a jolt)
  }
  // VR: a fast swing into someone's head or body; phone: a tap on them (see main.js) — you can't grab or throw players
  punches() {
    if (this.punchCool > 0 || this.noPunch) return;
    const P = this.player;
    for (const h of P.hands || []) { if (!h.tracked || h.held || h.speed < 1.8) continue;
      for (const p of this.net.players.values()) { const av = p.avatar; if (!av) continue; const hd = av.headPos();
        if (h.palm.distanceTo(hd) < 0.22 || h.palm.distanceTo(_v.copy(hd).add({ x: 0, y: -0.45, z: 0 })) < 0.32) { this.punch(p, h.vel, h.palm); return; } } }
  }
  punch(p, vel, at) {
    if (this.noPunch) return;
    if (!roomNum('pvp')) { this.words.show('NO PUNCHING IN THIS ROOM', at.clone().add({ x: 0, y: 0.25, z: 0 }), '#f0b440', 0.1, 1.2); return; }      // (the host set PUNCH EACH OTHER: OFF)
    this.punchCool = 0.5; if (this.player.endGuard) this.player.endGuard();      // (you've gone for someone: your own grace after a hit is over)
    // (in their grace after a hit (their pose says so, player.js hurtByPlayer): it goes straight through them)
    if (p.pose && p.pose.gd) { sfx('whoosh', at, 0.7); this.words.show('WHIFF!', at.clone().add({ x: 0, y: 0.25, z: 0 }), '#cfd8dc', 0.16, 0.9); return; }
    // (sent to everyone: the one who got hit falls over on their own screen, everyone else sees them go flying)
    // (b: where on them it landed, how high, which side, and the way they faced (js/falls.js): they're a step further on on somebody else's
    // phone, so it can't be worked out again there. The same rounded numbers are used here: the same fall)
    const s = q2(vel.length()), v = new THREE.Vector3(q2(vel.x), 0, q2(vel.z)), rag = p.avatar && p.avatar.c && p.avatar.c.rag, b = rag && rag.parts ? fallSend(rag, { at, x: v.x, z: v.z }) : undefined;
    this.net.send({ t: 'punch', side: vel.side || 'R', target: p.id, v: [v.x, v.z], s, at: [q2(at.x), q2(at.y), q2(at.z)], b });
    sfx('punch', at, 1); this.sfxOut('thwack', at, 1); this.words.show(vel.length() > 3.5 ? 'KAPOW!' : 'POW!', at.clone().add({ x: 0, y: 0.25, z: 0 }), '#ff5a36', 0.2, 1);
    this.knockAvatar(p, v, s, at, fallSent(b)); if (vel.length() > 3.2) rival(this.net, p.id, 'ko');
  }
  knockAvatar(p, v, s, at, b = null) { const av = p && p.avatar; if (!av) return; if (av.knock) av.knock(v, s, at, b); else av.flinch && av.flinch(v); }
  on_punch(m, from) {
    if (!roomNum('pvp')) return;
    const v = new THREE.Vector3(m.v[0] || 0, 0, m.v[1] || 0);
    if (from && from.avatar && from.avatar.swing) from.avatar.swing(m.side || 'R', 'punch');          // the puncher throws the punch
    if (m.target && m.target !== this.net.id) { const tp = this.net.players.get(m.target); if (tp && tp.pose && tp.pose.gd) return;      // (in their grace: they don't go over)
      this.knockAvatar(this.net.players.get(m.target), v, Math.min(10, Math.abs(m.s || 3)), m.at && new THREE.Vector3(...m.at), fallSent(m.b)); return; }
    const P = this.player, s = m.s || 3, d = { x: m.v[0] || 0, z: m.v[1] || 0 };
    if (P.guarded) return;      // (in your grace after the last hit: it can't touch you)
    if (P.hurtByPlayer) P.hurtByPlayer();
    sfx('punch', P.head, 1); track('ouch'); this.words.show('OOF!', P.head.clone().addScaledVector(P.fwd, 0.5), '#ff5a36', 0.16, 1);
    if (s > 3.2) juice.knock('punched'); else { juice.flash(0xff3030, 0.45, 0.5, 'punched'); juice.shake(0.6, 'punched'); }
    if (s > 3.2 && P.knockDown) { P.knockDown(d, 2.4); if (from) rival(this.net, from.id, 'kod'); }
    else { const l = Math.hypot(d.x, d.z) || 1; P.rig.position.x += d.x / l * 0.25; P.rig.position.z += d.z / l * 0.25; P.effect && P.effect('dizzy', 1.2); }
  }
}
