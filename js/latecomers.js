// WHO'S HERE, AND WHO COMES IN LATER. A phone's 4G brings one of the squad every three or four seconds (3.8 MB each, their hands too), and
// a game used to wait for all fifteen before it so much as began the place: 70 s to get into the pub. Now a game says who it can't start without (whoFor),
// they come first, and everybody else goes on coming while you play:
//   whoFor(...)     who a game needs before its loading screen lifts, and who after them, in what order
//   soonest(ids)    any order will do? these ones, whoever's here first (all of them in: a plain shuffle, as ever). Search & Destroy's
//                   bots, Kick About's shuffle and the squad about in Free Roam are picked with it
//   Latecomers      FREE ROAM and THE WHOLE SQUAD: whoever wasn't in when it began joins once they're whole, one at a time, from
//                   somewhere you can't see (behind you, round a wall), and walks in from there. Never invisible, and never popping up
// Files kept, or a quick line: everybody's in before the place is made, as before, and none of this has anything to do.
// tests/firstgame.test.mjs
import * as THREE from 'three';
import { SQUAD, SquadMember } from './squad.js';
import { TOMMY_DEF } from './tommy.js';
import { modelFor } from './rig.js';
import { howFar, inLine, fetchModel } from './ragdoll.js';
import { Character } from './character.js';

const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const urlOf = (id) => { const d = id === 'tommy' ? TOMMY_DEF : SQUAD[id]; return d && d.model ? modelFor(d).url : null; };
export const isIn = (id) => { const u = urlOf(id); return !u || howFar(u) === 3; };      // (nobody's file to wait for: here)
// fresh: a game's only now saying who it wants, so whoever's not been asked for yet is in any order
export function soonest(ids, fresh = false) { const k = new Map(ids.map(id => { const u = urlOf(id), h = u ? howFar(u) : 3; return [id, h || (fresh ? 0 : -1 - inLine(u))]; })); return shuffle(ids).sort((a, b) => k.get(b) - k.get(a)); }
const SQUADDIES = () => Object.keys(SQUAD).filter(s => !/^p\d+$/.test(s) && !SQUAD[s].playerOnly);

// { now: the loading screen waits for all of these, then: who comes after them, some: and for this many of those, all: this game waits for everybody, as they all did }
export function whoFor(mode, place, { room = [], me = 'ronnie' } = {}) {
  const mine = [...new Set([...room, ...(room.length ? [me] : [])])], on = new Set([...mine, me]), L = soonest(SQUADDIES().filter(s => !on.has(s)), true), has = (l) => l.filter(s => !on.has(s) || mine.includes(s));
  const go = (now, then = [], some = 0) => { now = [...new Set([...mine, ...now])]; return { now, then: then.filter(s => !now.includes(s)), some }; }, plus = (l, n) => [...has(l), ...L.filter(s => !l.includes(s)).slice(0, n)];
  switch (String(mode || 'everyone').replace(/\d$/, '')) {
    case 'salad': return { now: [], then: [], some: 0 };      // (nobody's own body: whoever's driving is part of their car, js/salad)
    case 'nights': return { now: [], then: [], some: 0 };      // (their own models: js/nights/folk.js)
    case 'trolley': return { now: [], then: [], some: 0 };      // (nobody stands up: everybody's in their car, and comes with it: js/trolley/cars.js)
    case 'fives': return go([], [me, ...L]);      // (nobody's seen till the sides are picked, and the line-up's sheet stays up till all ten are whole: js/fives/index.js)
    // (you, for your own arms; and four of the nine bots (five a side: snd.js teamSize). The rest come in the 23 s from PLAY to GO: PICKING TEAMS, the shop, and it waits for the other side)
    case 'snd': case 'gungame': return room.length ? go([me], L, 99) : go([me], L.slice(0, 9), 4);
    case 'bulkoff': case 'bulkoffr': return go(['tommy']);
    case 'sweep': return go(plus(['tommy', 'oliver', 'aidanw'], 3), L);      // (three on the tills)
    case 'runpub': return go(has(['tommy', 'lewis', 'ben', 'aidan', 'connor', 'chloe']), L);
    case 'bbq': return go(plus(['tommy', 'ian', 'lewis'], 4), L);
    case 'imposter': return go([]);
    case 'date': case 'boss': case 'bossme': case 'prophunt': return { ...go(['tommy', 'chloe'], L), all: true };
    default: return go(place === 'shop' ? plus(['tommy', 'oliver', 'aidanw'], 3) : ['tommy'], L);
  }
}
const nap = (ms) => new Promise(r => setTimeout(r, ms));
export const bring = (ids) => { for (const id of ids) { const u = urlOf(id); if (u && !howFar(u) && inLine(u) === 1e6) fetchModel(u).catch(() => {}); } };      // (somebody who's not in the line with the rest: Ronnie, when he's played)
// before the place is made: files kept, or a quick line, and they're all in within moments. As long as somebody's come every `gap` ms, or is being unpacked
export async function whileQuick(ids, gap = 400, most = 25000) {
  const U = ids.map(urlOf).filter(Boolean), t0 = performance.now(), n = (k) => U.filter(u => howFar(u) >= k).length; let last = t0, was = n(2);
  for (;;) { const got = n(2), whole = n(3), t = performance.now(); if (whole === U.length || t - t0 > most) return; if (got > was) { was = got; last = t; } if (whole === got && t - last > gap) return; if (whole < got) last = Math.max(last, t - gap / 2); await nap(40); }
}
// before the loading screen lifts: everybody it can't start without, and whoever's file is here already
export async function folkIn(W, until) {
  const now = W.now.map(urlOf).filter(Boolean), then = W.then.map(urlOf).filter(Boolean), some = Math.min(W.some, then.length);
  while (performance.now() < until && !(now.every(u => howFar(u) === 3) && then.filter(u => howFar(u) === 3).length >= some && then.every(u => howFar(u) !== 2))) await nap(40);
}

// ---- can you see somebody stood there? (their head, middle and shins: in the picture, and no wall in the way)
const _fr = new THREE.Frustum(), _m = new THREE.Matrix4(), _s = new THREE.Sphere(), _eye = new THREE.Vector3(), _p = new THREE.Vector3(), _ray = new THREE.Ray(), _box = new THREE.Box3(), _hit = new THREE.Vector3();
// (what you'll see as a game begins: from where you start, and a bit to either side)
export function firstLook(room, cam) { const s = room.start || { x: 0, z: 0, yaw: 0 }, c = new THREE.PerspectiveCamera(Math.min(100, cam.fov * 1.2), Math.max(1, cam.aspect), 0.05, 80); c.position.set(s.x, 1.6, s.z); c.rotation.y = s.yaw || 0; return c; }
export function inSight(cam, room, x, z) {
  cam.updateMatrixWorld(); cam.getWorldPosition(_eye); _fr.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); _s.center.set(x, 0.95, z); _s.radius = 1.25;
  return _fr.intersectsSphere(_s) && !walled(room, _eye, x, z);
}
function walled(room, eye, x, z) {
  for (const y of [0.35, 1, 1.7]) { _p.set(x, y, z); const d = _p.distanceTo(eye); _ray.origin.copy(eye); _ray.direction.copy(_p).sub(eye).normalize(); let shut = false;
    for (const c of room.colliders || []) { if (c.see) continue; _box.min.copy(c.min); _box.max.copy(c.max); if (_box.containsPoint(eye)) continue; if (_ray.intersectBox(_box, _hit) && _hit.distanceTo(eye) < d - 0.3) { shut = true; break; } }
    if (!shut) return false; }
  return true;
}
// a frame's drawn after every few ms of work; on a slow device a fifth of what its frames take, or they'd never be done (there, a piece a frame was 16 s a person)
export function aFew() { let since = 0, most = 8; return () => { const t = performance.now(); if (t - since < most) return Promise.resolve(); return new Promise(ok => { let q = false; const go = () => { if (!q) { q = true; since = performance.now(); most = Math.min(120, Math.max(8, (since - t) / 5)); ok(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); }); }; }
export class Latecomers {
  constructor(d, ids) { this.d = d; this.left = ids.slice(); this.c = null; this.t = 0; this.own = new Map(); this.aside = []; }      // (aside: whole, and waiting for a spot of their own while the rest come in)
  // (somebody who's here already, but who you can't see as it begins: put together a few ms a frame like the rest, and there, in the place they'd have been, before you're round the corner)
  keep(id, x, z, act = null) { if (act) act.who = { late: id }; this.own.set(id, { x, z, act }); }
  free(id) { const o = this.own.get(id); this.own.delete(id); if (o && o.act && o.act.who && o.act.who.late === id) o.act.who = null; return o; }
  taken(id) { const d = this.d; return !!(d.mp && d.mp.takenChars && d.mp.takenChars().has(id)) || d.cast.some(c => c.id === id); }
  // nobody's looking there, nobody's stood there. (Another player in the room: well away from them, or a wall between: which way they're looking isn't known)
  spot(list, xz) { const g = this.d.g, cam = g.player.camera, me = g.player.head, heads = (Character.crowd ? Character.crowd() : []).filter(h => Math.hypot(h.x - me.x, h.z - me.z) > 0.05);
    const ok = list.filter(s => { const [x, z] = xz(s); return Math.hypot(x - me.x, z - me.z) > 2.5 && !inSight(cam, g.room, x, z) && !this.d.cast.some(o => Math.hypot(o.pos.x - x, o.pos.z - z) < 0.7) && heads.every(h => { const q = Math.hypot(h.x - x, h.z - z); return q > 9 || (q > 2.5 && walled(g.room, _eye.set(h.x, h.y ?? 1.6, h.z), x, z)); }); });
    return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null; }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 0.25; const d = this.d, g = d.g; if (!d.running) return;
    for (const c of this.aside) if (c.disposed || this.taken(c.id)) { this.aside.splice(this.aside.indexOf(c), 1); if (!c.disposed) c.dispose(); return; } else if (this.stay(c)) { this.aside.splice(this.aside.indexOf(c), 1); return; }
    if (!this.c) { this.left = this.left.filter(id => !this.taken(id) || void this.free(id)); const i = this.left.findIndex(isIn); if (i < 0) return; const id = this.left.splice(i, 1)[0];
      // (their body, well out of the way, a few pieces a frame: rag.turns, ragdoll.js behind)
      const c = this.c = new SquadMember(g.scene, g.room, g.physics, id, [0, -60, 0], d); c.rag.turns = aFew(); c.rag.group.visible = false; return; }
    const c = this.c; if (c.disposed || this.taken(c.id)) { this.drop(); return; } if (!c.rag.mesh) return;
    { const o = this.free(c.id); if (o && this.spot([o], o => [o.x, o.z])) { this.arrive(c, o.x, o.z); if (o.act && d.roamActs && d.roamActs.includes(o.act)) { d.takeAct(c, o.act, true); c.roamT = 8 + Math.random() * 20; } return; } }
    if (d.mode === 'roam' && c.stayPut) { if (!this.stay(c)) { this.aside.push(c); this.c = null; } return; }      // (nowhere free for him: whoever's behind him doesn't wait. They all did, for good, with everywhere he could be taken or in view, 2.31.537)
    const s = this.spot(d.mode === 'roam' && d.roamPool ? d.roamPool : g.room.tommySpots, s => [s.x, s.y]); if (!s) return; this.arrive(c, s.x, s.y);
    if (d.mode === 'roam' && d.roamActs) { const free = d.roamActs.filter(a => !a.who && !a.temp); c.state = 'idle'; if (free.length) d.takeAct(c, free[Math.floor(Math.random() * free.length)], false); c.roamT = 8 + Math.random() * 20; }
  }
  // (Aidan W's knee: he's just there when you come round the corner)
  stay(c) { const d = this.d, a = this.spot((d.roamActs || []).filter(a => !a.who && !a.temp && !a.seat), a => [a.x, a.z]); if (!a) return false; this.arrive(c, a.x, a.z); d.takeAct(c, a, true); c.roamT = 1e9; return true; }
  arrive(c, x, z) { const d = this.d; if (this.c === c) this.c = null; c.rag.placeAt(x, z, Math.random() * 6.28); c.rag.group.visible = true; d.hook(c); d.cast.push(c); if (d.roster) d.roster.push(c.id); }
  drop() { if (this.c) { this.free(this.c.id); try { this.c.dispose(); } catch (e) {} } this.c = null; }
  dispose() { this.left = []; this.drop(); for (const c of this.aside.splice(0)) try { c.dispose(); } catch (e) {} }
}
