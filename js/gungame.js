// GUN GAME (the owner's pick: "Every kill gives you the next gun. First to get through them all wins."): SEARCH & DESTROY's
// second game, on its three maps, with its guns, its look, its bodies and its referee (js/snd.js, which this is built on).
// Everybody's for themselves, 1 to 20, bots filling the map. Every gun there is, easiest to hardest, and then the ping pong
// bat (js/gunbat.js), hand to hand: a kill with that wins it.
//   - Any kill moves you on a gun, whatever did it; only the last one has to be the bat. The bat's always on you (BAT, E): it
//     takes one good whack from right up close, and whoever gets it drops a gun as well. Your own rocket on yourself costs
//     nothing. No bomb, no shop, no money, no guns on the floor: ammo boxes and health kits, and a full gun each time you're back
//   - Down for BACK_T, then up again somewhere nobody alive can see (spot())
//   - THE HOST DECIDES: every hit's checked as Search & Destroy's are, the kill says where both of them are on the ladder now
//     (sdKill sk), and everybody's game keeps everybody's step on its own list (F), so if the host leaves, whoever takes over
//     carries on from exactly there. Somebody whose line dropped and is back within the game gets theirs again (away)
//   - ggBack { id, p }: they're back, here. ggList { l, ld, fs, sp }: who's in it, the whole list (somebody's come or gone; a
//     bot makes way, or takes the place). Joining half way: straight in, on the lowest step anybody's on
//   - THE NEXT GUN'S ALWAYS READY: every gun's shape is made in this order as the level loads (js/gunsahead.js gunsInOrder),
//     your hands' hold on each comes from a file (js/fpfits), the shaders are built in the get-ready. An iPhone keeps only the
//     close-up shapes of the guns round your step (js/gunshelf.js)
import * as THREE from 'three';
import { sfx } from './audio.js';
import { SearchDestroy, SD } from './snd.js';
import { GUN, HP, PICKS, SDW } from './sndkit.js';
import { BAT } from './gunbat.js';
import { SQUAD } from './squad.js';
import { soonest } from './latecomers.js';
import { roomNum } from './roomopts.js';
import { reportGame } from './stats.js';
import { endLine } from './rivals.js';
import { gunsInOrder } from './gunsahead.js';
import { count, gunRound } from './progress.js';
import { put, back, backAll, low } from './gunshelf.js';
import { svg } from './menuart.js';
import { pcolDot, pcolOf } from './pcolors.js';
import { rr, txt } from './impgames.js';
import { narrator } from './narrator.js';

// the ladder: what's easy to get somebody with first, what takes some doing last
export const STEPS = ['monstor', 'cheese', 'gravy', 'baguette', 'brown', 'beans', 'scotch', 'rpg', 'flamer', 'ketchup', 'mustard', 'xbow', 'sausage', 'bat'];
export const LAST = STEPS.length - 1;
export const GG = { READY: 6, TIME: 600, BACK_T: 2.2, SAFE: 1, FAR: 8, EYES: 1.3, REACH: 2.2, WIDE: 0.95, HIT_AT: 0.12, SWING: 0.45, NEAR: 3.6 };
const IOS = (() => { try { return new URLSearchParams(location.search).has('gglow') || /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); } catch (e) { return false; } })();
const r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), finite = (...v) => v.every(n => typeof n === 'number' && isFinite(n));
const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const nm = (f) => String((f && f.name) || '').replace(/^\uE027 /, ''), pic = (c) => `./assets/portraits/${esc(String(c || 'ronnie').replace(/[^a-z0-9_]/gi, ''))}.webp${window.FACE_V || ''}`;
const turn = (d) => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const place = (p) => (Array.isArray(p) && p.length >= 3 && finite(p[0], p[1], p[2]) && Math.abs(p[0]) < 1e3 && Math.abs(p[1]) < 1e3 ? p : null);
const stepOk = (n) => (Number.isFinite(Number(n)) ? clamp(Math.round(Number(n)), 0, LAST) : 0);
const ord = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] || 'TH');
const fmt = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion();
// (no round to win, so no winning kill to watch again: js/sndreplay.js's place, empty)
const NO_REP = { on: null, k: 1, cam: null, me: null, busy: () => false, note() {}, stop() {}, reset() {}, tick() {}, bombThen: () => null, cue: () => false, meAv: () => null, dispose() {} };

const CSS = `
#sd-top .gg { display: flex; align-items: center; justify-content: center; gap: 4px; padding: 0 8px; min-width: 50px; font-size: 21px; white-space: nowrap; text-shadow: 0 2px 0 rgba(0,0,0,.45); } #sd-top .gg em { font: 900 10px Arial, sans-serif; opacity: .8; align-self: flex-end; padding-bottom: 9px; margin-left: -2px; }
#sd-top .gg.st { background: linear-gradient(180deg, #ffd27a, #f0b440 55%, #d2912a); color: #1b1433; text-shadow: none; } #sd-top .gg.st.pop { animation: sdtmpop .5s cubic-bezier(.2,1.8,.4,1); }
#sd-top .gg.ld { background: linear-gradient(180deg, #ff8a5a, #ff5a3d 55%, #d8402a); } #sd-top .gg.ld.me { background: linear-gradient(180deg, #7ed68a, #43b45a 55%, #2f9046); } #sd-top .gg.ld img { width: 26px; height: 26px; border-radius: 50%; border: 2px solid #fff3d6; object-fit: cover; background: #222; flex: none; }
#sd-top .mid.gm { flex: 1; min-width: 0; padding: 0 7px; } #sd-top .mid.gm b { font-size: 12px; white-space: nowrap; line-height: 1.15; } #sd-top .mid.gm b.l { font-size: 10px; } #sd-top .mid.gm small { font-size: 8px; } #sd-top .mid.gm.hurry small { color: #ff9f1c; }
#sd-top .lad { display: flex; gap: 2px; padding: 0 3px; } #sd-top .lad i { flex: 1; height: 6px; border-radius: 3px; background: rgba(6,10,34,.72); box-shadow: inset 0 0 0 1px rgba(255,243,214,.55); } #sd-top .lad i.d { background: #f0b440; } #sd-top .lad i.n { background: #fff3d6; height: 8px; margin-top: -1px; } #sd-top .lad i.t { background: #ff5a3d; } #sd-top .lad i.d.t { background: #ff5a3d; }
body.gungame #sd-top { max-width: 64vw; width: max-content; } body.gungame #sd-top .bar { width: 100%; box-sizing: border-box; } body.gungame #sd-note .role.lead { color: #f0b440; } body.gungame #sd-note .role.top { color: #a8d08d; }
#sd-ui .act.bat { background: #d8402a; } body.gg-bat #sd-ammo .num, body.gg-bat #sd-ammo u { visibility: hidden; } body.gg-bat #sd-ammo .num { height: 0; } body.gungame #sd-ammo .sl, body.gungame #sd-ui .watch { display: none !important; }
#sd-splash .ggs { display: flex; align-items: center; justify-content: center; gap: 12px; } #sd-splash .ggs div { min-width: 0; } #sd-splash .ggf { width: 74px; height: 74px; border-radius: 50%; border: 4px solid #f0b440; object-fit: cover; background: #222; flex: none; } #sd-splash h1 { white-space: normal; }
@media (max-aspect-ratio: 1/1) and (max-width: 700px) { #sd-splash .ggf { width: 42px; height: 42px; border-width: 3px; } #sd-splash p.nx { font-size: 12px !important; line-height: 1; margin: 0 !important; } #sd-splash p.nx b { font-size: 1.1em; } }
#sd-end.gg .win { display: flex; align-items: center; gap: 12px; padding: 8px 10px; border-radius: 14px; background: linear-gradient(180deg, rgba(34,53,138,.96), rgba(6,10,34,.96)); border: 3px solid #f0b440; text-align: left; } #sd-end.gg .win img { width: 74px; height: 74px; border-radius: 50%; border: 4px solid #f0b440; object-fit: cover; background: #222; flex: none; }
#sd-end.gg .win div { min-width: 0; } #sd-end.gg .win small { display: block; font-size: 11px; color: #c3cad6; letter-spacing: .06em; } #sd-end.gg .win h2 { margin: 0; font-size: clamp(20px, 6.2vw, 32px); line-height: 1.1; color: #f0b440; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } #sd-end.gg .win span { display: block; font-size: 12px; line-height: 1.3; }
#sd-end.gg td.p, #sd-board.gg td.p { color: #c3cad6; width: 1%; padding-right: 2px; } #sd-end.gg td.g, #sd-board.gg td.g { color: #f0b440; } #sd-end.gg tr.w td { background: rgba(240,180,64,.28); } #sd-board.gg td.g .rsi, #sd-end.gg td.g .rsi { font-size: 1.1em; } #sd-board.gg table, #sd-end.gg table { border-left: 0; }
body.gungame.sd-over #touch { visibility: hidden; }
@media (max-height: 600px) and (min-aspect-ratio: 1/1) { body.gungame #sd-splash { max-height: calc(100vh - 116px); width: min(420px, 50vw); } body.gungame #sd-splash > div { padding: 6px 12px; border-width: 3px; } body.gungame #sd-splash .ggf { width: 44px; height: 44px; border-width: 3px; } body.gungame #sd-splash h1 { font-size: 22px; } body.gungame #sd-splash p { margin: 2px 0; font-size: 12px; } body.gungame:has(#sd-splash.on) #sd-feed { visibility: hidden; } }
@media (max-height: 520px) and (min-aspect-ratio: 1/1) { #sd-end.gg .win { padding: 4px 10px; } #sd-end.gg .win img { width: 44px; height: 44px; border-width: 3px; } #sd-end.gg .win h2 { font-size: 20px; } #sd-end.gg .win span { display: none; } }
@media (max-width: 340px) and (max-aspect-ratio: 1/1) { body.gungame #sd-splash { top: calc(max(10px, env(safe-area-inset-top)) + 102px); max-height: calc(30vh - 94px); } #sd-ui .act.bat { margin-bottom: -5px; } #sd-top .gg { min-width: 40px; padding: 0 5px; font-size: 18px; gap: 3px; } #sd-top .gg.ld img { width: 20px; height: 20px; } #sd-top .mid.gm b { font-size: 10px; } #sd-top .mid.gm b.l { font-size: 8.5px; } #sd-top .mid.gm small { font-size: 7px; letter-spacing: 0; } #sd-top .mid.gm { padding: 0 4px; } #sd-end.gg th .lg { display: none; } #sd-end.gg th .sh { display: inline; } #sd-end.gg .win img { width: 56px; height: 56px; } #sd-end.gg .win span { font-size: 11px; } }
`;

export class GunGame extends SearchDestroy {
  get gg() { return true; }
  constructor(g) { super(g); document.body.classList.add('gungame'); this.shelfT = 0; }

  // ------------------------------------------------------------------ what Search & Destroy has and this doesn't
  newRep() { return NO_REP; }
  buildWorld() { this.sites = {}; this.buildPicks(); this.buildLaser(); }
  bombTick() {} bombNews() {} openPicker() {} pickGun() {} marks() {} roundFeed() {} introBanner() { this.introDue = false; } loadNews() {} dropNews() {} roundOver() {} cashIn() {} hostBuy() {} hostGrab() {} hostPlant() {} hostDefuse() {} hostCheckEnd() {}
  mapWords() { return { title: '\uE092 GUN GAME', key: '\uE052 YOU' }; }
  mapMarks() { const P = this.g.player; return [{ k: 'me', x: P.head.x, z: P.head.z, col: '#a8d08d', yaw: this.camYaw(), t: 'YOU' }]; }
  coverWords() { return { ico: GUN.bat.icon, name: 'GUN GAME', h: 'GET READY…', vs: `<b>${STEPS.length} GUNS</b>`, vr: `${STEPS.length} GUNS. FIRST THROUGH THEM ALL WINS`, p: 'Putting everybody somewhere daft' }; }
  // (every gun made in the order they're earned: no shop, so no pictures)
  gunsFirst() { gunsInOrder(STEPS, (id) => { if (IOS && !this.disposed && !this.wanted().has(id)) put(id, this.gunsOut()); }).catch((e) => console.warn('gun game guns', e)); }
  fpPrefit() { super.fpPrefit(STEPS); }
  buildUI() {
    super.buildUI(); const st = document.createElement('style'); st.id = 'gg-style'; st.textContent = CSS; document.head.appendChild(st); this.ggStyle = st; this.boardEl.classList.add('gg'); this.endEl.classList.add('gg'); this.B.act.setAttribute('aria-label', 'Hit them with the bat'); }
  disposeUI() { super.disposeUI(); if (this.ggStyle) this.ggStyle.remove(); document.body.classList.remove('gungame', 'gg-bat'); }
  dispose() { super.dispose(); if (IOS) backAll(); }

  // ------------------------------------------------------------------ the ladder
  teamIn(e) { return String(e[0]); }      // (everybody's a side of their own: not their team, so somebody to shoot)
  // (everybody's step, from the host: the round's own message, somebody joining, the state after a dropped line)
  loadsIn(ld) { for (const [id, f] of this.F) { const n = ld[id]; if (n === undefined) continue; f.st = stepOk(n); f.load = { P: STEPS[f.st], S: 'bat' }; if (!(f.gun === 'bat' && id !== this.me && !f.bot)) f.gun = STEPS[f.st]; } }
  load(id) { const f = this.F.get(id); return { P: STEPS[f ? f.st || 0 : 0], S: 'bat' }; }
  ranks() { return [...this.F.values()].sort((a, b) => (b.st || 0) - (a.st || 0) || (b.k || 0) - (a.k || 0) || (a.d || 0) - (b.d || 0) || String(a.name).localeCompare(String(b.name))); }
  // somebody's on a different gun now
  stepTo(f, n) {
    n = stepOk(n); const was = f.st || 0; f.load = { P: STEPS[n], S: 'bat' }; if (n === was) return; f.st = n; f.wasG = STEPS[was]; f.wasT = this.clock;
    if (f.id === this.me) { this.popT = this.clock; if (f.alive) this.armMe(); } else if (f.gun !== 'bat' || f.bot || n === LAST) f.gun = STEPS[n];
    if (this.host && f.bot) this.botArm(f);
    if (n === LAST && was < LAST) this.lastGun(f);
  }
  // the narrator, on a phone or a computer (in VR the same words are a banner, and that's read out already: main.js showBanner)
  tell(t) { if (!this.g.renderer.xr.isPresenting) narrator.say(t); }
  // LAST GUN, for everybody
  lastGun(f) {
    const mine = f.id === this.me; sfx('sd_multi', null, 1); this.tell('LAST GUN'); this.feed(`${GUN.bat.icon} LAST GUN: <b>${esc(nm(f))}</b>`, mine);
    if (this.g.renderer.xr.isPresenting) { this.g.showBanner('LAST GUN', mine ? 'GET ONE WITH THE BAT' : nm(f)); return; }
    if (this.scr) return;      // (you're down, reading who got you: it's in the list at the side)
    this.splash('#f0b440', `<div class="ggs"><img class="ggf" src="${pic(f.char)}" alt=""><div><h1>LAST GUN</h1><p>${mine ? 'ONE WITH THE BAT AND YOU WIN' : `${esc(nm(f))} NEEDS ONE WITH THE BAT`}</p></div></div>`, 2000);
  }

  // ------------------------------------------------------------------ my guns: this step's, and the bat
  armMe() {
    const me = this.mine(), my = this.my, g = STEPS[me ? me.st || 0 : 0], G = GUN[g]; my.slots = { P: { g, mag: G.mag, res: G.reserve }, S: { g: 'bat', mag: 1, res: 0 } };
    if (my.sw && my.cur === 'S' && !G.hand) { my.whack = true; return; }      // (got them with the bat: the swing's finished first)
    my.cur = null; this.switchTo('P', true); my.drawEnd = this.clock + Math.min(G.draw, 0.4); this.tellGun();
  }
  tellGun() { const me = this.mine(); if (me) me.gun = this.my.gun; this.net.send({ t: 'sdGun', g: this.my.gun, u: this.saidU || 0 }); }
  setLoadout() { this.my.sw = null; this.my.whack = false; this.armMe(); }
  setGun(id, g) { const f = this.F.get(id); if (!f || typeof g !== 'string') return; if (g === 'bat' || g === STEPS[f.st || 0]) f.gun = g; }
  swapGun() { if (this.my.sw || STEPS[(this.mine() || {}).st || 0] === 'bat') return; super.swapGun(); }
  hitGun(from, S, g) { const s = STEPS[S.st || 0]; return GUN[g === 'bat' || (g === S.wasG && this.clock - (S.wasT || 0) < 1.5) ? g : s]; }      // (the gun they'd only just moved on from: that hit was on its way)
  // BAT (E, or a tap on it): out, round, and back to the gun you had
  whack() {
    const my = this.my; if (!this.canShoot() || my.sw || this.clock < (my.batT || 0)) return; this.g.player.sprint = false; my.nextShot = 0; my.burst = 0;
    if (my.gun !== 'bat') { my.whack = true; my.firing = false; this.switchTo('S', true); my.drawEnd = 0; } this.swing();
  }
  swing() {
    const my = this.my, t = this.clock; if (my.sw || t < my.nextShot) return false; my.nextShot = my.batT = t + BAT.rate; my.lastShot = t; my.sw = { t0: t, T: GG.SWING, hit: false };
    sfx('whoosh', null, 0.6); this.net.send({ t: 'sdAct', k: 'swing', on: 1 }); return true;
  }
  swingTick(alive) {
    const my = this.my, s = my.sw; if (!s) return; if (!alive || my.gun !== 'bat') { my.sw = null; my.whack = false; return; } const t = this.clock - s.t0;
    if (!s.hit && t >= GG.HIT_AT) { s.hit = true; this.swingLand(); } if (t < s.T) return; my.sw = null; if (my.whack) { my.whack = false; my.cur = null; this.switchTo('P'); my.drawEnd = this.clock + 0.22; this.tellGun(); }
  }
  // who it lands on: the one nearest the middle of your view, within an arm and a bat, nothing solid in between
  inReach(from, dir, by, reach = GG.REACH) {
    let best = null, bs = 1e9; for (const [id, f] of this.F) { if (id === by || !f.alive || !this.headOf(id, _a)) continue; const dx = _a.x - from.x, dz = _a.z - from.z, d = Math.hypot(dx, dz); if (d > reach || Math.abs(_a.y - from.y) > 1.6) continue;
      const a = d < 0.35 ? 0 : Math.abs(turn(Math.atan2(-dx, -dz) - Math.atan2(-dir.x, -dir.z))); if (a > GG.WIDE + (d < 1 ? 0.3 : 0)) continue; if (!this.canSee(from, _a) && !this.canSee(from, _b.copy(_a).setY(_a.y - 0.6))) continue; const s = a + d * 0.3; if (s < bs) { bs = s; best = { id, p: _a.clone().setY(_a.y - 0.12) }; } }
    return best;
  }
  swingLand() {
    const ray = this.aimRay(); if (!ray) return; const P = this.g.player, from = _c.copy(P.head), hit = this.inReach(from.clone(), ray.direction, this.me);
    for (const h of P.hands || []) if (h.handedness === 'right') h.pulse && h.pulse(hit ? 1 : 0.3, 70);
    if (hit) { sfx('thwack', hit.p, 1); this.hitMarker(false, false, true); this.ask('sdHit', { v: hit.id, d: BAT.dmg, hs: 0, z: 0, g: 'bat', p: [r2(hit.p.x), r2(hit.p.y), r2(hit.p.z)] }); return; }
    const gi = this.glassOn(ray.origin, ray.direction, 1.7); if (gi >= 0) this.ask('sdGlass', { i: gi });
  }
  gunTick(dt, alive) { super.gunTick(dt, alive); this.swingTick(alive); }
  actWhat() { const me = this.mine(); return me && me.alive && this.phase === 'live' && (this.my.gun !== 'bat' || this.my.whack) ? { k: 'bat' } : null; }
  startAct() { if (this.actWhat()) this.whack(); }
  inHand(f) { return f.sw0 != null && this.clock - f.sw0 < 0.6 ? 'bat' : f.gun; }      // (somebody else's whack: the bat's in their hand for as long as it takes)
  remoteAct(id, m) { if (m && m.k === 'swing') { const f = this.F.get(id); if (!f || !f.alive) return; f.sw0 = this.clock; f.shotT = this.clock; const at = this.headOf(id, _a); if (at) sfx('whoosh', at.clone(), 0.6); return; } super.remoteAct(id, m); }
  died(K, g, hs, why) {
    this.my.firing = false; this.my.ads = false; this.my.sw = null; this.my.whack = false; this.cancelReload(); sfx('sd_dead', null, 1); this.backAt = this.clock + GG.BACK_T; const who = K && K.id !== this.me ? K : null, bat = g && g.hand;
    const verb = bat ? 'BATTED' : g ? SDW.verb[g.id] || (g.slot === 'S' ? 'SHOT' : 'GUNNED DOWN') : 'OUT', me = this.mine(), n = me ? me.st || 0 : 0;
    this.splash('#ff5252', `${who ? `<div class="imgs"><img src="${pic(who.char)}" alt=""></div>` : ''}<h1>${verb}${who ? ' BY ' + esc(nm(who).toUpperCase()) : '!'}</h1><p>${bat && n > 0 ? `THAT'S A GUN DROPPED: ${GUN[STEPS[n - 1]].icon} ${GUN[STEPS[n - 1]].name}` : g ? `${g.icon} ${g.name}${hs ? ' · \uE06A HEADSHOT' : ''}` : ''}</p><p class="nx">BACK IN <b>${Math.round(GG.BACK_T)}</b></p>`, GG.BACK_T * 1000 + 1500, 'recap');
    if (!this.downs || Math.random() < 0.25) this.tell('BACK IN A MOMENT'); this.downs = (this.downs || 0) + 1;      // (the first time and now and then: you're down a lot in this)
    if (this.g.renderer.xr.isPresenting) this.g.showBanner(verb + (who ? ' BY ' + nm(who).toUpperCase() : ''), 'BACK IN A MOMENT');
    this.spect = null; this.deathCam = who && this.g.player.flatMode && !this.g.renderer.xr.isPresenting ? { by: who.id, at: this.g.player.head.clone(), t0: this.clock } : null;
  }

  // ------------------------------------------------------------------ the host
  // how many in it: Search & Destroy's own full teams, more if there are more people than that
  full(n) { return clamp(Math.max((this.M.team || 5) * 2, n), 2, SD.MAX); }
  newBot() {
    const H = this.H, taken = new Set([...this.F.values()].map(f => f.char).concat(H.bots.map(b => b.char), this.roster().map(p => p.char)));
    const ch = soonest(Object.keys(SQUAD).filter(c => !SQUAD[c].playerOnly && !/^p\d+$/.test(c) && !taken.has(c)))[0] || 'tommy', b = { id: 'bot' + (H.botN++), char: ch, name: '\uE027 ' + ((SQUAD[ch] && SQUAD[ch].name) || 'Tommy').toUpperCase() }; H.bots.push(b); return b;
  }
  newH() { return { r: 1, sc: {}, att: '', team: {}, bots: [], botN: 0, stats: {}, hits: {}, picks: [], cash: {}, dmgBy: {}, rs: {}, streak: {}, hist: [], dropN: 0, drops: new Map(), pj: new Map(), back: new Map(), clockT: 0, botT: 0, held: 0, T: Math.round(GG.TIME * clamp(roomNum('len') || 1, 0.6, 1.6)) }; }
  hostStart() {
    const H = this.H = this.newH(), humans = this.roster().slice(0, SD.MAX); this.bots = new Map(); while (humans.length + H.bots.length < this.full(humans.length)) this.newBot();
    const list = [...humans.map(p => [String(p.id), String(p.name).slice(0, 20), p.char, 0, 0]), ...H.bots.map(b => [b.id, b.name, b.char, 0, 1])], sp = {}, ld = {}, at = [];
    for (const e of shuffle(list.slice())) { const s = this.spot(at); sp[e[0]] = s; at.push(new THREE.Vector3(s[0], this.floor(s[0], s[1]) + 1.62, s[1])); ld[e[0]] = 0; }
    H.picks = this.hostLayPicks(); H.ends = H.due = this.clock + GG.READY; this.send('sdRound', { r: 1, list, ld, sp, pk: H.picks.map(p => [p.k, p.x, p.z]), bt: GG.READY });
    for (const b of H.bots) this.botSpawn(b.id, sp[b.id]);
  }
  // SOMEWHERE NOBODY CAN SEE: a clear bit of floor that can be walked to, well away from everybody living, that no line from any of
  // their heads reaches (theirs to your head or your legs). Lidl's shelves can be seen over, so with ten people in there isn't a
  // spot like it in the shop: then behind everybody's back, and if there's nowhere like that either, the fewest eyes on it, a
  // person's counting for far more than a bot's. Looked for a few spots a frame while somebody's down (`look`), the best kept
  // (`pool`) and looked at again as they come back, so it's never a long frame. -> [x, z, which way: the most open]
  heads(but) {
    const L = []; for (const [id, f] of this.F) if (id !== but && f.alive) { const h = this.headOf(id, new THREE.Vector3()); if (!h) continue; const q = id === this.me ? this.g.camera.getWorldQuaternion(_q) : this.lookOf(id); if (q) { _c.set(0, 0, -1).applyQuaternion(q); h.yaw = Math.atan2(-_c.x, -_c.z); } h.who = f.bot ? 1 : 5; L.push(h); }
    return L.sort((a, b) => b.who - a.who);
  }
  // what a spot's worth: 0 = nobody could see it and nobody's near (most: worse than this is no use, stop looking)
  eyesOn(x, z, heads, most = Infinity) {
    let c = 0, seen = 0; const y = this.floor(x, z), hi = _a.set(x, y + 1.62, z), lo = _b.set(x, y + 0.6, z);
    for (const h of heads) { const d = Math.hypot(h.x - x, h.z - z); if (d < GG.FAR) c += (GG.FAR - d) * (d < 3 ? 4 : 1); if (c >= most) break;
      if (!this.canSee(h, hi) && !this.canSee(h, lo)) continue; const w = h.who || 1; if (h.yaw === undefined || Math.abs(turn(Math.atan2(-(x - h.x), -(z - h.z)) - h.yaw)) < GG.EYES) { c += w * 40 * clamp(1.3 - d / 40, 0.5, 1); seen++; } else c += w * 2; if (c >= most) break; }
    return { x, z, c, seen, t: this.clock };
  }
  look(n, heads) {
    const nav = this.g.room.nav; if (!nav) return; if (!this.cells) { const R = (this.lpRoutes || this.findRoutes()).reach; this.cells = []; for (let k = 0; k < R.length; k++) if (R[k]) this.cells.push(k); }
    const P = this.pool = (this.pool || []).filter(p => this.clock - p.t < 2.5); for (let i = 0; i < n && this.cells.length; i++) { const k = this.cells[Math.floor(Math.random() * this.cells.length)], q = nav.center(k), most = P.length < 8 ? Infinity : P[P.length - 1].c, r = this.eyesOn(q.x, q.y, heads, most);
      if (r.c < most) { P.push(r); P.sort((a, b) => a.c - b.c); if (P.length > 8) P.pop(); } }
  }
  spot(heads, n = 24) {
    const M = this.M; let best = null; for (const p of this.pool || []) { const r = this.eyesOn(p.x, p.z, heads, best ? best.c : Infinity); if (!best || r.c < best.c) best = r; } if (!best || best.c > 0) { this.pool = null; this.look(best ? 8 : n, heads); const p = this.pool && this.pool[0]; if (p && (!best || p.c < best.c)) best = p; } this.pool = null;
    if (!best) return [M.def[0], M.def[1], 0]; this.spotSeen = best.seen; const o = new THREE.Vector3(best.x, this.floor(best.x, best.z) + 1.4, best.z); let yaw = 0, far = -1;
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2, w = this.wallT(new THREE.Ray(o, new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a))), 30); if (w > far) { far = w; yaw = a; } } return [r2(best.x), r2(best.z), r2(turn(yaw))];
  }
  hostUpdate(dt) {
    if (this.hostWait(dt)) return; const H = this.H, t = this.clock; if (!H) return;
    if (this.phase === 'buy' && (H.held || t >= H.ends) && !this.holdGo(H, t)) { H.ends = t + H.T; this.send('sdGo', { rt: H.T }); }
    else if (this.phase === 'live') { for (const p of this.pk) if (!p.on && p.back && t >= p.back) { p.back = 0; this.send('sdPk', { i: this.pk.indexOf(p), on: 1 }); }
      if (H.back.size) this.look(3, this.heads());
      for (const [id, at] of H.back) if (t >= at) { H.back.delete(id); const f = this.F.get(id); if (f && !f.alive) this.send('ggBack', { id, p: this.spot(this.heads(id)) }); break; }      // (one a frame: the looking round for somewhere to put them)
      if (t >= H.ends) { const w = this.ranks()[0]; if (w) this.hostWin(w.id, 'time'); return; } }
    else if (this.phase === 'over' && !this.endedGame && this.overAt && t - this.overAt > SD.OVER_T) { this.endedGame = true; try { this.g.director && this.g.director.end(); } catch (e) { console.warn('gun game end', e); } }
    if ((H.clockT -= dt) <= 0 && (this.phase === 'buy' || this.phase === 'live')) { H.clockT = 2; this.send('sdClock', { ph: this.phase, left: r2(Math.max(0, H.ends - t)), ...(H.held && this.phase === 'buy' ? { wt: H.wt } : {}), bl: -1 }); }
    this.botsUpdate(dt);
  }
  hostDamage(v, by, d, z, from, G, blast) { const V = this.F.get(v); if (this.phase !== 'live' || (V && by !== v && this.clock < (V.safe || 0))) return; super.hostDamage(v, by, d, z, from, G, blast); }      // (SAFE: a moment to look round once you're back)
  hostKill(v, by, hs, why, G, z, bp) {
    const H = this.H, V = this.F.get(v); if (!H || !V || !V.alive || this.phase !== 'live') return; V.alive = false; V.hp = 0; this.stat(v).d++; const K = by && by !== v ? this.F.get(by) : null; if (!G) G = K ? GUN[K.gun] : null; const bat = !!(K && G && G.hand);
    const as = []; let sk; if (K) { const s = this.stat(by); s.k++; if (hs) s.hs++; if (bat) s.bt = (s.bt || 0) + 1; for (const [a, dd] of Object.entries(H.dmgBy[v] || {})) if (a !== by && a !== v && dd >= SD.ASSIST_D && this.F.has(a)) { as.push(a); this.stat(a).as++; } sk = [Math.min(LAST, (K.st || 0) + 1), bat ? Math.max(0, (V.st || 0) - 1) : V.st || 0]; }
    const won = bat && (K.st || 0) === LAST, pa = this.posOf(v, new THREE.Vector3()), pb = K ? this.posOf(by, new THREE.Vector3()) : null; delete H.dmgBy[v]; H.back.set(v, this.clock + GG.BACK_T);
    this.send('sdKill', { v, by: by || '', g: G ? G.i : -1, hs: hs ? 1 : 0, w: why || '', as: as.slice(0, 4), z: z === 1 || z === 2 ? z : 0, ds: pa && pb ? Math.round(this.hd(pa, pb)) : 0, bp, o: V.hitO, sk });
    if (won) this.hostWin(by, 'bat');
  }
  hostWin(id, why) {
    if (this.phase === 'over' || !this.H) return; const ids = [...this.F.keys()], st = {}, aw = [], top = (f, min) => { let b = null, bv = min - 1e-9; for (const i of ids) { const v = f(this.stat(i)); if (v > bv) { bv = v; b = i; } } return b ? [b, Math.round(bv)] : null; }, a = (ico, name, r, unit) => { if (r) aw.push([ico, name, r[0], r[1] + unit]); };
    a('\uE065', 'TOP FRAGGER', top(s => s.k, 1), ' KILLS'); a(GUN.bat.icon, 'PING PONG CHAMPION', top(s => s.bt || 0, 1), ' BATTED'); a('\uE06A', 'HEADHUNTER', top(s => s.hs, 1), ' HEADSHOTS'); a('\uE076', 'SCAVENGER', top(s => s.pk, 3), ' PICK-UPS');
    for (const i of ids) { const s = this.stat(i); st[i] = [s.k, s.d, s.hs, Math.round(s.dmg), 0, 0, s.pk, s.as, 0, s.bt || 0]; }
    this.send('sdOver', { win: id, why, st, aw, ld: this.stepsMsg() });
    reportGame(this.net, 'gungame', ids.map(i => { const s = this.stat(i), f = this.F.get(i); return { id: i, w: i === id ? 1 : 0, k: s.k, d: s.d, hs: s.hs, bt: s.bt || 0, st: (f.st || 0) + 1 }; }));
  }
  // ---- who's in it
  stepsMsg() { const o = {}; for (const [id, f] of this.F) o[id] = f.st || 0; return o; }
  listMsg(add = []) {
    const l = [], fs = {}, sp = {}, ld = this.stepsMsg(); for (const [id, f] of this.F) { const s = this.stat(id); l.push([id, f.name, f.char, 0, f.bot ? 1 : 0]); fs[id] = [f.alive ? 1 : 0, Math.ceil(f.hp), 0, 0, s.k, s.d, s.as]; }
    for (const e of add) { l.push([e.id, e.name, e.char, 0, e.bot ? 1 : 0]); fs[e.id] = [e.alive ? 1 : 0, HP, 0, 0, e.k || 0, e.d || 0, 0]; ld[e.id] = e.st; sp[e.id] = e.at; } return { l, ld, fs, sp };
  }
  lowest() { let n = LAST; for (const [, f] of this.F) n = Math.min(n, f.st || 0); return this.F.size ? n : 0; }
  hostHello(id) {
    id = String(id); if (!this.H || this.phase === 'wait') return super.hostHello(id); const p = this.net.players.get(id); if (!p) return;
    if (!this.F.has(id) && this.phase !== 'over') { this.F.size >= this.full(this.roster().length) && this.dropBot(); if (this.F.size >= SD.MAX) return; const was = this.away && this.away.get(id), st = was ? was.st : this.lowest(), at = this.spot(this.heads());
      if (was) Object.assign(this.stat(id), { k: was.k || 0, d: was.d || 0 }); this.inAt.set(id, this.clock); this.send('ggList', this.listMsg([{ id, name: String(p.name || 'PLAYER').slice(0, 20), char: p.char || 'ronnie', st, at, alive: true, k: was && was.k, d: was && was.d }])); }
    const M = this.listMsg(), sp = {}; for (const [k, f] of this.F) { const q = this.posOf(k, _b); if (q) { const b = f.bot && this.bots && this.bots.get(k); sp[k] = [r2(q.x), r2(q.z), b ? r2(b.yaw) : 0]; } } { const f = this.F.get(id); if (f && f.spAt) sp[id] = f.spAt; }
    this.net.send({ t: 'sdState', to: id, round: { r: 1, list: M.l, ld: M.ld, sp, pk: this.pk.map(p => [p.k, p.x, p.z]) }, ph: this.phase, left: Math.max(0, (this.H.ends || 0) - this.clock), fs: M.fs, pkOn: this.pk.map(p => (p.on ? 1 : 0)), over: this.overMsg || null, gl: (this.windows || []).filter(w => w.broken).map(w => w.i) });
  }
  // (a bot makes way: one that's down if there is one, else the furthest behind)
  dropBot() { const H = this.H, L = H.bots.map(b => this.F.get(b.id)).filter(Boolean).sort((a, b) => a.alive - b.alive || (a.st || 0) - (b.st || 0)); if (!L.length) return; const id = L[0].id; H.bots = H.bots.filter(b => b.id !== id); H.back.delete(id); this.bots.delete(id); this.dropOne(id); }
  hostLeft(id) {
    const f = this.F.get(id); if (!f || f.bot) return; this.keepStep(f); this.dropOne(id); const H = this.H; if (!H || this.phase === 'wait' || this.phase === 'over') return; H.back.delete(id);
    // (a bot takes the place, coming in the way anybody does; nobody's body to be shot at by till it's on every screen: blind)
    const add = []; if (this.F.size < this.full(this.roster().filter(p => String(p.id) !== id).length)) { const b = this.newBot(), n = this.lowest(), at = this.spot(this.heads()); add.push({ id: b.id, name: b.name, char: b.char, bot: true, st: n, at, alive: false }); }
    this.send('ggList', this.listMsg(add)); for (const e of add) { this.botSpawn(e.id, e.at); const B = this.bots.get(e.id); if (B) B.alive = false; H.back.set(e.id, this.clock + GG.BACK_T); for (const [k, q] of this.F) if (!q.bot) this.inAt.set(k, this.clock); }
  }
  keepStep(f) { (this.away || (this.away = new Map())).set(f.id, { st: f.st || 0, k: f.k || 0, d: f.d || 0 }); if (this.away.size > 40) this.away.delete(this.away.keys().next().value); }
  dropOne(id) {
    const f = this.F.get(id); if (!f) return; const gm = this.rGuns.get(id); if (gm) { this.grp.remove(gm); this.rGuns.delete(id); } const pu = this.puppets.get(id); if (pu) { try { pu.dispose && pu.dispose(); } catch (e) {} this.puppets.delete(id); }
    if (this.botsDue) this.botsDue = this.botsDue.filter(x => x !== id); this.botPose.delete(id); this.F.delete(id); if (this.spect === id) this.spect = null; if (this.deathCam && this.deathCam.by === id) this.deathCam = null;
  }
  becomeHost() {
    if (this.host) return; this.host = true; if (this.phase === 'wait') { this.H = null; this.holdStart(1); return; }
    const H = this.H = this.newH(), t = this.clock; H.picks = this.pk; H.ends = H.due = this.endsAt; this.bots = new Map();
    for (const [id, f] of this.F) { H.stats[id] = { k: f.k || 0, d: f.d || 0, as: f.a || 0, hs: f.hs || 0, dmg: f.dmg || 0, bt: f.bt || 0, pl: 0, df: 0, pk: 0, w: 0, mvp: 0 }; if (!f.alive) H.back.set(id, t + 1);
      if (f.bot) { H.bots.push({ id, char: f.char, name: f.name }); const n = Number(String(id).slice(3)); if (isFinite(n)) H.botN = Math.max(H.botN, n + 1); const bp = this.botPose.get(id); this.botSpawn(id, bp ? [bp.x, bp.z, bp.yaw] : this.spot(this.heads(id))); this.bots.get(id).alive = f.alive; } }
    for (const [id, f] of [...this.F]) if (!f.bot && id !== this.me && !this.net.players.has(id)) this.hostLeft(id);
  }

  // ------------------------------------------------------------------ everyone: what the host says
  apply(k, m) {
    if (!m || typeof m !== 'object') return;
    if (k === 'ggBack') return this.backIn(m); if (k === 'ggList') return this.phase === 'wait' || this.phase === 'over' ? undefined : this.peopleIn(m, m.l); if (k === 'sdState') return this.stateIn(m);
    if (k === 'sdOver' && m.ld && typeof m.ld === 'object') this.loadsIn(m.ld); return super.apply(k, m);
  }
  startRound(m, late) {
    super.startRound({ ...m, r: 1, car: null, hist: null, gn: null, mv: null, cash: null }, late); if (!Array.isArray(m.list)) return; for (const [, f] of this.F) { f.st = f.st || 0; f.load = { P: STEPS[f.st], S: 'bat' }; if (f.gun !== 'bat') f.gun = STEPS[f.st]; }
    this.phase = 'buy'; this.endsAt = this.clock + clamp(Number(m.bt) || GG.READY, 0.5, 20); if (this.mine()) this.setLoadout();
  }
  stateIn(m) {
    const R = m.round; if (!R || !Array.isArray(R.list)) return; const same = this.phase !== 'wait' && this.phase !== 'over' && this.F.has(this.me);
    if (same) this.peopleIn({ ld: R.ld, fs: m.fs, sp: R.sp }, R.list, true); else { this.startRound(R, true); this.peopleIn({ ld: R.ld, fs: m.fs, sp: R.sp }, R.list); }
    if (Array.isArray(m.pkOn)) m.pkOn.slice(0, 40).forEach((v, i) => { if (this.pk[i]) this.pk[i].on = !!v; }); if (Array.isArray(m.gl)) for (const i of m.gl.slice(0, 200)) if (Number.isInteger(i)) this.breakGlass(i, true);
    const l = clamp(Number(m.left) || 0, 0, 3600); if (m.ph === 'live' || m.ph === 'buy') { if (m.ph === 'live' && this.phase !== 'live') this.goAt = this.clock; this.phase = m.ph; this.endsAt = this.clock + l; } if (m.over && m.ph === 'over') this.gameOver(m.over);
  }
  // the whole list, as the host has it: whoever's not on it goes, whoever's new comes, everybody's step, health and kills put right
  // (mine: my line dropped and I'm back: where I am's my own, unless I've come back to life since)
  peopleIn(m, list, mine) {
    if (!Array.isArray(list)) return; const on = new Map(), ld = m.ld && typeof m.ld === 'object' ? m.ld : {}, fs = m.fs && typeof m.fs === 'object' ? m.fs : {}, sps = m.sp && typeof m.sp === 'object' ? m.sp : {};
    for (const e of list.slice(0, SD.MAX)) if (Array.isArray(e) && e[0] != null) on.set(String(e[0]).slice(0, 64), e); if (!on.size || (this.F.has(this.me) && !on.has(this.me))) return;      // (a list I'm not on, while I'm in it, isn't for me: rubbish, or sent before the host heard I'm back)
    for (const [id, f] of [...this.F]) if (!on.has(id)) { if (!f.bot) this.keepStep(f); this.dropOne(id); }
    for (const [id, e] of on) { let f = this.F.get(id); const n = ld[id] === undefined ? undefined : stepOk(ld[id]), s = Array.isArray(fs[id]) ? fs[id] : null, sp = place(sps[id]);
      if (!f) { f = { id, name: String(e[1] || 'PLAYER').slice(0, 22), char: String(e[2] || 'ronnie').slice(0, 20), team: id, bot: !!e[4], alive: true, hp: HP, gun: STEPS[n || 0], load: { P: STEPS[n || 0], S: 'bat' }, camo: null, st: n || 0, k: 0, d: 0, a: 0, pl: 0, df: 0, mvp: 0, hs: 0, dmg: 0, rk: 0, spAt: sp }; this.F.set(id, f);
        if (f.bot) { (this.botsDue || (this.botsDue = [])).push(id); if (sp) this.botPose.set(id, { x: sp[0], z: sp[1], tx: sp[0], tz: sp[1], yaw: sp[2], tyaw: sp[2], pitch: 0, fl: 0 }); } this.feed(`\uE081 <b>${esc(nm(f))}</b> IS IN`); }
      else if (n !== undefined) this.stepTo(f, n);
      if (s) { ['k', 'd', 'a'].forEach((q, j) => { if (finite(s[4 + j])) f[q] = clamp(s[4 + j], 0, 999); }); if (finite(s[1])) f.hp = clamp(s[1], 0, HP); if (!s[0] && f.alive) { if (mine) this.missedDeath(f); else { f.alive = false; f.hp = 0; } } else if (s[0] && !f.alive) this.backIn({ id, p: sp || (id === this.me ? null : [0, 0, 0]) }); } }
  }
  // somebody's back
  backIn(m) {
    const id = String(m.id), f = this.F.get(id), p = place(m.p); if (!f || f.alive || !p || this.phase === 'over') return; f.alive = true; f.hp = HP; f.rk = 0; f.acting = null; f.rlT = null; f.sw0 = null; f.safe = this.clock + GG.SAFE; f.gun = STEPS[f.st || 0];
    if (id === this.me) { this.deathCam = null; this.spect = null; this.dmgLog = []; this.my.crouch = false; this.setLoadout(); this.respawnAt(p[0], p[1], p[2]); if (this.scr === 'recap') { this.splashEl.classList.remove('on'); this.scr = null; clearTimeout(this.splashT); } sfx('sd_round', null, 0.5); return; }
    const av = this.avatar(id); if (f.bot) { const bp = this.botPose.get(id) || {}; Object.assign(bp, { x: p[0], z: p[1], tx: p[0], tz: p[1], yaw: p[2], tyaw: p[2], pitch: 0, fl: 0 }); this.botPose.set(id, bp); if (this.host && this.bots) { this.botSpawn(id, p); } if (av && av.p) av.p.buf = this.host ? null : []; }
    else f.come = { x: p[0], z: p[1], t: this.clock };      // (out of sight till their own game says they're there: bodies)
    if (av && av.fresh) try { av.fresh(); } catch (e) {} f.swT = null;
  }
  bodies(dt) {
    super.bodies(dt); for (const [id, f] of this.F) { if (!f.come) continue; const q = this.posOf(id, _a), av = this.avatar(id); if (!f.alive || this.clock - f.come.t > 1.5 || (q && Math.hypot(q.x - f.come.x, q.z - f.come.z) < 3)) { f.come = null; if (av && av.fresh && f.alive) try { av.fresh(); } catch (e) {} } else if (av) { av.impHidden = true; if (av.tag) av.tag.visible = false; } }
  }
  killed(m) {
    const v = String(m.v), by = String(m.by || ''), V = this.F.get(v), K = by !== v ? this.F.get(by) : null, g = m.g === BAT.i ? BAT : null; if (!V || !V.alive) { if (!this.host || !V) return; } super.killed(m); if (V.id !== this.me) V.sw0 = null; if (K && g) K.bt = (K.bt || 0) + 1;
    if (!Array.isArray(m.sk) || !K) return; const st = stepOk(m.sk[0]), was = K.st || 0; if (by === this.me && st !== was) { this.my.firing = false; sfx('sd_buy', null, 0.9); this.pop(`\uE065 ${nm(V)} \uE051 ${GUN[STEPS[st]].icon} ${GUN[STEPS[st]].name}`, GUN[STEPS[st]].col); count('ggs'); if (g) count('ggb'); } this.stepTo(K, st); this.stepTo(V, m.sk[1]);
    if (v === this.me && g && !this.splashEl.classList.contains('on')) this.toast('BATTED! THAT\'S A GUN DROPPED');
  }
  multiKill(n) { if (n >= 2 && n <= 4) super.multiKill(n); }
  goLive() { this.goAt = this.clock; this.goWait = ''; sfx('sd_go', null, 1); this.tell('GO GO GO! EVERY KILL: THE NEXT GUN'); this.splash('#f0b440', `<h1>GO GO GO!</h1><p>EVERY KILL GIVES YOU THE NEXT GUN</p>`, 1500); if (this.g.renderer.xr.isPresenting) this.g.showBanner('GO GO GO!', 'EVERY KILL: THE NEXT GUN'); }
  roundSplash() { this.tell('GUN GAME. EVERY KILL GIVES YOU THE NEXT GUN'); this.splash('#f0b440', `<h1>GUN GAME</h1><p>EVERY KILL GIVES YOU THE NEXT GUN</p><p>FIRST THROUGH ALL ${STEPS.length} WINS</p><p class="sm">${GUN.bat.icon} GET BATTED AND YOU DROP A GUN</p>`, 3600); sfx('sd_round', null, 1); if (this.g.renderer.xr.isPresenting) this.g.showBanner('GUN GAME', 'EVERY KILL GIVES YOU THE NEXT GUN'); }

  // ------------------------------------------------------------------ the bots
  botArm(f) { const b = this.bots && this.bots.get(f.id); if (!b) return; const G = GUN[STEPS[f.st || 0]]; b.gun = G.id; b.mag = G.mag; b.reserve = G.reserve; b.reloadT = 0; b.nextShot = Math.max(b.nextShot, this.clock + 0.5); f.gun = G.id; f.rlT = null; }
  botSight(G) { return G.hand ? 16 * this.botLvl().range : super.botSight(G); }
  walkTo(b, G, dt, nav, x, z, k = 1) {
    if (!b.path.length || !b.goal || Math.hypot(b.goal[0] - x, b.goal[1] - z) > 1.5 || (b.repath = (b.repath || 0) - dt) <= 0) { b.repath = 1.6 + Math.random(); b.goal = [x, z]; const pa = nav.path(b.x, b.z, x, z); b.path = pa ? pa.map(v => ({ x: v.x, z: v.y })) : []; } if (!b.path.length) return false;
    const w = b.path[0], dx = w.x - b.x, dz = w.z - b.z, d = Math.hypot(dx, dz), step = SD.BOT_SPEED * G.move * k * dt; if (d <= step) { b.x = w.x; b.z = w.z; b.path.shift(); } else { b.x += dx / d * step; b.z += dz / d * step; } if (d > 0.01 && !b.target) { b.yaw += turn(Math.atan2(-dx, -dz) - b.yaw) * Math.min(1, dt * 6); b.pitch *= 0.9; } return true;
  }
  // with the bat out (or nothing left to fire): straight at them
  botCharge(b, f, G, q, dist, dt, nav) {
    const dry = b.mag <= 0 && b.reserve <= 0, t = this.clock; if (!G.hand && !dry) { if (dist < 1.7 && t >= b.seeT && t >= (b.batT || 0)) { b.batT = t + 1.4; if (Math.random() < 0.3 * this.botLvl().aim) this.botSwing(b, f); } return false; }
    if (dist < 1.9 && t >= b.seeT && t >= (b.batT || 0)) { b.batT = t + 1.1 + Math.random() * 0.5; this.botSwing(b, f); } if (dist > 1.1) this.walkTo(b, G, dt, nav, q.x, q.z, 1.25); return true;
  }
  botSwing(b, f) { const m = { t: 'sdAct', k: 'swing', on: 1, id: b.id }; this.net.send(m); this.remoteAct(b.id, m); b.swing = { at: this.clock + GG.HIT_AT + 0.04, v: b.target }; }
  botFire(b, f, G, q, dist) { if (G.hand) { b.nextShot = this.clock + 0.3; return; } super.botFire(b, f, G, q, dist); }
  botsUpdate(dt) {
    super.botsUpdate(dt); if (!this.bots || this.phase !== 'live') return; const t = this.clock;
    for (const [id, b] of this.bots) { const s = b.swing; if (!s || t < s.at) continue; b.swing = null; const f = this.F.get(id), V = this.F.get(s.v); if (!f || !f.alive || !V || !V.alive) continue; const from = new THREE.Vector3(b.x, this.floor(b.x, b.z) + 1.55, b.z), h = this.headOf(s.v, _a);
      if (!h || Math.hypot(h.x - b.x, h.z - b.z) > GG.REACH || !this.canSee(from, h) || Math.random() > clamp(0.8 * this.botLvl().aim * b.skill, 0.15, 0.9)) continue; sfx('thwack', h.clone(), 1); this.hostDamage(s.v, id, BAT.dmg, 0, from, BAT); }
  }
  // where one goes when there's nobody in its sights: after somebody, usually one of the nearest, or off round the map
  botMove(b, f, G, dt, nav) {
    const t = this.clock; if (!b.hunt || t > b.huntT || Math.hypot(b.hunt[0] - b.x, b.hunt[1] - b.z) < 1.6) { b.huntT = t + 6 + Math.random() * 6; const L = []; if (Math.random() < 0.72) for (const [id, o] of this.F) if (id !== b.id && o.alive) { const h = this.headOf(id, _a); if (h) L.push([h.x, h.z, Math.hypot(h.x - b.x, h.z - b.z)]); }
      if (L.length) { L.sort((a, c) => a[2] - c[2]); const p = L[Math.floor(Math.random() * Math.min(4, L.length))]; b.hunt = [p[0], p[1]]; } else { if (!this.cells) this.spot([]); const c = nav.center(this.cells[Math.floor(Math.random() * this.cells.length)]); b.hunt = [c.x, c.y]; } }
    let goal = b.hunt; if (b.pickGoal == null && (f.hp < 70 || (!G.hand && b.reserve < G.mag)) && (b.pickT = (b.pickT || 0) - dt) <= 0) { b.pickT = 2; const want = f.hp < 70 ? 'burger' : 'ammo'; let bd = 10; this.pk.forEach((p, k) => { if (p.on && p.k === want) { const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < bd) { bd = d; b.pickGoal = k; } } }); }
    if (b.pickGoal != null) { const p = this.pk[b.pickGoal]; if (!p || !p.on || !PICKS[p.k]) b.pickGoal = null; else { goal = [p.x, p.z]; if (Math.hypot(p.x - b.x, p.z - b.z) < SD.PICK_R) { this.botTake(b, f, b.pickGoal); b.pickGoal = null; } } }
    if (this.walkTo(b, G, dt, nav, goal[0], goal[1], 1.1)) return true; b.hunt = null; return false;
  }

  // ------------------------------------------------------------------ an iPhone: only the guns near your step kept close up
  gunsOut() { return [this.vm && this.vm.userData.g, this.vrGun, ...this.rGuns.values()].filter(Boolean); }
  wanted() { const me = this.mine(), n = me ? me.st || 0 : 0, W = new Set(['bat', this.my.gun]); for (let i = n - 1; i <= n + 2; i++) if (STEPS[i]) W.add(STEPS[i]); const h = this.g.player.head; for (const [, gm] of this.rGuns) if (Math.hypot(gm.position.x - h.x, gm.position.z - h.z) < GG.NEAR) W.add(gm.userData.gun); return W; }
  shelfTick() { const W = this.wanted(), out = () => this.gunsOut(); for (const id of STEPS) { if (W.has(id)) { if (low(id)) back(id, out); } else if (!low(id)) put(id, out()); } }
  update(dt) {
    super.update(dt); if (IOS && this.phase !== 'wait' && this.clock > this.shelfT) { this.shelfT = this.clock + 0.5; this.shelfTick(); }
    const bat = this.my.gun === 'bat'; if (bat !== this.batWas) { this.batWas = bat; document.body.classList.toggle('gg-bat', bat); }
    if (this.scr === 'recap' && this.backAt) { const b = this.splashEl.querySelector('.nx b'), s = String(Math.max(1, Math.ceil(this.backAt - this.clock - 0.25))); if (b && b.textContent !== s) b.textContent = s; }
  }

  // ------------------------------------------------------------------ on screen
  topBar(me) {
    if (this.phase === 'wait') return ['<div class="bar"><div class="mid"><small>GUN GAME</small><b style="font-size:14px">GETTING EVERYBODY IN</b></div></div>', ''];
    const R = this.ranks(), ld = R[0], st = me ? me.st || 0 : 0, G = GUN[STEPS[st]], left = LAST - st, t = this.endsAt - this.clock, wait = this.phase === 'buy' && this.goWait, mine = ld && ld.id === this.me, sec = R.find(f => f.id !== this.me), pop = this.popT != null && this.clock - this.popT < 0.6;
    const sm = wait ? 'WAITING FOR ' + esc(this.goWait.toUpperCase()) : `${left ? `${left} GUN${left > 1 ? 'S' : ''} LEFT` : 'LAST GUN'} · ${this.phase === 'over' ? 'FT' : fmt(t)}`;
    let h = `<div class="bar"><span class="gg st${pop ? ' pop' : ''}">${G.icon}${st + 1}<em>/${STEPS.length}</em></span><div class="mid gm${this.phase === 'live' && t < 30 ? ' hurry' : ''}"><small>${sm}</small><b class="${G.name.length > 12 ? 'l' : ''}">${esc(G.name)}</b></div>${ld ? `<span class="gg ld${mine ? ' me' : ''}"><img src="${pic(ld.char)}" alt="">${(ld.st || 0) + 1}</span>` : ''}</div>`;
    h += `<div class="lad">${STEPS.map((s, i) => `<i class="${i < st ? 'd' : i === st ? 'n' : ''}${ld && !mine && i === (ld.st || 0) && i !== st ? ' t' : ''}"></i>`).join('')}</div>`; let nh = '';
    if (me && ld) { const by = mine ? st - (sec ? sec.st || 0 : 0) : (ld.st || 0) - st; nh = !me.alive ? '<span class="role dead">BACK IN A MOMENT</span>' : mine && by > 0 ? `<span class="role top">\uE066 YOU'RE ${by} IN FRONT</span>` : by > 0 ? `<span class="role lead">\uE066 ${esc(nm(ld))} IS ${by} IN FRONT</span>` : '<span class="role top">\uE066 LEVEL AT THE TOP</span>'; }
    return [h, nh];
  }
  feedKill(K, V, ico, hs, as) {
    const n = (f) => `${f.bot ? '' : pcolDot(this.net, f.id === this.me ? 'me' : f.id)}<span>${esc(String(f.name).replace(/^\uE027 /, '\uE027'))}</span>`; this.feed(K ? `${n(K)} ${ico}${hs ? '\uE06A' : ''} ${n(V)}` : `${ico} ${n(V)}`, (K && K.id === this.me) || V.id === this.me); }
  rowsHtml(rows, from, end) {
    const sg = (f) => (f.bot || !this.net.connected || !window.RSSig ? '' : window.RSSig.html(this.net, f.id === this.me ? 'me' : f.id)), win = end && this.overMsg ? String(this.overMsg.win) : '';
    const L = (l, k) => (end ? `<span class="lg">${l}</span><span class="sh">${k}</span>` : k), head = `<tr><th style="width:7%"></th><th style="width:44%">PLAYER</th><th style="width:19%">GUN</th><th>${L('KILLS', 'K')}</th><th>${L('DEATHS', 'D')}</th>${end ? `<th class="x">${GUN.bat.icon}</th>` : ''}</tr>`;
    return `<table>${head}${rows.map((f, i) => `<tr class="${f.id === this.me ? 'me ' : ''}${f.id === win ? 'w ' : ''}${f.alive || !this.inRound() ? '' : 'dead'}"><td class="p">${from + i + 1}</td><td class="n"><img src="${pic(f.char)}" alt="">${f.bot ? '' : pcolDot(this.net, f.id === this.me ? 'me' : f.id)}${sg(f)}${esc(nm(f))}${f.bot ? '<span class="bt">BOT</span>' : ''}</td><td class="g">${GUN[STEPS[f.st || 0]].icon} ${(f.st || 0) + 1}</td><td>${f.k || 0}</td><td>${f.d || 0}</td>${end ? `<td class="x">${f.bt || 0}</td>` : ''}</tr>`).join('')}</table>`;
  }
  // (the winner on top whatever the sums say: they got there)
  order() { const R = this.ranks(), w = this.overMsg ? R.findIndex(f => f.id === String(this.overMsg.win)) : -1; if (w > 0) R.unshift(R.splice(w, 1)[0]); return R; }
  halves(R, end) { const h = Math.ceil(R.length / 2); return R.length > 8 ? `<div class="tms"><div>${this.rowsHtml(R.slice(0, h), 0, end)}</div><div>${this.rowsHtml(R.slice(h), h, end)}</div></div>` : this.rowsHtml(R, 0, end); }
  renderBoard() { const el = this.boardEl; el.classList.toggle('big', this.F.size > 9); el.innerHTML = `<div class="hd"><span></span><div><small>${STEPS.length} GUNS · ${this.phase === 'live' ? fmt(this.endsAt - this.clock) + ' LEFT' : 'FIRST THROUGH THEM WINS'}</small>GUN GAME</div><span></span></div>${this.halves(this.order(), false)}`; }
  showEnd() {
    const el = this.endEl; if (!el) return; this.showBoard(false); document.body.classList.add('sd-over'); const m = this.overMsg || {}, R = this.order(), w = R[0], room = !!this.net.connected, boss = !room || !!this.net.host, at = R.findIndex(f => f.id === this.me) + 1, st0 = m.st && Array.isArray(m.st[this.me]) ? m.st[this.me] : [], st = (i) => (finite(st0[i]) ? st0[i] : 0), n = (i, w) => `${st(i)} ${w}${st(i) === 1 ? '' : 'S'}`, grudge = endLine(), mine = w && w.id === this.me;
    if (m.st && typeof m.st === 'object') for (const f of R) if (Array.isArray(m.st[f.id]) && finite(m.st[f.id][9])) f.bt = clamp(m.st[f.id][9], 0, 999);
    const aw = (Array.isArray(m.aw) ? m.aw : []).slice(0, 3).filter(Array.isArray).map(a => `<span>${svg('medal')} ${esc(a[1])}: ${esc(String(this.nameOf(String(a[2]))).replace(/^\uE027 /, ''))}</span>`).join('');
    el.innerHTML = `<div class="win"><img src="${pic(w && w.char)}" alt=""><div><small>${svg('trophy')} ${m.why === 'time' ? 'TIME! FURTHEST UP' : `ALL ${STEPS.length} GUNS`}</small><h2>${mine ? 'YOU WIN' : esc(nm(w).toUpperCase()) + ' WINS'}</h2><span>${mine ? 'Straight in the face. Tock.' : at ? `YOU CAME ${ord(at)} · GUN ${((this.mine() || {}).st || 0) + 1} OF ${STEPS.length}` : ''}</span></div></div>`
      + `<div class="bd">${this.halves(R, true)}${at ? `<div class="you">YOU: ${n(0, 'KILL')} · ${n(1, 'DEATH')} · ${n(2, 'HEADSHOT')} · ${st(9)} BATTED</div>` : ''}${grudge ? `<div class="you rv">${esc(grudge)}</div>` : ''}${aw ? `<div class="aw">${aw}</div>` : ''}</div>` + this.endBtns(room, boss);
    this.endWire(el);
  }
  gameOver(m) {
    if (!m || typeof m !== 'object' || this.phase === 'over') return; this.phase = 'over'; this.overMsg = m; this.overAt = this.clock; this.my.firing = false; this.my.sw = null; this.deathCam = null; const w = this.F.get(String(m.win)), won = this.iWon(); sfx(won ? 'sd_win' : 'sd_lose', null, 1); gunRound(won); if (this.mine()) { count('ggp'); if (won) count('ggw'); }
    this.splashEl.classList.remove('on'); this.scr = null; this.showEnd(); if (this.g.renderer.xr.isPresenting) this.g.showBanner('GAME OVER', (won ? 'YOU WIN' : nm(w) + ' WINS'));
  }
  iWon() { const o = this.overMsg; return !!(o && String(o.win) === this.me); }
  summary() {
    const m = this.overMsg || {}, R = this.order(), w = R[0], me = this.mine(), at = R.indexOf(me) + 1, st0 = m.st && Array.isArray(m.st[this.me]) ? m.st[this.me] : [], st = (i) => (finite(st0[i]) ? st0[i] : 0), L = [['MODE', 'GUN GAME'], ['WINNER', w ? nm(w) : 'NOBODY']];
    if (me) L.push(['YOU CAME', at ? ord(at) : '-'], ['YOU GOT TO', `GUN ${(me.st || 0) + 1} OF ${STEPS.length}: ${GUN[STEPS[me.st || 0]].name}`], ['KILLS / DEATHS', `${st(0)} / ${st(1)}`], ['HEADSHOTS', st(2)], ['BATTED', st(9)], ['DAMAGE DONE', st(3)]);
    for (const a of (Array.isArray(m.aw) ? m.aw : []).slice(0, 4)) if (Array.isArray(a)) L.push([`${a[0]} ${a[1]}`, `${String(this.nameOf(String(a[2]))).replace(/^\uE027 /, '')} · ${a[3]}`]); L.push([this.iWon() ? 'Tommy: "With a ping pong bat. A PING PONG BAT, Ron."' : 'Tommy: "Beaten with a bat. It happens."', '']); return L;
  }
  boardScreen() {
    const s = { sdBoard: true }; s.draw = (g) => { g.fillStyle = 'rgba(8,10,22,0.95)'; rr(g, 4, 4, 504, 504, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = '#f0b440'; rr(g, 4, 4, 504, 504, 26); g.stroke(); txt(g, 'GUN GAME', 256, 30, 26, '#f0b440'); let y = 62;
      for (const f of this.order()) { if (f.id === this.me) { g.fillStyle = 'rgba(240,180,64,0.18)'; g.fillRect(14, y - 11, 484, 21); } const pc = f.bot ? null : pcolOf(this.net, f.id === this.me ? 'me' : f.id); txt(g, nm(f) + (f.bot ? ' (BOT)' : ''), 22, y, 14, pc || '#fff', 'left', 230); txt(g, `GUN ${(f.st || 0) + 1}`, 310, y, 14, '#f0b440'); txt(g, `${f.k || 0} / ${f.d || 0}`, 420, y, 14, '#fff'); y += 22; } };
    s.down = () => {}; s.move = () => {}; s.up = () => {}; s.update = () => {}; return s;
  }
  hudExtras() { const me = this.mine(); if (!me || !this.inRound()) return { box: { col: '#f0b440', label: '\uE06B GUN GAME', big: '...', sub: this.phase === 'over' ? 'FULL TIME' : 'GETTING READY', bar: { k: 0.15, col: '#f0b440', text: 'GUN GAME' } } }; const hp = Math.ceil(me.hp), G = this.curG(); return { box: { col: hp < 50 ? '#ff3b3b' : '#f0b440', label: `\uE06B GUN ${(me.st || 0) + 1} OF ${STEPS.length}`, big: String(hp), unit: '\uE028', sub: G.name, bar: { k: hp / HP, col: hp < 50 ? '#ff3b3b' : '#a8d08d' }, chips: [{ t: G.hand ? G.icon : `${G.icon} ${this.my.reloadEnd ? 'RELOADING' : this.my.mag + '/' + this.my.reserve}`, c: '#ffffff' }] } }; }
  hudLine() { const me = this.mine(); return this.inRound() && me ? `GUN ${(me.st || 0) + 1}/${STEPS.length} · ${fmt(this.endsAt - this.clock)}` : 'GUN GAME'; }
  hudState() { const me = this.mine(); return { ...super.hudState(), st: me ? me.st || 0 : 0 }; }
}
