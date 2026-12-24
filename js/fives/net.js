// 5-A-SIDE ONLINE. One game is the room's word (the host's): it runs the match (js/fives/sim.js) with everybody's buttons, and sends the
// whole of it (346 bytes) twelve times a second. Everybody else runs the very same match in between, with their own buttons in it at once,
// so your own player never waits for the line; when the host's word comes it's loaded, the bit of time since then is played again, and
// whatever moved is eased over (men[].ox/oz, ball.ox/oy/oz: how far from the truth they're drawn). If the host goes, whoever the room
// picks carries on from their own copy. Messages: fvHi (what's going on?), fvS (sides, options), fvN (the match), fvI (my buttons)
import { STATS } from './sim.js';
const DT = 1 / 60, SEND = 5, HEAR = 3, KEEP = 120, MINE = new Set(['pass', 'shot', 'skill', 'poke']), n2 = (v) => Math.round((+v || 0) * 100) / 100;
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
const un64 = (s) => { if (typeof s !== 'string' || s.length > 700) return null; try { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; } catch (e) { return null; } };
const pack = (i) => [Math.round((i.mx || 0) * 100), Math.round((i.mz || 0) * 100), (i.sprint ? 1 : 0) | (i.tackle ? 2 : 0) | (i.skill ? 4 : 0) | (i.sig ? 8 : 0), Math.round((i.pass || 0) * 100), Math.round((i.shoot || 0) * 100)];
const num = (v, a, b) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : 0);
const unpack = (a) => (Array.isArray(a) && a.length === 5 ? { mx: num(a[0], -100, 100) / 100, mz: num(a[1], -100, 100) / 100, sprint: a[2] & 1, tackle: a[2] & 2, skill: a[2] & 4, sig: a[2] & 8, pass: num(a[3], 0, 300) / 100, shoot: num(a[4], 0, 300) / 100 } : null);
const edge = (a, b) => !a || !b || a[2] !== b[2] || !a[3] !== !b[3] || !a[4] !== !b[4];

export function makeNet(o) { return new FivesNet(o); }
class FivesNet {
  // shirts: ten entries, a player's id or null for a bot. info: what a latecomer needs (sides, opts, names), sent as it is
  constructor({ net, match, shirts, info = {}, onInfo = null, onHost = null }) {
    this.net = net; this.m = match; this.shirts = (shirts || []).slice(0, 10); while (this.shirts.length < 10) this.shirts.push(null); this.info = info; this.onInfo = onInfo; this.onHost = onHost;
    this.inputs = new Map(); this.q = Array.from({ length: 10 }, () => []); this.ack = new Array(10).fill(0); this.held = new Array(10).fill(null); this.seq = 0; this.n = 0; this.sent = null; this.hist = []; this.out = []; this.toShow = []; this.heard = 0; this.gap = 0; this.fixes = 0; this.far = 0; this.had = {};
    this.m.ghost = !this.host; for (const k of ['fvHi', 'fvS', 'fvN', 'fvI', 'leave', 'host']) { const was = this.had[k] = net.on[k], f = this['on_' + k].bind(this); net.on[k] = (m, p) => { try { f(m, p); } catch (e) { console.warn('fives', k, e); } if (was && (k === 'leave' || k === 'host')) was(m, p); }; }
    if (this.host) this.tellAll(); else net.send({ t: 'fvHi', to: net.hostId });
  }
  get host() { return !!this.net.host; }
  get me() { return this.shirts.indexOf(this.net.id); }
  tellAll(to) { this.net.send({ t: 'fvS', to, sh: this.shirts, info: this.info }); this.word(to, true); }
  // the host changes who's in which shirt (somebody in or out): a bot's whoever nobody is
  wear(slot, pid) { if (!this.host || slot < 0 || slot > 9) return; for (let i = 0; i < 10; i++) if (pid && this.shirts[i] === pid) this.shirts[i] = null; this.shirts[slot] = pid || null; this.q[slot].length = 0; this.held[slot] = null; this.ack[slot] = 0; this.tellAll(); }

  // one step of 1/60 with my buttons (null: I'm watching). What's happened comes back, to be shown and heard
  step(mine) {
    const m = this.m, me = this.me, I = this.inputs; I.clear(); this.n++; this.gap += DT;
    if (this.host) { for (let s = 0; s < 10; s++) { const pid = this.shirts[s]; if (!pid || s === me) continue; if (!this.net.players.has(pid)) { continue; } const Q = this.q[s]; while (Q.length > 8 && !edge(Q[0].i, Q[1].i)) Q.shift(); if (Q.length) { const x = Q.shift(); this.held[s] = x.u; this.ack[s] = x.n; } if (this.held[s]) I.set(s, this.held[s]); } if (me >= 0 && mine) I.set(me, mine); const E = m.step(DT, I); for (const e of E) if (this.out.length < 40) this.out.push(e); if (this.n % SEND === 0) this.word(); return E; }
    // everybody else: the same match, with the others doing what they last did
    if (me >= 0 && mine) { const p = pack(mine), tell = edge(p, this.sent) || (this.n % HEAR === 0 && (p.join() !== this.sent.join() || this.n % 30 === 0)); if (tell) { this.seq++; this.sent = p; this.net.send({ t: 'fvI', to: this.net.hostId, n: this.seq, i: p }); } this.hist.push({ n: this.seq, u: unpack(p) }); if (this.hist.length > KEEP) this.hist.shift(); }
    for (let s = 0; s < 10; s++) if (this.shirts[s] && s !== me && this.held[s]) I.set(s, this.held[s]); if (me >= 0 && this.hist.length) I.set(me, this.hist[this.hist.length - 1].u);
    const L = this.toShow; this.toShow = []; if (this.gap < 1.2) for (const e of m.step(DT, I)) if (e.slot === me && MINE.has(e.k)) L.push(e);
    const k = Math.exp(-DT * 11); for (const a of m.men) { a.ox = (a.ox || 0) * k; a.oz = (a.oz || 0) * k; } const b = m.ball; b.ox = (b.ox || 0) * k; b.oy = (b.oy || 0) * k; b.oz = (b.oz || 0) * k; return L;
  }
  word(to) { const m = this.m, h = []; for (let s = 0; s < 10; s++) { const u = s === this.me ? this.inputs.get(s) : this.held[s]; if (this.shirts[s] && u) h.push([s, ...pack(u)]); } this.net.send({ t: 'fvN', to, s: b64(m.snap()), a: this.ack, h, e: to ? [] : this.out.map(slim) }); if (!to) this.out.length = 0; }

  on_fvHi(q, p) { if (!this.host || !p) return; this.tellAll(p.id); }
  on_fvS(q) { if (this.host || !fromHost(this, q)) return; if (Array.isArray(q.sh) && q.sh.length === 10) this.shirts = q.sh.map(v => (typeof v === 'string' ? v.slice(0, 64) : null)); if (this.onInfo) this.onInfo(q.info, this.shirts); }
  on_fvI(q, p) { if (!this.host || !p) return; const s = this.shirts.indexOf(p.id), u = unpack(q.i); if (s < 0 || !u) return; const Q = this.q[s]; if (Q.length < 40) Q.push({ n: num(q.n, 0, 1e9), i: q.i.slice(0, 5), u }); }
  on_fvN(q) {
    if (this.host || !fromHost(this, q)) return; const u = un64(q.s); if (!u) return; const m = this.m, me = this.me, was = m.men.map(a => [a.x + (a.ox || 0), a.z + (a.oz || 0)]), b = m.ball, wb = [b.x + (b.ox || 0), b.y + (b.oy || 0), b.z + (b.oz || 0)], first = !this.heard; if (!m.load(u)) return; m.ghost = true; this.heard++; this.gap = 0;
    this.held.fill(null); if (Array.isArray(q.h)) for (const r of q.h.slice(0, 10)) if (Array.isArray(r) && r[0] >= 0 && r[0] < 10) this.held[r[0] | 0] = unpack(r.slice(1));
    // the time since: my own buttons it hasn't had yet, again. (Watching: straight from the line)
    let k = 0; if (me >= 0) { const a = Array.isArray(q.a) ? num(q.a[me], 0, 1e9) : 0; let i = 0; while (i < this.hist.length && this.hist[i].n <= a) i++; this.hist.splice(0, i); const I = this.inputs; I.clear(); for (let s = 0; s < 10; s++) if (this.shirts[s] && s !== me && this.held[s]) I.set(s, this.held[s]); for (const h of this.hist.slice(-24)) { I.set(me, h.u); m.step(DT, I); k++; } m.events.length = 0; }
    let far = 0; m.men.forEach((a, i) => { const x = was[i][0] - a.x, z = was[i][1] - a.z, d = Math.hypot(x, z), ok = !first && d < 2.5; a.ox = ok ? x : 0; a.oz = ok ? z : 0; if (ok && d > far) far = d; }); { const x = wb[0] - b.x, y = wb[1] - b.y, z = wb[2] - b.z, ok = !first && Math.hypot(x, y, z) < 3; b.ox = ok ? x : 0; b.oy = ok ? y : 0; b.oz = ok ? z : 0; } this.far = far; this.fixes++;
    if (Array.isArray(q.e)) for (const e of q.e.slice(0, 40)) if (e && typeof e.k === 'string' && !(e.slot === me && MINE.has(e.k)) && this.toShow.length < 80) this.toShow.push(e);
  }
  on_leave(q) { const s = this.shirts.indexOf(q && q.id); if (s < 0) return; this.held[s] = null; this.q[s].length = 0; if (this.host) this.wear(s, null); }
  on_host() { const now = this.host; this.m.ghost = !now; this.gap = 0; this.hist.length = 0; if (now) { this.q.forEach(Q => { Q.length = 0; }); this.ack.fill(0); for (let s = 0; s < 10; s++) if (this.shirts[s] && this.shirts[s] !== this.net.id && !this.net.players.has(this.shirts[s])) { this.shirts[s] = null; this.held[s] = null; } if (!this.heard && !this.m.t) this.m.ghost = false; this.tellAll(); } else { this.seq = 0; this.sent = null; this.net.send({ t: 'fvHi', to: this.net.hostId }); } if (this.onHost) this.onHost(now); }
  dispose() { for (const k in this.had) { if (this.had[k]) this.net.on[k] = this.had[k]; else delete this.net.on[k]; } this.had = {}; }
}
const fromHost = (t, q) => !t.net.hostId || q.f === t.net.hostId;
const slim = (e) => { const o = {}; for (const k in e) if (k !== 't') { const v = e[k]; o[k] = typeof v === 'number' ? n2(v) : v; } return o; };
export const statsOf = (man) => Object.fromEntries(STATS.map(k => [k, man.st[k]]));
