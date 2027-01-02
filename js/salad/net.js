// ROCKET LEAGUE ONLINE (docs/salad.md), the way Kick About does it (js/fives/net.js): one game is the room's word (the host's). It runs the match
// with everybody's buttons and sends the whole of it (under 450 bytes) twelve times a second. Everybody else runs the very same match in
// between with their own buttons in it at once, so your own car never waits for the line; when the host's word comes it's loaded, the bit
// since then is driven again, and whatever moved is eased over (ox/oy/oz on the cars and the ball, oq the turn: how far from the truth
// they're drawn). If the host goes, whoever the room picks carries on from their own copy.
// Messages: sbHi (what's going on?), sbS (who's in which car, options), sbN (the match), sbI (my buttons)
const DT = 1 / 60, SEND = 5, HEAR = 3, KEEP = 120, AGAIN = 24, SEATS = 10, MINE = new Set(['jump', 'flip', 'land']), n2 = (v) => Math.round((+v || 0) * 100) / 100, { min, max, hypot, abs, exp } = Math;
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
const un64 = (s) => { if (typeof s !== 'string' || s.length > 760) return null; try { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; } catch (e) { return null; } };
const num = (v, a, b) => (typeof v === 'number' && isFinite(v) ? min(b, max(a, v)) : 0), c100 = (v) => Math.round((v || 0) * 100);
// my buttons, as they're sent: the stick, the pedals, and a bit each for boost, jump and slide. (One of another length is from somebody else's version, and isn't listened to)
export const pack = (i) => [c100(i.x), c100(i.y), c100(i.gas), (i.boost ? 1 : 0) | (i.jump ? 2 : 0) | (i.slide ? 4 : 0) | (i.spin ? 8 : 0) | (i.use ? 16 : 0)];
export const unpack = (a) => (Array.isArray(a) && a.length === 4 ? { x: num(a[0], -100, 100) / 100, y: num(a[1], -100, 100) / 100, gas: num(a[2], -100, 100) / 100, boost: num(a[3], 0, 31) & 1, jump: (num(a[3], 0, 31) >> 1) & 1, slide: (num(a[3], 0, 31) >> 2) & 1, spin: (num(a[3], 0, 31) >> 3) & 1, use: (num(a[3], 0, 31) >> 4) & 1 } : null);
const edge = (a, b) => !a || !b || a[3] !== b[3];
const slim = (e) => { const o = {}; for (const k in e) { const v = e[k]; o[k] = typeof v === 'number' ? n2(v) : v; } return o; };
const fromHost = (t, q) => !t.net.hostId || q.f === t.net.hostId;
// the turn from one way round to another, and a bit less of one
const turnTo = (a, b, o) => { const [x, y, z, w] = b, X = -x, Y = -y, Z = -z; o[0] = a[3] * X + a[0] * w + a[1] * Z - a[2] * Y; o[1] = a[3] * Y - a[0] * Z + a[1] * w + a[2] * X; o[2] = a[3] * Z + a[0] * Y - a[1] * X + a[2] * w; o[3] = a[3] * w - a[0] * X - a[1] * Y - a[2] * Z; if (o[3] < 0) for (let i = 0; i < 4; i++) o[i] = -o[i]; };
const less = (o, k) => { o[0] *= k; o[1] *= k; o[2] *= k; o[3] = Math.sqrt(max(0, 1 - o[0] * o[0] - o[1] * o[1] - o[2] * o[2])); };
const over = (o, q) => { const [a, b, c, d] = o, [x, y, z, w] = q; return [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z]; };

export function makeNet(o) { return new SaladNet(o); }
class SaladNet {
  // seats: ten entries, a player's id or null for a bot (or nobody). info: what a latecomer needs (sides, opts, names), sent as it is
  constructor({ net, match, seats, info = {}, onInfo = null, onHost = null }) {
    this.net = net; this.m = match; this.seats = (seats || []).slice(0, SEATS); while (this.seats.length < SEATS) this.seats.push(null); this.info = info; this.onInfo = onInfo; this.onHost = onHost;
    this.book = []; this.inputs = new Map(); this.q = Array.from({ length: SEATS }, () => []); this.ack = new Array(SEATS).fill(0); this.held = new Array(SEATS).fill(null); this.seq = 0; this.n = 0; this.sent = null; this.hist = []; this.out = []; this.toShow = []; this.heard = 0; this.gap = 0; this.far = 0; this.had = {};
    this.m.ghost = !this.host; for (const k of ['sbHi', 'sbS', 'sbN', 'sbI', 'leave', 'host']) { const was = this.had[k] = net.on[k], f = this['on_' + k].bind(this); net.on[k] = (m, p) => { try { f(m, p); } catch (e) { console.warn('salad', k, e); } if (was && (k === 'leave' || k === 'host')) was(m, p); }; }
    if (this.host) this.tellAll(); else net.send({ t: 'sbHi', to: net.hostId });
  }
  get host() { return !!this.net.host; }
  get me() { return this.seats.indexOf(this.net.id); }
  tellAll(to) { this.net.send({ t: 'sbS', to, sh: this.seats, info: this.info }); this.word(to); }
  // the host changes who's in which car (somebody in or out): a bot drives it if nobody is
  sit(slot, pid) { if (!this.host || slot < 0 || slot >= SEATS) return; for (let i = 0; i < SEATS; i++) if (pid && this.seats[i] === pid) this.seats[i] = null; this.seats[slot] = pid || null; this.q[slot].length = 0; this.held[slot] = null; this.ack[slot] = 0; this.tellAll(); }

  // one step of 1/60 with my buttons (null: I'm watching). What's happened comes back, to be shown and heard
  step(mine) {
    const m = this.m, me = this.me, I = this.inputs; I.clear(); this.n++; this.gap += DT;
    if (this.host) {
      for (let s = 0; s < SEATS; s++) { const pid = this.seats[s]; if (!pid || s === me || !this.net.players.has(pid)) continue; const Q = this.q[s]; while (Q.length > 8 && !edge(Q[0].i, Q[1].i)) Q.shift(); if (Q.length) { const x = Q.shift(); this.held[s] = x.u; this.ack[s] = x.n; } if (this.held[s]) I.set(s, this.held[s]); }
      if (me >= 0 && mine) I.set(me, mine); const E = m.step(I); for (const e of E) if (this.out.length < 40 && e.k !== 'land') this.out.push(e); if (this.n % SEND === 0) this.word(); return E;
    }
    // everybody else: the same match, with the others doing what they last did
    if (me >= 0 && mine) { const p = pack(mine), tell = edge(p, this.sent) || (this.n % HEAR === 0 && (p.join() !== this.sent.join() || this.n % 30 === 0)); if (tell) { this.seq++; this.sent = p; this.net.send({ t: 'sbI', to: this.net.hostId, n: this.seq, i: p }); } this.hist.push({ n: this.seq, u: unpack(p) }); if (this.hist.length > KEEP) this.hist.shift(); }
    for (let s = 0; s < SEATS; s++) if (this.seats[s] && s !== me && this.held[s]) I.set(s, this.held[s]); if (me >= 0 && this.hist.length) I.set(me, this.hist[this.hist.length - 1].u);
    const L = this.toShow; this.toShow = []; if (this.gap < 1.2) for (const e of m.step(I)) if (e.slot === me && MINE.has(e.k)) L.push(e);
    const k = exp(-DT * 11); for (const a of [...m.cars, m.ball]) if (a && a.ox !== undefined) { a.ox *= k; a.oy *= k; a.oz *= k; if (a.oq) less(a.oq, k); } return L;
  }
  // the page is going out of sight: there'll be no more steps, so whoever runs the match is told now that nothing's held
  rest() { if (this.host || this.me < 0) return; const p = pack({}); this.seq++; this.sent = p; this.net.send({ t: 'sbI', to: this.net.hostId, n: this.seq, i: p }); }
  word(to) { const m = this.m, h = []; for (let s = 0; s < SEATS; s++) { const u = s === this.me ? this.inputs.get(s) : this.held[s]; if (this.seats[s] && u) h.push([s, ...pack(u)]); } this.net.send({ t: 'sbN', to, s: b64(m.snap()), a: this.ack, h, e: to ? [] : this.out.map(slim), st: m.phase === 'full' || to || this.out.some(e => e.k === 'goal' || e.k === 'save' || e.k === 'shot' || e.k === 'demo') ? m.cars.map(c => (c ? Object.values(c.st) : 0)) : undefined }); if (!to) this.out.length = 0; }

  on_sbHi(q, p) { if (!this.host || !p) return; this.tellAll(p.id); }
  on_sbS(q) { if (this.host || !fromHost(this, q)) return; if (Array.isArray(q.sh) && q.sh.length === SEATS) this.seats = q.sh.map(v => (typeof v === 'string' ? v.slice(0, 64) : null)); if (this.onInfo) this.onInfo(q.info, this.seats); }
  on_sbI(q, p) { if (!this.host || !p) return; const s = this.seats.indexOf(p.id), u = unpack(q.i); if (s < 0 || !u) return; const Q = this.q[s]; if (Q.length < 40) Q.push({ n: num(q.n, 0, 1e9), i: q.i.slice(0, 4), u }); }
  on_sbN(q) {
    if (this.host || !fromHost(this, q)) return; const u = un64(q.s); if (!u) return; const m = this.m, me = this.me, first = !this.heard, L = [...m.cars, m.ball].filter(Boolean), was = L.map(a => ({ a, x: a.x + (a.ox || 0), y: a.y + (a.oy || 0), z: a.z + (a.oz || 0), q: a.oq ? over(a.oq, a.q) : a.q.slice(), out: a.out }));
    if (!m.load(u)) return; m.ghost = true; this.heard++; this.gap = 0;
    if (Array.isArray(q.st)) q.st.slice(0, SEATS).forEach((r, i) => { const c = m.cars[i]; if (c && Array.isArray(r)) Object.keys(c.st).forEach((k, j) => { c.st[k] = num(r[j], 0, 1e5); }), this.book[i] = { ...c.st }; });
    this.held.fill(null); if (Array.isArray(q.h)) for (const r of q.h.slice(0, SEATS)) if (Array.isArray(r) && r[0] >= 0 && r[0] < SEATS) this.held[r[0] | 0] = unpack(r.slice(1));
    // the time since: my own buttons it hasn't had yet, again. (Watching: straight from the line)
    if (me >= 0) { const a = Array.isArray(q.a) ? num(q.a[me], 0, 1e9) : 0; let i = 0; while (i < this.hist.length && this.hist[i].n <= a) i++; this.hist.splice(0, i); const I = this.inputs; I.clear(); for (let s = 0; s < SEATS; s++) if (this.seats[s] && s !== me && this.held[s]) I.set(s, this.held[s]); for (const h of this.hist.slice(-AGAIN)) { I.set(me, h.u); m.step(I); } m.events.length = 0; }
    let far = 0; for (const w of was) { const a = w.a, x = w.x - a.x, y = w.y - a.y, z = w.z - a.z, d = hypot(x, y, z), ok = !first && d < 4 && !(w.out > 0 !== a.out > 0); a.ox = ok ? x : 0; a.oy = ok ? y : 0; a.oz = ok ? z : 0; const o = a.oq || (a.oq = [0, 0, 0, 1]); if (ok) turnTo(w.q, a.q, o); else { o[0] = o[1] = o[2] = 0; o[3] = 1; } if (ok && d > far) far = d; } this.far = far;
    if (Array.isArray(q.e)) for (const e of q.e.slice(0, 40)) if (e && typeof e.k === 'string' && !(e.slot === me && MINE.has(e.k)) && this.toShow.length < 80) this.toShow.push(e);
  }
  on_leave(q) { const s = this.seats.indexOf(q && q.id); if (s < 0) return; this.held[s] = null; this.q[s].length = 0; if (this.host) this.sit(s, null); }
  on_host() { const now = this.host; this.m.ghost = !now; this.gap = 0; this.hist.length = 0; if (now) { this.m.cars.forEach((c, i) => { if (c && this.book[i]) Object.assign(c.st, this.book[i]); }); this.q.forEach(Q => { Q.length = 0; }); this.ack.fill(0); for (let s = 0; s < SEATS; s++) if (this.seats[s] && this.seats[s] !== this.net.id && !this.net.players.has(this.seats[s])) { this.seats[s] = null; this.held[s] = null; } this.tellAll(); } else { this.seq = 0; this.sent = null; this.net.send({ t: 'sbHi', to: this.net.hostId }); } if (this.onHost) this.onHost(now); }
  dispose() { for (const k in this.had) { if (this.had[k]) this.net.on[k] = this.had[k]; else delete this.net.on[k]; } this.had = {}; }
}
// where a car or the ball's drawn: where it is, and what's left of where it was
export function shown(a, p, q) { if (a.ox === undefined) { p.set(a.x, a.y, a.z); q.set(a.q[0], a.q[1], a.q[2], a.q[3]); return; } p.set(a.x + a.ox, a.y + a.oy, a.z + a.oz); const o = a.oq ? over(a.oq, a.q) : a.q; q.set(o[0], o[1], o[2], o[3]); }
