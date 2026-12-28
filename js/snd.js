// SEARCH AND DESTROY: two teams, one bomb, no second chances. Played at the Oysterfleet ('pub'), in Lidl ('shop') and
// round Lewis's house ('garden'), on your own (with the squad as bots) or in a room of up to 12.
//   - RED v BLUE. One side ATTACKS: they carry THE BOMB (a round black bomb, a fuse and a timer;
//     the same bomb with food weapons on) and plant it at bomb site A or B. The other side DEFENDS: stop the plant, or defuse it once it's down.
//   - FULL TEAMS: however many people there are (one on their own, a room of 2, 5, 11...), the host fills both sides up
//     with the squad as bots, to the map's size (five a side in the pub and Lidl, four in Lewis's garden; more if there
//     are more people than that) and keeps them even. Between rounds bots make way for anyone who's joined and come back
//     for anyone who's left. A bot's name tag says so ().
//   - DINNER MONEY: every round starts in the SHOP. Nine guns in two slots (a PRIMARY and a SIDEARM: the ketchup pistol's
//     free), paid for with money earned by kills, plants, defuses and rounds (more for a round won; a losing streak gets
//     a bit more each time). Live through a round and you keep your guns; go down and they're dropped where you fell
//     for anyone to pick up. Half time: everyone starts again from the same money.
//   - The guns themselves (fire modes, recoil, spread, reloads, aiming, the walls they go through) are in sndguns.js.
//   - No respawns inside a round: 150 health. Out of the round when it's gone, then
//     a recap of who got you and with what, a look at them, and you watch a team-mate.
//   - Round won by: wiping the other team out, the bomb going off (attackers), the bomb defused or the clock running
//     out before a plant (defenders). Sides swap at half time; first to 4 rounds (3 short, 6 long) wins.
//   - PICK-UPS dotted round the map: ammo boxes and health kits, nothing else (the owner's call).
// The HOST's game is the referee: the teams, the money, what everyone's carrying, the clock, every hit and kill, the
// bomb, the dropped guns, the pick-ups and the bots (the squad, run on the host and sent out ten times a second).
// Everyone sends their own shots (seen and heard by all) and their hits, buys and grabs (checked by the host). The
// screens, the HUD and the scoreboard are in sndui.js, the effects in sndfx.js, the models in sndkit.js.
import * as THREE from 'three';
import { sfx, setMuffle, loadSfx, titleRest } from './audio.js';
import { Panel } from './impgames.js';
import { track } from './awards.js';
import { gunKill, gunBomb, gunRound } from './progress.js';      // (what the gun camos are earned with)
import { roomNum, inRoom, optNum } from './roomopts.js';
import { SQUAD } from './squad.js';
import { TOMMY_DEF } from './tommy.js';
import { modelFor } from './rig.js';
import { prepAhead } from './bodyprep.js';
import { myCamo, camoOk } from './camos.js';      // (the guns' patterns)
import { foodRest, restFood } from './foods.js';
import { foodHands } from './fphand.js';
import { want as newWant } from './newitems.js';
import { fell, shotHow } from './falls.js';      // (how somebody goes down: every game's)
import { vcLambert } from './geo.js';
import { orbitEye } from './imposter.js';
import { HP, GUNS, GUN, gunAt, PRIMARIES, SIDEARMS, effRange, FREE_GUN, PICKS, PICK_KINDS, MAPS, pickModel, plinthGeo, bombGeo, bombLightGeo, bombFace, BOMB_FACE, siteTexture, newGun, falloff, maxHit, money, TEAMS, SDW, laptopGeo, laptopScreen, LAPTOP_LID, blastKind } from './sndkit.js';
import { UI } from './sndui.js';
import { SndReplay } from './sndreplay.js';      // (the kill that won the round, again)
import { GUNSYS } from './sndguns.js';
import { pushPose } from './net.js';      // (the bots' bodies on a guest: played back like a player's)
import { reportGame } from './stats.js';      // (PLAYER STATS, at the end of a match)
import { record as rival } from './rivals.js';
import { FX } from './sndfx.js';
import { WORLD } from './sndworld.js';
import { BLASTS, blastsAhead } from './sndblast.js';      // (what goes off: THE BOMB, rockets, grenades)
import { BEHIND } from './ragdoll.js';
import { soonest, isIn } from './latecomers.js';
import { restPics } from './inkfilm.js';
import { fpArms } from './fparms.js';      // (your own arms holding your guns)
import { holdItem, holdsAhead, holdsPost, releaseItem } from './grips.js';      // (the carried bomb, in its carrier's hand)
import { itemMesh } from './weapons/items.js';      // (THE BOMB and the laptop, made like the guns)

export const SD = {
  HP, START_T: 3, BUY_T: 12, ROUND_T: 115, BOMB_T: 40, PLANT_T: 3.2, DEFUSE_T: 6.5, END_T: 7, OVER_T: 3,
  PICK_R: 1.25, BOMB_R: 1.5, GRAB_R: 1.4, TEAM_MAX: 10, MAX: 20, SPOT_R: 32, BOT_SPEED: 2.35, ASSIST_D: 30,
  CASH0: 2000, CASH_MAX: 9000, WIN_CASH: 2500, LOSE_CASH: 1400, LOSE_STEP: 500, OBJ_CASH: 300, DROPS: 14,
};
const _tg = new THREE.Vector3(), _lap = new THREE.Vector3();
const BOT_LVL = { easy: { aim: 0.55, react: 1.8, spread: 1.6, range: 0.7 }, normal: { aim: 0.78, react: 1.3, spread: 1.2, range: 0.85 }, hard: { aim: 1.05, react: 0.8, spread: 0.9, range: 1 } };
export { TEAMS };      // (their names: sndkit.js, food or not)
// the squad's lines when they get someone (bots), in the style of the rest of the game
const KILL_LINES = Object.assign(Object.create(null), {
  lewis: 'SIUUU!', noah: 'TACKLED!', aidan: 'JUST THE ONE!', chloe: 'EAT YOUR GREENS!', harry: 'SWIPED LEFT!', oliver: 'THAT\'S GOING ON MY STORY!', dylan: 'DON\'T LOOK BACK IN ANGER!',
  connor: 'ONE FOR YOU, ONE FOR ME!', ethan: 'GALÁCTICO!', ian: 'GET SOME VEG IN YOU!', alfie: 'NUTMEGGED!', ben: 'BACK TO TURKEY!', aidanw: 'MIND THE KNEE!', joe: 'CLEAN-UP ON AISLE FOUR!', tommy: 'I\'M JUST TRYING TO HELP!', ronnie: 'NOM NOM!',
});
const HOST_MSGS = ['sdRound', 'sdGo', 'sdClock', 'sdDmg', 'sdKill', 'sdGot', 'sdPk', 'sdBomb', 'sdEnd', 'sdOver', 'sdState', 'sdBots', 'sdHp', 'sdWait', 'sdLoad', 'sdCash', 'sdDrop', 'sdGlass', 'ggBack', 'ggList'];      // (gg: GUN GAME's, js/gungame.js)
const HIT_SAVE = 5;      // (hostHit: seconds of a gun's firing that can arrive all at once)
const r2 = (v) => Math.round(v * 100) / 100;
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = (...v) => v.every(n => typeof n === 'number' && isFinite(n));
const v3ok = (v) => Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number' && isFinite(n) && Math.abs(n) < 1e4);
const other = (t) => t === 'R' ? 'B' : 'R';
// every cell that can be walked to from a spot (side to side only: nav.path never cuts a corner, so it's the same set)
// A HIT, WHERE IT LANDED (the owner: "the enemy players body reacting or moving slightly to the hit"): on top of the
// flinch's lean away and step back (character.js flinch), the head snaps back for a headshot, the shoulder on the side
// that was hit jerks back for a body shot, the hips buckle and they fold over for a leg. Fast in (50ms), eased out (~0.3s)
const _hq = new THREE.Quaternion(), _ha = new THREE.Vector3(), _hy = new THREE.Vector3(0, 1, 0);
function hitKick(z, side) {
  return (pose, f) => {
    const t = f.t, k = t < 0.05 ? t / 0.05 : Math.max(0, 1 - (t - 0.05) / 0.3); if (k <= 0) return;
    const e = k * k * (3 - 2 * k), ax = _ha.set(f.z, 0, -f.x); if (ax.lengthSq() < 1e-6) ax.set(1, 0, 0); ax.normalize();      // (ax: the lean's own axis, away from the shot)
    if (z === 1) { if (pose.head) pose.head.premultiply(_hq.setFromAxisAngle(ax, 0.3 * e)).premultiply(_hq.setFromAxisAngle(_hy, side * 0.2 * e)); }
    else if (z === 2) { if (pose.pelvis) pose.pelvis.premultiply(_hq.setFromAxisAngle(_hy, side * 0.22 * e)); if (pose.chest) pose.chest.premultiply(_hq.setFromAxisAngle(ax, -0.25 * e)); }
    else { if (pose.chest) pose.chest.premultiply(_hq.setFromAxisAngle(_hy, side * 0.32 * e)); if (pose.head) pose.head.premultiply(_hq.setFromAxisAngle(ax, 0.08 * e)); }
  };
}
function reachable(nav, p) {
  const out = new Uint8Array(nav.free.length), s = nav.nearestFree(p[0], p[1]); if (s < 0) return out; const q = [s]; out[s] = 1;
  while (q.length) { const k = q.pop(), i = k % nav.nx, j = (k - i) / nav.nx;
    for (const [m, ok] of [[k - 1, i > 0], [k + 1, i < nav.nx - 1], [k - nav.nx, j > 0], [k + nav.nx, j < nav.nz - 1]]) if (ok && nav.free[m] && !out[m]) { out[m] = 1; q.push(m); } }
  return out;
}
// THE BOMB's model: the ball and fuse (its closest level as it's made), the blinking lights, the clock's face
export function bombModel() { const mesh = new THREE.Group(); mesh.add(itemMesh('bomb')); const light = new THREE.Mesh(bombLightGeo(), new THREE.MeshBasicMaterial({ color: 0xff2020 })); mesh.add(light);
  const face = bombFace(), fm = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.045), new THREE.MeshBasicMaterial({ map: face.tex })); fm.position.set(BOMB_FACE[0], BOMB_FACE[1], BOMB_FACE[2] + 0.002); fm.rotation.x = -Math.PI / 2 * 0; mesh.add(fm); return { mesh, light, face }; }
export const BOMB_HELD = [0.7, 0.85];      // (its size in its carrier's hand, and as they plant it: bombTick, tools/hands/holds.mjs)
const gunOk = (g, slot) => typeof g === 'string' && GUN[g] && !GUN[g].hand && (!slot || GUN[g].slot === slot) ? g : null;      // (hand: GUN GAME's bat, never in Search & Destroy)
export const winTarget = () => { const k = roomNum('len'); return k < 0.8 ? 3 : k > 1.2 ? 6 : 4; };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m4 = new THREE.Matrix4(), _hit = new THREE.Vector3();

// WHAT A MATCH NEEDS THAT TAKES TIME, made while the level's still loading (main.js), a piece at a time: your own arms and hands, the bomb at each
// distance, the blasts' pictures. Each keeps what it's made, so the match finds it there. More than a second of a slow phone's time as PLAY was tapped
export async function sndAhead(ch, gg) {      // (gg: GUN GAME, js/gungame.js, which has no bomb)
  for (const f of [() => fpArms.use(ch), ...(gg ? [] : [0, 1, 2].map(l => () => itemMesh('bomb', l))), blastsAhead]) { await new Promise(r => setTimeout(r, 30)); try { f(); } catch (e) { console.warn('snd ahead', e); } }
}
export class SearchDestroy {
  // g: { scene, room, player, net, mp, words, renderer, camera, items, selfBody(), showBanner, makePuppet(p), director, crumbs }
  constructor(g) {
    // (in a room: its line on, or getting back in. A phone whose line was down the moment the game started (a blip while
    // the level loaded) used to play the whole match on its own with bots, never hearing the room again; a host's,
    // everyone else's game waited for a round that never came. Getting back in, it says hello and is dealt in)
    this.g = g; this.net = g.net; this.online = !!(g.net.connected || (g.net.id && g.net.wanted && g.net.status === 'reconnecting')); this.me = (this.online && g.net.id) || 'me'; this.host = !this.online || !!g.net.host;
    this.place = MAPS[g.room.placeId] ? g.room.placeId : 'pub'; this.M = MAPS[this.place]; loadSfx('guns'); titleRest(); if (g.room.nav) g.room.nav.prune(this.M.att[0], this.M.att[1]);      // (patches of floor nobody can walk to are out of the nav grid: the bots only aim for cells they can reach)
    this.clock = 0; this.phase = 'wait'; this.F = new Map(); this.round = 0; this.win = winTarget(); this.half = this.win - 1; this.sc = { R: 0, B: 0 }; this.att = 'R';
    this.pk = []; this.bomb = { st: 'none' }; this.puppets = new Map(); this.rGuns = new Map(); this.kick = {}; this.botPose = new Map(); this.endsAt = 0; this.bombAt = 0;
    this.cash = {}; this.drops = new Map(); this.hist = []; this.dmgLog = []; this.unseen = new Map(); this.inAt = new Map(); this.newIn = new Set(); this.here = new Set(); this.asks = [];      // (here: whose game is up; asks: my buys the host hasn't answered yet)
    this.my = this.newMy();
    this.feedLog = []; this.btnWas = {}; this.handlers = {}; this.prevOn = {}; this.dmgDirs = [];
    this.grp = new THREE.Group(); this.grp.name = 'search and destroy'; g.scene.add(this.grp);
    this.panel = new Panel({ scene: g.scene, player: g.player, renderer: g.renderer });
    this.buildWalls(); this.buildWorld(); this.initFx(); this.buildUI(); this.rep = this.newRep(); BEHIND.rest = this.restFn = (shown, g) => this.bodyRest(g); this.handsAhead([...this.net.players.values()].map(p => p.char || (p.pose && p.pose.c)));
    if (!(g.renderer && g.renderer.xr && g.renderer.xr.isPresenting) && fpArms.use(this.net.char || 'ronnie')) this.fpPrefit();      // (your own arms for your guns, built while the level loads: fparms.js)
    this.updateSpeed();
    // nobody punches, grabs or eats anything: it's guns only. No food lying about either
    const mp = g.mp; if (mp) mp.noPunch = true; g.player.noGrab = true; g.player.flatDrop && g.player.flatDrop(); for (const h of g.player.hands || []) if (h.held) { h.held.heldBy = null; h.held = null; }
    this.clearFood(); foodRest.hold = this; newWant.food = false; if (g.items) restFood(g.items); foodHands();      // (and none made ready in the background till this is over: foods.js warmFood. What the food keeps for next time goes too: ~79MB)
    if (g.player.bellyModel) g.player.bellyModel.rest(true);      // (and nobody grows: ~10MB)
    // the messages
    const on = (k, f) => { this.handlers[k] = f; if (!(k in this.prevOn)) this.prevOn[k] = this.net.on[k]; this.net.on[k] = (m, p) => { try { f(m, p); } catch (e) { console.error('snd', k, e); } }; };
    const fromHost = (p) => !!p && p.id === this.net.hostId;
    for (const k of HOST_MSGS) on(k, (m, p) => { if (!this.host && fromHost(p) && (!m.to || m.to === this.me)) this.apply(k, m); });
    on('sdHello', (m, p) => { if (!p) return; const id = String(p.id); this.here.add(id); if (Number(m.u) > 0) { this.unseen.set(id, Number(m.u)); this.newIn.add(id); this.inAt.set(id, this.clock); } if (this.host) this.hostHello(p.id); });
    on('sdGun', (m, p) => { if (!p) return; if (m.u !== undefined) { this.unseen.set(String(p.id), Number(m.u) || 0); if (this.newIn.delete(String(p.id))) this.inAt.set(String(p.id), this.clock); } this.setGun(String(p.id), m.g); if (gunOk(m.g)) this.gunCamo(String(p.id), m.g, camoOk(m.c)); });      // (u: how many of the other side their screen has no body for yet: blind, holdGo)
    on('sdShot', (m, p) => { if (!p) return; this.remoteShot(this.botOr(m, p), m); });
    on('sdProj', (m, p) => { if (!p || !v3ok(m.a) || !v3ok(m.v)) return; this.remoteProj(this.botOr(m, p), m); });
    on('sdBlast', (m, p) => { if (this.host && p) this.hostBlastAsk(String(p.id), m); });      // (a guest's rocket or grenade went off: sndblast.js)
    on('sdHit', (m, p) => { if (this.host && p) this.hostHit(String(p.id), m); });
    on('sdTake', (m, p) => { if (this.host && p) this.hostTake(String(p.id), m.i); });
    on('sdPlant', (m, p) => { if (this.host && p) this.hostPlant(String(p.id), m); });
    on('sdDefuse', (m, p) => { if (this.host && p) this.hostDefuse(String(p.id)); });
    on('sdBuy', (m, p) => { if (this.host && p) this.hostBuy(String(p.id), m.g); });
    on('sdGrab', (m, p) => { if (this.host && p) this.hostGrab(String(p.id), m.d); });
    on('sdSmash', (m, p) => { if (this.host && p) this.hostSmash(String(p.id), m.i); });
    on('sdAct', (m, p) => { if (p) this.remoteAct(this.botOr(m, p), m); });
    on('end', (m, p) => { if (this.host || !m || !Array.isArray(m.lines) || (p && p.id !== this.net.hostId)) return; m.lines = this.summary(); const f = this.prevOn.end; f && f(m, p); });      // (a guest's receipt: their own game's lines)
    this.leaveWas = this.net.on.leave; this.net.on.leave = (m) => { this.leaveWas && this.leaveWas(m); if (this.host && m) this.hostLeft(String(m.id)); };
    // the teams: dealt straight away on your own; in a room as soon as everyone's game is up (each says sdHello), or after
    // START_T by the clock on the wall, counted down on the screen, for anyone slow (dealt in all the same, the shop
    // opening for them when they get here). It was a flat two seconds of the game's own time, which on a slow phone
    // (every frame of the start counted as a tenth of a second at most) could be ten
    if (this.host) this.holdStart(this.online ? SD.START_T : 0.1); else this.sayHello();
    this.respawnAt(this.M.att[0], this.M.att[1]);
  }
  newRep() { return new SndReplay(this); }
  holdStart(s) { this.startT = s; this.startAt = performance.now() + s * 1000; }
  // (a guest: "my game's up", said again twice a second until the teams are dealt: the host's may have started after ours)
  // (u: nobody's body here yet, so the host's bots leave me alone from now, not only once my first sdGun says so: blind)
  sayHello() { this.net.send({ t: 'sdHello', to: this.net.hostId || undefined, u: 1 }); this.helloAt = performance.now() + 500; }
  // who we're still waiting for before the teams are dealt
  missing() { return this.online ? [...this.net.players.values()].filter(p => !this.here.has(String(p.id))) : []; }
  // (a message the host sends for one of its bots names the bot; anyone else's is their own)
  botOr(m, p) { return m.id != null && p.id === this.net.hostId && this.F.has(String(m.id)) && this.F.get(String(m.id)).bot ? String(m.id) : String(p.id); }
  // ------------------------------------------------------------------ who's who
  mine() { return this.F.get(this.me); }
  live() { return this.phase === 'live'; }
  inRound() { return this.phase === 'buy' || this.phase === 'live' || this.phase === 'post'; }
  nameOf(id) { const f = this.F.get(id); if (f) return f.name; const p = this.net.players.get(id); return (p && p.name) || (id === this.me ? (this.net.name || 'YOU') : 'SOMEONE'); }
  teamOf(id) { const f = this.F.get(id); return f ? f.team : null; }
  side(team) { return team === this.att ? 'att' : 'def'; }
  myTeam() { const m = this.mine(); return m ? m.team : null; }
  iWon() { const m = this.mine(), o = this.overMsg; return !!(m && o && o.win === m.team); }
  alive(team) { return [...this.F.values()].filter(f => f.team === team && f.alive && !f.gone); }
  roster() { const list = [{ id: this.me, name: this.net.name || 'YOU', char: this.net.char || 'ronnie' }]; if (this.online) for (const p of this.net.players.values()) list.push({ id: String(p.id), name: p.name || 'PLAYER', char: p.char || 'ronnie' }); return list.sort((a, b) => String(a.id).localeCompare(String(b.id))); }
  floor(x, z) { const r = this.g.room; return (r.floorAt ? r.floorAt(x, z) : 0) || 0; }
  hd(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
  avatar(id) { if (id === this.me) return this.g.selfBody ? this.g.selfBody() : null; const f = this.F.get(id); if (f && f.bot) return this.puppets.get(id) || null; const p = this.net.players.get(id); return p && p.avatar; }
  // where someone's head is (me: my eyes; a bot: where it is; another player: where they're drawn, so what you see is what you hit)
  headOf(id, out = new THREE.Vector3()) {
    if (id === this.me) return out.copy(this.g.player.head);
    const f = this.F.get(id);
    if (f && f.bot) { if (this.host) { const b = this.bots && this.bots.get(id); if (b) return out.set(b.x, this.floor(b.x, b.z) + 1.62, b.z); } const bp = this.botPose.get(id); if (bp) return out.set(bp.x, this.floor(bp.x, bp.z) + 1.62, bp.z); return null; }
    const p = this.net.players.get(id); if (!p) return null;
    if (p.avatar && p.avatar.pos && !p.avatar.first && isFinite(p.avatar.pos.x)) return out.copy(p.avatar.pos);
    if (p.pose && Array.isArray(p.pose.h) && finite(...p.pose.h)) return out.set(p.pose.h[0], p.pose.h[1], p.pose.h[2]);
    return null;
  }
  // (the host's own check of where someone is: from their latest move, not the smoothed drawing)
  posOf(id, out = new THREE.Vector3()) {
    if (id === this.me) { const h = this.g.player.head; return out.set(h.x, this.floor(h.x, h.z), h.z); }
    const f = this.F.get(id); if (f && f.bot) { const h = this.headOf(id, out); if (h) h.y = this.floor(h.x, h.z); return h; }
    const p = this.net.players.get(id); if (!p || !p.pose || !Array.isArray(p.pose.h)) return null; const [x, , z] = p.pose.h; if (!finite(x, z)) return null; return out.set(x, this.floor(x, z), z);
  }

  // ------------------------------------------------------------------ the world: bomb sites, pick-ups, the bomb
  buildWorld() { this.sites = {}; this.buildSites(); this.buildPicks(); this.buildBomb(); this.buildLaser(); }
  buildSites() {
    // each site: just a red circle on the floor with a warning sign and its letter in it (one picture each)
    for (const L of ['A', 'B']) { const [x, z, r] = this.M[L], y = this.floor(x, z) + 0.025;
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: siteTexture(L), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      decal.rotation.x = -Math.PI / 2; decal.position.set(x, y, z); decal.renderOrder = 2; decal.name = 'sd site ' + L; this.grp.add(decal);
      this.sites[L] = { L, x, z, r, decal }; }
  }
  buildPicks() { const room = this.g.room;
    // the pick-ups: one instanced mesh per kind (per piece) and the plinths they sit on (no floor rings or light columns: the owner's call)
    this.pkMesh = Object.create(null); const shadows = !!room.shadows;      // (no prototype: a kind off the network is only ever a key)
    for (const k of PICK_KINDS) { const m = pickModel(k); this.pkMesh[k] = { s: m.s, lift: m.lift, meshes: m.parts.map(([geo, mat]) => { const im = new THREE.InstancedMesh(geo, mat, 8); im.count = 0; im.castShadow = shadows; im.frustumCulled = false; im.name = 'sd pick ' + k; this.grp.add(im); return im; }) }; }
    this.plinthMesh = new THREE.InstancedMesh(plinthGeo(), vcLambert, 48); this.plinthMesh.count = 0; this.plinthMesh.frustumCulled = false; this.plinthMesh.receiveShadow = shadows; this.plinthMesh.name = 'sd pick plinths'; this.grp.add(this.plinthMesh);
  }
  buildBomb() {
    // THE BOMB: the ball and fuse, the blinking lights, the clock's face (a laptop by it for each defuser: bombTick)
    { const B = bombModel(); this.bombMesh = B.mesh; this.bombLight = B.light; this.face = B.face; holdsAhead('bomb', B.mesh); }      // (how each of them holds it: from a file, grips.js)
    // (a laptop for each defuser, lying on the floor at it: made as they're needed, sharing one model and screen)
    this.lapScr = new THREE.MeshBasicMaterial({ map: laptopScreen() }); this.laptops = [];
    // (their pictures sent to the graphics card now: the first defuse or bomb seen in a round sent them then, one a round or two in)
    for (const tx of [this.face.tex, this.lapScr.map]) try { this.g.renderer.initTexture(tx); } catch (e) {}
    this.bombMesh.visible = false; this.bombMesh.name = 'sd bomb'; this.grp.add(this.bombMesh);
    this.bombBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 5, 16, 1, true).translate(0, 2.5, 0), new THREE.MeshBasicMaterial({ map: this.beamTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xff3b3b })); this.bombBeam.visible = false; this.bombBeam.renderOrder = 3; this.grp.add(this.bombBeam);
  }
  buildLaser() {
    // VR: the aiming laser
    this.laser = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -8)]), new THREE.LineBasicMaterial({ color: 0xff5a3d, transparent: true, opacity: 0.55 })); this.laser.visible = false; this.laser.frustumCulled = false; this.grp.add(this.laser);
  }
  // a soft column of light: bright at the bottom, fading up into nothing
  beamTex() { if (this.bTex) return this.bTex; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); this.bTex = new THREE.CanvasTexture(c); this.bTex.colorSpace = THREE.SRGBColorSpace; return this.bTex; }
  // the pick-ups as the host laid them out: [kind, x, z] each; drawn where they are, bobbing and turning
  layPicks(list) {
    // (a kind this game doesn't have, from an older host: kept in its place so the host's numbering still lines up, but
    // never drawn or taken here)
    this.pk = []; if (Array.isArray(list)) for (const e of list.slice(0, 40)) { if (!Array.isArray(e)) continue; const [k, x, z] = e; if (typeof k !== 'string' || k.length > 16 || !finite(x, z) || Math.abs(x) > 1e3 || Math.abs(z) > 1e3) continue; this.pk.push({ k, x, z, y: this.floor(x, z), on: true, back: 0 }); }
    this.drawPicks(0);
  }
  drawPicks(t) {
    const n = Object.create(null); for (const k in this.pkMesh) n[k] = 0; let ri = 0;
    for (let i = 0; i < this.pk.length; i++) { const p = this.pk[i], M = this.pkMesh[p.k]; if (!M) continue;
      // (the plinth stays when it's been taken, so you know one comes back there)
      if (ri < 48) { _m4.compose(_v.set(p.x, p.y, p.z), _q.identity(), _w.setScalar(1)); this.plinthMesh.setMatrixAt(ri, _m4); ri++; }
      if (!p.on || n[p.k] >= 8) continue;
      const bob = Math.sin(t * 2.4 + i) * 0.05, s = M.s * (p.pop ? Math.min(1, p.pop) : 1);
      _e.set(0, t * 1.3 + i, 0); _q.setFromEuler(_e); _m4.compose(_v.set(p.x, p.y + 0.38 + M.lift + bob, p.z), _q, _w.setScalar(s * 1.15)); for (const im of M.meshes) im.setMatrixAt(n[p.k], _m4); n[p.k]++; }
    for (const k in this.pkMesh) for (const im of this.pkMesh[k].meshes) { im.count = n[k]; im.instanceMatrix.needsUpdate = true; }
    this.plinthMesh.count = ri; this.plinthMesh.instanceMatrix.needsUpdate = true;
  }
  clearFood() { const it = this.g.items; if (!it) return; it.minFood = 0; if (it.respawnQueue) it.respawnQueue.length = 0; for (const f of (it.items || []).slice()) if (!f.def.prop) it.remove(f); }
  // ------------------------------------------------------------------ spawns
  // where someone starts: round their team's spot, spread out (the same answer on every game, from the round's list)
  // where someone starts the round: round their team's spot (the attackers' this round: this.as), spread out so nobody's
  // on top of anyone else (each mate before them in the list takes the next free spot on the spiral)
  spawnFor(id, list, att) {
    const f = list.find(e => e[0] === id); if (!f) return null; const team = f[3], mates = list.filter(e => e[3] === team), i = mates.indexOf(f), base = this.M[team === att ? this.attSpot() : 'def'];
    const nav = this.g.room.nav, used = []; let x = base[0], z = base[1];
    for (let j = 0, s = 0; j <= i; j++) for (;; s++) { const a = s * 2.39996, r = s ? 0.6 + 0.42 * Math.sqrt(s) : 0; x = base[0] + Math.cos(a) * r; z = base[1] + Math.sin(a) * r;
      if (nav) { const k = nav.nearestFree(x, z); if (k >= 0) { const c = nav.center(k); x = c.x; z = c.y; } }
      if (s > 80 || !used.some(u => Math.hypot(u[0] - x, u[1] - z) < 0.75)) { used.push([x, z]); s++; break; } }
    const opp = this.M[team === att ? 'def' : 'att'], yaw = Math.atan2(-(opp[0] - x), -(opp[1] - z));
    return [r2(x), r2(z), r2(yaw)];
  }
  // the attackers' spot this round: 'att', or the map's other one ('att2': the back of the pub's restaurant), the host's pick
  attSpot() { return this.as === 'att2' && this.M.att2 ? 'att2' : 'att'; }
  respawnAt(x, z, yaw) { this.pinAt = null; const P = this.g.player, cam = P.camera.getWorldPosition(new THREE.Vector3()); P.rig.position.x += x - cam.x; P.rig.position.z += z - cam.z; P.head.x = x; P.head.z = z; if (yaw !== undefined && P.flatMode) { P.flatYaw = yaw - P.rig.rotation.y; P.flatPitch = -0.05; } }
  // held where you are (the shop at the start of a round, planting, defusing, watching once you're out)
  pin(on) {
    const P = this.g.player; if (!on) { this.pinAt = null; return; } if (!this.pinAt) this.pinAt = { x: P.head.x, z: P.head.z };
    P.fx.frozen = Math.max(P.fx.frozen || 0, 0.12); const dx = P.head.x - this.pinAt.x, dz = P.head.z - this.pinAt.z; if (Math.hypot(dx, dz) > 0.05) { P.rig.position.x -= dx; P.rig.position.z -= dz; P.head.x -= dx; P.head.z -= dz; }
  }

  // ------------------------------------------------------------------ the host: teams, rounds, money, the referee
  send(k, m) { m.t = k; this.net.send(m); this.apply(k, m); }
  ask(k, m) { if (this.host) { const f = { sdHit: () => this.hostHit(this.me, m), sdTake: () => this.hostTake(this.me, m.i), sdPlant: () => this.hostPlant(this.me, m), sdDefuse: () => this.hostDefuse(this.me), sdBuy: () => this.hostBuy(this.me, m.g), sdGrab: () => this.hostGrab(this.me, m.d), sdGlass: () => this.hostSmash(this.me, m.i), sdBlast: () => this.hostBlastAsk(this.me, m) }[k]; f && f(); } else { const h = this.net.hostId; this.net.send(h ? { t: k === 'sdGlass' ? 'sdSmash' : k, to: h, ...m } : { ...m, t: k === 'sdGlass' ? 'sdSmash' : k }); } }      // (to the host alone: only the host's game reads them. Sent to everyone, a room of 20 shooting carried every hit 19 times)
  // a window shot (someone's word): it breaks for everyone
  hostSmash(from, i) { const w = this.windows && this.windows[i], P = this.F.get(from); if (!w || w.broken || !P || !P.alive || !this.inRound()) return; const q = this.posOf(from, new THREE.Vector3()); if (!q || this.hd(q, w.c) > 140) return; this.send('sdGlass', { i }); }
  hostStart() {
    const humans = this.roster(), H = this.H = { r: 0, sc: { R: 0, B: 0 }, att: Math.random() < 0.5 ? 'R' : 'B', team: {}, bots: [], botN: 0, stats: {}, hits: {}, picks: [], cash: {}, load: {}, bought: {}, dmgBy: {}, rs: {}, streak: { R: 0, B: 0 }, hist: [], dropN: 0, drops: new Map() };
    // the people split evenly; bots (the squad, as whoever nobody's playing) fill both sides up to the map's size
    shuffle(humans).forEach((p, i) => { H.team[p.id] = i % 2 ? 'B' : 'R'; });
    this.win = winTarget(); this.half = this.win - 1;
    this.bots = new Map(); this.hostRound();
  }
  // how many a side: the map's own size, or more if there are more people than that (never more than six)
  teamSize(n) { return clamp(Math.max(this.M.team || 5, Math.ceil(n / 2)), 1, SD.TEAM_MAX); }
  // the teams for the next round: whoever's left goes, whoever's joined is put on the side with fewer people, the
  // people evened out if someone's left a side short, then bots on each side to fill it to the size
  balance(humans) {
    const H = this.H, ids = new Set(humans.map(p => p.id)), size = this.teamSize(humans.length);
    for (const id of Object.keys(H.team)) if (!H.bots.some(b => b.id === id) && !ids.has(id)) { delete H.team[id]; delete H.load[id]; }
    const hc = (t) => humans.filter(p => H.team[p.id] === t).length, tc = (t) => Object.values(H.team).filter(x => x === t).length;
    for (const p of humans) if (!H.team[p.id]) { const t = hc('R') < hc('B') ? 'R' : hc('B') < hc('R') ? 'B' : tc('R') <= tc('B') ? 'R' : 'B'; H.team[p.id] = t; if (H.cash[p.id] == null) H.cash[p.id] = SD.CASH0; }
    for (let n = 0; n < 12 && Math.abs(hc('R') - hc('B')) > 1; n++) { const big = hc('R') > hc('B') ? 'R' : 'B', mv = humans.filter(p => H.team[p.id] === big).pop(); H.team[mv.id] = other(big); H.load[mv.id] = null; H.moved = (H.moved || []).concat(mv.id); }
    const taken = new Set([...humans.map(p => p.char), ...H.bots.map(b => b.char)]);
    const pool = soonest(Object.keys(SQUAD).filter(c => !SQUAD[c].playerOnly && !/^p\d+$/.test(c) && !taken.has(c)));      // (whoever's model is here first, the other side's before yours: latecomers.js)
    for (const t of (humans[0] && H.team[humans[0].id] === 'R' ? ['B', 'R'] : ['R', 'B'])) { const want = Math.max(0, size - hc(t)); let mine = H.bots.filter(b => H.team[b.id] === t);
      while (mine.length > want) { const b = mine.pop(); H.bots.splice(H.bots.indexOf(b), 1); delete H.team[b.id]; delete H.load[b.id]; delete H.cash[b.id]; if (this.bots) this.bots.delete(b.id); }
      while (mine.length < want && humans.length + H.bots.length < SD.MAX) { const ch = pool.shift() || 'tommy', id = 'bot' + (H.botN++), nm = (SQUAD[ch] && SQUAD[ch].name) || 'Tommy';
        const b = { id, char: ch, name: '\uE027 ' + nm.toUpperCase() }; H.bots.push(b); mine.push(b); H.team[id] = t; H.cash[id] = SD.CASH0; } }
  }
  stat(id) { const H = this.H; return H.stats[id] || (H.stats[id] = { k: 0, d: 0, as: 0, hs: 0, dmg: 0, pl: 0, df: 0, pk: 0, w: 0, mvp: 0 }); }
  load(id) { const H = this.H; return H.load[id] || (H.load[id] = { P: null, S: FREE_GUN }); }
  loadMsg(id) { const L = this.load(id); return [L.P || '', L.S || FREE_GUN]; }
  hostRound() {
    const H = this.H; if (!H) return; H.r++;
    if (H.r === this.half + 1) { H.att = other(H.att); for (const id in H.cash) H.cash[id] = SD.CASH0; H.load = {}; H.streak = { R: 0, B: 0 }; }      // (half time: the sides swap, everyone starts again)
    const humans = this.roster(); H.moved = []; this.balance(humans);
    const list = [...humans.map(p => [p.id, String(p.name).slice(0, 20), p.char, H.team[p.id], 0]), ...H.bots.map(b => [b.id, b.name, b.char, H.team[b.id], 1])];
    const attackers = list.filter(e => e[3] === H.att), car = attackers.length ? attackers[Math.floor(Math.random() * attackers.length)][0] : null;
    this.as = this.M.att2 && Math.random() < 0.5 ? 'att2' : 'att';      // (where the attackers come from: either of their spots, at random)
    const sp = {}; for (const e of list) sp[e[0]] = this.spawnFor(e[0], list, H.att);
    H.picks = this.hostLayPicks(); H.roundStart = this.clock; H.bought = {}; H.dmgBy = {}; H.rs = {}; H.drops = new Map(); H.pj = new Map();
    // the bots shop too (survivors keep what they had)
    for (const b of H.bots) this.botBuy(b.id);
    const ld = {}, cash = {}; for (const e of list) { ld[e[0]] = this.loadMsg(e[0]); cash[e[0]] = Math.round(H.cash[e[0]] ?? SD.CASH0); }
    const gn = {}; for (const b of H.bots) { const L = this.load(b.id); gn[b.id] = L.P || L.S; }
    this.roundMsg = { r: H.r, win: this.win, half: this.half, sc: { ...H.sc }, att: H.att, car, list, pk: H.picks.map(p => [p.k, p.x, p.z]), sp, as: this.as, gn, ld, cash, hist: H.hist.slice(-12), mv: H.moved.slice(0, 6), bt: SD.BUY_T, rt: SD.ROUND_T, sw: H.r === this.half + 1 ? 1 : 0 };
    H.ends = H.due = this.clock + SD.BUY_T; H.held = 0; H.clockT = 0; H.hits = {}; H.botT = 0;
    this.send('sdRound', { ...this.roundMsg });
    // the bots: back to their spawns, a gun each, a plan
    for (const b of H.bots) this.botSpawn(b.id);
  }
  // a bot in the shop: it keeps a primary it lived with; otherwise one of the dearer ones it can afford (or a better
  // pistol if it's skint)
  // how good the bots are: the host's room option (BOT DIFFICULTY, shared with Prop Hunt), or ?bots= on your own. NORMAL's easier than they were
  botLvl() { if (this.lvlT === Math.floor(this.clock)) return this.lvl; this.lvlT = Math.floor(this.clock); const k = inRoom() ? ({ 0: 'easy', 1: 'normal', 2: 'hard' })[optNum('botDiff')] : new URLSearchParams(location.search).get('bots'); return (this.lvl = BOT_LVL[k] || BOT_LVL.normal); }
  botBuy(id) {
    const L = this.load(id);      // (every gun's free: whatever they fancy)
    if (!L.P) L.P = PRIMARIES[Math.floor(Math.random() * PRIMARIES.length)].id;
    if (L.S === FREE_GUN && Math.random() < 0.5) L.S = SIDEARMS[Math.floor(Math.random() * SIDEARMS.length)].id;
  }
  // the pick-ups: along the routes between the spawns and the sites, by each site, and a few dotted about elsewhere
  findRoutes() { const nav = this.g.room.nav, M = this.M; return (this.lpRoutes = { paths: [M.att, M.def].flatMap(s => ['A', 'B'].map(L => nav.path(s[0], s[1], M[L][0], M[L][1]))), reach: reachable(nav, M.att) }); }
  hostLayPicks() {
    const nav = this.g.room.nav, out = []; if (!nav) return out; const M = this.M, used = [];
    let gap = 3.2; const ok = (x, z) => { const k = nav.idx(x, z); if (k < 0 || !nav.free[k]) return false; if (used.some(u => Math.hypot(u[0] - x, u[1] - z) < gap)) return false; for (const s of [M.att, M.att2, M.def].filter(Boolean)) if (Math.hypot(s[0] - x, s[1] - z) < 3.5) return false; return true; };
    const at = (pts, f) => { if (!pts || pts.length < 2) return null; let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); seg.push(d); L += d; } let want = L * f;
      for (let i = 1; i < pts.length; i++) { if (want <= seg[i - 1]) { const k = want / seg[i - 1]; return [pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k]; } want -= seg[i - 1]; } return [pts[pts.length - 1].x, pts[pts.length - 1].y]; };
    const spots = [];
    // (the routes and what can be walked to from the attackers' spot never change on a map: found once, not every round)
    const R = this.lpRoutes || this.findRoutes();
    for (const pa of R.paths) for (const f of [0.35, 0.65]) { const p = at(pa, f); if (p) spots.push(p); }
    for (const L of ['A', 'B']) for (const a of [0.6, 2.7, 4.6]) spots.push([M[L][0] + Math.cos(a) * (M[L][2] + 1.6), M[L][1] + Math.sin(a) * (M[L][2] + 1.6)]);
    for (let tries = 0; tries < 60 && spots.length < 26; tries++) { const s = [M.att, M.def, M.A, M.B][tries % 4]; spots.push([s[0] + (Math.random() - 0.5) * 16, s[1] + (Math.random() - 0.5) * 16]); }
    const keep = [];      // (a small map, Lewis's garden: closer together so there are still plenty)
    // what goes where: as many ammo boxes as health kits, one of each first
    const kinds = ['ammo', 'burger', 'ammo', 'burger', 'ammo', 'burger', 'ammo', 'burger', 'ammo', 'burger', 'ammo', 'burger'];
    for (const g2 of [3.2, 2.2]) { gap = g2; for (const [x0, z0] of spots) { let x = x0, z = z0; const k = nav.nearestFree(x, z); if (k < 0) continue; const c = nav.center(k); x = c.x; z = c.y;
      if (!ok(x, z) || !R.reach[k]) continue; used.push([x, z]); keep.push([r2(x), r2(z)]); if (keep.length >= kinds.length) break; } if (keep.length >= 8) break;
      for (let tries = 0; tries < 40; tries++) { const s0 = [M.att, M.def, M.A, M.B][tries % 4]; spots.push([s0[0] + (Math.random() - 0.5) * 12, s0[1] + (Math.random() - 0.5) * 12]); } }
    const ks = shuffle(kinds.slice(0, keep.length)); keep.forEach(([x, z], i) => out.push({ k: ks[i] || 'ammo', x, z, on: true, back: 0 }));
    return out;
  }
  hostHello(id) {
    if (!this.H || this.phase === 'wait') { this.net.send({ t: 'sdWait', to: id, left: r2(Math.max(0, Math.min(this.startT || 0, ((this.startAt || 0) - performance.now()) / 1000))) }); return; }
    const f = {}; for (const [k, v] of this.F) { const s = this.stat(k); f[k] = [v.alive ? 1 : 0, Math.round(v.hp), 0, v.gun || FREE_GUN, s.k, s.d, s.as, s.pl, s.df, s.mvp]; }      // (2 was armour: kept, so an older game still finds the rest)
    const ld = {}, cash = {}; for (const [k] of this.F) { ld[k] = this.loadMsg(k); cash[k] = Math.round(this.H.cash[k] ?? SD.CASH0); }
    const drops = [...this.H.drops.values()].map(d => [d.d, d.g, d.x, d.z, d.c || 0]);
    this.net.send({ t: 'sdState', to: id, round: this.roundMsg || null, ph: this.phase, left: Math.max(0, (this.H.ends || 0) - this.clock), fs: f, bomb: this.bombMsg || null, sc: this.H.sc, pkOn: this.pk.map(p => p.on ? 1 : 0), over: this.overMsg || null, ld, cash, drops, hist: this.H.hist.slice(-12), gl: (this.windows || []).filter(w => w.broken).map(w => w.i) });
  }
  // a buy in the shop: only while the round's being set up, only what you can afford. A gun you bought this round and
  // swap for another is refunded; one you'd kept from last round is left on the floor for a team-mate
  hostBuy(from, g) {
    const H = this.H; if (!H) return; const P = this.F.get(from), G = GUN[gunOk(g)]; if (!P || !G) return; const L = this.load(from), had = L[G.slot];
    // (a joiner has it in their hands already (takeNow): they're always answered, so theirs is put back if it's not to be)
    if (this.phase !== 'buy' || !P.alive || had === G.id) { if (from !== this.me && !P.bot) this.net.send({ t: 'sdLoad', to: from, id: from, p: L.P || '', s: L.S || FREE_GUN, c: Math.round(H.cash[from] ?? SD.CASH0), no: had === G.id ? 0 : 2 }); return; } const b = H.bought[from] || (H.bought[from] = {}); let c = H.cash[from] ?? SD.CASH0;
    const refund = b[G.slot] && b[G.slot].g === had ? b[G.slot].cost : 0;
    if (G.cost > c + refund) { this.send('sdLoad', { id: from, p: L.P || '', s: L.S || FREE_GUN, c: Math.round(c), no: 1 }); return; }
    c += refund - G.cost; if (had && !refund && had !== FREE_GUN) { const q = this.posOf(from, new THREE.Vector3()); if (q) this.hostDrop(had, q.x, q.z, from); }
    L[G.slot] = G.id; b[G.slot] = { g: G.id, cost: G.cost }; H.cash[from] = c; this.send('sdLoad', { id: from, p: L.P || '', s: L.S || FREE_GUN, c: Math.round(c) });
  }
  // a gun on the floor: where someone went down, or left there in the shop. Anyone alive can pick it up
  hostDrop(g, x, z, from) {      // (from: whose it was, for the camo on it)
    const H = this.H; if (!H || !GUN[g] || !finite(x, z)) return; const nav = this.g.room.nav; if (nav) { const k = nav.nearestFree(x, z); if (k >= 0) { const c = nav.center(k); if (Math.hypot(c.x - x, c.y - z) < 1.5) { x = c.x; z = c.y; } } }
    if (H.drops.size >= SD.DROPS) { const [old] = H.drops.keys(); H.drops.delete(old); this.send('sdDrop', { d: old, on: 0 }); }
    const d = H.dropN++, P = this.F.get(from), c = (from === this.me ? myCamo(g) : P && P.camo && P.camo[g]) || undefined; H.drops.set(d, { d, g, c, x: r2(x), z: r2(z) }); this.send('sdDrop', { d, g, c, p: [r2(x), r2(z)], on: 1 });
  }
  hostGrab(from, d) {
    const H = this.H; if (!H || (this.phase !== 'live' && this.phase !== 'buy')) return; const P = this.F.get(from), D = H.drops.get(Number(d)); if (!P || !P.alive || !D) return;
    const at = this.posOf(from, new THREE.Vector3()); if (!at || Math.hypot(at.x - D.x, at.z - D.z) > SD.GRAB_R + 1) return;
    const G = GUN[D.g], L = this.load(from), had = L[G.slot]; L[G.slot] = G.id; H.drops.delete(D.d); this.send('sdDrop', { d: D.d, on: 0 });
    if (had && had !== FREE_GUN) this.hostDrop(had, at.x + 0.3, at.z + 0.3, from);
    if (P.bot) { const B = this.bots && this.bots.get(from); if (B) { B.gun = L.P || L.S; B.mag = GUN[B.gun].mag; B.reserve = GUN[B.gun].reserve; P.gun = B.gun; } }
    this.send('sdLoad', { id: from, p: L.P || '', s: L.S || FREE_GUN, c: Math.round(H.cash[from] ?? SD.CASH0), k: G.slot });
  }
  // the gun a hit's said to be from: only ever one they've really got
  hitGun(from, S, g) { const L = this.load(from), has = (g) => !!g && (L.P === g || L.S === g); return GUN[has(gunOk(g)) ? g : has(S.gun) ? S.gun : (L.P || L.S || FREE_GUN)] || GUN[FREE_GUN]; }
  // a hit claimed by a player: checked (alive, enemy, in range, a gun they've really got, not more damage than it can do, not too often)
  hostHit(from, m) {
    const H = this.H; if (!H || this.phase !== 'live') return; const S = this.F.get(from), v = String(m.v), V = this.F.get(v); if (!S || !V || !S.alive || !V.alive || S.team === V.team) return;
    const G = this.hitGun(from, S, m.g);
    const z = m.z === 1 || m.z === 2 ? m.z : m.hs ? 1 : 0, max = maxHit(G) + 1, d = Number(m.d);
    if (!isFinite(d) || d <= 0 || d > max) return;
    const a = this.headOf(from, new THREE.Vector3()), b = this.posOf(v, new THREE.Vector3()); if (!a || !b) return; if (this.hd(a, b) > G.range + (G.hand ? 2 : 5)) return;
    if (v3ok(m.p) && Math.hypot(m.p[0] - b.x, m.p[2] - b.z) > 4) return;      // (they weren't anywhere near there)
    { const vh = this.headOf(v, new THREE.Vector3()), vc = b.clone().add({ x: 0, y: 1.1, z: 0 }); if (!this.canSee(a, vc) && !(vh && this.canSee(a, vh))) return; }      // (a wall between them: no shot gets through a wall)
    // (no faster than their gun fires: a second's worth and a few over. More than that at once is a line that was held up and
    // let go, or this phone stalled: they count too, out of up to HIT_SAVE seconds of firing saved up while they weren't, at the
    // gun's own rate, by the real clock as well as the game's (a slow host's runs behind). Firing endlessly saves nothing up)
    const t = this.clock, now = performance.now() / 1000, q = H.hits[from] || (H.hits[from] = { at: [], save: HIT_SAVE, t, now }), at = q.at; while (at.length && t - at[0] > 1) at.shift();
    q.save = Math.min(HIT_SAVE, q.save + Math.max(0, t - q.t, now - q.now)); q.t = t; q.now = now;
    if (at.length > Math.ceil(1 / G.rate) + 3 && q.save < G.rate) return; at.push(t); q.save = Math.max(0, q.save - G.rate);
    V.hitO = v3ok(m.p) ? [r2(m.p[0] - b.x), r2(m.p[1] - b.y), r2(m.p[2] - b.z)] : undefined;      // (where on them it landed, from their feet: sent if it's what puts them down, so they go down the same on everybody's phone)
    this.hostDamage(v, from, d, z, a, G); V.hitO = undefined;
  }
  // (blast: { at, why } when something went off: sndblast.js hostBlastAt)
  hostDamage(v, by, d, z, from, G, blast) {
    const V = this.F.get(v); if (!V || !V.alive) return; if (this.blind(v) && by !== v && !(blast && blast.why) && (this.F.get(by) || {}).bot) return;      // (THE BOMB's for everyone)
    if (typeof z === 'boolean') z = z ? 1 : 0;
    const lost = Math.min(V.hp, d); V.hp = Math.max(0, V.hp - d); const st = this.stat(by); st.dmg += lost;
    const db = this.H.dmgBy[v] || (this.H.dmgBy[v] = {}); db[by] = (db[by] || 0) + lost; const rs = this.H.rs[by] || (this.H.rs[by] = { k: 0, dmg: 0, ob: 0 }); rs.dmg += lost;
    if (!G && !blast) { const S = this.F.get(by); G = GUN[S && S.gun] || GUN[FREE_GUN]; }
    const bp = blast && blast.at ? [r2(blast.at.x), r2(blast.at.y), r2(blast.at.z)] : undefined;
    this.send('sdDmg', { v, by, hp: Math.ceil(V.hp), d: Math.round(d), hs: z === 1 ? 1 : 0, z, g: G ? G.i : -1, p: from ? [r2(from.x), r2(from.y), r2(from.z)] : undefined, bl: bp });
    if (V.hp <= 0) this.hostKill(v, by, z === 1, blast ? blast.why : '', G, z, bp);
  }
  hostKill(v, by, hs, why, G, z, bp) {
    const H = this.H, V = this.F.get(v); if (!V || !V.alive) return; V.alive = false; V.hp = 0;
    this.stat(v).d++; const K = by ? this.F.get(by) : null, enemy = K && by !== v && K.team !== V.team;
    if (!G) G = K ? GUN[K.gun] || GUN[FREE_GUN] : null;
    const as = []; if (enemy) { this.stat(by).k++; if (hs) this.stat(by).hs++; (H.rs[by] || (H.rs[by] = { k: 0, dmg: 0, ob: 0 })).k++; H.cash[by] = Math.min(SD.CASH_MAX, (H.cash[by] ?? SD.CASH0) + (G ? G.kill : 300));
      for (const [a, dd] of Object.entries(H.dmgBy[v] || {})) if (a !== by && dd >= SD.ASSIST_D && this.F.get(a) && this.F.get(a).team === K.team) { as.push(a); this.stat(a).as++; } }
    const pa = this.posOf(v, new THREE.Vector3()), pb = by ? this.posOf(by, new THREE.Vector3()) : null, ds = pa && pb ? Math.round(this.hd(pa, pb)) : 0;
    this.send('sdKill', { v, by: by || '', g: G ? G.i : -1, hs: hs ? 1 : 0, w: why || '', as: as.slice(0, 4), z: z === 1 || z === 2 ? z : 0, ds, bp, o: V.hitO });
    if (enemy) this.send('sdCash', { c: this.cashMsg() });
    // (what they were carrying is left where they fell: their best gun, for anyone)
    const L = this.load(v), drop = L.P || (L.S !== FREE_GUN ? L.S : null); if (drop && pa && why !== 'left') this.hostDrop(drop, pa.x, pa.z, v); H.load[v] = { P: null, S: FREE_GUN };
    if (this.bomb.st === 'carried' && this.bomb.id === v) { const p = pa || new THREE.Vector3(this.M.att[0], 0, this.M.att[1]); this.hostBomb({ st: 'dropped', p: [r2(p.x), r2(p.z)] }); }
    this.hostCheckEnd();
  }
  cashMsg() { const c = {}; for (const [id] of this.F) c[id] = Math.round(this.H.cash[id] ?? SD.CASH0); return c; }
  hostBomb(m) { this.bombMsg = { ...m }; this.send('sdBomb', m); }
  hostTake(from, i) {
    const H = this.H; if (!H || (this.phase !== 'live' && this.phase !== 'buy')) return; const P = this.F.get(from); if (!P || !P.alive) return; const at = this.posOf(from, new THREE.Vector3()); if (!at) return;
    if (i === -1) { if (this.bomb.st !== 'dropped' || P.team !== this.att || !Array.isArray(this.bomb.p)) return; if (Math.hypot(at.x - this.bomb.p[0], at.z - this.bomb.p[1]) > SD.BOMB_R + 1) return; this.hostBomb({ st: 'carried', id: from }); return; }
    const p = this.pk[i]; if (!Number.isInteger(i) || !p || !p.on || Math.hypot(at.x - p.x, at.z - p.z) > SD.PICK_R + 1.2) return;
    const K = PICKS[p.k]; if (!K) return;      // (one this game doesn't have: an older host's, see layPicks)
    p.on = false; p.back = K.respawn ? this.clock + K.respawn : 0; this.stat(from).pk++; if (K.heal) P.hp = Math.min(SD.HP, P.hp + K.heal);
    this.send('sdGot', { i, by: from, k: p.k, hp: Math.ceil(P.hp) });
  }
  plantNow(from, at) {
    const L = ['A', 'B'].find(L => Math.hypot(at.x - this.M[L][0], at.z - this.M[L][1]) < this.M[L][2] + 1.2); if (!L) return false;
    this.stat(from).pl++; (this.H.rs[from] || (this.H.rs[from] = { k: 0, dmg: 0, ob: 0 })).ob = 1; this.H.cash[from] = Math.min(SD.CASH_MAX, (this.H.cash[from] ?? SD.CASH0) + SD.OBJ_CASH);
    this.bombAt = this.clock + SD.BOMB_T; this.H.bombEnds = this.bombAt; this.hostBomb({ st: 'planted', id: from, p: [r2(at.x), r2(at.z)], s: L, left: SD.BOMB_T }); this.send('sdCash', { c: this.cashMsg() }); return true;
  }
  hostPlant(from) {
    if (this.phase !== 'live' || this.bomb.st !== 'carried' || this.bomb.id !== from) return; const P = this.F.get(from); if (!P || !P.alive) return; const at = this.posOf(from, new THREE.Vector3()); if (!at) return;
    this.plantNow(from, at);
  }
  defuseNow(from) { this.stat(from).df++; (this.H.rs[from] || (this.H.rs[from] = { k: 0, dmg: 0, ob: 0 })).ob = 2; this.H.cash[from] = Math.min(SD.CASH_MAX, (this.H.cash[from] ?? SD.CASH0) + SD.OBJ_CASH); this.hostBomb({ st: 'defused', by: from, p: this.bomb.p, s: this.bomb.s }); this.hostEnd(other(this.att), 'defused'); }
  hostDefuse(from) {
    if (this.phase !== 'live' || this.bomb.st !== 'planted') return; const P = this.F.get(from); if (!P || !P.alive || P.team === this.att) return; const at = this.posOf(from, new THREE.Vector3()); if (!at || !Array.isArray(this.bomb.p)) return;
    if (Math.hypot(at.x - this.bomb.p[0], at.z - this.bomb.p[1]) > SD.BOMB_R + 1.2) return;
    this.defuseNow(from);
  }
  hostLeft(id) { const P = this.F.get(id); if (!P || P.bot) return; P.gone = true; if (P.alive) this.hostKill(id, '', false, 'left'); }
  hostCheckEnd() {
    if (this.phase !== 'live' || this.noCheck) return; const A = this.att, D = other(A);
    if (!this.alive(D).length) return this.hostEnd(A, 'wiped');
    if (!this.alive(A).length && this.bomb.st !== 'planted') return this.hostEnd(D, 'wiped');
  }
  hostEnd(win, why) {
    const H = this.H; if (!H || this.phase !== 'live') return; H.sc[win]++; const last = H.sc[win] >= this.win, lose = other(win);
    // the round's MVP, on the winning side: kills, the plant or defuse, damage
    let mvp = null, best = -1, mw = ''; for (const [id, f] of this.F) if (f.team === win) { const s = H.rs[id] || { k: 0, dmg: 0, ob: 0 }, v = s.k * 3 + (s.ob ? 4 : 0) + s.dmg / 60; if (v > best) { best = v; mvp = id; mw = s.ob === 1 ? 'PLANTED ' + SDW.bomb : s.ob === 2 ? 'DEFUSED ' + SDW.bomb : s.k ? `${s.k} KILL${s.k > 1 ? 'S' : ''} · ${Math.round(s.dmg)} DAMAGE` : `${Math.round(s.dmg)} DAMAGE`; } }
    if (mvp) this.stat(mvp).mvp++;
    for (const [id, f] of this.F) if (f.team === win) this.stat(id).w++;
    // the money: the winners more (a bit extra for a plant or defuse round), a losing streak a bit more each time
    H.streak[win] = 0; H.streak[lose] = Math.min(4, (H.streak[lose] || 0) + 1);
    for (const [id, f] of this.F) { const got = f.team === win ? SD.WIN_CASH + (why === 'boom' || why === 'defused' ? 250 : 0) : SD.LOSE_CASH + SD.LOSE_STEP * (H.streak[lose] - 1); H.cash[id] = Math.min(SD.CASH_MAX, (H.cash[id] ?? SD.CASH0) + got); }
    H.hist.push([win, why]); H.nextAt = this.clock + SD.END_T;
    this.send('sdEnd', { win, why, sc: { ...H.sc }, r: H.r, mvp: mvp || '', mw, last: last ? 1 : 0, cash: this.cashMsg() });
  }
  hostOver() {
    const H = this.H, ids = [...this.F.keys()], aw = [];
    const top = (f, min = 1) => { let b = null, bv = min - 1e-9; for (const id of ids) { const v = f(this.stat(id)); if (v > bv) { bv = v; b = id; } } return b ? [b, Math.round(bv)] : null; };
    const a = (ico, name, r, unit) => { if (r) aw.push([ico, name, r[0], r[1] + unit]); };
    a('\uE065', 'TOP FRAGGER', top(s => s.k), ' KILLS'); a('\uE06A', 'HEADHUNTER', top(s => s.hs), ' HEADSHOTS'); a('\uE07B', 'TEAM PLAYER', top(s => s.as, 2), ' ASSISTS'); a('\uE02D', 'MOST VALUABLE', top(s => s.mvp, 2), ' MVPS'); a('\uE026', 'DEMOLITION EXPERT', top(s => s.pl), ' PLANTS'); a('\uE01A', 'BOMB SQUAD', top(s => s.df), ' DEFUSES'); a('\uE076', 'SCAVENGER', top(s => s.pk, 3), ' PICK-UPS');
    const st = {}; for (const id of ids) { const s = this.stat(id); st[id] = [s.k, s.d, s.hs, Math.round(s.dmg), s.pl, s.df, s.pk, s.as, s.mvp]; }
    const win = H.sc.R >= this.win ? 'R' : 'B'; this.overMsg = { win, sc: { ...H.sc }, st, aw }; this.send('sdOver', { ...this.overMsg });
    // (PLAYER STATS: what each player did, for their username; the bots have none, stats.js)
    reportGame(this.net, 'snd', ids.map(id => { const s = this.stat(id), f = this.F.get(id); return { id, w: f && f.team === win ? 1 : 0, k: s.k, d: s.d, hs: s.hs, as: s.as, pl: s.pl, df: s.df, mvp: s.mvp }; }));
  }
  becomeHost() {
    if (this.host) return; this.host = true;
    const H = this.H = { r: this.round, sc: { ...this.sc }, att: this.att, team: {}, bots: [], botN: 0, stats: {}, hits: {}, picks: this.pk, ends: this.endsAt, clockT: 0, botT: 0, nextAt: this.endsAt, bombEnds: this.bombAt, cash: {}, load: {}, bought: {}, dmgBy: {}, rs: {}, streak: { R: 0, B: 0 }, hist: this.hist.slice(), dropN: 0, drops: new Map() };
    for (const [id, f] of this.F) { H.team[id] = f.team; if (f.bot) { H.bots.push({ id, char: f.char, name: f.name }); const n = Number(String(id).slice(3)); if (isFinite(n)) H.botN = Math.max(H.botN, n + 1); }
      H.cash[id] = this.cash[id] ?? SD.CASH0; H.load[id] = { P: f.load ? f.load.P : null, S: f.load ? f.load.S : FREE_GUN };
      H.stats[id] = { k: f.k || 0, d: f.d || 0, as: f.a || 0, hs: f.hs || 0, dmg: f.dmg || 0, pl: f.pl || 0, df: f.df || 0, pk: 0, w: 0, mvp: f.mvp || 0 }; }
    for (const [d, D] of this.drops) { H.drops.set(d, { d, g: D.g, c: D.c, x: D.x, z: D.z }); H.dropN = Math.max(H.dropN, d + 1); }
    // the bots carry on from where they were drawn
    this.bots = new Map(); for (const b of H.bots) { const f = this.F.get(b.id), bp = this.botPose.get(b.id); this.botSpawn(b.id, bp ? [bp.x, bp.z, bp.yaw] : null); const B = this.bots.get(b.id); if (B && f) B.alive = f.alive; }
    for (const [id, f] of this.F) if (!f.bot && id !== this.me && !this.net.players.has(id)) this.hostLeft(id);
    if (this.phase === 'wait') { this.H = null; this.holdStart(1); }      // (the host left before the teams were dealt: dealt here. (H was left set, so hostUpdate never got to it and PICKING TEAMS stayed up for good))
  }
  becomeGuest() { this.host = false; this.H = null; this.bots = null; }
  // GO, THE FIRST ROUND: not till every screen has the whole other side on it (undrawn), eight seconds at most, the shop staying open and everybody told who
  // for (sdClock wt). Nobody whose game says nothing (an older one), or who's gone, is waited for; nor is a shop that was cut short
  holdGo(H, t) {
    if (this.round !== 1 || !(H.held || H.ends === H.due)) return false; const at = performance.now(); if (!H.held) { H.held = at; H.heldT = t; H.wt = ''; }
    const left = 8 - Math.max((at - H.held) / 1000, t - H.heldT), L = [...this.F.values()].filter(f => !f.bot && f.alive && (f.id === this.me ? this.undrawn() : this.net.players.has(f.id) && this.unseen.get(f.id)) > 0); if (left <= 0 || !L.length) return false;
    H.ends = t + left; const w = L.length > 1 ? L.length + ' players' : this.online ? L[0].name || 'a player' : 'the enemies'; if (w !== H.wt) { H.wt = w; H.clockT = 0; } return true;
  }
  // (before the teams are dealt: waiting for everybody's game to be up. True while it is)
  hostWait(dt) {
    if (this.phase !== 'wait' || this.H) return false;
    const w = this.missing(), left = Math.min(this.startT -= dt, (this.startAt - performance.now()) / 1000); if (left <= 0 || !w.length) { if (!this.lpRoutes && this.g.room.nav) this.findRoutes(); else this.hostStart(); } else this.coverSay(`Waiting for ${w.length === 1 ? w[0].name || 'a player' : w.length + ' players'}`, left); return true;
  }
  hostUpdate(dt) {
    if (this.hostWait(dt)) return; const H = this.H; if (!H) return; const t = this.clock;
    if (this.phase === 'buy' && (H.held || t >= H.ends) && !this.holdGo(H, t)) { H.ends = t + SD.ROUND_T; this.send('sdGo', { rt: SD.ROUND_T }); }
    else if (this.phase === 'live') {
      if (this.bomb.st === 'planted' && t >= (H.bombEnds || 1e9)) { this.hostBoom(); }
      else if (this.bomb.st !== 'planted' && t >= H.ends) this.hostEnd(other(this.att), 'time');
      for (const p of this.pk) if (!p.on && p.back && t >= p.back) { p.back = 0; this.send('sdPk', { i: this.pk.indexOf(p), on: 1 }); }
      this.hostCheckEnd();
    } else if (this.phase === 'post' && t >= (H.nextAt || 0)) { if (Math.max(H.sc.R, H.sc.B) >= this.win) this.hostOver(); else this.hostRound(); return; }
    else if (this.phase === 'over' && !this.endedGame && this.overAt && t - this.overAt > SD.OVER_T) { this.endedGame = true; try { this.g.director && this.g.director.end(); } catch (e) { console.warn('snd end', e); } }
    if ((H.clockT -= dt) <= 0 && (this.phase === 'buy' || this.phase === 'live')) { H.clockT = 2; this.send('sdClock', { ph: this.phase, left: r2(Math.max(0, H.ends - t)), ...(H.held && this.phase === 'buy' ? { wt: H.wt } : {}), bl: this.bomb.st === 'planted' ? r2(Math.max(0, (H.bombEnds || t) - t)) : -1 }); }
    this.botsUpdate(dt);
  }
  hostBoom() {
    const at = Array.isArray(this.bomb.p) ? new THREE.Vector3(this.bomb.p[0], 0, this.bomb.p[1]) : null, by = this.bomb.id || ''; this.hostBomb({ st: 'boom', p: this.bomb.p, s: this.bomb.s });
    if (at) at.y = this.floor(at.x, at.z) + 0.4;      // (where it sits: sndkit BLAST.bomb, a kill near it, hurt further off, a wall between saves you)
    this.noCheck = true; try { if (at) this.hostBlastAt(by, at, null, 'bomb'); } finally { this.noCheck = false; }
    this.hostEnd(this.att, 'boom');
  }

  // ------------------------------------------------------------------ everyone: what the referee says
  apply(k, m) {
    if (!m || typeof m !== 'object') return;
    if (k === 'sdWait') { this.phase = 'wait'; const l = Number(m.left); this.coverSay('Everyone\'s getting in', isFinite(l) && l > 0 ? Math.min(l, 9) : 0); return; }
    if (k === 'sdRound') return this.startRound(m);
    if (k === 'sdGo') { this.phase = 'live'; this.endsAt = this.clock + (Number(m.rt) || SD.ROUND_T); this.goLive(); return; }
    if (k === 'sdClock') { this.goWait = m.ph === 'buy' && m.wt ? String(m.wt).slice(0, 12) : ''; const l = Number(m.left); if (isFinite(l) && m.ph === this.phase) this.endsAt = this.clock + l; const bl = Number(m.bl); if (isFinite(bl) && bl >= 0 && this.bomb.st === 'planted') this.bombAt = this.clock + bl; return; }
    if (k === 'sdDmg') return this.damaged(m);
    if (k === 'sdKill') return this.killed(m);
    if (k === 'sdGot') return this.got(m);
    if (k === 'sdPk') { const p = this.pk[Number(m.i)]; if (p) { p.on = !!m.on; p.pop = 0.01; } return; }
    if (k === 'sdBomb') return this.bombNews(m);
    if (k === 'sdEnd') return this.roundOver(m);
    if (k === 'sdOver') return this.gameOver(m);
    if (k === 'sdLoad') return this.loadNews(m);
    if (k === 'sdCash') { this.cashIn(m.c); return; }
    if (k === 'sdDrop') return this.dropNews(m);
    if (k === 'sdGlass') { const i = Number(m.i); if (Number.isInteger(i)) this.breakGlass(i); return; }
    if (k === 'sdHp') { const f = this.F.get(String(m.id)); if (f && finite(m.hp)) f.hp = clamp(m.hp, 0, SD.HP); return; }
    if (k === 'sdBots') { if (!Array.isArray(m.b)) return; for (const e of m.b.slice(0, SD.MAX)) { if (!Array.isArray(e) || e.length < 6) continue; const [id, x, z, yaw, pitch, fl] = e; if (!finite(x, z, yaw, pitch) || Math.abs(x) > 1e3 || Math.abs(z) > 1e3) continue; const f = this.F.get(String(id)); if (!f || !f.bot) continue;
        const bp = this.botPose.get(f.id) || { x, z, yaw, pitch, dx: x, dz: z }; bp.tx = x; bp.tz = z; bp.tyaw = yaw; bp.pitch = pitch; bp.fl = fl | 0; if (Math.hypot(bp.x - x, bp.z - z) > 3) { bp.x = x; bp.z = z; } this.botPose.set(f.id, bp);
        // (and their body, played back from these the way a player's is (main.js smoothPose: by when the host sent them,
        // a moment behind, along a smooth curve). Chased straight at each one as it came, ten a second, it sped up and
        // slowed down ten times a second, and its gun and arms with it, 2.31.348. A jump across the map starts afresh)
        const pu = this.puppets.get(f.id); if (pu && pu.p) { const lp = pu.p.pose; if (lp && lp.h && Math.hypot(lp.h[0] - x, lp.h[2] - z) > 3) pu.p.buf = [];
          const pm = this.botPoseMsg(x, z, yaw, pitch + (-0.6 - pitch) * (f.actP || 0), !!f.acting); if (finite(m.ts)) pm.ts = m.ts; pushPose(pu.p, pm, performance.now()); } } return; }
    if (k === 'sdState') {
      // (the round we're already in: back after the line dropped. Brought up to date where we stand, not dealt in again at
      // the spawn with the round's first loadout. Joining late, or a new round began while we were away: dealt in as before)
      const same = !!(m.round && this.roundMsg && this.phase !== 'wait' && this.phase !== 'over' && Number(m.round.r) === this.round && JSON.stringify(m.round.list) === JSON.stringify(this.roundMsg.list));
      const fresh = !this.introShown; if (m.round && !same) this.startRound(m.round, true); const f = m.fs && typeof m.fs === 'object' ? m.fs : {};
      for (const id in f) { const F = this.F.get(id), e = f[id]; if (!F || !Array.isArray(e)) continue; if (same && F.alive && !e[0]) this.missedDeath(F); F.alive = !!e[0]; if (finite(e[1])) F.hp = e[1]; if (gunOk(e[3])) F.gun = e[3];
        ['k', 'd', 'a', 'pl', 'df', 'mvp'].forEach((s, j) => { if (finite(e[4 + j])) F[s] = clamp(e[4 + j], 0, 999); }); }
      if (m.sc && typeof m.sc === 'object') this.sc = { R: Number(m.sc.R) || 0, B: Number(m.sc.B) || 0 };
      if (Array.isArray(m.pkOn)) m.pkOn.forEach((v, i) => { if (this.pk[i]) this.pk[i].on = !!v; });
      if (m.ld && typeof m.ld === 'object') this.loadsIn(m.ld); this.cashIn(m.cash);
      if (Array.isArray(m.gl)) for (const i of m.gl.slice(0, 200)) if (Number.isInteger(i)) this.breakGlass(i, true);
      if (Array.isArray(m.drops)) { if (same) { const on = new Set(m.drops.map(e => Array.isArray(e) ? Number(e[0]) : -1)); for (const d of [...this.drops.keys()]) if (!on.has(d)) this.dropNews({ d, on: 0 }); }      // (picked up while we were away)
        for (const e of m.drops.slice(0, SD.DROPS)) if (Array.isArray(e)) this.dropNews({ d: e[0], g: e[1], p: [e[2], e[3]], c: e[4], on: 1 }); }
      if (Array.isArray(m.hist)) this.hist = m.hist.filter(h => Array.isArray(h) && (h[0] === 'R' || h[0] === 'B')).slice(-12).map(h => [h[0], String(h[1] || '').slice(0, 10)]);
      const l = Number(m.left) || 0; if (m.ph === 'live') { this.phase = 'live'; if (!same) this.goAt = this.clock; this.endsAt = this.clock + l; this.closePicker(); } else if (m.ph === 'buy') { this.endsAt = this.clock + l;
        // (in time for the shop: it opens for them too, for what's left of it. And a buy the line lost is put right)
        if (!same && l > 1.5) { this.openPicker(); if (fresh && this.pickOpen) this.introDue = true; } else if (this.asks.length) { this.asks.length = 0; const w = this.mine(); if (w) { this.setLoadout(w.load.P, w.load.S); w.gun = this.my.gun; this.shopRefresh(); } } }
      if (m.bomb && typeof m.bomb === 'object') this.bombNews(m.bomb, true);
      // (come in mid-round: you sit it out and watch, you're in next round)
      const me = this.mine(); if (me && m.ph === 'live' && f[this.me] === undefined) me.alive = false;
      if (m.over && m.ph === 'over') this.gameOver(m.over); return; }
  }
  // everyone's money (the host's word)
  cashIn(c) { if (!c || typeof c !== 'object') return; for (const id in c) { const n = Number(c[id]); if (isFinite(n) && this.F.has(id)) this.cash[id] = clamp(Math.round(n), 0, SD.CASH_MAX); } }
  loadsIn(ld) { for (const id in ld) { const F = this.F.get(id), e = ld[id]; if (!F || !Array.isArray(e)) continue; F.load = { P: gunOk(e[0], 'P'), S: gunOk(e[1], 'S') || FREE_GUN }; } }
  // what someone's carrying now (a buy, a gun picked up off the floor)
  loadNews(m) {
    const id = String(m.id), F = this.F.get(id); if (!F) return;
    // (the host's answer to a buy that's in my hands already. More of mine on the way: theirs is the one that counts)
    if (id === this.me && !this.host && !m.guess && !m.k) { const now = performance.now(); this.asks = this.asks.filter(t => now - t < 5000); this.asks.shift(); if (this.asks.length) return; }
    const P = gunOk(m.p, 'P'), S = gunOk(m.s, 'S') || FREE_GUN; F.load = { P, S }; if (finite(m.c)) this.cash[id] = clamp(Math.round(m.c), 0, SD.CASH_MAX);
    if (F.bot) { F.gun = P || S; return; }
    if (id !== this.me) return;
    if (m.no) { sfx('sd_nocash', null, 0.8); this.toast(m.no === 2 ? 'THE SHOP HAD JUST SHUT' : 'NOT ENOUGH MONEY'); this.setLoadout(P, S); if (F.gun !== this.my.gun) { F.gun = this.my.gun; this.net.send({ t: 'sdGun', g: this.my.gun, c: myCamo(this.my.gun) || undefined }); } this.shopRefresh && this.shopRefresh(); return; }
    const was = { P: this.my.slots.P && this.my.slots.P.g, S: this.my.slots.S && this.my.slots.S.g };
    if (m.k === 'P' || m.k === 'S') { const G = GUN[m.k === 'P' ? P : S]; if (G) { this.giveGun(G.id, G.mag, Math.ceil(G.reserve / 2)); sfx('sd_grab', null, 0.9); this.pop(`${G.icon} PICKED UP THE ${G.name}`, G.col); } }
    else { this.setLoadout(P, S); const nw = P && P !== was.P ? P : S !== was.S ? S : null; if (nw) { const G = GUN[nw]; this.switchTo(G.slot, true); this.my.drawEnd = this.clock + G.draw; sfx('sd_buy', null, 0.9); this.pop(`${G.icon} ${G.name}${G.cost ? ' · ' + money(G.cost) : ''}`, G.col); (this.boughtNow || (this.boughtNow = {}))[G.slot] = { g: G.id, cost: G.cost }; track('sdBuys'); try { if (G.slot === 'P') localStorage.setItem('rs_sd_gun', G.id); } catch (e) {} } }
    F.gun = this.my.gun; this.net.send({ t: 'sdGun', g: this.my.gun, c: myCamo(this.my.gun) || undefined }); this.shopRefresh && this.shopRefresh();
  }
  // a gun on the floor, or gone from it
  dropNews(m) {
    const d = Number(m.d); if (!Number.isInteger(d) || d < 0 || d > 1e6) return; const was = this.drops.get(d);
    if (!m.on) { if (was) { this.grp.remove(was.mesh); this.drops.delete(d); } return; }
    const g = gunOk(m.g); if (!g || !Array.isArray(m.p) || !finite(m.p[0], m.p[1]) || Math.abs(m.p[0]) > 1e3 || Math.abs(m.p[1]) > 1e3) return; if (was) this.grp.remove(was.mesh);
    while (this.drops.size >= SD.DROPS) { const [old, o] = this.drops.entries().next().value; this.grp.remove(o.mesh); this.drops.delete(old); }
    const c = camoOk(m.c), mesh = newGun(g, c); mesh.scale.setScalar(1.2); const y = this.floor(m.p[0], m.p[1]); mesh.position.set(m.p[0], y + 0.06, m.p[1]); mesh.rotation.set(0, Math.random() * 6.28, Math.PI / 2 * 0.95, 'YXZ'); this.grp.add(mesh);
    this.drops.set(d, { d, g, c, x: m.p[0], z: m.p[1], y, mesh, t0: this.clock });
  }
  teamIn(e) { return e[3] === 'B' ? 'B' : 'R'; }
  roundFeed() { this.feed(`\uE01B ROUND ${this.round} · FIRST TO ${this.win}`); }
  startRound(m, late) {
    if (!m || !Array.isArray(m.list)) return;
    this.rep.stop(); this.rep.reset(); this.picsRest = true; restPics(true);      // (the menus' pictures: ~95MB not needed till this is over)
    this.roundMsg = m; this.as = m.as === 'att2' ? 'att2' : 'att'; this.panel.close(true); this.closePicker(); this.endAct();
    const keep = new Map(this.F); this.F.clear();
    for (const e of m.list.slice(0, SD.MAX)) { if (!Array.isArray(e) || e[0] == null) continue;      // (everyone in the round: it was the first 16, from rooms of 12, and in a room of 20 the last four were never dealt in)
      const id = String(e[0]), team = this.teamIn(e), was = keep.get(id);
      const gn = m.gn && typeof m.gn === 'object' ? gunOk(m.gn[id]) : null, c = (k) => was ? was[k] || 0 : 0;
      this.F.set(id, { id, name: String(e[1] || 'PLAYER').slice(0, 22), char: String(e[2] || 'ronnie').slice(0, 20), team, bot: !!e[4], alive: true, hp: SD.HP, gun: gn || (was ? was.gun : FREE_GUN), load: { P: null, S: FREE_GUN }, camo: was ? was.camo : null,
        k: c('k'), d: c('d'), a: c('a'), pl: c('pl'), df: c('df'), mvp: c('mvp'), hs: c('hs'), dmg: c('dmg'), rk: 0, moved: Array.isArray(m.mv) && m.mv.map(String).includes(id) }); }
    this.round = Number(m.r) || 1; this.win = Number(m.win) || this.win; this.half = Number(m.half) || this.half; this.att = m.att === 'B' ? 'B' : 'R';
    if (m.sc && typeof m.sc === 'object') this.sc = { R: Number(m.sc.R) || 0, B: Number(m.sc.B) || 0 };
    if (m.ld && typeof m.ld === 'object') this.loadsIn(m.ld); this.cashIn(m.cash);
    if (Array.isArray(m.hist)) this.hist = m.hist.filter(h => Array.isArray(h) && (h[0] === 'R' || h[0] === 'B')).slice(-12).map(h => [h[0], String(h[1] || '').slice(0, 10)]);
    this.layPicks(m.pk); this.bomb = { st: m.car ? 'carried' : 'none', id: m.car != null ? String(m.car) : null }; this.bombMsg = { ...this.bomb }; this.bombAt = 0; this.boomFx = 0;
    for (const [, D] of this.drops) this.grp.remove(D.mesh); this.drops.clear(); this.clearMarks(); for (const pr of this.projs || []) this.grp.remove(pr.m); this.projs = []; for (const s2 of this.stuck || []) this.grp.remove(s2.m); this.stuck = []; this.dmgLog = []; this.deathCam = null; this.boughtNow = {}; this.asks.length = 0; this.mendGlass();
    this.phase = 'buy'; this.endsAt = this.clock + (Number(m.bt) || SD.BUY_T); this.countN = null; this.goWait = ''; this.warmHold = this.clock + 1;      // (warmHeld below)
    // bots on everyone's game: a puppet each (made once, kept round to round)
    // (the shop opens straight away and they come in behind it, one at a time (botsCome). Each is half a second and more of a phone's work, and PICKING
    // TEAMS stayed up for all of them: twenty seconds on a slow one)
    this.botsDue = [...this.F.values()].filter(f => f.bot && !this.puppets.has(f.id)).map(f => f.id); this.botLast = { pu: null, t: this.clock };
    { const mt = (this.F.get(this.me) || {}).team, L = this.botsDue.map(id => this.F.get(id)); this.handsAhead([...L.filter(f => f.team !== mt), ...L.filter(f => f.team === mt)].map(f => f.char)); }
    for (const [id, pu] of this.puppets) if (!this.F.has(id)) { pu.dispose && pu.dispose(); this.puppets.delete(id); }
    // (last round's dead get up)
    for (const [id] of this.F) { const av = this.avatar(id); if (av && av.down > 1e5) av.down = 0.001; }
    // me: back to my spawn with what I'm carrying (full)
    const me = this.mine(); this.my.ads = false; this.my.adsK = 0; this.cancelReload(); this.my.firing = false; this.my.picked = false; this.my.act = null; this.my.burst = 0; this.my.cyc = null; this.my.crouch = false; this.g.player.ghost = false; this.g.player.sprint = false; this.spect = null;
    if (me) { const sp = m.sp && Array.isArray(m.sp[this.me]) ? m.sp[this.me] : null; if (sp && finite(...sp)) this.respawnAt(sp[0], sp[1], sp[2]); this.setLoadout(me.load.P, me.load.S, true); me.gun = this.my.gun; if (!late) this.openPicker(); this.net.send({ t: 'sdGun', g: this.my.gun, c: myCamo(this.my.gun) || undefined, u: this.saidU = this.undrawn() });
      if (!this.introShown) { this.introShown = true; if (this.pickOpen) this.introDue = true; else this.introBanner(); }      // (not under the shop: when it closes, sndui.js)
      if (me.moved && !late) this.toast(`\uE006 TEAMS EVENED UP: YOU'RE ON ${TEAMS[me.team].short} NOW`); }
    if (m.sp && typeof m.sp === 'object') for (const [id, f] of this.F) if (f.bot && Array.isArray(m.sp[id]) && finite(...m.sp[id])) { const s = m.sp[id], bp = this.botPose.get(id) || {}; Object.assign(bp, { x: s[0], z: s[1], tx: s[0], tz: s[1], yaw: s[2], tyaw: s[2], pitch: 0, fl: 0 }); this.botPose.set(id, bp); }
    this.updateSpeed(); this.lowSnd = 0;
    if (!late) this.roundSplash(m);
    this.roundFeed(); this.coverOff();      // (placed at my team's spot: the PICKING TEAMS screen can go)
  }
  // where I start this round: the round's own spot for me if it's begun (the same as everyone else's game has me), else my team's
  toStart() { const sp = this.roundMsg && this.roundMsg.sp && this.roundMsg.sp[this.me], me = this.mine();
    if (Array.isArray(sp) && finite(...sp)) this.respawnAt(sp[0], sp[1], sp[2]); else { const b = this.M[me && me.team !== this.att ? 'def' : this.attSpot()]; this.respawnAt(b[0], b[1]); } }
  introBanner() { this.introDue = false; this.g.showBanner('SEARCH & DESTROY', 'PLANT IT. DEFUSE IT. NO RESPAWNS'); }
  // (main.js) the background warm-up (emotes.js warmEmotes: everyone's emote props and clothes, a millisecond a frame, each
  // one's shaders built as it's finished) waits while the bomb goes off, through the round's end and for a second into the
  // next: a shader built then is a stutter in the moment everyone's watching (THE BANG built 1 to 4 of them: snd.test.mjs)
  // And all through a live round: one emote's props can be most of a tenth of a second in one go. It carries on in the shop
  warmHeld() { return !this.disposed && (this.phase === 'live' || this.blasting() || this.phase === 'post' || this.clock < (this.warmHold || 0)); }
  goLive() {
    this.goAt = this.clock; this.goWait = ''; this.closePicker(); const me = this.mine(), att = me && me.team === this.att;
    sfx('sd_go', null, 1); this.splash(att ? '#ff9f1c' : '#4fc3ff', att ? `<p>${this.bomb.id === this.me ? '\uE026 YOU\'VE GOT ' + SDW.bomb : 'ATTACK'}</p><h1>GO GO GO!</h1><p>${this.bomb.id === this.me ? 'Get it to site A or B and hold PLANT' : `Get ${SDW.bomb} planted at A or B`}</p>` : '<p>DEFEND</p><h1>HOLD THEM OFF!</h1><p>Guard A and B. If it\'s planted: DEFUSE it</p>', 1800);
    if (this.g.renderer.xr.isPresenting) this.g.showBanner('GO GO GO!', att ? 'PLANT AT A OR B' : 'DEFEND A AND B');
  }
  // ---- hits and kills
  damaged(m) {
    const v = String(m.v), V = this.F.get(v); if (!V) return; const hp = Number(m.hp); if (isFinite(hp)) V.hp = clamp(hp, 0, SD.HP);
    const by = String(m.by || ''), d = clamp(Number(m.d) || 0, 0, 999), z = m.z === 1 || m.z === 2 ? m.z : m.hs ? 1 : 0, hs = z === 1, G = gunAt(m.g) || GUN[(this.F.get(by) || {}).gun] || GUN[FREE_GUN], at = this.headOf(v, new THREE.Vector3());
    const B = this.F.get(by); if (B) B.dmg = (B.dmg || 0) + d;
    if (by === this.me || v === this.me) { this.dmgLog.push({ by, v, d, z, g: G.id, t: this.clock }); if (this.dmgLog.length > 60) this.dmgLog.shift(); }
    if (at) { const p = at.clone().add({ x: 0, y: hs ? 0 : z === 2 ? -1.1 : -0.5, z: 0 }); this.burst(p, hs ? [0xff2020, 0xffd400, 0xffffff] : [G.splat || 0xc62828, G.tr || 0xff5252], hs ? 14 : 8, 1.4); this.splatFloor(at, G, false);
      if (v !== this.me) this.g.words && this.g.words.show((hs ? '\uE06A ' : '') + Math.round(d), at.clone().add({ x: 0, y: 0.35, z: 0 }), hs ? '#f0b440' : z === 2 ? '#c3cad6' : '#fff', 0.14, 0.8); }
    { const hp = Array.isArray(m.p) && m.p.length === 3 && finite(...m.p) ? new THREE.Vector3(...m.p) : null, bl = v3ok(m.bl) ? new THREE.Vector3(...m.bl) : null, sh = this.headOf(by, new THREE.Vector3()); this.hitReact(v, bl || sh || hp, z, hp); this.rep.note({ k: 'hit', v, by, g: G.i, z, from: bl || sh || hp }); }      // (pushed away from the shooter, or the blast, reacting where it landed)
    if (v === this.me) this.hurt(d, m.p, hs, by);
    if (by === this.me && v !== this.me) { this.hitMarker(false, hs); sfx(hs ? 'sd_headshot' : 'sd_hitmark', null, 0.55); track('sdDmg', d); }      // (the marker and its tick: sndui hitMarker; the thwack of it landing under them)
  }
  killed(m) {
    const v = String(m.v), V = this.F.get(v); if (!V) return; V.alive = false; V.hp = 0; V.d = (V.d || 0) + 1; V.acting = null; const by = String(m.by || ''), K = this.F.get(by), hs = !!m.hs;
    const enemy = K && by !== v && K.team !== V.team; if (enemy) { K.k = (K.k || 0) + 1; K.rk = (K.rk || 0) + 1; if (hs) K.hs = (K.hs || 0) + 1; }
    const as = Array.isArray(m.as) ? m.as.slice(0, 4).map(String).filter(a => this.F.has(a)) : []; for (const a of as) this.F.get(a).a = (this.F.get(a).a || 0) + 1;
    const g = gunAt(m.g), why = m.w === 'boom' ? '\uE064\uE047' : m.w === 'left' ? '\uE081' : g ? g.icon : '\uE065';
    this.feedKill(K && by !== v ? K : null, V, why, hs, as.map(a => this.F.get(a)));
    const how = shotHow(g, m.ds, m.o, V.d * 7 + (K ? K.k : 0) + (Number(m.ds) || 0)); { const av = this.avatar(v), r = av && av.c && av.c.rag; if (r) r.hitHow = how; }      // (how it lands: fall, below, and the round's winning kill seen again)
    const at = this.headOf(v, new THREE.Vector3()); if (at) { this.burst(at.clone().add({ x: 0, y: -0.6, z: 0 }), [0xff3b3b, 0xffd400, 0x8d5a32, 0xffffff], 22, 2.2); this.splatFloor(at, g, true); sfx('sd_down', at, 1); }
    { const bp = v3ok(m.bp) ? new THREE.Vector3(...m.bp) : null, from = bp || this.headOf(by, new THREE.Vector3()), z = Number(m.z) || (hs ? 1 : 0); this.fall(v, from, z, !!bp); this.rep.note({ k: 'fall', v, by, g: g ? g.i : -1, hs, w: m.w, from, z, blast: !!bp, how }); }      // (a blast: thrown away from it)
    if (K && K.bot && KILL_LINES[K.char] && Math.random() < 0.55) { const h = this.headOf(by, new THREE.Vector3()); if (h) this.g.words && this.g.words.show(KILL_LINES[K.char], h.add({ x: 0, y: 0.6, z: 0 }), (TEAMS[K.team] || TEAMS.R).col, 0.16, 1.6); }
    if (v === this.me) this.died(K, g, hs, m.w, Number(m.ds) || 0);
    if (enemy && by === this.me) rival(this.net, v, 'sdk'); else if (enemy && v === this.me) rival(this.net, by, 'sdd');
    if (by === this.me && v !== this.me) { this.hitMarker(true, hs); sfx('sd_kill', null, 0.9); track('sdKills'); if (hs) track('sdHs'); if (enemy && g && !g.hand) gunKill(g.id, hs, K.rk); this.pop(`\uE065 ${hs ? 'HEADSHOT! ' : ''}${V.name.replace(/^\uE027 /, '')}`, '#ff5252'); this.multiKill(K.rk); }
    if (as.includes(this.me)) this.pop(`\uE07B ASSIST · ${V.name.replace(/^\uE027 /, '')}`, '#9fe8ff');
    if (this.spect === v) this.doWatch();
  }
  // someone killed while our line was down (the host's state, once we're back): down where they are, no fanfare; if it was
  // me, I'm out for the round. (The counts come from the host's state with it)
  missedDeath(V) {
    V.alive = false; V.hp = 0; V.acting = null; this.fall(V.id, null, 0);
    if (V.id === this.me) this.died(null, null, false, '', 0);
    if (this.spect === V.id) this.doWatch();
  }
  got(m) {
    const i = Number(m.i), p = this.pk[i], by = String(m.by || ''), P = this.F.get(by); if (P && finite(m.hp)) P.hp = clamp(m.hp, 0, SD.HP);
    if (!p) return; p.on = false; const K = PICKS[p.k]; if (!K) return;      // (one this game doesn't have: an older host's, see layPicks)
    const at = new THREE.Vector3(p.x, p.y + 0.5, p.z); this.burst(at, [K.col, 0xffffff], 12, 1.4);
    if (by !== this.me) { sfx('sd_pickup', at, 0.6); return; }
    track('sdPicks');
    if (K.heal) { sfx('sd_heal', null, 1); this.pop(`${K.icon} +${K.heal} \uE028`, '#a8d08d');  }
    else if (p.k === 'ammo') { this.refill(); sfx('sd_ammo', null, 1); this.pop('\uE076 AMMO TOPPED UP', '#f0b440'); }
    if (this.g.renderer.xr.isPresenting) this.g.showBanner(K.icon + ' ' + K.name, K.line);
  }
  // both guns' spare ammo topped up
  refill() { this.stash(); for (const k of ['P', 'S']) { const s = this.my.slots[k]; if (s) s.res = GUN[s.g].reserve; } const c = this.my.slots[this.my.cur]; if (c) { this.my.mag = c.mag; this.my.reserve = c.res; } }
  bombNews(m, quiet) {
    const st = String(m.st || ''); if (!['carried', 'dropped', 'planted', 'defused', 'boom', 'none'].includes(st)) return;
    const was = this.bomb.st, whose = this.bomb.id; this.bomb = { st, id: m.id != null ? String(m.id) : null, p: Array.isArray(m.p) && m.p.length === 2 && finite(...m.p) ? [m.p[0], m.p[1]] : (this.bomb.p || null), s: m.s === 'A' || m.s === 'B' ? m.s : this.bomb.s }; this.bombMsg = { ...this.bomb };
    if (st === 'carried' && this.bomb.id === this.me && was === 'dropped' && !quiet) { sfx('sd_pickup', null, 0.9); this.pop('\uE026 YOU\'VE GOT ' + SDW.bomb, '#ff9f1c'); }
    if (st === 'dropped' && !quiet) { this.feed(`\uE026 ${SDW.bomb}'S BEEN DROPPED`); if (this.myTeam() === this.att) this.pop('\uE026 BOMB DROPPED! PICK IT UP', '#ff9f1c'); }
    if (st === 'planted') { const left = Number(m.left); this.bombAt = this.clock + (isFinite(left) ? left : SD.BOMB_T); this.beepT = 0; const P = this.F.get(this.bomb.id); if (P && !quiet) P.pl = (P.pl || 0) + 1; if (P) P.acting = null;
      if (!quiet) { sfx('sd_planted', null, 1); this.feed(`\uE026 PLANTED AT <b>${this.bomb.s || '?'}</b> by ${this.esc(this.nameOf(this.bomb.id))}`);
        const mine = this.myTeam() === this.att; this.splash(mine ? '#ff9f1c' : '#ff3b3b', mine ? `<p>\uE026 ${SDW.bomb} IS DOWN AT ${this.bomb.s}</p><h1>DEFEND IT!</h1>` : `<p>\uE026 ${SDW.bomb} IS DOWN AT ${this.bomb.s}</p><h1>DEFUSE IT!</h1><p>${SD.BOMB_T} seconds</p>`, 1800);
        if (this.g.renderer.xr.isPresenting) this.g.showBanner('BOMB PLANTED AT ' + this.bomb.s, mine ? 'DEFEND IT' : 'DEFUSE IT'); if (this.bomb.id === this.me) { track('sdPlants'); gunBomb(this.my.gun); } } }
    if (st === 'defused' && !quiet) { this.rep.note({ k: 'defused', by: String(m.by || ''), p: this.bomb.p, s: this.bomb.s, left: Math.max(1, this.bombAt - this.clock) }); sfx('sd_defused', null, 1); const D = this.F.get(String(m.by || '')); if (D) { D.df = (D.df || 0) + 1; D.acting = null; } this.feed(`\uE01A DEFUSED by <b>${this.esc(this.nameOf(String(m.by || '')))}</b>`); if (String(m.by) === this.me) { track('sdDefuses'); gunBomb(this.my.gun); } }
    if (st === 'boom') { if (!quiet) this.rep.note({ k: 'boom', by: this.bomb.id || whose, p: this.bomb.p, s: this.bomb.s }); this.explode(); }
  }
  roundOver(m) {
    const win = m.win === 'B' ? 'B' : 'R'; this.phase = 'post'; this.endAct(); this.my.firing = false; this.lastEnd = m; this.endsAt = this.clock + SD.END_T;
    if (m.sc && typeof m.sc === 'object') this.sc = { R: Number(m.sc.R) || 0, B: Number(m.sc.B) || 0 };
    const why = ['wiped', 'boom', 'defused', 'time'].includes(m.why) ? m.why : 'wiped'; this.hist.push([win, why]); if (this.hist.length > 12) this.hist.shift();
    const before = this.cash[this.me]; this.cashIn(m.cash); const earned = before != null && this.cash[this.me] != null ? this.cash[this.me] - before : 0;
    const mvp = this.F.get(String(m.mvp || '')); if (mvp) mvp.mvp = (mvp.mvp || 0) + 1;
    const me = this.mine(), won = me && me.team === win; sfx(won ? 'sd_win' : 'sd_lose', null, 1); if (won) track('sdRounds'); gunRound(won);
    this.roundEndSplash(win, why, mvp, String(m.mw || '').slice(0, 40), earned, !!m.last, this.rep.cue(win, why, m.last));      // (the kill that won it first, if there was one: sndreplay.js)
    this.feed(`\uE002 ${TEAMS[win].ico} ${TEAMS[win].short} WIN ROUND ${this.round}`);
    if (this.g.renderer.xr.isPresenting) this.g.showBanner(`${TEAMS[win].short} WIN`, `${this.sc.R} – ${this.sc.B}`);
  }
  gameOver(m) {
    if (!m || typeof m !== 'object') return; this.rep.stop(); this.phase = 'over'; this.overMsg = m; this.overAt = this.clock; this.endAct(); this.closePicker();
    if (m.st && typeof m.st === 'object') this.statsIn = m.st; if (m.sc && typeof m.sc === 'object') this.sc = { R: Number(m.sc.R) || 0, B: Number(m.sc.B) || 0 };
    const win = m.win === 'B' ? 'B' : 'R', me = this.mine(), won = me && me.team === win; sfx(won ? 'sd_win' : 'sd_lose', null, 1);
    if (won) track('sdMatch');
    this.splash(TEAMS[win].col, `<p>GAME OVER</p><h1>${TEAMS[win].ico} ${TEAMS[win].short} WIN THE MATCH</h1><div class="sc"><b style="color:${TEAMS.R.col}">${this.sc.R}</b> – <b style="color:${TEAMS.B.col}">${this.sc.B}</b></div><p class="sm">${won ? 'GET IN!' : ('UNLUCKY. NEXT TIME.')}</p>`, 2600);
    this.showEnd();      // (the live HUD goes; the final scoreboard and PLAY AGAIN / back to the lobby or menu)
    if (this.g.renderer.xr.isPresenting) this.g.showBanner('GAME OVER', `${TEAMS[win].short} WIN ${this.sc.R}–${this.sc.B}`);
  }
  // the receipt's lines: the result, your own game, the awards from the host
  summary() {
    const m = this.overMsg || {}, win = m.win === 'B' ? 'B' : 'R', me = this.mine(), st0 = m.st && Array.isArray(m.st[this.me]) ? m.st[this.me] : [], st = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => finite(st0[i]) ? st0[i] : 0);
    const lines = [['MODE', 'SEARCH & DESTROY'], ['WINNERS', `${TEAMS[win].ico} ${TEAMS[win].short}`], ['FINAL SCORE', `${this.sc.R} – ${this.sc.B}`]];
    if (me) lines.push(['YOUR TEAM', TEAMS[me.team].short]);
    lines.push(['KILLS / DEATHS / ASSISTS', `${st[0]} / ${st[1]} / ${st[7]}`], ['HEADSHOTS', st[2]], ['DAMAGE DONE', st[3]], ['PLANTS / DEFUSES', `${st[4]} / ${st[5]}`], ['ROUND MVPS', st[8]], ['PICK-UPS', st[6]]);
    for (const a of (Array.isArray(m.aw) ? m.aw : []).slice(0, 4)) if (Array.isArray(a)) lines.push([`${a[0]} ${a[1]}`, `${String(this.nameOf(String(a[2]))).replace(/^\uE027 /, '')} · ${a[3]}`]);
    lines.push([me && me.team === win ? 'Tommy: "Get in! ...I\'m just trying to help."' : 'Tommy: "We had them. We HAD them."', '']);
    return lines;
  }

  // ------------------------------------------------------------------ my guns: buying, the speed they let me walk at
  // (the shop: ask the host for it)
  pickGun(id) {
    const G = GUN[gunOk(id)]; if (!G) return; if (this.phase !== 'buy') { this.toast('THE SHOP\'S ONLY OPEN AT THE START OF A ROUND'); return; }
    const L = (this.mine() || {}).load || {}; if (L[G.slot] === G.id) { this.switchTo(G.slot); return; }
    if (G.cost > (this.cash[this.me] ?? SD.CASH0) + this.refundFor(G.slot)) { sfx('sd_nocash', null, 0.8); this.toast(`NEED ${money(G.cost)} FOR THE ${G.name}`); return; }
    this.my.picked = true; const slot = this.refundFor(G.slot); this.ask('sdBuy', { g: G.id }); if (!this.host) this.takeNow(G, L, slot);
  }
  // a joiner's buy: in their hands at once, by the host's own sums, not a trip to the host and back later. The host's
  // answer (loadNews) puts it right if it's not what was asked
  takeNow(G, L, back) {
    this.asks.push(performance.now()); const l = { P: L.P, S: L.S, [G.slot]: G.id };
    this.loadNews({ guess: true, id: this.me, p: l.P || '', s: l.S || FREE_GUN, c: (this.cash[this.me] ?? SD.CASH0) + back - G.cost });
  }
  // (a gun bought this round and swapped for another in the same slot comes back: the host does the sums, this is just to let the buy through)
  refundFor(slot) { const b = this.boughtNow && this.boughtNow[slot], L = (this.mine() || {}).load || {}; return b && L[slot] === b.g ? b.cost : 0; }
  dmgAt(id, d) { return falloff(GUN[id] || GUN[FREE_GUN], d); }
  setGun(id, g) { const f = this.F.get(id); if (!f || !gunOk(g)) return; if (f.load && f.load.P !== g && f.load.S !== g && g !== FREE_GUN) return; f.gun = g; f.picked = true; }
  updateSpeed() { const P = this.g.player, G = this.curG(); P.speedMul = G.move * (P.sprint ? 1.3 : 1) * (this.my.adsK > 0.5 ? G.adsMove : 1) * (this.my.crouch ? 0.5 : 1) * (this.my.act ? 0 : 1); }
  // someone else's shot: the tracer and the bang from where they were, and where it landed
  remoteShot(id, m) {
    if (!v3ok(m.a) || !v3ok(m.b)) return; const f = this.F.get(id); if (!f || !f.alive) return; const a = new THREE.Vector3(...m.a), b = new THREE.Vector3(...m.b); if (a.distanceTo(b) > 140) return;
    const G = GUNS[Number(m.g)] || GUN[f.gun] || GUN[FREE_GUN]; f.shotT = this.clock;
    const n = clamp(Number(m.n) || 1, 1, 5); for (let i = 0; i < n; i++) { const e = i ? b.clone().add({ x: (Math.random() - 0.5) * 0.8, y: (Math.random() - 0.5) * 0.5, z: (Math.random() - 0.5) * 0.8 }) : b; this.tracer(a, e, G, false); }
    const dir = b.clone().sub(a).normalize(); this.flash(a, G, dir); this.kick[id] = 1; this.shotSnd(G, a, id); this.rep.note({ k: 'shot', by: id, a, b, g: G.i, n });
    // (where it ended: a mark if that's a wall or the floor, not someone)
    const tr = this.trace(a, dir, a.distanceTo(b) + 0.3, null); if (tr.holes.length && tr.holes[0][0].distanceTo(b) < 0.4) this.impact(tr.holes[0][0], tr.holes[0][1], G);
  }
  remoteAct(id, m) {
    const f = this.F.get(id); if (!f) return; const at = this.headOf(id, new THREE.Vector3()); if (!at) return;
    if (m.k === 'crouch' || m.k === 'sprint') { f[m.k === 'crouch' ? 'cr' : 'sp'] = !!m.on; return; }
    if (m.k === 'reload' && m.on) { { const rg = GUN[f.gun]; sfx('sd_reload', at, 0.6, 'sd_rl_' + f.gun, rg && rg.rtype !== 'shell' ? { endIn: rg.reload } : null); } f.rlT = this.clock; }
    if ((m.k === 'plant' || m.k === 'defuse') && m.on) { sfx(m.k === 'plant' ? 'sd_planting' : 'sd_defusing', at, 0.9); f.actT = this.clock; f.acting = m.k; }
    if (!m.on && m.k !== 'reload') f.acting = null;
  }

  // ------------------------------------------------------------------ plant, defuse, pick-ups, guns on the floor (mine)
  // what the ACT button does right now: plant (the carrier in a site), defuse (a defender at the bomb), take a gun off the floor
  actWhat() {
    const me = this.mine(); if (!me || !me.alive || (this.phase !== 'live' && this.phase !== 'buy')) return null; const h = this.g.player.head;
    if (this.phase === 'live') {
      if (me.team === this.att && this.bomb.st === 'carried' && this.bomb.id === this.me) { for (const L of ['A', 'B']) if (Math.hypot(h.x - this.M[L][0], h.z - this.M[L][1]) < this.M[L][2]) return { k: 'plant', s: L }; }
      if (me.team !== this.att && this.bomb.st === 'planted' && this.bomb.p && Math.hypot(h.x - this.bomb.p[0], h.z - this.bomb.p[1]) < SD.BOMB_R) return { k: 'defuse' }; }
    let best = null, bd = SD.GRAB_R; for (const [d, D] of this.drops) { const dist = Math.hypot(h.x - D.x, h.z - D.z); if (dist < bd) { bd = dist; best = { k: 'grab', d, g: D.g }; } }
    return best;
  }
  startAct() {
    const w = this.actWhat(); if (!w || this.my.act) return;
    if (w.k === 'grab') { if (this.clock > (this.grabT || 0)) { this.grabT = this.clock + 0.5; this.ask('sdGrab', { d: w.d }); } return; }
    const T = w.k === 'plant' ? SD.PLANT_T : SD.DEFUSE_T;
    this.my.act = { k: w.k, s: w.s, t0: this.clock, T, x: this.g.player.head.x, z: this.g.player.head.z }; this.my.ads = false; this.cancelReload(); this.updateSpeed();
    sfx(w.k === 'plant' ? 'sd_planting' : 'sd_defusing', null, 1); this.net.send({ t: 'sdAct', k: w.k, on: 1 });
  }
  endAct() { if (!this.my || !this.my.act) return; this.my.act = null; this.net.send({ t: 'sdAct', k: '', on: 0 }); this.updateSpeed(); }
  actTick() {
    const a = this.my.act; if (!a) return; const w = this.actWhat(); if (!w || w.k !== a.k || (this.actHeld === false)) { this.endAct(); return; }
    if (this.clock - a.t0 >= a.T) { this.my.act = null; this.updateSpeed(); this.net.send({ t: 'sdAct', k: '', on: 0 }); if (a.k === 'plant') this.ask('sdPlant', { s: a.s, p: [r2(this.g.player.head.x), r2(this.g.player.head.z)] }); else this.ask('sdDefuse', {}); }
  }
  // walked over a pick-up (or the dropped bomb, or a gun when you've no primary): ask for it
  pickTick() {
    const me = this.mine(); if (!me || !me.alive || (this.phase !== 'live' && this.phase !== 'buy')) return; const h = this.g.player.head, t = this.clock;
    if (this.bomb.st === 'dropped' && me.team === this.att && this.bomb.p && Math.hypot(h.x - this.bomb.p[0], h.z - this.bomb.p[1]) < SD.BOMB_R && t > (this.askBombT || 0)) { this.askBombT = t + 0.6; this.ask('sdTake', { i: -1 }); }
    if (!this.my.slots.P && this.phase === 'live') { const w = this.actWhat(); if (w && w.k === 'grab' && GUN[w.g].slot === 'P' && t > (this.grabT || 0)) { this.grabT = t + 0.8; this.ask('sdGrab', { d: w.d }); } }
    for (let i = 0; i < this.pk.length; i++) { const p = this.pk[i]; if (!p.on || Math.hypot(h.x - p.x, h.z - p.z) > SD.PICK_R) continue; const K = PICKS[p.k]; if (!K) continue;
      const useful = K.heal ? me.hp < SD.HP : this.ammoLow();
      if (!useful) { if (t > (this.fullT || 0)) { this.fullT = t + 3; this.pop(K.heal ? '\uE028 ALREADY FULL' : '\uE076 AMMO FULL', '#9fb3d9'); } continue; }
      if (t > (p.askT || 0)) { p.askT = t + 0.8; this.ask('sdTake', { i }); } }
  }
  ammoLow() { this.stash(); for (const k of ['P', 'S']) { const s = this.my.slots[k]; if (s && s.res < GUN[s.g].reserve) return true; } return false; }

  // ------------------------------------------------------------------ the bots (the host runs them)
  botSpawn(id, at) {
    const f = this.F.get(id), list = this.roundMsg ? this.roundMsg.list : []; if (!f) return; const sp = at || (this.roundMsg && this.roundMsg.sp && this.roundMsg.sp[id]) || this.spawnFor(id, list, this.att) || [this.M.def[0], this.M.def[1], 0];
    const L = this.H ? this.load(id) : f.load || {}, gun = GUN[L.P] ? L.P : GUN[L.S] ? L.S : GUN[f.gun] ? f.gun : FREE_GUN, G = GUN[gun];
    const b = { id, x: sp[0], z: sp[1], yaw: sp[2] || 0, pitch: 0, path: [], alive: true, gun, mag: G.mag, reserve: G.reserve, reloadT: 0, nextShot: 0, target: null, seeT: 0, think: Math.random() * 0.3, skill: 0.7 + Math.random() * 0.3, hold: null, wait: 0, actT: 0, fl: 0, plan: Math.random() < 0.5 ? 'A' : 'B', strafe: Math.random() < 0.5 ? 1 : -1, stuck: 0, lastHurt: null };
    if (!this.bots) this.bots = new Map(); this.bots.set(id, b); f.gun = gun;
  }
  // (how far one looks for somebody to shoot)
  botSight(G) { return Math.min(SD.SPOT_R, effRange(G) * 1.1) * this.botLvl().range; }
  // (GUN GAME: one with the bat runs at whoever it's after, js/gungame.js. True if it's moved)
  botCharge() { return false; }
  botsUpdate(dt) {
    if (!this.bots || !this.bots.size) return; const nav = this.g.room.nav; if (!nav) return; const t = this.clock;
    // (the attackers' plan: everyone goes to the same site, picked each round)
    if (this.round !== this.planRound) { this.planRound = this.round; this.attSite = Math.random() < 0.5 ? 'A' : 'B'; }
    for (const [id, b] of this.bots) { const f = this.F.get(id); if (!f) continue; b.alive = f.alive; if (!b.alive) { b.fl = 0; continue; }
      b.fl = 0; if (this.phase === 'buy' || this.phase === 'wait' || this.botsFrozen) continue;      // (botsFrozen: the tests hold them still)
      if (this.phase !== 'live') { continue; }
      const G = GUN[b.gun] || GUN.monstor, head = new THREE.Vector3(b.x, this.floor(b.x, b.z) + 1.62, b.z);
      if (b.reloadT && t >= b.reloadT) { const n = Math.min(G.mag - b.mag, b.reserve); b.mag += n; b.reserve -= n; b.reloadT = 0; }
      // look for someone to shoot: the closest enemy it can see, in front of it (or whoever's just shot it)
      if ((b.think -= dt) <= 0) { b.think = 0.18 + Math.random() * 0.1; let best = null, bd = this.botSight(G); const q = new THREE.Vector3();
        for (const [oid, o] of this.F) { if (!o.alive || o.team === f.team || this.blind(oid) || !this.headOf(oid, q)) continue; const d = head.distanceTo(q); if (d > bd) continue;
          const ang = Math.abs(((Math.atan2(-(q.x - b.x), -(q.z - b.z)) - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (ang > 1.25 && b.lastHurt !== oid) continue;
          if (!this.canSee(head, q)) continue; best = oid; bd = d; }
        if (best !== b.target) { b.target = best; b.seeT = t + (0.35 + Math.random() * 0.45) * this.botLvl().react / b.skill; } }
      let moving = false;
      if (b.target) { const q = this.headOf(b.target, new THREE.Vector3()), T = this.F.get(b.target); if (!q || !T || !T.alive) { b.target = null; } else {
        const want = Math.atan2(-(q.x - b.x), -(q.z - b.z)); let dy = want - b.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; b.yaw += dy * Math.min(1, dt * 9);
        const dist = head.distanceTo(q); b.pitch = Math.atan2(q.y - 0.3 - head.y, Math.max(0.1, Math.hypot(q.x - b.x, q.z - b.z)));
        // a little side-step while it fights (not the sniper)
        if (this.botCharge(b, f, G, q, dist, dt, nav)) moving = true; else if (G.id !== 'sausage' && dist > 3) { const sx = Math.cos(b.yaw) * b.strafe, sz = -Math.sin(b.yaw) * b.strafe, nx = b.x + sx * dt * 1.2, nz = b.z + sz * dt * 1.2, k = nav.idx(nx, nz); if (k >= 0 && nav.free[k]) { b.x = nx; b.z = nz; moving = true; } else b.strafe *= -1; if (Math.random() < dt * 0.6) b.strafe *= -1; }
        if (b.mag <= 0) { if (!b.reloadT && b.reserve > 0) { b.reloadT = t + G.reload * (G.rtype === 'shell' ? G.mag * 0.6 : 1); f.rlT = t; this.net.send({ t: 'sdAct', k: 'reload', on: 1, id }); } }
        else if (t >= b.seeT && t >= b.nextShot && !b.reloadT && Math.abs(dy) < 0.25 && dist < Math.min(G.range + 4, effRange(G) * 1.15)) this.botFire(b, f, G, q, dist); } }
      if (!b.target) {
        if (b.mag < G.mag * 0.35 && !b.reloadT && b.reserve > 0) { b.reloadT = t + G.reload * (G.rtype === 'shell' ? (G.mag - b.mag) * 0.6 : 1); f.rlT = t; this.net.send({ t: 'sdAct', k: 'reload', on: 1, id }); }
        moving = this.botMove(b, f, G, dt, nav) || moving;
      }
      b.fl = (b.actT ? 2 : 0) | (b.reloadT ? 4 : 0) | (t - (b.shotAt || -9) < 0.15 ? 1 : 0);
    }
    // the bots' moves out to everyone else (10 a second)
    if (this.online && (this.H.botT -= dt) <= 0) { this.H.botT = 0.1; const out = []; for (const [id, b] of this.bots) out.push([id, r2(b.x), r2(b.z), r2(b.yaw), r2(b.pitch), b.fl]); this.net.send({ t: 'sdBots', b: out, ts: Math.round(performance.now()) }); }      // (ts: when, on our clock, for their playback: main.js smoothPose)
  }
  botFire(b, f, G, q, dist) {
    const t = this.clock, auto = G.modes[0] === 'auto' || G.modes[0] === 'burst'; b.mag--; b.nextShot = t + G.rate * (auto ? 1.15 : 1.6 + Math.random() * 0.6) + (G.cycle || 0) * 0.4; b.shotAt = t;
    const T = this.F.get(b.target), moving = T && T.id === this.me ? (this.g.player.flatMove && Math.hypot(this.g.player.flatMove.x, this.g.player.flatMove.z) > 0.2) : true;
    // (a rocket or a grenade: what it does is where it lands (sndblast.js), so no hit's counted here; it's aimed at them, or
    // lands a few metres off. Slow enough to see coming, and it kills: a bot lands fewer)
    const bk = blastKind(G);
    let dmg = 0, z = -1; const pHit = clamp((0.82 - (dist / Math.min(G.range, effRange(G) * 1.2)) * 0.5 - G.spread * 3 * this.botLvl().spread - (moving ? 0.12 : 0)) * b.skill * this.botLvl().aim * (bk ? 0.65 : 1), 0.05, 0.85);
    for (let n = 0; n < G.pellets; n++) if (Math.random() < pHit) { const r = Math.random(), zz = r < 0.12 ? 1 : r < 0.32 ? 2 : 0; dmg += G.dmg * Math.max(0.25, falloff(G, dist)) * (zz === 1 ? G.hs : zz === 2 ? G.limb : 1); if (z < 0 || zz === 1) z = zz; }
    const from = new THREE.Vector3(b.x - Math.sin(b.yaw) * 0.45 + Math.cos(b.yaw) * 0.18, this.floor(b.x, b.z) + 1.35, b.z - Math.cos(b.yaw) * 0.45 - Math.sin(b.yaw) * 0.18);
    const aim = q.clone().add({ x: 0, y: z === 1 ? 0 : z === 2 ? -1.1 : -0.35, z: 0 }); if (!dmg && bk) { const a = Math.random() * Math.PI * 2, r = 2.8 + Math.random() * 2.6; aim.set(q.x + Math.cos(a) * r, 0, q.z + Math.sin(a) * r); aim.y = this.floor(aim.x, aim.z) + 0.1; }
    else if (!dmg) aim.add({ x: (Math.random() - 0.5) * 1.6, y: (Math.random() - 0.3) * 1.2, z: (Math.random() - 0.5) * 1.6 });
    if (dmg && !this.canSee(from, aim)) dmg = 0;      // (a wall in the way: it stops the shot)
    { const dd = aim.clone().sub(from), L = dd.length(), gi = this.glassOn(from, dd.divideScalar(L), L); if (gi >= 0) { dmg = 0; this.send('sdGlass', { i: gi }); } }      // (a window in the way: the glass takes it, and breaks)
    const end = dmg || (bk && this.canSee(from, aim)) ? aim : from.clone().add(aim.sub(from).normalize().multiplyScalar(this.wallT(new THREE.Ray(from, aim.clone().normalize()), G.range)));
    if (G.proj) { const v = end.clone().sub(from), L = Math.max(0.1, v.length()), tt = L / G.proj.speed; v.divideScalar(tt); v.y += 0.5 * G.proj.grav * tt;      // (aimed so it arrives where it was going)
      this.net.send({ t: 'sdProj', id: b.id, a: [r2(from.x), r2(from.y), r2(from.z)], v: [r2(v.x), r2(v.y), r2(v.z)], g: G.i }); this.remoteProj(b.id, { a: [from.x, from.y, from.z], v: [v.x, v.y, v.z], g: G.i }); }
    else { this.net.send({ t: 'sdShot', id: b.id, a: [r2(from.x), r2(from.y), r2(from.z)], b: [r2(end.x), r2(end.y), r2(end.z)], g: G.i, n: Math.min(5, G.pellets) });
      this.remoteShot(b.id, { a: [from.x, from.y, from.z], b: [end.x, end.y, end.z], g: G.i, n: Math.min(5, G.pellets) }); }
    if (dmg > 0 && !bk) { const T2 = this.bots.get(b.target); if (T2) T2.lastHurt = b.id; this.hostDamage(b.target, b.id, Math.round(dmg), z, from, G, false); }
  }
  // where a bot's going when it isn't fighting
  botMove(b, f, G, dt, nav) {
    const t = this.clock, att = f.team === this.att, carrier = this.bomb.st === 'carried' && this.bomb.id === b.id;
    let goal = null, stay = 1.2;
    if (b.actT) {      // planting or defusing: stood still till it's done
      if (t >= b.actT) { b.actT = 0; f.acting = null; this.net.send({ t: 'sdAct', k: '', on: 0, id: b.id }); if (carrier) this.plantNow(b.id, new THREE.Vector3(b.x, 0, b.z));
        else if (!att && this.bomb.st === 'planted' && this.bomb.p && Math.hypot(b.x - this.bomb.p[0], b.z - this.bomb.p[1]) < SD.BOMB_R + 0.4) this.defuseNow(b.id); }
      return false; }
    const startAct = (k, T) => { b.actT = t + T; f.acting = k; f.actT = t; this.net.send({ t: 'sdAct', k, on: 1, id: b.id }); sfx(k === 'plant' ? 'sd_planting' : 'sd_defusing', new THREE.Vector3(b.x, 1, b.z), 0.8); };
    if (att) {
      if (this.bomb.st === 'planted' && this.bomb.p) { goal = [this.bomb.p[0] + Math.cos(b.yaw0 || (b.yaw0 = Math.random() * 6)) * 3, this.bomb.p[1] + Math.sin(b.yaw0) * 3]; stay = 1.5; }
      else if (this.bomb.st === 'dropped' && this.bomb.p) { goal = this.bomb.p; stay = 0.4; if (Math.hypot(b.x - goal[0], b.z - goal[1]) < SD.BOMB_R) { this.hostBomb({ st: 'carried', id: b.id }); } }
      else if (carrier) { const S = this.M[this.attSite]; goal = [S[0], S[1]]; stay = 0.6; if (Math.hypot(b.x - S[0], b.z - S[1]) < S[2] * 0.6) { startAct('plant', SD.PLANT_T); return false; } }
      else { const S = this.M[this.attSite], cid = this.bomb.id, c = cid ? this.headOf(cid, new THREE.Vector3()) : null; goal = c && this.F.get(cid) && this.F.get(cid).alive ? [c.x + Math.cos(b.strafe * 2 + 1) * 2, c.z + Math.sin(b.strafe * 2 + 1) * 2] : [S[0] + b.strafe * 2.5, S[1] - b.strafe * 1.5]; stay = 2; }
    } else {
      if (this.bomb.st === 'planted' && this.bomb.p) { goal = this.bomb.p; stay = 0.5; if (Math.hypot(b.x - goal[0], b.z - goal[1]) < SD.BOMB_R * 0.7) { startAct('defuse', SD.DEFUSE_T); return false; } }
      else { if (!b.hold || t > b.holdUntil) { const L = b.plan, S = this.M[L], a = Math.random() * Math.PI * 2, r = S[2] + 1 + Math.random() * 3; b.hold = [S[0] + Math.cos(a) * r, S[1] + Math.sin(a) * r]; b.holdUntil = t + 14 + Math.random() * 14; if (Math.random() < 0.3) b.plan = b.plan === 'A' ? 'B' : 'A'; }
        goal = b.hold; stay = 1.2; }
    }
    // a detour for a pick-up close by when it's hurt or low on ammo, or for a better gun lying on the floor
    if (!b.pickGoal && (f.hp < 60 || b.reserve < G.mag) && (b.pickT = (b.pickT || 0) - dt) <= 0) { b.pickT = 2; const want = f.hp < 60 ? 'burger' : 'ammo'; let bi = -1, bd = 9;
      this.pk.forEach((p, k) => { if (p.on && p.k === want) { const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < bd) { bd = d; bi = k; } } }); if (bi >= 0) b.pickGoal = bi; }
    if (b.pickGoal != null) { const p = this.pk[b.pickGoal]; if (!p || !p.on) b.pickGoal = null; else { goal = [p.x, p.z]; stay = 0.3; if (Math.hypot(p.x - b.x, p.z - b.z) < SD.PICK_R) { this.botTake(b, f, b.pickGoal); b.pickGoal = null; } } }
    if (!carrier && b.pickGoal == null && this.H && (b.gunT = (b.gunT || 0) - dt) <= 0) { b.gunT = 1.5; let bd = 7, best = null; for (const [, D] of this.H.drops) { const DG = GUN[D.g], d = Math.hypot(D.x - b.x, D.z - b.z); if (d < bd && DG && DG.cost > G.cost && (DG.slot === 'P' || !this.load(b.id).P)) { bd = d; best = D; } } b.gunGoal = best ? best.d : null; }
    if (b.gunGoal != null && this.H) { const D = this.H.drops.get(b.gunGoal); if (!D) b.gunGoal = null; else { goal = [D.x, D.z]; stay = 0.3; if (Math.hypot(D.x - b.x, D.z - b.z) < SD.GRAB_R) { this.hostGrab(b.id, D.d); b.gunGoal = null; } } }
    if (!goal) return false;
    if (Math.hypot(goal[0] - b.x, goal[1] - b.z) < stay) { b.path = []; if ((b.lookT = (b.lookT || 0) - dt) <= 0) { b.lookT = 1.5 + Math.random() * 2; b.yawT = Math.random() * Math.PI * 2; } let dy = (b.yawT || 0) - b.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; b.yaw += dy * Math.min(1, dt * 2); b.pitch *= 0.9; return false; }
    if (!b.path.length || !b.goal || Math.hypot(b.goal[0] - goal[0], b.goal[1] - goal[1]) > 1.5 || (b.repath = (b.repath || 0) - dt) <= 0) { b.repath = 2; b.goal = goal.slice(); const pa = nav.path(b.x, b.z, goal[0], goal[1]); b.path = pa ? pa.map(v => ({ x: v.x, z: v.y })) : []; }
    if (!b.path.length) return false; const w = b.path[0], dx = w.x - b.x, dz = w.z - b.z, d = Math.hypot(dx, dz), step = SD.BOT_SPEED * G.move * dt;
    if (d <= step) { b.x = w.x; b.z = w.z; b.path.shift(); } else { b.x += dx / d * step; b.z += dz / d * step; }
    if (d > 0.01) { const want = Math.atan2(-dx, -dz); let dy = want - b.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; b.yaw += dy * Math.min(1, dt * 6); b.pitch *= 0.9; }
    return true;
  }
  botTake(b, f, i) { const p = this.pk[i], K = p && PICKS[p.k]; if (!K || !p.on) return; p.on = false; p.back = K.respawn ? this.clock + K.respawn : 0; this.stat(b.id).pk++;
    if (K.heal) f.hp = Math.min(SD.HP, f.hp + K.heal); if (p.k === 'ammo') b.reserve = GUN[b.gun].reserve;
    this.send('sdGot', { i, by: b.id, k: p.k, hp: Math.ceil(f.hp) }); }
  // a bot's body on every game: one of the squad, the same puppet as another player's (its name tag says)
  makePuppet(f) {
    let pu = null; try { pu = this.g.makePuppet ? this.g.makePuppet({ id: f.id, name: f.name, char: f.char, bot: true }) : null; } catch (e) { console.warn('snd puppet', e); }
    // (a bot never emotes: the props of every emote it could do aren't made ahead for it (emotes.js warmEmotes). They were made all
    // through the match, whenever the shop was open: more pictures and shapes held every round)
    if (pu && pu.emote) pu.emote.never = true;
    if (pu) this.puppets.set(f.id, pu); return pu;
  }
  // their hands as measured, fetched before their bodies are made (js/bodyprep.js): the players' as the match is set up, the bots' as they're dealt, the other side's first
  handsAhead(chars) { prepAhead(chars.map(c => (c === 'tommy' ? TOMMY_DEF : SQUAD[c])).filter(d => d && d.model).map(d => modelFor(d).url)); }
  botsIn(n) { const Q = this.botsDue; while (Q && Q.length && n-- > 0) { const f = this.F.get(Q.shift()); if (f && f.bot && !this.puppets.has(f.id)) this.botLast = { pu: this.makePuppet(f), t: this.clock }; } }
  // the next once the last one's whole: the other side first, the nearest of them, then your own (one of yours turning up late does no harm; one of theirs does). A moment between two, for the shop to answer
  // your taps and the gun you've picked to be in your hands. Any still to come at GO go on coming the same way, never all at once (they're there to be
  // hit all along: that's where the host has them, headOf). Nobody who's down: next round
  botsCome() {
    const Q = this.botsDue, L = this.botLast, t = this.clock, buy = this.phase === 'buy', on = !L.pu || !!(L.pu.c && L.pu.c.rag && L.pu.c.rag.mesh);
    if (L.pu && (on || t - L.t > 4)) { L.pu = null; L.t = t; } else if (!on) return;
    if (t - (this.shopTouch ?? -9) < 0.4 || (buy && !this.goWait && this.endsAt - t > 4 && t - L.t < 0.25)) return;
    const my = this.g.player.head, mt = (this.mine() || {}).team, at = new THREE.Vector3(); let k = -1, best = Infinity;
    Q.forEach((id, i) => { const f = this.F.get(id); if (!f || !f.alive) return; const h = this.headOf(id, at), d = (h ? Math.hypot(h.x - my.x, h.z - my.z) : 500) + (f.team === mt ? 1000 : 0) + (isIn(f.char) ? 0 : 3000); if (d < best) { best = d; k = i; } });
    if (k >= 0) { Q.unshift(Q.splice(k, 1)[0]); this.botsIn(1); }
  }
  // NOBODY'S HURT BY A BOT THEY CAN'T SEE: how many of the other side's living this screen has no body for yet; each game tells the others when that changes (sdGun u),
  // and the host's bots leave a player alone till theirs has them all (twenty seconds into the round at most, or, for
  // somebody who arrives or is back in the middle of one, from when they're in: inAt. Till then (newIn) they see nothing at all: forty-five at most). An older game says nothing: it had them all first
  undrawn() { let n = 0; const mt = (this.mine() || {}).team; for (const [id, f] of this.F) { if (id === this.me || !f.alive || f.team === mt) continue; const av = this.avatar(id), g = av && av.c && av.c.rag; if (f.bot ? !(g && g.mesh) : g && !g.mesh) n++; } return n; }
  blind(id) { return this.phase === 'live' && (this.newIn.has(id) ? this.clock - this.inAt.get(id) < 45 : this.clock - Math.max(this.goAt ?? -99, this.inAt.get(id) ?? -99) < 20) && (id === this.me ? this.undrawn() : this.unseen.get(id) || 0) > 0; }
  // (ragdoll.js BEHIND: this game's own bots' bodies made a piece at a time, a frame drawn between two; a finger on the shop's answered first. ONLY the bots': a real player's
  // body is made in one go the moment they're here, as in every other game, so nobody real is ever there and not drawn. Six of them a piece each in turn were all done only at the very end)
  bodyRest(g) {
    if (this.disposed || document.hidden || ![...this.puppets.values(), this.rep.me].some(pu => pu && pu.c && pu.c.rag === g)) return null;
    const frame = () => new Promise(r => { let d = false; const go = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); });
    return this.restLine = (this.restLine || Promise.resolve()).then(async () => { await frame(); for (let i = 0; i < 12 && this.clock - (this.shopTouch ?? -9) < 0.25; i++) await frame(); });
  }
  // a bot's pose, as a player's game would send it: head, which way it looks, its hands (the right one up with the gun)
  botPoseMsg(x, z, yaw, pitch, crouch) {
    const y0 = this.floor(x, z), hy = y0 + 1.62 - (crouch ? 0.45 : 0), cp = Math.cos(pitch), fx = -Math.sin(yaw) * cp, fz = -Math.cos(yaw) * cp, fy = Math.sin(pitch), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    _e.set(pitch, yaw, 0, 'YXZ'); _q.setFromEuler(_e);
    return { h: [x, hy, z], q: [_q.x, _q.y, _q.z, _q.w], l: [x - rx * 0.2 + fx * 0.25, y0 + 1.0 - (crouch ? 0.3 : 0), z - rz * 0.2 + fz * 0.25], rh: [x + fx * 0.45 + rx * 0.16, hy - 0.28 + fy * 0.3, z + fz * 0.45 + rz * 0.16], s: 1, st: 0, flat: 1 };
  }
  puppetsUpdate(dt) {
    for (const [id, pu] of this.puppets) { const f = this.F.get(id); if (!f) continue; let x, z, yaw, pitch;
      if (this.host && this.bots && this.bots.get(id)) { const b = this.bots.get(id); x = b.x; z = b.z; yaw = b.yaw; pitch = b.pitch; if (pu.p && pu.p.buf) pu.p.buf = null; }      // (host now (handed over): its own bots, not what it was sent)
      else { const bp = this.botPose.get(id); if (!bp) continue; const k = Math.min(1, dt * 10); bp.x += ((bp.tx ?? bp.x) - bp.x) * k; bp.z += ((bp.tz ?? bp.z) - bp.z) * k; let dy = (bp.tyaw ?? bp.yaw) - bp.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; bp.yaw += dy * k; x = bp.x; z = bp.z; yaw = bp.yaw; pitch = bp.pitch || 0; }
      if (!finite(x, z, yaw, pitch)) continue;
      // (looking down to plant or defuse, and back up, on a spring: snapped in one frame, the head nodded 35 degrees at once)
      { const st = Math.min(dt, 0.05); f.actV = (f.actV || 0) + (81 * ((f.acting ? 1 : 0) - (f.actP || 0)) - 18 * (f.actV || 0)) * st; f.actP = clamp((f.actP || 0) + f.actV * st, 0, 1); }
      try { pu.update(dt, !this.host && pu.p && pu.p.buf && pu.p.buf.length > 1 ? pu.p.pose : this.botPoseMsg(x, z, yaw, pitch + (-0.6 - pitch) * f.actP, !!f.acting)); } catch (e) { if (!this.puWarn) { this.puWarn = true; console.warn('snd puppet', e); } } }
  }

  // ------------------------------------------------------------------ every frame
  update(dt) {
    dt = Math.min(dt, 0.1); this.clock += dt; const g = this.g, P = g.player, xr = g.renderer.xr.isPresenting, t = this.clock, me = this.mine();
    if (this.botsDue && this.botsDue.length) this.botsCome();
    if (this.online && me && this.phase !== 'wait') { const n = this.undrawn(); if (!n !== !this.saidU) this.net.send({ t: 'sdGun', g: this.my.gun, c: myCamo(this.my.gun) || undefined, u: this.saidU = n }); }
    if (this.host) this.hostUpdate(dt);
    this.coverTick(xr);
    // (the match is over: the final scoreboard is the end screen on a phone or computer, so the receipt card behind it goes)
    if (this.phase === 'over' && !g.renderer.xr.isPresenting && g.director && g.director.receipt && g.director.receipt.visible) g.director.receipt.visible = false;
    else if (this.phase === 'wait' && !this.host && performance.now() >= (this.helloAt || 0)) this.sayHello();
    if (this.phase === 'wait') this.coverCount();
    // (back after the line dropped mid-match: ask the host how things stand. Kills, the bomb, the score said while we were
    // away were never heard: the dead stood about alive on this phone, and its scoreboard was wrong for the rest of the match.
    // Counted while hosting too: a host whose line drops is back as a player (hosting moved on), and has to ask the same)
    this.askBack();
    if ((this.foodT = (this.foodT || 0) - dt) <= 0) { this.foodT = 1; this.clearFood(); }
    this.panel.update(dt);
    const alive = !!(me && me.alive && this.inRound());
    // held at the spawn for the shop; planting or defusing stands you still; out of the round: watching
    this.pin(this.phase === 'buy' || !!this.my.act || (me && !me.alive && this.inRound()) || this.phase === 'post');
    if (this.my.act) this.actTick();
    this.gunTick(dt, alive);
    if ((this.pickT = (this.pickT || 0) - dt) <= 0) { this.pickT = 0.1; this.pickTick(); }
    // the bomb: where it is, and its beeping (faster and faster)
    this.rep.tick(dt); const film = this.rep.on, fdt = dt * this.rep.k;      // (the winning kill, again: everybody's where the film has them, and time's its own)
    this.bombTick(dt);
    // bots, other people's guns, the guns on the floor, the effects
    this.puppetsUpdate(dt); if (!film) this.bodies(dt); this.gunsDraw(dt, me, xr); this.dropsTick(t);
    for (const p of this.pk) if (p.pop) { p.pop += dt * 3; if (p.pop >= 1) p.pop = 0; }
    this.drawPicks(t); this.animFx(fdt); this.projTick(fdt); this.previewTick(dt); if ((this.stepT = (this.stepT || 0) - dt) <= 0) { this.stepT = 0.1; this.stepsTick(); }
    if (xr) this.vrInput(P, me); else { this.drawHud(me); }
    this.screenTick(xr);
    // (the box at the top left goes while the shop's open, while you're scoped in and at the end; back after)
    if (g.banner && (this.my.scoped || this.pickOpen)) g.banner.visible = false;      // (and the big banner in front of you)
    if (P.wrist && P.flatMode && !xr) { const hide = true;      /* (no top-left box in Search & Destroy on a screen: health is the bar at the bottom) */ if (hide && P.wrist.visible) { P.wrist.visible = false; this.wristHid = true; } else if (!hide && this.wristHid) { P.wrist.visible = true; this.wristHid = false; } }
    this.countdown();
    this.laser.visible = xr && alive && this.phase === 'live';
    if (this.laser.visible) { const src = this.vrGun && this.vrGun.parent ? this.vrGun : ((P.hands || []).find(h => h.source && h.handedness === 'right' && h.ctrl) || {}).ctrl; if (src) { src.updateMatrixWorld(true); src.getWorldPosition(this.laser.position); src.getWorldQuaternion(this.laser.quaternion); } else this.laser.visible = false; }
    // out of the round in VR: you're moved to stand by whoever you're watching
    if (me && !me.alive && this.inRound() && xr && this.spect) this.vrOrbit(P); else if (this.orbVR) { this.orbVR = null; P.noTurn = false; }
    if (this.deathCam && this.clock - this.deathCam.t0 >= 2.8) { this.deathCam = null; if (!this.spect) this.doWatch(true); }      // (the look at who got you's over: watching your team)
    if (me && !me.alive && this.inRound() && !this.spect && !this.deathCam && (this.watchT = (this.watchT || 0) - dt) <= 0) { this.watchT = 1; this.doWatch(true); }
    // near death the world goes muffled, your ears ringing
    // (it comes with the hit and eases off over a few seconds to a touch of it: nothing gives you your health back but a
    // burger, so it used to sit on every sound and voice for the rest of the round (the owner's iPad, 2026-12-22). The
    // heartbeat and the red edge carry on)
    if (me && me.hp < (this.hpWas ?? me.hp)) this.hurtT = t; this.hpWas = me ? me.hp : 0;
    { const low = alive && me.hp < 30 ? (0.25 + 0.6 * (30 - me.hp) / 30) * (0.2 + 0.8 * Math.exp(-Math.max(0, t - (this.hurtT || 0) - 1) / 1.5)) : 0, mk = alive ? Math.max(low, this.deafNow()) : 0;      // (nearly dead, or deafened by a bang: sndblast.js)
      if (Math.abs(mk - (this.muffK || 0)) > 0.04 || (!mk && this.muffK)) { this.muffK = mk; setMuffle(mk); } }
    // the low health warning: a heartbeat
    if (alive && me.hp < 50 && (this.lowSnd = (this.lowSnd || 0) - dt) <= 0) { this.lowSnd = 1.1; sfx('sd_heartbeat', null, 0.6); }
  }
  // the guns on the floor: lying there turning slowly, a glint so you spot them
  askBack() { if (!this.online) return; const n = this.net.drops || 0; if (this.netDrops == null) this.netDrops = n;
    else if (n !== this.netDrops && this.net.status === 'on') { this.netDrops = n; if (!this.host && this.phase !== 'wait' && this.phase !== 'over') this.net.send({ t: 'sdHello', to: this.net.hostId || undefined }); } }      // (main.js calls it the moment we're back in, too: see prophunt.js)
  dropsTick(t) { for (const [, D] of this.drops) { D.mesh.rotation.y = (D.t0 || 0) + t * 0.6; D.mesh.position.y = D.y + 0.08 + Math.sin(t * 3 + D.d) * 0.02; } }
  // a name tag that would be drawn over the HUD: anyone right beside you, or close enough for a big tag up in the top
  // corners (the top-left box and the map, the corner's buttons). Far off, a tag's small: it's left be
  tagInTheWay(av, my, cam = this.g.camera) {
    const t = av.tag; if (!t) return false; t.getWorldPosition(_tg); const d = Math.hypot(_tg.x - my.x, _tg.z - my.z); if (d < 1.6) return true; if (d > 6 || this.g.renderer.xr.isPresenting) return false;
    _tg.project(cam); if (_tg.z > 1) return false; const x = (_tg.x + 1) / 2, y = (1 - _tg.y) / 2, k = 1.6 / d;      // (the tag's half-size on screen, roughly, as a share of the screen)
    return y - k * 0.12 < 0.36 && (x - k * 0.25 < 0.42 || x + k * 0.25 > 0.7);
  }
  // everyone's body drawn right: the dead laid out, nobody hidden; enemies' name tags hidden (no seeing them through walls)
  bodies(dt = 1 / 60) {
    const round = this.inRound(), mt = this.myTeam(), me = this.mine(), my = this.g.player.head, h = new THREE.Vector3();
    // (someone who came in mid-round sits it out, out of sight, till the next one: that's them too, on their own game)
    if (this.online) for (const [id, p] of this.net.players) if (!this.F.has(String(id)) && p.avatar) p.avatar.impHidden = round;
    if (round && !this.mine()) { this.g.player.ghost = true; const sb = this.g.selfBody && this.g.selfBody(); if (sb) sb.impHidden = true; }
    const look = (this.lookT = (this.lookT || 0) - 1) <= 0; if (look) this.lookT = 8;
    for (const [id, f] of this.F) { const av = this.avatar(id); if (!av) continue;
      if (id === this.me) { av.impHidden = !!(round && !f.alive); continue; }
      // the dead: on the floor where they fell (a ragdoll, flung the way the shot went), or laid out if they can't ragdoll
      av.impHidden = false; av.impBody = !!(round && !f.alive && !(av.down > 0));
      if (round && !f.alive && av.down > 1e5 && av.c && av.c.rag && av.c.rag.restWhenStill) av.c.rag.restWhenStill(dt);      // (settled: left as they lie, no physics till they're up again: ragdoll.js)
      // name tags: team-mates always (their tag is theirs); enemies red, and only while you can see them
      const enemy = round && mt && f.team !== mt;
      if (look && enemy && f.alive && this.headOf(id, h)) f.seen = this.canSee(my, h);
      const close = this.tagInTheWay(av, this.viewCamNow ? this.viewCamNow.position : my, this.viewCamNow || this.g.camera);      // (right beside you, or near and up in the top corners: a tag would sit on the HUD)
      av.impRed = !!enemy; av.tagTeam = mt && TEAMS[f.team] ? (f.team === mt ? TEAMS.B.col : TEAMS.R.col) : TEAMS[f.team] ? TEAMS[f.team].col : null;      // (the tag in their side's colour, as you see it: your team-mates always blue, the enemy always red, whichever team you're on (the owner, 2026-12-07: red team-mates beside red enemies was confusing); their own colour a dot by the name: main.js drawTag)
      if (av.tag) av.tag.visible = (!enemy || (f.alive && f.seen)) && !(round && !f.alive) && !this.pickOpen && !(this.spect === id && this.viewCamNow) && !close; }
    this.teamMarks();
  }
  // your side, marked: over each team-mate's head a little chevron in your colour (seen through walls, faint, so you know
  // where they are; enemies get nothing through walls). No arm bands or rings on anyone (the owner's call, 2026-12-06):
  // the name tags (an enemy's red), the chevrons, the scoreboard's colours and the map tell the teams apart
  teamMarks() {
    if (!this.allyTex) {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 6; g.beginPath(); g.moveTo(8, 18); g.lineTo(32, 44); g.lineTo(56, 18); g.lineTo(46, 12); g.lineTo(32, 28); g.lineTo(18, 12); g.closePath(); g.stroke(); g.fill();
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; this.allyTex = tx; this.allies = []; }
    const mt = this.myTeam(), round = this.inRound(), h = new THREE.Vector3(); let a = 0;
    for (const [id, f] of this.F) { if (id === this.me || !round || !f.alive) continue;
      if (mt && f.team === mt && !(this.spect === id && this.viewCamNow) && this.headOf(id, h)) { let sp = this.allies[a]; if (!sp) { sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.allyTex, transparent: true, depthTest: false, depthWrite: false, opacity: 0.7 })); sp.renderOrder = 11; this.grp.add(sp); this.allies[a] = sp; }
        const d = Math.max(1, this.hd(h, this.g.player.head)), s2 = 0.12 + d * 0.012; sp.visible = !this.pickOpen && !this.my.scoped; sp.material.color.setHex(TEAMS.B.hex); sp.scale.set(s2, s2, 1); sp.position.set(h.x, h.y + 0.62 + d * 0.01, h.z); a++; } }
    for (let i = a; i < this.allies.length; i++) this.allies[i].visible = false;
  }
  // someone hit (everyone's game): their body reacts to where (a head snaps back, a body shot staggers, a leg buckles)
  hitReact(v, from, z, hitAt) {
    if (v !== this.me) this.flinchOf(this.avatar(v), this.headOf(v, new THREE.Vector3()), from, z, hitAt);
  }
  flinchOf(av, at, from, z, hitAt) {
    if (!av || !av.c || !av.c.flinch || !at) return;
    const dir = from ? at.clone().sub(from) : new THREE.Vector3(0, 0, 1); dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1); dir.normalize();
    // (where it landed, in their own frame: which side of them, so the right shoulder jerks for a hit on the right)
    const r = av.c.rag, p = hitAt && isFinite(hitAt.x) ? hitAt : null, yaw = r && isFinite(r.yaw) ? r.yaw : 0;
    const side = p ? Math.sign((p.x - at.x) * Math.cos(yaw) - (p.z - at.z) * Math.sin(yaw)) || 1 : Math.random() < 0.5 ? -1 : 1;
    try { av.c.flinch(dir, z === 1 ? 1.0 : z === 2 ? 0.45 : 0.6, hitKick(z, side)); } catch (e) {}
  }
  // down for good this round: a ragdoll falling the way the shot pushed them (it stays down till the next round)
  fall(v, from, z, blast) { return v !== this.me && this.knockDown(this.avatar(v), from, z, blast, this.headOf(v, new THREE.Vector3())); }
  knockDown(av, from, z, blast, head) {
    if (!av || !av.c || !av.c.knockOut || !av.c.rag || !av.c.rag.parts) return false;
    try { const r = av.c.rag, cp = r.parts.chest && r.parts.chest.body.position, at = cp ? new THREE.Vector3(cp.x, cp.y, cp.z) : head || new THREE.Vector3();
      const dir = from ? at.clone().sub(from) : new THREE.Vector3(0, 0, 1); dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1); dir.normalize();      // (from the shooter to the body as it's drawn)
      av.emote && av.emote.stop && av.emote.stop(); av.c.knockOut('hit'); av.down = 1e6; av.gunHold = null;
      // (how they go down is js/falls.js: a headshot over like a plank, the body folded up and shoved back, a shoulder spun round, the legs from under
      // them, a blast thrown up off their feet and over. The way they were going never carries them on at whoever shot them (a bot running at you
      // fell on you), and nothing of the way down a stride was on is kept (it folded onto its knees and tipped over onto you: tests/snd "mid-stride").
      // They stay down: sat up after a tap they slump over. hitHow: how hard, and where on them (killed); a body that hasn't been told, by the dice)
      const how = r.hitHow || shotHow(null, from ? at.distanceTo(from) : 0, null, z || 0), o = how.o, up = z === 1 ? 'head' : z === 2 ? (o ? 'uLegL' : how.s < 0 ? 'uLegR' : 'uLegL') : 'chest'; r.hitHow = null;
      const pel = r.parts.pelvis.body.position, feet = pel.y - (r.standHeight || 0.9);
      return fell(r, { part: up, at: o && z !== 2 ? { x: pel.x + o[0], y: feet + o[1], z: pel.z + o[2] } : null, s: o || z ? undefined : how.s, x: dir.x, z: dir.z, k: blast ? 1.95 : how.k, dead: true }); } catch (e) { return false; }
  }
  // the bomb: on the carrier's back, going down in front of them as they plant, on the floor where it was dropped,
  // planted and blinking with the seconds on its clock, a laptop by it while it's defused, gone
  bombTick(dt) {
    const then = this.rep.bombThen(), B = then ? then.b : this.bomb, m = this.bombMesh, t = this.clock; let show = false;
    const car = B.id ? this.F.get(B.id) : null, planting = B.st === 'carried' && car && car.alive && (B.id === this.me ? !!(this.my.act && this.my.act.k === 'plant') : car.acting === 'plant');
    if (B.st === 'carried' && B.id && this.inRound()) { const h = this.headOf(B.id, new THREE.Vector3());
      if (h && car && car.alive && B.id !== this.me) { const av = this.avatar(B.id), yaw = av && av.yaw != null ? av.yaw : (this.botPose.get(B.id) || (this.bots && this.bots.get(B.id)) || {}).yaw || 0;
        // (in the carrier's own left hand, their body's fingers round it (grips.js 'bomb'): the arm carries it at their side, the
        // gun in the right. Till 2.31.407 it floated at their hip with nobody holding it)
        const rag = av && av.c && av.c.rag, now = performance.now(); m.scale.setScalar(BOMB_HELD[planting ? 1 : 0]);
        if (this.bombRag && this.bombRag !== rag) { releaseItem(this.bombRag, 'lArmL'); this.bombRag = null; }
        if (rag && rag.mode === 'anim' && holdItem(rag, 'lArmL', m, 'bomb')) { holdsPost(rag); av.carry = now; this.bombRag = rag; }
        else if (planting) { const k = clamp((t - (car.actT || t)) / SD.PLANT_T, 0, 1); m.position.set(h.x - Math.sin(yaw) * 0.55, this.floor(h.x, h.z) + 0.25 * (1 - k) + 0.02, h.z - Math.cos(yaw) * 0.55); m.rotation.set(0, yaw + Math.PI, 0); m.scale.setScalar(1); }
        else { m.position.set(h.x + Math.sin(yaw) * 0.32, h.y - 0.75, h.z + Math.cos(yaw) * 0.32); m.rotation.set(0, yaw, 0); } show = true; } }
    else if ((B.st === 'dropped' || B.st === 'planted' || B.st === 'defused') && B.p) { m.position.set(B.p[0], this.floor(B.p[0], B.p[1]) + 0.02, B.p[1]); m.scale.setScalar(1); if (B.st === 'dropped') m.rotation.set(0.3, t * 0.8, 0.2); else m.rotation.set(0, 0, 0); show = true; }
    if (this.bombRag && !(show && B.st === 'carried')) { releaseItem(this.bombRag, 'lArmL'); this.bombRag = null; }      // (let go of: dropped, planted or dead: the fingers open off it)
    m.visible = show && B.st !== 'boom';
    // (a beam of light up from it once it's down: dropped (orange) or planted (red, pulsing))
    this.bombBeam.visible = show && (B.st === 'dropped' || B.st === 'planted');      // (no ring on the floor round it: the owner's call)
    if (this.bombBeam.visible) { this.bombBeam.position.set(m.position.x, m.position.y, m.position.z); this.bombBeam.material.color.setHex(B.st === 'dropped' ? 0xff9f1c : 0xff3b3b); this.bombBeam.material.opacity = B.st === 'planted' ? 0.6 + 0.4 * Math.sin(t * 8) : 1; }
    // its clock: the seconds left when it's planted (red), dashes otherwise
    const left = B.st === 'planted' ? Math.max(0, then ? then.left : this.bombAt - t) : -1, face = B.st === 'planted' ? `00:${String(Math.ceil(left)).padStart(2, '0')}` : B.st === 'defused' ? 'OFF' : planting ? '*'.repeat(1 + Math.floor((t * 4) % 4)) : '--:--';
    if (face !== this.faceWas && (m.visible || planting)) {      // (in your own hands too, planting it)
      this.faceWas = face; this.face.draw(face); }
    if (B.st === 'planted') { const gap = this.beepGap(left);
      if ((this.beepT = (this.beepT || 0) - dt) <= 0) { this.beepT = gap; sfx('sd_beep', m.position, left < 5 ? 1 : 0.75); this.bombLight.visible = true; this.blinkT = 0.07; }
      if ((this.blinkT = (this.blinkT || 0) - dt) <= 0) this.bombLight.visible = false; }
    else this.bombLight.visible = planting ? Math.sin(t * 20) > 0 : B.st === 'carried' || B.st === 'dropped' ? Math.sin(t * 4) > 0 : false;
    // whoever's defusing it (players and bots, you too) lies flat on the floor by it, typing on a laptop: their body
    // prone (main.js SquadPuppet.proneOut), the laptop between their head and the bomb; your own view drops down to it
    let n = 0; const xr = this.g.renderer.xr.isPresenting;
    for (const [id, f] of this.F) { const mine = id === this.me, av = mine && then ? this.rep.meAv() : this.avatar(id);
      const on = B.st === 'planted' && B.p && (then ? this.rep.defusing(id) : f.alive && this.inRound() && (mine ? !!(this.my.act && this.my.act.k === 'defuse') && !xr : f.acting === 'defuse'));
      const h = on ? (then ? this.rep.headOf(id, _lap) : mine ? this.g.player.head : this.headOf(id, _lap)) : null; if (!h) { if (av) av.prone = null; continue; }
      let dx = h.x - B.p[0], dz = h.z - B.p[1], d = Math.hypot(dx, dz); if (d < 0.05) { dx = 0; dz = 1; d = 1; } dx /= d; dz /= d;
      const hd = Math.max(d, 0.75), nav = this.g.room.nav;
      // (someone else's body: turned round the bomb, if it needs to be, to lie on clear floor, not through a wall or a table)
      if (!mine && nav) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const c = Math.cos(a), sn = Math.sin(a), ux = dx * c - dz * sn, uz = dx * sn + dz * c;
        if ([0, 0.6, 1.2, 1.7].every(e => { const k = nav.idx(B.p[0] + ux * (hd + e), B.p[1] + uz * (hd + e)); return k >= 0 && nav.free[k]; })) { dx = ux; dz = uz; break; } }
      const hx = B.p[0] + dx * hd, hz = B.p[1] + dz * hd, yaw = Math.atan2(-dx, -dz), back = mine ? 0.9 : 0.68;      // (your own body a little further back: your eyes are where you were stood)
      if (av) av.prone = { x: hx + dx * back, z: hz + dz * back, yaw };
      let L = this.laptops[n]; if (!L) { L = new THREE.Group(); L.add(itemMesh('laptop')); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.19), this.lapScr), a = LAPTOP_LID;
        sc.position.set(0, 0.018 + 0.11 * Math.cos(a) + 0.007 * Math.sin(a), -0.12 - 0.11 * Math.sin(a) + 0.007 * Math.cos(a)); sc.rotation.x = -a; L.add(sc); L.name = 'sd laptop'; this.grp.add(L); this.laptops[n] = L; }
      n++; L.visible = true; L.position.set(hx - dx * 0.28, this.floor(hx, hz) + 0.005, hz - dz * 0.28); L.rotation.set(0, yaw + Math.PI, 0); }
    for (let i = n; i < this.laptops.length; i++) this.laptops[i].visible = false;
  }
  // the time between the bomb's beeps: a second when it's just planted, faster and faster to a tenth at the end
  beepGap(left) { const k = clamp(left / SD.BOMB_T, 0, 1); return 0.1 + 0.9 * Math.pow(k, 1.4); }
  vrInput(P, me) {
    const pad = (hand) => { const h = (P.hands || []).find(h => h.source && h.handedness === hand); return h; }, R = pad('right'), L = pad('left'), gp = (h) => h && h.source && h.source.gamepad;
    const press = (key, h, i) => { const g2 = gp(h), on = !!(g2 && g2.buttons[i] && g2.buttons[i].pressed), was = this.btnWas[key]; this.btnWas[key] = on; return [on && !was, on]; };
    const [trigDown, trig] = press('trig', R, 0), [aDown] = press('a', R, 4), [bDown, bHeld] = press('b', R, 5), [yDown] = press('y', L, 5), [xDown] = press('x', L, 4), [, stick] = press('rs', R, 3);
    this.boardHeld(stick);      // (hold the right stick in: the scoreboard; the left one's sprint)
    if (this.panel.open) return;
    if (!me) return;
    // crouching in a headset is crouching for real: duck (your head well down from standing) and you're crouched
    if (me.alive && P.head) { const hy = P.head.y - this.floor(P.head.x, P.head.z), c = this.my.crouch ? hy < 1.3 : hy < 1.15; if (c !== !!this.my.crouch) { this.my.crouch = c; this.updateSpeed(); } }
    if (!me.alive && this.inRound()) { if (aDown || trigDown) this.doWatch(); return; }
    if (this.phase === 'buy' && (yDown || aDown)) { this.openPicker(); return; }
    if (yDown) this.cycleMode();
    this.my.firing = trig && this.phase === 'live'; if (trigDown) this.fire();
    if (aDown) this.doReload();
    if (xDown) this.swapGun();
    // a flick of the gun down and back (the controller pointing at the floor, fast) reloads too
    if (R && R.ctrl) { R.ctrl.getWorldQuaternion(_q); const dy = new THREE.Vector3(0, 0, -1).applyQuaternion(_q).y, was = this.flickY ?? dy; this.flickY = dy; if (dy < -0.85 && was - dy > 0.12) this.doReload(); }
    const w = this.actWhat(); if (bDown && w && w.k === 'grab') this.startAct();
    this.actHeld = bHeld; if (bHeld && !this.my.act && w && w.k !== 'grab') this.startAct(); if (!bHeld && this.my.act) this.endAct();
  }
  // out of the round in a headset: you stand 2.3m from whoever you're watching, facing them, and the right stick steps you
  // round them (Imposter's WATCH orbit, in the snap turn's 30° steps so nobody's sick); a new player: you start where you are
  vrOrbit(P) {
    const q = this.posOf(this.spect, new THREE.Vector3()); if (!q) return; const R = (P.hands || []).find(h => h.source && h.handedness === 'right'), gp = R && R.source.gamepad, ax = gp ? (gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0]) || 0 : 0;
    let o = this.orbVR; P.noTurn = true; const dir = P.camera.getWorldDirection(_w), face = Math.atan2(-dir.x, -dir.z);
    if (!o || o.id !== this.spect) { o = this.orbVR = { id: this.spect, a: Math.atan2(P.head.x - q.x, P.head.z - q.z), ready: true }; P.rotateAroundHead(o.a - face); }
    if (o.ready && Math.abs(ax) > 0.7) { o.ready = false; const st = -Math.sign(ax) * Math.PI / 6; o.a += st; P.rotateAroundHead(st); } else if (Math.abs(ax) < 0.3) o.ready = true;
    const e = orbitEye(o.a, 0, q, 2.3, 0); if (Math.hypot(e.x - P.head.x, e.z - P.head.z) > 0.25) this.respawnAt(e.x, e.z);
  }
  doWatch(quiet) {
    const mt = this.myTeam(), live = [...this.F.values()].filter(f => f.id !== this.me && f.alive && (!mt || f.team === mt)), pool = live.length ? live : [...this.F.values()].filter(f => f.id !== this.me && f.alive);
    this.deathCam = null; if (!pool.length) { this.spect = null; return; } const i = pool.findIndex(f => f.id === this.spect); this.spect = pool[(i + 1) % pool.length].id; if (!quiet) this.toast('WATCHING ' + this.nameOf(this.spect).replace(/^\uE027 /, ''));
  }
  // out of the round on a phone or computer: first a look at whoever got you (the camera closing in on them), then
  // watching a team-mate over their shoulder
  viewCam() {
    const g = this.g, P = g.player, me = this.mine(); if (this.rep.cam) return (this.viewCamNow = this.rep.cam);      // (the winning kill: sndreplay.js)
    if (!P.flatMode || g.renderer.xr.isPresenting || !me || me.alive || !this.inRound()) { this.viewCamNow = null; return null; }
    const cam = this.tcam || (this.tcam = new THREE.PerspectiveCamera(60, 1, 0.05, 200));
    const dc = this.deathCam; if (dc && this.clock - dc.t0 < 2.8) { const h = this.headOf(dc.by, new THREE.Vector3()); if (h) { const k = clamp((this.clock - dc.t0) / 2.2, 0, 1), from = dc.at, look = h.clone().add({ x: 0, y: -0.1, z: 0 });
        cam.position.copy(from).lerp(look, 0.55 * k * k * (3 - 2 * k)); cam.position.y = Math.max(cam.position.y, from.y - 0.2); const d = look.clone().sub(cam.position); if (d.length() > 1.2) { cam.lookAt(look); }
        cam.aspect = g.camera.aspect; cam.fov = 60 - 22 * k; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.viewCamNow = cam; return cam; } }
    else if (dc) { this.deathCam = null; if (!this.spect) this.doWatch(true); }
    if (!this.spect) { this.viewCamNow = null; return null; }
    // watching a team-mate: Imposter's WATCH orbit round them (your look turns the camera round them: drag, the mouse; it starts
    // behind them, looking their way), kept out of the walls; or VIEW: through their eyes
    const h = this.headOf(this.spect, new THREE.Vector3()), q = this.lookOf(this.spect); if (!h || !q) return null;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q), fp = this.specFP, piv = h.clone().add({ x: 0, y: -0.3, z: 0 }); let want;
    if (fp) want = h.clone().addScaledVector(fwd, 0.22).add({ x: 0, y: 0.02, z: 0 });
    else { if (this.specWas !== this.spect || this.orbWas !== this.spect) { this.orbWas = this.spect; P.flatYaw = Math.atan2(-fwd.x, -fwd.z) - P.rig.rotation.y; P.flatPitch = -0.3; }
      P.flatPitch = clamp(P.flatPitch, -1.25, 0.3); want = orbitEye(P.flatYaw + P.rig.rotation.y, P.flatPitch, piv, 2.3, this.floor(h.x, h.z) + 0.35);
      const r = new THREE.Ray(piv.clone(), want.clone().sub(piv).normalize()), L0 = want.distanceTo(piv), d = Math.max(0.3, Math.min(L0, this.wallT(r, L0) - 0.15)); want.copy(r.origin).addScaledVector(r.direction, d); }
    if (!this.camWas || this.camWas.distanceTo(want) > 3 || this.specWas !== this.spect) this.camWas = want.clone(); else this.camWas.lerp(want, 0.6); this.specWas = this.spect;
    if (fp) { const qs = this.camQ || (this.camQ = q.clone()); qs.slerp(q, 0.35); cam.position.copy(this.camWas); cam.quaternion.copy(qs); } else { this.camQ = null; cam.position.copy(this.camWas); cam.lookAt(piv); }
    cam.aspect = g.camera.aspect; cam.fov = 68; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.viewCamNow = cam; return cam;
  }
  // which way someone's looking (a bot's turn and tilt; a player's head)
  lookOf(id) { const f = this.F.get(id); if (!f) return null; if (f.bot) { const b = this.host && this.bots && this.bots.get(id) ? this.bots.get(id) : this.botPose.get(id); if (!b) return null; _e.set(b.pitch || 0, b.yaw, 0, 'YXZ'); return new THREE.Quaternion().setFromEuler(_e); }
    const p = this.net.players.get(id); return p && p.pose && Array.isArray(p.pose.q) && finite(...p.pose.q) ? new THREE.Quaternion(...p.pose.q) : null; }
  esc(t) { return String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])); }
  // the state of play (the tests, the wrist)
  hudState() { const me = this.mine(); return { phase: this.phase, round: this.round, win: this.win, sc: { ...this.sc }, att: this.att, team: me && me.team, alive: !!(me && me.alive), hp: me ? me.hp : 0, gun: this.my.gun, slot: this.my.cur, mag: this.my.mag, reserve: this.my.reserve, reloading: !!this.my.reloadEnd, ads: this.my.adsK, mode: this.fireMode(), cash: this.cash[this.me] || 0, bomb: this.bomb.st, left: Math.max(0, this.endsAt - this.clock) }; }
  dispose() {
    const g = this.g; this.disposed = true; if (this.picsRest) { this.picsRest = false; restPics(false, this.net.char || 'ronnie'); } if (BEHIND.rest === this.restFn) BEHIND.rest = null; if (foodRest.hold === this) { foodRest.hold = null; newWant.food = true; if (this.g.player.bellyModel) this.g.player.bellyModel.rest(false); } try { this.closePicker(); } catch (e) {} this.panel.close(true); if (this.panel.wrap) this.panel.wrap.remove(); if (this.panel.mesh) g.scene.remove(this.panel.mesh); if (this.panel.dot) g.scene.remove(this.panel.dot);
    g.scene.remove(this.grp); for (const [, pu] of this.puppets) { try { pu.dispose && pu.dispose(); } catch (e) {} } this.puppets.clear();
    this.mendGlass(); this.disposeGuns(); this.disposeFx(); setMuffle(0); if (this.wristHid && g.player.wrist && !document.body.classList.contains('gameover')) g.player.wrist.visible = true;
    for (const [id] of this.F) { const av = id === this.me ? (g.selfBody && g.selfBody()) : (this.net.players.get(id) || {}).avatar; if (av) { av.impHidden = false; av.impBody = false; av.tagTeam = null; av.prone = null; av.proneK = 0; av.proneAt = null; if (av.tag && id !== this.me) av.tag.visible = true; } }
    this.rep.dispose(); this.disposeUI();
    for (const k in this.handlers) this.net.on[k] = this.prevOn[k]; this.net.on.leave = this.leaveWas;
    const mp = g.mp; if (mp) mp.noPunch = false; g.player.noGrab = false; g.player.ghost = false; g.player.speedMul = 1; g.player.camLift = 0; g.player.lyingDown = false; g.player.noTurn = false;
    if (g.player.flatGrip && this.gripHid) g.player.flatGrip.visible = true; if (this.fov0 != null && g.camera) { g.camera.fov = this.fov0; g.camera.updateProjectionMatrix(); }
  }
}
Object.assign(SearchDestroy.prototype, GUNSYS, FX, UI, WORLD, BLASTS);
