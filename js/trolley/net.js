// RACE A MATE ONLINE (docs/modes/trolley.md), the way ROCKET LEAGUE does it (js/salad/net.js): one game is the room's word (the host's). It runs the race with everybody's thumbs and sends the
// whole of it (about 800 bytes for twenty) ten times a second. Everybody else runs the very same race in between with their own thumbs in it at once, so your own car never waits for the line; when the
// host's word comes it's loaded, the bit since then is raced again, and whatever moved is eased over (ox, oz, oa on the cars: how far from the truth they're drawn). If the host goes, whoever the
// room picks carries on from their own copy. Where everybody came is the host's word too, so it's the same on every phone
// Messages: trHi (what's going on? and l: the car I've picked), trS (who's in which car; w: before that, which have you all picked?), trN (the race), trI (my thumbs), trR (I'm ready: index.js). Everything in them is looked over before it's used
import { DT, SEATS, LAPS, wrap } from './sim.js';
import { SOFT, LAP } from './track.js';
import { LEVELS } from './bots.js';
import { tidyLook } from '../salad/garage.js';
const SEND = 6, HEAR = 3, KEEP = 120, AGAIN = 26, { min, max, hypot, exp, abs } = Math, MINE = new Set(['slide', 'push', 'wall', 'soft', 'got', 'use', 'bump', 'pepper', 'fizz', 'energy', 'air', 'land', 'splash']);
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }, un64 = (s) => { if (typeof s !== 'string' || s.length > 1200) return null; try { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; } catch (e) { return null; } };
const num = (v, a, b) => (typeof v === 'number' && isFinite(v) ? min(b, max(a, v)) : 0), c100 = (v) => Math.round((v || 0) * 100), KINDS = new Set(['count', 'go', 'slide', 'push', 'wall', 'bump', 'soft', 'got', 'use', 'had', 'saved', 'soaked', 'spent', 'bonk', 'lap', 'finish', 'place', 'help', 'pepper', 'fizz', 'energy', 'air', 'land', 'splash']);
export const IDS = ['ronnie', 'tommy', 'chloe', 'lewis', 'harry', 'aidan', 'noah', 'oliver', 'dylan', 'connor', 'ethan', 'ian', 'alfie', 'aidanw', 'ben', 'joe'];
// my thumbs, as they're sent. (One of another length is from somebody else's version, and isn't listened to)
export const pack = (i) => [c100(i.x), c100(i.y), (i.slide ? 1 : 0) | (i.use ? 2 : 0) | (i.boost ? 4 : 0)], unpack = (a) => (Array.isArray(a) && a.length === 3 ? { x: num(a[0], -100, 100) / 100, y: num(a[1], -100, 100) / 100, slide: num(a[2], 0, 7) & 1, use: (num(a[2], 0, 7) >> 1) & 1, boost: (num(a[2], 0, 7) >> 2) & 1 } : null);
const slim = (e) => { const o = {}; for (const k in e) { const v = e[k]; o[k] = typeof v === 'number' ? Math.round(v * 100) / 100 : v; } return o; }, whole = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
// something that's happened, as somebody's told it: only the kinds there are, about somebody who's there, in numbers. null: no
export function tidy(e, r) { if (!e || typeof e !== 'object' || !KINDS.has(e.k)) return null; const has = (s) => whole(s, r.cars.length) && !!r.cars[s], o = { k: e.k }; if (e.k === 'count') { o.n = num(e.n, 1, 3); return o; } if (e.k === 'go') return o; if (e.k !== 'bonk' && e.k !== 'spent') { if (!has(e.slot)) return null; o.slot = e.slot; } if (e.k === 'bump') { if (!has(e.on)) return null; o.on = e.on; } o.by = has(e.by) ? e.by : -1; if ('food' in e) { if (!whole(e.food, 9) || !e.food) return null; o.food = e.food; } else if (/^(got|use|had)$/.test(e.k)) return null;
  if (e.k === 'soft') { if (!whole(e.i, SOFT.length)) return null; o.i = e.i; } for (const k of ['x', 'z']) o[k] = num(e[k], -220, 220); for (const k of ['v', 'vx', 'vz']) o[k] = num(e[k], k === 'v' ? 0 : -20, k === 'v' ? 2000 : 20); for (const k of ['place', 'was', 'lap']) o[k] = num(e[k], 0, SEATS) | 0; return o; }
// who's in what, as the host tells it. null: it isn't
export function tidyInfo(i) { if (!i || typeof i !== 'object' || !Array.isArray(i.L) || !i.L.length || i.L.length > SEATS) return null; const L = i.L.map(q => (q && IDS.includes(q.id) ? { id: q.id, level: q.level === null ? null : LEVELS[q.level] ? q.level : 1, look: tidyLook(q.look) || [1, 0] } : null)); if (!L.some(Boolean)) return null; return { id: num(i.id, 0, 1e9) | 0, seed: num(i.seed, 1, 1e9) | 0, L: L.map(q => q || { id: 'ronnie', level: 1, look: [1, 0] }), names: L.map((_, k) => { const n = Array.isArray(i.names) ? i.names[k] : null; return typeof n === 'string' ? n.slice(0, 12) : null; }), go: !!i.go }; }

export const makeNet = (o) => new TrolleyNet(o);
class TrolleyNet {
  // seats: a player's id for each car, or null for the computer's
  constructor({ net, seats, info = {}, onInfo = null, onHost = null, onLook = null, look = null }) {
    this.onLook = onLook; this.look = look; this.net = net; this.r = null; this.seats = (seats || []).slice(0, SEATS); this.info = info; this.onInfo = onInfo; this.onHost = onHost; this.inputs = new Map(); this.q = Array.from({ length: SEATS }, () => []); this.ack = new Array(SEATS).fill(0); this.held = new Array(SEATS).fill(null); this.seq = 0; this.n = 0; this.sent = null; this.hist = []; this.out = []; this.toShow = []; this.heard = 0; this.gap = 0; this.far = 0; this.had = {}; this.ph = '';
    for (const k of ['trHi', 'trS', 'trN', 'trI', 'leave', 'host']) { const was = this.had[k] = net.on[k], f = this['on_' + k].bind(this); net.on[k] = (m, p) => { try { f(m, p); } catch (e) { console.warn('trolley', k, e); } if (was && (k === 'leave' || k === 'host')) was(m, p); }; } if (!this.host) this.hi(); }
  // (a host with an older game, or a player with one: no l, and it's their first car)
  hi() { this.net.send({ t: 'trHi', to: this.net.hostId, l: this.look || undefined }); }
  ask() { this.net.send({ t: 'trS', w: 1 }); }
  get host() { return !!this.net.host; }
  get me() { return this.seats.indexOf(this.net.id); }
  race(r, info) { this.r = r; this.info = info; this.heard = 0; this.gap = 0; this.hist.length = 0; this.toShow.length = 0; this.out.length = 0; this.ph = ''; this.held.fill(null); r.ghost = !this.host; this.levels(); }
  // (whoever's gone: the computer drives it home)
  levels() { if (this.r) this.r.cars.forEach((c, i) => { if (c && c.level === null && !this.seats[i]) c.level = 1; }); }
  tellAll(to) { this.net.send({ t: 'trS', to, sh: this.seats, info: this.info }); this.word(to); }

  // one step of a sixtieth with my thumbs (null: I'm watching). What's happened comes back, to be shown and heard
  step(mine) {
    const r = this.r, me = this.me, I = this.inputs; I.clear(); this.n++; this.gap += DT; if (!r) return []; const my = me >= 0 && r.cars[me] ? r.cars[me] : null;
    if (this.host) { for (let s = 0; s < r.cars.length; s++) { const pid = this.seats[s]; if (!pid || s === me || !this.net.players.has(pid)) continue; const Q = this.q[s]; while (Q.length > 8 && Q[0].i[2] === Q[1].i[2]) Q.shift(); if (Q.length) { const x = Q.shift(); this.held[s] = x.u; this.ack[s] = x.n; } if (!r.cars[s].fin) I.set(s, this.held[s] || STILL); }
      if (my && mine && !my.fin) I.set(me, mine); const E = r.step(I); for (const e of E) if (this.out.length < 60 && e.k !== 'place' && e.k !== 'spent' && !(e.k === 'wall' && e.v < 3)) this.out.push(e); if (this.n % SEND === 0 || r.phase !== this.ph) { this.ph = r.phase; this.word(); } return E; }
    // everybody else: the same race, with the others doing what they last did
    if (my && mine) { const p = pack(mine), was = this.sent, tell = !was || p[2] !== was[2] || (this.n % HEAR === 0 && (p.join() !== was.join() || this.n % 30 === 0)); if (tell) { this.seq++; this.sent = p; this.net.send({ t: 'trI', to: this.net.hostId, n: this.seq, i: p }); } this.hist.push({ n: this.seq, u: unpack(p) }); if (this.hist.length > KEEP) this.hist.shift(); }
    if (my && !my.fin && this.hist.length) I.set(me, this.hist[this.hist.length - 1].u); const L = this.toShow; this.toShow = []; if (this.gap < 1.2 && r.phase !== 'done') for (const e of r.step(I)) if (e.k === 'place' ? e.slot === me : (e.slot === me || e.on === me) && MINE.has(e.k)) L.push({ ...e }); const k = exp(-DT * 6.5); for (const c of r.cars) if (c && c.ox !== undefined) { c.ox *= k; c.oz *= k; c.oa *= k; } return L; }
  // the page is going out of sight: there'll be no more steps, so whoever runs the race is told now that nothing's held
  rest() { if (this.host || this.me < 0) return; const p = pack({}); this.seq++; this.sent = p; this.net.send({ t: 'trI', to: this.net.hostId, n: this.seq, i: p }); }
  word(to) { const r = this.r; if (!r || !this.host) return; const all = to || r.phase === 'done' || this.out.some(e => e.k === 'lap' || e.k === 'finish'); this.net.send({ t: 'trN', to, id: this.info.id, s: b64(r.snap()), a: this.ack.slice(0, r.cars.length), e: to ? [] : this.out.map(slim), b: all ? r.cars.map(c => (c ? c100(c.best) : 0)) : undefined }); if (!to) this.out.length = 0; }
  from(q) { return !this.host && (!this.net.hostId || q.f === this.net.hostId); }

  on_trHi(q, p) { if (!this.host || !p) return; const l = tidyLook(q.l); if (l && this.onLook) this.onLook(p.id, l); if (this.info && this.info.L) this.tellAll(p.id); }
  on_trS(q) { if (!this.from(q)) return; if (q.w) { this.hi(); return; } const i = tidyInfo(q.info); if (!i || !Array.isArray(q.sh) || q.sh.length > SEATS) return; this.seats = i.L.map((_, k) => (typeof q.sh[k] === 'string' ? q.sh[k].slice(0, 64) : null)); if (this.onInfo) this.onInfo(i); this.levels(); }
  on_trI(q, p) { if (!this.host || !p) return; const s = this.seats.indexOf(p.id), u = unpack(q.i); if (s < 0 || !u) return; const Q = this.q[s]; if (Q.length < 40) Q.push({ n: num(q.n, 0, 1e9), i: q.i.slice(0, 3), u }); }
  on_trN(q) {
    if (!this.from(q) || !this.r || (q.id | 0) !== this.info.id) return; const u = un64(q.s); if (!u) return; const r = this.r, me = this.me, first = !this.heard, was = r.cars.map(c => c && { x: c.x + (c.ox || 0), z: c.z + (c.oz || 0), a: c.a + (c.oa || 0) }); if (!r.load(u)) return; r.ghost = true; this.heard++; this.gap = 0;
    if (Array.isArray(q.b)) q.b.slice(0, SEATS).forEach((v, i) => { const c = r.cars[i]; if (c && v) c.best = num(v, 0, 1e5) / 100; });
    // the time since: my own thumbs it hasn't had yet, again
    if (me >= 0 && r.cars[me] && !r.cars[me].fin) { const a = Array.isArray(q.a) ? num(q.a[me], 0, 1e9) : 0; let i = 0; while (i < this.hist.length && this.hist[i].n <= a) i++; this.hist.splice(0, i); const I = this.inputs; I.clear(); for (const h of this.hist.slice(-AGAIN)) { I.set(me, h.u); r.step(I); } r.events.length = 0; } else this.hist.length = 0;
    let far = 0; r.cars.forEach((c, i) => { const w = was[i]; if (!c || !w) return; const x = w.x - c.x, z = w.z - c.z, d = hypot(x, z), ok = !first && d < 3.5; c.ox = ok ? x : 0; c.oz = ok ? z : 0; c.oa = ok ? wrap(w.a - c.a) : 0; if (abs(c.oa) > 1.2) c.oa = 0; if (ok && d > far) far = d; }); this.far = far;
    if (Array.isArray(q.e)) for (const e of q.e.slice(0, 60)) { const o = tidy(e, r); if (!o || ((o.slot === me || o.on === me) && MINE.has(o.k))) continue; if (o.k === 'lap' && r.cars[o.slot]) { const c = r.cars[o.slot]; if (!c.best || o.v < c.best) c.best = o.v; } if (this.toShow.length < 90) this.toShow.push(o); } }
  on_leave(q) { const s = this.seats.indexOf(q && q.id); if (s < 0) return; this.held[s] = null; this.q[s].length = 0; if (this.host) { this.seats[s] = null; this.levels(); this.tellAll(); } }
  on_host() { const now = this.host; this.gap = 0; this.hist.length = 0; if (this.r) this.r.ghost = !now; if (now) { this.q.forEach(Q => { Q.length = 0; }); this.ack.fill(0); for (let s = 0; s < this.seats.length; s++) if (this.seats[s] && this.seats[s] !== this.net.id && !this.net.players.has(this.seats[s])) { this.seats[s] = null; this.held[s] = null; } this.levels(); if (this.r) this.tellAll(); } else { this.seq = 0; this.sent = null; this.hi(); } if (this.onHost) this.onHost(now); }
  dispose() { for (const k in this.had) { if (this.had[k]) this.net.on[k] = this.had[k]; else delete this.net.on[k]; } this.had = {}; }
}
const STILL = { x: 0, y: 0, slide: 0, use: 0, boost: 0 }; void LAPS; void LAP;
